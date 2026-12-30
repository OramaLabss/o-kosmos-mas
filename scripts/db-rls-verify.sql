-- Tier 2 Database Migration & RLS Verification Suite
-- Run against local Docker Supabase Postgres after `supabase db reset`:
--   psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f scripts/db-rls-verify.sql

-- 1. Verify RLS is enabled with active policies on all sensitive tables
DO $$
DECLARE
  tbl text;
  rls_enabled boolean;
  policy_count integer;
  required_rls_tables text[] := ARRAY[
    'app_memberships',
    'families',
    'child_profiles',
    'schools',
    'classrooms',
    'class_level_releases',
    'parent_invites',
    'app_error_logs'
  ];
BEGIN
  FOREACH tbl IN ARRAY required_rls_tables LOOP
    SELECT c.relrowsecurity
      INTO rls_enabled
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public'
       AND c.relname = tbl;

    IF rls_enabled IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'RLS NOT ENABLED on public.%', tbl;
    END IF;

    SELECT count(*)
      INTO policy_count
      FROM pg_policies
     WHERE schemaname = 'public'
       AND tablename = tbl;

    IF policy_count < 1 THEN
      RAISE EXCEPTION 'NO RLS POLICIES defined on public.%', tbl;
    END IF;
  END LOOP;

  RAISE NOTICE 'OK: All % sensitive public tables have RLS enabled with active policies.', array_length(required_rls_tables, 1);
END $$;

-- 2. Verify critical SECURITY DEFINER RPCs exist
DO $$
DECLARE
  fn text;
  fn_exists boolean;
  required_rpcs text[] := ARRAY[
    'check_platform_admin',
    'resolve_teacher_school_access',
    'get_parent_pin_status',
    'verify_parent_pin'
  ];
BEGIN
  FOREACH fn IN ARRAY required_rpcs LOOP
    SELECT EXISTS (
      SELECT 1
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
       WHERE n.nspname = 'public'
         AND p.proname = fn
    ) INTO fn_exists;

    IF NOT fn_exists THEN
      RAISE EXCEPTION 'MISSING REQUIRED RPC: public.%', fn;
    END IF;
  END LOOP;

  RAISE NOTICE 'OK: All % critical RPC functions exist.', array_length(required_rpcs, 1);
END $$;

-- 3. Verify anonymous role cannot read private family, child, or error tables
BEGIN;
SET LOCAL ROLE anon;

DO $$
DECLARE
  fam_cnt integer;
  child_cnt integer;
  err_cnt integer;
BEGIN
  SELECT count(*) INTO fam_cnt FROM public.families;
  SELECT count(*) INTO child_cnt FROM public.child_profiles;
  SELECT count(*) INTO err_cnt FROM public.app_error_logs;

  IF fam_cnt > 0 OR child_cnt > 0 OR err_cnt > 0 THEN
    RAISE EXCEPTION 'ANON DATA LEAK DETECTED (families=%, children=%, errors=%)', fam_cnt, child_cnt, err_cnt;
  END IF;

  RAISE NOTICE 'OK: anon role sees 0 rows in families, child_profiles, and app_error_logs.';
END $$;
ROLLBACK;

-- 4. Verify cross-tenant authenticated isolation (Parent A vs Parent B, Teacher A vs School B)
BEGIN;

INSERT INTO auth.users (id, aud, role, email, raw_user_meta_data, created_at, updated_at)
VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 'authenticated', 'authenticated', 'parent_a@rls.test', '{"account_role":"parent"}'::jsonb, now(), now()),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2', 'authenticated', 'authenticated', 'parent_b@rls.test', '{"account_role":"parent"}'::jsonb, now(), now()),
  ('cccccccc-cccc-4ccc-8ccc-ccccccccccc3', 'authenticated', 'authenticated', 'teacher_a@rls.test', '{"account_role":"teacher"}'::jsonb, now(), now()),
  ('dddddddd-dddd-4ddd-8ddd-ddddddddddd4', 'authenticated', 'authenticated', 'teacher_b@rls.test', '{"account_role":"teacher"}'::jsonb, now(), now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.families (id, owner_user_id, parent_name)
VALUES
  ('10000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 'Parent A'),
  ('10000000-0000-4000-8000-000000000002', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2', 'Parent B');

INSERT INTO public.child_profiles (id, family_id, display_name, age)
VALUES
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Child A', 6),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', 'Child B', 7);

INSERT INTO public.schools (id, name, country_code, teacher_join_code, created_by_user_id)
VALUES
  ('30000000-0000-4000-8000-000000000001', 'School Alpha', 'GB', 'RLS-ALPHA', 'cccccccc-cccc-4ccc-8ccc-ccccccccccc3'),
  ('30000000-0000-4000-8000-000000000002', 'School Beta', 'GB', 'RLS-BETA', 'dddddddd-dddd-4ddd-8ddd-ddddddddddd4');

INSERT INTO public.school_memberships (school_id, user_id, role, status)
VALUES
  ('30000000-0000-4000-8000-000000000001', 'cccccccc-cccc-4ccc-8ccc-ccccccccccc3', 'school_admin', 'active'),
  ('30000000-0000-4000-8000-000000000002', 'dddddddd-dddd-4ddd-8ddd-ddddddddddd4', 'school_admin', 'active');

INSERT INTO public.classrooms (id, teacher_user_id, school_name, class_name, teacher_display_name, class_code)
VALUES
  ('40000000-0000-4000-8000-000000000001', 'cccccccc-cccc-4ccc-8ccc-ccccccccccc3', 'School Alpha', 'Class A', 'Teacher A', 'RLS-CLS-A'),
  ('40000000-0000-4000-8000-000000000002', 'dddddddd-dddd-4ddd-8ddd-ddddddddddd4', 'School Beta', 'Class B', 'Teacher B', 'RLS-CLS-B');

-- Test as Parent A: must see own family & child, NEVER Parent B's
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1","role":"authenticated"}', true);

DO $$
DECLARE
  own_fam integer;
  other_fam integer;
  own_kid integer;
  other_kid integer;
BEGIN
  SELECT count(*) INTO own_fam FROM public.families WHERE id = '10000000-0000-4000-8000-000000000001';
  SELECT count(*) INTO other_fam FROM public.families WHERE id = '10000000-0000-4000-8000-000000000002';
  SELECT count(*) INTO own_kid FROM public.child_profiles WHERE id = '20000000-0000-4000-8000-000000000001';
  SELECT count(*) INTO other_kid FROM public.child_profiles WHERE id = '20000000-0000-4000-8000-000000000002';

  IF own_fam <> 1 OR own_kid <> 1 THEN
    RAISE EXCEPTION 'PARENT A CANNOT READ OWN DATA (fam=%, kid=%)', own_fam, own_kid;
  END IF;
  IF other_fam > 0 OR other_kid > 0 THEN
    RAISE EXCEPTION 'CROSS-TENANT PARENT LEAK DETECTED (other_fam=%, other_kid=%)', other_fam, other_kid;
  END IF;

  RAISE NOTICE 'OK: Parent A isolated from Parent B (own=1/1, other=0/0).';
END $$;

-- Test as Teacher A: must see own classroom, NEVER Teacher B's classroom or unlinked families
SELECT set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-4ccc-8ccc-ccccccccccc3","role":"authenticated"}', true);

DO $$
DECLARE
  own_cls integer;
  other_cls integer;
  unlinked_kids integer;
BEGIN
  SELECT count(*) INTO own_cls FROM public.classrooms WHERE id = '40000000-0000-4000-8000-000000000001';
  SELECT count(*) INTO other_cls FROM public.classrooms WHERE id = '40000000-0000-4000-8000-000000000002';
  SELECT count(*) INTO unlinked_kids FROM public.child_profiles WHERE id IN ('20000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002');

  IF own_cls <> 1 THEN
    RAISE EXCEPTION 'TEACHER A CANNOT READ OWN CLASSROOM (own_cls=%)', own_cls;
  END IF;
  IF other_cls > 0 OR unlinked_kids > 0 THEN
    RAISE EXCEPTION 'CROSS-TENANT TEACHER LEAK DETECTED (other_cls=%, unlinked_kids=%)', other_cls, unlinked_kids;
  END IF;

  RAISE NOTICE 'OK: Teacher A isolated from School B classroom and unlinked children.';

  -- Non-admin must be denied access to admin_get_activity_retention RPC
  IF coalesce((public.admin_get_activity_retention(30) ->> 'ok')::boolean, false) THEN
    RAISE EXCEPTION 'NON-ADMIN WAS ALLOWED TO CALL admin_get_activity_retention';
  END IF;
  RAISE NOTICE 'OK: Non-admin denied admin_get_activity_retention.';

  -- Authenticated role must NOT have EXECUTE privilege on service-role-only worker_get_weekly_digest
  IF has_function_privilege('authenticated', 'public.worker_get_weekly_digest()', 'EXECUTE') THEN
    RAISE EXCEPTION 'AUTHENTICATED ROLE HAS EXECUTE ON worker_get_weekly_digest';
  END IF;
  IF has_function_privilege('anon', 'public.worker_get_weekly_digest()', 'EXECUTE') THEN
    RAISE EXCEPTION 'ANON ROLE HAS EXECUTE ON worker_get_weekly_digest';
  END IF;
  RAISE NOTICE 'OK: worker_get_weekly_digest is strictly restricted to service_role.';

  -- The same goes for worker_get_wall_status
  IF has_function_privilege('authenticated', 'public.worker_get_wall_status()', 'EXECUTE')
     OR has_function_privilege('anon', 'public.worker_get_wall_status()', 'EXECUTE') THEN
    RAISE EXCEPTION 'A PUBLIC ROLE HAS EXECUTE ON worker_get_wall_status';
  END IF;
  RAISE NOTICE 'OK: worker_get_wall_status is strictly restricted to service_role.';
END $$;

ROLLBACK;
