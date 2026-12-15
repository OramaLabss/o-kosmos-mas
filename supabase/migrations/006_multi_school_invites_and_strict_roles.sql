-- Mythiko Chorio EU: Multi-School, Multi-Class, Parent Invites & Strict Separate-Account Roles
-- Target Region: eu-west-3 (Paris, EU/EEA)
-- Enforces ClassDojo-style GDPR-K account separation:
--   - Teachers use their school email (`role = 'teacher'`) -> owns/joins Schools & Classrooms
--   - Parents use their personal email (`role = 'parent'`) -> owns Families & Child Profiles
--   - One auth.users account cannot hold both 'teacher' and 'parent' simultaneously.

-- 1. First-class Schools table (supports multiple independent schools)
create table if not exists public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  country_code text not null default 'GB',
  teacher_join_code text unique not null,
  created_by_user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_schools_created_by on public.schools(created_by_user_id);

drop trigger if exists trg_schools_updated_at on public.schools;
create trigger trg_schools_updated_at
  before update on public.schools
  for each row execute function public.mythiko_touch_updated_at();

-- 2. School Memberships (multiple teachers & school admins per school)
create table if not exists public.school_memberships (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'teacher' check (role in ('school_admin', 'teacher')),
  status text not null default 'active' check (status in ('active', 'revoked')),
  created_at timestamptz not null default now(),
  unique (school_id, user_id)
);
create index if not exists idx_school_memberships_school_id on public.school_memberships(school_id);
create index if not exists idx_school_memberships_user_id on public.school_memberships(user_id);

-- 3. Link Classrooms to Schools (supports multiple classes per school & per teacher)
alter table public.classrooms
  add column if not exists school_id uuid references public.schools(id) on delete set null;
create index if not exists idx_classrooms_school_id on public.classrooms(school_id);

-- 4. Tracked Parent Invites (supports direct /invite/CODE links & optional parent email hints)
create table if not exists public.parent_invites (
  id uuid primary key default gen_random_uuid(),
  classroom_id uuid not null references public.classrooms(id) on delete cascade,
  school_id uuid references public.schools(id) on delete set null,
  invite_code text unique not null,
  invited_email text,
  child_hint_name text,
  created_by_user_id uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null default (now() + interval '30 days'),
  redeemed_by_user_id uuid references auth.users(id) on delete set null,
  redeemed_child_id uuid references public.child_profiles(id) on delete set null,
  redeemed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists idx_parent_invites_classroom_id on public.parent_invites(classroom_id);
create index if not exists idx_parent_invites_school_id on public.parent_invites(school_id);
create index if not exists idx_parent_invites_created_by on public.parent_invites(created_by_user_id);
create index if not exists idx_parent_invites_redeemed_by on public.parent_invites(redeemed_by_user_id);
create index if not exists idx_parent_invites_redeemed_child on public.parent_invites(redeemed_child_id);

-- 5. Enforce Strict Separate-Account Rule: one user_id cannot hold both 'teacher' and 'parent'
create or replace function public.enforce_single_adult_role()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_opposite text;
begin
  if new.role in ('parent', 'teacher') then
    v_opposite := case when new.role = 'parent' then 'teacher' else 'parent' end;
    if exists (
      select 1
      from public.app_memberships am
      where am.user_id = new.user_id
        and am.role = v_opposite
    ) then
      raise exception 'SEPARATE_ACCOUNT_REQUIRED: This email is already registered as a %. Please use a separate email for your % account.', v_opposite, new.role;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_single_adult_role on public.app_memberships;
create trigger trg_enforce_single_adult_role
  before insert or update on public.app_memberships
  for each row execute function public.enforce_single_adult_role();

-- 6. Enable RLS & Clean Multi-School Isolation Policies
alter table public.schools enable row level security;
alter table public.school_memberships enable row level security;
alter table public.parent_invites enable row level security;

-- Helper: check if current user is an active member of a school (SECURITY DEFINER to avoid recursive RLS)
create or replace function public.is_active_school_member(p_school_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.school_memberships sm
    where sm.school_id = p_school_id
      and sm.user_id = (select auth.uid())
      and sm.status = 'active'
  );
$$;
revoke all on function public.is_active_school_member(uuid) from public;
grant execute on function public.is_active_school_member(uuid) to authenticated;

drop policy if exists "schools_member_read" on public.schools;
create policy "schools_member_read" on public.schools
  for select to authenticated
  using (
    created_by_user_id = (select auth.uid())
    or public.is_active_school_member(id)
    or exists (
      select 1
      from public.classrooms c
      join public.child_profiles cp on cp.classroom_id = c.id
      join public.families f on f.id = cp.family_id
      where c.school_id = schools.id
        and f.owner_user_id = (select auth.uid())
    )
  );

drop policy if exists "schools_creator_write" on public.schools;
create policy "schools_creator_write" on public.schools
  for all to authenticated
  using (created_by_user_id = (select auth.uid()))
  with check (created_by_user_id = (select auth.uid()));

drop policy if exists "school_memberships_read" on public.school_memberships;
create policy "school_memberships_read" on public.school_memberships
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or public.is_active_school_member(school_id)
  );

drop policy if exists "school_memberships_self_insert" on public.school_memberships;
create policy "school_memberships_self_insert" on public.school_memberships
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "parent_invites_teacher_manage" on public.parent_invites;
create policy "parent_invites_teacher_manage" on public.parent_invites
  for all to authenticated
  using (
    created_by_user_id = (select auth.uid())
    or exists (
      select 1
      from public.classrooms c
      where c.id = parent_invites.classroom_id
        and c.teacher_user_id = (select auth.uid())
    )
  )
  with check (
    created_by_user_id = (select auth.uid())
    or exists (
      select 1
      from public.classrooms c
      where c.id = parent_invites.classroom_id
        and c.teacher_user_id = (select auth.uid())
    )
  );

-- 7. Sanctioned RPC: Create School + School Admin Membership atomically
create or replace function public.create_school_and_membership(
  p_school_name text,
  p_country_code text default 'GB'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_clean_name text := trim(coalesce(p_school_name, ''));
  v_code text;
  v_school public.schools%rowtype;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Authentication required.');
  end if;
  if length(v_clean_name) < 2 then
    return jsonb_build_object('ok', false, 'error', 'Please enter a school name.');
  end if;

  -- Enforce teacher-only account
  if exists (select 1 from public.app_memberships where user_id = v_uid and role = 'parent') then
    return jsonb_build_object('ok', false, 'error', 'This email is registered as a Parent account. Please use a school email for your Teacher account.');
  end if;

  v_code := 'SCH-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 5));

  insert into public.schools (name, country_code, teacher_join_code, created_by_user_id)
  values (v_clean_name, coalesce(nullif(trim(p_country_code), ''), 'GB'), v_code, v_uid)
  returning * into v_school;

  insert into public.school_memberships (school_id, user_id, role, status)
  values (v_school.id, v_uid, 'school_admin', 'active')
  on conflict (school_id, user_id) do update set status = 'active';

  return jsonb_build_object(
    'ok', true,
    'school', jsonb_build_object(
      'id', v_school.id,
      'name', v_school.name,
      'countryCode', v_school.country_code,
      'teacherJoinCode', v_school.teacher_join_code,
      'role', 'school_admin'
    )
  );
end;
$$;
revoke all on function public.create_school_and_membership(text, text) from public;
grant execute on function public.create_school_and_membership(text, text) to authenticated;

-- 8. Sanctioned RPC: Join an existing School as a Teacher using teacher_join_code
create or replace function public.join_school_by_code(p_join_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_code text := upper(trim(coalesce(p_join_code, '')));
  v_school public.schools%rowtype;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Authentication required.');
  end if;
  if exists (select 1 from public.app_memberships where user_id = v_uid and role = 'parent') then
    return jsonb_build_object('ok', false, 'error', 'This email is registered as a Parent account. Please use a school email.');
  end if;

  select * into v_school
  from public.schools
  where upper(teacher_join_code) = v_code
  limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'School join code not found.');
  end if;

  insert into public.school_memberships (school_id, user_id, role, status)
  values (v_school.id, v_uid, 'teacher', 'active')
  on conflict (school_id, user_id) do update set status = 'active';

  return jsonb_build_object(
    'ok', true,
    'school', jsonb_build_object(
      'id', v_school.id,
      'name', v_school.name,
      'countryCode', v_school.country_code,
      'teacherJoinCode', v_school.teacher_join_code,
      'role', 'teacher'
    )
  );
end;
$$;
revoke all on function public.join_school_by_code(text) from public;
grant execute on function public.join_school_by_code(text) to authenticated;

-- 9. Sanctioned RPC: Non-PII Preview of a Class Code or Parent Invite Link (safe for /invite/:code before sign-up)
create or replace function public.preview_class_invite(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text := upper(trim(coalesce(p_code, '')));
  v_class public.classrooms%rowtype;
  v_invite public.parent_invites%rowtype;
begin
  if length(v_code) < 3 then
    return jsonb_build_object('ok', false, 'error', 'Please enter a valid class or invite code.');
  end if;

  -- Check tracked parent_invites first
  select * into v_invite
  from public.parent_invites
  where upper(invite_code) = v_code
    and expires_at > now()
    and redeemed_at is null
  limit 1;

  if found then
    select * into v_class from public.classrooms where id = v_invite.classroom_id;
    if found then
      return jsonb_build_object(
        'ok', true,
        'inviteType', 'personal_invite',
        'code', v_invite.invite_code,
        'schoolName', v_class.school_name,
        'className', v_class.class_name,
        'teacherDisplayName', v_class.teacher_display_name,
        'childHintName', v_invite.child_hint_name
      );
    end if;
  end if;

  -- Check reusable classroom class_code
  select * into v_class
  from public.classrooms
  where upper(class_code) = v_code
  limit 1;

  if found then
    return jsonb_build_object(
      'ok', true,
      'inviteType', 'class_code',
      'code', v_class.class_code,
      'schoolName', v_class.school_name,
      'className', v_class.class_name,
      'teacherDisplayName', v_class.teacher_display_name
    );
  end if;

  return jsonb_build_object('ok', false, 'error', 'Class or invite code not found (or expired).');
end;
$$;
revoke all on function public.preview_class_invite(text) from public;
grant execute on function public.preview_class_invite(text) to anon, authenticated;

-- 10. Upgrade link_child_by_class_code to support BOTH classrooms.class_code AND parent_invites.invite_code
create or replace function public.link_child_by_class_code(
  p_child_id uuid,
  p_class_code text,
  p_policy_version text default 'v1.0'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_code text := upper(trim(coalesce(p_class_code, '')));
  v_family_id uuid;
  v_class public.classrooms%rowtype;
  v_invite_id uuid := null;
  v_invite_classroom_id uuid := null;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Authentication required.');
  end if;

  select f.id into v_family_id
  from public.families f
  join public.child_profiles cp on cp.family_id = f.id
  where cp.id = p_child_id
    and f.owner_user_id = v_uid;

  if v_family_id is null then
    return jsonb_build_object('ok', false, 'error', 'Child profile not found for this parent account.');
  end if;

  -- Try tracked parent_invites first
  select pi.id, pi.classroom_id into v_invite_id, v_invite_classroom_id
  from public.parent_invites pi
  where upper(pi.invite_code) = v_code
    and pi.expires_at > now()
    and pi.redeemed_at is null
  limit 1;

  if v_invite_classroom_id is not null then
    select * into v_class from public.classrooms where id = v_invite_classroom_id;
  end if;

  -- Fallback to reusable classroom class_code
  if v_class.id is null then
    select * into v_class
    from public.classrooms
    where upper(class_code) = v_code
    limit 1;
  end if;

  if v_class.id is null then
    return jsonb_build_object('ok', false, 'error', 'Class code or invite code not found.');
  end if;

  update public.child_profiles
  set classroom_id = v_class.id,
      updated_at = pg_catalog.now()
  where id = p_child_id;

  insert into public.parent_consents (family_id, child_id, classroom_id, consent_type, policy_version)
  values (v_family_id, p_child_id, v_class.id, 'school_class_link', coalesce(p_policy_version, 'v1.0'));

  if v_invite_id is not null then
    update public.parent_invites
    set redeemed_by_user_id = v_uid,
        redeemed_child_id = p_child_id,
        redeemed_at = pg_catalog.now()
    where id = v_invite_id;
  end if;

  return jsonb_build_object(
    'ok', true,
    'classroom', jsonb_build_object(
      'id', v_class.id,
      'schoolId', v_class.school_id,
      'schoolName', v_class.school_name,
      'className', v_class.class_name,
      'teacherDisplayName', v_class.teacher_display_name,
      'classCode', v_class.class_code,
      'activeTerm', v_class.active_term
    )
  );
end;
$$;
revoke all on function public.link_child_by_class_code(uuid, text, text) from public;
grant execute on function public.link_child_by_class_code(uuid, text, text) to authenticated;
