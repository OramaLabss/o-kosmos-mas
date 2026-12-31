---
name: coding-frontend
description: >-
  Coding standards for frontend TypeScript/React files (src/**/*.ts, src/**/*.tsx),
  Zustand stores, services, CSS, and iOS PWA behavior in Mythiko Chorio. Use when
  creating or editing frontend code, hooks, screens, or client services.
---

# Frontend Coding Agent (`src/**`)

## File & Architecture Constraints
1. **Strict 500-total-line limit:** Every non-3D `.ts` / `.tsx` file MUST stay **≤ 500 total lines** (including blanks and comments). Split hooks, view subcomponents, or engines proactively around 400 lines.
2. **SOLID & ≤ 10 runtime dependencies:** Keep every non-3D file to **≤ 10 runtime module imports** (excluding `react`, `react-dom`, `lucide-react`, CSS, and `import type`) so its unit test never needs > 10 `vi.mock()` calls.
3. **Strict layering (`scripts/layer-check.mjs`):** Follow `core` → `services` → `store` → `components` / `features`. Zero circular dependencies.
4. **3D isolation:** All Three.js / R3F WebGL scene components belong exclusively under `src/components/canvas/**/*.tsx` (the sole 3D folder exception in `scripts/code-rules.json`). Pure math belongs in `.ts` files.
5. **Performance budget (`npm run perf:budget`):** Every lazy route chunk MUST remain **≤ 60 kB gzipped**. Never pull admin-only RPCs or 3D modules into `usePlatformStore` or the entry bundle.

## Defensive Coding & Tracing
- **Utilities (`src/utils/`, `src/core/`):** Fail fast or clamp/validate cleanly on `NaN`, `Infinity`, negative lengths, null/undefined, or malformed inputs.
- **UI & API boundaries (`src/services/`, `src/features/`):** Handle missing/corrupt `localStorage`, offline state, non-array payloads, and network errors gracefully without crashing React.
- **App version tracing:** Always use `APP_VERSION` (`src/lib/supabase.ts`); include `X-App-Version` on custom `fetch('/api/*')` calls and `app_version` on persisted telemetry/error writes.
- **Zero-TTS contract:** Never introduce browser `speechSynthesis`; every `GREEK_AUDIO_CATALOG` word MUST have a real `.mp3` in `public/audio/`.
- **iOS PWA rules:** Never precache `.js`/`.css`/HTML in Workbox, never call `event.preventDefault()` on `vite:preloadError`, and preserve `overscroll-y-contain` / fixed body viewport locking.

## Verification
Before finishing any frontend edit, run:
1. `npm run lint` (oxlint strict 500 lines + layer-check + test-hygiene-check)
2. `npm run build && npm run perf:budget`
3. Relevant `*.unit.test.ts(x)` and `*.component.test.tsx` suites.
