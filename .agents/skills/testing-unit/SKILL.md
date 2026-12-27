---
name: testing-unit
description: >-
  Authoring and maintaining isolated single-file unit tests (*.unit.test.ts and
  *.unit.test.tsx). Use when writing unit tests, expanding unit coverage to >=90%,
  or auditing SOLID mock budgets.
---

# Unit Testing Agent (`*.unit.test.ts(x)`)

## Strict Unit Testing Principles (Java-Style Isolation)
1. **One file under test:** Each `*.unit.test.ts(x)` tests a SINGLE source file in isolation.
2. **Mock all dependencies:** Mock every local and external module import of the target file with `vi.mock(...)`.
3. **Hard cap: ≤ 10 mocks per unit test:** Enforced automatically by `scripts/test-hygiene-check.mjs`. If testing a file in isolation requires > 10 `vi.mock()` calls, **STOP and refactor the source file for SOLID** (Single Responsibility / Dependency Inversion) before writing the test.
4. **Interface-driven, not implementation-driven:** Design tests from the **public API / feature contract** (what any caller or user could pass), not by mirroring internal lines:
   - Happy paths & realistic inputs
   - Unhappy / error paths & rejected promises
   - Boundary & adversarial inputs (`null`, `undefined`, `""`, whitespace, `0`, negative, `NaN`, `Infinity`, non-array/non-object JSON, control chars, formula prefixes)
   - Pure utilities MUST fail fast or sanitize strictly; UI/API boundaries MUST be defensive and resilient.
5. **Fix real bugs:** Whenever contract-driven tests expose a real defect or missing defensive guard in production code, fix the source file and add a regression test.
6. **File length & lint:** Keep every test file **≤ 500 total lines** (`oxlint` strict). Always provide explicit type parameters on `vi.fn<(...)>()`, never put `expect()` inside conditionals, call `cleanup()` in `afterEach` for React DOM tests, and put `// @vitest-environment jsdom` on line 1 when using DOM globals.

## Coverage Target & Verification
- Target **≥ 90%** across **lines, statements, functions, and branches** (enforced by `vitest.unit.config.ts` across all non-3D/non-static code defined in `scripts/code-rules.json`).
- Verify with:
  1. `npx vitest run --config vitest.unit.config.ts --coverage <target-test-files>`
  2. `npm run lint` (confirms ≤ 500 lines, ≤ 10 mocks, zero unclassified tests).
