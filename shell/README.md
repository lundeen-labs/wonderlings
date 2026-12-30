# shell/

The app shell: boots a learning session and mounts the activity player. The seam
between the DOM app and the engine.

## Responsibility

- **`session.ts`** — the learning loop. `createSession(db?, regionId?)` hydrates per-skill mastery
  and the collected-Wonderling set from IndexedDB, picks a DAG-aware item (`selectNextItem`, optionally
  scoped to one world-map region's skills), and on `submit()` updates BKT, persists, **awards any
  Wonderlings whose skill just crossed the mastery threshold** (deterministic, persisted, returned for a
  celebration), and advances. The just-served item is excluded from the next pick (anti-repeat).
  `Session` exposes `current` / `submit` / `mastery` / `owned` / `close`. **Note:** when given a shared
  `db`, the session reuses that connection, so the shell does **not** call `close()` on it (that would
  close the shared db) — the shell closes the db once on unmount.
- **`App.tsx`** — a dep-free **view-state machine** over one shared IndexedDB connection. Views:
  `home` (world map), `activity` (region session through `<ActivityPlayer>`), `collection`
  (kid-facing, ungated), and a grown-up area (`parent` hub → `settings` / export-restore) **guarded by
  the parental gate**. Registers all five renderers at module load, loads settings (calm mode →
  `html[data-calm]`; `reducedMotion` = OS ‖ setting), and surfaces a Wonderling celebration banner.
  `src/App.tsx` re-exports this as the app entry.

## Public interface

`createSession(db?, regionId?)` → `Session` ({ `current`, `submit`, `mastery`, `owned`, `close` });
`<App>` (default export).

## Depends on

Every domain: `content/`, `mastery/`, `persistence/` (db + transfer), `player/`, `manipulatives/`,
`rewards/`, `settings/`, `worldmap/`, `parent/`, `a11y/`.

## Not yet (M5)

Transitioned to active multi-land shell (`App.tsx`, `App.test.tsx`, `session.ts`, `session.test.ts`, `treetopsSession.test.ts`).

## Progress Log

### 2026-12-29
- Wired `<PlaceBackdrop>` for activity, empty, and round-complete views in `App.tsx` so every one of the 64 open places plays over its own painted landmark environment.

### 2026-12-28
- Removed static `content/index.ts` import from `session.ts` and lazy-loaded `ActivityPlayer` (prefetched inside `rendererLoaders.ts`) plus `placement/boot.ts` in `App.tsx`, dropping the app entry chunk to `171,843 B` gzipped (`90%` of the unchanged `191,350 B` budget). Fixed Biome a11y semantics on `RoundCompleteCard.tsx` (`<output>` / `<fieldset>`).
- Updated `session.ts` and `session.test.ts`: lazy land content loading via `loadLandContent` / `getLandContentSync`, strict exact-place single-activity filtering (`item.place === regionId && item.type === place.activityType`), `intraPlaceSkills` prerequisite enforcement under `bypassLocks`, aligned `bktParamsFor(activity)` (`0.5` for balance `judge: true`, `1/3` for 3-way compare, `0.1` constructed) across `updateBkt`/`selectNextItem`/`Attempt.predicted`, smart stretch rotation, and 5-item visit round API (`roundIndex`, `roundSize`, `roundComplete`, `startNextRound`).
- Extracted `rendererLoaders.ts` (all 28 lazy manipulative loaders via `satisfies Record<Activity["type"], ...>`) and added `RoundCompleteCard.tsx` (calm 5-item visit round summary with "Keep playing" / "Back to map" actions) to `shell/App.tsx`, keeping `App.tsx` well under its legacy line ceiling.
- Extended `StoryMoment` rendering in `App.tsx` across all 14 open lands (`view === "home" || view === "land"`), updated `finishBeat` to launch any of the 64 open places via `openPlaceById` fallback, and tracked persistent non-revocable `earned` skills from both `collection` and `rewardsOwned` via `rewards/stars.ts`.
- Added `storage.ts` / `storage.test.ts` (`requestPersistentStorage()` via StorageManager API), raised floating sound-button wrappers to `z-40`, added `InstallAppButton` to Grown-ups hub, and removed home-screen Free play / Jungle Friends / My Journal routing (`App.tsx`, `App.test.tsx`).
- Removed discarded boot-time `getOwnedRewards` database read and import from `App.tsx`.

### 2026-12-10
- Synced `shell/README.md` inventory (`App.test.tsx`, `session.test.ts`, `treetopsSession.test.ts`).
