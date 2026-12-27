# rules

The level and practice rules (step 3 of the 2026-12-27 plan): pure functions, no React and no IndexedDB, shared
with Godot through `npm run godot:data` (`godot/data/rules.json` and `godot/data/rule_cases.json`).

- `constants.ts`, `constants.test.ts` — the one constants file: every number the rules use, each with an `E`/`O`/`E+O`/`kept` tag and a reason; `core/constants.ts` re-exports the names that lived there. Imports nothing.
- `level.ts` — the half-grade scale (K.0-5.5 as indices 0..11, text at the edges), `levelAfterAnswer` (up: 8 right and 85%; down: two different misses in a row, or under 60% after 6), the peak shown so a drop is never seen, a land's levels, a place's target level and `levelCost` (each half grade a question sits above the target).
- `levelRecord.ts` — one counted answer applied to a skill's saved level row (a level or peak this build cannot read is left as it is; a move keeps the row's other fields; "up" past the old peak only) and the window since the level last moved, rebuilt from the attempt log so it carries over between visits.
- `warmup.ts` — the start level from the grade picked, the six-question staircase (a grade per step, half a grade after the first turn, never above half a grade over its hardest questions), play one notch easier, probably-known skills and the inferred start of a child with progress and no grade.
- `closest.ts` — the place's row closest to the child's level (easier on a tie), played as level, review or new.
- `miss.ts` — the offers after misses on two different questions (picture version, then the skill underneath), `offerOnMiss` (the level window's misses plus this question) and `underneathSkill` (builds-on, code prerequisite, the place's lower row).
- `cpa.ts` — objects, pictures, numbers by first-try right answers in a skill, clamped to what the board draws.
- `checks.ts` — learned step one (the web rule) and step two (3-question check at 7 days, then 21 and 56; a failed check marks `failedAt`, so step one needs fresh right answers after it, `mastery/evidence.ts` `solvedSince`), the review schedule that replaces the 14-day half-life, and `checkFromLegacy` for old saves.
- `share.ts` — at most 1 review or check in 5, implicit review on right answers, build or pick per question and the half-build share.
- `boardModes.ts` — build or pick for every board of the activity list.
- `mix.ts`, `lookAlikes.ts` — a new skill alone for 6, then every 3rd question a held look-alike; no-mix groups (new letter sounds, new words). The pairs and groups live in `constants.ts` so Godot mixes the same.
- `thinking.ts` — 1 in 5 thinking questions: the slot, the five steps in order, the answer form by grade, the line, and `thinkingAsk` (K-1 on the board; 2-3 pick from 2-3 authored reasons, 4-5 build from authored parts, skipped until step 5 authors them).
- `rounds.ts` — practice rounds: facts and words once held (`roundKindFor`), offered after 4 questions of a visit (`roundOfferNow`), about a minute inside or 15 questions, the child's own count; `workedRoundsFor` (a new skill's worked rounds).
- `feeds.ts` — what each kind of answer feeds (level window, BKT, step-one range, checks); a thinking answer feeds all but the level. Godot mirrors it in `PlayBook.FEEDS`.
- `sim.ts`, `sim.test.ts` — simulated children (seeded): 2,000 made-up children through the real warm-up (questions only at the levels that have them, capped like the app's) and level rules; of K-2 children at least 90% settle within 6 warm-up + 15 play questions at model steepness 1.0-1.6, at most 10% end under 70% first try (K-5 too), and at least half of play sits at the exact target; `levelTrace` and the 20 scripted children shared as rule cases.
- `cases.test.ts` — runs every case of `cases.json` through the web rules (the dispatcher table Godot mirrors in `godot/test/test_rule_cases.gd`) and fails if any case did not run.
- `hooks.test.ts` — the helpers the session and later steps call (halves, peaks, step one, spot checks, round count, thinking line).
- `lookAlikes.test.ts`, `underneath.test.ts` — the mixing data and board modes name real ids; the 28 rows with no skill underneath may not grow.
- `cases.json` — the shared rule cases both engines run (copied to `godot/data/rule_cases.json` by `npm run godot:data`).

Depends on: `core`, `mastery` (types), `content` (types). `core` may read `constants.ts` only.

## Progress Log

### 2026-12-27
- New domain: the constants file.
- The pure level, warm-up, closest-row, miss-offer, CPA-order, check, share, mixing, thinking and round rules, with the shared rule cases.
- Godot's half: `godot/scripts/rules/` runs every shared case; `ANSWER_BY_TYPE` and the retired half-life's two numbers moved into `constants.ts` so both engines read them.
