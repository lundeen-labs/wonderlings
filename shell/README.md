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
- **`sessionPick.ts`** — the session's picker (step 3): a running practice round's fact questions, the skill underneath the child took (up to 3 questions, as review), a new skill's worked rounds (its example worked beside a near twin; `SessionOptions.workedRounds`, on in the app for boards that can show the example), a due check or fact at most once in any 5 questions, also at a finished place (oldest due first; a place still opens on its own first board; stretch play fills the gaps), practice by band, Elo, rung (only the closest row when the place has nothing at the child's level: an easier row plays as review, a harder one as new), the place's level and the build share with a held look-alike mixed in on its turn, a thinking line on about 1 practice question in 5 (K-1 form), then stretch and endless play past mastery. Returns what was served (`Served`).
- **`sessionChecks.ts`** — the live check schedule (`rules/checks.ts`): writes an old save's mastered skills their check rows once (`checkFromLegacy`, keeping their review dates), moves rows on check answers and implicit reviews, starts the 3-question check 7 days after step one.
- **`sessionLevels.ts`** — the live levels of one place (`rules/level.ts`): the place's target level, the level cost of an item, and practice answers moving a skill's level, saved with its peak (`rules/levelRecord.ts`); the window since the last move is rebuilt from the attempt log, so it carries over between visits, and only a new peak is reported as up.
- **`sessionOffers.ts`** — the place's rows as play reads them (step 3): the row an item belongs to, the playable row closest to the child's level, the skill underneath (only when this place has questions for it, so no other animal teaches here), the object-picture-number stage by first-try rights since the skill's level moved, and the offer a first-try miss brings (`rules/miss.ts`).
- **`sessionRounds.ts`** — practice rounds (step 3): held facts and words, offered once per skill per visit after 4 questions, fact questions until about a minute inside or 15 (no clock shown), then only the child's own count, kept as `lastRoundCount`.
- `sessionRules.test.ts` — the session by the step 3 rules: worked rounds, attempt kinds, thinking answers never moving the level but still teaching the engine, due checks one in five at a finished place, checks at 7 days, old review dates kept, at most 1 check in 5, a drop never reported.
- `sessionPlayRules.test.ts` — the closest row (review below, new above), offers after misses on two different questions, taking the skill underneath, the object-picture-number stage, practice rounds offered once and counted.
- **`ThinkingCaption.tsx`**, `ThinkingCaption.test.tsx` — the thinking question's line on the play screen, read aloud by the place's animal (K-1 after the ask, 2nd-5th on the hear button), with 2nd-3rd grade's pick-a-reason and 4th-5th's build-a-reason buttons when the row has reasons (step 5's content).
- **`usePlayRules.tsx`** — step 3 on the play screen (split from `App.tsx`): the stage the session picked, the offers after misses and the skill underneath, the round card, the thinking line and its read-aloud.
- **`RoundCard.tsx`**, `RoundCard.test.tsx` — a practice round's offer with only the child's own last count, and its count when it ends; no clock, nothing won.
- **`PlayOverlays.tsx`** — what floats over the play screen (the endless-play cue, the thinking line, a friend earned, the on-ramp offer) and where it stands (`playBackdrop`), split from `App.tsx`.
- **`EmptyPlace.tsx`** — a place with nothing to play right now: its animal's words and the way back to the map (split from `App.tsx`).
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

- **`heldLands.ts`**, `heldLands.test.ts` — `syncHeldLands(db)`: fills the child's `learner.heldLands` from the finished rule (`story/finished.ts`) and what the database holds (P(known), Wonderlings collected, checks ever held); run in `openChild` (boot and switch, so an old save gets its held lands the first time it opens) and after every answer in `session.ts`. Only adds lands; writes nothing when none is new.
- **`boot.ts`**, `boot.test.ts` — one child's state for the shell (`loadChildState`: settings, mastery, rewards, name, story memory and the first screen), read at boot, after a restore and on a switch; `bootDevice` (open "mathlings", make sure child 1 is listed, open the active child, falling back to child 1), `openChild`, `loadChildSummaries` (name, recording, grade, and `askGrade` from `gradeQuestionFor`: plays, no grade, never asked); also `loadStoryMemory` (review visits due by the check schedule since step 3, read the same way the first session writes old saves' rows, and the skills ever held, which keep their stamps and stars after a failed check) and the `nameAsked` / `storySeen` settings keys.
- **`useChildren.ts`** — the shell's hook over the children: boot, `switchTo`, `addChild`, `setGrade`, settings saves (sound for the device), whole-device backup and restore. Keeps the shell's `dbRef` on the playing child's database; child 1's is the device connection, closed once.
- **`AppChildren.test.tsx`** — one child boots as before; two children ask who is playing; switching from the map and the hub reloads each child; a setting saved while child 2 plays lands in child 2's database only; a grown-up adds a child.
- **`ParentHub.tsx`** — the grown-ups' hub (settings, the name, the Children card, play-together cards, backup and restore; an older one-child backup shows `parent/RestoreChooser` in place of the hub until the grown-up picks the child and confirms, or cancels).
- **`useRestoreFlow.ts`** — the hub's restore steps: read and check the file (`backupKind`) before any write, restore a whole-device file at once, hold an older one-child file for the chooser, and a status line with the result.
- **`AppGradeQuestion.test.tsx`** — a child who already plays without a grade is never stopped at launch; the hub asks once (a grade, or "Not now"), progress is untouched, and it is never asked again.
- **`AppRestore.test.tsx`** — an older backup asks which child, confirms naming that child and replaces only that child (not the one playing); a new child from the backup with the file's name; Cancel restores nothing; a file that is not a backup changes nothing.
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

### 2026-12-27 (step 3)
- The session plays by the level and practice rules: `served()` gives the current question's kind (practice, review, check, twin, thinking) and its beats (thinking line, worked example, a level-up just before); every attempt is logged with its kind and feeds only what its kind feeds (`rules/feeds.ts`); checks at 7, 21 and 56 days replace the 14-day half-life as the review scheduler.
