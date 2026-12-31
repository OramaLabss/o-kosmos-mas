---
description: Core repository architecture, file structure, SOLID limits, and 3-tier testing standards for Mythiko Chorio.
---

# Mythiko Chorio — Engineering & Agent Standards

All coding, testing, and review agents operating in this repository MUST follow these rules.

## 1. File Structure, Size & SOLID Limits
- **Strict 500-total-line limit:** Every `.ts` / `.tsx` file MUST be **≤ 500 total lines** (including blank lines and comments), enforced by `.oxlintrc.json` (`eslint/max-lines`).
- **Unified 3D folder exception:** All Three.js / React Three Fiber WebGL scene components MUST live in `src/components/canvas/**/*.tsx`. That exact glob in `scripts/code-rules.json` (`excluded3dGlobs`) is the single source of truth shared by `.oxlintrc.json` and `vitest.unit.config.ts`. Pure math helpers (`*.ts`, e.g. `dollhouseCameraMath.ts`, `roomPhysics.ts`) are NOT excluded.
- **SOLID & ≤ 10 runtime dependencies:** Any non-3D module requiring more than **10** `vi.mock()` calls in its isolated unit test violates Single Responsibility and MUST be refactored before adding tests (enforced by `scripts/test-hygiene-check.mjs`).
- **Architecture layering:** `scripts/layer-check.mjs` enforces clean layer boundaries (`core` → `services` → `store` → `components` / `features`). Zero circular imports (`import/no-cycle`).
- **Mobile bundle budget:** Every lazy route chunk MUST stay **≤ 60 kB gzipped** (`npm run perf:budget`). Never pull admin-only or 3D modules into `usePlatformStore` or the initial entry chunk.
- **Zero-TTS Greek audio contract:** Every entry in `GREEK_AUDIO_CATALOG` MUST map to a real, non-empty `.mp3` under `public/audio/`.
- **App version tracing:** Every UI Supabase call sends `X-App-Version` (`src/lib/supabase.ts`); every error/analytics/learning DB table records `app_version`; every Worker `/api/*` request logs `appVersion`.
- **iOS PWA safety:** Never precache `.js`/`.css` or HTML in Workbox; keep `Cache-Control: no-store` on HTML, `/sw.js`, `/version.json`, `/offline-manifest.json`, and `/boot-guard.js`; never call `event.preventDefault()` on `vite:preloadError`.

## 2. Strict 3-Tier Testing Pyramid
Every test file under `src/`, `worker/`, `functions/` MUST be classified into one of these tiers (enforced by `scripts/test-hygiene-check.mjs`):

| Tier | File Pattern | Command | Rules |
| :--- | :--- | :--- | :--- |
| **Unit** | `*.unit.test.ts(x)` | `npm run test:unit:coverage` | Single source file in isolation; mock all imports (**≤ 10 mocks**); test public interface (happy, unhappy, null/empty/malformed boundaries); fail-fast utilities, defensive boundaries; **≥ 90%** coverage (lines, statements, functions, branches). |
| **Component** | `*.component.test.tsx` | `npm run test:component` | Multi-file feature/game/portal journeys from user perspective; mock ONLY outer boundaries (network/Supabase, Cache Storage, audio, browser APIs). |
| **Integration** | `e2e/integration/*.spec.ts` | `npm run test:integration` | Full app with real network & DB against **local ephemeral Docker Supabase + local Wrangler Worker + `scripts/integration-stub-server.mjs`** (zero live services). |

## 3. CI Cost Controls
- **Draft PRs:** `npm run lint`, `npm run build`, `npm run perf:budget`, `npm run test:unit:coverage` (90% gate) ONLY.
- **Ready-for-Review PRs & `main`:** Adds `test:component`, mocked E2E, and full-stack Docker `test:integration` + `scripts/db-rls-verify.sql`.
- **Nightly (`.github/workflows/nightly.yml`):** Full matrix including WebKit/Safari + `npm audit`.

## 4. Specialized Agents (Separated by Task & File Type)
Activate the dedicated skill in `.agents/skills/` matching your role and target files:
- **Coding — Frontend (`src/**/*.ts(x)`):** `.agents/skills/coding-frontend/SKILL.md`
- **Coding — Worker & Database (`worker/**`, `functions/**`, `supabase/**`):** `.agents/skills/coding-backend-worker/SKILL.md`
- **Testing — Unit (`*.unit.test.ts(x)`):** `.agents/skills/testing-unit/SKILL.md`
- **Testing — Component (`*.component.test.tsx`):** `.agents/skills/testing-component/SKILL.md`
- **Testing — Integration (`e2e/integration/*.spec.ts`):** `.agents/skills/testing-integration/SKILL.md`
- **Review — PR & Architecture Audit:** `.agents/skills/review-pr/SKILL.md`

Directory-specific rules also apply automatically in `worker/AGENTS.md`, `supabase/AGENTS.md`, `src/components/canvas/AGENTS.md`, and `e2e/AGENTS.md`.
