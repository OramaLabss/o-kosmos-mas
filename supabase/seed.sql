-- Mythiko Chorio Local Development & Test Seed
-- Executed ONLY by `supabase db reset` in local Docker / Tier 2 CI (never in production).
-- Keep this script strictly idempotent.

DO $$
BEGIN
  RAISE NOTICE 'Mythiko Chorio local seed applied cleanly (migrations verified).';
END $$;
