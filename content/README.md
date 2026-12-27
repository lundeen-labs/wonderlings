# content

The curriculum as typed data.

- `twin.ts`, `twin.test.ts` — the near twin of a question (step 3): a different, similar question on the same board and skills, nearest on the skill's ladder (an endless item gets a fresh one from its slot), worked after a second miss.
- `schema.ts`, `schema.test.ts` — Zod schema for `Activity`, with a compile-time consistency check against `core/types`.
- `generators.ts`, `generators.test.ts` — programmatic item families (ten-frame, make-ten, fact recall, base-ten, balance).
- `balance.ts` — a balance item's key, sides and labels (true/false items, the box on either side, stones already on the pan).
- `balanceItems.ts`, `balanceHints.ts`, `balanceWords.ts` — Seesaw River's items (plus the 50 retired plain-sum items kept for saves), hint ladders, and asks and praise (with Banana Grove's one more / one less).
- `gardenGenerators.ts`, `gardenHints.ts` — Coral Garden (`bar_model`, `add_three`) items and hint ladders.
- `treetopsItems.ts` — Toucan Treetops (`pattern_strip`, `sort_bins`) curated item bank.
- `hintLibrary.ts`, `hintLibrary.test.ts` — graduated hint ladders per activity kind and error tag.
- `misconceptions.ts`, `misconceptions.test.ts` — diagnostic misconception tags and feedback mapping.
- **Reading and science strands (groundwork, not yet wired into `CONTENT` or the session)**:
  - `wordBank.ts`, `wordBank.test.ts` — the reading word bank: letters, phonemes, syllables, rhymes and the picture for each word.
  - `readingKinds.ts`, `readingKinds.test.ts` — the six reading kinds: item shapes, generators and `gradeReading`.
  - `readingCopy.ts`, `readingCopy.test.ts` — what a reading guide says: ask, process praise, four-rung hint ladder.
  - `scienceTables.ts`, `scienceTables.test.ts` — the science fact tables (needs, habitats, materials).
  - `scienceKinds.ts`, `scienceKinds.test.ts` — the six science kinds: item shapes, generators and `gradeScience`.
  - `scienceCopy.ts`, `scienceCopy.test.ts` — what a science guide says: ask, process praise, hint ladder.
  - `plugs.ts`, `plugs.test.ts` — one plug per strand (items, grading, copy, hints) so shared code asks the plug, not a `case` per kind.
- `endless.ts`, `endless.test.ts` — endless adaptive items past a place's mastery: a slot not played last, at the ladder's tier (`mastery/ladder.ts`) nudged by Elo, never a recent item; every item re-checked by `validateContent`.
- `endlessSlots.ts` — the endless slots read off `CONTENT` (one per place and kind of board), templates easiest first, and the band of them each tier draws from.
- `endlessVary.ts` — an item's faces with the same answer (turnaround facts, traded bunches, swapped bond parts, mirrored seesaw pans, schools in another order).
- `kindFloor.ts`, `kindFloor.test.ts` — the per-kind item floor (24, or a small-range floor with its reason) checked over the served pool.
- `index.ts`, `index.test.ts` — assembled `CONTENT` set + `validateContent` (schema + id uniqueness).
- `answerKeys.test.ts` — every math answer key a save can name (`CONTENT`, `WAITING_CONTENT`, `RETIRED_CONTENT`, and endless play's other faces of each served item) checked by a second method: the question is read back from the guide's words, the number sentence, the board and the item's id, counted out one at a time, and compared with every answer the screen can give. It ends by breaking every key in memory to prove a wrong one is caught. New ask wording or a new id format needs a rule in its `WORDS` or `IDS` table, or the test fails; a new activity kind needs a board there.
- `strandAnswerKeys.test.ts` — the same check for the 12 reading and science kinds: each item is read from the spelling, the facts written out a second time and the push, shade and torch outcomes counted, and the grader must accept exactly those answers among all a board can give.

Depends on: `core`, `player`; the endless modules also read `mastery` (the ladder, Elo), `game` (places) and `manipulatives` (which boards have picture levels).

## Progress Log

### 2026-12-27
- Restored endless adaptive levels from acf9defc, rewritten onto today's 14 boards and every serving place: slots come from the served pool instead of the wave's 23 hand-written kinds and 5 regions, split into `endless.ts`, `endlessSlots.ts` and `endlessVary.ts`.
- Restored the 24-item floor per kind from b5c8dee4 (`kindFloor.ts`), keyed by activity type; every served kind meets it, Make Ten keeps its nine-partner floor.
- Restored the reading and science groundwork (word bank, 12 kinds, copy, plugs) from 41cf21ba; not yet wired.
- Added `answerKeys.test.ts` (cherry-picked from b6d5cd7d, widened): 2,065 questions of 14 kinds (1,801 served, 214 waiting, 50 retired, true/false seesaws included) and 599 endless faces checked, no wrong key and no second right answer among the answers a screen can give. Not checked: the drawn pixels (piece art, the hands' fingers), the spoken audio, hint and praise text.
- Added `strandAnswerKeys.test.ts`: 244 reading and science items (206 reading, 38 science) checked a second way.
- Fixed: Letter Garden c, k and q each offered a second picture that starts with the same sound (cat beside kangaroo, kangaroo beside queen), so two answers were right and the grader took one. A distractor now never starts with the keyword's sound (c: cat, elephant, fox; k: kangaroo, elephant, sun; q: queen, sun, elephant); ids unchanged.
- The `balance:a+b:l/r` items that showed the total alone are retired (`RETIRED_CONTENT`); their keys still check.
- Added `answerKeys.test.ts`: 1,960 questions of 14 kinds checked, no wrong key and no second right answer among the answers a screen can give. Not checked: the drawn pixels (piece art, the hands' fingers), the spoken audio, hint and praise text.
- (main, #41) Found, not changed then: the 25 `balance:a+b:l` items show the total alone ("? = 5"), so they are 9 different questions and never ask for a missing addend; this branch retired them (above).

### 2026-12-10
- Updated `content/README.md` inventory with reef/treetops item banks, hints, misconceptions, and test suites.
