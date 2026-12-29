# content

The curriculum as typed data covering all 14 lands and 64 places (PK–Grade 5, strict 1-animal = 1-activity-type invariant).

## Inventory

- `schema.ts`, `schema.test.ts` — Zod schema for all 28 `Activity` types, with a compile-time consistency check against `core/types`.
- `generators.ts`, `generators.test.ts` — Jungle (`ten_frame_build`, `make_ten` expanded to 18 items, `base_ten_compose` 11–99, `balance_equation` with fixed missing-left, both-sides, and `judge: true`, `number_bond`, `quick_look`), Reef (`number_line_jump`, `fact_recall`, `number_path`), and Desert (`compare_quantity` objects) generators.
- `gardenGenerators.ts`, `gardenHints.ts` — Coral Garden (`bar_model` only) items, moved Sky Isles Balloon Port (`add_three`) items, and hint ladders.
- `treetopsItems.ts` — Toucan Treetops (`pattern_strip` only) curated bank and moved Sky Isles Cloud Meadow (`sort_bins`) bank.
- `mathMid.ts` — Sky Isles (G2), Sunny Desert (G2), and Snowy Mountains (G3) curated item packs.
- `mathAdv.ts` — Sunny Savanna (G3–4), Polar Ice (G4–5), and Starlit Space (G5) curated item packs.
- `readingItems.ts` — Word Waterfall (PK–K), Alphabet Orchard (K–2), and Storybook Town (G1–5) zero-microphone reading item packs.
- `scienceItems.ts` — Discovery Grove (K–3), Tinker Canyon (G1–4), and Rainy Wetlands (G2–5) science inquiry item packs.
- `lands.ts` — Lazy per-land dynamic loader (`loadLandContent`) with synchronous cache (`getLandContentSync`).
- `hintLibrary.ts`, `hintExtra.ts`, `hintLibrary.test.ts` — graduated 4-rung hint ladders for all 28 activity types and extended Math modes (`*`/`/`, `judge: true`, `hundreds`, `decimals`).
- `misconceptions.ts`, `misconceptions.test.ts` — diagnostic misconception `CORRECTIONS` closure across every tag in `PRODUCIBLE_TAGS`.
- `index.ts`, `index.test.ts` — assembled 2,677-item `CONTENT` set across all 14 lands / 64 places + `validateContent`.
- `answerKeys.test.ts` — independent recomputed answer-key, neighbour-rejection, and hand-worked spot-check verification across all 28 activity types.
- `oneActivityPerAnimal.test.ts` — enforces all 14 lands open, 64 places playable (`>= 12` items each), non-decreasing grade order PK→5, strict `item.place === place.id && item.type === place.activityType && item.grade === place.grade`, full `SKILL_DAG` coverage, zero duplicate IDs, and lazy `loadLandContent` caching.

Depends on: `core`, `player`, `story`, `mastery`.

## Progress Log

### 2026-12-28
- Completed Wave 2 PK–Grade 5 curriculum buildout: refactored all 11 existing places to strict 1-animal = 1-activity-type (fixed legacy `? = 5` bug in `balance_bay`, expanded `make_ten` to 18 items, moved `sort_bins` → `cloud_meadow`, `add_three` → `balloon_port`, `compare_quantity` → `oasis`, `number_line_jump` → `shell_beach`, `fact_recall` → `kelp_forest`), authored all 53 newly open places across `mathMid.ts`, `mathAdv.ts`, `readingItems.ts`, and `scienceItems.ts` (2,677 total unique validated items), added lazy `lands.ts` loader, completed `misconceptions.ts` + `hintExtra.ts` closure for all 28 activity types, updated `story/StoryViews.test.tsx`, `generators.test.ts`, `index.test.ts`, and `answerKeys.test.ts`, and added `oneActivityPerAnimal.test.ts`.
- Extended `schema.ts` and `schema.test.ts` to validate all 28 activity types, `bridge` CPA level, 4-operator `Op`, decimals, `balance_equation` judge/override flags, and extended `ActivityBase` metadata with bidirectional TypeScript assignability checks.

### 2026-12-27
- Added `answerKeys.test.ts`: 1,960 questions of 14 kinds checked, no wrong key and no second right answer among the answers a screen can give. Not checked: the drawn pixels (piece art, the hands' fingers), the spoken audio, hint and praise text.
- Found, not changed: the 25 `balance:a+b:l` items show the total alone ("? = 5"), so they are 9 different questions and never ask for a missing addend.

### 2026-12-10
- Updated `content/README.md` inventory with reef/treetops item banks, hints, misconceptions, and test suites.
