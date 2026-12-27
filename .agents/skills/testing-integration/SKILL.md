---
name: testing-integration
description: >-
  Authoring and running full-stack Playwright integration tests (e2e/integration/*.spec.ts)
  against ephemeral local Docker Supabase, local Wrangler Worker, and the local outbound
  stub HTTP server. Use for real network + database end-to-end integration tests.
---

# Full-Stack Integration Testing Agent (`e2e/integration/**`)

## Strict Environment Rules (Zero Live Services)
1. **Never hit production or external third-party APIs:** Every integration test MUST execute against:
   - Ephemeral local Docker Supabase (`http://127.0.0.1:54321`, Postgres on `54322`) with all migrations applied via `supabase db reset`.
   - Local Wrangler Worker (`http://127.0.0.1:4173`) built with local Supabase credentials and `ALLOW_LOCAL_TEST_URLS=true`.
   - Local outbound stub HTTP server (`scripts/integration-stub-server.mjs` on `http://127.0.0.1:4199`) capturing Slack, Resend, and Gemini requests.
2. **Reset stub state per test:** Call `POST http://127.0.0.1:4199/__reset` before each test that asserts outbound webhooks, and inspect captured payloads via `GET http://127.0.0.1:4199/__recorded`.
3. **Real DB & RLS assertions:**
   - Sign up and authenticate real users via local GoTrue Auth.
   - Reload pages to verify true Postgres persistence (not just client memory).
   - Verify multi-tenant RLS isolation (Tenant B cannot read Tenant A's family, child, or classroom rows).
   - Verify `app_version` is persisted in `app_error_logs` and `child_learning_events`.
   - Verify Worker `scheduled()` cron delivers aggregate Weekly Pulse (zero PII) to the local Slack stub.
   - Verify Offline Play Mode downloads real `/offline-manifest.json`, operates under `context.setOffline(true)`, and flushes queued progress on `context.setOffline(false)`.
4. **File length & determinism:** Keep each spec **≤ 500 total lines**, use unique per-run test emails/codes so tests never collide, and avoid arbitrary `waitForTimeout` sleeps.

## Verification
1. `npm run test:integration` (against local Docker Supabase + Wrangler + Stub Server)
2. `npm run lint`
