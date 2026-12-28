# player/

The activity-playing engine that sits between the app shell and the manipulatives.

## Responsibility

- **`kernel.ts`** (`kernel.test.ts`) — the `Answer` union (what a child commits), `Grade`, the `RendererProps`
  interface every renderer implements, and `gradeAnswer(activity, answer)` — the single,
  total source of truth for correctness across all activity types.
- **`registry.ts`** (`registry.test.ts`) — `Activity["type"] → renderer component` map. Adding an activity kind =
  register one renderer; the engine never changes (spec §7). `getRenderer` returns `null` for an
  unregistered type so the caller can render a safe fallback (spec §17).
- **`lifecycle.ts`** (`lifecycle.test.ts`), **`useActivityMachine.ts`** (`useActivityMachine.test.ts`), **`cpa.ts`** (`cpa.test.ts`), **`hints.ts`** (`hints.test.ts`), **`diagnose.ts`** (`diagnose.test.ts`), **`guideTalk.ts`**, **`lastInput.ts`**, **`PlayWords.tsx`** (`PlayWords.test.tsx`), and **`feedback/`** (`HintPanel`, `CorrectionPanel`, `FeedbackBeat`) — pure activity state machine, graduated hint ladder, CPA fallback, misconception diagnosis, input-modality tracking, and playable word prompts.
- **`ActivityPlayer.tsx`** (`ActivityPlayer.test.tsx`) — mounts the registered renderer for the current activity, grades the
  committed answer via the kernel, shows encouraging color+icon feedback ("not yet" / "yes!"),
  and reports the `Grade` to the session loop via `onComplete`.

## Public interface

`gradeAnswer`, `registerRenderer` / `getRenderer` / `clearRenderers`, `<ActivityPlayer>`, and the
`Answer` / `Grade` / `RendererProps` types.

## Depends on

`core/` (Activity union, Expr), `a11y/` (reduced-motion), React.

## Progress Log

### 2026-12-27
- Updated `CONCRETE_NOUN` in `ActivityPlayer.tsx` (`shoot: "bamboo shoots"`, `bamboo: "bamboo and shoots"`) and the pictorial fallback praise expectation in `ActivityPlayer.test.tsx` to Beaker's themed vine-swing wording.

### 2026-12-10
- Updated `player/README.md` inventory with lifecycle, CPA, hints, diagnosis, PlayWords, and all test files.
