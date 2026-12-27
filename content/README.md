# content

The curriculum as typed data.

- `schema.ts`, `schema.test.ts` — Zod schema for `Activity`, with a compile-time consistency check against `core/types`.
- `generators.ts`, `generators.test.ts` — programmatic item families (ten-frame, make-ten, fact recall, base-ten, balance).
- `gardenGenerators.ts`, `gardenHints.ts` — Coral Garden (`bar_model`, `add_three`) items and hint ladders.
- `treetopsItems.ts` — Toucan Treetops (`pattern_strip`, `sort_bins`) curated item bank.
- `hintLibrary.ts`, `hintLibrary.test.ts` — graduated hint ladders per activity kind and error tag.
- `misconceptions.ts`, `misconceptions.test.ts` — diagnostic misconception tags and feedback mapping.
- `index.ts`, `index.test.ts` — assembled `CONTENT` set + `validateContent` (schema + id uniqueness).
- `answerKeys.test.ts` — every `CONTENT` answer key checked by a second method: the question is read back from the guide's words, the number sentence, the board and the item's id, counted out one at a time, and compared with every answer the screen can give. It ends by breaking every key in memory to prove a wrong one is caught. New ask wording or a new id format needs a rule in its `WORDS` or `IDS` table, or the test fails; a new activity kind needs a board there.

Depends on: `core`, `player`.

## Progress Log

### 2026-12-27
- Added `answerKeys.test.ts`: 1,960 questions of 14 kinds checked, no wrong key and no second right answer among the answers a screen can give. Not checked: the drawn pixels (piece art, the hands' fingers), the spoken audio, hint and praise text.
- Found, not changed: the 25 `balance:a+b:l` items show the total alone ("? = 5"), so they are 9 different questions and never ask for a missing addend.

### 2026-12-10
- Updated `content/README.md` inventory with reef/treetops item banks, hints, misconceptions, and test suites.
