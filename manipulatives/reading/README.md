# manipulatives/reading

The six reading boards (Wave B). Each board shows one reading item from `content/readingKinds.ts`, lets the
child answer by tap or keyboard, and commits exactly one `ReadingAnswer`; it never grades itself
(`gradeReading` does). Not yet wired into the player or the session.

## Inventory

- `types.ts` — `ReadingBoardProps` and the per-kind item types.
- `shared.tsx`, `shared.test.tsx` — the deterministic option order, word picture, polite live region, motion switch and button styles.
- `index.ts` — the boards by name, `READING_BOARDS` (typed per kind) and `readingBoardFor(item)`.
- **Boards**: `RhymePairs.tsx` + `RhymePairs.test.tsx` (rhyme_pair), `SyllableClaps.tsx` + `SyllableClaps.test.tsx` (syllable_clap), `SoundSort.tsx` + `SoundSort.test.tsx` (sound_sort), `SoundBoxes.tsx` + `SoundBoxes.test.tsx` (sound_boxes), `LetterGarden.tsx` + `LetterGarden.test.tsx` (letter_match), `TileBuilder.tsx` + `TileBuilder.test.tsx` (tile_build).

Pictures: `public/sprites/words/*.webp` (choices in `scripts/sprites/cutouts.json`).

## Progress Log

### 2026-12-27
- Restored from 41cf21ba; the board table is typed per kind instead of `any`.
