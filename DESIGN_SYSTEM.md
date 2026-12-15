# Mythiko Chorio — UI Design System & Platform Build Specification

> **Document Audience:** UI/Frontend Developers & AI Coding Agents
> **Purpose:** Single source of truth for building every screen, component, and feature across **Mythiko Chorio** (Child Game App, Parent Hub, and Teacher Portal) on Mobile, Tablet, and Desktop.
> **Visual References:** All 7 canonical tablet screen mockups live in [`design/`](./design/README.md).
> **Target Stack:** React 18+, TypeScript, Vite, Tailwind CSS v4 (`@tailwindcss/vite`), Zustand, React Three Fiber (`@react-three/fiber` / `@react-three/drei`), Supabase.

---

## 1. Non-Negotiable Platform Invariants

Every developer or AI coding agent building a screen, modal, or component **MUST** obey these seven invariants before shipping:

1. **Brand & Theme Purity:** The product is **Mythiko Chorio** (*"Mythical Village"*). Every visual metaphor, avatar, wearable, sound cue, and copy label follows **friendly Ancient Greek mythology & Aegean island life** (Pegasus, Athena's Owl, Aegean Dolphin, Olive Laurels, Cycladic architecture, Odysseus's voyage, Aesop's Fables). **Zero witches, zero wizards, zero pointy wizard hats, zero skulls/pirates, and zero scary/violent mythology.**
2. **Tactile Drop-Shadow Affordance Law:** **Solid 3D bottom drop-shadows (`0 5px 0 <shadow-color>`) are strictly reserved for clickable/actionable elements.** Static panels, informational cards, background scenery, captions, and **teacher-locked levels** MUST remain flat (`box-shadow: none`).
3. **WCAG 2.1 AA/AAA Contrast Compliance:** Every text/background pair MUST pass **WCAG AA (`>= 4.5:1`)** minimum, and all primary headings, child labels, and buttons MUST hit **WCAG AAA (`>= 7.0:1`)**. Never place white text on yellow/gold (`#FBBF24`) or light sky blue.
4. **ClassDojo-Aligned Positive Pedagogy:** School features emphasize positive reinforcement (**Laurel Points** for *Perseverance*, *Curiosity*, *Kindness*), warm **Class Story** home–school updates, friendly mythic avatars, and zero punitive shaming mechanics (no negative points, no harsh failure buzzers, no public bottom-of-leaderboard rankings).
5. **Dual-Mode Level Access:** Every curriculum screen MUST support both **Family Self-Paced Mode** (`classroom_id === null`) and **Teacher-Controlled Release Mode** (`classroom_id !== null`). Locked teacher levels MUST clearly communicate *when/who unlocks them* (e.g., `"Unlocks in Term 3 • Teacher Controlled"`), never look broken or paywalled.
6. **Child Safety & Parent Gate:** Children must NEVER be able to navigate into Parent Hub, modify limits, link/unlink classes, delete profiles, or open external links without clearing a **Parent Gate** (4-digit PIN or adult math challenge).
7. **Responsive Cross-Device Ergonomics:** Game screens, Portals, Mobile viewports, and Desktop viewports each have **distinct layout, spacing, and input rules** defined in Sections 6–9 below. Never ship a shrunken desktop table to mobile or a stretched phone stack to desktop.

---

## 2. Brand & Thematic Rules ("Mythiko Chorio")

### 2.1 Approved Mythology Vocabulary & Assets

| Domain | Approved Mythiko Chorio Elements | Explicitly Forbidden |
| :--- | :--- | :--- |
| **Companions** | Athena's Owl, Baby Pegasus, Aegean Dolphin, Golden Griffin, Friendly Tortoise, Wise Olive Sprite | Monsters with fangs/claws, scary gorgons, ghosts, witches, familiars |
| **Kid Wearables** | Golden Olive-Laurel Wreath (`laurel_wreath`), Winged Hermes Cap (`hermes_cap`), Helios Sun Crown (`sun_crown`), Aegean Sailor Cap (`aegean_cap`) | Wizard hats, witch hats, pirate hats, skulls, weapons/swords |
| **Open-World Themes** | Cycladic Villa (`cycladic`), Olympus Sun (`olympus`), Olive Grove (`olive`), Starry Aegean (`aegean_night`) | Haunted/spooky, disco club, dark dungeon |
| **Open-World Props** | Aegean sofa, Baby Pegasus plushie, terracotta amphora toy chest, potted olive tree, Greek-key mosaic rug, wooden play kitchen, miniature marble column shelf | Cluttered modern neon props that break the Mediterranean storybook tone |
| **Map Worlds / Levels** | Crete Maze, Olive Grove, Isle of Patterns, Isle of Fractions, Delphi Harbor, Mount Olympus Measures, Ithaca Bay | Generic fantasy castles, spooky forests |
| **Story Time** | Interactive **Aesop's Fables** (*The Tortoise & the Hare*, *The Lion & the Mouse*, *The Fox & the Grapes*, *The Ant & the Grasshopper*, *The Crow & the Pitcher*) | High-stimulation action tales, scary morals, cliffhangers at bedtime |
| **School Rewards** | **Laurel Points** (*Perseverance*, *Curiosity*, *Kindness*, *Teamwork*), **Stars (`★`)**, **Village Gifts** | Minus points, strikes, red X shame badges, loot boxes |

### 2.2 Voice & Microcopy Rules
- **Child UI:** Warm, encouraging, concrete, 1–4 words per button (`"PLAY"`, `"Switch"`, `"Odyssey Map"`, `"Keep Walking Slowly"`). Never use jargon (`"Syncing"`, `"Permissions"`, `"Curriculum Unit 2.4"`).
- **Parent Hub:** Reassuring, scannable, celebration-first (`"Good Evening, Maria"`, `"Elena earned +2 Perseverance Laurel Points"`, `"Next Unlock: Level 6 — Mon Oct 14"`).
- **Teacher Portal:** Clear, action-oriented, zero fluff (`"Unlock Now"`, `"Scheduled: Mon Oct 14"`, `"Post Update to Class Story"`, `"Class Code: OAK-204"`).

---

## 3. Color System & WCAG 2.1 Accessibility Contract

Inspired by the **Greek Flag**, **Cycladic Aegean Islands**, and **The Odyssey**, tuned so every interactive state meets strict contrast standards.

### 3.1 Drop-In Tailwind v4 `@theme` & CSS Tokens

Add this block directly into `src/index.css` so every component references semantic tokens rather than ad-hoc hex values:

```css
@import "tailwindcss";

@theme {
  /* === Core Greek & Aegean Brand Palette === */
  --color-aegean-cobalt: #0B4F9C;       /* Primary interactive blue (Greek Flag) */
  --color-aegean-cobalt-dark: #072F63;  /* Solid 3D shadow lip for cobalt */
  --color-aegean-sky: #1D74D2;          /* Bright daytime sky backdrop */
  --color-aegean-sky-soft: #E6F4FE;     /* Soft sunlit sky gradient */
  --color-aegean-mist: #EDF5FF;         /* Calm Portal canvas background */
  --color-aegean-border: #BFD8F6;       /* Card borders on light surfaces */
  --color-aegean-shadow: #9BC1EE;       /* Solid 3D shadow lip for white cards */

  --color-aegean-navy: #0B2545;         /* Primary text & Teacher sidebar */
  --color-aegean-navy-muted: #334E6E;   /* Secondary body text (AAA on white) */
  --color-cycladic-white: #FFFFFF;      /* Primary card surface */

  /* === Nature & Mythology Accents === */
  --color-olive-green: #166534;         /* School-linked, Unlocked, PLAY, Laurel Pts */
  --color-olive-dark: #0D4221;          /* Solid 3D shadow lip for olive green */
  --color-olive-tint: #ECFDF5;          /* Soft positive highlight fill */

  --color-olympus-gold: #FBBF24;        /* Stars, Level pills, Laurel Pts, Kid CTA */
  --color-olympus-gold-border: #D97706; /* Border for gold interactive elements */
  --color-olympus-gold-dark: #B45309;   /* Solid 3D shadow lip for gold */
  --color-olympus-cream: #FFFBEB;       /* Class Story warm callout fill */

  --color-terracotta: #B45309;          /* Warm clay accent (AA with white) */
  --color-terracotta-deep: #9A3412;     /* Deep clay accent (AAA with white) */

  /* === Odyssey Midnight (Nighttime Story Time Mode) === */
  --color-odyssey-night: #0D1B3E;       /* Primary Story Time sky */
  --color-odyssey-deep: #081229;        /* Deep night gradient edge / shadow lip */
  --color-odyssey-surface: #14254E;     /* Story stage & audio bar fill */
  --color-odyssey-border: #2A4684;      /* Subtle night panel border */
  --color-moonlight-text: #F8FAFC;      /* Primary text on night surfaces */
  --color-moonlight-muted: #CBD5E1;     /* Secondary timestamps on night surfaces */

  /* === Neutral / Locked States === */
  --color-locked-bg: #CBD5E1;           /* Flat Teacher-Locked medallion fill */
  --color-locked-text: #334155;         /* High-contrast text on locked fill */
  --color-danger: #B91C1C;              /* Destructive actions (Portals only) */
  --color-danger-dark: #7F1D1D;         /* Shadow lip for destructive button */

  /* === Typography === */
  --font-display: ui-rounded, 'SF Pro Rounded', 'Nunito', 'Avenir Next', system-ui, sans-serif;
  --font-body: ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, -apple-system, sans-serif;

  /* === Radii === */
  --radius-card-kid: 24px;
  --radius-card-portal: 20px;
  --radius-btn-kid: 18px;
  --radius-btn-portal: 14px;
  --radius-pill: 9999px;
}
```

### 3.2 Verified Contrast Matrix (WCAG 2.1 AA / AAA)

| Foreground Text | Background Surface | Ratio | Rating | Approved Usage |
| :--- | :--- | :---: | :---: | :--- |
| `#0B2545` (Aegean Navy) | `#FFFFFF` (Cycladic White) | **14.8 : 1** | **AAA** | All headings, card titles, primary labels |
| `#334E6E` (Navy Muted) | `#FFFFFF` (Cycladic White) | **8.4 : 1** | **AAA** | Portal subtitles, metadata, timestamps |
| `#0B2545` (Aegean Navy) | `#EDF5FF` (Aegean Mist) | **13.5 : 1** | **AAA** | Page headers on Portal canvas |
| `#FFFFFF` (Pure White) | `#0B4F9C` (Greek Cobalt) | **8.1 : 1** | **AAA** | Primary buttons, active nav, Family Mode badges |
| `#FFFFFF` (Pure White) | `#166534` (Olive Green) | **7.1 : 1** | **AAA** | `PLAY ▶`, `Unlock Now`, School-linked & Laurel badges |
| `#0B2545` (Aegean Navy) | `#FBBF24` (Olympus Gold) | **10.2 : 1** | **AAA** | Stars, Level pills, Laurel Pts, Story choice A, Kid Mode CTA |
| `#F8FAFC` (Moonlight) | `#0D1B3E` (Odyssey Night) | **15.8 : 1** | **AAA** | Story Time headers & narrative captions |
| `#CBD5E1` (Moonlight Muted) | `#14254E` (Odyssey Surface) | **10.3 : 1** | **AAA** | Story Time audio timestamps & chapter metadata |
| `#334155` (Locked Text) | `#CBD5E1` (Locked Fill) | **6.1 : 1** | **AA+** | Teacher-locked level numbers & badges |
| `#FFFFFF` (Pure White) | `#B91C1C` (Danger) | **6.5 : 1** | **AA+** | Destructive confirmations in Portals |

### 3.3 Forbidden Color Pairings (Automated Lint / Review Rejects)
- **NEVER** render `#FFFFFF` text on `#FBBF24` (Olympus Gold) — fails WCAG at `1.6 : 1`. Always use `#0B2545`.
- **NEVER** render `#FFFFFF` text on `#E6F4FE` or light sky-blue tints.
- **NEVER** render muted gray (`#94A3B8` / `text-slate-400`) for readable copy on white or mist backgrounds. Minimum muted text on light backgrounds is `#334E6E`.
- **NEVER** render pure white `#FFFFFF` panels inside **Story Time (Night Mode)** — it causes nighttime glare; use `#14254E` surfaces with `#F8FAFC` text.
- **NEVER** rely on color alone to indicate state (e.g., locked vs. unlocked, active vs. inactive). Always pair color with **icon + drop-shadow presence + text label**.

---

## 4. Typography & Iconography Rules

### 4.1 Type Scale

| Role | Mobile (`< 768px`) | Tablet / Desktop (`>= 768px`) | Weight | Line Height | Notes |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **Kid Display / Hero** | `24px` (`1.5rem`) | `30–34px` (`1.875–2.125rem`) | `800–900` | `1.15` | Short headlines (`<= 5` words) |
| **Kid Card Title** | `18px` (`1.125rem`) | `20–22px` (`1.25–1.375rem`) | `800–900` | `1.2` | Max 2 words where possible |
| **Kid Button / Pill** | `16px` (`1rem`) | `17–19px` (`1.06–1.18rem`) | `800` | `1.1` | Always bold for legibility |
| **Story Caption** | `18px` (`1.125rem`) | `21–24px` (`1.3–1.5rem`) | `700` | `1.35` | Max 2 lines centered below illustration |
| **Portal Page Heading** | `22px` (`1.375rem`) | `28–32px` (`1.75–2rem`) | `900` | `1.2` | Deep Aegean Navy `#0B2545` |
| **Portal Section / Card Title** | `17px` (`1.06rem`) | `19–21px` (`1.18–1.3rem`) | `800–900` | `1.25` | — |
| **Portal Body** | `15px` (`0.9375rem`) | `15–16px` (`0.94–1rem`) | `600–700` | `1.45` | Never `< 14px` for body text |
| **Badges / Metadata** | `12.5px` | `13–14px` | `800` | `1.15` | Use `font-variant-numeric: tabular-nums` for scores, timers, and progress counts |

### 4.2 Iconography & Illustration Rules
- **UI Icons:** Rounded stroke icons (`stroke-width: 2.4–2.8`, `stroke-linecap: round`, `stroke-linejoin: round` — Lucide / custom SVG). Avoid hairline `1px` icons.
- **Character & Companion Art:** Friendly, rounded 2D vector or soft stylized 3D toy proportions with warm eyes and crisp outlines (`>= 2px` navy contour in 2D) so characters read clearly against both bright sky and twilight backgrounds.
- **Scrims on Illustrated Cards:** Whenever text overlays an illustration (e.g., Story Time fable thumbnails), apply a dark gradient scrim `linear-gradient(to top, rgba(8,18,41,0.96) 35%, rgba(8,18,41,0) 100%)` guaranteeing `>= 7:1` contrast regardless of image brightness.

---

## 5. The Tactile Drop-Shadow Affordance Law

This is the single most recognizable UX signature of **Mythiko Chorio** (aligning with the ClassDojo + tactile kids' game reference).

### 5.1 Core Affordance Rules
1. **If a user can tap/click it -> it MUST have a solid 3D bottom drop-shadow.**
   - Kid Game clickable cards & primary CTAs: `6px` bottom lip (`0 6px 0 <shadow-token>`).
   - Portal clickable cards, nav items, buttons: `4px–5px` bottom lip (`0 4px 0 <shadow-token>`).
   - Compact toggles & inline code pills: `3px` bottom lip (`0 3px 0 <shadow-token>`).
2. **If a user CANNOT tap/click it -> it MUST NOT have a 3D bottom drop-shadow.**
   - Static layout wrappers (Parent/Teacher dashboard sections, top headers, Story stage container, audio player container): `box-shadow: none` with a clean `2px–2.5px` border.
   - **Teacher-Locked levels (Odyssey Map):** Deliberately flat (`box-shadow: none`, muted `#CBD5E1` fill) so children feel the difference between unlocked tappable islands and future term islands immediately.
3. **Physical Press Feedback:** On `:active` (tap or click), the element translates downward into its shadow lip:

```css
/* Base tactile interactive utility */
.myth-tactile {
  transition: transform 90ms ease-out, box-shadow 90ms ease-out;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

/* Primary Cobalt Button */
.myth-btn-cobalt {
  background-color: var(--color-aegean-cobalt);
  color: var(--color-cycladic-white);
  border: 2.5px solid var(--color-aegean-cobalt);
  box-shadow: 0 5px 0 var(--color-aegean-cobalt-dark);
}
.myth-btn-cobalt:hover { filter: brightness(1.06); }
.myth-btn-cobalt:active {
  transform: translateY(3px);
  box-shadow: 0 2px 0 var(--color-aegean-cobalt-dark);
}

/* Olympus Gold CTA (ALWAYS Deep Navy text!) */
.myth-btn-gold {
  background-color: var(--color-olympus-gold);
  color: var(--color-aegean-navy);
  border: 2.5px solid var(--color-olympus-gold-border);
  box-shadow: 0 5px 0 var(--color-olympus-gold-dark);
}
.myth-btn-gold:active {
  transform: translateY(3px);
  box-shadow: 0 2px 0 var(--color-olympus-gold-dark);
}

/* Olive Green CTA (PLAY / Unlock Now) */
.myth-btn-olive {
  background-color: var(--color-olive-green);
  color: var(--color-cycladic-white);
  border: 2.5px solid var(--color-olive-green);
  box-shadow: 0 5px 0 var(--color-olive-dark);
}
.myth-btn-olive:active {
  transform: translateY(3px);
  box-shadow: 0 2px 0 var(--color-olive-dark);
}

/* White Clickable Card */
.myth-card-clickable {
  background-color: var(--color-cycladic-white);
  border: 2.5px solid var(--color-aegean-border);
  box-shadow: 0 6px 0 var(--color-aegean-shadow);
}
.myth-card-clickable:active {
  transform: translateY(3px);
  box-shadow: 0 3px 0 var(--color-aegean-shadow);
}

/* Static Informational Panel (NO 3D shadow!) */
.myth-panel-static {
  background-color: var(--color-cycladic-white);
  border: 2.5px solid var(--color-aegean-border);
  box-shadow: none;
}

/* Keyboard Focus Ring (Desktop & Accessibility) */
.myth-tactile:focus-visible {
  outline: 4px solid var(--color-olympus-gold);
  outline-offset: 3px;
}

/* Reduced Motion */
@media (prefers-reduced-motion: reduce) {
  .myth-tactile { transition: none; }
}
```

---

## 6. Surface-Specific Rules — PART A: The Game (Child Experience)

Applies to: **Profile Switch**, **Child Homepage**, **Odyssey Map**, **Open World (3D Playroom)**, **Mini Games**, and **Story Time**.

### 6.1 Universal Child-UI Rules
- **Minimum Touch Target:** `56px × 56px` for all primary child buttons/cards; minimum `12px` spacing between adjacent tappable controls to prevent accidental mis-taps.
- **Zero-Reading Navigability:** Every action MUST have a recognizable illustration or icon paired with a short `1–3` word label. Support optional tap-to-hear voice narration on headings/instructions for ages 4–6.
- **Always One Tap Back to Safety:** Every sub-screen (Odyssey Map, Open World, Story Time, Mini Games) places a consistent shadowed **`← Home`** pill in the **top-left corner** (`safe-area` respected).
- **No Pop-Up Clutter or Forms:** Never show text inputs, login forms, multi-paragraph instructions, or scrollbars inside child game views (except the single-tap voice Push-to-Talk button in Open World).
- **Positive-Only Feedback:** Wrong answers in educational levels gently wobble with a friendly owl hint and allow immediate retry — never show red failure screens or deduct earned Stars / Laurel Points.

### 6.2 Screen-Specific Game Rules

#### A. Profile Switch (`/profiles`)
- Displays up to 6 child profile cards + `+ Add Child` (which triggers Parent Gate).
- Each card MUST display: Child Avatar (wearing their active Greek wearable + companion), Display Name, and Mode Pill (`Year X • School` in Olive/Cobalt vs `Family Quest` in Olive/Cobalt).
- **Parent Corner** pill stays pinned bottom-right in Deep Aegean Navy with a padlock icon and opens the **Parent Gate**.

#### B. Child Homepage (`/kid/home`)
- **Top Bar:** Left = Avatar + Name + shadowed `Switch` pill; Center = `Mythiko Chorio` crest; Right = Gold `Level X • Y ★` pill + Sound Mute toggle.
- **Hero Companion Banner:** Static or lightly interactive greeting card featuring Baby Pegasus, Athena's Owl, and Aegean Dolphin.
- **4 Core Destination Cards (2×2 on tablet/desktop, 1-col or 2×2 compact on mobile):**
  1. **Odyssey Map** — displays Olive Green `New Level!` badge whenever a teacher has newly unlocked an unplayed level.
  2. **Open World** (*My Mythiko Village*) — displays Gold `NEW` badge whenever an unviewed Village Gift has been earned.
  3. **Story Time** (*Aesop's Fables*) — automatically gently highlighted after the parent's configured Bedtime hour (e.g., `7:30 PM`).
  4. **Mini Games** (*Quick Quests*) — always accessible even when a school-linked child has completed all currently teacher-unlocked Odyssey levels.
- **Bottom Nav Bar:** 3 chunky circular shadowed icon tabs (`Home`, `Trophies`, `Village Backpack`).

#### C. Odyssey Map (`/kid/map`)
- Renders an illustrated Aegean Sea archipelago path.
- **Level Unlock Resolution Logic (MUST be shared between client & Supabase RLS):**
  ```ts
  export type LevelAvailability = 'completed' | 'current' | 'unlocked' | 'teacher_locked' | 'sequence_locked';

  export function resolveLevelState(params: {
    classroomId: string | null;
    levelIndex: number; // 1-based
    completedLevelIds: Set<string>;
    prevLevelId?: string;
    classRelease?: { status: 'locked' | 'scheduled' | 'unlocked'; releaseAt: string | null };
    now: Date;
  }): LevelAvailability {
    const { classroomId, levelIndex, completedLevelIds, prevLevelId, classRelease, now } = params;
    // School/Class Controlled Release Mode
    if (classroomId) {
      const isReleased =
        classRelease?.status === 'unlocked' ||
        (classRelease?.status === 'scheduled' &&
          classRelease.releaseAt !== null &&
          new Date(classRelease.releaseAt) <= now);
      if (!isReleased) return 'teacher_locked';
      // Released by teacher: playable!
      return 'unlocked'; // caller promotes to 'completed' or 'current'
    }
    // Family Self-Paced Mode
    if (levelIndex === 1 || (prevLevelId && completedLevelIds.has(prevLevelId))) {
      return 'unlocked';
    }
    return 'sequence_locked';
  }
  ```
- **Visual Differentiation:**
  - `completed` / `current` / `unlocked`: Gold/Green circular medallions **WITH** thick 3D bottom drop-shadow.
  - `teacher_locked`: Flat slate medallion (**NO** 3D drop-shadow), padlock + calendar icon, paired with a calm term banner (`"Unlocks in Term 3 • Teacher Controlled"`). Tapping a locked node plays a soft chime and shows a friendly non-punitive tooltip (*"Ms. Patel will unlock this island soon!"*).
- **Village Gift Chests:** Positioned at milestones between levels; tapping an unlocked chest triggers a celebratory reveal and adds the item to the child's Open-World Village inventory.

#### D. Open-World Game — My Mythiko Village (`/kid/village`)
- Wraps the existing Three.js / React Three Fiber `<RoomScene />` inside the platform shell.
- **Gesture & HUD Isolation:**
  - Canvas fills `100vw × 100dvh` with `touch-action: none` so Three.js camera orbit and tap-to-walk never fight browser scroll.
  - Floating HUD buttons use `pointer-events-auto` inside a `pointer-events-none` overlay container so dragging the room works smoothly between HUD elements.
  - Keep HUD perimeter strictly to the 4 corners + bottom-center mic button — **never cover the center 60% of the 3D viewport**.
- **Voice Customization Button:** Bottom-center Olympus Gold circular mic button (`72px` tablet/desktop, `64px` mobile) with Deep Navy mic icon and `Hold to Customize` pill; pulses softly while recording; falls back cleanly to theme/prop sticker taps if `SpeechRecognition` is unavailable.

#### E. Nighttime Story Time — Aesop's Fables (`/kid/stories`)
- **Theme Switch:** Automatically activates the **Odyssey Midnight** palette (`#0D1B3E` background, `#14254E` surfaces, `#F8FAFC` text). Zero bright white backgrounds.
- **Low-Stimulation Motion:** Slow, gentle transitions (`350ms–500ms ease-in-out`) only; disable bouncy/confetti animations in Story Time.
- **Interactive Choice Forks:** Each fable includes 2–3 calm choice moments with exactly **2 shadowed choice buttons** (Gold = Path A, Cobalt = Path B). If the child does not tap within 15 seconds (e.g., drifting off to sleep), the narrator gently continues down the default calm branch automatically!
- **Bedtime Controls:** Always include **Sleep Timer** (`Off`, `10m`, `15m`, `30m`, `End of Story`) with 10-second gentle audio fade-out, plus **Screen Dim** (overlays a `90%` dark curtain showing only a faint dimmed Pause/Wake tap target).

---

## 7. Surface-Specific Rules — PART B: The Portals (Parent Hub & Teacher Portal)

Applies to: **Parent Home Page (`/parent/*`)** and **Teacher Portal (`/teacher/*`)**.

### 7.1 Universal Portal Rules
- **Tone & Density:** Calm, trustworthy, scannable adult SaaS wrapped in Mythiko Chorio's Cycladic White (`#FFFFFF`) and Aegean Mist (`#EDF5FF`) palette. No cartoon sky backgrounds or floating clouds behind data tables.
- **Strict Shadow Discipline:**
  - Static layout containers (headers, charts, read-only summary panels): `.myth-panel-static` (`box-shadow: none`).
  - Clickable controls (sidebar links, child cards, class code pill, toggles, action buttons, ClassDojo student tiles): `.myth-tactile` with `4px–5px` bottom drop-shadow.
- **Confirmation Guardrails:** Class-wide actions (e.g., unlocking a level for 24 students, unlinking a school class, deleting a child profile) MUST show a clear inline confirmation modal summarizing the impact before mutating Supabase state.
- **Empty & Error States:** Every list (Class Story, Children, Students) MUST render a helpful empty state with a single primary shadowed CTA (e.g., `"Enter your teacher's Class Code to sync school levels"`).

### 7.2 Parent Hub Rules (`/parent/*`)
- **Entry Gate:** Always gated behind a 4-digit PIN (or adult math prompt if no PIN set) when entered from a child device. Includes a prominent **`Switch to Kid Mode`** Olympus Gold button pinned to the bottom of the nav rail (or top bar on mobile) that returns to Profile Switch and re-locks the gate.
- **Required Sections:**
  1. **Overview:** Greeting, `+ Add Child`, side-by-side **Child Profile Cards** (showing avatar, age, School-Linked vs Family Self-Paced pill, Laurel Points badge, current level, daily minutes), **Class Story & School Release** panel, and **Weekly Balance & Controls** panel.
  2. **Class Story:** Reverse-chronological feed of teacher notes, class announcements, and awarded Laurel Point celebrations (`+2 Perseverance`, `+1 Curiosity`).
  3. **Children:** Create/edit child profiles, pick age band, choose starting Greek wearable/companion, view progress history.
  4. **School Sync:** Enter/change 6-character Class Code (`OAK-204`), view linked teacher/school, inspect upcoming term release calendar.
  5. **Bedtime & Limits:** Configure per-child Daily Screen Limit (`15m–90m` or `Off`) and **Bedtime Story Mode** schedule (e.g., `7:30 PM`, which softly guides the app into Nighttime Story Time and locks high-stimulation Mini Games until morning).

### 7.3 Teacher Portal Rules (`/teacher/*`)
- **Visual Identity:** Uses **Deep Aegean Navy (`#0B2545`)** left sidebar with **Olympus Gold (`#FBBF24` + `#0B2545` text)** active nav state to immediately distinguish Teacher Portal from Parent Hub on shared school tablets.
- **Class Code Always Visible:** Display the active **`Class Code: OAK-204`** + shadowed **`Share`** button (copy link, print parent handout PDF, show QR code) persistently in the top header.
- **Controlled Level Release Schedule (`/teacher/releases`):**
  - Grouped by Term tabs (`Term 1`, `Term 2`, `Term 3`).
  - Each level row displays: Level Name & Skill Topic, live completion ratio (`22/24 completed`), status pill (`Unlocked`, `Scheduled: <Date>`, `Locked for Term X`), a date-scheduler picker, an immediate **`Unlock Now`** shadowed Olive button (for scheduled/locked levels), and an accessible ON/OFF toggle switch.
  - **Rule:** Re-locking an already-completed level MUST warn the teacher and never delete student stars or progress history.
- **ClassDojo-Style Mythic Student Grid (`/teacher/class`):**
  - Clickable shadowed tiles showing each student's mythic avatar, name, current level, and green **Laurel Points** badge.
  - Clicking a student tile opens a quick **Award Laurel Point** popover (*Perseverance*, *Curiosity*, *Kindness*, *Teamwork*) that optionally posts a celebratory snippet to that child's Parent Hub Class Story.
  - Includes a one-click **`Post Update to Class Story`** button for whole-class messages.

---

## 8. Viewport-Specific Rules — PART C: Mobile (`< 768px`)

Mobile devices have smaller screens, portrait default orientation, one-handed thumb usage, and browser chrome / notches. **Never reuse desktop multi-column layouts on mobile.**

### 8.1 Mobile Global Ergonomics
- **Viewport Height:** Always use `h-dvh` / `min-h-dvh` (never `100vh`) to prevent iOS Safari address-bar clipping.
- **Safe Areas:** Apply `padding-top: env(safe-area-inset-top)` and `padding-bottom: env(safe-area-inset-bottom)` to all fixed headers, floating game HUDs, and bottom nav bars.
- **Touch Targets:** Child views `>= 56px`, Portal views `>= 44px`. Minimum `10px` gap between shadowed buttons so drop-shadows never visually collide.
- **Overlays:** Replace sidebars and wide centered modals with **slide-up Bottom Sheets** (`rounded-t-3xl`, drag handle, backdrop dim) for forms, Award Laurel Points, Sleep Timer picker, and Hat/Prop drawers.

### 8.2 Mobile Rules — The Game (`< 768px`)
- **Profile Switch:** Vertical stack or compact 2-column grid of shadowed avatar cards (`padding: 16px`), `Parent Corner` centered at bottom.
- **Child Homepage:**
  - Portrait-first: Compact top bar (`Avatar + Switch` left, `★` + Sound right), slim companion greeting strip, **2×2 vertical-card grid** (icon stacked above title, crisp `5px` bottom shadow), sticky bottom tab bar (`64px + safe-area`).
- **Odyssey Map:**
  - Switches from horizontal left-to-right island scroll to **vertical bottom-to-top island climb** (natural single-thumb scroll!), keeping the floating `← Home` + `Term Badge` compact at top and rendering the active Level 5 `PLAY ▶` callout as a **sticky bottom card** so it never clips off-screen.
- **Open World (My Mythiko Village 3D):**
  - Supports both portrait and landscape; **landscape recommended** (optional subtle non-blocking rotate hint on first launch).
  - Collapse the 4 top-right theme buttons into a single shadowed **Palette** button that toggles a compact floating pill bar so the 3D playroom stays unobstructed.
  - Keep bottom-center Push-to-Talk mic button (`64px`) and bottom-left Hat drawer toggle within thumb reach.
- **Story Time (Aesop's Fables):**
  - Portrait-optimized bedside layout: Compact top bar (`← Home`, `Sleep Timer`), `16:10` storybook illustration at top, readable 2-line caption, **stacked full-width** shadowed Choice A / Choice B buttons, compact horizontal scrollable fable strip below, and sticky bottom Play/Pause + Screen Dim bar.

### 8.3 Mobile Rules — Parent & Teacher Portals (`< 768px`)
- **Navigation:** Left sidebar is **hidden**. Replace with:
  - **Bottom Tab Bar** (max 4–5 core tabs: Parent = `Overview`, `Story`, `Children`, `School`, `Bedtime`; Teacher = `Class`, `Releases`, `Story`, `Codes`) with `4px` active shadow pill.
  - Sticky top header with title + primary action (`+ Add Child` or `OAK-204 Share`).
- **Cards & Grids:**
  - Single-column vertical flow (`gap: 14px`, horizontal screen padding `16px`).
  - Teacher Student Grid uses **2 columns** on phones (`grid-cols-2 gap-3`).
  - Level Release rows stack metadata above the `Unlock Now` + Toggle action row so button text never wraps awkwardly.
- **Scrolling:** Standard native vertical page scroll (`overflow-y: auto`); never trap portal content inside nested scrollable boxes on mobile.

---

## 9. Viewport-Specific Rules — PART D: Tablet (`768px–1023px`) & Desktop (`>= 1024px`)

### 9.1 Tablet Landscape (`768px–1279px` — Primary Family Device)
- **Canonical Reference:** Matches the 7 mockups in [`design/`](./design/README.md) 1:1.
- **Game Views:** Full-bleed `100vw × 100dvh` with zero page scrolling on Profile Switch, Child Homepage, Open World, and Story Time. Odyssey Map scrolls smoothly horizontally across Aegean island chapters.
- **Portals:** Persistent compact left sidebar (`220px–248px`) + 2-column dashboard card grid.

### 9.2 Desktop (`>= 1024px` / Wide Displays `>= 1440px`)
- **Max-Width Containment (Portals):** Cap main Portal content width at `max-w-[1280px]` centered inside the workspace beside the `248px` fixed left sidebar so progress bars and class cards remain comfortably scannable on 27" monitors.
- **Game Views on Wide Monitors:**
  - **Open World (3D Playroom):** Canvas remains full-bleed (`100vw × 100dvh`); floating HUD stays anchored cleanly with `max-w-[1440px]` comfortable edge padding (`24px–32px`).
  - **Child Hub, Profile Switch, Story Time:** Center the interactive stage inside a `max-w-[1344px]` frame while allowing the sunlit Aegean sky / Odyssey Midnight starry backdrop to bleed edge-to-edge seamlessly.
- **Pointer & Keyboard Ergonomics (Desktop Only):**
  - Every `.myth-tactile` element MUST support full keyboard navigation (`Tab`, `Enter`/`Space`) and display the high-contrast `4px solid #FBBF24` focus ring on `:focus-visible`.
  - Hover state on desktop uses subtle brightness elevation (`filter: brightness(1.05)`) or gentle `-1px` lift (`transform: translateY(-1px)`) while preserving the solid bottom shadow — never remove the shadow on hover.
  - **Open World 3D Desktop Controls:** Support click-to-walk, mouse drag to orbit, scroll wheel to zoom, `WASD` / Arrow keys optional character movement, `Space` hold for Push-to-Talk, and `Esc` to close drawers.
  - **Teacher Portal Power-User Ergonomics:** Support clicking table/level rows to inspect student completion breakdown, quick copy-to-clipboard toast on `Class Code: OAK-204`, and bulk "Unlock All Term 2" action inside a secondary menu.

---

## 10. Component Library Contract & Architecture

Any developer or AI agent implementing the UI MUST build and reuse these canonical primitives under `src/components/ui/`:

| Component | Purpose | Required Props & A11y Rules |
| :--- | :--- | :--- |
| `<MythButton />` | All primary/secondary clickable buttons | `variant: 'cobalt' \| 'gold' \| 'olive' \| 'white' \| 'navy' \| 'danger'`, `size: 'kid' \| 'portal' \| 'sm'`, `icon?`, `disabled?`. Disabled removes 3D shadow and sets `aria-disabled="true"`. |
| `<MythCard />` | Surface container | `interactive?: boolean` (`true` -> applies 3D drop-shadow + `<button>` semantics; `false` -> flat `.myth-panel-static`). **Never attach `onClick` to a non-interactive card.** |
| `<MythBadge />` | Mode pills, Laurel Points, Term tags | `tone: 'cobalt' \| 'olive' \| 'gold' \| 'locked' \| 'night'`. Enforces verified contrast text colors automatically. |
| `<MythToggle />` | Accessible ON/OFF switches (Limits, Level Release) | `checked`, `onChange`, `label`, `tone: 'cobalt' \| 'olive'`. Renders `role="switch"` + `aria-checked` + `3px` tactile shadow. |
| `<MythAvatar />` | Child or Mythic Companion portrait | `wearable`, `companion`, `size`, `ringTone`. Consistent across Profile Switch, Child Hub, Odyssey Map, Open World, Parent Hub, and Teacher Grid. |
| `<ParentGateModal />` | Child-safe boundary into Parent Hub | Supports 4-digit PIN (if configured) or randomized multiplication/addition challenge (`e.g. 7 + 8`). |
| `<LevelNode />` | Odyssey Map island marker | `state: LevelAvailability`, `number`, `stars`, `onSelect`. Enforces shadowed-clickable vs flat-locked rule automatically. |
| `<AppShell />` | Top-level route switcher & theme provider | Sets `data-surface="game \| story \| parent \| teacher"` on `<html>` so theme tokens, safe areas, and scroll behavior switch cleanly. |

### Recommended Folder Structure (Building on Current Repo)

```text
src/
├── styles/
│   └── tokens.css              # Tailwind v4 @theme tokens + .myth-tactile utilities
├── components/
│   ├── ui/                     # Reusable Mythiko Chorio primitives (MythButton, MythCard, etc.)
│   ├── canvas/                 # Existing Three.js Open-World 3D Village (RoomScene, Character, PropCatalog)
│   └── navigation/             # KidBottomNav, PortalSidebar, PortalMobileTabs, ParentGateModal
├── features/
│   ├── profiles/               # ProfileSwitchScreen
│   ├── child-hub/              # ChildHomeScreen, MiniGamesHub
│   ├── odyssey-map/            # OdysseyMapScreen, LevelNode, resolveLevelState()
│   ├── open-world/             # MythikoVillageScreen (wraps RoomScene + Greek HUD)
│   ├── story-time/             # StoryTimeScreen, FablePlayer, SleepTimer, ScreenDimOverlay
│   ├── parent-portal/          # ParentOverview, ClassStoryFeed, SchoolSync, BedtimeControls
│   └── teacher-portal/         # TeacherLevelRelease, MythicStudentGrid, ClassCodeShare
├── store/
│   ├── useSessionStore.ts      # Active family, active child profile, parentGateUnlocked
│   ├── useProgressStore.ts     # Odyssey levels, teacher releases, Laurel Points
│   └── useRoomStore.ts         # Existing 3D room state (scoped by childProfileId)
└── services/
    ├── supabaseClient.ts
    ├── classReleaseService.ts
    └── storyAudioService.ts
```

---

## 11. AI Coding Agent & Developer Pre-Ship Checklist

Before considering ANY new screen, modal, or PR complete, verify every item:

- [ ] **Theme Audit:** Zero witches, wizards, pointy hats, skulls, or off-brand assets anywhere in UI copy, icons, or 3D props.
- [ ] **Drop-Shadow Affordance Audit:** Every clickable element has a crisp solid 3D bottom drop-shadow (`:active` depresses into the shadow); every static container, caption, and teacher-locked level is flat (`box-shadow: none`).
- [ ] **WCAG Contrast Audit:** Zero white text on `#FBBF24` gold or light sky backgrounds; all body text `>= 4.5:1` and primary kid/button labels `>= 7.0:1`.
- [ ] **Dual-Mode Level Audit:** Tested both `classroom_id = null` (Family Self-Paced) and `classroom_id != null` (Teacher-Controlled Release with locked future levels).
- [ ] **Child Safety Audit:** No un-gated path from any `/kid/*` route to `/parent/*`, `/teacher/*`, or external URLs.
- [ ] **Mobile Check (`375×812` & `390×844`):** Uses `h-dvh`, respects `safe-area-inset-*`, zero horizontal overflow, bottom nav/sheets replace desktop sidebars, touch targets `>= 56px` (kid) / `>= 44px` (portal).
- [ ] **Tablet (`1024×768`) & Desktop (`1440×900`) Check:** Portals constrained to `max-w-[1280px]`, keyboard Tab + `:focus-visible` ring works on every control, hover states never erase drop-shadows.
- [ ] **Night Mode Check (Story Time):** Zero bright white surfaces, sleep timer works cleanly, screen-dim overlay toggles reliably, auto-continues gently if child falls asleep during a choice prompt.
