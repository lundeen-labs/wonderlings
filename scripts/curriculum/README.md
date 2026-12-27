# scripts/curriculum — the K-5 activity table importer

Turns the plan's K-5 activity table (`docs/curriculum/k5-activities.psv`) into the typed land files of `story/activities/`.

## Inventory

- `psv.ts` — Reads one table line (12 fields split by `|`): standards, boards (the `*` new mark dropped; "Clock, ruler and scale" is one board), the evidence rating, findings and note, and "builds on". Shared with `story/activities/activities.test.ts`, so the test reads the table the same way.
- `id-map.ts` — The id rules: table land names to land ids, the 5 reuses, the 1 rename, the 55 `covers` ids, the 5 getting-ready home skills, and which file each land's rows go to.
- `import-activities.ts` — The converter. `npx tsx scripts/curriculum/import-activities.ts` checks the table and prints how each id was chosen (kept 83, reused 5, renamed 1, prefixed 39, new 76); `--write` rewrites the land files. It fails on an unknown land, place, animal, board or finding, and on any shipped skill id left without a home. After an import the TypeScript files are the source.

## Progress Log

### 2026-12-27
- Added the importer (step 1 of the K-5 build).
