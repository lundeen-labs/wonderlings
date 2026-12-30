# Character Sprites, Roster, Cast & Decode Registry

Manages character identities, land-to-cast mappings, frame schedules, extended sprite variants, bounded decoded bitmap caching, and character backstories.

## Inventory

- **Core Definitions**: `types.ts`, `roster.ts`, `land-cast.json`, `index.ts`
- **Animation & Variants**: `clock.ts`, `director.ts`, `sprites.ts`, `extras.ts`, `motionGate.ts`, `confetti.ts`, `frameScale.ts`, `frameScale.test.ts`, `Character.tsx`
- **Decoded Frame Cache**: `registry.ts`, `registry.test.ts` (`MAX_HELD_FRAMES = 256` O(1) LRU bitmap retention via `createFrameCache`, `deleteWhere`, `releasePrefix`, and cancellable ref-counted `createPrefetchScheduler`)
- **Stories & Parity Tests**: `backstory.ts`, `backstories/`, `roster.test.ts`, `director.test.ts`, `extras.test.ts`, `Character.test.tsx`

## Tried, Superseded & Do-Not-Duplicate

- **Unbounded `HTMLImageElement[]` Retention (Superseded 2026-12-09)**: Replaced unbounded `held` array + `decoded` set in `registry.ts` with a 256-slot O(1) LRU `createFrameCache` so bitmap RAM stays bounded across all 67 animals.
- **Relit-3D (`pixel-waterfall`) & `specs.py` Coupling (Retired 2026-12-09)**: Extracted `land-cast.json` as the single tool-agnostic land-to-animal mapping and deleted unused relit 3D WebP sets.

- **Permanent Fire-and-Forget Prefetch Set (Superseded 2026-12-10)**: Removed `prefetched` permanent suppression set in `registry.ts` so evicted frames can be re-warmed, returning an idempotent ref-counted cancel callback wired into `Character.tsx` unmount hooks.

- **Hardcoded Cadence Literals in `extras.test.ts` (Superseded 2026-12-28)**: Replaced hardcoded `4000`/`9000` ms gesture-slot literals with imports of `GESTURE_FIRST_MS` and `GESTURE_EVERY_MS` from `sprites.ts` so tests stay aligned with calm cadence tuning.

## Progress Log

### 2026-12-29
- Added `frameScale.ts` / `frameScale.test.ts` and wired per-frame size-lock normalization from `public/sprites/frame-scales.json` into `Character.tsx` (`transformOrigin: "50% 93%"`) so all 67 animals hold constant visual size across idle, welcome, hint, and celebrate frames.

### 2026-12-28
- Calmed idle animal cadence across maps: slowed `IDLE_LOOP_MS` (`2000 -> 3400` ms in `types.ts`), idle gestures (`GESTURE_FIRST_MS` `4s -> 14s`, `GESTURE_EVERY_MS` `9s -> 28s` in `sprites.ts`), blinks (`BLINK_GAPS_MS` `[4.2, 5.1, 4.6, 5.6]` s), and `livelyExpressionAt` (`Character.tsx`: single brief smile every `14s` instead of 3 switches every `3.4s`).
- Updated `extras.test.ts` (13/13 passed) to import `GESTURE_FIRST_MS` / `GESTURE_EVERY_MS` instead of hardcoded legacy timing literals; synchronized identical cadence constants onto `ai-studio/preview` (`b815a1fd`).

### 2026-12-22
- Restricted ambient `livelyExpressionAt` idle cycling in `Character.tsx` to gentle smiles (`mouth_B` and `mouth_E` only, removing startled `mouth_C` from idle cycles while keeping `mouth_A..F` intact for spoken lip-sync).

### 2026-12-10
- Added `lively` idle facial micro-expression cycling (`mouth_B`/`C`/`E` smiles in `Character.tsx` + `Character.test.tsx`) staggered per animal whenever animation is active (`!still`).
- Guarded `loadExtras` in `extras.ts` against `text/html` dev SPA fallback responses (`extras.test.ts`) to eliminate false JSON parse console errors on optional manifests.
- Completed missing frames for Roxie (`hint`, `support`, `attention`) and promoted all 57 native casts into `DRAWN_NATIVES` in `types.ts` (all 67 cast animals 67/67 verified via `roster.test.ts`).
- Replaced permanent prefetch lock in `registry.ts` with `createPrefetchScheduler`, added `deleteWhere` / `releasePrefix` eviction helpers and idle/blink/welcome priority ordering in `prefetchAnimal`, wired cleanup into `Character.tsx`, and expanded `registry.test.ts`.

### 2026-12-09
- Added `land-cast.json` (14 lands, 67 animals) and replaced unbounded bitmap retention in `registry.ts` with `createFrameCache` (`MAX_HELD_FRAMES = 256`) plus `registry.test.ts`.
