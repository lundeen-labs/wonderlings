# content

The curriculum as typed data.

- `schema.ts`, `schema.test.ts` — Zod schema for `Activity`, with a compile-time consistency check against `core/types`.
- `generators.ts`, `generators.test.ts` — programmatic item families (ten-frame, make-ten, fact recall, base-ten, balance).
- `balance.ts` — a balance item's key, sides and labels (true/false items, the box on either side, stones already on the pan).
- `balanceItems.ts`, `balanceHints.ts`, `balanceWords.ts` — Seesaw River's items (plus the 50 retired plain-sum items kept for saves), hint ladders, and asks and praise (with Banana Grove's one more / one less).
- `gardenGenerators.ts`, `gardenHints.ts` — Coral Garden (`bar_model`, `add_three`) items and hint ladders.
- `treetopsItems.ts` — Toucan Treetops (`pattern_strip`, `sort_bins`) curated item bank.
- `hintLibrary.ts`, `hintLibrary.test.ts` — graduated hint ladders per activity kind and error tag.
- `misconceptions.ts`, `misconceptions.test.ts` — diagnostic misconception tags and feedback mapping.
- `index.ts`, `index.test.ts` — assembled `CONTENT` set + `validateContent` (schema + id uniqueness).

Depends on: `core`, `player`.

## Progress Log

### 2026-12-10
- Updated `content/README.md` inventory with reef/treetops item banks, hints, misconceptions, and test suites.
