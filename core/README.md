# core

Shared types and constants. No dependencies on other domains.

- `types.ts` — `Activity` discriminated union, `SkillId`, `Op`, `Expr`, `CpaLevel`.
- `constants.ts`, `constants.test.ts` — mastery threshold, success band, BKT/SM-2 defaults, feature switches.
- `answerKey.ts`, `answerKey.test.ts` — the expected numbers of make ten, facts, compare, base ten and number bonds, read by the grader, the diagnoser, the praise and the abstract sentence (restored from wave 0).
- `garden.ts` — Pure arithmetic helpers for Coral Garden (`bar_model`, `add_three`).
- `treetops.ts` — Pure sequence and sort validation helpers for Toucan Treetops.
- `engine.test.ts` — cross-domain integration test (composes content + mastery + persistence).

## Progress Log

### 2026-12-10
- Synced `core/README.md` inventory (`constants.test.ts`, `garden.ts`, `treetops.ts`).
