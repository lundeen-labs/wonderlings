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

### 2026-12-28
- Added `storage.ts` / `storage.test.ts` (`requestPersistentStorage()` via StorageManager API), raised floating sound-button wrappers to `z-40`, added `InstallAppButton` to Grown-ups hub, and removed home-screen Free play / Jungle Friends / My Journal routing (`App.tsx`, `App.test.tsx`).
- Removed discarded boot-time `getOwnedRewards` database read and import from `App.tsx`.

### 2026-12-10
- Synced `shell/README.md` inventory (`App.test.tsx`, `session.test.ts`, `treetopsSession.test.ts`).
