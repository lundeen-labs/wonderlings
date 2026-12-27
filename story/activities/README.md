# story/activities — the K-5 activity list

One list of every activity from kindergarten to 5th grade, read by the web app and (through `npm run godot:data`) by the Godot build. Each row is one activity: one land, one place, the place's own animal, one grade, one skill, its Washington 2026 standards, its boards, what the animal does, what the child thinks about, the research change and the evidence. The table it comes from is kept word for word in `docs/curriculum/k5-activities.psv`. Design: the K-5 build design, steps 1 and 2 (2026-12-27).

Step 1 only lists the activities. Nothing here plays yet: live play still reads `story/lands.ts`, `mastery/dag.ts` and `story/skills.ts`, and each land's own build step wires its rows.

## Inventory

- `index.ts` — `ACTIVITIES` (204 rows, land order, then grade), `LAND_SUBJECT`, and the accessors `activitiesFor`, `activityById`, `activityFor`, `homeOfSkill`, `requiredActivities` (every row but the six extras). Nothing in the app's entry chunk imports it.
- `jungleK2.ts`, `jungle35.ts` — The Jungle's 26 rows, kindergarten to 2nd grade and 3rd to 5th (two files to stay under 400 lines).
- `reef.ts`, `sky.ts`, `desert.ts`, `mountains.ts`, `savanna.ts`, `polar.ts`, `space.ts`, `waterfall.ts`, `orchard.ts`, `town.ts`, `grove.ts`, `canyon.ts`, `wetlands.ts` — One land's rows each (11 to 18), one field per line. Written once by `scripts/curriculum/import-activities.ts`; now the source.
- `activities.test.ts` — The list against the table (204 rows, every field word for word, through `scripts/curriculum/psv.ts`) and its rules: every land has a required activity at every grade K-5, every animal has an activity and teaches only in its own place and subject, no skill has two homes at one grade, every standard code is listed and fits the row's grade and subject, the six extras (`ready.turn_flip`, `ready.day_night`, `ready.moon_shapes`, `ready.round_earth`, `ready.shadows`, `ready.sun_path`) have no standard and are never required, getting-ready rows point at a home elsewhere, boards and findings are known and all used, every row has its thinking line, NEW rows build on a known skill.
- `moves.ts` — `PENDING_MOVES`: the 19 skills the code keeps at another place than the table's home (two play today: `number_sense.compare`, `operations.properties`), each moved by the receiving land's build step; `PENDING_SUBJECT`: Starlit Space, math in `world/graph.ts`, science in the table; `PENDING_ROLES`: the four Space animals' roster roles that still name math places, rewritten with the flip.
- `consistency.test.ts` — The list against the shipped skills: all 141 ids a save may hold have a home (a row's skill or covers), no retired id comes back, new reading and science ids carry their prefix, `PENDING_MOVES` and `PENDING_SUBJECT` match the code both ways (a finished move must be deleted), and a charted skill has the grade of the first row that teaches it.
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
- Added the 204 rows, one file per land, with `index.ts` and its tests. Ids: 83 kept, 5 reuse an existing id, 1 renamed (`base_ten.fluency_1000`, not the retired `base_ten.add_subtract_1000`), 39 new ids with their `reading.` or `science.` prefix, 76 new as proposed; 55 existing ids attached through `covers`.
- Set two charted grades to the table's: `measurement.compare_length` 1 to K (K.MD.A.2), `reading.phon.word_chain` K to 1. A grade is not an id; no id changed.
- Added `moves.ts` and the shipped-id, pending-move and Space-subject tests. Step 1 moves no skill.
