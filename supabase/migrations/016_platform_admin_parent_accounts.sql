-- Mythiko Chorio EU: Platform Admin Parent & Student Account Visibility
-- Target Region: eu-west-3 (Paris, EU/EEA)
-- Extends public.admin_list_dashboard() so Platform Admins can inspect:
--   1. All Parent accounts (families + parent app_memberships), whether school-linked or self-paced
--   2. Every Student / Child profile created under each parent (age, progress, stars, laurels, school/class link)
--   3. Parent & Student summary KPIs alongside the existing School Admin metrics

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
  v_parents jsonb;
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
    'pendingRequests', (select count(*)::int from public.school_onboarding_requests where status = 'pending'),
    'totalParentAccounts', (
      select count(*)::int from (
        select f.owner_user_id as user_id from public.families f
        union
        select am.user_id from public.app_memberships am where am.role = 'parent'
      ) pu
    ),
    'totalChildProfiles', (select count(*)::int from public.child_profiles),
    'schoolLinkedStudents', (select count(*)::int from public.child_profiles where classroom_id is not null),
    'selfPacedStudents', (select count(*)::int from public.child_profiles where classroom_id is null),
    'parentsWithSchoolLink', (select count(distinct family_id)::int from public.child_profiles where classroom_id is not null),
    'activeChildrenLast7Days', (
      select count(*)::int
      from public.child_profiles
      where last_active >= pg_catalog.now() - interval '7 days'
    )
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

  with parent_users as (
    select f.owner_user_id as user_id from public.families f
    union
    select am.user_id from public.app_memberships am where am.role = 'parent'
  )
  select coalesce(jsonb_agg(row_to_json(p) order by p."createdAt" desc), '[]'::jsonb)
  into v_parents
  from (
    select
      pu.user_id as "userId",
      f.id as "familyId",
      coalesce(
        nullif(trim(f.parent_name), ''),
        nullif(trim((
          select am.display_name
          from public.app_memberships am
          where am.user_id = pu.user_id and am.role = 'parent'
          order by am.created_at asc
          limit 1
        )), ''),
        'Parent'
      ) as "parentName",
      coalesce(u.email, '') as "email",
      coalesce(f.created_at, u.created_at) as "createdAt",
      u.last_sign_in_at as "lastSignInAt",
      coalesce(f.daily_limit_minutes, 45) as "dailyLimitMinutes",
      coalesce(f.daily_limit_enabled, true) as "dailyLimitEnabled",
      coalesce(f.bedtime_mode_enabled, true) as "bedtimeModeEnabled",
      coalesce(f.bedtime_story_time, '19:30') as "bedtimeStoryTime",
      (
        f.id is not null and (
          exists (select 1 from public.family_parent_pins fp where fp.family_id = f.id)
          or f.parent_pin_hash is not null
        )
      ) as "hasParentPin",
      case
        when f.id is null then 0
        else (select count(*)::int from public.child_profiles cp where cp.family_id = f.id)
      end as "childCount",
      case
        when f.id is null then 0
        else (select count(*)::int from public.child_profiles cp where cp.family_id = f.id and cp.classroom_id is not null)
      end as "linkedChildCount",
      case
        when f.id is null then '[]'::jsonb
        else coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', cp.id,
            'displayName', cp.display_name,
            'age', cp.age,
            'wearable', cp.greek_wearable,
            'companion', cp.mythic_companion,
            'starBalance', cp.star_balance,
            'laurelPoints', cp.laurel_points,
            'streakDays', cp.streak_days,
            'dailyMinutesToday', cp.daily_minutes_today,
            'completedLevelsCount', (
              select count(*)::int
              from public.child_level_progress clp
              where clp.child_id = cp.id and clp.completed = true
            ),
            'classroomId', cp.classroom_id,
            'className', c.class_name,
            'schoolId', c.school_id,
            'schoolName', coalesce(s.name, c.school_name),
            'lastActive', cp.last_active,
            'createdAt', cp.created_at
          ) order by cp.created_at asc)
          from public.child_profiles cp
          left join public.classrooms c on c.id = cp.classroom_id
          left join public.schools s on s.id = c.school_id
          where cp.family_id = f.id
        ), '[]'::jsonb)
      end as "children"
    from parent_users pu
    left join auth.users u on u.id = pu.user_id
    left join public.families f on f.owner_user_id = pu.user_id
  ) p;

  return jsonb_build_object(
    'ok', true,
    'summary', v_summary,
    'schools', v_schools,
    'requests', v_requests,
    'parents', v_parents
  );
end;
$$;

revoke all on function public.admin_list_dashboard() from public, anon;
grant execute on function public.admin_list_dashboard() to authenticated;
