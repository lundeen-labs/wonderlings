# player/

The activity-playing engine that sits between the app shell and the manipulatives.

## Responsibility

- **`kernel.ts`** (`kernel.test.ts`) — the `Answer` union (what a child commits), `Grade`, the `RendererProps`
  interface every renderer implements, and `gradeAnswer(activity, answer)` — the single,
  total source of truth for correctness across all activity types.
- **`registry.ts`** (`registry.test.ts`) — `Activity["type"] → renderer component` map. Adding an activity kind =
  register one renderer; the engine never changes (spec §7). `getRenderer` returns `null` for an
  unregistered type so the caller can render a safe fallback (spec §17).
- **`lifecycle.ts`** (`lifecycle.test.ts`), **`useActivityMachine.ts`** (`useActivityMachine.test.ts`), **`cpa.ts`** (`cpa.test.ts`), **`hints.ts`** (`hints.test.ts`), **`diagnose.ts`** (`diagnose.test.ts`), **`guideTalk.ts`**, **`lastInput.ts`**, **`FitToBox.tsx`**, **`PlayWords.tsx`** (`PlayWords.test.tsx`), and **`feedback/`** (`HintPanel`, `CorrectionPanel`, `FeedbackBeat`, `CalmBreath`, `ConsequenceBanner`) — pure activity state machine, 4-tier CPA progression/fallback, graduated hint ladder, misconception diagnosis, input-modality tracking, skippable consequence beat, and playable word prompts.
- **`ActivityPlayer.tsx`** (`ActivityPlayer.test.tsx`) — mounts the registered renderer for the current activity, grades the
  committed answer via the kernel, shows encouraging color+icon feedback ("not yet" / "yes!"),
  and reports the `Grade` to the session loop via `onComplete`.

## Public interface

`gradeAnswer`, `registerRenderer` / `getRenderer` / `clearRenderers`, `<ActivityPlayer>`, and the
`Answer` / `Grade` / `RendererProps` types.

## Depends on

`core/` (Activity union, Expr), `a11y/` (reduced-motion), React.

## Progress Log

### 2026-12-29
- Hoisted `staleBaseTenCorrection` -> `activeCorrection` in `ActivityPlayer.tsx` so `hintSpeakReady` and the correction speech timer skip waiting when a stale base-ten correction banner is suppressed.
- Suppressed stale abstract correction banners immediately after switching to `"Show me with ..."` (`forcedConcreteAtMiss` in `ActivityPlayer.tsx`), tightened `PlayWords.tsx` stack gap with `bg-white/95` readability, and kept hint/correction replay buttons inline with zero line-wrap.
- Routed `hintVoice` to the active place's own `guide` (eliminating Newton hijack), mounted `StageHost` in a non-overlapping row beside the board (suppressed only when the guide itself is the hopping board piece), enabled `Journey`'s `celebrate3` flight across all 14 open lands, and cleaned `PlayWords.tsx` down to the crisp repeat-audio icon button without duplicate tiny animal heads (`ActivityPlayer.test.tsx`, `PlayWords.test.tsx`).

### 2026-12-28
- Memoized `speak`, cleared `sayAskAgain` timer on unmount, sequenced `CorrectionPanel` → `HintPanel` speech without muting or concatenating, routed hints outside the Jungle to the place's own guide voice (removing cross-land Zen/Journey bleed), extracted `FitToBox.tsx`, `feedback/CalmBreath.tsx` (with spoken breathing cue), and `feedback/ConsequenceBanner.tsx` (skippable consequence beat in `lifecycle.ts` / `useActivityMachine.ts`), and upgraded `cpa.ts` to 4 tiers (`concrete -> bridge -> pictorial -> abstract`) honoring `cpaHint: "drop-to-concrete"`.
- Extended `Answer` union (`time`, `fraction`, `coords`, `text`, `multiChoice`, `simRun`, widened `choice`/`compose`) and implemented exhaustive `gradeAnswer` and `diagnose` + `PRODUCIBLE_TAGS` across all 28 activity types in `kernel.ts`, `diagnose.ts`, `kernel.test.ts`, and `diagnose.test.ts`.

### 2026-12-27
- Updated `CONCRETE_NOUN` in `ActivityPlayer.tsx` (`shoot: "bamboo shoots"`, `bamboo: "bamboo and shoots"`) and the pictorial fallback praise expectation in `ActivityPlayer.test.tsx` to Beaker's themed vine-swing wording.

### 2026-12-10
- Updated `player/README.md` inventory with lifecycle, CPA, hints, diagnosis, PlayWords, and all test files.
