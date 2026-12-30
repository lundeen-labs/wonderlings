# core

Shared types and constants. No dependencies on other domains.

- `types.ts` — shared foundation types (`SkillId`, `AudioRef`, `GradeLevel`, `CpaLevel`, `Attempt`, `HintStep`, `HintHighlight`) plus re-exports from `activityTypes.ts` and `math.ts`.
- `activityTypes.ts` — complete 28-type `Activity` discriminated union (14 existing + 6 new Math, 6 Reading, 2 Science), `ActivityBase`, and domain enums.
- `math.ts`, `math.test.ts` — `Op` (`"+" | "-" | "*" | "/"`), `Expr`, exhaustive `applyOp`, `evalExpr`, `opSymbol`, `nearlyEqual`, plus tests covering `balance.ts`.
- `balance.ts` — pure relational-equality helpers for `balance_equation` (both-side evaluation, missing-side recovery, missing addend, true/false judgment).
- `constants.ts`, `constants.test.ts` — mastery threshold, success band, BKT/SM-2 defaults, feature switches.
- `garden.ts` — Pure arithmetic helpers for Coral Garden (`bar_model`, `add_three`).
- `treetops.ts` — Pure sequence and sort validation helpers for Toucan Treetops.
- `engine.test.ts` — cross-domain integration test (composes content + mastery + persistence).

## Progress Log

### 2026-12-30
- Raised `NARRATION_RATE` in `constants.ts` from `0.7` to `0.88` to match the direct by-ear auditory audit winner (warm, clear, zero stretched-vowel distortion).

### 2026-12-29
- Turned `SHOW_PLAY_GUIDES` on in `constants.ts` so every place's own host animal stays visible beside its painted teaching surface during play, with zero cross-place hijacks.

### 2026-12-28
- Removed unused `balanceSideValue` export from `balance.ts` (knip clean) and updated `barKey()` in `garden.ts` to compute `difference`, `larger`, and `smaller` compare targets matching `player/kernel.ts`.
- Added `GradeLevel` (PK–5) and 4-tier `CpaLevel` (`concrete | bridge | pictorial | abstract`) in `types.ts`.
- Extracted `activityTypes.ts` (all 28 activity types across Math, Reading, and Science), `math.ts` (4-op arithmetic), `balance.ts` (equality & judge-mode helpers), and `math.test.ts`.

### 2026-12-27
- Removed unused `PIECE_MARKS` constant from `treetops.ts` after unifying Toucan Treetops pictorial copy onto real piece names.

### 2026-12-10
- Synced `core/README.md` inventory (`constants.test.ts`, `garden.ts`, `treetops.ts`).
