# Project Architecture & Guardrails

## Core Stack (Strictly Adhere)
- **Frontend:** Vite + React + TypeScript + Tailwind CSS
- **3D Engine:** Three.js + `@react-three/fiber` + `@react-three/drei` (isolated under `src/components/canvas/**/*.tsx`)
- **State Management:** Zustand (`src/store/usePlatformStore.ts` + `src/store/useRoomStore.ts`)
- **Backend / Auth / DB:** Supabase (`@supabase/supabase-js`, EU `eu-west-3`) with strict RLS & `SECURITY DEFINER` RPCs
- **Hosting & Serverless:** Cloudflare Workers (`worker/index.ts`, `wrangler.jsonc`) + `functions/api/` + Static Assets
- **Live Voice-to-JSON Model:** `gemini-3.5-flash-lite` (called only server-side from Worker/Pages Function, never exposed to client bundles)

## Target User UX Rules (Age 5+ Children)
- **Navigation:** Tap-to-walk / click-to-move on the floor plane (do NOT require WASD keyboard controls).
- **Camera:** Fixed, gentle isometric dollhouse angle (`fov={35}`) that softly follows the character—never allow free-spin camera controls that can get stuck behind walls.
- **UI:** Large, colorful, icon-first buttons (`min-h-14`, high contrast) suitable for pre-readers. Zero dense text menus.
- **Safety:** Any AI room-customization endpoint must restrict props/hats to a strict enum allowlist and transform scary concepts into cute, age-appropriate alternatives.

## Engineering & Testing Discipline
- See root `AGENTS.md` and `.agents/skills/*` for separated Coding, Testing (Unit / Component / Integration), and Review standards.
- All code limits (`maxLines: 500`, `maxUnitMocks: 10`, unified 3D glob `src/components/canvas/**/*.tsx`) live in `scripts/code-rules.json` and are enforced by `npm run lint`.
- Never install unrequested heavy physics or UI libraries without asking first.
- All customizable room state must serialize cleanly to JSON matching `src/types/room.ts`.
