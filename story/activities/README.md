# story/activities — the K-5 activity list

One list of every activity from kindergarten to 5th grade, read by the web app and (through `npm run godot:data`) by the Godot build. Each row is one activity: one land, one place, the place's own animal, one grade, one skill, its Washington 2026 standards, its boards, what the animal does, what the child thinks about, the research change and the evidence. The table it comes from is kept word for word in `docs/curriculum/k5-activities.psv`. Design: the K-5 build design, steps 1 and 2 (2026-12-27).

Step 1 only lists the activities. Nothing here plays yet: live play still reads `story/lands.ts`, `mastery/dag.ts` and `story/skills.ts`, and each land's own build step wires its rows.

## Inventory

- `types.ts` — `ActivityRow` (one activity), `BoardUse`, `Evidence`, `EvidenceRating`, `LandSubject`.
- `boards.ts`, `boards.test.ts` — `BOARDS`: every board id (the 14 that play today and the 15 new ones), its words, its subject, the `Activity["type"]` it plays as today (null until built) and its modes; `BOARD_NAMES` maps the table's board words to a board and mode.
- `findings.ts`, `findings.test.ts` — `FINDINGS`: the 78 research findings the table's evidence field names, each in the brief's words with its source.
- `standards.ts`, `standards.test.ts` — `STANDARDS` (the three lists merged), `StandardEntry`, and how to read a code: `isStandardCode`, `standardGrade` (a grade or the bands `K-2`, `3-5`), `standardSubject`, `standardFitsGrade`.
- `standardsMath.ts`, `standardsReading.ts`, `standardsScience.ts` — The Washington 2026 codes the table uses, one per line (172, 101, 84), each with the national code the plan gives (Common Core, NGSS; none for reading, none for Washington-only codes).

## Progress Log

### 2026-12-27
- Added the folder with the board list (step 1 of the K-5 build).
- Added the Washington 2026 standards list (357 codes).
- Added the research findings list (78).
