# Project Architecture & Guardrails

## Core Stack (Strictly Adhere)
- **Frontend:** Vite + React + TypeScript + Tailwind CSS
- **3D Engine:** Three.js + `@react-three/fiber` + `@react-three/drei`
- **State Management:** Zustand (`src/store/useRoomStore.ts`)
- **Backend / Auth / DB:** Supabase (`@supabase/supabase-js`)
- **Hosting & Serverless:** Cloudflare Pages + Cloudflare Workers (`functions/api/`) + Cloudflare R2 for `.glb` models
- **Live Voice-to-JSON Model:** `gemini-3.5-flash-lite` (called only from Cloudflare serverless functions, never exposed in frontend code)

## Target User UX Rules (Age 5 Children)
- **Navigation:** Tap-to-walk / click-to-move on the floor plane (do NOT require WASD keyboard controls).
- **Camera:** Fixed, gentle isometric dollhouse angle (`position={[8, 8, 8]}`, `fov={35}`) that softly follows the character—never allow free-spin camera controls that can get stuck behind walls.
- **UI:** Large, colorful, icon-first buttons (`min-h-14`, high contrast) suitable for pre-readers. Zero dense text menus.
- **Safety:** Any AI room-customization endpoint must restrict props/hats to a strict enum allowlist and transform scary concepts into cute, age-appropriate alternatives.

## Engineering Discipline
- Keep 3D components modular under `src/components/canvas/`.
- Never install unrequested heavy physics or UI libraries without asking first.
- All customizable room state must serialize cleanly to JSON matching `src/types/room.ts`.
