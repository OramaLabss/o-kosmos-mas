---
name: review-pr
description: >-
  Independent code, architecture, security, and test-quality review checklist before
  raising or merging a PR in Mythiko Chorio. Use when reviewing diffs, subagent work,
  or preparing a PR for Ready-for-Review CI.
---

# Independent PR & Architecture Review Agent

Review every changed file against all 6 gates before approving or opening a PR:

## 1. File Structure & SOLID Compliance
- Every non-3D `.ts` / `.tsx` file is **≤ 500 total lines** (`oxlint` strict).
- Only `src/components/canvas/**/*.tsx` is exempted for 3D scenes, synced identically between `scripts/code-rules.json`, `.oxlintrc.json`, and `vitest.unit.config.ts`.
- Zero layering violations (`scripts/layer-check.mjs`) and zero circular imports.
- Every `*.unit.test.ts(x)` has **≤ 10 `vi.mock()` calls** (`scripts/test-hygiene-check.mjs`). If any source file needed workarounds to fit ≤ 10 mocks, require a SOLID refactor instead.

## 2. Test Quality & Coverage
- Tests are strictly separated (`*.unit.test.ts(x)`, `*.component.test.tsx`, `e2e/integration/*.spec.ts`).
- Unit tests cover **public interfaces, unhappy paths, null/empty/malformed boundaries, and fail-fast utilities** — not superficial happy-path line execution.
- `npm run test:unit:coverage` meets **≥ 90%** across lines, statements, functions, and branches.
- Integration tests use **zero live services** (local Docker Supabase + Wrangler + stub server only).

## 3. Security & Privacy (GDPR-K / EU)
- No PII in console logs, Slack/Resend alerts, Weekly Digest SQL, or guest analytics.
- Worker endpoints validate `Origin`, HTTP method, JSON object shape, rate limits, and SSRF protection (`ALLOW_LOCAL_TEST_URLS` never enabled in production `wrangler.jsonc`).
- Supabase migrations enable RLS, pin `set search_path = ''`, revoke `public`/`anon` on `SECURITY DEFINER` RPCs, and update `scripts/db-rls-verify.sql`.

## 4. Observability & PWA Reliability
- `app_version` / `X-App-Version` preserved on all UI calls, error logs, analytics, and Worker logs.
- Mobile bundle budget (`npm run perf:budget`): every lazy route chunk **≤ 60 kB gzipped** and 3D chunks isolated.
- HTML, `/sw.js`, `/version.json`, `/offline-manifest.json`, `/boot-guard.js` keep `Cache-Control: no-store`.

## 5. CI & Cost Discipline
- Draft PRs run only lint, build, perf budget, and unit coverage.
- Ready-for-Review PRs run full component + E2E + Docker integration suites.

## Output Format
Report findings grouped by **Critical / High / Medium / Low** with exact `file:line` references, plus a clear Pass/Block verdict.
