-- Mythiko Chorio EU: Platform Owner / Admin School Access Controls & Monetisation
-- Target Region: eu-west-3 (Paris, EU/EEA)
-- Gives the platform owner full control over:
--   1. Which schools are approved & active (active / trial / paused)
--   2. Domain-based auto-onboarding (allowed_domains) & email-allowlist onboarding (school_allowed_emails)
--   3. Teacher Join Code fallback (SCH-XXXXX) for teachers whose email doesn't match a custom school domain
--   4. Self-service School Onboarding Requests (reviewed & approved by Platform Admin)
--   5. Live school usage metrics (teachers, classrooms, students, families) & seat caps (max_teachers, max_students)

-- =========================================================================
-- 1. Platform Admins table (independent of teacher/parent app_memberships)
-- =========================================================================
create table if not exists public.platform_admins (
  email text primary key,
  display_name text,
  created_at timestamptz not null default now(),
  constraint chk_platform_admins_email_lower check (email = lower(trim(email)))
);

alter table public.platform_admins enable row level security;

-- Note: Seed platform admin emails directly in the target Supabase database
-- (never commit personal/owner emails into version-controlled migrations).

create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.users u
    join public.platform_admins pa on pa.email = lower(trim(u.email))
    where u.id = (select auth.uid())
      and u.email is not null
  );
$$;

revoke all on function public.is_platform_admin() from public, anon;
grant execute on function public.is_platform_admin() to authenticated;

drop policy if exists "platform_admins_self_read" on public.platform_admins;
create policy "platform_admins_self_read" on public.platform_admins
  for select to authenticated
  using (public.is_platform_admin());

create or replace function public.check_platform_admin()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_email text;
  v_is_admin boolean := false;
begin
  if v_uid is null then
    return jsonb_build_object('ok', true, 'isAdmin', false, 'email', null);
  end if;

  select lower(trim(u.email)) into v_email
  from auth.users u
  where u.id = v_uid;

  v_is_admin := public.is_platform_admin();

  return jsonb_build_object(
    'ok', true,
    'isAdmin', v_is_admin,
    'email', v_email
  );
end;
$$;

revoke all on function public.check_platform_admin() from public, anon;
grant execute on function public.check_platform_admin() to authenticated;

-- =========================================================================
-- 2. Extend public.schools with access controls, domains & monetisation caps
-- =========================================================================
alter table public.schools
  add column if not exists access_status text not null default 'active'
    check (access_status in ('active', 'trial', 'paused')),
  add column if not exists plan_tier text not null default 'pilot'
    check (plan_tier in ('pilot', 'starter', 'school', 'enterprise')),
  add column if not exists allowed_domains text[] not null default '{}'::text[],
  add column if not exists max_teachers integer
    check (max_teachers is null or max_teachers >= 1),
  add column if not exists max_students integer
    check (max_students is null or max_students >= 1),
  add column if not exists admin_notes text;

create index if not exists idx_schools_allowed_domains on public.schools using gin (allowed_domains);
create index if not exists idx_schools_access_status on public.schools (access_status);

-- Lock down direct client inserts into public.schools (schools are created by Platform Admin only)
drop policy if exists "schools_creator_insert" on public.schools;
drop policy if exists "schools_admin_all" on public.schools;
create policy "schools_admin_all" on public.schools
  for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

-- =========================================================================
-- 3. Pre-approved teacher emails for schools without a custom domain
-- =========================================================================
create table if not exists public.school_allowed_emails (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  email text not null,
  role text not null default 'teacher' check (role in ('school_admin', 'teacher')),
  added_by_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint chk_school_allowed_emails_lower check (email = lower(trim(email))),
  unique (school_id, email)
);

create index if not exists idx_school_allowed_emails_school_id on public.school_allowed_emails(school_id);
create index if not exists idx_school_allowed_emails_email on public.school_allowed_emails(email);

alter table public.school_allowed_emails enable row level security;

drop policy if exists "school_allowed_emails_admin_manage" on public.school_allowed_emails;
create policy "school_allowed_emails_admin_manage" on public.school_allowed_emails
  for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

drop policy if exists "school_allowed_emails_member_read" on public.school_allowed_emails;
create policy "school_allowed_emails_member_read" on public.school_allowed_emails
  for select to authenticated
  using (public.is_active_school_member(school_id));

-- =========================================================================
-- 4. Self-service School Onboarding Requests (approved by Platform Admin)
-- =========================================================================
create table if not exists public.school_onboarding_requests (
  id uuid primary key default gen_random_uuid(),
  requester_user_id uuid not null references auth.users(id) on delete cascade,
  requester_email text not null,
  requester_name text not null,
  school_name text not null,
  country_code text not null default 'GB',
  requested_domain text,
  estimated_teachers integer check (estimated_teachers is null or estimated_teachers >= 1),
  estimated_students integer check (estimated_students is null or estimated_students >= 1),
  notes text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  approved_school_id uuid references public.schools(id) on delete set null,
  reviewed_by_user_id uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_school_onboarding_requests_requester on public.school_onboarding_requests(requester_user_id);
create index if not exists idx_school_onboarding_requests_status on public.school_onboarding_requests(status);

drop trigger if exists trg_school_onboarding_requests_updated_at on public.school_onboarding_requests;
create trigger trg_school_onboarding_requests_updated_at
  before update on public.school_onboarding_requests
  for each row execute function public.mythiko_touch_updated_at();

alter table public.school_onboarding_requests enable row level security;

drop policy if exists "school_onboarding_requests_self_read" on public.school_onboarding_requests;
create policy "school_onboarding_requests_self_read" on public.school_onboarding_requests
  for select to authenticated
  using (
    requester_user_id = (select auth.uid())
    or public.is_platform_admin()
  );

drop policy if exists "school_onboarding_requests_self_insert" on public.school_onboarding_requests;
create policy "school_onboarding_requests_self_insert" on public.school_onboarding_requests
  for insert to authenticated
  with check (requester_user_id = (select auth.uid()));

drop policy if exists "school_onboarding_requests_admin_update" on public.school_onboarding_requests;
create policy "school_onboarding_requests_admin_update" on public.school_onboarding_requests
  for update to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

-- =========================================================================
-- 5. Restrict self-service create_school_and_membership to Platform Admin only
-- =========================================================================
create or replace function public.create_school_and_membership(
  p_school_name text,
  p_country_code text default 'GB',
  p_logo_url text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  return jsonb_build_object(
    'ok', false,
    'code', 'ADMIN_APPROVAL_REQUIRED',
    'error', 'New schools are activated by the Mythiko Chorio team. Please submit a School Onboarding Request.'
  );
end;
$$;

revoke all on function public.create_school_and_membership(text, text, text) from public, anon;
grant execute on function public.create_school_and_membership(text, text, text) to authenticated;

-- =========================================================================
-- 6. Teacher RPC: Request School Onboarding
-- =========================================================================
create or replace function public.request_school_onboarding(
  p_school_name text,
  p_country_code text default 'GB',
  p_requested_domain text default null,
  p_estimated_teachers integer default null,
  p_estimated_students integer default null,
  p_notes text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_email text;
  v_name text;
  v_clean_school text := trim(coalesce(p_school_name, ''));
  v_clean_domain text := lower(trim(regexp_replace(coalesce(p_requested_domain, ''), '^@+', '')));
  v_req public.school_onboarding_requests%rowtype;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Authentication required.');
  end if;
  if exists (select 1 from public.app_memberships where user_id = v_uid and role = 'parent') then
    return jsonb_build_object('ok', false, 'error', 'Please use a Teacher account to request school onboarding.');
  end if;
  if length(v_clean_school) < 2 then
    return jsonb_build_object('ok', false, 'error', 'Please enter your school name.');
  end if;

  if exists (
    select 1 from public.school_onboarding_requests
    where requester_user_id = v_uid and status = 'pending'
  ) then
    return jsonb_build_object('ok', false, 'error', 'You already have a pending onboarding request. Our team will review it shortly.');
  end if;

  select lower(trim(u.email)) into v_email from auth.users u where u.id = v_uid;
  select coalesce(
    (select am.display_name from public.app_memberships am where am.user_id = v_uid and am.role = 'teacher' limit 1),
    'Teacher'
  ) into v_name;

  insert into public.school_onboarding_requests (
    requester_user_id,
    requester_email,
    requester_name,
    school_name,
    country_code,
    requested_domain,
    estimated_teachers,
    estimated_students,
    notes
  )
  values (
    v_uid,
    coalesce(v_email, ''),
    v_name,
    v_clean_school,
    coalesce(nullif(trim(p_country_code), ''), 'GB'),
    nullif(v_clean_domain, ''),
    p_estimated_teachers,
    p_estimated_students,
    nullif(trim(coalesce(p_notes, '')), '')
  )
  returning * into v_req;

  return jsonb_build_object(
    'ok', true,
    'request', jsonb_build_object(
      'id', v_req.id,
      'schoolName', v_req.school_name,
      'countryCode', v_req.country_code,
      'requestedDomain', v_req.requested_domain,
      'estimatedTeachers', v_req.estimated_teachers,
      'estimatedStudents', v_req.estimated_students,
      'notes', v_req.notes,
      'status', v_req.status,
      'createdAt', v_req.created_at
    )
  );
end;
$$;

revoke all on function public.request_school_onboarding(text, text, text, integer, integer, text) from public, anon;
grant execute on function public.request_school_onboarding(text, text, text, integer, integer, text) to authenticated;

-- =========================================================================
-- 7. Teacher RPC: Resolve / Auto-Link School Access (Domain or Email Allowlist)
-- =========================================================================
create or replace function public.resolve_teacher_school_access()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_email text;
  v_domain text;
  v_mem public.school_memberships%rowtype;
  v_school public.schools%rowtype;
  v_allowed public.school_allowed_emails%rowtype;
  v_target_role text := 'teacher';
  v_active_teachers int := 0;
  v_req public.school_onboarding_requests%rowtype;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Authentication required.');
  end if;

  if exists (select 1 from public.app_memberships where user_id = v_uid and role = 'parent') then
    return jsonb_build_object('ok', false, 'error', 'This email is registered as a Parent account.');
  end if;

  -- 1. Already an active member of a school?
  select sm.* into v_mem
  from public.school_memberships sm
  where sm.user_id = v_uid and sm.status = 'active'
  order by sm.created_at asc
  limit 1;

  if found then
    select * into v_school from public.schools where id = v_mem.school_id;
    if found then
      return jsonb_build_object(
        'ok', true,
        'matched', true,
        'autoLinked', false,
        'school', jsonb_build_object(
          'id', v_school.id,
          'name', v_school.name,
          'countryCode', v_school.country_code,
          'logoUrl', v_school.logo_url,
          'teacherJoinCode', v_school.teacher_join_code,
          'role', v_mem.role,
          'accessStatus', v_school.access_status,
          'planTier', v_school.plan_tier,
          'allowedDomains', v_school.allowed_domains,
          'maxTeachers', v_school.max_teachers,
          'maxStudents', v_school.max_students
        )
      );
    end if;
  end if;

  select lower(trim(u.email)) into v_email from auth.users u where u.id = v_uid;
  if v_email is not null and position('@' in v_email) > 1 then
    v_domain := split_part(v_email, '@', 2);
  end if;

  -- 2. Try exact email allowlist match first (for schools without custom domains or explicit invites)
  if v_email is not null then
    select sae.* into v_allowed
    from public.school_allowed_emails sae
    join public.schools s on s.id = sae.school_id
    where sae.email = v_email
      and s.access_status in ('active', 'trial')
    order by sae.created_at asc
    limit 1;

    if found then
      select * into v_school from public.schools where id = v_allowed.school_id;
      v_target_role := v_allowed.role;
    end if;
  end if;

  -- 3. Fallback to custom school domain match
  if v_school.id is null and v_domain is not null and length(v_domain) > 2 then
    select * into v_school
    from public.schools s
    where v_domain = any(s.allowed_domains)
      and s.access_status in ('active', 'trial')
    order by s.created_at asc
    limit 1;

    if found then
      -- First teacher in a domain-onboarded school becomes school_admin; subsequent teachers become teacher
      select count(*) into v_active_teachers
      from public.school_memberships sm
      where sm.school_id = v_school.id and sm.status = 'active';
      v_target_role := case when v_active_teachers = 0 then 'school_admin' else 'teacher' end;
    end if;
  end if;

  -- If matched via email allowlist or domain, verify not revoked and within teacher seat cap
  if v_school.id is not null then
    if exists (
      select 1 from public.school_memberships sm
      where sm.school_id = v_school.id and sm.user_id = v_uid and sm.status = 'revoked'
    ) then
      return jsonb_build_object('ok', false, 'error', 'Your access to this school was removed. Please contact your school admin.');
    end if;

    select count(*) into v_active_teachers
    from public.school_memberships sm
    where sm.school_id = v_school.id and sm.status = 'active';

    if v_school.max_teachers is not null and v_active_teachers >= v_school.max_teachers then
      return jsonb_build_object(
        'ok', false,
        'code', 'TEACHER_CAP_REACHED',
        'error', format('%s has reached its teacher seat limit (%s). Please contact the Mythiko Chorio team to add more seats.', v_school.name, v_school.max_teachers)
      );
    end if;

    insert into public.school_memberships (school_id, user_id, role, status)
    values (v_school.id, v_uid, v_target_role, 'active')
    on conflict (school_id, user_id) do nothing;

    return jsonb_build_object(
      'ok', true,
      'matched', true,
      'autoLinked', true,
      'school', jsonb_build_object(
        'id', v_school.id,
        'name', v_school.name,
        'countryCode', v_school.country_code,
        'logoUrl', v_school.logo_url,
        'teacherJoinCode', v_school.teacher_join_code,
        'role', v_target_role,
        'accessStatus', v_school.access_status,
        'planTier', v_school.plan_tier,
        'allowedDomains', v_school.allowed_domains,
        'maxTeachers', v_school.max_teachers,
        'maxStudents', v_school.max_students
      )
    );
  end if;

  -- 4. Not matched yet — return latest onboarding request (if any)
  select * into v_req
  from public.school_onboarding_requests
  where requester_user_id = v_uid
  order by created_at desc
  limit 1;

  return jsonb_build_object(
    'ok', true,
    'matched', false,
    'autoLinked', false,
    'pendingRequest', case
      when v_req.id is not null then jsonb_build_object(
        'id', v_req.id,
        'schoolName', v_req.school_name,
        'countryCode', v_req.country_code,
        'requestedDomain', v_req.requested_domain,
        'estimatedTeachers', v_req.estimated_teachers,
        'estimatedStudents', v_req.estimated_students,
        'notes', v_req.notes,
        'status', v_req.status,
        'createdAt', v_req.created_at
      )
      else null
    end
  );
end;
$$;

revoke all on function public.resolve_teacher_school_access() from public, anon;
grant execute on function public.resolve_teacher_school_access() to authenticated;

-- =========================================================================
-- 8. Upgrade join_school_by_code to enforce access_status & max_teachers cap
-- =========================================================================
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
  v_existing_status text;
  v_active_teachers int := 0;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Authentication required.');
  end if;
  if exists (select 1 from public.app_memberships where user_id = v_uid and role = 'parent') then
    return jsonb_build_object('ok', false, 'error', 'This email is registered as a Parent account. Please use a school email.');
  end if;

  select * into v_school from public.schools where upper(teacher_join_code) = v_code limit 1;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'School join code not found.');
  end if;

  if v_school.access_status = 'paused' then
    return jsonb_build_object('ok', false, 'error', 'This school workspace is currently paused. Please contact your school admin or Mythiko Chorio support.');
  end if;

  select sm.status into v_existing_status
  from public.school_memberships sm
  where sm.school_id = v_school.id and sm.user_id = v_uid;

  if v_existing_status = 'revoked' then
    return jsonb_build_object('ok', false, 'error', 'Your access to this school was removed. Please contact your school admin.');
  end if;

  if v_existing_status is null then
    select count(*) into v_active_teachers
    from public.school_memberships sm
    where sm.school_id = v_school.id and sm.status = 'active';

    if v_school.max_teachers is not null and v_active_teachers >= v_school.max_teachers then
      return jsonb_build_object(
        'ok', false,
        'error', format('%s has reached its teacher seat limit (%s). Please contact Mythiko Chorio to expand seats.', v_school.name, v_school.max_teachers)
      );
    end if;

    insert into public.school_memberships (school_id, user_id, role, status)
    values (v_school.id, v_uid, 'teacher', 'active')
    on conflict (school_id, user_id) do nothing;
  end if;

  return jsonb_build_object(
    'ok', true,
    'school', jsonb_build_object(
      'id', v_school.id,
      'name', v_school.name,
      'countryCode', v_school.country_code,
      'logoUrl', v_school.logo_url,
      'teacherJoinCode', v_school.teacher_join_code,
      'role', coalesce((select role from public.school_memberships where school_id = v_school.id and user_id = v_uid), 'teacher'),
      'accessStatus', v_school.access_status,
      'planTier', v_school.plan_tier,
      'allowedDomains', v_school.allowed_domains,
      'maxTeachers', v_school.max_teachers,
      'maxStudents', v_school.max_students
    )
  );
end;
$$;

revoke all on function public.join_school_by_code(text) from public, anon;
grant execute on function public.join_school_by_code(text) to authenticated;

-- =========================================================================
-- 9. Upgrade link_child_by_class_code to enforce school access_status & max_students
-- =========================================================================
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
  v_school public.schools%rowtype;
  v_invite_id uuid := null;
  v_invite_classroom_id uuid := null;
  v_current_students int := 0;
  v_already_in_school boolean := false;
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

  select pi.id, pi.classroom_id into v_invite_id, v_invite_classroom_id
  from public.parent_invites pi
  where upper(pi.invite_code) = v_code
    and pi.expires_at > now()
    and pi.redeemed_at is null
  limit 1;

  if v_invite_classroom_id is not null then
    select * into v_class from public.classrooms where id = v_invite_classroom_id;
  end if;

  if v_class.id is null then
    select * into v_class
    from public.classrooms
    where upper(class_code) = v_code
    limit 1;
  end if;

  if v_class.id is null then
    return jsonb_build_object('ok', false, 'error', 'Class code or invite code not found.');
  end if;

  if v_class.school_id is not null then
    select * into v_school from public.schools where id = v_class.school_id;
    if found then
      if v_school.access_status = 'paused' then
        return jsonb_build_object('ok', false, 'error', 'This school is currently paused and not accepting new links.');
      end if;

      if v_school.max_students is not null then
        select exists (
          select 1
          from public.child_profiles cp
          join public.classrooms c on c.id = cp.classroom_id
          where cp.id = p_child_id and c.school_id = v_school.id
        ) into v_already_in_school;

        if not v_already_in_school then
          select count(*) into v_current_students
          from public.child_profiles cp
          join public.classrooms c on c.id = cp.classroom_id
          where c.school_id = v_school.id;

          if v_current_students >= v_school.max_students then
            return jsonb_build_object(
              'ok', false,
              'error', format('%s has reached its student seat limit (%s). Please ask your teacher to contact Mythiko Chorio.', v_school.name, v_school.max_students)
            );
          end if;
        end if;
      end if;
    end if;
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

revoke all on function public.link_child_by_class_code(uuid, text, text) from public, anon;
grant execute on function public.link_child_by_class_code(uuid, text, text) to authenticated;

-- =========================================================================
-- 10. Platform Admin RPCs (Owner Dashboard, Create/Update School, Allowlists, Requests)
-- =========================================================================
create or replace function public.admin_list_dashboard()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_schools jsonb;
  v_requests jsonb;
  v_summary jsonb;
begin
  if not public.is_platform_admin() then
    return jsonb_build_object('ok', false, 'error', 'Platform admin access required.');
  end if;

  select jsonb_build_object(
    'totalSchools', (select count(*)::int from public.schools),
    'activeSchools', (select count(*)::int from public.schools where access_status = 'active'),
    'trialSchools', (select count(*)::int from public.schools where access_status = 'trial'),
    'pausedSchools', (select count(*)::int from public.schools where access_status = 'paused'),
    'totalTeachers', (select count(distinct user_id)::int from public.school_memberships where status = 'active'),
    'totalClassrooms', (select count(*)::int from public.classrooms where school_id is not null),
    'totalStudents', (select count(*)::int from public.child_profiles cp join public.classrooms c on c.id = cp.classroom_id where c.school_id is not null),
    'totalFamilies', (select count(distinct cp.family_id)::int from public.child_profiles cp join public.classrooms c on c.id = cp.classroom_id where c.school_id is not null),
    'pendingRequests', (select count(*)::int from public.school_onboarding_requests where status = 'pending')
  ) into v_summary;

  select coalesce(jsonb_agg(row_to_json(t) order by t."createdAt" desc), '[]'::jsonb)
  into v_schools
  from (
    select
      s.id as "id",
      s.name as "name",
      s.country_code as "countryCode",
      s.logo_url as "logoUrl",
      s.teacher_join_code as "teacherJoinCode",
      s.access_status as "accessStatus",
      s.plan_tier as "planTier",
      s.allowed_domains as "allowedDomains",
      s.max_teachers as "maxTeachers",
      s.max_students as "maxStudents",
      s.admin_notes as "adminNotes",
      s.created_at as "createdAt",
      (select count(*)::int from public.school_memberships sm where sm.school_id = s.id and sm.status = 'active') as "teacherCount",
      (select count(*)::int from public.classrooms c where c.school_id = s.id) as "classroomCount",
      (select count(*)::int from public.child_profiles cp join public.classrooms c on c.id = cp.classroom_id where c.school_id = s.id) as "studentCount",
      (select count(distinct cp.family_id)::int from public.child_profiles cp join public.classrooms c on c.id = cp.classroom_id where c.school_id = s.id) as "familyCount",
      coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', sae.id,
          'email', sae.email,
          'role', sae.role,
          'createdAt', sae.created_at
        ) order by sae.created_at asc)
        from public.school_allowed_emails sae
        where sae.school_id = s.id
      ), '[]'::jsonb) as "allowedEmails",
      coalesce((
        select jsonb_agg(jsonb_build_object(
          'userId', sm.user_id,
          'displayName', coalesce(
            (select am.display_name from public.app_memberships am where am.user_id = sm.user_id and am.role = 'teacher' limit 1),
            'Teacher'
          ),
          'email', coalesce((select u.email from auth.users u where u.id = sm.user_id), ''),
          'role', sm.role,
          'status', sm.status,
          'classCount', (select count(*)::int from public.classrooms c where c.school_id = s.id and c.teacher_user_id = sm.user_id),
          'studentCount', (select count(*)::int from public.child_profiles cp join public.classrooms c on c.id = cp.classroom_id where c.school_id = s.id and c.teacher_user_id = sm.user_id),
          'joinedAt', sm.created_at
        ) order by sm.role asc, sm.created_at asc)
        from public.school_memberships sm
        where sm.school_id = s.id
      ), '[]'::jsonb) as "teachers"
    from public.schools s
  ) t;

  select coalesce(jsonb_agg(row_to_json(r) order by (r."status" = 'pending') desc, r."createdAt" desc), '[]'::jsonb)
  into v_requests
  from (
    select
      req.id as "id",
      req.requester_user_id as "requesterUserId",
      req.requester_email as "requesterEmail",
      req.requester_name as "requesterName",
      req.school_name as "schoolName",
      req.country_code as "countryCode",
      req.requested_domain as "requestedDomain",
      req.estimated_teachers as "estimatedTeachers",
      req.estimated_students as "estimatedStudents",
      req.notes as "notes",
      req.status as "status",
      req.approved_school_id as "approvedSchoolId",
      req.reviewed_at as "reviewedAt",
      req.created_at as "createdAt"
    from public.school_onboarding_requests req
  ) r;

  return jsonb_build_object(
    'ok', true,
    'summary', v_summary,
    'schools', v_schools,
    'requests', v_requests
  );
end;
$$;

create or replace function public.admin_create_school(
  p_name text,
  p_country_code text default 'GB',
  p_access_status text default 'active',
  p_plan_tier text default 'pilot',
  p_allowed_domains text[] default '{}'::text[],
  p_allowed_emails text[] default '{}'::text[],
  p_max_teachers integer default null,
  p_max_students integer default null,
  p_admin_notes text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_clean_name text := trim(coalesce(p_name, ''));
  v_code text;
  v_domains text[];
  v_school public.schools%rowtype;
  v_email text;
  v_existing_uid uuid;
begin
  if not public.is_platform_admin() then
    return jsonb_build_object('ok', false, 'error', 'Platform admin access required.');
  end if;
  if length(v_clean_name) < 2 then
    return jsonb_build_object('ok', false, 'error', 'Please enter a school name.');
  end if;
  if p_access_status not in ('active', 'trial', 'paused') then
    return jsonb_build_object('ok', false, 'error', 'Invalid access status.');
  end if;
  if p_plan_tier not in ('pilot', 'starter', 'school', 'enterprise') then
    return jsonb_build_object('ok', false, 'error', 'Invalid plan tier.');
  end if;

  select coalesce(array_agg(distinct lower(trim(regexp_replace(d, '^@+', '')))), '{}'::text[])
  into v_domains
  from unnest(coalesce(p_allowed_domains, '{}'::text[])) as d
  where length(trim(regexp_replace(d, '^@+', ''))) >= 3;

  v_code := 'SCH-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 5));

  insert into public.schools (
    name,
    country_code,
    teacher_join_code,
    created_by_user_id,
    access_status,
    plan_tier,
    allowed_domains,
    max_teachers,
    max_students,
    admin_notes
  )
  values (
    v_clean_name,
    coalesce(nullif(trim(p_country_code), ''), 'GB'),
    v_code,
    v_uid,
    p_access_status,
    p_plan_tier,
    v_domains,
    p_max_teachers,
    p_max_students,
    nullif(trim(coalesce(p_admin_notes, '')), '')
  )
  returning * into v_school;

  -- Add any pre-approved teacher emails and auto-link already-registered teachers
  foreach v_email in array coalesce(p_allowed_emails, '{}'::text[]) loop
    v_email := lower(trim(v_email));
    if length(v_email) >= 5 and position('@' in v_email) > 1 then
      insert into public.school_allowed_emails (school_id, email, role, added_by_user_id)
      values (v_school.id, v_email, 'teacher', v_uid)
      on conflict (school_id, email) do nothing;

      select u.id into v_existing_uid
      from auth.users u
      where lower(trim(u.email)) = v_email
        and not exists (select 1 from public.app_memberships am where am.user_id = u.id and am.role = 'parent')
      limit 1;

      if v_existing_uid is not null then
        insert into public.school_memberships (school_id, user_id, role, status)
        values (v_school.id, v_existing_uid, 'teacher', 'active')
        on conflict (school_id, user_id) do nothing;
      end if;
    end if;
  end loop;

  return jsonb_build_object(
    'ok', true,
    'schoolId', v_school.id,
    'teacherJoinCode', v_school.teacher_join_code
  );
end;
$$;

create or replace function public.admin_update_school(
  p_school_id uuid,
  p_name text default null,
  p_country_code text default null,
  p_access_status text default null,
  p_plan_tier text default null,
  p_allowed_domains text[] default null,
  p_max_teachers integer default null,
  p_max_students integer default null,
  p_clear_max_teachers boolean default false,
  p_clear_max_students boolean default false,
  p_admin_notes text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_domains text[];
begin
  if not public.is_platform_admin() then
    return jsonb_build_object('ok', false, 'error', 'Platform admin access required.');
  end if;

  if p_access_status is not null and p_access_status not in ('active', 'trial', 'paused') then
    return jsonb_build_object('ok', false, 'error', 'Invalid access status.');
  end if;
  if p_plan_tier is not null and p_plan_tier not in ('pilot', 'starter', 'school', 'enterprise') then
    return jsonb_build_object('ok', false, 'error', 'Invalid plan tier.');
  end if;

  if p_allowed_domains is not null then
    select coalesce(array_agg(distinct lower(trim(regexp_replace(d, '^@+', '')))), '{}'::text[])
    into v_domains
    from unnest(p_allowed_domains) as d
    where length(trim(regexp_replace(d, '^@+', ''))) >= 3;
  end if;

  update public.schools
  set
    name = coalesce(nullif(trim(p_name), ''), name),
    country_code = coalesce(nullif(trim(p_country_code), ''), country_code),
    access_status = coalesce(p_access_status, access_status),
    plan_tier = coalesce(p_plan_tier, plan_tier),
    allowed_domains = coalesce(v_domains, allowed_domains),
    max_teachers = case when p_clear_max_teachers then null else coalesce(p_max_teachers, max_teachers) end,
    max_students = case when p_clear_max_students then null else coalesce(p_max_students, max_students) end,
    admin_notes = case when p_admin_notes is not null then nullif(trim(p_admin_notes), '') else admin_notes end,
    updated_at = pg_catalog.now()
  where id = p_school_id;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'School not found.');
  end if;

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.admin_add_school_email(
  p_school_id uuid,
  p_email text,
  p_role text default 'teacher'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_email text := lower(trim(coalesce(p_email, '')));
  v_existing_uid uuid;
begin
  if not public.is_platform_admin() then
    return jsonb_build_object('ok', false, 'error', 'Platform admin access required.');
  end if;
  if length(v_email) < 5 or position('@' in v_email) <= 1 then
    return jsonb_build_object('ok', false, 'error', 'Please enter a valid teacher email address.');
  end if;
  if p_role not in ('school_admin', 'teacher') then
    return jsonb_build_object('ok', false, 'error', 'Invalid teacher role.');
  end if;

  insert into public.school_allowed_emails (school_id, email, role, added_by_user_id)
  values (p_school_id, v_email, p_role, v_uid)
  on conflict (school_id, email) do update set role = excluded.role;

  -- If this teacher already has an account, link them immediately
  select u.id into v_existing_uid
  from auth.users u
  where lower(trim(u.email)) = v_email
    and not exists (select 1 from public.app_memberships am where am.user_id = u.id and am.role = 'parent')
  limit 1;

  if v_existing_uid is not null then
    insert into public.school_memberships (school_id, user_id, role, status)
    values (p_school_id, v_existing_uid, p_role, 'active')
    on conflict (school_id, user_id) do update set status = 'active', role = excluded.role;
  end if;

  return jsonb_build_object('ok', true, 'linkedExistingUser', v_existing_uid is not null);
end;
$$;

create or replace function public.admin_remove_school_email(
  p_school_id uuid,
  p_email_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_platform_admin() then
    return jsonb_build_object('ok', false, 'error', 'Platform admin access required.');
  end if;

  delete from public.school_allowed_emails
  where id = p_email_id and school_id = p_school_id;

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.admin_review_school_request(
  p_request_id uuid,
  p_decision text,
  p_access_status text default 'active',
  p_plan_tier text default 'pilot',
  p_allowed_domains text[] default null,
  p_max_teachers integer default null,
  p_max_students integer default null,
  p_admin_notes text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_req public.school_onboarding_requests%rowtype;
  v_domains text[];
  v_code text;
  v_school public.schools%rowtype;
begin
  if not public.is_platform_admin() then
    return jsonb_build_object('ok', false, 'error', 'Platform admin access required.');
  end if;
  if p_decision not in ('approved', 'declined') then
    return jsonb_build_object('ok', false, 'error', 'Invalid decision.');
  end if;

  select * into v_req from public.school_onboarding_requests where id = p_request_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Onboarding request not found.');
  end if;
  if v_req.status <> 'pending' then
    return jsonb_build_object('ok', false, 'error', 'This request has already been reviewed.');
  end if;

  if p_decision = 'declined' then
    update public.school_onboarding_requests
    set status = 'declined',
        reviewed_by_user_id = v_uid,
        reviewed_at = pg_catalog.now()
    where id = p_request_id;
    return jsonb_build_object('ok', true, 'status', 'declined');
  end if;

  -- Approve: create school & link requester as school_admin
  if p_allowed_domains is not null then
    select coalesce(array_agg(distinct lower(trim(regexp_replace(d, '^@+', '')))), '{}'::text[])
    into v_domains
    from unnest(p_allowed_domains) as d
    where length(trim(regexp_replace(d, '^@+', ''))) >= 3;
  elsif v_req.requested_domain is not null and length(trim(v_req.requested_domain)) >= 3 then
    v_domains := array[lower(trim(regexp_replace(v_req.requested_domain, '^@+', '')))];
  else
    v_domains := '{}'::text[];
  end if;

  v_code := 'SCH-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 5));

  insert into public.schools (
    name,
    country_code,
    teacher_join_code,
    created_by_user_id,
    access_status,
    plan_tier,
    allowed_domains,
    max_teachers,
    max_students,
    admin_notes
  )
  values (
    v_req.school_name,
    v_req.country_code,
    v_code,
    v_uid,
    coalesce(p_access_status, 'active'),
    coalesce(p_plan_tier, 'pilot'),
    v_domains,
    p_max_teachers,
    p_max_students,
    nullif(trim(coalesce(p_admin_notes, '')), '')
  )
  returning * into v_school;

  -- Link requesting teacher as school_admin
  insert into public.school_memberships (school_id, user_id, role, status)
  values (v_school.id, v_req.requester_user_id, 'school_admin', 'active')
  on conflict (school_id, user_id) do update set status = 'active', role = 'school_admin';

  -- Also add requester's email to allowlist for auditability
  if length(trim(coalesce(v_req.requester_email, ''))) >= 5 then
    insert into public.school_allowed_emails (school_id, email, role, added_by_user_id)
    values (v_school.id, lower(trim(v_req.requester_email)), 'school_admin', v_uid)
    on conflict (school_id, email) do nothing;
  end if;

  update public.school_onboarding_requests
  set status = 'approved',
      approved_school_id = v_school.id,
      reviewed_by_user_id = v_uid,
      reviewed_at = pg_catalog.now()
  where id = p_request_id;

  return jsonb_build_object(
    'ok', true,
    'status', 'approved',
    'schoolId', v_school.id,
    'teacherJoinCode', v_school.teacher_join_code
  );
end;
$$;

revoke all on function public.admin_list_dashboard() from public, anon;
revoke all on function public.admin_create_school(text, text, text, text, text[], text[], integer, integer, text) from public, anon;
revoke all on function public.admin_update_school(uuid, text, text, text, text, text[], integer, integer, boolean, boolean, text) from public, anon;
revoke all on function public.admin_add_school_email(uuid, text, text) from public, anon;
revoke all on function public.admin_remove_school_email(uuid, uuid) from public, anon;
revoke all on function public.admin_review_school_request(uuid, text, text, text, text[], integer, integer, text) from public, anon;

grant execute on function public.admin_list_dashboard() to authenticated;
grant execute on function public.admin_create_school(text, text, text, text, text[], text[], integer, integer, text) to authenticated;
grant execute on function public.admin_update_school(uuid, text, text, text, text, text[], integer, integer, boolean, boolean, text) to authenticated;
grant execute on function public.admin_add_school_email(uuid, text, text) to authenticated;
grant execute on function public.admin_remove_school_email(uuid, uuid) to authenticated;
grant execute on function public.admin_review_school_request(uuid, text, text, text, text[], integer, integer, text) to authenticated;
