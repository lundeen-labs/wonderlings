# Godot level and practice rules

The level and practice rules of step 3 (2026-12-27), ported from the web's `rules/` folder as pure static
GDScript. Every number comes from `res://data/rules.json` (exported from `rules/constants.ts` by
`npm run godot:data`), so both engines play by the same numbers, and `test/test_rule_cases.gd` runs every
shared rule case (`res://data/rule_cases.json`, copied from `rules/cases.json`) through these functions.
Snake_case here; the fixture keeps the web's camelCase and the test's dispatchers translate.

## Inventory

- `rules.gd`, `rules.gd.uid` — `Rules`: reads `rules.json` once; `value`, `num`, `real`, `tag`, `days`.
- `level_rules.gd`, `level_rules.gd.uid` — `LevelRules` (web `rules/level.ts`): the half-grade scale K.0-5.5, the up and down moves, the shown peak, a land's levels, a place's target level, the level cost of a question.
- `warmup_rules.gd`, `warmup_rules.gd.uid` — `WarmupRules` (web `rules/warmup.ts`, `rules/sim.ts` `levelTrace`): the start level from the grade picked, the six-question staircase, play starting one notch easier, probably-known skills, the start of a child with progress and no grade, the scripted-child replay.
- `check_rules.gd`, `check_rules.gd.uid` — `CheckRules` (web `rules/checks.ts`): learned step one as on the web (`step_one_held`, `range_shown`, `gated_p_known`: 4 different first-try rights, one from the hardest third, and 95%; `PlayBook` gates every BKT update with it), the checks at 7, 21 and 56 days, the failed-check P(known) and `failed_at` (only rights after it count, `solved_since`), due checks oldest first, an old save's first check from the retired half-life.
- `share_rules.gd`, `share_rules.gd.uid` — `ShareRules` (web `rules/share.ts`, `mix.ts`, `rounds.ts`): at most 1 review in 5, implicit review, build or pick, mixing a held look-alike, practice rounds.
- `think_rules.gd`, `think_rules.gd.uid` — `ThinkRules` (web `rules/thinking.ts`): about 1 question in 5 is a thinking question, its step, form, line, the ask (reasons or parts when authored) and when it is read aloud.
- `warmup_run.gd`, `warmup_run.gd.uid` — `WarmupRun`: the math warm-up in play from `data/warmup.json`, owed only by a child with no progress; saves math's start, `warmup_done`, the answers as kind `warmup` and the probably-known seeds with their spot questions.
- `play_book.gd`, `play_book.gd.uid` — `PlayBook`: one child at one place (web `shell/session.ts` and its pickers): the warm-up, a due check at most once in 5 (not first; a finished place fills the gaps with stretch practice), practice by band plus level and build costs, about 1 in 5 a thinking question (from the row the question belongs to, in its grade's form when the row has its content, with when it is read aloud), and the step 3 slots of `PlaySteps`; records each answer by kind into the profile's `levels` (with peaks; the level window rebuilt from `attempts`, so it carries over between visits; a level it cannot read left as it is), `checks` and `attempts`; an old save's mastered skill gets its first check once.
- `play_steps.gd`, `play_steps.gd.uid` — `PlaySteps` (web `shell/sessionOffers.ts`, `sessionRounds.ts`, the worked, mixing and underneath slots of `sessionPick.ts`): the closest row when a place has nothing at the child's level (easier as review, harder as new), the skill underneath after misses on two different questions (only when this place has questions for it), worked rounds for a new skill (never on a review row), a held look-alike on its turn (a thinking line may ride on it), the object-picture-number stage (objects only on Godot's boards), practice rounds for held facts skills with only the child's own count (`last_round_count`).
- `miss_rules.gd`, `miss_rules.gd.uid` — `MissRules` (web `player/lifecycle.ts` `ladderStep`, `rules/miss.ts`, `closest.ts`, `cpa.ts`): nudge, worked twin, narrowed; the offers; the skill underneath; objects, pictures, numbers; the closest row.

## Progress Log

### 2026-12-27
- Added the folder: Godot runs all 158 shared rule cases (`test/test_rule_cases.gd`).
- Added `warmup_run.gd` and `play_book.gd`: Godot plays by the rules (`test/test_rule_wiring.gd`).
- Added `play_steps.gd`: the closest row, offers and the skill underneath, worked rounds, mixing, the CPA stage and practice rounds (`test/test_play_steps.gd`).
