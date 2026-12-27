# player/

The activity-playing engine that sits between the app shell and the manipulatives.

## Responsibility

- **`kernel.ts`** (`kernel.test.ts`) — the `Answer` union (what a child commits), `Grade`, the `RendererProps`
  interface every renderer implements, and `gradeAnswer(activity, answer)` — the single,
  total source of truth for correctness across all activity types.
- **`registry.ts`** (`registry.test.ts`) — `Activity["type"] → renderer component` map. Adding an activity kind =
  register one renderer; the engine never changes (spec §7). `getRenderer` returns `null` for an
  unregistered type so the caller can render a safe fallback (spec §17).
- **`lifecycle.ts`** (`lifecycle.test.ts`), **`useActivityMachine.ts`** (`useActivityMachine.test.ts`), **`cpa.ts`** (`cpa.test.ts`), **`hints.ts`** (`hints.test.ts`), **`diagnose.ts`** (`diagnose.test.ts`), **`guideTalk.ts`**, **`autoCommit.ts`** (`autoCommit.test.tsx`, `autoCommit.boards.test.tsx`), **`PlayWords.tsx`** (`PlayWords.test.tsx`), **`useMissBeats.ts`** (the near twin the second miss works, step 3), and **`feedback/`** (`HintPanel`, `WorkedTwin`, `CorrectionPanel`, `FeedbackBeat`) — pure activity state machine, graduated hint ladder, CPA fallback, misconception diagnosis, auto-commit (a correct board that holds still answers by itself; a wrong one waits for Done), and playable word prompts.
- **`ActivityPlayer.tsx`** (`ActivityPlayer.test.tsx`) — mounts the registered renderer for the current activity, grades the
  committed answer via the kernel, shows encouraging color+icon feedback ("not yet" / "yes!"),
  and reports the `Grade` to the session loop via `onComplete`.

## Public interface

`gradeAnswer`, `registerRenderer` / `getRenderer` / `clearRenderers`, `<ActivityPlayer>`, and the
`Answer` / `Grade` / `RendererProps` types.

## Depends on

`core/` (Activity union, Expr), `a11y/` (reduced-motion), React.

## Progress Log

### 2026-12-10
- Updated `player/README.md` inventory with lifecycle, CPA, hints, diagnosis, PlayWords, and all test files.

### 2026-12-27 (step 3)
- The miss ladder changed on purpose: miss 1 nudge (with the diagnosed correction), miss 2 a worked example of a different, similar question (`useMissBeats.ts`, `content/twin.ts`, `feedback/WorkedTwin.tsx`), then back to the child's own; miss 3+ narrowed. `lifecycle.test.ts` and `hints.test.ts` changed with it.
- `ActivityPlayer` takes `workedExample` (step 3): a new skill's worked example, shown in the hint area before the first try while the child plays its near twin.
