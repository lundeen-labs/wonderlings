# Wonderlings K-5 groundwork: how the game works today

Read-only report, 2026-12-26, for the K-5 plan. Branch `claude/cool-mayer-anbxg7` (BR) compared with `origin/main` (MN). Section 1 is the spot-checked summary; the appendices are the five readers' full reports.

# Wonderlings K-5 groundwork: consolidated, spot-checked report

**Checkouts**
- **BR** (branch): `/home/user/Mathlings`, branch `claude/cool-mayer-anbxg7`, HEAD `ccf412c2`.
- **MN** (main): `/tmp/claude-0/s/769887827044/scratchpad/main-wt`, HEAD `39bc31cc`.
- Merge base: `7a41fa11`.

**How this was checked:** I re-checked the claims below by opening files and running greps and small Python reads. Nothing in either checkout was written. "Verified" means I confirmed it myself. Anything else is a reader's claim that I did not re-run.

---

## 1. Lands, places, skills, boards and grades

| | BR | MN | Verified |
|---|---|---|---|
| Lands | 14; 1 open (Jungle, `story/lands.ts:107`) | 14; 2 open (Jungle `:93`, Coral Reef `:204`) | yes |
| Places (`cast:` entries in `story/lands.ts`) | 67 | 64 (no Butterfly Meadow, Parrot Perch or Clean-Up Creek) | yes |
| Live skills (`mastery/dag.ts`) | **10** | **27** | yes (ids listed below) |
| Gateways (`gateway: true`) | 4 | 5 (adds `subtraction.within_20`) | yes |
| Charted skills (`story/skills.ts`) | 129: PK 4, K 31, G1 31, G2 35, G3 28 | 90: K 22, G1 19, G2 28, G3 21 | yes |
| Reading + science charted skills | 45 | 40 | yes |
| Grade type (`story/types.ts:94`) | `"PK"\|"K"\|"1"\|"2"\|"3"` | `"K"\|"1"\|"2"\|"3"` | yes |
| Activity kinds (boards) registered in `shell/App.tsx` | 7 (l.69-75) | 14 (`RENDERER_LOADERS`, l.70-85, registered at l.98) | yes |
| Served items | 438, plus 214 held back in `WAITING_CONTENT` (`content/index.ts:139`) | about 1,960 | not re-run |

**Live skill ids**
- **BR (10):**
  - number_sense: count, one_more_less, cardinality, compare
  - fluency: make_ten, add_within_20
  - place_value: teen, two_digit
  - equality: relation, unknown_position
- **MN (27):**
  - the BR 10 *minus* one_more_less and unknown_position;
  - plus number_sense.subitize, match, count_120;
  - plus operations.join_separate_10, story_problems_10, number_bonds_10, story_problems_20, add_three, properties;
  - plus fluency.within_5;
  - plus subtraction.take_away_10, part_whole, missing_addend, within_20;
  - plus place_value.ten_more_less;
  - plus patterns.repeat, extend_create, growing;
  - plus data.sort_classify.

**What this means for K-5**
- **Grades 4 and 5 do not exist anywhere** in either checkout.
- **Grade 3 is charted only.** None of it plays.
- **Ceiling of what actually plays:** about Grade 1 in both. That is two-digit numbers to 99, add and subtract within 20, and count to 120 (MN only).
- **Reading and science have no code** in either checkout. They exist only as `story/` data.
- **Grades of live skills are inferred.** `SKILL_DAG` nodes have no grade field in either checkout.

The per-land tables in the lands report (BR land blocks start at `story/lands.ts` l.104, 241, 329 …; MN at l.90, 201, 289 …) match the counts above. I did not re-check every row.

## 2. How grade and difficulty are chosen today

All of the following was verified unless marked otherwise.
- **Nothing reads a child's grade or age.** The profile stores only a name.
- **Mastery threshold:** `MASTERY_THRESHOLD = 0.95` (BR `core/constants.ts:10`, MN `:21`).
- **Selection band:** `SUCCESS_BAND = {min 0.75, max 0.85}` (BR `:12`, MN `:23`). The selector aims at 0.80 and averages the skill prediction 50/50 with Elo.
- **Range gate:** `MASTERY_MIN_ITEMS = 4` (`mastery/evidence.ts:12`, both). P(known) is capped at threshold − 0.01 until the gate passes (BR `:80-81`, MN `:67-68`).
- **Locks are off.** `ALL_AREAS_OPEN = true` (BR `core/constants.ts:85`, MN `:96`), so prerequisites never filter what is served.
- **Godot does lock:** `bypass_locks := false` (BR `godot/scripts/game.gd:23`, MN `:18`).
- **Placement warm-up probes Jungle gateways only.** MN filters to the Jungle (`placement/placement.ts:77`, `jungle.has(id)`).
- **Region scope:** MN adds `openPlaceById` (`shell/session.ts:24`) so places in other open lands can run sessions.
- **Godot mastery:** `MASTERY_THRESHOLD := 0.95` (`godot/scripts/core/skills.gd:39`). BR also has `guess_for` (`godot/scripts/core/mastery.gd:44`).
- **Not re-checked:** the BKT defaults, Elo K = 0.3, the CPA constants 0.7 / 2, retention (14-day half-life), the DSR defaults, and the review cadence of 4. These are the difficulty reader's figures.

**Gaps for a K-5 plan**
- There is no grade input and no starting band.
- There is one global Elo ability, not one per skill or grade.
- No item carries a difficulty number; difficulty is authored item order only.
- Placement runs once, and only for a child with no save at all.

**Difficulty-ladder engine exists but was dropped from main**
- `content/endless.ts` (957 lines) and `mastery/ladder.ts` (176 lines), "endless adaptive levels for all 23 kinds", exist at commit `acf9defc`.
- `acf9defc` *is* an ancestor of MN HEAD, but neither file is in MN's tree or BR's tree (verified).
- So restoring them is a cherry-pick or file restore, not new work.

## 3. Saves

All verified.

**Web database:** `persistence/db.ts`
- `DB_NAME = "mathlings"` (l.52) and `DB_VERSION = 3` (l.53) in both checkouts.

**Backup file:** `persistence/transfer.ts`
- The snapshot written is `version: 3` (l.16). Files of version 1 and 2 still import (l.101, 109).
- BR imports `zod/mini` and pins zod 4.6.7. MN imports full `zod` and pins 3.25.76 (`package.json:47`); 5 MN files use `from "zod"`.

**Leftover-attempt remap**
- BR's `skillsNow` remap is at `shell/session.ts:104-105`. MN does not have it.

**Godot save:** `godot/scripts/game.gd:6`
- BR: `user://wonderlings_save.json`, plus `migrate_legacy_save` (l.104, called at l.129).
- MN: `user://mathlings_save.json` with no migration.
- Both have `config/name="Wonderlings"` (`godot/project.godot:8`) and no custom user folder. So MN probably already orphans saves made before its rename. This is inferred from the code, not run.

**Keyed by id:** mastery rows are keyed by skill id; attempts and facts by item id. No grade is saved anywhere. Skill and item ids must therefore be treated as permanent keys, or renamed through a v4 upgrade step plus the snapshot import plus Godot's `load_from`.

**Rest of the save report:** the reader's checklist (v4 snapshot, widening `masteryRowSchema`/`attemptSchema`, a second placement flag for older children) still stands. I did not re-check the rest of that report line by line.

## 4. Which engine has what

| | Web BR | Web MN | Godot BR | Godot MN |
|---|---|---|---|---|
| Boards | 7 | 14 | 7 | 7 |
| Skills | 10 | 27 | 10 (`godot/data/skills.json`) | **8** (`skills.json`; no one_more_less or unknown_position) |
| Adaptive engine | BKT, Elo, retention, DSR facts, placement, CPA, hint ladder | same | BKT and band only | same |
| Companion | none | none | `place_guide.gd` | **`pip.gd` is back; `place_guide.gd` is gone** (verified) |
| routine/signature player | no | no | `scripts/ui/animal_actor.gd` + `data/animals.json` (67 animals) | no |
| GUT tests | — | — | 61 in 6 files | 42 in 5 files |

**Godot art on MN:** `godot/assets/sprites/` holds 9 folders: atlas, beaker, jungle, newton, palette, pixel, rhythm, sage, zen. That is 8 animals plus the jungle maps.

**Godot art on BR:** `godot/assets/` holds only a README.

**Recommendation (agrees with the engines reader):**
- Build K-5 content, difficulty bands and progression in the web TypeScript.
- Feed Godot downstream through `npm run godot:data`. Keep Godot for routine/signature animation and a desktop showcase.
- Reasons: accessibility (Godot's web export has no screen reader; see `docs/architecture/adr-mobile-companion.md`), and the adaptive engine exists only on the web.
- The "LG10" decision on Godot's future was not found in either checkout.

## 5. Differences, merge hazards and a merge order

**Main silently dropped merged code** (verified in part)
- On MN, no `.ts`/`.tsx` file contains `parrot_perch` or `hintVoiceFor`. BR has them in `story/lands.ts`, `story/story.test.ts` and `game/guides.ts`.
- `7a41fa11` is an ancestor of MN, yet that work is missing. So merge `1cb8b169` dropped it.
- In the same way, merge `b1fd6623` dropped curriculum-waves (`acf9defc` and earlier).
- A plain `git merge` will not bring any of this back. Restore it with cherry-picks: `5074c9e3 132dc184 46115650 7a41fa11 5ad91b2f`, then the curriculum-waves commits `eaaadd12 … acf9defc`.

**Overlapping skills**
- MN's live graph contains `subtraction.take_away_10` and `patterns.growing`. BR's `405da6c` removed both from its charted graph and moved several skills to other places.
- The skill-id list has to be settled before any K-5 extension, and before saves pick up conflicting ids.

**Animal art** (verified)
- MN `public/sprites` has **all 67 animals**, exactly 67 frames each, in 18 sequences: idle, blink, gesture, demonstrate, welcome, attention, encourage, hint, support, celebrate1-3, and mouth_A-F.
- There is **no `routine` or `signature`** in either checkout.
- BR `public/sprites` has 14 animals plus `jungle` and `lands`.
- The animal roster differs: MN `docs/product/chibi-spec.json` has 56 animals, BR has 67.

**Merge conflicts**
- The diff reader reports 47 conflicted paths from `git merge-tree`. I did not re-run it, because it writes objects into the repository.

**Suggested order (from the diff reader; I agree)**
1. Start an integration branch from `origin/main`.
2. Cherry-pick the dropped 2026-12-10 commits.
3. Merge BR. Keep MN's live `SKILL_DAG` entries for the 17 overlapping skills, BR's rename and Godot save migration, and `place_guide.gd` over `pip.gd`.
4. Restore curriculum-waves (`endless.ts`, `ladder.ts`, `pick.ts`, `strategy.ts`, `kinds.ts`).
5. Add grades 4 and 5 to `story/types.ts` and to the skill graph.
6. Run only the routine/signature part of the chibi queue, since MN already ships the base frames.

---

## What could not be checked
- Per-skill item counts and generator number ranges. I did not run the bundle or open MN's `gardenGenerators.ts` or `treetopsItems.ts`.
- The 47-path merge-conflict count, because re-running `merge-tree` writes objects.
- Every row of the per-land tables, and the BKT, Elo, CPA, retention and DSR constants beyond the threshold and band.
- Whether the curriculum-waves cherry-picks apply cleanly on top of main.
- Godot behaviour at runtime, including whether old saves are really orphaned. No GUT, vitest, e2e or app run was done.
- The LG10 decision record and the Zoho tasks.

## Corrections
1. **Engines report:** web skill graph counts are wrong. They are **BR 10 and MN 27**, not "9-10" and "18" (`mastery/dag.ts`). So "Godot is 7 kinds and 10 skills behind MAIN (14 kinds, 18 skills)" should read: 7 kinds behind and **19 skills behind** (8 against 27). The engines report's own Godot-MN figure of 8 skills is correct.
2. **Difficulty report:** Godot MN has **8 skills, not 9** (`godot/data/skills.json`; the GDScript graph mirrors it).
3. **Engines report:** the "extra" folder in MN `art/animals` (68 entries) is **`sheets`**. The 67 animal folders match `public/sprites` exactly.
4. **Engines report:** MN `godot/assets/sprites/` has 9 folders, which is 8 animals plus `jungle`. "8 Jungle animals plus jungle maps" is right; the "45 frames each" figure was not re-checked.
5. **Lands report:** MN "PK 4" is an inferred regrade. MN's grade type has no `PK`, and MN's charted skills split K 22 / G1 19 / G2 28 / G3 21.
6. **Diff report:** BR's charted K count is 31 (verified). The lands report's "K 37" counts live and charted together. The two are consistent, not contradictory.
7. **Lands report:** the MN World-map host is `newton` and the BR host is `beaker` (`world/graph.ts:73` in both). The report has this right. Note that MN's Newton host goes against the "No companion" rule.


---

# Appendices: readers' full reports

## Appendix A: lands

# Q1: Lands, places, skills, boards and grades on BRANCH and MAIN

## How this was checked
- I read the TS sources directly. I also built them with esbuild into a scratch bundle under `/tmp/claude-0/s/769887827044/scratchpad/ext/` and ran it. That bundle imported `LANDS`, `CHARTED_SKILLS`, `SKILL_DAG` and `CONTENT` (plus `WAITING_CONTENT` on the branch), so the counts below come from code, not from comments.
- Nothing was written inside either checkout. The raw per-skill dumps are `/tmp/claude-0/s/769887827044/scratchpad/ext/branch.tsv` and `/tmp/claude-0/s/769887827044/scratchpad/ext/main.tsv`.
- **Live** means the skill is in `mastery/dag.ts` `SKILL_DAG` and has items in `CONTENT`. **Charted** means it is only in `story/skills.ts` `CHARTED_SKILLS`, with a grade and a planned "tool", and has no activity yet.
- **How grades were assigned:**
  - Charted skills carry a `grade` field.
  - Live `SKILL_DAG` skills have **no grade field in either checkout**. I inferred their grade from the place grade and standards in `docs/curriculum/land-alignment.md` (BRANCH, l.282-292) and from the merge-base `7a41fa11:story/skills.ts`.
  - `*` marks a grade that depends on which grading you follow: the branch regraded subitize, match, repeat and extend_create from K to PK in `405da6c`.
- **Subjects** (`world/graph.ts` l.65-78, the same in both checkouts): 8 math lands (jungle, reef, sky, desert, mountains, savanna, polar, space), 3 reading (waterfall, orchard, town), 3 science (grove, canyon, wetlands).

## Headline counts

| | BRANCH (`/home/user/Mathlings`) | MAIN (`main-wt`) |
|---|---|---|
| Lands / open lands | 14 / 1 (jungle) | 14 / 2 (jungle, reef) |
| Places | 67 | 64 (no Butterfly Meadow, Parrot Perch or Clean-Up Creek) |
| Skills on the map | 139 (10 live + 129 charted) | 117 (27 live + 90 charted) |
| Playable places | 4 (Jungle original four) | 11 (all 7 Jungle places, all 4 Reef places) |
| Activity kinds (boards) | 7 | 14 |
| Served items | 438, plus 214 written but held back (`WAITING_CONTENT`, `content/index.ts` l.139) | 1,960 |
| Skills by grade, all | PK 4, K 37, G1 35, G2 35, G3 28, **G4 0, G5 0** | (PK 4*), K 32, G1 32, G2 28, G3 21, **G4 0, G5 0** |
| Skills by grade, playable | K 6, G1 4 | PK* 4, K 10, G1 13 |
| By subject | math 94 (PK4/K16/1:20/2:26/3:28), reading 21 (K13/1:8), science 24 (K8/1:7/2:9) | math 77 (PK4*/K12/1:21/2:19/3:21), reading 19 (K14/1:5), science 21 (K6/1:6/2:9) |
| Grade type allows | `"PK"\|"K"\|"1"\|"2"\|"3"` (`story/types.ts` l.94) | `"K"\|"1"\|"2"\|"3"` (`story/types.ts` l.94) |

**Nothing in either checkout reaches grade 4 or 5.**
- Grade 3 exists only as charted skills (Savanna, Polar, Space, plus single G3 skills at Sundial Peak and Cactus Garden on the branch). None of it is playable.
- The only G4 mention is a "do not use" note: rule machines are 4.OA.C.5 (`land-alignment.md` l.509 BRANCH / l.507 MAIN).
- `docs/research/curriculum.md` (both checkouts) is a K-5 research reference: the domain model and its ordering. It is not mapped to lands or skills.
- Reading and science have **zero code** in either checkout: no activity kinds, generators or renderers. A grep for planned names such as `cellWarmth` and `rhyme_pair` finds only `story/` data.
- The Godot build covers only the four original Jungle places: `godot/data/skills.json` holds 10 skills and 4 regions on BRANCH, 8 skills and 4 regions on MAIN.

## BRANCH, per land
Sources: `story/lands.ts` (land blocks start at l.104 jungle, 241 reef, 329 sky, 417 desert, 505 mountains, 593 savanna, 681 polar, 769 space, 857 waterfall, 981 orchard, 1087 town, 1193 grove, 1281 canyon, 1387 wetlands), `story/skills.ts` (`CHARTED_SKILLS` from l.49), `mastery/dag.ts` (10 nodes) and `content/generators.ts`.
- `LIVE: kind(n)` means the activity kinds that serve the skill and how many items they serve.
- `[tool]` is the planned concrete manipulative for a charted skill. Its board does not exist yet.
- Every land other than the Jungle has `status: "charted"`. Inside the Jungle, the five new places carry `charted: true`.

**Wonderlings Jungle** (open)

| Place (id) | Guide | Topic | Skills (grade), boards |
|---|---|---|---|
| Banana Grove (`number_meadow`) | beaker | Counting | number_sense.count (K) LIVE ten_frame_build+number_line_jump(18); number_sense.one_more_less (K) LIVE number_line_jump(19); number_sense.cardinality (K) LIVE ten_frame_build(10); number_sense.compare (K) LIVE compare_quantity(41) |
| Lily Pond (`fact_forest`) | rhythm | Adding to 20 | fluency.make_ten (K) LIVE make_ten(9); fluency.add_within_20 (1) LIVE fact_recall+number_line_jump(145) |
| Tower Cliffs (`place_valley`) | atlas | Tens & Ones | place_value.teen (K) LIVE ten_frame_build(10); place_value.two_digit (1) LIVE base_ten_compose(89) |
| Seesaw River (`balance_bay`) | pixel | Equal Sides | equality.relation (1) LIVE balance_equation(31); equality.unknown_position (1) LIVE balance_equation(66) |
| Jaguar Rocks (`jaguar_rocks`), charted | sage | Quick Looks | number_sense.subitize (PK) [counters] |
| Toucan Treetops (`toucan_treetops`), charted | palette | Patterns & Sorting | number_sense.match (PK) [counters]; patterns.repeat (PK), patterns.extend_create (PK) [pattern strip]; data.sort_classify (K) [sort bins] |
| Hammock Hollow (`hammock_hollow`), charted | zen | Adding & Taking Away | operations.join_separate_10 (K) [ten-frame] (38 number_line_jump items written, held); operations.story_problems_10 (K) [ten-frame]; operations.number_bonds_10 (K) [number bond]; fluency.within_5 (K) [ten-frame] |
| Butterfly Meadow (`butterfly_meadow`), charted | journey | Heavier & Lighter | measurement.compare_weight (K) [balance scale] |
| Parrot Perch (`parrot_perch`), charted | echo | Above & Below | geometry.position (K) [position scene] |

**Coral Reef** (charted)

| Place | Guide | Topic | Skills |
|---|---|---|---|
| Shell Beach (`shell_beach`) | shelly | Parts & Whole | subtraction.part_whole (1) [bar model] |
| Kelp Forest (`kelp_forest`) | otto | Subtracting to 20 | subtraction.missing_addend (1) [number line]; subtraction.within_20 (1) [ten-frame] (176 fact_recall items written, held) |
| Coral Garden (`coral_garden`) | clementine | Story Problems | operations.story_problems_20 (1) [bar model]; operations.add_three (1), operations.properties (1) [ten-frame] |
| Octopus Cave (`octopus_cave`) | inky | Counting to 120 & Tens | number_sense.count_120 (1) [number line]; place_value.ten_more_less (1), base_ten.add_100 (1), base_ten.subtract_tens (1) [base-ten blocks] |

**Sky Isles** (charted)

| Place | Guide | Topic | Skills |
|---|---|---|---|
| Cloud Meadow | bluebell | Graphs | data.picture_graph (1), data.bar_graph (2) [bar model] |
| Kite Ridge | albert | Measuring Length | measurement.compare_length (1), length_units (1), ruler (2), two_units (2), estimate (2), length_problems (2) [number line] |
| Balloon Port | hummy | Skip Counting | skip_count.fives_tens (2) [number line] |
| Sundial Peak | gus | Telling Time | time.hour_half (1), five_minutes (2), one_minute (3) [clock] |

**Sunny Desert** (charted)

| Place | Guide | Topic | Skills |
|---|---|---|---|
| Oasis | cammie | Shapes | geometry.shapes_2d (K), shapes_3d (K) [shape tiles] |
| Cactus Garden | rosie | Shape Sides & Corners | geometry.attributes (1), quadrilaterals (2), quadrilateral_kinds (3) [shape tiles] |
| Dune Ridge | finn | Building Shapes | geometry.compose (K) [shape tiles]; geometry.rows_columns (2) [array grid] |
| Sunset Tent | tilly | Equal Shares | fractions.halves_quarters (1), fractions.thirds (2) [fraction bars] |

**Snowy Mountains** (charted)

| Place | Guide | Topic | Skills |
|---|---|---|---|
| Switchback Trail | gracie | Hundreds | place_value.hundreds, expanded_form, compare_three_digit, mental_ten_hundred, skip_count.hundreds (all 2) [base-ten, place cards, number line] |
| Pine Hollow | marty | Adding to 1000 | base_ten.add_100_regroup, add_several, add_1000 (all 2) [base-ten blocks] |
| Snow Lodge | luna | Subtracting to 1000 | base_ten.subtract_100, subtract_1000 (2, land gateway) [base-ten blocks] |
| Summit Market | yuki | Money | money.coins, money.amounts [coins], operations.two_step [bar model] (all 2) |

**Sunny Savanna** (charted)

| Place | Guide | Topic | Skills |
|---|---|---|---|
| Acacia Shade | mo | Odd, Even & Arrays | multiplication.odd_even (2) [ten-frame], arrays (2) [array grid] |
| Waterhole | gigi | Equal Groups | multiplication.equal_groups (3), facts_2_5_10 (3) [array grid] |
| Termite Towers | ziggy | Sharing & Grouping | division.share_group (3) [array]; division.missing_factor (3), multiplication.story_problems (3) [bar model] |
| Baobab Bridge | leo | Times Facts | multiplication.facts_3_4_6, distributive, facts_7_8_9, fluency_100 [array]; multiplication.tens [base-ten]; operations.two_step_four_ops [bar model] (all 3) |

**Polar Ice** (charted, all grade 3)

| Place | Guide | Topic | Skills |
|---|---|---|---|
| Igloo Village | frost | Area & Perimeter | area.tile, multiply, perimeter, decompose [array grid] |
| Puffin Cliffs | poppy | Unit Fractions | fractions.unit, build [fraction bars] |
| Aurora Pond | bo | Fractions on a Line | fractions.number_line [number line], compare [fraction bars] |
| Whale Bay | bella | Equal Fractions | fractions.equivalent [fraction bars], whole_numbers [number line] |

**Starlit Space** (charted)

| Place | Guide | Topic | Skills |
|---|---|---|---|
| Moon Garden | lumi | Rounding | base_ten.round (3) [number line] |
| Planet Parade | orbit | Elapsed Time | time.elapsed (3) [number line] |
| Comet Slide | nova | Line Plots | data.line_plot_whole (2), line_plot (3) [number line]; data.scaled_graph (3) [bar model] |
| Star Bridge | twinkle | Number Patterns | operations.patterns (3) [array grid] |

**Word Waterfall** (reading, charted)

| Place | Guide | Topic | Skills |
|---|---|---|---|
| Rhyme Rocks | dash | Rhymes | reading.pa.rhyme (K) |
| Drum Ledge | kip | Word Beats | reading.pa.syllable (K) |
| Sound Pools | paddle | First, Last & Middle Sounds | reading.pa.initial, final, medial (K) |
| Box Bridge | sal | Sounds in a Word | reading.pa.segment (1) |
| Slide Rapids | ripple | Blending Sounds | reading.pa.blend (K), blend_phonemes (1) |
| Swap Spring | nell | Swapping Sounds | reading.pa.substitute (K) |

**Alphabet Orchard** (reading, charted)

| Place | Guide | Topic | Skills |
|---|---|---|---|
| Letter Garden | bea | Letters | reading.print.letters (K), phon.letter_sound (K) |
| Tile Workshop | nutmeg | Building Words | reading.phon.cvc_build (K) |
| Word Ladder | inchy | Word Chains | reading.phon.word_chain (K) |
| Vowel Switch | hazel | Long & Short Vowels | reading.phon.vowels (1), vowel_teams (1) |
| Digraph Docks | dabble | Two Letters, One Sound | reading.phon.digraphs (1) |

**Storybook Town** (reading, charted)

| Place | Guide | Topic | Skills |
|---|---|---|---|
| Sight Word Stones | penny | Sight Words | reading.words.sight (K) |
| Picture Match Market | roxie | Read & Match | reading.words.decode (1) |
| Syllable Mill | millie | Big Words | reading.words.multisyllable (1) |
| Act-It-Out Stage | ollie | Sentences | reading.text.sentences (K) |
| Echo Library | mimi | Read It Again | reading.text.fluency (1) |

**Discovery Grove** (science, charted)

| Place | Guide | Topic | Skills |
|---|---|---|---|
| Needs Garden | dottie | What Living Things Need | science.life.needs (K) |
| Habitat Hills | clover | Homes for Animals | life.habitats (K), change_home (K), diversity (2) |
| Seed Trail | chip | How Plants Grow | life.plant_growth (2), seeds_pollen (2) |
| Family Nest | rory | Parents & Babies | life.parents_young (1), body_parts (1) |

**Tinker Canyon** (science, charted)

| Place | Guide | Topic | Skills |
|---|---|---|---|
| Push Park | bruno | Pushes & Pulls | phys.push_pull (K), ramps (K) |
| Warm Ledge | sunny | Sun & Heat | phys.sun_warmth (K) |
| Glow Cave | ringo | Light | phys.light (1), light_materials (1) |
| Drum Hollow | tucker | Sound & Signals | phys.sound (1), signals (1) |
| Materials Market | patch | Materials | matter.properties, choose, rebuild, heat_change (all 2) |

**Rainy Wetlands** (science, charted)

| Place | Guide | Topic | Skills |
|---|---|---|---|
| Weather Tower | hattie | Weather | earth.weather (K) |
| Sun & Moon Hill | moss | Sun, Moon & Seasons | space.sky_patterns (1) |
| Water Map Bay | zip | Land & Water | earth.water_maps (2) |
| Washaway Banks | benny | Wind & Water Change Land | earth.erosion (2) |
| Clean-Up Creek (`cleanup_creek`) | newton | Taking Care of the Earth | earth.care (K) |

BRANCH boards: 7 kinds, registered in `shell/App.tsx` l.69-75: ten_frame_build, number_line_jump, base_ten_compose, balance_equation, compare_quantity, make_ten, fact_recall.

## MAIN, per land
Sources: `story/lands.ts` (land blocks at l.90 jungle, 201 reef, 289 sky, 377 desert, 465 mountains, 553 savanna, 641 polar, 729 space, 817 waterfall, 941 orchard, 1047 town, 1153 grove, 1241 canyon, 1347 wetlands), `mastery/dag.ts` (27 nodes, l.10-46), `story/skills.ts` (`CHARTED_SKILLS` from l.34) and `content/index.ts` (l.132-153).

**Wonderlings Jungle** (open). All 7 places play. The World-map host is **newton** (`world/graph.ts` l.73); on the branch it is beaker.

| Place | Guide | Topic | Skills, all LIVE |
|---|---|---|---|
| Banana Grove | beaker | Counting | count (K) ten_frame_build+number_line_jump(67); cardinality (K) ten_frame_build(10); compare (K) compare_quantity(41). No one_more_less skill. |
| Lily Pond | rhythm | Adding to 20 | make_ten (K) make_ten(9); add_within_20 (1) fact_recall+number_line_jump(321) |
| Tower Cliffs | atlas | Tens & Ones | teen (K) ten_frame_build(10); two_digit (1) base_ten_compose(89) |
| Seesaw River | pixel | Equal Sides | equality.relation (1) balance_equation(50). No unknown_position skill. |
| Jaguar Rocks | sage | Quick Looks | subitize (PK*) quick_look(48) |
| Toucan Treetops | palette | Patterns & Sorting | match (PK*) sort_bins(30); repeat (PK*) pattern_strip(32); extend_create (PK*) pattern_strip(84); **patterns.growing (1)** pattern_strip(24); sort_classify (K) sort_bins(30) |
| Hammock Hollow | zen | Adding & Taking Away | join_separate_10 (K) number_bond(90); story_problems_10 (K) number_bond(68); number_bonds_10 (K) number_bond(45); within_5 (K) number_bond+fact_recall(50) |

**Coral Reef** (open, all 4 places play)

| Place | Guide | Topic | Skills, all LIVE |
|---|---|---|---|
| Shell Beach | shelly | Taking Away | **subtraction.take_away_10 (1)** number_line_jump+fact_recall(91); part_whole (1) balance_equation(44) |
| Kelp Forest | otto | Subtracting to 20 | missing_addend (1) fact_recall(40); within_20 (1) number_line_jump+fact_recall(126) |
| Coral Garden | clementine | Story Problems | story_problems_20 (1) bar_model(236); add_three (1) add_three(57); properties (1) add_three(36) |
| Octopus Cave | inky | Counting to 120 | count_120 (1) number_path(144); ten_more_less (1) number_path(88) |

**Lands 3-14 on MAIN** are all charted. They match the branch tables above except for the following:
- **Sky:** Kite Ridge has only compare_length (1), length_units (1) and ruler (2). measurement.length_problems (2) sits at **Balloon Port**. two_units and estimate do not exist. Sundial Peak has no time.one_minute.
- **Desert:** geometry.compose is graded **1** (branch: K). There is no geometry.quadrilateral_kinds.
- **Mountains:**
  - Switchback Trail has hundreds, compare_three_digit and mental_ten_hundred, with no expanded_form and no skip_count.hundreds.
  - Pine Hollow ("Adding to **100**") has base_ten.add_100 (1) and add_100_regroup (2).
  - Snow Lodge ("Subtracting to 100") has subtract_100 and a single **base_ten.add_subtract_1000** (2).
  - There is no add_several, add_1000 or subtract_1000.
- **Savanna:** multiplication.facts_3_4_6 is at **Termite Towers**. Baobab Bridge has only distributive, facts_7_8_9 and fluency_100. There is no story_problems, tens or two_step_four_ops.
- **Polar:** no area.decompose.
- **Space:** Comet Slide has only data.line_plot (3). There is no line_plot_whole and no scaled_graph.
- **Reading:** no reading.pa.blend_phonemes and no reading.phon.vowel_teams. reading.pa.segment is graded **K** (branch: 1).
- **Science:**
  - No life.change_home and no life.body_parts.
  - science.matter.heat_change (2) is at **Warm Ledge** (branch: Materials Market).
  - There is no Clean-Up Creek and no science.earth.care, and Newton guides no place.
- **Topic names:** Shell Beach is "Taking Away", Octopus Cave "Counting to 120", Pine Hollow "Adding to 100", Snow Lodge "Subtracting to 100".

MAIN boards: 14 kinds, registered in `shell/App.tsx` l.70-85. They are the 7 above plus number_path, bar_model, add_three, pattern_strip, sort_bins, number_bond and quick_look.

## Differences in brief
1. **Playable scope:** MAIN is ahead, with 27 live skills, 11 places, 14 boards and about 1,960 items. BRANCH has 10 live skills, 4 places, 7 boards and 438 items. MAIN's live set reaches into grade 1: subtraction within 20, story problems within 20, count to 120 and ten more or less.
2. **Curriculum map:** BRANCH is ahead. `405da6c` applied the land-alignment audit, giving 139 skills, the PK grade and more G2-G3 coverage: 25 skills exist only on the branch and 3 only on main. Among them:
   - The branch adds `number_sense.one_more_less` and `equality.unknown_position` as live skills.
   - The branch drops main's `subtraction.take_away_10` (folded into `join_separate_10`) and `patterns.growing`.
   - The branch splits `add_subtract_1000` into `add_1000` and `subtract_1000`.
   - 4 skills move place: add_100, length_problems, facts_3_4_6, heat_change.
   - 3 grades change: geometry.compose, reading.pa.segment, and the PK regrade.
3. **The three 2026-12-10 places** (Butterfly Meadow, Parrot Perch, Clean-Up Creek) exist only on BRANCH. Their commit, `7a41fa1`, is an ancestor of main, but main's merge `1cb8b169` ("integrate claude curriculum specs and tooling into main") kept the side of the merge without them. So main's map has 64 places and Newton has no place there.
4. **Merging will conflict:** MAIN's live DAG uses ids and placements that BRANCH's charted graph has since renamed or moved: take_away_10, growing, and add_100 at Pine Hollow rather than Octopus Cave. Reconciling the two is a prerequisite for any K-5 extension.
5. **Neither checkout has grade 4-5 skills, and neither has grade 3 content that plays.**

## What I could not check
- **Grades for live skills are inferred.** `SKILL_DAG` has no grade field in either checkout. I took grades from the place grades in `land-alignment.md` and the merge-base grades in `skills.ts`.
- **I did not open every MAIN generator** (`gardenGenerators.ts`, `treetopsItems.ts`, `jungleAreaItems`) to see the number ranges inside each skill. Item counts are per skill, and an item tagged with two skills is counted under each.
- **I did not run the test suites or the app.** "Playable" means "in `SKILL_DAG` with served items and a registered renderer", not checked in a browser.
- **I did not diff `docs/curriculum/architecture.md` (84 kinds, waves 0-5) against the code.** It is the planned kind list; `land-alignment.md` gives the planned kinds per place, in its "Planned" column.
- **Godot:** I only counted `godot/data/skills.json`. I did not inspect the GDScript activities.
- **`game/guides.ts`** only maps which animal speaks hints (`hintVoiceFor`). It holds no curriculum data, so I did not review it further.


## Appendix B: difficulty

# Q2: How grade and difficulty are chosen today

**Checkouts.** I call `/home/user/Mathlings` **BR** (the branch) and `/tmp/claude-0/s/769887827044/scratchpad/main-wt` **MN** (main). All paths below are relative to the checkout root. I read the files directly and ran `cmp`/`diff` between the two trees. I ran no code and no tests.

## Short answer
- **Nothing reads a child's grade or age.** Not in the web build (BR or MN), not in Godot. The profile stores only a name. The settings carry no grade field. `grep` for `age|grade|birth` in `profile/`, `settings/`, `shell/`, `placement/` and `mastery/` finds only `Grade` = the answer-grading type (`gradeAnswer`).
- **The only grade labels are on charted, not-yet-live skills.** `story/skills.ts` `CHARTED_SKILLS[].grade`:
  - BR: `"PK"|"K"|"1"|"2"|"3"` (`story/types.ts:94`).
  - MN: `"K"|"1"|"2"|"3"`.
  - Only tests read it (BR `story/story.test.ts:252-269` checks that no skill needs a prerequisite from a later grade).
  - Live `SKILL_DAG` nodes carry no grade at all.
  - **Nothing at Grade 4 or 5 exists anywhere.** Both `story/skills.ts` headers say "through Grade 3".
- **Difficulty comes from four things:**
  1. Which skills are in the region the child tapped.
  2. Per-skill BKT P(known), mapped to a target success band of 0.75–0.85, blended 50/50 with per-item Elo.
  3. (Web only) A "ladder rung" cost that walks each skill's items in authored order, easiest first.
  4. Per-item CPA level, nudged by mastery and misses.
- **Item order inside a generator is the difficulty encoding.** No item has a numeric difficulty field.

## 1. Skill DAG, prerequisites, gateways (`mastery/dag.ts`)

| | BR | MN |
|---|---|---|
| Live skills | 10 | 27 |
| Gateways (`gateway: true`) | 4: `number_sense.count`, `fluency.add_within_20`, `place_value.two_digit`, `equality.relation` | the same 4 + `subtraction.within_20` (the Reef's gateway) |
| Skills only on this side | `number_sense.one_more_less` (line 12), `equality.unknown_position` (line 20) | Jungle new areas (`subitize`, `join_separate_10`, `story_problems_10`, `number_bonds_10`, `fluency.within_5`, `match`, `patterns.*`, `data.sort_classify`); Coral Reef (`subtraction.take_away_10/part_whole/missing_addend/within_20`, `count_120`, `ten_more_less`, `story_problems_20`, `add_three`, `properties`) |
| Charted, not live (`story/skills.ts`) | 129 entries, PK–3 (math, reading, science); the 2026-12-25 curriculum fixes: `take_away_10` dropped, `patterns.growing` dropped, `add_1000`/`subtract_1000` split | 90 entries, K–3; still has `take_away_10` (live) and `patterns.growing` |

- **Unlocking:** `isUnlocked` = every prerequisite mastered (`dag.ts:27-29`).
- **What "live" means (BR):** an item is served only if all its skills are in `SKILL_DAG` (`content/index.ts:124-132`, `isLiveItem`).
- **Items held back (BR):** items written for charted skills sit in `WAITING_CONTENT`, e.g. subtraction facts and hops of 2 or more.

## 2. BKT (`mastery/bkt.ts`; constants in `core/constants.ts`; identical in both)
- `MASTERY_THRESHOLD = 0.95` (`constants.ts:10`).
- `BKT_DEFAULTS`: pInit 0.2, pTransit 0.15, pSlip 0.1, pGuess 0.2 (BR `constants.ts:32-37`).
- The update is standard BKT, and it only learns on a correct answer.
- **The signal is first-try correctness.** A miss followed by a fix counts as wrong.
- **Guess rate per item, `bktParamsFor`:**
  - BR (`shell/session.ts:39-43`): true/false seesaw (`missing === "neither"`) 0.5; `compare_quantity` 1/3; everything else 0.1.
  - MN: takes `type` only. `compare_quantity` 1/3, else 0.1. There is no 0.5 case, because MN has no true/false items.
- **Range gate (`mastery/evidence.ts`, both):**
  - P(known) is held at ≤ 0.94 until the child has answered `MASTERY_MIN_ITEMS = 4` different items right on the first try.
  - One of those must come from the hardest third of the skill's ladder (`hardFrom = floor((len-1)*2/3)`).
  - Also `RUNG_WEIGHT = 0.3` and `SOLVED_PENALTY = 0.15`.
  - **BR difference:** it counts only solved ids that are still on the skill's current ladder (`solvedOnLadder`, lines 55-61). It also re-maps old attempts to the item's current skills (`session.ts:100-105`).
  - **MN** uses the raw `done.size`, so stale or retagged ids still count.

## 3. Item selection, band and Elo
- **`selectNextItem`** (`mastery/select.ts`, same in both):
  - target = the middle of `SUCCESS_BAND {min 0.75, max 0.85}` = 0.80.
  - The skill prediction is `pKnown*(1-slip) + (1-pKnown)*guess`. Note it uses the default guess 0.2, not the per-item guess.
  - It averages that 50/50 with the Elo prediction, when there is one.
  - It adds the `rungCost`.
  - It picks the first minimum (deterministic).
  - It skips items whose skills are all mastered.
- **Locks are off in the session.** The prerequisite filter only applies when `bypassLocks` is false. In practice the app always passes `openAllAreas = ALL_AREAS_OPEN || settings.bypassLocks` (BR `shell/App.tsx:202,312`; MN `237,347`). So prerequisites never filter what is served. Only the region scope and the band/rung decide.
- **Elo** (`mastery/calibration.ts`, same in both):
  - `CALIBRATION_DEFAULTS`: learningRate (K) 0.3, initAbility 0, initDifficulty 0. Units are logits.
  - P = logistic(ability − difficulty_item).
  - There is **one global learner ability**, not one per skill or per grade.
  - The model is rebuilt from the `attempts` trace on every session start (`session.ts:98-99`).
- **Region scope:**
  - BR: only the 4 Jungle `REGIONS` (`rewards/catalog.ts:42-45`).
  - MN: also live places in other open lands, via `openPlaceById` (`session.ts:109`; `story/lands.ts:1454`). In MN, Jungle and Coral Reef are `status: "open"`. In BR only Jungle is.

## 4. CPA (`player/cpa.ts`, identical in both)
- `CPA_PROGRESS_MASTERY = 0.7`, `CPA_FALLBACK_MISSES = 2` (BR `constants.ts:111-112`).
- **`effectiveLevel`, in order:**
  1. `forcedConcrete` ("show me with blocks") → concrete.
  2. Otherwise start from the authored `activity.cpa`. If P(known) of the primary skill (`skills[0]`) is > 0.7, step one level more abstract.
  3. Then the fallback: misses ≥ 4 → concrete; misses ≥ 2 → one step toward concrete.
- It is called at BR `player/ActivityPlayer.tsx:314` (MN `:385`), with `skillMastery` from App (BR `App.tsx:740`, MN `:792`).
- **Authored CPA is set per item by size.** Examples (BR `content/generators.ts`):
  - fact `a+b ≤ 10` → pictorial, otherwise abstract;
  - counting hop to ≤ 5 → concrete;
  - leap-frog target ≤ 13 → concrete;
  - balance `a+b ≤ 5` (or ≤ 6) → concrete.
  - MN `jungleAreaItems` uses `tier(whole, 6)` and quick looks `a+b ≤ 5`.

## 5. Placement warm-up (`placement/placement.ts`)
- It walks the gateways in DAG-depth order and probes them: count (3 items), add within 20 (1), two-digit (1), equality (1). That is 3–6 items.
- The run stops after the first gate with any first-try miss.
- `PLACEMENT_SEED_PKNOWN = 0.6` goes to every *prerequisite* of a passed gate, never to the gate itself. That is below CPA 0.7 and below mastery 0.95.
- It runs only if `!placementDone && no mastery rows && no attempts`.
- **Diffs:**
  - MN filters gateways to Jungle skills (`jungle.has(id)`), so the Reef gateway is never probed.
  - The equality probe item differs: BR `"balance:tf:8=5+3"`, MN `"balance:3+4:r"`.
- **No grade or age question.** The name screen is separate.

## 6. Retention and the fact scheduler (identical in both)
- **Retention** (`mastery/retention.ts`):
  - `RETENTION_HALF_LIFE_MS = 14 days`, `REVIEW_THRESHOLD = 0.8`.
  - retrievability = pInit + (pKnown − pInit)·0.5^(t/half-life).
  - Only mastered skills come up for review. A decayed skill never re-locks anything.
- **Facts** (`mastery/facts.ts`), DSR/FSRS-lite. `DSR_DEFAULTS` (`constants.ts:46-58`):
  - targetRetention 0.9, initStability 1 day, minStability 0.5;
  - difficulty: default 5, range 1–10, step 1.5, meanReversion 0.2;
  - minGrowth 1.3, stabilityGain 4, lapseFactor 0.4.
  - It applies only to `fact_recall` items.

## 7. Session interleaving (`shell/session.ts`)
- `REVIEW_CADENCE = 4` (one review roughly every 4th item, when one is due). `RECENT_WINDOW = 3` (no repeat of the last 3).
- `pick()`: the new item from `selectNextItem`, or a review (most-forgotten first) if one is due and either nothing new is left or the cadence has come round. If neither, `pickStretch` serves mastered-skill items not yet solved.
- So the loop never dead-ends.
- BR and MN differ here only in `bktParamsFor`, the `WAITING_CONTENT` remap, and the `openPlaceById` region lookup.

## 8. Hint ladder (`player/lifecycle.ts:59-64`, `player/hints.ts`; same in both)
- Misses map to rungs: ≤1 nudge, 2 strategy, 3 narrowed, ≥ `WORKED_EXAMPLE_THRESHOLD = 4` worked.
- It does not change which item is served. It only changes scaffolding.
- Separately, the CPA fallback drops toward concrete at 2 and 4 misses.

## 9. Locks by progress
- **Web:** everything is open. `ALL_AREAS_OPEN = true` (`core/constants.ts`, BR line 85) and `SHOW_UNBUILT_LANDS = true`.
- `regionUnlocked`/`startStation` (`worldmap/WorldMapView.tsx`, BR 64/107, MN 72/123) now only suggest where to go next.
- The grown-up `bypassLocks` setting is overridden.

## 10. Difficulty inside one skill (the generators' ranges)

**BR `content/generators.ts`**

| Skill | Items, in ladder order |
|---|---|
| `count` | ten-frame build 1–5, plus chain variants 3–5; hop 0→1..10 |
| `cardinality` | ten-frame build 6–10 |
| `place_value.teen` | ten-frame build 11–20 (2 frames) |
| `one_more_less` | ±1 hops from starts 1–10 |
| `make_ten` | addend 1–9 |
| `add_within_20` | 121 facts sorted: sums ≤10, then zero facts, then sums >10; leap-frog 5–9 → 11–17 |
| `compare` | a 1–9, b = a ± {0,1,3} |
| `two_digit` | base-ten compose 11–99 |
| `equality.relation` | 31 true/false items in 4 families |
| `unknown_position` | `?+b=c`, `c=a+?` (a,b 1–5), then both-sides boxes (a,b 2–5) |
| Waiting (not served) | subtraction facts 0–20 (`subtraction.within_20`); hops of 2–5 (`join_separate_10`) |

**MN** has the same base families, plus:
- subtraction facts tagged `fluency.add_within_20` (lines 76-83);
- `reefItems`: take-away 3–10, part-whole 3–10, missing addend 11–18, within 20 (11–20);
- `octopusCaveItems`: count to 120;
- `jungleAreaItems`: bonds/joins within 10, facts within 5, dice/domino quick looks;
- `gardenItems` and `patternStripItems`/`sortBinsItems`, from separate files;
- 14 activity kinds vs BR's 7.
- MN equality is only `a+b` (1–5) missing left/right.

**Ceiling.** Everything served tops out around Grade 1 (two-digit to 99, add/subtract within 20, count to 120).

## 11. Godot (`godot/scripts/core/`)
- **`mastery.gd`:**
  - P_INIT 0.2, P_TRANSIT 0.15, P_SLIP 0.1, P_GUESS 0.2.
  - BAND 0.75–0.85, TIE_EPS 0.001, `RECENT_WINDOW = 6` (web uses 3).
  - It breaks ties at random with a seeded RNG (web picks the first match).
  - BR adds `guess_for` (true/false seesaw 0.5, lines 44-47). MN has none. Godot's default guess stays 0.2, while web uses 0.1.
- **`skills.gd`:**
  - BR: 10-skill DAG, the same as BR web.
  - MN: **9 skills only**, so it lags MN web's 27 (no `one_more_less`, no `unknown_position`, no Reef or new-area skills).
  - Both: 4 gateways and `MASTERY_THRESHOLD = 0.95`.
- **`content.gd`:**
  - BR: mirrors BR web, with `waiting_items()` for subtraction and hops ≥2.
  - MN: old ranges (subtraction facts under `add_within_20`, equality `a+b` 1–5).
- **What Godot does not have:** Elo, the range gate, retention review, the DSR facts scheduler, CPA levels, placement warm-up, a hint ladder.
  - Hints: `Story.hint()` gives one text per type; only `fact_recall` changes at ≥2 misses (BR `story.gd:219`).
- **Godot does lock:** `Game.bypass_locks := false` by default (BR `game.gd:23`). The grown-up "Unlock every place" toggle opens it. So Godot behaves differently from the web's `ALL_AREAS_OPEN`.

## Gaps for a K-5 plan (from what is in the code)
- There is no grade or age input and no starting band. Placement can only seed the Jungle gateways' prerequisites, up to Grade 1 at most.
- There is one global Elo ability and no per-grade difficulty.
- No item has a difficulty number; the ladder is authored order only.
- Region scope decides content. A K-5 widening needs new lands or places with live skills, plus a placement that can start a child higher up.

## Not checked
- I did not run the test suites or count item totals per skill by running code.
- I did not read MN's `gardenGenerators.ts`/`treetopsItems.ts` ranges in detail.
- I did not check `docs/curriculum/architecture.md` wave plans, or whether MN's `story.gd` has a hint ladder (it is 174 lines and was not read).
- Godot GUT was not run.


## Appendix C: saves

# Q3: What a child's save holds, and how a K-5 change can keep old saves working

Both checkouts were read only. Nothing was run, built or tested.
- **BR** = `/home/user/Mathlings` (branch `claude/cool-mayer-anbxg7`, HEAD `ccf412c2`)
- **MAIN** = `/tmp/claude-0/s/769887827044/scratchpad/main-wt` (HEAD `39bc31cc`)
- The two split at `7a41fa11`.

## 1. Web save (IndexedDB), `persistence/db.ts`

Both checkouts have the same file. The only difference is the comment on line 52 in BR. MAIN also renamed the code identifiers to `WonderlingsDB` (commit `1f8c7ad2`), and **both still use the DB name `"mathlings"`**.

| Item | Value (BR = MAIN) | Line |
|---|---|---|
| DB name | `"mathlings"` | 52 |
| DB version | `3` | 53 |
| Upgrade ladder | `upgradeWonderlingsDB`. Each version has its own guarded block, `step(n) = oldVersion < n && target >= n` | 64-96 |
| v1 | `mastery` (keyPath `skill`), `facts` (keyPath `factId`, index `byDue` on `dueAt`), `settings` (key given outside the row), `collection` (keyPath `id`) | 72-78 |
| v2 | `attempts` (autoIncrement; index `byTs` on `ts`, multiEntry index `bySkill` on `skills`). `lastSeenAt` on mastery rows was added with no migration, because IndexedDB values have no schema | 79-88 |
| v3 | `profile`, `nameAudio` (one row each under `PROFILE_KEY="child"`), `rewardsOwned` (keyPath `id`), `choices` (keys given outside the row). Also a data migration, `copyCollectionToRewards`, which copies collection rows into rewardsOwned as `kind:"character"` | 89-95, 103-108 |

The ladder is the only data-migration hook. There is no hook for renaming skill ids or item ids anywhere: a search for alias or rename helpers in `mastery/ shell/ story/ rewards/ content/ core/ persistence/` found nothing in either checkout.

### What each store is keyed by

| Store | Key | Holds | Tied to a skill id or item id? |
|---|---|---|---|
| `mastery` | **skill id** (string; `SkillId = string`, `core/types.ts:1`) | `{skill, pKnown, lastSeenAt?}` (`db.ts:9`, `BktState` = `{pKnown}` only, `mastery/bkt.ts:10`) | **skill id** |
| `attempts` | auto number | `{activityId, skills[], correct, predicted, ts}` (`core/types.ts:46-53`) | **item id** plus the **skill ids as they were logged** |
| `facts` | `factId` = the fact item's id, e.g. `fact:7+6` (`shell/session.ts:248` BR) | DSR scheduling state | **item id** |
| `collection` | Wonderling id (`tally`, `sumo`…) | `{id, unlockedAt}` | Indirect: Wonderling → skill, 1:1 (`rewards/catalog.ts:54-63`) |
| `rewardsOwned` | reward id | `{id, kind, earnedAt}` | Indirect: some ids are built from skill, region or place ids (see §3) |
| `choices` | `"background"` / `"theme"` / `"companion"` | reward id | reward id |
| `settings` | `"appSettings"`, `"nameAsked"`, `"storySeen"` | see §4 | `storySeen` holds **place and land ids** |
| `profile`, `nameAudio` | `"child"` | name, recording | none |

The Elo item-difficulty model is not saved. It is rebuilt from `attempts` by `activityId` on every session (`mastery/calibration.ts:27-54`, `shell/session.ts:98-99` BR).

**No grade or level is saved anywhere.** Mastery rows carry only `pKnown`. Grade exists only on the planned-skill data: `story/types.ts:94`, typed `"PK"|"K"|"1"|"2"|"3"` in BR and `"K"|"1"|"2"|"3"` in MAIN line 94. Neither allows grades 4 or 5 yet.

## 2. Backup file, `persistence/transfer.ts`

- `Snapshot` is `version: 3` (lines 15-29).
- Import is a union of three versions, v1/v2/v3 (lines 100-125).
- v1 facts are converted from SM-2 to DSR (`sm2ToDsr`, lines 129-138).
- In v1 and v2 files, collection rows become owned characters (line 197).
- Import validates first and then does one clear-and-replace transaction (lines 192-217). Choices are replaced only by a v3 file; name and recording only when the file carries them.

Things that matter for K-5:
- **`z.object` drops keys it does not know.** `masteryRowSchema` (lines 39-43) keeps only `skill`, `pKnown` and `lastSeenAt`. `attemptSchema` (lines 64-70) keeps only its five fields. Any new field (grade, difficulty band, hints used…) is **silently lost on restore** unless the schemas are widened, which means a v4 snapshot.
- An older app given a newer `version` rejects the file before writing anything. That is safe, but it cannot import it.
- **Difference:** BR uses `zod/mini` (`z.optional(x)`, `z.extend`). MAIN uses full `zod` (`.optional()`, `.extend`). The logic is the same, but the import style conflicts on merge.

## 3. Rewards earned per skill

Earning (`rewards/earn.ts:40-57`, identical in both) is a pure function of the mastered set:
- `skillMastered` checks one skill id.
- `placeHelped` / `landHelped` check every skill of the place or land in `story/lands.ts` **as it is now**.
- `skillsMasteredCount` counts every key in mastery at or above the threshold (`mastery/select.ts:14-20`). That **includes leftover rows for skills that no longer exist**.

Owned items are never taken back (`isAvailable`, `earn.ts:64-66`).

Reward ids built from other ids (BR `rewards/rewardCatalog.ts`):

| Reward id | Built from | Line |
|---|---|---|
| `sticker.skill.<wonderlingId ?? skillId>` | skill id, if the skill has no Wonderling | 138 |
| `sticker.place.<regionId>` | region id | 150 |
| `sticker.milestone.<count>` | count | 181 |
| `background.<regionId>` | region id | 214 |

Theme picks with an unknown id fall back to the default theme (`rewards/applyTheme.ts:24`).

**Difference:** BR `rewards/catalog.ts` has 10 Wonderlings, including `nextdoor` → `number_sense.one_more_less` and `boxy` → `equality.unknown_position` (lines 42, 45, 55, 63). MAIN has 8. MAIN's web skill graph (`mastery/dag.ts`) has neither skill, though it has 27 live skills to BR's 10.

## 4. Settings keys

| Key | What it holds |
|---|---|
| `appSettings` (`settings/settings.ts:41`) | BR fields: `calmMode, reducedMotion, audio, bypassLocks, placementDone, playMotion(false), volume`. MAIN adds `music, musicVolume, effects, effectsVolume`, and `playMotion` defaults to `true` (MAIN lines 28-31, 47-52, 69-74). |
| `nameAsked` | boolean (`shell/App.tsx:80` BR / `:114` MAIN) |
| `storySeen` | array of story-beat keys: `prologue`, `arrive_land:<land>`, `place_helped:<place>`, `land_helped:<land>`, `visit_back:<date>` (`story/progress.ts:117-180`; `App.tsx:120` BR / `:154` MAIN) |

`loadSettings` handles new fields well: each one uses `z.catch` with a default, plus a field-by-field rescue (lines 62-81), so adding fields needs no DB version bump. But `saveSettings` rewrites the whole object (line 84), so an older build drops fields it does not know the next time it saves.

The warm-up runs only when `!placementDone && masteryRows===0 && attempts===0` (`placement/placement.ts:197-199`). **A child who already has a save will never get a warm-up for grades 3-5.** Seeding only ever raises `pKnown` (lines 171-183).

## 5. Godot save, `godot/scripts/game.gd`

| | BR | MAIN |
|---|---|---|
| Path | `user://wonderlings_save.json` (line 6) | `user://mathlings_save.json` (line 6) |
| Format | JSON `{version:1, mastery:{skill:pKnown}, earned:[skill ids], reduced_motion, calm_mode, bypass_locks}` (lines 86-89) | same, plus `play_motion` |
| Old-save migration | `migrate_legacy_save` (lines 104-123): copies `user://mathlings_save.json`, or `app_userdata/Mathlings/mathlings_save.json`, once, and never deletes the old file | **none** |
| Load | `load_from` (lines 134-150): **skills not in `Skills.DAG` are dropped**, and so are earned entries | same (lines 88-101) |

- `earned` holds **skill ids**, not Wonderling ids (`record()`, lines 63-67). The comment on line 19 says otherwise.
- `SAVE_VERSION = 1` is written but never checked on load.
- Dropped skills are lost for good at the next `save_game()`.
- **MAIN has a live bug:** `project.godot:8` is already `config/name="Wonderlings"` (since `1f8c7ad2`), and no custom user folder is set. So Godot's `user://` folder moved to `app_userdata/Wonderlings`, and a save made before that rename (in `app_userdata/Mathlings`) is not found. BR's migration fixes exactly this. **Keep it when merging.**
- The Godot skill graph has 10 skills in BR and 8 in MAIN, against 27 in MAIN's web graph. I did not check whether this gap is intended.

## 6. MAIN regressions that touch saves (please verify)

- **Leftover-attempt remap lost.** BR `shell/session.ts:100-105` re-maps each old attempt to its item's current skills (`skillsNow`), added in `132dc184`. MAIN `shell/session.ts:98-99` uses the logged skills (`solvedFromAttempts(attempts)`). `git log -m -S skillsNow` points to the merges `1cb8b169` / `2029de7a`. On MAIN, old subtraction attempts logged under `fluency.add_within_20` count toward it again.
- **Two skills and their Wonderlings removed.** `one_more_less` and `unknown_position` and their Wonderlings were also lost in that merge. A save that has them keeps leftover mastery rows on web, and loses them in Godot.
- **Skill-id differences to reconcile.** BR `405da6c` removed `subtraction.take_away_10` and `patterns.growing` from the planned graph (`story/skills.ts:25-28` BR). Both are **live** skills in MAIN's `mastery/dag.ts`, so a MAIN save can hold mastery and attempts under ids the merged graph may drop.

## 7. What happens to a save when…

| Change | Web | Godot |
|---|---|---|
| **Skill renamed** | Old mastery row becomes an inert leftover. The new id starts at the default `pKnown`, so progress looks reset. Leftovers still count toward `skillsMasteredCount`. Attempts stay under the old id in `bySkill`; the BR remap reads them under current skills only if item ids are unchanged. Sticker id changes if the skill has no Wonderling. Owned rewards are kept but may stop showing. | Old key dropped on load and erased at the next save. `earned` entry lost. |
| **Skill split** | Both halves start fresh unless something copies `pKnown` from the parent. Old attempts follow item ids (BR only). | Lost. |
| **Skill removed** | Leftover row stays (inflates the milestone count). Its Wonderling or sticker stays owned but disappears from the catalogue. | Dropped. |
| **Skill re-graded / moved to another place** | Saves are unaffected (no grade saved). `placeHelped`/`landHelped` re-evaluate against the new place skills; already-owned items stay. `storySeen` is keyed by place, so moving a skill does not replay story moments, but renaming a place does. | Nothing changes unless the graph changes. |
| **Prerequisites changed** | Unlocking re-derives from the stored `pKnown`; nothing stored changes. | Same. |
| **New skills or grades added** | Safe: no row means default `pKnown`. But no warm-up for existing children (placement runs once), so a grade-3 child starts at the default prior on every new skill. Milestone and theme counts move faster. Existing places with added skills make `placeHelped` harder for new earners only. | Safe (new keys). |
| **Item id changed** | Elo history for the item is lost (default difficulty). The fact schedule (`facts` keyed by item id) is lost. The solved range for mastery gating drops, because rows are `(skill, activityId)` and old ids sit on no current ladder (`mastery/evidence.ts:64-72`). A mastered skill stays mastered (`gatedPKnown`, line 80), but an unmastered one needs new evidence. | Only `recent` (not saved), so no effect. |

## 8. Checklist for a K-5 change

1. **Never rename `DB_NAME` "mathlings"** (web) or the Godot save file without a copy-forward like `migrate_legacy_save`. Keep BR's Godot migration when merging, because MAIN currently loses pre-rename saves.
2. **Treat skill ids and item ids as permanent keys.** Add new ids; do not rename. If a rename or split is needed, add a `SKILL_RENAMES` / `ITEM_RENAMES` table. Apply it:
   - in a new IndexedDB block, `if (step(4))`: rewrite mastery rows (split = copy `pKnown` to each child or seed below it), rewrite `facts` keys, and optionally rewrite attempts;
   - in `importSnapshot`, for older files;
   - in Godot `load_from`, **before** the `Skills.DAG.has` filter.
3. Keep or restore BR's `skillsNow` remap in `shell/session.ts` (MAIN lost it), so attempts follow current item→skill mapping.
4. **Filter leftover rows**: have `masteredSet`, or its callers in `earn.ts` and the story code, count only skills in the current graph, or milestone counts get inflated.
5. **Reward ids:** keep every Wonderling id and reward id that has ever existed (the `friends.test.ts` 1024-set pattern). Keep `sticker.skill.*`, `sticker.place.*` and `background.*` ids steady even if regions or places are renamed. Never take an owned item back.
6. **New saved fields** (e.g. grade band or per-skill difficulty on mastery or attempts): bump the snapshot to **v4**, widen `masteryRowSchema` / `attemptSchema` (they drop unknown keys), and keep v1-v3 importing.
7. **New stores or indexes** (e.g. `bySkill`-style indexes per grade): add an `if (step(4))` block, bump `DB_VERSION` to 4, and **agree the v4 schema across both branches**. Two different v4 schemas would break whichever build opens the DB second; the guard would skip the block.
8. **Placement for older children:** existing saves never re-run the warm-up. Add a separate settings flag (e.g. `placementDoneGrades`, or a `placementVersion` read with `z.catch`) so a grown-up can run a grade-3-5 warm-up. Seeding must only raise `pKnown`.
9. **Settings:** add new keys with `z.catch` defaults (no DB bump needed). Remember an older build drops them on its next save.
10. **Grade type:** widen `story/types.ts` `grade` to `"4" | "5"` in both checkouts. If grade becomes runtime data, keep it in code (the skill graph), not in saves, so re-grading needs no migration.
11. **Godot:** start checking `SAVE_VERSION`, store Wonderling ids or keep `earned` as skill ids on purpose, and keep its skill graph in step with web (currently 8, 10 and 27 skills).
12. **Tests:** add `persistence/db.test.ts` cases opening a v3 DB filled from both a BR-era and a MAIN-era save, plus `transfer` round-trips of v3 files from each checkout, after the merge picks the final skill-id list.

## Not checked
- I ran no tests, so the claims about how saves behave come from reading the code only.
- How the world map, collection and sticker-book views draw leftover or unknown ids: I only checked theme fallback and earn rules.
- Whether MAIN's loss of `skillsNow` and the two skills was intentional.
- Godot `mastery.gd` selection details and the Godot web export's storage.
- Whether any shipped device actually holds a MAIN-era or BR-era save with the conflicting skill ids.


## Appendix D: engines

# Q4: Godot 4 build vs web (React/Vite) app, and where new K-5 content should go

Checkouts: **BRANCH** = `/home/user/Mathlings` (`claude/cool-mayer-anbxg7`, HEAD `ccf412c2`). **MAIN** = `/tmp/claude-0/s/769887827044/scratchpad/main-wt` (HEAD `39bc31cc`). The two split at merge-base `7a41fa11`.

I only read files and git history. I ran no tests and launched neither engine.

## 1. Inventory per engine

| Area | Web app: BRANCH | Web app: MAIN | Godot: BRANCH | Godot: MAIN |
|---|---|---|---|---|
| Activity kinds / boards | 7 (`core/types.ts`; `shell/App.tsx:69-75`) | **14**: the same 7 plus `number_path`, `bar_model`, `add_three`, `pattern_strip`, `sort_bins`, `number_bond`, `quick_look` (`shell/App.tsx:70-85`) | 7 boards (`godot/scripts/board/*_board.gd`) | Same 7 boards. None of the 7 newer web kinds exist |
| Skill graph | 9-10 nodes (`mastery/dag.ts`) | 18 nodes (`mastery/dag.ts`) | `data/skills.json`: 10 skills, 4 regions | `data/skills.json`: **8 skills**, 4 regions. The exporter keeps only skills in the old 4 REGIONS (`scripts/godot-data.ts:67`) |
| Item bank (story.json) | — | — | 438 items | 597 items. The exporter **drops every item that has a `place`** (`scripts/godot-data.ts:95`), on purpose: MAIN `CLAUDE.md:39` says "so the Godot export, which skips placed items, is unchanged" |
| Lands / places | 14-land World, 67 areas; Jungle open (`story/lands.ts`) | Same World; Jungle **and Coral Reef** open | One map with 4 Jungle regions: Banana Grove, Lily Pond, Tower Cliffs, Seesaw River (`world_map.gd`) | `scripts/world/living_jungle.gd`: a 2.5D "Jungle Trail" with the same 4 stations plus "Canopy & Glade" with 3 more (Jaguar Rocks, Toucan Treetops, Hammock Hollow). The 3 canopy stations **only send the child to old regions** (`world_map.gd:10-14,165-175` `CANOPY_FALLBACK_REGION`), so they do not play their own activities |
| Animal art | `public/sprites`: 14 animals plus 13 land maps | `public/sprites`: **all 67 animals** (67 frames each, sequences idle, blink, mouth, gesture, celebrate1-3, …, **no `routine`/`signature`**) plus 13 land maps, 69 MB | None committed. `godot/assets/` holds only a README and is git-ignored. `data/sprites.json` = `{"version":1,"animals":{},"lands":{}}`, so every animal draws as a code stand-in until `scripts/sprites/godot_import.py` runs after the PC repaint | `godot/assets/sprites/`, **committed**, 8.1 MB: 8 Jungle animals (beaker, rhythm, atlas, pixel, sage, palette, zen, newton; 45 frames each) plus jungle maps. Copied by `npm run godot:assets` (`scripts/sync-godot-assets.mjs`). Also `godot/shaders/` (2 shaders) |
| Animal idle routine / signature (MA1-T66) | Not played (`CLAUDE.md:39`, "Not yet done") | Not played | **Built**: `scripts/ui/animal_actor.gd` with 25 motions, prop actions and effects, reduced-motion gate. `data/animals.json` covers 67 animals, exported from `docs/product/chibi-spec.json` + `scripts/docs/animation-review/sketch.json` | Missing. No `animals.json`; MAIN has no `sketch.json` and no `scripts/sprites/chibi.py` |
| `art/` folder | none | `art/animals/<68 ids>/`: 14 Blender draft poses + `meta.json` each, 16 MB. Used only by `scripts/previews/{cast,living}` for preview pages (draft when an animal is not drawn). The Blender pipeline was retired in `ef92c9db`. **Not used by the app or by Godot** | — | — |
| Companion / guide | No companion; the place's own animal guides | Same | `scripts/ui/place_guide.gd`, which follows "No companion" | **`scripts/ui/pip.gd` is back and `place_guide.gd` is gone.** Merge `1cb8b169` took the `cf1a5312` side, which came from an older Godot line (created wholesale in `1ca5eea9`, 2026-10-17). The Dec-10 Godot change was lost. This is a regression against the product rule |
| Story copy | TypeScript `game/story.ts`, `story/` | Same, plus `areaStory`, `gardenStory`, `treetopsStory` | `scripts/core/story.gd`, parity-tested against `story.json` | Same, still in Pip's voice (`activity_screen.gd:3-7,29`) |
| Mastery | BKT + Elo calibration + forgetting model + DSR fact scheduler + attempts log + placement warm-up (`mastery/*.ts`, `placement/`) | Same | BKT + ~80% band selection only (`core/mastery.gd`: P_INIT 0.2 … BAND 0.75-0.85). No Elo, retention, DSR or attempts log | Same |
| Saves | IndexedDB `mathlings` v3, versioned JSON export/restore | Same | `user://wonderlings_save.json` plus `migrate_legacy_save` (`game.gd:6`; `test_save_migration.gd`) | `user://mathlings_save.json` (`game.gd:6`), no migration |
| Rewards, name, narration, sandbox, parent co-play, CPA pictorial/abstract tiers | Yes | Yes | No (grown-ups settings only) | No |
| Accessibility | DOM mirror, axe e2e, Atkinson font, calm mode, reduce motion | Same | Focusable Controls, `accessibility_name` in 15 places, `accessibility_support=0` in `project.godot:36`. Screen reader works through AccessKit on **desktop only**; the web export has none (`godot/README.md`, accessibility section) | Same |
| Platforms | PWA plus Capacitor iOS/Android (`android/`, `ios/`) | Same | `export_presets.cfg`: Windows Desktop + Web (single-threaded). No Android/iOS presets | Same |
| Tests | 112 vitest files, 7 e2e specs | 154 vitest files, 13 e2e specs | **61** GUT tests (animal_actor 18, boards 18, core 8, parity 8, save_migration 5, screens 4) | **42** GUT tests (boards 17, core 8, living_world 5, parity 8, screens 4) |
| CI | `ci.yml` + `godot.yml` | Same | `godot.yml` runs the vitest drift guard `scripts/godot-data.test.ts` and then `verify.sh --tests-only` on Godot 4.7.2 | Same (path filters differ) |

**How content gets into Godot:** `npm run godot:data` runs `scripts/export-godot-data.ts` (calling `godot-data.ts`) and writes `godot/data/*.json`.
- **Source of truth:** TypeScript. BRANCH `godot/README.md` says "TypeScript is authoritative".
- **Two drift guards:** `scripts/godot-data.test.ts` fails when the JSON is stale, and `test_parity.gd` fails when the GDScript graph or copy drifts from the JSON.
- **Content is duplicated:** the GDScript re-implements every item family in `scripts/core/content.gd`, so each new kind costs a GDScript generator plus a board.
- **Asset layouts conflict:** MAIN commits `godot/assets/sprites/<id>/` (`godot:assets`). BRANCH git-ignores `godot/assets/animals/<id>/` plus `sprites.json` (`godot_import.py`). These will collide when the branch merges.

## 2. Decision records on which engine leads

- **`docs/architecture/adr-mobile-companion.md`** (same in both). It chose (a) Capacitor wrapping the React app over (b) a Godot mobile export:
  - line 19: "No: Godot's AccessKit support is desktop-only"
  - line 20: "A second game to keep at parity (LG10)"
  - line 70: "The Godot build's future is decided separately (LG10); it is no longer needed for mobile."
  - I found no LG10 decision document in either checkout.
- **BRANCH `CLAUDE.md:5`** (2026-12-26) narrows the scope: "the code that plays each animal's idle `routine` and `signature` action (MA1-T66) is built for **Godot 4**." The same goes for `docs/product/rename-wonderlings.md:3` and `docs/product/chibi-repaint.md:9-10` ("the engine is Godot 4"). That makes Godot the engine for **animation playback** of the sprite queue. It does not say game content moves to Godot.
- **`CLAUDE.md:17`** (both, Godot port) and both `godot/README.md` files say the same thing: "the React app stays the accessible browser build".
- **MAIN `CLAUDE.md:39`**: new kinds are deliberately kept out of the Godot export.
- **Practice on MAIN:** all curriculum work (waves 0/1a, Coral Reef, Treetops, Jaguar Rocks, Hammock Hollow, 4-per-land roster) landed in the web app only. Godot got visual work only (`cf1a5312`).

## 3. Recommendation (my judgement, based on the evidence above)

**Build new K-5 content (skills, item generators, activity kinds, grade/difficulty bands, progression) in the web app's TypeScript, and treat Godot as a downstream player fed by `godot:data`.**

Why:
1. **Accessibility is non-negotiable.** Only the web build reaches screen-reader users in the browser and on iOS/Android (the Capacitor ADR). Godot's web export has no screen reader and the Godot project has no mobile presets.
2. **One source of truth already exists and is guarded.** TypeScript is authoritative and drift is caught by CI. Writing content in GDScript first would reverse that and break `test_parity.gd`.
3. **The adaptive engine the user's request depends on lives only on the web.** "Difficulty varies, areas vary on difficulty, and progress with the kid" needs Elo item difficulty, the forgetting model, the DSR scheduler and placement. Godot has plain BKT.
4. **Gap size.** Godot is already 7 kinds and 10 skills behind MAIN (14 kinds, 18 skills), and is the only place the companion regression exists.

Trade-offs and what to keep in Godot:
- **Keep Godot for what the user named:** playing each animal's `routine`/`signature` (BRANCH `animal_actor.gd`, `animals.json`) and a desktop showcase build. Feed it from the same TS and chibi-spec exports.
- **If K-5 must also play in Godot,** each new kind costs a GDScript generator plus a board plus GUT parity tests. A cheaper path is to widen `godot-data.ts` to export generated item banks, so GDScript never re-implements generators. MAIN's `place`-filter in the exporter would have to be revisited either way.
- **Parity cost grows linearly with K-5 breadth.** The ADR already flags it ("second game to keep at parity"). The planning session should decide LG10 explicitly: freeze Godot at a parity subset, or limit it to animation.
- **The web app also needs a routine/signature player** to show the new animations in the accessible build, because neither web checkout plays them.

## 4. Merge hazards the plan should know

1. The branch must restore `place_guide.gd` over MAIN's `pip.gd` (lost in `1cb8b169`).
2. Save path: MAIN uses `mathlings_save.json`, the branch `wonderlings_save.json` plus migration.
3. Godot asset layout and committed-vs-ignored policy differ (`assets/sprites` vs `assets/animals` + `sprites.json`).
4. MAIN's `godot-data.ts` has no `animals.json` export and no `sketch.json` source.
5. The `godot.yml` path filters differ.

## 5. Not checked

- I ran no GUT, vitest or e2e, and did not run Godot or check its exports; there are no `godot/builds` artifacts in either checkout.
- I did not confirm what `accessibility_support=0` means at runtime (I believe 0 = Auto in Godot's enum), nor whether AccessKit works on Godot mobile.
- I did not verify that MAIN's LivingJungle renders or that its canopy stations show correctly.
- I found no LG10 record and did not search Zoho (MA1/MA2 tasks).
- Branch DAG count: my grep of `mastery/dag.ts` found 9 nodes, but the exported `skills.json` has 10. I did not resolve the difference.
- MAIN's `art/animals` has 68 folders against 67 animals. I did not work out the extra one.


## Appendix E: diff

# Q5: How MAIN and the BRANCH differ, what merging would break, and a merge order

**Checkouts.** BRANCH = `/home/user/Mathlings`, at `ccf412c2`. MAIN = `/tmp/claude-0/s/769887827044/scratchpad/main-wt`, at `origin/main` `39bc31cc`. Their merge base is `7a41fa11` (2026-12-10). The branch has 8 commits main lacks; main has 111 the branch lacks.

Everything below was read-only: `git log`/`diff`/`cherry`, a `merge-tree --write-tree` that only creates objects, and file reads.

## 1. Main silently dropped code it claims to have merged

Two merge commits on main brought in the docs from another line and threw away its code. Git still counts that code as merged, so a normal merge will never bring it back. This is the most important thing to know before planning.

| Merge on main | Line it merged | What main actually kept | Code that is lost on main |
|---|---|---|---|
| `1cb8b169` (2026-12-13) "integrate claude curriculum specs" | `2029de7a`, which holds the branch's 2026-12-10 work | docs only: land-alignment, chibi spec, frame manifest | `5074c9e3` no companion + Clean-Up Creek, `132dc184`, `46115650` Butterfly Meadow, `7a41fa11` Parrot Perch, `5ad91b2f` Zod 4 / `zod/mini` security fix (GHSA-mrhx-c7xc-m3w5) |
| `b1fd6623` (2026-12-13) "record curriculum-waves integration" | `origin/feat/curriculum-waves` at `acf9defc` | 2 docs files (`docs/curriculum/standards.md`, README) | `eaaadd12` waves 0/1a (16 kinds, `mastery/pick.ts`, `strategy.ts`, `content/kinds.ts`), `41cf21ba` reading/science groundwork (`content/scienceTables.ts` etc.), `b5c8dee4`, `6f5d2651`, `aec42123`, `acf9defc` **endless adaptive levels** (`content/endless.ts`, `mastery/ladder.ts`, `shell/LevelBanner.tsx`) |

How I checked:
- On MAIN there are zero hits in `.ts`/`.tsx`/`.gd` files for `parrot_perch`, `butterfly_meadow`, `cleanup_creek`, `geometry.position`, `measurement.compare_weight`, `science.earth.care` and `hintVoiceFor`. The BRANCH has 2–5 hits for each.
- `mastery/ladder.ts`, `content/endless.ts`, `mastery/pick.ts` and `content/kinds.ts` exist at `acf9defc` but at no commit on main's first-parent line.
- MAIN `package.json:47` pins `"zod": "3.25.76"`, and 5 MAIN files `import { z } from "zod"`. The BRANCH has `4.6.7` and imports `zod/mini`.
- The code still exists on `origin/feat/curriculum-waves` (tip `acf9defc`).

**What this means for K–5:** `acf9defc`'s `content/endless.ts` and `mastery/ladder.ts` ("endless adaptive levels for all 23 kinds") are the existing difficulty-ladder engine. Neither checkout has them now. The plan should restore them with cherry-picks or a diff-apply, not plan to write them from scratch.

## 2. Differences by topic

| Topic | BRANCH | MAIN |
|---|---|---|
| **Grades** | `story/types.ts:94` `grade: "PK"\|"K"\|"1"\|"2"\|"3"` | `grade: "K"\|"1"\|"2"\|"3"` |
| Grade 4–5 skills | none | none |
| Charted skills in `story/skills.ts` (count by grade) | 129: PK 4, K 31, 1 31, 2 35, 3 28 | 90: K 22, 1 19, 2 28, 3 21 |
| **Live skills** in `mastery/dag.ts` (ids) | 10 | 27 |
| **Overlap between those** | 17 of main's live skills appear here only as *charted* entries in `story/skills.ts` (from `405da6ca`), e.g. `number_sense.subitize`, `operations.number_bonds_10`, `patterns.repeat`, `subtraction.part_whole`, `number_sense.count_120`, `place_value.ten_more_less`, `operations.add_three` | the same 17 are playable here, from the agent-branch merges `537dcf86`, `a57aa618`, `7f39f727`, `748c8a36` and reef commits `449b8396`, `3776bc70` |
| Prerequisites and removed skills | `405da6ca` re-chains prereqs (e.g. `subtraction.part_whole` now needs `operations.join_separate_10`); `base_ten.add_100` moves to Octopus Cave; there is no `subtraction.take_away_10` | keeps `subtraction.take_away_10` live |
| **Lands** (`story/lands.ts`) | 14 lands; status: 1 open, 13 charted; 67 places with a `cast:` guide | 14 lands; status: 2 open (Coral Reef opened), 12 charted; 64 places |
| Places that differ | has Clean-Up Creek, Butterfly Meadow, Parrot Perch | lacks those 3 |
| Companion | no companion (narrator plus each place's own guide) | Newton is the companion again: `story/terms.ts` "companion" entry, `lands.ts:101` "Newton's compass", and `docs/product/world-design.md:293` "Newton is still the world guide" |
| **Animal spec** (`docs/product/chibi-spec.json`) | 67 animals | 56 animals: the "4 per land" roster from `6cae1e43`/`2029de7a` |
| Animals in branch spec but not main spec | echo, inchy, journey, kip, mimi, newton, palette, sage, sal, tucker, zen | (none extra) |
| **Difficulty** | BKT, Elo and an item selector only | the same; the endless/ladder engine is lost (section 1) |
| **Saves** (IndexedDB) | `DB_NAME "mathlings"`, `DB_VERSION 3`, backup snapshot v3 | identical, apart from a comment on `persistence/db.ts:52` |
| **Settings** | — | main adds `music`, `musicVolume`, `effects`, `effectsVolume` and sets `playMotion` default to `true` (`settings/settings.ts`, from `d6735f46`) |
| **Godot save** | `godot/scripts/game.gd:6` `user://wonderlings_save.json`, plus `migrate_legacy_save` and its test `godot/test/test_save_migration.gd` | `config/name="Wonderlings"`, but `game.gd:6` is still `user://mathlings_save.json` with no migration. Godot names the `user://` folder after `config/name`, so main's rename probably already orphans existing Godot saves (I did not run it) |
| **Godot engine** | `godot/scripts/ui/animal_actor.gd` (791 lines) plays `routine` and `signature` from `godot/data/animals.json` (67 animals) and `sprites.json`; `place_guide.gd`; frames go to `godot/assets/animals/<id>/` (gitignored, written by `scripts/sprites/godot_import.py`) | its own animal player: `godot/scripts/world/jungle_character.gd`, `animal_ai.gd`, `living_jungle.gd`, `jungle_station.gd` (`cf1a5312`). It plays idle/blink/gesture/welcome/hint/celebrate1 only, has no routine or signature, and covers the Jungle only. 9 committed folders in `godot/assets/sprites/` via `npm run godot:assets` (`scripts/sync-godot-assets.mjs`). `godot/scripts/ui/pip.gd` (Pip) is still there |
| **Web sprites** (`public/sprites`) | 16 folders, 993 files, 21 MB; `DRAWN` = 10 jungle + 4 reef animals | 70 folders: all **67 animals** plus jungle, lands and pieces; 4,584 files, 69 MB; `DRAWN_NATIVES` = 57 (`game/characters/types.ts:5-15`) |
| **Sprite pipeline** | chibi kit, branch-only (`a880171f`, `8cef4bcf`): `chibi.py`, `repaint.py`, `preview.py`, `contact_sheet.py`, `godot_import.py`, `test_one_go.py`, `repaint_chibi.ps1`/`.sh`; one-go queue includes `routine` and `signature` | its own ComfyUI pipeline: `cast.py`, `cast_extras.py`, `extend.py`, `pack_extras.py`, `ship_extras.ps1`, `ship_natives.ps1`, `reroll.ps1`, `repack.ps1`, `land_sheet.py`. Fixes recorded through 2026-12-25 in `scripts/sprites/README.md`. `art/animals/` (68 folders) holds legacy Blender pose tiles; the Blender pipeline was retired in `ef92c9db`. Main has no chibi queue, no `routine`/`signature` frames anywhere, and deleted `scripts/docs/build-chibi-spec.mjs` |
| **Rename** | `ccf412c2` (2026-12-26): keeps the DB name and store ids, adds Godot save migration and `docs/product/rename-wonderlings.md` | its own `1f8c7ad2` (2026-12-08), 144 files. Same outcome for `package.json` `name`, `WonderlingsDB`, Capacitor `appName`/`appId`, the icons and `config/name`, but no Godot save migration |

**Do main's sprites cover all 67 animals?** Yes. MAIN has 67 animal folders, and their ids match the branch's `godot/data/animals.json` exactly. Every animal folder has exactly 67 frames. They are 18 sequences: idle, blink, gesture, demonstrate, welcome, attention, encourage, hint, support, celebrate1–3, and mouths A–F. **There are no `routine` or `signature` sequences** on either checkout. So the branch's queue is still needed for MA1-T66, but the base, frame and map jobs would repaint art main already ships.

## 3. Merge conflicts

`git merge-tree --write-tree --name-only HEAD origin/main` exits 1 with **47 conflicted paths**: 45 content conflicts and 2 modify/delete. Conflict hunks per file:

| Hunks | Files |
|---|---|
| 10 | `docs/curriculum/architecture.md` |
| 7 | `scripts/narration/lines.json`, `docs/product/chibi-animation-spec.md` |
| 6 | `docs/product/world-design.md` |
| 5 | `rewards/friends.ts`, `godot/scripts/ui/pip.gd`, `godot/scripts/core/story.gd` |
| 4 | `scripts/sprites/generate.py`, `rewards/rewardCatalog.ts` |
| 3 | `rewards/rewardCatalog.test.ts`, `CLAUDE.md` |
| 2 | `story/skills.ts`, `story/lands.ts`, `story/progress.ts`, `story/story.test.ts`, `shell/session.test.ts`, `scripts/sprites/pack.py`, `rewards/catalog.test.ts`, `persistence/transfer.ts`, `godot/scripts/ui/world_map.gd`, `godot/scripts/core/content.gd`, `docs/design/story-bible.md`, `audio/lines.test.ts`, `.gitignore`, `.geminirules` |
| 1 | `story/terms.ts`, `shell/session.ts`, `settings/settings.test.ts`, `rewards/friends.test.ts`, `rewards/README.md`, `rewards/ChooserView.tsx`, `public/audio/narration.json`, `package.json`, `godot/test/test_core.gd`, `godot/project.godot`, `godot/export_presets.cfg`, `godot/README.md`, `docs/product/expansion-plan.md`, `docs/deployment/family-test.md`, `README.md`, `worldmap/README.md`, `worldmap/WorldMapView.test.tsx`, `world/state.test.ts`, `world/WorldView.test.tsx`, `world/LandView.test.tsx` |
| modify/delete (main deleted, branch modified) | `rewards/FriendshipMoment.test.tsx`, `scripts/docs/build-chibi-spec.mjs` |

What the key hunks are about:
- **`story/skills.ts` L50–87:** the branch's charted wave-0, reef, Butterfly Meadow and Parrot Perch skills against main's "these live in `SKILL_DAG`" comment. A second hunk is `science.earth.care`.
- **`story/lands.ts`:** Newton text, and Coral Reef `charted` (branch) against `open` (main).
- **`persistence/transfer.ts`:** `z.optional(...)` (`zod/mini`) against `.optional()` (zod 3).
- **`shell/session.ts`:** main adds `openPlaceById`.
- **`.gitignore`:** branch's `godot/assets/animals/` and `godot/assets/lands/` against main's music scratch, `art/` and `Mathlings-*/` rules.

**The silent loss.** In the merged tree (`2ada1236…`) the three new places and `hintVoiceFor` appear only inside conflict markers in `story/story.test.ts`. `game/guides.ts` has no `hintVoiceFor`. The cause: those commits are in the merge base and main deleted them, so the merge takes main's deletion wherever the branch didn't touch the same lines.

## 4. Where main's work overlaps the branch's

- **Rename:** both did it. Keep the branch's version, because it adds the Godot save migration and the kept-ids doc. Main's adds nothing the branch lacks. Expect conflicts in `CLAUDE.md`, `README.md`, `.geminirules`, `godot/project.godot` and `export_presets.cfg`.
- **Godot animal player:** both have one. Main's `JungleCharacter` is a living-Jungle rig that reads `res://assets/sprites`. The branch's `AnimalActor` is a per-place guide rig that reads `res://data/sprites.json` and `assets/animals/`. They don't share files, but they are two systems for one job and need consolidating. Main still has `pip.gd`, which contradicts "No companion".
- **Sprite pipeline:** both changed `generate.py` and `pack.py` (conflicts). Main's `cast.py` carries prompt fixes the branch lacks (prop-free palette, zen, pixel and echo; fish without hands; reclining zen). Main's `docs/product/chibi-spec.json` has 56 animals, the branch's has 67. Main deleted `build-chibi-spec.mjs`, which `npm run docs:chibi` needs.
- **Curriculum fix:** main has no counterpart to `405da6ca` in code. It only has the land-alignment docs from `1cb8b169` and `docs/curriculum/standards.md`. Main's live DAG work is independent of, and partly contradicts, `405da6ca`'s charted versions and prereqs.

## 5. Suggested merge order

Don't merge with a plain `git merge` or a PR button in either direction: it would keep main's deletions without warning.

1. **Start an integration branch from `origin/main`.** That keeps the 67 sprites, music/sfx, Coral Reef opening, Godot living jungle and lint/standards work.
2. **Restore the 2026-12-10 code main dropped** by cherry-picking `5074c9e3 132dc184 46115650 7a41fa11 5ad91b2f`. Cherry-pick re-applies a commit's changes even though it is already an ancestor. This brings back no companion, the 3 places, `hintVoiceFor` and the `zod/mini` fix.
3. **Merge the branch** (`claude/cool-mayer-anbxg7`; `405da6ca`, chibi kit, `AnimalActor`, rename `ccf412c2`). Resolve conflicts like this:
   - For the 17 overlapping skills, keep main's live `SKILL_DAG` entries, drop the branch's charted duplicates, and carry over `405da6ca`'s prereq and home decisions only where they match the land-alignment doc.
   - Take the branch's rename and `migrate_legacy_save`.
   - Keep both Godot rigs for now; decide later which one plays `routine`/`signature`.
   - Keep main's `cast.py` prompt fixes inside the branch's `chibi.py`/`repaint.py`.
   - Restore `build-chibi-spec.mjs`.
   - Settle the roster at 67 and regenerate `chibi-spec.json`.
4. **Bring back curriculum-waves** (`eaaadd12 41cf21ba b5c8dee4 6f5d2651 aec42123 acf9defc`) by cherry-pick, or at least `content/endless.ts`, `mastery/ladder.ts`, `pick.ts`, `strategy.ts` and `content/kinds.ts`. This is the difficulty-ladder base for K–5. Expect heavy overlap with main's own Jaguar Rocks, Hammock Hollow and Treetops implementations; Hammock Hollow was built on both lines.
5. **Then run the GPU chibi queue,** only `routine` and `signature` first, since main already ships 67×67 base frames. After that, decide whether to repaint the rest.
6. **Add the K–5 grade bands** (`grade: "4" | "5"` in `story/types.ts`) after step 4, so they sit on top of the ladder engine.

## What I could not check

- I ran no tests, typecheck, build or GUT on either checkout or on the merged tree.
- I didn't fetch, so remote state is as of the existing refs.
- I didn't confirm in a running Godot that main's saves are orphaned; that comes from reading the code.
- I looked at one sprite image (main `finn/idle_01.webp`, chibi-style). I did not judge the quality of all 67 animals.
- I didn't trace each resolution inside the 7-hunk `scripts/narration/lines.json` or the 10-hunk `docs/curriculum/architecture.md`.
- I didn't verify whether curriculum-waves cherry-picks apply cleanly on top of main's agent-branch versions of the same places.
