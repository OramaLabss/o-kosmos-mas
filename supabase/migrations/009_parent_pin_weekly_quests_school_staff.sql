-- Mythiko Chorio EU: Parent PIN (server-verified), Weekly Class Quests, School Staff Management
-- Target Region: eu-west-3 (Paris)

-- =========================================================================
-- 1. Parent Gate PIN (bcrypt, stored in a private table with NO client policies)
-- =========================================================================
create table if not exists public.family_parent_pins (
  family_id uuid primary key references public.families(id) on delete cascade,
  pin_hash text not null,
  failed_attempts integer not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);
-- RLS on with zero policies: only SECURITY DEFINER RPCs below can touch it.
alter table public.family_parent_pins enable row level security;

create or replace function public.get_parent_pin_status()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_family_id uuid;
  v_row public.family_parent_pins%rowtype;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Authentication required.');
  end if;
  select f.id into v_family_id from public.families f where f.owner_user_id = v_uid limit 1;
  if v_family_id is null then
    return jsonb_build_object('ok', false, 'error', 'Family not found.');
  end if;
  select * into v_row from public.family_parent_pins where family_id = v_family_id;
  return jsonb_build_object(
    'ok', true,
    'pinSet', found,
    'lockedUntil', case when found then v_row.locked_until else null end
  );
end;
$$;

create or replace function public.set_parent_pin(p_new_pin text, p_current_pin text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_family_id uuid;
  v_row public.family_parent_pins%rowtype;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Authentication required.');
  end if;
  if p_new_pin is null or p_new_pin !~ '^[0-9]{4}$' then
    return jsonb_build_object('ok', false, 'error', 'PIN must be exactly 4 digits.');
  end if;
  select f.id into v_family_id from public.families f where f.owner_user_id = v_uid limit 1;
  if v_family_id is null then
    return jsonb_build_object('ok', false, 'error', 'Family not found.');
  end if;

  select * into v_row from public.family_parent_pins where family_id = v_family_id;
  if found then
    -- Changing an existing PIN requires the current PIN
    if p_current_pin is null or extensions.crypt(p_current_pin, v_row.pin_hash) <> v_row.pin_hash then
      return jsonb_build_object('ok', false, 'error', 'Current PIN is incorrect.');
    end if;
  end if;

  insert into public.family_parent_pins (family_id, pin_hash, failed_attempts, locked_until, updated_at)
  values (v_family_id, extensions.crypt(p_new_pin, extensions.gen_salt('bf', 8)), 0, null, now())
  on conflict (family_id) do update
    set pin_hash = excluded.pin_hash,
        failed_attempts = 0,
        locked_until = null,
        updated_at = now();

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.verify_parent_pin(p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_family_id uuid;
  v_row public.family_parent_pins%rowtype;
  v_attempts integer;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Authentication required.');
  end if;
  select f.id into v_family_id from public.families f where f.owner_user_id = v_uid limit 1;
  if v_family_id is null then
    return jsonb_build_object('ok', false, 'error', 'Family not found.');
  end if;

  select * into v_row from public.family_parent_pins where family_id = v_family_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'pinSet', false, 'error', 'No Parent PIN set yet.');
  end if;

  if v_row.locked_until is not null and v_row.locked_until > now() then
    return jsonb_build_object('ok', false, 'pinSet', true, 'lockedUntil', v_row.locked_until,
      'error', 'Too many attempts. Please wait a few minutes.');
  end if;

  if p_pin is not null and extensions.crypt(p_pin, v_row.pin_hash) = v_row.pin_hash then
    update public.family_parent_pins
      set failed_attempts = 0, locked_until = null
      where family_id = v_family_id;
    return jsonb_build_object('ok', true, 'pinSet', true);
  end if;

  v_attempts := v_row.failed_attempts + 1;
  update public.family_parent_pins
    set failed_attempts = case when v_attempts >= 5 then 0 else v_attempts end,
        locked_until = case when v_attempts >= 5 then now() + interval '5 minutes' else null end
    where family_id = v_family_id;

  return jsonb_build_object(
    'ok', false,
    'pinSet', true,
    'attemptsRemaining', greatest(0, 5 - v_attempts),
    'lockedUntil', case when v_attempts >= 5 then now() + interval '5 minutes' else null end,
    'error', case when v_attempts >= 5 then 'Too many attempts. Locked for 5 minutes.' else 'Incorrect PIN.' end
  );
end;
$$;

revoke all on function public.get_parent_pin_status() from public, anon;
revoke all on function public.set_parent_pin(text, text) from public, anon;
revoke all on function public.verify_parent_pin(text) from public, anon;
grant execute on function public.get_parent_pin_status() to authenticated;
grant execute on function public.set_parent_pin(text, text) to authenticated;
grant execute on function public.verify_parent_pin(text) to authenticated;

-- =========================================================================
-- 2. Weekly Class Quests ("This Week's Quest")
-- =========================================================================
create table if not exists public.class_weekly_quests (
  id uuid primary key default gen_random_uuid(),
  classroom_id uuid not null references public.classrooms(id) on delete cascade,
  quest_type text not null check (quest_type in ('story', 'mini_game', 'odyssey_level')),
  target_id text not null,
  title_el text not null,
  title_en text not null,
  teacher_note text,
  starts_on date not null default current_date,
  ends_on date not null default (current_date + 6),
  created_by_user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on)
);
create index if not exists idx_class_weekly_quests_classroom_dates
  on public.class_weekly_quests(classroom_id, ends_on desc);
create index if not exists idx_class_weekly_quests_created_by
  on public.class_weekly_quests(created_by_user_id);

alter table public.class_weekly_quests enable row level security;

drop policy if exists "weekly_quests_read" on public.class_weekly_quests;
create policy "weekly_quests_read" on public.class_weekly_quests
  for select to authenticated
  using (
    exists (
      select 1 from public.classrooms c
      where c.id = class_weekly_quests.classroom_id
        and c.teacher_user_id = (select auth.uid())
    )
    or exists (
      select 1
      from public.child_profiles cp
      join public.families f on f.id = cp.family_id
      where cp.classroom_id = class_weekly_quests.classroom_id
        and f.owner_user_id = (select auth.uid())
    )
  );

drop policy if exists "weekly_quests_teacher_insert" on public.class_weekly_quests;
create policy "weekly_quests_teacher_insert" on public.class_weekly_quests
  for insert to authenticated
  with check (
    created_by_user_id = (select auth.uid())
    and exists (
      select 1 from public.classrooms c
      where c.id = class_weekly_quests.classroom_id
        and c.teacher_user_id = (select auth.uid())
    )
  );

drop policy if exists "weekly_quests_teacher_delete" on public.class_weekly_quests;
create policy "weekly_quests_teacher_delete" on public.class_weekly_quests
  for delete to authenticated
  using (
    exists (
      select 1 from public.classrooms c
      where c.id = class_weekly_quests.classroom_id
        and c.teacher_user_id = (select auth.uid())
    )
  );

-- =========================================================================
-- 3. School Staff Management (school_admin)
-- =========================================================================
create or replace function public.list_school_staff(p_school_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Authentication required.');
  end if;
  if not public.is_active_school_member(p_school_id) then
    return jsonb_build_object('ok', false, 'error', 'You are not a member of this school.');
  end if;

  return jsonb_build_object(
    'ok', true,
    'staff', coalesce((
      select jsonb_agg(row_to_json(t) order by t."role" asc, t."joinedAt" asc)
      from (
        select
          sm.user_id as "userId",
          sm.role as "role",
          sm.status as "status",
          sm.created_at as "joinedAt",
          coalesce(
            (select am.display_name from public.app_memberships am
              where am.user_id = sm.user_id and am.role = 'teacher' limit 1),
            'Teacher'
          ) as "displayName",
          (select count(*) from public.classrooms c
            where c.teacher_user_id = sm.user_id and c.school_id = sm.school_id)::int as "classCount",
          (select count(*) from public.child_profiles cp
            join public.classrooms c on c.id = cp.classroom_id
            where c.teacher_user_id = sm.user_id and c.school_id = sm.school_id)::int as "studentCount",
          (sm.user_id = v_uid) as "isSelf"
        from public.school_memberships sm
        where sm.school_id = p_school_id
      ) t
    ), '[]'::jsonb)
  );
end;
$$;

create or replace function public.set_school_member_status(
  p_school_id uuid,
  p_user_id uuid,
  p_status text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Authentication required.');
  end if;
  if p_status not in ('active', 'revoked') then
    return jsonb_build_object('ok', false, 'error', 'Invalid status.');
  end if;
  if p_user_id = v_uid then
    return jsonb_build_object('ok', false, 'error', 'You cannot change your own access.');
  end if;
  if not exists (
    select 1 from public.school_memberships sm
    where sm.school_id = p_school_id and sm.user_id = v_uid
      and sm.status = 'active' and sm.role = 'school_admin'
  ) then
    return jsonb_build_object('ok', false, 'error', 'Only a school admin can manage staff.');
  end if;

  update public.school_memberships
    set status = p_status
    where school_id = p_school_id and user_id = p_user_id;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Staff member not found.');
  end if;
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.list_school_staff(uuid) from public, anon;
revoke all on function public.set_school_member_status(uuid, uuid, text) from public, anon;
grant execute on function public.list_school_staff(uuid) to authenticated;
grant execute on function public.set_school_member_status(uuid, uuid, text) to authenticated;

-- 4. Prevent revoked staff from silently re-activating via the Teacher Join Code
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

  select sm.status into v_existing_status
  from public.school_memberships sm
  where sm.school_id = v_school.id and sm.user_id = v_uid;

  if v_existing_status = 'revoked' then
    return jsonb_build_object('ok', false, 'error', 'Your access to this school was removed. Please contact your school admin.');
  end if;

  insert into public.school_memberships (school_id, user_id, role, status)
  values (v_school.id, v_uid, 'teacher', 'active')
  on conflict (school_id, user_id) do nothing;

  return jsonb_build_object(
    'ok', true,
    'school', jsonb_build_object(
      'id', v_school.id,
      'name', v_school.name,
      'countryCode', v_school.country_code,
      'logoUrl', v_school.logo_url,
      'teacherJoinCode', v_school.teacher_join_code,
      'role', coalesce(
        (select sm.role from public.school_memberships sm where sm.school_id = v_school.id and sm.user_id = v_uid),
        'teacher'
      )
    )
  );
end;
$$;
revoke all on function public.join_school_by_code(text) from public, anon;
grant execute on function public.join_school_by_code(text) to authenticated;
