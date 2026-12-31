---
description: Rules for Supabase Postgres migrations, RLS policies, and database verification scripts.
---

# Supabase & Postgres Rules (`supabase/`)

- **Append-only migrations:** Never edit a migration already applied to production unless fixing a broken fresh-reset replay (and verify `supabase db reset` from `001` through latest).
- **Strict RLS & least privilege:**
  - Enable Row Level Security on every user/tenant table.
  - Wrap `auth.uid()` in `(select auth.uid())` for InitPlan caching.
  - Every `SECURITY DEFINER` RPC MUST pin `set search_path = ''`, explicitly qualify schemas (`public.*`, `pg_catalog.*`), and explicitly `revoke all on function ... from public, anon;` (plus `authenticated` for `service_role`-only Worker RPCs).
- **Avoiding PostgREST overload ambiguity:** When adding an optional parameter to an existing RPC, `drop function if exists` the old signature before `create or replace function` with the new default-valued signature.
- **App version column standard:** Any new telemetry, analytics, or error table MUST include an indexed `app_version text` column.
- **Verification:** Add RLS / privilege assertions to `scripts/db-rls-verify.sql` whenever adding a table or `SECURITY DEFINER` RPC.
