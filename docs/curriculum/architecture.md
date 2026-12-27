# Wonderlings Curriculum Architecture: PreK to Grade 2

**Status:** design, 2026-10-31. **Repo grounding:** `mastery/dag.ts` (8 live skills), `story/skills.ts` (59 charted skills), `story/lands.ts` (8 lands), `core/types.ts` (7 activity kinds), `content/generators.ts`, `player/diagnose.ts` (`PRODUCIBLE_TAGS`), `worldmap/WorldMapView.tsx` (`regionUnlocked`, `regionProgress`, `STATION_LOOK`), `placement/placement.ts`.

**K-5 activity list (2026-12-27):** the grade-by-grade list of activities from kindergarten to 5th grade, one per place and grade with its animal, skill, Washington 2026 standards and boards, now lives in `story/activities/` (the table as written: `k5-activities.psv`). Where this document and that list disagree on a place or grade, the list is newer; the skills it moves are listed in `story/activities/moves.ts`.

**Fixed 2026-12-10:** weight comparison (#67 "Which Is Heavier?", the weight half of K.MD.A.1-2, ELOF P-MATH 8) has one home, Butterfly Meadow (`butterfly_meadow`, Journey the Butterfly, charted skill `measurement.compare_weight`). Kite Ridge keeps direct length comparison only, Seesaw River keeps equality only, and `measurement.attributes` is no longer planned. See docs/curriculum/land-alignment.md.

**Fixed 2026-12-10 (Echo's place):** position words (#87, CCSS K.G.A.1: above, below, beside, in front of, behind, next to; Head Start ELOF P-MATH 10, "Child explores the positions of objects in space", corrected from P-MATH 11) have one home, Parrot Perch (`parrot_perch`, Echo the Parrot, charted skill `geometry.position`, grade K), the Jungle's ninth place. The Oasis keeps flat and solid shapes only. #87 is renamed "Echo Says Where" and uses Echo's own props, so Sage no longer appears outside Jaguar Rocks.

**Fixed 2026-12-10 (no companion in the plan):** the suggested next area (§3.3, waves 0 and 5) is a glowing station and a narrator line, not Newton walking there; the on-ramp's offer after 3 misses is the narrator's. Newton guides only Clean-Up Creek. #25's rule is named by Palette (Toucan Treetops' guide). #16 and #17 move to Octopus Cave with Inky's pearls, so Beaker stays in Banana Grove.

**Where Wonderlings is today (measured from the generator loops):**
- 7 activity kinds, plus 2 layout variants: Barrel of Monkeys (`layout: "chain"`) and Leap Frog.
- About 598 items: fact_recall 297, base_ten_compose 89, number_line_jump 59, Leap Frog 24, balance_equation 50, compare_quantity 42, ten_frame_build 28, make_ten 9.
- 8 live skills in 4 Jungle regions, and 51 more skills charted but not playable yet.
- Regions are gated by `isUnlocked` (prerequisite mastery), and each banner shows a mastered/total counter.

**What this document delivers:**
- A PreK-2 scope and sequence that maps to Common Core codes and extends the skill graph by 27 new SkillIds.
- A world in which every area is open, labelled "Subject · Topic", and guided by a suggestion rather than a lock.
- A catalogue of 84 activity kinds (12 times today's 7), backed by 15 renderer families, 7 of which already exist.
- A target item pool of about 6,000 (10 times today's).
- A first wave of 16 kinds that reuse existing renderers.
- The changes to the content model, a delivery plan in waves, and the risks.

---

## 1. What the leaders do

### 1.1 Comparison

| App | Scope (math) | Distinct activity types (mechanics) | Adaptivity | Evidence | Main weakness |
|---|---|---|---|---|---|
| **Khan Academy Kids** | PreK-2, plus reading, SEL and logic. Math topics: counting, number sense, add and subtract, shapes and patterns, comparing, measurement, time, number lines, place value. **No published math scope and sequence.** | About 10 formats: guided games, videos, books, songs, tracing, creative, logic and memory, collections, printables, assignments. The per-mechanic catalogue is not published. Claims "4,000+ activities" in the FAQ, "5,000+" on the App Store, "1,000+" in an editors' blurb. | A one-button Learning Path that adapts from age, level and past performance, plus a Library. **Algorithm not published.** | Common Sense Media 5 stars and Editor's Choice. **No efficacy study of the Kids app.** The Khan studies cover grades 3-12. | Too easy for older children and repetitive. An endless flow with no end points. Gets stuck when the device is muted. Parents ask for a toggle on the auto-repeated instructions. |
| **DreamBox Math** | PreK/K-8. K: 5 domains, 13 concepts. G1: 20 concepts. G2: 26 end-of-year skills. Strands **recur each grade at a larger range** (Build to 10, then 20, 50, 100; place value to 100, 500, 1000). | About 12 lesson families (build-a-number, hundreds chart, number line, strategy, compare, place value, number pairs, patterns, data and measurement, geometry, plus embedded assessment). Common Sense counts 1,200+ activities for K-5. | "Intelligent Adaptive Learning" with continuous assessment instead of a placement test. It **responds to the strategy a child uses**: units named "Build … Optimally". Algorithm not published. | The strongest in the set. SRI (K-1, more than 500 students): effect size +0.11; WWC "potentially positive"; Evidence for ESSA "Strong". NC randomized study (more than 10,000 students): K-2 significant on the Number Knowledge Test. Mostly vendor-hosted. | Parents and kids report answer-validation errors, confusing lessons and frustration. The expert review calls it practice-heavy rather than instructional. Paid. |
| **ST Math (JiJi)** | PreK-8. K: 18 default objectives plus challenge sets. G1 and G2 journeys mapped to CCSS codes. Strong spatial thread every grade (position, rotation, symmetry). | About 21 named game families (Dot Count, Push Box, Tug Boat, Pattern Monkey, Number Line Journey, place-value petals, Composite Shapes, Upright JiJi…). Each objective holds 3-8 games with levels. A Texas K-5 edition lists 179 objectives. | A fixed mastery-gated journey. **Language-free visual-to-symbolic ladder per objective.** A level restarts after 2 misses. "Adapts" is claimed, but no model is published. | Quasi-experimental studies, mostly MIND-funded: effect size 0.17 nationally, 0.41 in Los Angeles. **The only randomized trial (Rutherford et al. 2014) found a negligible, non-significant effect.** No K-2-specific evidence. | Restart-after-2-misses gating. Needs a teacher to supply words and symbols. A 16-picture password. A hard dashboard. |
| **SplashLearn** | PreK-5 math plus reading. 13 game categories. Per-grade unit order **not published**. | About 9 formats (count, sort and compare, shapes, add with visuals, multiple choice and drag, visual models, fact practice, word problems, reward layer). The company quotes 4,000+, 9,000+ and 15,000+ activities on different pages. | A "Learning Path" of daily milestones that adds practice on struggle. Model not published. Parents cannot customise the sequence. | ESSA Level III, correlational: more problems solved per week went with higher in-platform mastery. Company-authored. | Repetitive. The reward (an aquarium) is "completely disconnected from the learning process" (Common Sense). Timed format. Upsell prompts during play. |
| **Todo Math (Enuma) / Kitkit School** | PreK-2. Lettered levels A-G (counting to 10 up to 2-digit add and subtract and multiplication readiness). Strands include clocks and calendars and logic (memory, pictographs). | About 15 named activities (tracing, counting, number line in fives, Shape Finder, Equation Maker, Matrix, Keep the Change, Word Grocery…). "2,000+ activities". Kitkit: 2,400 activities in 22 sessions. | Placement test, then levels, with manual level changes. Continuous adaptivity not described. Strong accommodations: left-handed mode, dyslexic font, fine-motor input options. | Kitkit co-won the $10M Global Learning XPRIZE (Tanzania, more than 3,000 children, 15 months). Todo Math has no independent study. | Equation Maker **rejects valid forms such as 6 = 5 + 1**. Finished levels cannot be revisited. Subscription friction. |

### 1.2 Design moves Wonderlings copies or beats

| # | Move | What the leader does (source) | What Wonderlings does, and why it beats it |
|---|---|---|---|
| 1 | **Spiral strands with a growing number range** | DreamBox runs one strand per idea and widens the range each grade: Build to 10, 20, 50, 100; Place Value to 100, 500, 1000; Number Pairs, then Number Pairs to 200 (DreamBox Curriculum Guide 2023, info.discoveryeducation.com/…/DreamBox-Math-Curriculum-Guide-2023.pdf). | Each activity kind declares a **range ladder** (for example, the ten-frame from 5 up to 20, the number line from 10 up to 1000). The selector climbs the ladder per skill, so one mechanic keeps serving across grades with no new UI. Unlike DreamBox, the ladder is visible to grown-ups as a strand chart. |
| 2 | **A visual-to-symbolic ladder per objective, language-free first** | ST Math moves each objective from pictures with no words or symbols to symbols (Dot Count → Dot Count Symbolic; Push Box → Select Box Symbolic) (ST Math Educator Implementation Guide, play.stmath.com/…/educator_implementation_guide.pdf). | **CPA per activity kind is a build-failing invariant**: concrete (story props), pictorial (marks), abstract (the number sentence on `AbstractPad`). It runs **both ways**: a miss drops one tier, which already exists as `player/cpa.ts` `effectiveLevel`. ST Math only climbs. Words are spoken (voice-first), so the screen can stay language-light without needing a teacher, which was the EdSurge 2015 complaint about ST Math. |
| 3 | **Feedback that shows the consequence** | ST Math animates what the answer does (the bridge falls short, the boat tips) (same guide). | Every renderer gets a **consequence beat** before the celebration or the hint. The seesaw tips toward the heavy side. Leap Frog lands on the wrong pad and the pad's number is spoken. The bar stops short of the whole. ST Math restarts a level after 2 misses; Wonderlings **never restarts**. The hint ladder (`nudge → strategy → narrowed → worked`) continues from where the child is. |
| 4 | **Score the strategy, not only the answer** | DreamBox's units say "Build 1 to 10 Optimally", and DreamBox states that it responds to the strategy used, not only right or wrong (dreambox.com/math/kindergarten; Common Sense review). | Each attempt records a **strategy tag** next to `correct`. Examples: `made-ten-first` versus `counted-all` on bridge-ten, `jumped-ten` versus `ten-ones` on the open number line, `used-rod` versus `ten-units`. Strategy skills (make ten, count on, doubles, place-value add) gain BKT evidence **only** from the efficient strategy, while correctness still counts for the content skill. DreamBox's rule is unpublished; Wonderlings' rule is written in `mastery/evidence.ts` and shown to grown-ups. |
| 5 | **One button plus an open library, a guide per domain** | Khan Kids has one Learning Path button and a browsable Library. Five animal guides each own a domain: Peck for numbers, Sandy for puzzles and memory (khanacademy.org/kids; App Store id1378467217). | **The suggested place** is the one button: its station glows and the narrator names it (Newton's walk was dropped, Fixed 2026-12-10). **The map is the library**: every area is open. Each place has one guide who owns one topic, labelled "Math · Topic" above the guide's head. Unlike Khan Kids, the suggestion has a stated reason the grown-up area can show ("suggested: Lily Pond, because counting is strong and making ten is next"). |
| 6 | **Rewards tied to the learning** | Splash Math's aquarium reward was called "completely disconnected from the learning process" (commonsensemedia.org/app-reviews/1st-grade-splash-math-game). Khan Kids uses collections, not points. | Keep the existing rule: a Wonderling is earned when a skill is mastered, deterministically (`rewards/catalog.ts`). Extend it with **living scenery**: the guide's place visibly changes as its skills grow (baskets fill, the tower rises). Progress is shown as part of the world, never as a number. No loot, no variable ratio. |
| 7 | **Accept every correct form; never a dead end** | Todo Math's Equation Maker rejects `6 = 5 + 1` (gettingsmart.com/?p=70193). DreamBox users report answer-validation errors (Common Sense user reviews). Todo's finished levels cannot be revisited (Getting Smart). | **Grader equivalence property tests** become a build gate: every orientation of an equation, every coin combination, every valid partition and every valid sort rule is accepted. **Every area and every activity is always replayable.** |
| 8 | **Never blocked by sound; adjustable repetition** | Khan Kids can get stuck when the device is muted (educationalappstore.com). Parents asked for a toggle on the auto-repeated instructions (support.khanacademy.org community post 31023561323661). | Every prompt has a caption and an icon, so the game is fully playable on mute. A grown-up setting chooses whether the prompt repeats automatically or plays on tap (Echo the Parrot). The narration volume control (mute, quieter, louder) is on the map, not buried. |

---

## 2. Scope and sequence: PreK, K, 1, 2

### 2.1 Principles

- **The spine is CCSS-M** (K-2 codes below; `docs/research/curriculum.md`). **PreK uses the Head Start ELOF preschool math goals**, written here as P-MATH n. The goal numbers are from the 2015 framework; check them against the published ELOF before quoting them externally.
- **Number gets the most time**, as CCSS says ("more learning time should be devoted to number than to any other topic", K critical areas). The sequence follows the Clements and Sarama learning trajectories already cited in `story/skills.ts`.
- **Domains:** Counting and Cardinality (CC); Patterns and Logic (PL, PreK-K, ELOF); Operations and Algebraic Thinking (OA); Number and Base Ten (NBT); Measurement, Time, Money and Data (MD); Geometry and Equal Shares (G).
- **Time, money and fractions are justified** because they are CCSS K-2 standards: time is 1.MD.3 and 2.MD.7; money is 2.MD.8; equal shares are 1.G.3 and 2.G.3. In K-2, fractions are taught only as equal shares of shapes.
- **Grade 3 skills already charted** (Savanna's multiplication facts, Polar Ice, Starlit Space) are **out of this scope**. They stay charted and are not shown on the map until they ship (see 3.2).

### 2.2 Units and skills in teaching order

Legend: **live** = in `SKILL_DAG` today; **charted** = in `story/skills.ts`; **NEW** = proposed here.

#### PreK (ages 3-5): foundations

| Unit | SkillId | Status | Standard | Prerequisites |
|---|---|---|---|---|
| PK1 Match and count | `number_sense.match` | NEW | P-MATH 3; K.CC.4a | none |
| | `number_sense.count` | live | P-MATH 1, 4; K.CC.4, K.CC.5 (to 5) | none |
| PK2 Quick looks | `number_sense.subitize` | NEW | P-MATH 2 (to 5, then structured to 10) | none |
| PK3 Patterns | `patterns.repeat` | NEW | P-MATH 7 (fixed 2026-12-10; was P-MATH 8) | none |
| PK4 Sort and describe | `data.sort_classify` | NEW | P-MATH 9; K.MD.3 | `number_sense.count` |
| PK5 Where things are | `geometry.position` | charted (2026-12-10, Parrot Perch) | P-MATH 10 (fixed 2026-12-10; was P-MATH 11); K.G.A.1 | none |

#### Kindergarten

| Unit | SkillId | Status | CCSS | Prerequisites |
|---|---|---|---|---|
| K1 How many | `number_sense.cardinality` | live | K.CC.4b, K.CC.5 | `count` |
| | `number_sense.count_sequence` | NEW | K.CC.1, K.CC.2 | `count` |
| | `number_sense.numerals_20` | NEW | K.CC.3 | `cardinality` |
| | `number_sense.one_more_less` | NEW | K.CC.4c | `cardinality` |
| K2 Compare | `number_sense.compare` | live | K.CC.6 | `cardinality` |
| | `number_sense.compare_numerals` | NEW | K.CC.7 | `compare`, `numerals_20` |
| K3 Add to and take from | `operations.join_separate_10` | NEW | K.OA.1 | `cardinality` |
| | `operations.story_problems_10` | NEW | K.OA.2 | `join_separate_10` |
| | `operations.number_bonds_10` | NEW | K.OA.3 | `join_separate_10` |
| | `fluency.make_ten` | live (add prerequisite `number_bonds_10`) | K.OA.4 | `cardinality`, `number_bonds_10` |
| | `fluency.within_5` | NEW | K.OA.5 | `number_bonds_10`, `subitize` |
| K4 Teen numbers | `place_value.teen` | live | K.NBT.1 | `cardinality` |
| K5 Patterns | `patterns.extend_create` | NEW | ELOF and NCTM (no CCSS K code) | `patterns.repeat` |
| K6 Shapes | `geometry.shapes_2d` | charted | K.G.2, K.G.4 | `count` |
| | `geometry.shapes_3d` | charted | K.G.3 | `shapes_2d` |
| | `geometry.compose` | charted (grade K; Fixed 2026-12-25) | K.G.5, K.G.6, 1.G.2 | `shapes_2d` |
| K7 Heavier and lighter | `measurement.compare_weight` | charted (2026-12-10) | K.MD.A.1-2, weight half (ELOF P-MATH 8 for the PreK on-ramp) | `number_sense.compare` |

#### Grade 1

| Unit | SkillId | Status | CCSS | Prerequisites |
|---|---|---|---|---|
| 1-1 Strategies to 20 | `fluency.count_on` | NEW | 1.OA.5 | `count_sequence`, `join_separate_10` |
| | `fluency.doubles_near` | NEW | 1.OA.6 (doubles strategy) | `count_on` |
| | `fluency.within_10` | NEW (per-fact DSR track) | 1.OA.6 fluency | `within_5`, `make_ten` |
| | `fluency.add_within_20` | live, gateway | 1.OA.6 | `make_ten` (+ `count_on`) |
| | `operations.add_three` | charted | 1.OA.2 | `add_within_20` |
| | `operations.properties` | charted | 1.OA.3 | `add_three` |
| 1-2 Subtraction | `subtraction.part_whole` | charted | 1.OA.C.6 (relationship clause) | `join_separate_10`, `make_ten` (`take_away_10` deleted, Fixed 2026-12-25: take-from within 10 is Hammock Hollow's) |
| | `subtraction.missing_addend` | charted | 1.OA.4 | `part_whole` |
| | `subtraction.within_20` | charted, gateway | 1.OA.6 | `missing_addend`, `add_within_20` |
| | `operations.story_problems_20` | charted | 1.OA.1 (all 15 problem types, including compare) | `within_20` |
| 1-3 Equals | `equality.relation` | live, gateway | 1.OA.7 | `add_within_20` |
| | `equality.unknown_position` | NEW | 1.OA.8 | `equality.relation`, `missing_addend` |
| 1-4 Tens and ones | `number_sense.count_120` | charted | 1.NBT.1 | `count_sequence` |
| | `place_value.two_digit` | live, gateway | 1.NBT.2 | `teen` |
| | `place_value.compare_two_digit` | NEW | 1.NBT.3 | `two_digit` |
| | `place_value.ten_more_less` | charted | 1.NBT.5 | `two_digit` |
| | `base_ten.add_100` | charted (Octopus Cave, Fixed 2026-12-25) | 1.NBT.4 | `two_digit`, `add_within_20` |
| | `base_ten.subtract_tens` | charted (Octopus Cave, Fixed 2026-12-25) | 1.NBT.6 | `ten_more_less` |
| 1-5 Length, time, data | `measurement.compare_length` | charted | 1.MD.1 (and K.MD.A.2 length, #68) | `compare` |
| | `measurement.length_units` | charted | 1.MD.2 | `compare_length` |
| | `time.hour_half` | charted | 1.MD.3 | `count` |
| | `data.picture_graph` | charted | 1.MD.4 | `compare` (+ `sort_classify`) |
| 1-6 Shapes and halves | `geometry.attributes` | charted | 1.G.1 | `shapes_2d` |
| | `fractions.halves_quarters` | charted, gateway | 1.G.3 | `attributes`, `compare` |

#### Grade 2

| Unit | SkillId | Status | CCSS | Prerequisites |
|---|---|---|---|---|
| 2-1 Hundreds | `place_value.hundreds` | charted (gateway flag moved to `subtract_1000`, Fixed 2026-12-25) | 2.NBT.1 | `two_digit` |
| | `skip_count.fives_tens` | charted, gateway | 2.NBT.2 | `two_digit` |
| | `skip_count.hundreds` | charted (Switchback Trail, Fixed 2026-12-25) | 2.NBT.2 | `fives_tens`, `hundreds` |
| | `place_value.expanded_form` | charted (Switchback Trail, Fixed 2026-12-25) | 2.NBT.3 | `hundreds` |
| | `place_value.compare_three_digit` | charted | 2.NBT.4 | `hundreds` |
| | `place_value.mental_ten_hundred` | charted | 2.NBT.8 | `ten_more_less`, `hundreds` |
| 2-2 Add and subtract within 100 | `base_ten.add_100_regroup` | charted | 2.NBT.5 | `add_100` |
| | `base_ten.subtract_100` | charted | 2.NBT.5 | `add_100_regroup`, `within_20` |
| | `base_ten.add_several` | charted (Pine Hollow, Fixed 2026-12-25) | 2.NBT.6 | `add_100_regroup` |
| | facts from memory | per-fact DSR in `mastery/facts.ts` (no new SkillId) | 2.OA.2 | — |
| 2-3 Within 1000, two steps | `base_ten.add_1000` | charted (Pine Hollow; split from `add_subtract_1000`, Fixed 2026-12-25) | 2.NBT.7 (adding) | `add_100_regroup`, `hundreds` |
| | `base_ten.subtract_1000` | charted, gateway (Snow Lodge, Fixed 2026-12-25) | 2.NBT.7 (subtracting) | `subtract_100`, `hundreds` |
| | `operations.two_step` | charted | 2.OA.1 | `subtract_100`, `story_problems_20` |
| 2-4 Measure | `measurement.ruler` | charted | 2.MD.1 | `length_units`, `add_within_20` |
| | `measurement.two_units` | charted (Kite Ridge, Fixed 2026-12-25) | 2.MD.2 | `ruler` |
| | `measurement.estimate` | charted (Kite Ridge, Fixed 2026-12-25) | 2.MD.3 | `ruler` |
| | `measurement.length_problems` | charted (Kite Ridge, Fixed 2026-12-25) | 2.MD.4, 2.MD.5, 2.MD.6 | `ruler`, `within_20` |
| 2-5 Time and money | `time.five_minutes` | charted | 2.MD.7 | `hour_half`, `fives_tens` |
| | `money.coins` | charted | 2.MD.8 | `fives_tens` |
| | `money.amounts` | charted | 2.MD.8 | `coins`, `add_100` |
| 2-6 Data | `data.bar_graph` | charted | 2.MD.10 | `picture_graph`, `within_20` |
| | `data.line_plot_whole` | charted (Comet Slide's first rung, Fixed 2026-12-25) | 2.MD.9 | `ruler`, `picture_graph` |
| 2-7 Shapes and shares | `geometry.quadrilaterals` | charted | 2.G.1 | `attributes` |
| | `geometry.rows_columns` | charted | 2.G.2 | `compose`, `add_within_20` |
| | `fractions.thirds` | charted | 2.G.3 | `halves_quarters` |
| 2-8 Equal groups | `multiplication.odd_even` | charted | 2.OA.3 | `add_within_20` |
| | `multiplication.arrays` | charted | 2.OA.4 | `rows_columns`, `odd_even` |

**Totals in scope:**
- 8 live skills, 33 charted K-2 skills (Coral Reef, Sky Isles, Sunny Desert and Snowy Mountains in full, plus Savanna's `odd_even` and `arrays`), and 27 NEW skills: **68 skills** in all.
- 18 charted Grade 3 skills stay charted and out of scope.

### 2.3 How the skill graph is extended

1. **One graph.**
   - Merge the NEW SkillIds and the K-2 charted ones into `SKILL_DAG`. The existing `story.test.ts` check (no cycles, graphs kept together) runs over the merged graph.
   - Add metadata to `SkillNode`: `domain`, `grade: "PK" | "K" | "1" | "2" | "3"`, `standards: string[]` (CCSS or ELOF codes), `topic` (the child-facing topic word).
2. **Prerequisites stop being locks.** `isUnlocked` is no longer called by the map or the session. The edges feed:
   - `readiness(skill)`: the product of the prerequisites' P(known). It drives the suggested place and the on-ramp (section 3.3).
   - the existing selector's starting difficulty.
3. **Gateways keep one job:** they mark the guardian Wonderlings and the checkpoints `placement/placement.ts` probes. Placement gains one PreK gate (`number_sense.subitize`) ahead of `number_sense.count`.
4. **New edges on live skills:**
   - `fluency.make_ten` gains `operations.number_bonds_10`.
   - `fluency.add_within_20` gains `fluency.count_on`.
   - ~~`subtraction.take_away_10` gains `operations.join_separate_10`.~~ Fixed 2026-12-25: `take_away_10` is deleted; `subtraction.part_whole` takes `operations.join_separate_10` instead.
   - `geometry.compose` K entry: `shapes_2d` (Fixed 2026-12-25).
   - `data.picture_graph` gains `data.sort_classify`.
   - ~~`measurement.compare_length` gains `measurement.attributes`.~~ Fixed 2026-12-10: `measurement.attributes` is not charted; weight is `measurement.compare_weight` at Butterfly Meadow and length stays `compare_length` at Kite Ridge.
5. **Wonderlings catalogue:** one Wonderling per skill, so 60 new creatures across the 68 skills. Their art is a separate stream (see 6). A skill mastered before its creature is drawn earns a placeholder card **with the creature's name only**, never invented art.

---

## 3. The world

### 3.1 Areas and their labels

Every area's label is **"Math · Topic"**, shown above the guide's head. The `subject` field is generic: if a later subject ships, it becomes "Reading · Letters" and so on. Every v1 area is honestly Math. Patterns and sorting are math (ELOF P-MATH 7 and 9), so they are not given a separate "Logic" subject.

**Wonderlings Jungle (PreK-1 number core): 9 places, 5 of them new** (Butterfly Meadow and Parrot Perch added 2026-12-10)

| Place (id) | Guide | Label above the guide | Skills, in teaching order | Band |
|---|---|---|---|---|
| Banana Grove (`number_meadow`) | Beaker the Monkey | Math · Counting | `count`, `count_sequence`, `cardinality`, `numerals_20` | PK-K |
| **Jaguar Rocks** (`jaguar_rocks`, NEW) | Sage the Jaguar (cast; sharp eyes for quick looks) | Math · Quick Looks | `subitize`, `one_more_less`, `compare`, `compare_numerals` | PK-K |
| **Toucan Treetops** (`toucan_treetops`, NEW) | Palette the Toucan (cast; colours and patterns) | Math · Patterns & Sorting | `match`, `patterns.repeat`, `patterns.extend_create`, `data.sort_classify` | PK-K |
| **Hammock Hollow** (`hammock_hollow`, NEW) | Zen the Sloth (cast; drops and gathers coconuts slowly) | Math · Adding & Taking Away | `join_separate_10`, `number_bonds_10`, `story_problems_10`, `fluency.within_5` | K |
| Lily Pond (`fact_forest`) | Rhythm the Frog | Math · Adding to 20 | `make_ten`, `count_on`, `doubles_near`, `add_within_20` | K-1 |
| Tower Cliffs (`place_valley`) | Atlas the Gorilla | Math · Tens & Ones | `teen`, `two_digit`, `compare_two_digit` | K-1 |
| Seesaw River (`balance_bay`) | Pixel the Chameleon | Math · Equal Sides | `equality.relation`, `equality.unknown_position` (equality only; weight moved to Butterfly Meadow, Fixed 2026-12-10) | 1 |
| **Butterfly Meadow** (`butterfly_meadow`, NEW 2026-12-10) | Journey the Butterfly (cast; so light she rests on a flower) | Math · Heavier & Lighter | `measurement.compare_weight` | K |
| **Parrot Perch** (`parrot_perch`, NEW 2026-12-10) | Echo the Parrot (cast; says each position word twice, like an echo) | Math · Above & Below | `geometry.position` | K |

**Coral Reef (Grade 1 subtraction and story problems)**

| Place | Guide | Label | Skills |
|---|---|---|---|
| Shell Beach | Shelly the Hermit Crab | Math · Parts & Whole | `part_whole` (Fixed 2026-12-25) |
| Kelp Forest | Otto the Sea Otter | Math · Subtracting to 20 | `missing_addend`, `within_20` |
| Coral Garden | Clementine the Clownfish | Math · Story Problems | `story_problems_20`, `add_three`, `properties` |
| Octopus Cave | Inky the Octopus | Math · Counting to 120 & Tens | `count_120`, `ten_more_less`, `base_ten.add_100`, `base_ten.subtract_tens` (Fixed 2026-12-25) |

**Sky Isles (measurement, time, data)**

| Place | Guide | Label | Skills |
|---|---|---|---|
| Cloud Meadow | Bluebell the Bluebird | Math · Graphs | `picture_graph`, `bar_graph` (`data.line_plot_whole` moved to Comet Slide, Fixed 2026-12-25) |
| Kite Ridge | Albert the Albatross | Math · Measuring Length | `compare_length`, `length_units`, `ruler`, `two_units`, `estimate`, `length_problems` (all of length, Fixed 2026-12-25; weight is Butterfly Meadow's, Fixed 2026-12-10) |
| Balloon Port | Hummy the Hummingbird | Math · Skip Counting | `fives_tens` (5s and 10s within 120; `skip_count.hundreds` is Switchback Trail's, Fixed 2026-12-25) |
| Sundial Peak | Gus the Goose | Math · Telling Time | `hour_half`, `five_minutes`, `time.one_minute` (Fixed 2026-12-25) |

**Sunny Desert (shapes and equal shares)**

| Place | Guide | Label | Skills |
|---|---|---|---|
| Oasis | Cammie the Camel | Math · Shapes | `shapes_2d`, `shapes_3d` (position words moved to Parrot Perch, Fixed 2026-12-10) |
| Cactus Garden | Rosie the Roadrunner | Math · Shape Sides & Corners | `attributes`, `quadrilaterals`, `quadrilateral_kinds` (3.G.1, Fixed 2026-12-25) |
| Dune Ridge | Finn the Fennec Fox | Math · Building Shapes | `compose`, `rows_columns` |
| Sunset Tent | Tilly the Tortoise | Math · Equal Shares | `halves_quarters`, `thirds` |

**Snowy Mountains (base ten to 1000, money)**

| Place | Guide | Label | Skills |
|---|---|---|---|
| Switchback Trail | Gracie the Mountain Goat | Math · Hundreds | `hundreds`, `expanded_form`, `compare_three_digit`, `mental_ten_hundred`, `skip_count.hundreds` (Fixed 2026-12-25) |
| Pine Hollow | Marty the Marmot | Math · Adding to 1000 | `add_100_regroup`, `add_several`, `add_1000` (`add_100` moved to Octopus Cave, Fixed 2026-12-25) |
| Snow Lodge | Luna the Snow Leopard | Math · Subtracting to 1000 | `subtract_100`, `subtract_1000` (the land's one gateway, Fixed 2026-12-25) |
| Summit Market | Yuki the Yak | Math · Money | `coins`, `amounts`, `two_step` |

**Sunny Savanna (in scope only for):** Acacia Shade, Mo the Meerkat, "Math · Odd, Even & Arrays" (`odd_even`, `arrays`).

**Single source of truth for labels:** `subject` and `topic` move from `STATION_LOOK` in `worldmap/WorldMapView.tsx` into `Place` in `story/types.ts`. A schema test requires both on every place. The label's spoken form ("Banana Grove. Math, counting.") is the station's `aria-label` and is also read aloud on tap.

### 3.2 Label and word-box placement

- **Above the guide's head:** one rounded chip with a small subject pill (icon plus "MATH") and the topic in Atkinson at 16-20px. It sits on a 70% opaque ink plate, is at most 1.6 times the guide's width, and has at most 2 lines. It is anchored to the guide's head bone so it moves with the guide. The place name is spoken and appears on tap, not as a second permanent banner.
- **Nothing numeric on the map.** No "0/3", no "01" or "02", no progress bars. Progress shows as living scenery (move 6) and in the grown-up area (per-skill table with percentages).
- **Collision rule:** chips never overlap each other or another guide. The layout solver nudges a chip up or sideways, never over the painted focal points: water, the path, the guide's stage.
- **Calm mode** hides the chips until a station is focused or tapped, so the scenery is clear.
- **Lands with no shipped activities are not shown**, so nothing on the map is unplayable or locked. A land appears on the map the day its first place ships.

### 3.3 Always open, with a suggested next area

1. **No locks.** `regionUnlocked`, `blockingRegion`, the padlock, the "practise more in X first" wording and the grown-up "Bypass locks" setting are removed. Every shown place is tappable at any time.
2. **The suggested place.** One area at a time is suggested. Its station glows and the narrator says "Want to visit Lily Pond?" (Superseded 2026-12-10: no animal walks to it; Newton guides only Clean-Up Creek.) The score is:
   - `0.5 × fringe` (ready, meaning readiness ≥ 0.6, and not mastered),
   - `+ 0.3 × due-review weight` (the existing `mastery/retention.ts` retrievability),
   - `+ 0.2 × variety` (not the area of the last 2 sessions),
   - with ties broken by the order of the scope and sequence.

   The grown-up area shows the pick's reason in one sentence.
3. **Choosing elsewhere is never punished.** Choosing another area gets the same welcome as the pick ("Let's explore Tower Cliffs!"). It never says "not ready".
4. **The on-ramp inside any area.** When the child enters an area whose skills are not ready, the selector serves, in order:
   1. the area's own skills at the **lowest rung of their range ladder**, at the concrete tier, with the hint ladder starting at `strategy`;
   2. if predicted success is still below 0.5, **warm-up items** from the place's `warmUp` list (the nearest prerequisite skills), drawn with this area's props. For example, at Tower Cliffs, counting bamboo nuts on a ten-frame.
   3. After 3 first-try misses in a row, the narrator offers, never forces: "Want to try Banana Grove for a bit?" (Superseded 2026-12-10: the narrator, not Newton.)

   Every answer still updates BKT, so mastery earned in any area counts everywhere.
5. **Skipping ahead is rewarded honestly.** A child who masters `two_digit` without the place's earlier skills gets that Wonderling. The scenery reflects the skills actually mastered.

---

## 4. The activity catalogue: 84 kinds

**How to read the tables:**
- **Id** is `type:variant`. Existing types keep their names, so saved activity ids and the attempt log stay valid.
- **C / P / A** describes the concrete, pictorial and abstract forms. "A: AbstractPad" means the number sentence answered on `manipulatives/AbstractPad.tsx`.
- **Renderer:** reuse means an existing renderer or scene (`TenFrame`, `NumberLine`, `BaseTenBlocks`, `BalanceScale`, `MakeTen`, `Counters`, `FactRecall`, `AbstractPad`), each with an option. Otherwise it names a new renderer family (section 5.2).
- **W1** (★) marks the first wave: no new renderer, only a scene option, generator and diagnoser.
- **Non-negotiable checks:** no activity has a timer or countdown. "Peek" (quick looks) lifts the cover only when the child taps, as often as they like, with no time limit on answering. Every mechanic is a direct manipulation; none is a worksheet row.

### 4.1 Counting and Cardinality (19)

| # | Id | Name | Mechanic | Skills | C / P / A | Diagnoses | Renderer | W1 |
|---|---|---|---|---|---|---|---|---|
| 1 | `ten_frame_build:basket` | Fill the Basket (existing) | Drag bananas into a 5- or 10-frame basket to the spoken number | `count`, `cardinality`, `teen` | bananas / dots / AbstractPad | `tenframe.off-by-one`, `tenframe.frame-confusion` | TenFrame | live |
| 2 | `ten_frame_build:chain` | Barrel of Monkeys (existing) | Hook monkeys arm to arm in two chains of five | `count`, `cardinality` | monkeys / dots / — | same as #1 | TenFrame (chain) | live |
| 3 | `ten_frame_build:scatter` | Firefly Count | Tap each scattered firefly. It lights and flies into a ten-frame row as it is counted (a count organiser), then say how many | `cardinality` (K.CC.5, scattered to 10) | fireflies / dots / numeral | `count.double-counted`, `count.skipped`, `count.no-cardinal` | TenFrame + scatter start layout | ★ |
| 4 | `ten_frame_build:fill_to` | One More Banana | A basket holds n (locked). Add one or take one away to reach the spoken target | `one_more_less` | bananas / dots / "n+1 = ?" | `tenframe.off-by-one`, `count.recounted-all` (strategy tag) | MakeTen scene generalised (locked prefill, any target) | ★ |
| 5 | `counters:peek` | Peek Basket | A leaf covers a dot arrangement. The child taps to peek (unlimited), then picks the matching amount | `subitize` | bananas in dice or frame patterns / dots / numeral | `subitize.counted-by-ones` (strategy), `count.off-by-one` | Counters + cover overlay | |
| 6 | `counters:spots` | Jaguar Spots | Match one spot arrangement to another with the same count (dice, ten-frame, finger and scattered forms) | `subitize`, `cardinality` | spots / dots / numeral | `subitize.arrangement-bound` (only matches identical layouts) | Counters (choice, generalised to "match") | ★ |
| 7 | `number_line_jump:count_on_from` | Start Here | Beaker starts on stone n (not 1) and hops forward to the target, counting on aloud | `count_sequence` (K.CC.2) | stones / ticks / "after 7 comes ?" | `numberline.off-by-one`, `count.restarted-at-one` | NumberLine, generator only | ★ |
| 8 | `number_line_jump:decades` | Vine Climb by Tens | Climb a vine with a knot every 10; place the marker at 40 | `count_sequence` (K.CC.1) | vine / ticks / "10, 20, ?" | `skip.lost-place` | NumberLine, step 10 | ★ |
| 9 | `number_line_jump:count_back` | Coconut Countdown | Count back from 10 or 20 to a target as coconuts drop | `count_sequence`, `one_more_less` | coconuts / ticks / numeral | `numberline.wrong-direction`, `numberline.off-by-one` | NumberLine, backward | ★ |
| 10 | `number_path:missing` | Stepping Stones | Some stones have lost their numbers; drag numeral tiles onto them | `count_sequence`, `numerals_20` | stones / plain track / number row | `sequence.teen-reversal` (31 for 13), `sequence.skipped` | NumberLine + label slots (new option) | |
| 11 | `trace:numeral` | Trail Tracing | Trace a numeral along a dotted jungle trail. **Motor alternative:** tap the dots in order | `numerals_20` (K.CC.3) | trail / dotted numeral / — | `numeral.reversed` (shape-based check on the path direction) | **Trace** (new) | |
| 12 | `counters:label_set` | Label the Basket | Drag a numeral tag onto the basket with that many | `numerals_20` | baskets / dot cards / numerals only | `numeral.reversed`, `count.off-by-one` | Counters (drag to target) | |
| 13 | `compare_quantity:groups` | Bigger Bunch (existing) | Choose the bunch with more, or say they are the same | `compare` | bananas / dots / — | `compare.chose-fewer`, `compare.false-equal`, `compare.missed-equal` | Counters | live |
| 14 | `pairs:line_up` | Line Them Up | Drag two groups into two rows, one-to-one. The extras stick out | `compare` (K.CC.6 matching) | monkeys and bananas / dots / — | `compare.spread-length` (judged by row length, a conservation error) | **Pairs** (new: two-row snap) | |
| 15 | `compare_quantity:numerals` | Number Showdown | Two numerals 1-10. Choose the bigger; the hint reveals the quantities beneath | `compare_numerals` (K.CC.7) | (hint shows bananas) / dots / numerals | `compare.chose-fewer`, `compare.digit-shape` | Counters, abstract tier | ★ |
| 16 | `hundred_chart:fill` | Pearl Chart Gaps | Octopus Cave (Fixed 2026-12-10; was "Hundred Grove Gaps" in the Jungle): a 1-120 chart with missing tiles: drag the right tile in | `count_120` (1.NBT.1) | pearl chart / grid / numbers | `sequence.decade-transition` (after 39 comes 40, not 310) | **HundredChart** (new) | |
| 17 | `hundred_chart:path` | Inky's Pearl Path | Octopus Cave (Fixed 2026-12-10; was "Monkey Bars" with Beaker): move Inky +1 (right) or +10 (down) along the pearls to reach a target number | `ten_more_less`, `count_120` | pearls / grid / "47 + 10" | `pv.ten-as-one` (moved one square for +10) | HundredChart | |
| 18 | `number_line_jump:estimate` | Where Does It Land? | A 0-10, 0-20 or 0-100 line with only its ends labelled. Drag the marker to where n belongs; graded within a tolerance | `count_sequence`, `two_digit` (number-line estimation; ST Math "Estimate On Number Line") | vine / plain line / — | `estimate.log-compression` (small numbers spread too wide) | NumberLine + tolerance grading | |
| 19 | `tally:bundle` | Tally Sticks | Make tally marks; every fifth is a crossbar, then count by fives and ones | `count`, `fives_tens` | sticks / marks / numeral | `tally.no-bundle`, `count.off-by-one` | **Pairs** (stack mode) | |

### 4.2 Patterns and Logic (6)

| # | Id | Name | Mechanic | Skills | C / P / A | Diagnoses | Renderer | W1 |
|---|---|---|---|---|---|---|---|---|
| 20 | `pattern_strip:copy` | Feather Copy | Copy Palette's feather pattern on an empty strip below | `patterns.repeat` | feathers / shapes / letters (AB) | `pattern.position-copy` (copied colours, not order) | **PatternStrip** (new) | |
| 21 | `pattern_strip:extend` | What Comes Next | Extend AB, ABB, AAB, ABC patterns | `repeat`, `extend_create` | feathers / shapes / letters | `pattern.no-unit`, `pattern.last-item-repeat` | PatternStrip | |
| 22 | `pattern_strip:unit` | Find the Repeat | Draw a vine around the part that repeats (the core unit) | `extend_create` | feathers / shapes / letters | `pattern.no-unit` | PatternStrip | |
| 23 | `pattern_strip:translate` | Drum to Shapes | Hear or see a clap-stomp pattern, then build it with shapes. Each beat is shown as an icon too, so it works muted | `extend_create` | sounds and icons / shapes / letters | `pattern.no-unit` | PatternStrip | |
| 24 | ~~`pattern_strip:growing`~~ (dropped with `patterns.growing`, Fixed 2026-12-25) | Growing Tower | Towers of 1, 3, 5 blocks: build the next | `patterns.growing` | blocks / squares / number sequence | `pattern.repeat-not-grow` | PatternStrip + blocks | |
| 25 | `sort_bins:odd_one_out` | Which Doesn't Belong | Pick the one that doesn't fit. **Every defensible answer is accepted**; Palette, Toucan Treetops' guide, names the rule the child used (Fixed 2026-12-10, was Newton) | `sort_classify`, `attributes` | fruit and animals / shapes / numbers | `sort.no-rule` | **SortBins** (new) | |

### 4.3 Operations and Algebraic Thinking (25)

| # | Id | Name | Mechanic | Skills | C / P / A | Diagnoses | Renderer | W1 |
|---|---|---|---|---|---|---|---|---|
| 26 | `make_ten:fill` | Make Ten (existing) | Locked coconuts plus drag in the missing part to 10 | `make_ten` | coconuts / dots / "7 + ? = 10" | `maketen.filled-to-ten-total`, `maketen.repeated-addend`, `maketen.off-by-one` | MakeTen | live |
| 27 | `fact_recall:sum` | Quick Facts (existing) | Number pad answer, with a dots picture at the pictorial tier | `add_within_20`, `within_10` | — / dots / equation | `fact.count-on-error`, `fact.returned-addend`, `fact.off-by-one` | FactRecall | live |
| 28 | `fact_recall:within_5` | Five-Finger Facts | Sums and differences within 5, pictured as a hand before the bare fact | `within_5` (K.OA.5) | fingers / dots / equation | same as #27 + `fact.added-not-subtracted` | FactRecall, generator only | ★ |
| 29 | `number_line_jump:leap` | Leap Frog (existing) | Hop on from 5-9 across 10 | `add_within_20` | frog / ticks / AbstractPad | `numberline.*` | NumberLine | live |
| 30 | `ten_frame_build:join` | Hop On the Log | Frogs sit on a log (locked); drag more on; say how many now | `join_separate_10`, `story_problems_10` | frogs / dots / "4 + 3 = ?" | `count.recounted-all` (strategy), `tenframe.off-by-one` | MakeTen scene generalised | ★ |
| 31 | `ten_frame_build:separate` | Hop Off the Log | Swipe frogs off into the pond; say how many are left | `join_separate_10` (`take_away_10` deleted, Fixed 2026-12-25) | frogs / dots / "7 − 2 = ?" | `story.added-not-subtracted`, `tenframe.off-by-one` | TenFrame + remove gesture (drag off a snap) | ★ |
| 32 | `make_ten:spill` | Coconut Spill | n coconuts spill into two shells; drag them to find another way to make n | `number_bonds_10` (K.OA.3) | coconuts / two-colour dots / "5 = 2 + ?" | `bond.repeated-split`, `maketen.repeated-addend` | MakeTen generalised to whole n | ★ |
| 33 | `make_ten:hidden` | Under the Leaf | n bananas in all; some are hidden under a leaf. How many are hiding? | `number_bonds_10`, `missing_addend` | bananas / dots / "8 = 5 + ?" | `bond.part-as-whole`, `maketen.filled-to-ten-total` | MakeTen generalised + cover | ★ |
| 34 | `number_bond:build` | Bond Nest | A whole nest and two part nests: drag counters, then numerals, into the parts | `number_bonds_10`, `part_whole` | eggs / dots / numbers | `bond.part-as-whole`, `bond.parts-exceed-whole` | **NumberBond** (new) | |
| 35 | `number_bond:family` | Fact Family Nest | Given 3, 5, 8, build all four number sentences | `part_whole` (1.OA.4) | eggs / dots / sentences | `bond.subtract-smaller-from-larger-only`, `equality.operator-on-equals` | NumberBond + AbstractPad | |
| 36 | `ten_frame_build:double` | Pond Reflection | Place frogs on the top bank; the pond reflects them below; say the double. Near doubles add one | `doubles_near` | frogs / dots / "6 + 6", "6 + 7" | `doubles.not-used` (strategy: counted all), `fact.off-by-one` | TenFrame, frames 2, mirrored | ★ |
| 37 | `ten_frame_build:bridge_ten` | Make a Ten First | 8 + 5 in two frames: move 2 across to fill the 8, then read 10 + 3. **Scored on strategy** | `make_ten`, `add_within_20` | coconuts / dots / "8 + 5 = 10 + ?" | `bridge.no-fill` (strategy), `maketen.filled-to-ten-total` | TenFrame, frames 2, move between frames | |
| 38 | `number_line_jump:count_on` | Count On From the Bigger | Start on the larger addend and hop the smaller. Strategy tag if the child started on the smaller | `count_on` | frog / ticks / AbstractPad | `count_on.started-smaller` (strategy), `numberline.off-by-one` | NumberLine | ★ |
| 39 | `number_line_jump:how_far` | How Far to Hop? | Frog on 8, fly on 13: drag the hop length (subtraction as missing addend) | `missing_addend` (1.OA.4) | frog / ticks / "8 + ? = 13" | `numberline.counted-start` (counts the start pad) | NumberLine + answer = hop size | |
| 40 | `ten_frame_build:three_addends` | Three Baskets | Three small groups: drag two that make 10 together first | `add_three` (1.OA.2, 1.OA.3) | three fruits / dots / "4 + 3 + 6" | `add3.left-to-right-only` (strategy) | TenFrame, frames 2, three colours | |
| 41 | `balance_equation:fill` | Make It Balance (existing) | Drop stones to make both sides equal; missing side left or right | `equality.relation` | stones / marks / equation | `equality.operator-on-equals`, `equality.off-by-one` | BalanceScale | live |
| 42 | `balance_equation:turnaround` | Swap Sides | Is 3 + 5 the same as 5 + 3? Build both pans and watch them balance | `properties` (1.OA.3) | stones / marks / "3 + 5 = 5 + 3" | `properties.turnaround-unknown` | BalanceScale, generator only (right side is an `Expr`) | ★ |
| 43 | `balance_equation:true_false` | Fair Seesaw? | A seesaw shows an equation; the child taps Fair or Not fair; the beam then shows the consequence | `equality.relation` (1.OA.7) | stones / marks / "7 = 8 − 1" | `equality.operator-on-equals` (rejects `6 = 5 + 1`), `equality.answer-next` | BalanceScale, judge mode | ★ |
| 44 | `balance_equation:any_slot` | Mystery Stone | An unknown in any of 3 slots, with + and − (`? − 3 = 5`) | `unknown_position` (1.OA.8) | stones / marks / equation | `equality.operator-on-equals`, `fact.added-not-subtracted` | BalanceScale, generator plus `-` | ★ |
| 45 | `bar_model:join_separate` | Vine Bars | Story problem read aloud; drag bar pieces to show parts and whole, then answer | `story_problems_20` (1.OA.1: add-to and take-from types) | animals on vines / plain bars / equation | `story.keyword-add` ("left" means subtract), `bond.part-as-whole` | **BarModel** (new) | |
| 46 | `bar_model:compare` | How Many More? | Two bars side by side; drag the difference bar (compare problem types, the hardest) | `story_problems_20`, `bar_graph` | two vines / bars / equation | `story.compare-as-total`, `story.keyword-more` | BarModel | |
| 47 | `bar_model:two_step` | Two-Stop Story | Two-step story within 100 | `two_step` (2.OA.1) | props / bars / equation | `story.stopped-after-first-step` | BarModel | |
| 48 | `pairs:odd_even` | Partner Up | Animals pair up two by two; is anyone left without a partner? | `odd_even` (2.OA.3) | meerkats / dots in pairs / "odd or even" | `oddeven.last-digit-guess`, `count.off-by-one` | Pairs | |
| 49 | `array_grid:build` | Seed Rows | Plant an r × c array (up to 5 × 5); write the repeated addition | `arrays` (2.OA.4) | seeds / squares / "3 + 3 + 3" | `array.row-column-swap`, `array.counted-by-ones` (strategy) | **ArrayGrid** (new) | |
| 50 | `ten_frame_build:within_5_story` | Nest Story | Birds land in or leave a 5-frame nest during a spoken story | `story_problems_10` (K.OA.2) | birds / dots / sentence | `story.keyword-add` | TenFrame | ★ |

### 4.4 Number and Base Ten (16)

| # | Id | Name | Mechanic | Skills | C / P / A | Diagnoses | Renderer | W1 |
|---|---|---|---|---|---|---|---|---|
| 51 | `base_ten_compose:build` | Tower of Tens (existing) | Bamboo tens and nut ones, 11-99 | `teen`, `two_digit` | bamboo and nuts / sticks and dots / AbstractPad | `baseten.tens-ones-swapped`, `baseten.miscounted-ones`, `baseten.miscounted-tens` | BaseTenBlocks | live |
| 52 | `base_ten_compose:bundle` | Bamboo Bundler | Drag 10 loose sticks into a tie; they become one bundle (unitising) | `teen`, `two_digit` (K.NBT.1, 1.NBT.2a) | sticks / marks / "10 ones = 1 ten" | `pv.ten-not-unit` (does not regroup at 10) | BaseTenBlocks (group-of-ten exists) | ★ |
| 53 | `base_ten_compose:another_way` | Another Way to Build | Build 34 using exactly 2 tens (2 tens and 14 ones) | `two_digit`, regrouping readiness | bamboo / sticks / "34 = 20 + 14" | `pv.only-canonical` | BaseTenBlocks + constraint | ★ |
| 54 | `base_ten_compose:ten_more_less` | One More Bundle | A built number: add or remove one bundle and say the new number | `ten_more_less` (1.NBT.5) | bamboo / sticks / "47 + 10" | `pv.ten-as-one`, `baseten.tens-ones-swapped` | BaseTenBlocks, prefilled | ★ |
| 55 | `base_ten_compose:add_tens` | Stack the Tens | 30 + 20 and 70 − 30 with rods only | `add_100`, `subtract_tens` | bamboo / sticks / equation | `pv.digit-concatenate` (30 + 20 = 3020) | BaseTenBlocks | ★ |
| 56 | `base_ten_compose:add_2d_1d` | Nut Pile Merge | 46 + 7: merge piles; 10 loose nuts snap into a new bundle | `add_100` (1.NBT.4) | bamboo / sticks / equation | `pv.no-regroup`, `baseten.miscounted-ones` | BaseTenBlocks (group-of-ten collapse) | |
| 57 | `base_ten_compose:regroup_add` | New Ten Tower | Two-digit addition with regrouping | `add_100_regroup` (2.NBT.5) | bamboo / sticks / vertical form | `pv.no-regroup`, `pv.carried-to-ones` | BaseTenBlocks | |
| 58 | `base_ten_compose:unbundle` | Untie a Bundle | 52 − 27: untie a bundle into 10 ones, then take away | `subtract_100` (2.NBT.5) | bamboo / sticks / vertical form | `pv.smaller-from-larger` (52 − 27 = 35) | BaseTenBlocks + unbundle gesture | |
| 59 | `base_ten_compose:hundreds` | Hundred Rafts | Flats (100), rods and units to 999 | `hundreds` (2.NBT.1) | log rafts / squares / AbstractPad | `pv.zero-placeholder` (305 read as 35), `baseten.tens-ones-swapped` | BaseTenBlocks + flat piece | |
| 60 | `base_ten_compose:add_1000` | Rope Bridge Sums | Add or subtract within 1000 with flats | `add_1000` / `subtract_1000` (2.NBT.7; split, Fixed 2026-12-25) | rafts / squares / vertical form | `pv.no-regroup`, `pv.smaller-from-larger` | BaseTenBlocks | |
| 61 | `place_cards:expand` | Number Expanders | Drag hidden-place cards 300 + 40 + 5 to stack into 345, and back apart | `expanded_form` (2.NBT.3) | cards on rafts / cards / numerals | `pv.zero-placeholder`, `pv.digit-face-value` | **PlaceCards** (AbstractPad variant) | |
| 62 | `number_line_jump:compare_2d` | Who's Further Along? | Place two numbers on a 0-100 vine, then choose >, < or = | `compare_two_digit` (1.NBT.3) | vine / ticks / "47 ? 74" | `pv.compare-ones-first`, `compare.symbol-direction` | NumberLine + sign choice | |
| 63 | `number_line_jump:compare_3d` | Mountain Markers | Same on 0-1000 | `compare_three_digit` (2.NBT.4) | trail / ticks / sign | `pv.compare-ones-first` | NumberLine | |
| 64 | `number_line_jump:open` | Open Vine | An empty line: the child chooses jump sizes to add or subtract within 100. **Strategy scored** (jump of ten versus ten ones) | `add_100`, `subtract_100`, `fives_tens` | vine / open line / equation | `pv.ten-ones-only` (strategy), `numberline.wrong-direction` | NumberLine + free jumps | |
| 65 | `number_line_jump:skip` | Skip-Hop Trail | Hop by 5s or 10s to a target within 120; name the landing spots (the 100s steps are Switchback Trail's `skip_count.hundreds`, Fixed 2026-12-25) | `fives_tens` | hummingbird / ticks / sequence | `skip.lost-place`, `skip.decade-crossing` | NumberLine, steps 5, 10, within 120 | ★ |
| 66 | `base_ten_compose:add_several` | Basket Totals | Add up to four 2-digit numbers by grouping tens first | `add_several` (2.NBT.6) | bamboo / sticks / column sum | `pv.no-regroup`, `add3.left-to-right-only` | BaseTenBlocks | |

### 4.5 Measurement, Time, Money and Data (14)

| # | Id | Name | Mechanic | Skills | C / P / A | Diagnoses | Renderer | W1 |
|---|---|---|---|---|---|---|---|---|
| 67 | `balance_equation:heavier` | Which Is Heavier? | Butterfly Meadow (Fixed 2026-12-10): put two meadow objects on Journey's flower scale; it tips; choose heavier, lighter or same | `measurement.compare_weight` (K.MD.A.1-2, weight) | objects / silhouettes / — | `measure.bigger-is-heavier` (size taken for weight) | BalanceScale, object skin | ★ |
| 68 | `measure:compare` | Snake Line-Up | Drag two snakes so their ends line up, then pick the longer | `compare_length` (K.MD.2, 1.MD.1) | snakes / bars / — | `measure.unaligned-ends` | **Measure** (new) | |
| 69 | `measure:order_three` | Tallest Trees | Order three by length; then compare two using the third as a go-between | `compare_length` (1.MD.1, transitivity) | trees / bars / — | `measure.no-transitivity` | Measure | |
| 70 | `measure:iterate` | Leaf Lengths | Lay leaves end to end along a snake with no gaps or overlaps; count them | `length_units` (1.MD.2) | leaves / units / numeral | `measure.gaps-overlaps`, `count.off-by-one` | Measure | |
| 71 | `measure:ruler` | Ruler Ridge | Measure with a ruler, including objects not starting at 0 | `ruler` (2.MD.1) | kite string / ruler / number | `ruler.start-at-one`, `ruler.counted-ticks` | Measure | |
| 72 | `measure:two_units` | Big Steps, Small Steps | Measure the same path in big and small units; which count is bigger, and why | `two_units` (2.MD.2) | footprints / units / numbers | `measure.unit-size-inverse` | Measure | |
| 73 | `measure:estimate` | Guess, Then Check | Estimate a length, then measure; graded within a tolerance, and the gap is shown, never scored | `estimate` (2.MD.3) | object / bar / number | `estimate.unit-confused` | Measure + tolerance | |
| 74 | `number_line_jump:length_sum` | Kite String Sums | Add and compare lengths on a ruler-like line | `length_problems` (2.MD.5, 2.MD.6) | string / ruler line / equation | `numberline.off-by-one`, `story.compare-as-total` | NumberLine, generator plus length skin | |
| 75 | `clock:set` | Sundial Clock | Drag the hands to show a spoken time (hour, half hour, 5 minutes); the sun moves to match | `hour_half`, `five_minutes` | sundial / clock face / digital | `time.hands-swapped`, `time.hour-hand-ahead` (2:50 read as 3:50) | **Clock** (new) | |
| 76 | `clock:read` | What Time Is It? | Read an analog clock, choose the matching digital card and morning or evening | `hour_half`, `five_minutes` (2.MD.7 a.m./p.m.) | scene clock / face / digital | `time.minute-as-hour`, `time.count-by-ones` (strategy) | Clock | |
| 77 | `coins:sort` | Market Coin Sort | Sort coins by name and value (a dime is smaller but worth more) | `money.coins` | coins / coin icons / ¢ | `money.bigger-coin-bigger-value` | **CoinTray** (new) | |
| 78 | `coins:pay` | Pay Yuki | Drag coins and notes to pay a price; **every correct combination accepted**; strategy tag for fewest coins | `money.amounts` (2.MD.8) | coins / icons / $ and ¢ | `money.count-coins-not-value`, `money.mixed-units` | CoinTray | |
| 79 | `graph:build` | Cloud Graph | Sort sky things into columns, then stack them into a picture or bar graph; answer "how many more" | `picture_graph`, `bar_graph` (1.MD.4, 2.MD.10) | pictures / bars / numbers | `graph.reads-tallest-as-answer`, `data.miscounted-bar` | **GraphBuilder** (new) | |
| 80 | `graph:line_plot` | Feather Line Plot | Measure feathers and put an X above each length | `line_plot_whole` (2.MD.9) | feathers / X marks / numbers | `lineplot.x-per-value-not-item` | GraphBuilder + NumberLine axis | |

### 4.6 Geometry and Equal Shares (11)

| # | Id | Name | Mechanic | Skills | C / P / A | Diagnoses | Renderer | W1 |
|---|---|---|---|---|---|---|---|---|
| 81 | `sort_bins:sort` | Toucan Sorting Bins | Sort by one attribute into labelled bins; the rule is spoken plus an icon | `sort_classify` (K.MD.3) | fruit / shapes / labels | `sort.rule-switch` (changes rule midway) | SortBins | |
| 82 | `sort_bins:secret_rule` | Toucan's Secret Rule | Items are already sorted; place the new one (infer the rule) | `sort_classify`, `attributes` | fruit / shapes / labels | `sort.no-rule` | SortBins | |
| 83 | `sort_bins:count_bins` | Sort and Count | Sort, then count each bin and tap the bin with more | `sort_classify`, `compare` | fruit / dots / numbers | `count.off-by-one`, `compare.chose-fewer` | SortBins | |
| 84 | `shape_select:hunt` | Shape Hunt | Tap every triangle in a desert scene, including rotated, skinny and big ones | `shapes_2d` (K.G.2) | scene shapes / outlines / names | `shape.orientation` ("upside-down isn't a triangle"), `shape.prototype` | **ShapeBoard** (select mode) | |
| 85 | `sort_bins:flat_solid` | Flat or Solid | Sort objects into flat and solid; match a solid to its face prints in the sand | `shapes_3d` (K.G.3) | objects / outlines / names | `shape.face-as-solid` | SortBins | |
| 86 | `sort_bins:sides_corners` | Sides and Corners | Sort shapes by number of sides or corners; colour and size are distractors | `attributes`, `quadrilaterals` (1.G.1, 2.G.1) | tiles / outlines / numbers | `shape.non-defining-attribute` (sorted by colour) | SortBins | |
| 87 | `position:place` | Echo Says Where | Parrot Perch (Fixed 2026-12-10; was "Where's Sage?" at the Oasis): Echo says a position word twice and the child puts a feather, a nest or a piece of fruit above, below, beside, in front of or behind the hollow log | `geometry.position` (K.G.A.1) | 3D-ish props / flat icons / words | `position.left-right-swap`, `position.front-behind` | **PositionScene** (new) | |
| 88 | `shape_board:puzzle` | Oasis Tiles | Fill an outline with pattern-block tiles; rotate pieces to fit (mental rotation, as in ST Math Upright JiJi) | `compose` (K.G.6, 1.G.2) | tiles / outlines / count of pieces | `shape.no-rotation` | ShapeBoard | |
| 89 | `shape_board:geoboard` | Rubber-Band Shapes | Stretch a band on pegs to make a shape with given sides or corners | `attributes`, `quadrilaterals` (K.G.5, 2.G.1) | pegs / dots / attribute words | `shape.prototype`, `shape.non-defining-attribute` | ShapeBoard (pegs) | |
| 90 | `fraction_cut:share` | Fair Shares | Cut a flatbread or rectangle into 2, 4 or 3 **equal** shares; unequal cuts show who gets more | `halves_quarters`, `thirds` (1.G.3, 2.G.3) | food / shapes / words "half", "fourth", "third" | `fraction.unequal-parts-halves`, `fraction.more-parts-bigger` | **FractionCut** (new) | |
| 91 | `fraction_cut:judge` | Is It Fair? | Shown a cut shape: equal shares or not? Includes equal shares that look different | `halves_quarters` | food / shapes / words | `fraction.unequal-parts-halves`, `fraction.congruent-only` | FractionCut, judge mode | |
| 92 | `array_grid:rows_columns` | Tile the Tent Floor | Split a rectangle into rows and columns of equal squares; count them | `rows_columns` (2.G.2) | rugs / grid / count | `array.uneven-partition`, `array.counted-by-ones` | ArrayGrid | |

**Count:**
- 92 rows. Removing the 8 existing kinds (rows 1, 2, 13, 26, 27, 29, 41 and 51 are today's 7 kinds plus Barrel of Monkeys) leaves **84 new kinds**.
- With the existing ones, that is **91 distinct kinds plus 1 layout variant**, against 7 today: **13 times**.

**First wave (★, 16 kinds):** #3, 4, 6, 7, 8, 9, 15, 28, 30, 31, 32, 33, 36, 38, 42, 43, 44, 50, 52, 53, 54, 55, 65, 67.
- That list has 24 entries. To ship fastest, cut it to the **16 that only need a generator plus a scene option already supported**: #3, 4, 7, 8, 9, 15, 28, 30, 32, 33, 42, 44, 52, 54, 55, 65.
- The other 8 starred kinds each need one small runtime addition: a remove gesture (#31), judge mode (#43), mirrored frames (#36), match-choice generalisation (#6), a strategy tag (#38), a weight skin (#67), a constraint (#53), and the story skin (#50). They open wave 1b.

**Item pool:**
- Each kind generates across its range ladder and CPA tiers. The target is 40-120 items per kind. The schema enforces at least 24 per kind, except where the range is small (#22: at least 12).
- That gives about 6,000-7,000 items in total, roughly **10 times today's 598**.

---

## 5. Content model changes and delivery plan

### 5.1 Content model

1. **`Activity` union (`core/types.ts`).**
   - Keep the 7 existing variants and **add an optional `variant` string** to each (for example `"scatter"`, `"fill_to"`, `"true_false"`). Existing items carry no variant, and their ids are unchanged.
   - Add **10 new variants** for the new renderer families: `pattern_strip`, `sort_bins`, `pairs`, `number_bond`, `bar_model`, `hundred_chart`, `clock`, `measure`, `coins`, `graph`, `array_grid`, `shape_board`, `fraction_cut`, `position`, `trace`, `place_cards`.
   - Each new variant has a typed payload, such as `{ type: "clock"; mode: "set" | "read"; hour; minute; meridiem? }`.
   - The catalogue key is `` `${type}:${variant ?? "default"}` ``.
2. **Answers (`player/kernel.ts`).** The `Answer` union gains `choice`, `set` (an unordered selection), `sequence`, `partition` (bins), `time`, `amount` (multiset of coins), `measure` (a value with a tolerance) and `shape` (pieces and placements). `gradeAnswer` is **equivalence-based**: canonicalise, then compare. Examples: `6 = 5 + 1` and `5 + 1 = 6`; any coin multiset whose sum is the price; any valid sort rule from the item's `acceptedRules`.
3. **Strategy evidence.**
   - `Attempt` gains an optional `strategy?: string`. Renderers derive it from the gesture trace, for example "moved 2 across before counting".
   - `mastery/evidence.ts` maps (skill, strategy) to evidence. Strategy skills only gain from efficient strategies, while correctness always updates the content skill.
   - COPPA: the record holds a tag, never a recording.
4. **Generators (`content/generators/*.ts`, one file per family).** Each exports `items(): Activity[]` and declares a **range ladder** (move 1), the CPA tier per rung and `promptAudio` keys. `content/index.ts` assembles them by registry, so adding a kind means editing one file plus one registry line, as the project guide already requires.
5. **Diagnosis and hints.**
   - `PRODUCIBLE_TAGS` is keyed by `type:variant`.
   - About 60 new tags (the ones listed in section 4), each with a `CORRECTIONS` entry: speech, caption and icon.
   - `hintsFor` gets a builder per family that produces all four rungs.
6. **New build-failing invariants** (in `validateContent` and the tests), added to the existing hint-coverage and misconception-closure checks:
   1. **Variety:** every in-scope skill has at least 2 activity kinds, and every place at least 3.
   2. **CPA:** every kind generates at least 2 tiers, or declares `concreteOnly` with a reason (for example #87 Position).
   3. **Equivalence:** a property test per grader feeds every equivalent correct answer, and all must pass. This is the Todo Math and DreamBox lesson.
   4. **No timers:** the schema rejects any `timeLimit`, `countdown` or `expires` field.
   5. **Copy:** every prompt and hint caption is 4-10 words, present tense, no idioms, as in the story bible's writing rules (a lint).
   6. **Labels:** every place has `subject` and `topic`.
   7. **Standards:** every in-scope skill has at least 1 standard code, and every kind has at least 1 skill.
   8. **Item floor:** the per-kind minimum item counts from section 4.
7. **Places (`story/types.ts`).** `Place` gains `subject`, `topic` and `warmUp: SkillId[]`. `REGIONS` in `rewards/catalog.ts` is derived from the open places, never typed twice.
8. **Session and map.**
   - `shell/session.ts` uses readiness and the on-ramp (3.3) instead of `isUnlocked`.
   - `worldmap/WorldMapView.tsx` drops the lock and counter code and renders the label chip and the suggested place's glow.
   - The settings `bypassLocks` field is migrated away (snapshot v2 keeps importing).

### 5.2 Renderer families

| Family | Status | Kinds served |
|---|---|---|
| TenFrame / MakeTen | exists, gains options | 13 |
| NumberLine | exists, gains label slots, free jumps, tolerance | 16 |
| BaseTenBlocks | exists, gains flat and unbundle | 13 |
| BalanceScale | exists, gains judge mode and object skin | 6 |
| Counters, FactRecall, AbstractPad | exist | 7 |
| **SortBins** | new | 9 |
| **PatternStrip** | new | 5 |
| **Pairs** | new | 3 |
| **NumberBond** | new | 2 |
| **BarModel** | new | 3 |
| **HundredChart** | new | 2 |
| **Measure** | new | 6 |
| **Clock** | new | 2 |
| **CoinTray** | new | 2 |
| **GraphBuilder** | new | 2 |
| **ArrayGrid** | new | 2 |
| **ShapeBoard** | new (select, tiles, pegs) | 3 |
| **FractionCut** | new | 2 |
| **PositionScene**, **Trace**, **PlaceCards** | new, small | 3 |

Every new family is a **scene builder on the existing `interaction/` runtime**: it uses the always-mounted `DomBackend` and the shared Stage. So keyboard, screen reader, reduced motion and calm mode come with it rather than being rebuilt per renderer.

### 5.3 Waves

Effort: S ≤ 2 days, M 3-5 days, L 1-2 weeks, XL 2-4 weeks (single developer; estimates).

| Wave | Content | Effort | Exit check |
|---|---|---|---|
| **0: open world** | Remove locks, counters and `bypassLocks`. Add readiness, the suggested place and the on-ramp. Move subject and topic into `Place` and draw the label chip. | M | Every place tappable on a fresh profile. Map shows no numerals. Session never returns `null` in any area. Playwright pass on the map. |
| **1a: 16 reuse kinds** | The 16 kinds listed in section 4. Add the K skills `count_sequence`, `one_more_less`, `compare_numerals`, `join_separate_10`, `number_bonds_10`, `story_problems_10`, `within_5`, `count_on`, `unknown_position`, `subtract_tens` to `SKILL_DAG` with standards metadata. Add invariants 1, 2, 3, 4 and 7. | L | 23 kinds playable. About 1,800 items. All invariants green. Strategy tag on #38. |
| **1b: small runtime additions** | The other 8 starred kinds. Open Hammock Hollow (Zen). | M | 31 kinds. |
| **2: number core families** | SortBins, PatternStrip, Pairs, NumberBond, BarModel, HundredChart, Trace. Open Toucan Treetops, Jaguar Rocks and the Coral Reef. | XL | About 55 kinds. Jungle and Reef complete. |
| **3: measurement, time, data, money** | Measure, Clock, GraphBuilder, CoinTray, PlaceCards. Open the Sky Isles, Switchback Trail and Summit Market. | XL | About 72 kinds. |
| **4: geometry and arrays** | ShapeBoard, FractionCut, ArrayGrid, PositionScene. Open the Sunny Desert, Acacia Shade, Pine Hollow and Snow Lodge. | XL | All 91 kinds. The full PreK-2 scope playable. |
| **5: evidence** | On-device pre and post probes per strand. Grown-up strand chart with percentages and the reason for the suggested place. Formal Playwright and axe suite per renderer family. | L | Per-strand gain is visible to grown-ups, measured locally only. |

**Item floor, 2026-12-27.** `content/kindFloor.ts` enforces the §4 floor over the served pool: at least 24 items per kind, or a small-range floor with its reason in `SMALL_RANGE_KINDS`. On this build a kind is an activity type (the wave-1a `type:variant` kinds were not restored), so the floor covers all 14 boards. Thirteen already ship 28 to 325 items each. Make Ten keeps its own floor of 9, as the wave set it: K.OA.4 has nine partners of ten, 1 + 9 to 9 + 1, and copies at other tiers would repeat items the engine already moves between tiers. No kind needed widening, and no item id changed.

The Godot build (`godot/`) stays at its current 7 activities. Matching all 91 kinds there would roughly double every wave, so the React app is the source build.

---

## 6. Risks, and what would make this design wrong

| Risk | Why it matters | Mitigation | What would show the design is wrong |
|---|---|---|---|
| **Open areas let a young child wander into work far above their level** | A 4-year-old at Snow Lodge meets 3-digit regrouping. | The on-ramp (range ladder floor, warm-up skills, the narrator's offer after 3 misses). | In playtests, first-try success below 50% across the first 10 items in an unready area, or the child leaving within 2 minutes, in more than 1 in 4 visits. Then add a soft "near-ready" ring of places around the suggested place (still never a lock). |
| **Variety hurts practice** | A new mechanic costs a 5-year-old learning time. With 91 kinds, practice per mechanic may thin out, and BKT sees noisier evidence. | The selector rotates kinds within a skill only after 2 successes on the current kind. Each kind's first item opens with the `worked` demonstration. Elo per item absorbs the difficulty differences between kinds. | Time to first correct on a new kind stays above 3 attempts, or mastery takes more than 1.5 times the attempts of today's 7-kind baseline for the same skill (measure it from the `attempts` log). |
| **Build size and grading quality** | 15 renderer families is a lot of surface. DreamBox's most common complaint is wrong grading. | Invariant 3 (equivalence property tests). One shared scene runtime. Families shipped in waves. | Any grading defect found in playtest that the property tests missed means the canonicaliser model is too narrow. Widen the tests before adding kinds. |
| **The "better than the leaders" claim rests on design, not efficacy** | Most competitor evidence is vendor-produced. ST Math's only randomized trial was null. DreamBox's K-1 effect is small (+0.11). | Wave 5's local pre and post probes. The claim is stated only as "covers the full CCSS K-2 scope with every strand manipulable, transparent and adaptive", not as proven better outcomes. | Probes show no per-strand gain over 4 weeks of normal use. |
| **Peek (quick looks) slipping toward a timer** | Subitizing research uses brief exposure; Wonderlings bans timers. | Child-controlled peek with unlimited repeats, a strategy tag rather than a time score, and no penalty. | If peek-and-count makes the subitizing item meaningless (children count during long peeks), keep it as concrete-only practice and assess subitizing through #6 Jaguar Spots instead. |
| ~~**Zen's two roles**~~ (resolved 2026-12-10) | Zen hosted Hammock Hollow and also offered the slow breath on a third miss everywhere. | Resolved: Zen guides Hammock Hollow only. The third-miss breath comes from the guide of the place being played, in its corner, with the breathing circle in its speech bubble (`player/feedback/CalmBreath.tsx`). | None left. |
| **Patterns have no CCSS K-2 code** (position words are K.G.A.1, fixed 2026-12-10) | The standards metadata check (invariant 7) needs a code. | Use ELOF P-MATH codes (patterns P-MATH 7; position P-MATH 10, checked 2026-12-10 against headstart.gov). | ELOF numbering differs from what is cited here; check before external use. |
| **Labels to pre-readers** | "Math · Counting" is text, and most PreK children cannot read it. | Every chip has an icon and is spoken on focus or tap. Grown-ups are the main readers. | Playtests show children ignore or are distracted by the chips. Then calm mode's hide-until-focus behaviour becomes the default for the child profile. |
| **60 new Wonderlings need art** | The rewards rely on creatures, and the art must follow the BrainBuddies jungle spec and the Lucas and Friends style. | Name-only cards until drawn. Art is a separate stream. | The children's motivation drops when cards are blank. |
| **Godot falls behind** | Godot users see 7 kinds against 91. | Declare the React app the source build. | Tyler decides Godot is the shipping target. Then every wave's effort roughly doubles. |

**Assumptions this design depends on:**
1. CCSS K-2 plus ELOF is the right spine for the families Wonderlings serves.
2. Mastery that is per-skill and independent of activity kind (BKT plus Elo) stays valid when evidence comes from many mechanics.
3. Strategy tags can be derived reliably from gesture traces.
4. An always-open map with a suggestion produces as much learning as a gated path.

Assumptions 2 and 4 can be measured from the existing `attempts` log once wave 1a ships. They should be checked before waves 3 and 4 commit XL effort.