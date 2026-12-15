-- Mythiko Chorio EU: School Co-Branding (Logo URL + EU Storage Bucket + Branding RPCs)
-- Target Region: eu-west-3 (Paris, EU/EEA)
-- Not white-label: Mythiko Chorio remains primary brand; connected schools display their logo & name prominently.

-- 1. Add logo_url column to public.schools
alter table public.schools
  add column if not exists logo_url text;

-- 2. Create public read-only EU Storage bucket for school logos (raster images only, max 2 MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'school-logos',
  'school-logos',
  true,
  2097152,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Storage RLS policies for school-logos:
-- Anyone can view logos (needed on /invite/:code, Parent Portal, Teacher Portal, Child UI)
drop policy if exists "school_logos_public_read" on storage.objects;
create policy "school_logos_public_read" on storage.objects
  for select to public
  using (bucket_id = 'school-logos');

-- Only authenticated users can upload/update/delete inside their own uid-prefixed folder
drop policy if exists "school_logos_owner_insert" on storage.objects;
create policy "school_logos_owner_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'school-logos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "school_logos_owner_update" on storage.objects;
create policy "school_logos_owner_update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'school-logos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'school-logos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "school_logos_owner_delete" on storage.objects;
create policy "school_logos_owner_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'school-logos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- 3. Upgrade create_school_and_membership to accept optional p_logo_url
drop function if exists public.create_school_and_membership(text, text);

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
declare
  v_uid uuid := (select auth.uid());
  v_clean_name text := trim(coalesce(p_school_name, ''));
  v_clean_logo text := nullif(trim(coalesce(p_logo_url, '')), '');
  v_code text;
  v_school public.schools%rowtype;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Authentication required.');
  end if;
  if length(v_clean_name) < 2 then
    return jsonb_build_object('ok', false, 'error', 'Please enter a school name.');
  end if;

  if exists (select 1 from public.app_memberships where user_id = v_uid and role = 'parent') then
    return jsonb_build_object('ok', false, 'error', 'This email is registered as a Parent account. Please use a school email for your Teacher account.');
  end if;

  v_code := 'SCH-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 5));

  insert into public.schools (name, country_code, logo_url, teacher_join_code, created_by_user_id)
  values (v_clean_name, coalesce(nullif(trim(p_country_code), ''), 'GB'), v_clean_logo, v_code, v_uid)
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
      'logoUrl', v_school.logo_url,
      'teacherJoinCode', v_school.teacher_join_code,
      'role', 'school_admin'
    )
  );
end;
$$;
revoke all on function public.create_school_and_membership(text, text, text) from public;
revoke execute on function public.create_school_and_membership(text, text, text) from anon;
grant execute on function public.create_school_and_membership(text, text, text) to authenticated;

-- 4. New RPC: Update School Branding (name & logo_url) for School Admins
create or replace function public.update_school_branding(
  p_school_id uuid,
  p_school_name text default null,
  p_logo_url text default null,
  p_clear_logo boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_clean_name text := nullif(trim(coalesce(p_school_name, '')), '');
  v_clean_logo text := nullif(trim(coalesce(p_logo_url, '')), '');
  v_school public.schools%rowtype;
  v_member_role text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Authentication required.');
  end if;

  select sm.role into v_member_role
  from public.school_memberships sm
  where sm.school_id = p_school_id
    and sm.user_id = v_uid
    and sm.status = 'active'
  limit 1;

  if v_member_role is null then
    return jsonb_build_object('ok', false, 'error', 'You do not have permission to update this school.');
  end if;

  if v_member_role <> 'school_admin' and not exists (
    select 1 from public.schools s where s.id = p_school_id and s.created_by_user_id = v_uid
  ) then
    return jsonb_build_object('ok', false, 'error', 'Only a school admin can update school branding.');
  end if;

  update public.schools
  set name = coalesce(v_clean_name, name),
      logo_url = case
        when p_clear_logo then null
        when v_clean_logo is not null then v_clean_logo
        else logo_url
      end,
      updated_at = pg_catalog.now()
  where id = p_school_id
  returning * into v_school;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'School not found.');
  end if;

  -- Keep classroom school_name labels in sync when renamed
  if v_clean_name is not null then
    update public.classrooms
    set school_name = v_school.name,
        updated_at = pg_catalog.now()
    where school_id = v_school.id;
  end if;

  return jsonb_build_object(
    'ok', true,
    'school', jsonb_build_object(
      'id', v_school.id,
      'name', v_school.name,
      'countryCode', v_school.country_code,
      'logoUrl', v_school.logo_url,
      'teacherJoinCode', v_school.teacher_join_code,
      'role', v_member_role
    )
  );
end;
$$;
revoke all on function public.update_school_branding(uuid, text, text, boolean) from public;
revoke execute on function public.update_school_branding(uuid, text, text, boolean) from anon;
grant execute on function public.update_school_branding(uuid, text, text, boolean) to authenticated;

-- 5. Update join_school_by_code to include logoUrl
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
      'logoUrl', v_school.logo_url,
      'teacherJoinCode', v_school.teacher_join_code,
      'role', 'teacher'
    )
  );
end;
$$;
revoke all on function public.join_school_by_code(text) from public;
revoke execute on function public.join_school_by_code(text) from anon;
grant execute on function public.join_school_by_code(text) to authenticated;

-- 6. Update preview_class_invite to include schoolLogoUrl for /invite/:code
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
  v_logo_url text := null;
begin
  if length(v_code) < 3 then
    return jsonb_build_object('ok', false, 'error', 'Please enter a valid class or invite code.');
  end if;

  select * into v_invite
  from public.parent_invites
  where upper(invite_code) = v_code
    and expires_at > now()
    and redeemed_at is null
  limit 1;

  if found then
    select * into v_class from public.classrooms where id = v_invite.classroom_id;
    if found then
      if v_class.school_id is not null then
        select s.logo_url into v_logo_url from public.schools s where s.id = v_class.school_id;
      end if;
      return jsonb_build_object(
        'ok', true,
        'inviteType', 'personal_invite',
        'code', v_invite.invite_code,
        'schoolName', v_class.school_name,
        'schoolLogoUrl', v_logo_url,
        'className', v_class.class_name,
        'teacherDisplayName', v_class.teacher_display_name,
        'childHintName', v_invite.child_hint_name
      );
    end if;
  end if;

  select * into v_class
  from public.classrooms
  where upper(class_code) = v_code
  limit 1;

  if found then
    if v_class.school_id is not null then
      select s.logo_url into v_logo_url from public.schools s where s.id = v_class.school_id;
    end if;
    return jsonb_build_object(
      'ok', true,
      'inviteType', 'class_code',
      'code', v_class.class_code,
      'schoolName', v_class.school_name,
      'schoolLogoUrl', v_logo_url,
      'className', v_class.class_name,
      'teacherDisplayName', v_class.teacher_display_name
    );
  end if;

  return jsonb_build_object('ok', false, 'error', 'Class or invite code not found (or expired).');
end;
$$;
revoke all on function public.preview_class_invite(text) from public;
grant execute on function public.preview_class_invite(text) to anon, authenticated;
