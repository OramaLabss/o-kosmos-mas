---
name: coding-backend-worker
description: >-
  Coding standards for Cloudflare Workers (worker/**), Pages Functions (functions/api/**),
  and Supabase Postgres SQL migrations (supabase/migrations/**). Use when building or
  modifying Worker routes, cron jobs, alerts, RLS policies, or database RPCs.
---

# Backend, Worker & Database Coding Agent (`worker/`, `functions/`, `supabase/`)

## Cloudflare Worker & API Rules (`worker/**`, `functions/api/**`)
1. **Strict 500-line limit & ≤ 10 deps:** Keep handlers modular (`worker/index.ts`, `worker/security.ts`, `worker/alertDispatch.ts`, `worker/weeklyDigest.ts`).
2. **Defensive boundary checks:** Validate HTTP method, `Origin` (`isAllowedOrigin`), rate limits (`enforceRateLimit`), and JSON body shape (explicitly reject `null`, arrays, primitives, oversized strings).
3. **SSRF & outbound protection:** Only allow `https:` URLs with no embedded credentials and no private/loopback hosts. Local `http://127.0.0.1:*` URLs may ONLY be enabled when `env.ALLOW_LOCAL_TEST_URLS === 'true'` (test-only; never set in production).
4. **Resilient outbound calls:** Wrap every outbound `fetch` with `AbortSignal.timeout(...)` and dispatch fire-and-forget work via `ctx.waitUntil(...)`.
5. **Supabase secret keys:** Send `sb_secret_...` keys in `apikey` ONLY (never `Authorization: Bearer`); legacy `eyJ...` `service_role` JWTs send both.
6. **PII scrubbing & version tracing:** Always run `scrubPiiValue` before logging or dispatching alerts, and propagate `appVersion` from payload or `X-App-Version` header.

## Supabase SQL Migration Rules (`supabase/migrations/**`)
1. **Append-only & fresh-reset safe:** Every migration MUST replay cleanly from `001` via `supabase db reset`.
2. **RLS & SECURITY DEFINER discipline:**
   - Enable RLS on every non-catalog table with `(select auth.uid())` InitPlan caching.
   - Pin `set search_path = ''`, fully qualify `public.*` / `pg_catalog.*`, and `revoke all ... from public, anon` (and `authenticated` for `service_role`-only Worker RPCs).
   - Drop old parameter signatures before adding default parameters to prevent PostgREST overload ambiguity.
3. **Observability schema:** Include an indexed `app_version text` column on all new error, analytics, or telemetry tables.
4. **Update RLS verification:** Add checks to `scripts/db-rls-verify.sql` for any new table or `SECURITY DEFINER` RPC.

## Verification
1. `npm run lint`
2. `npm run test:unit` (including `worker/__tests__` and `functions/api/__tests__` at ≥ 90% coverage)
3. Verify `scripts/db-rls-verify.sql` covers any new SQL security boundaries.
