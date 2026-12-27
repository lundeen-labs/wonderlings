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

Depends on: `core`, `player`; the endless modules also read `mastery` (the ladder, Elo), `game` (places) and `manipulatives` (which boards have picture levels).

## Progress Log

### 2026-12-27
- Restored endless adaptive levels from acf9defc, rewritten onto today's 14 boards and every serving place: slots come from the served pool instead of the wave's 23 hand-written kinds and 5 regions, split into `endless.ts`, `endlessSlots.ts` and `endlessVary.ts`.
- Restored the 24-item floor per kind from b5c8dee4 (`kindFloor.ts`), keyed by activity type; every served kind meets it, Make Ten keeps its nine-partner floor.
- Restored the reading and science groundwork (word bank, 12 kinds, copy, plugs) from 41cf21ba; not yet wired.

### 2026-12-10
- Updated `content/README.md` inventory with reef/treetops item banks, hints, misconceptions, and test suites.
