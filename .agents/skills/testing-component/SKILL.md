---
name: testing-component
description: >-
  Authoring and maintaining multi-file user-journey component tests (*.component.test.tsx).
  Use when testing complete games, portal flows, multi-component interactions, or
  feature workflows with outer boundaries mocked.
---

# Component Testing Agent (`*.component.test.tsx`)

## Scope & Rules
1. **User-perspective multi-file flows:** Test an entire feature or game sequence end-to-end inside jsdom using `@testing-library/react` (e.g., completing Listen & Match rounds, Greek Letter Builder word assembly + countdown, Agora Memory Pairs, Parent Portal PIN + Offline Mode download/sync, Teacher Portal homework release, Platform Admin triage).
2. **Mock ONLY outer-application boundaries:**
   - Mock external I/O only: Supabase client / cloud services, `fetch`, `Cache Storage`, audio playback (`mythAudio` / `soundEffects`), and browser navigation/timers.
   - **Do NOT mock internal child React components or feature helpers** — let the real component tree, store slices, and game engines collaborate.
3. **Behavior-first queries:** Query by accessible roles, labels, and visible user text (`getByRole`, `getByLabelText`, `getByText`). Avoid brittle CSS class or internal state assertions.
4. **Happy + unhappy journeys:** Cover full completion flows, wrong-answer recovery, validation rejections, loading/empty states, and error banners.
5. **Hygiene & length:** Name files `*.component.test.tsx`, stay **≤ 500 total lines**, put `// @vitest-environment jsdom` on line 1, always call `cleanup()` in `afterEach`, and pass explicit type parameters to `vi.fn<(...)>()`.

## Verification
1. `npm run test:component`
2. `npm run lint`
