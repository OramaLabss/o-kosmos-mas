---
description: Rules for Three.js / React Three Fiber 3D scene components under src/components/canvas/.
---

# 3D Canvas & WebGL Rules (`src/components/canvas/`)

- **Sole 3D exception folder:** `src/components/canvas/**/*.tsx` is the ONLY folder exempted from the 500-line `oxlint` cap and Vitest unit-coverage numerator (defined in `scripts/code-rules.json` and enforced by `scripts/test-hygiene-check.mjs`).
- **Keep pure logic out of `.tsx`:** Camera math, collision physics, pathfinding, and coordinate clamping MUST live in pure `.ts` modules (`dollhouseCameraMath.ts`, `src/utils/physics/**`) which remain strictly subject to the 500-line cap and ≥ 90% unit test coverage.
- **Bundle isolation:** Never import `three`, `@react-three/fiber`, or `@react-three/drei` outside `src/components/canvas/` or lazy-loaded 3D routes — `npm run perf:budget` enforces complete 3D chunk isolation.
- **Age-5 UX constraints:** Tap-to-walk floor navigation (no WASD required) and fixed gentle isometric dollhouse camera (`fov={35}`) that cannot clip behind walls.
