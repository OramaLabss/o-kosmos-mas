---
description: Rules for Playwright E2E smoke tests and full-stack local integration tests under e2e/.
---

# E2E & Full-Stack Integration Rules (`e2e/`)

- **Two distinct suites:**
  1. `e2e/*.spec.ts` (`playwright.config.ts`, `npm run test:e2e`): fast browser smoke tests with mocked Supabase (`e2e/helpers/supabaseMock.ts`).
  2. `e2e/integration/*.spec.ts` (`playwright.integration.config.ts`, `npm run test:integration`): full-stack integration tests running against **ephemeral local Docker Supabase + local Wrangler Worker + `scripts/integration-stub-server.mjs`**.
- **Zero live services:** Integration tests MUST NEVER contact production Supabase, live Slack, Resend, or Gemini APIs. All outbound calls MUST hit `http://127.0.0.1:4199` and be asserted via `GET /__recorded` (reset between tests via `POST /__reset`).
- **Test features, not implementation:** Interact via accessible roles/labels, verify real Postgres persistence across page reloads, and assert real multi-tenant RLS isolation.
- **CI cadence:** Skipped on Draft PRs; runs automatically on Ready-for-Review PRs, `main` pushes, and Nightly (including WebKit).
