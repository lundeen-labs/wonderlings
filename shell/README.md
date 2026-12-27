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
- **`sessionPick.ts`** — the session's picker, split from `session.ts` (step 3, no change in behaviour): new learning, then due reviews interleaved, then stretch and endless play past mastery.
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

- **`boot.ts`**, `boot.test.ts` — one child's state for the shell (`loadChildState`: settings, mastery, rewards, name, story memory and the first screen), read at boot, after a restore and on a switch; `bootDevice` (open "mathlings", make sure child 1 is listed, open the active child, falling back to child 1), `openChild`, `loadChildSummaries` (name, recording, grade); also `loadStoryMemory` and the `nameAsked` / `storySeen` settings keys.
- **`useChildren.ts`** — the shell's hook over the children: boot, `switchTo`, `addChild`, `setGrade`, settings saves (sound for the device), whole-device backup and restore. Keeps the shell's `dbRef` on the playing child's database; child 1's is the device connection, closed once.
- **`AppChildren.test.tsx`** — one child boots as before; two children ask who is playing; switching from the map and the hub reloads each child; a setting saved while child 2 plays lands in child 2's database only; a grown-up adds a child.
- **`ParentHub.tsx`** — the grown-ups' hub (settings, the name, the Children card, play-together cards, backup and restore, with the line saying an older backup restores into the playing child).
- **`ProfileScreens.tsx`** — the child-profile screens in one frame (`ProfileScreens`: "who is playing?", adding a child, the first-launch grade question, asked whether or not a name was saved) and the map's `SwitchChildButton` (two faces and the word).
- **`useChildName.ts`** — the playing child's name and recording (`childName`, `nameAudio`) and the name screen's save, skip and remove, writing only the playing child's database.
- **`Screen.tsx`** — every screen's frame and backdrop (`Screen`, `ChosenBackdrop`), moved out of `App.tsx`.
- **`usePlaceSuggestion.ts`**, `usePlaceSuggestion.test.tsx` — the map's suggested place and the on-ramp offer (`mastery/pick.ts`); reads the two places played last from the attempt log once.
- **`OnRampOffer.tsx`**, `OnRampOffer.test.tsx` — the offer card in play, said by the animal of the place being played.
- **`LevelBanner.tsx`**, `LevelBanner.test.tsx` — the endless-play cue ("Bonus play", a "Tricky one" tag on a stretch level) over the play screen; never a level number, count, score, streak or timer.

Past a place's mastery the session serves endless adaptive items (`content/endless.ts`, `mastery/ladder.ts`); `Session.ladder()` reads the place's staircase while an endless item is on screen.

## Progress Log

### 2026-12-27
- Restored endless adaptive play from acf9defc: `session.ts` serves `content/endless.ts` items once every skill a place's items teach is mastered, keeps the live attempt trace for the staircase, draws ties at random (`rand`, injectable); `LevelBanner.tsx` shows the cue without numbers.

### 2026-12-10
- Synced `shell/README.md` inventory (`App.test.tsx`, `session.test.ts`, `treetopsSession.test.ts`).
