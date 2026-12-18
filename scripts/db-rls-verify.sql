-- Tier 2 Database Migration & RLS Verification Suite
-- Run against local Docker Supabase Postgres after `supabase db reset`:
--   psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f scripts/db-rls-verify.sql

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

-- Verify critical SECURITY DEFINER RPCs exist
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

-- Verify anonymous role cannot read private family, child, or error tables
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
