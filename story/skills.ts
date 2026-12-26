/**
 * The skills of the lands still being built, continuing the jungle's skill graph (`mastery/dag.ts`)
 * through Grade 3. Order and prerequisites follow the Common Core K-3 domains in
 * `docs/research/curriculum.md` and the learning-trajectory sequence (Clements and Sarama): number
 * and subtraction first, then measurement and shape as side branches, then base ten to 1000,
 * multiplication as equal groups, and fractions last (they need division and the number line;
 * Siegler et al. 2012). Gateways are the checkpoints a land's finale waits on.
 *
 * When a land opens, its skills move from here into `SKILL_DAG` with their activities; the test in
 * `story.test.ts` keeps the two graphs together and free of cycles.
 *
 * The World (docs/product/world-design.md §3) adds three kinds of charted skill here:
 *   - the Jungle's five new areas (Jaguar Rocks, Toucan Treetops, Hammock Hollow, Butterfly Meadow, Parrot Perch), with
 *     the ids and prerequisites of docs/curriculum/architecture.md (PreK and K strands);
 *   - reading, in the order of the Common Core Foundational Skills (RF): phonological awareness
 *     (RF.K.2 a to e) in Word Waterfall, print and phonics (RF.K.1, RF.K.3, RF.1.2, RF.1.3) in Alphabet
 *     Orchard, then words, sentences and fluency (RF.K.3.c, RF.1.3, RF.K.4, RF.1.4) in Storybook Town.
 *     Hearing sounds needs no letters, so the Word Waterfall skills lean only on each other;
 *   - science, one id or more per area, graded by its NGSS performance expectation (K-LS1-1 is
 *     Kindergarten, 1-PS4-1 is Grade 1, 2-PS1-1 is Grade 2). Each land has one gateway.
 *
 * Grades run PK (Head Start ELOF preschool: quick looks, matching, patterns), K, 1, 2 and 3.
 *
 * Curriculum fixes of 2026-12-25 (docs/curriculum/land-alignment.md, "Overlaps and fixes"): one skill, one
 * standard, one place. `subtraction.take_away_10` is gone (take-from within 10 is Hammock Hollow's
 * `join_separate_10`); `base_ten.add_100` and the new `subtract_tens` complete 1.NBT.C.4-6 at Octopus Cave;
 * `add_subtract_1000` is split into `add_1000` (Pine Hollow) and `subtract_1000` (Snow Lodge); all of length is
 * at Kite Ridge; `patterns.growing` is dropped (no K-3 standard of its own). `reading.pa.segment` is now Grade 1
 * (RF.1.2.d), so the two Kindergarten skills that needed it (`reading.pa.substitute`, `reading.phon.cvc_build`)
 * lean on `reading.pa.medial` (RF.K.2.d) instead: no skill needs a prerequisite of a later grade.
 *
 * Snowy Mountains' gateway: the land used to carry two gateway flags (`place_value.hundreds` and
 * `base_ten.subtract_100`), the only land with two. It now has one, `base_ten.subtract_1000`, because that skill
 * depends on both strands (`hundreds` directly, and `subtract_100` and through it `add_100_regroup`), so the
 * finale still waits on hundreds and on subtracting within 100 without a second flag.
 */

import type { ChartedSkill } from "./types";

const s = (id: string, label: string, grade: ChartedSkill["grade"], prerequisites: string[], tool: string, gateway = false): ChartedSkill => ({
  id,
  label,
  grade,
  prerequisites,
  tool,
  ...(gateway ? { gateway } : {}),
});

export const CHARTED_SKILLS: readonly ChartedSkill[] = [
  // Wonderlings Jungle, the five new areas (world-design §3 table 1; ids from docs/curriculum/architecture.md).
  s("number_sense.subitize", "Quick looks: see how many at once", "PK", [], "counters"), // Jaguar Rocks: PreK quick looks to 5, then structured to 10 (ELOF P-MATH 2)
  s("number_sense.match", "Match and count", "PK", [], "counters"), // Toucan Treetops: K.CC.B.4a, one-to-one matching
  s("patterns.repeat", "Copy a repeating pattern", "PK", [], "pattern strip"), // Toucan Treetops: PreK patterns (ELOF P-MATH 7)
  s("patterns.extend_create", "Extend and make patterns", "PK", ["patterns.repeat"], "pattern strip"), // Toucan Treetops: find the part that repeats (ELOF P-MATH 7)
  s("data.sort_classify", "Sort and describe", "K", ["number_sense.count"], "sort bins"), // Toucan Treetops: K.MD.3, sort then count each group
  s("operations.join_separate_10", "Add to and take from within 10", "K", ["number_sense.cardinality"], "ten-frame"), // Hammock Hollow: K.OA.1
  s("operations.story_problems_10", "Story problems within 10", "K", ["operations.join_separate_10"], "ten-frame"), // Hammock Hollow: K.OA.2
  s("operations.number_bonds_10", "Number bonds: two parts make a whole", "K", ["operations.join_separate_10"], "number bond"), // Hammock Hollow: K.OA.3
  s("fluency.within_5", "Add and subtract within 5", "K", ["operations.number_bonds_10", "number_sense.subitize"], "ten-frame"), // Hammock Hollow: K.OA.5
  // Butterfly Meadow (2026-12-10): the weight half of K.MD.A.1-2 (Head Start ELOF P-MATH 8), direct comparison of two
  // objects, heavier or lighter. Its own skill, so no other place teaches weight; Kite Ridge keeps length only.
  s("measurement.compare_weight", "Which is heavier, which is lighter", "K", ["number_sense.compare"], "balance scale"), // Butterfly Meadow: K.MD.A.1-2
  // Parrot Perch (2026-12-10): position words, CCSS K.G.A.1 (above, below, beside, in front of, behind, next to; Head
  // Start ELOF P-MATH 10, "Child explores the positions of objects in space"). Its own skill and place: the Oasis keeps shapes.
  s("geometry.position", "Above, below, beside, in front, behind", "K", [], "position scene"), // Parrot Perch: K.G.A.1

  // Coral Reef: subtraction, story problems, counting to 120.
  s("subtraction.part_whole", "Parts and whole, fact families", "1", ["operations.join_separate_10", "fluency.make_ten"], "bar model"), // Shell Beach: 1.OA.C.6 (the relationship clause); take-from within 10 is Hammock Hollow's
  s("subtraction.missing_addend", "Subtract as a missing part", "1", ["subtraction.part_whole"], "number line"),
  s("subtraction.within_20", "Subtract within 20", "1", ["subtraction.missing_addend", "fluency.add_within_20"], "ten-frame", true),
  s("operations.story_problems_20", "Story problems within 20", "1", ["subtraction.within_20"], "bar model"),
  s("operations.add_three", "Add three numbers", "1", ["fluency.add_within_20"], "ten-frame"),
  s("operations.properties", "Turn-around and grouping strategies", "1", ["operations.add_three"], "ten-frame"),
  s("number_sense.count_120", "Count to 120, on and back", "1", ["number_sense.count"], "number line"),
  s("place_value.ten_more_less", "10 more, 10 less", "1", ["place_value.two_digit"], "base-ten blocks"), // Octopus Cave: 1.NBT.C.5, two-digit starts only
  s("base_ten.add_100", "Add within 100", "1", ["place_value.two_digit", "fluency.add_within_20"], "base-ten blocks"), // Octopus Cave: 1.NBT.C.4 (moved from Pine Hollow 2026-12-25)
  s("base_ten.subtract_tens", "Subtract tens", "1", ["place_value.ten_more_less"], "base-ten blocks"), // Octopus Cave: 1.NBT.C.6

  // Sky Isles: length, time, graphs, skip counting.
  s("measurement.compare_length", "Compare and order lengths", "1", ["number_sense.compare"], "number line"),
  s("measurement.length_units", "Measure with units end to end", "1", ["measurement.compare_length"], "number line"),
  s("measurement.ruler", "Measure with a ruler", "2", ["measurement.length_units", "fluency.add_within_20"], "number line"),
  s("measurement.two_units", "Measure one length in two units", "2", ["measurement.ruler"], "number line"), // Kite Ridge: 2.MD.A.2
  s("measurement.estimate", "Estimate a length", "2", ["measurement.ruler"], "number line"), // Kite Ridge: 2.MD.A.3
  s("measurement.length_problems", "Add and compare lengths", "2", ["measurement.ruler", "subtraction.within_20"], "number line"), // Kite Ridge: 2.MD.A.4, 2.MD.B.5 and 2.MD.B.6 (moved from Balloon Port 2026-12-25)
  s("time.hour_half", "Time to the hour and half hour", "1", ["number_sense.count"], "clock"),
  s("skip_count.fives_tens", "Skip count by 5s and 10s", "2", ["place_value.two_digit"], "number line", true), // Balloon Port: 2.NBT.A.2, steps of 5 and 10 within 120 only
  s("time.five_minutes", "Time to 5 minutes", "2", ["time.hour_half", "skip_count.fives_tens"], "clock"),
  s("time.one_minute", "Time to the nearest minute", "3", ["time.five_minutes"], "clock"), // Sundial Peak: 3.MD.A.1 (telling time to the minute; elapsed time is Planet Parade's)
  s("data.picture_graph", "Sort and make a picture graph", "1", ["number_sense.compare", "data.sort_classify"], "bar model"), // 1.MD.C.4; also needs the Jungle's sorting (architecture.md)
  s("data.bar_graph", "Bar graphs: how many more", "2", ["data.picture_graph", "subtraction.within_20"], "bar model"),

  // Sunny Desert: shapes and equal shares.
  s("geometry.shapes_2d", "Name flat shapes any way round", "K", ["number_sense.count"], "shape tiles"),
  s("geometry.attributes", "What makes a shape that shape", "1", ["geometry.shapes_2d"], "shape tiles"),
  s("geometry.shapes_3d", "Solid shapes and flat shapes", "K", ["geometry.shapes_2d"], "shape tiles"),
  s("geometry.compose", "Build shapes from shapes", "K", ["geometry.shapes_2d"], "shape tiles"), // Dune Ridge: K.G.B.5-6, then 1.G.A.2 at higher difficulty
  s("fractions.halves_quarters", "Equal shares: halves and quarters", "1", ["geometry.attributes", "number_sense.compare"], "fraction bars", true),
  s("fractions.thirds", "Thirds: more shares, smaller shares", "2", ["fractions.halves_quarters"], "fraction bars"),
  s("geometry.rows_columns", "Rows and columns of squares", "2", ["geometry.compose", "fluency.add_within_20"], "array grid"),
  s("geometry.quadrilaterals", "Sort shapes by sides and corners", "2", ["geometry.attributes"], "shape tiles"),
  s("geometry.quadrilateral_kinds", "Rhombus, rectangle, square: kinds of four-sided shapes", "3", ["geometry.quadrilaterals"], "shape tiles"), // Cactus Garden: 3.G.A.1

  // Snowy Mountains: base ten to 1000, adding and subtracting within 100, money.
  s("place_value.hundreds", "Hundreds, tens and ones", "2", ["place_value.two_digit"], "base-ten blocks"), // Switchback Trail: 2.NBT.A.1
  s("place_value.expanded_form", "Hundreds, tens and ones as a sum", "2", ["place_value.hundreds"], "place cards"), // Switchback Trail: 2.NBT.A.3
  s("place_value.compare_three_digit", "Compare three-digit numbers", "2", ["place_value.hundreds"], "number line"), // Switchback Trail: 2.NBT.A.4
  s("place_value.mental_ten_hundred", "10 or 100 more and less in your head", "2", ["place_value.ten_more_less", "place_value.hundreds"], "base-ten blocks"), // Switchback Trail: 2.NBT.B.8
  s("skip_count.hundreds", "Count within 1000 and skip count by 100s", "2", ["place_value.hundreds", "skip_count.fives_tens"], "number line"), // Switchback Trail: 2.NBT.A.2 (the hundreds half)
  s("base_ten.add_100_regroup", "Add within 100, making a new ten", "2", ["base_ten.add_100"], "base-ten blocks"), // Pine Hollow: 2.NBT.B.5 (two-digit + two-digit)
  s("base_ten.add_several", "Add up to four two-digit numbers", "2", ["base_ten.add_100_regroup"], "base-ten blocks"), // Pine Hollow: 2.NBT.B.6
  s("base_ten.add_1000", "Add within 1000", "2", ["base_ten.add_100_regroup", "place_value.hundreds"], "base-ten blocks"), // Pine Hollow: 2.NBT.B.7 (adding)
  s("base_ten.subtract_100", "Subtract within 100", "2", ["base_ten.add_100_regroup", "subtraction.within_20"], "base-ten blocks"), // Snow Lodge: 2.NBT.B.5 (subtracting)
  s("base_ten.subtract_1000", "Subtract within 1000", "2", ["base_ten.subtract_100", "place_value.hundreds"], "base-ten blocks", true), // Snow Lodge: 2.NBT.B.7 (subtracting); the land's one gateway (see the header)
  // Summit Market: coin values and mixed-coin totals, counting the largest coin first; never a bare skip-count sequence (Balloon Port's).
  s("money.coins", "Coin names and values", "2", ["skip_count.fives_tens"], "coins"), // Summit Market: readiness for 2.MD.C.8
  s("money.amounts", "Count coins and notes", "2", ["money.coins", "base_ten.add_100"], "coins"), // Summit Market: 2.MD.C.8
  s("operations.two_step", "Two-step story problems", "2", ["base_ten.subtract_100", "operations.story_problems_20"], "bar model"), // Summit Market: 2.OA.A.1

  // Savanna: equal groups, multiplication and division.
  s("multiplication.odd_even", "Odd and even by pairing", "2", ["fluency.add_within_20"], "ten-frame"), // Acacia Shade: 2.OA.C.3
  s("multiplication.arrays", "Arrays and adding again and again", "2", ["geometry.rows_columns", "multiplication.odd_even"], "array grid"), // Acacia Shade: 2.OA.C.4
  s("multiplication.equal_groups", "Equal groups as times", "3", ["multiplication.arrays", "skip_count.fives_tens"], "array grid"), // Waterhole: 3.OA.A.1
  s("multiplication.facts_2_5_10", "Times 2, 5 and 10", "3", ["multiplication.equal_groups"], "array grid"), // Waterhole: 3.OA.C.7
  s("division.share_group", "Sharing and grouping", "3", ["multiplication.equal_groups"], "array grid"), // Termite Towers: 3.OA.A.2
  s("division.missing_factor", "Division as a missing factor", "3", ["division.share_group", "multiplication.facts_2_5_10"], "bar model"), // Termite Towers: 3.OA.A.4 and 3.OA.B.6
  s("multiplication.story_problems", "Times and sharing story problems", "3", ["division.missing_factor"], "bar model"), // Termite Towers: 3.OA.A.3
  s("multiplication.facts_3_4_6", "Times 3, 4 and 6", "3", ["multiplication.facts_2_5_10"], "array grid"), // Baobab Bridge: 3.OA.C.7 (moved from Termite Towers 2026-12-25)
  s("multiplication.distributive", "Break a fact into easy facts", "3", ["multiplication.arrays", "multiplication.facts_2_5_10"], "array grid"), // Baobab Bridge: 3.OA.B.5
  s("multiplication.facts_7_8_9", "Times 7, 8 and 9", "3", ["multiplication.facts_3_4_6", "multiplication.distributive"], "array grid"), // Baobab Bridge: 3.OA.C.7
  s("multiplication.fluency_100", "Know every product to 100", "3", ["multiplication.facts_7_8_9", "division.missing_factor"], "array grid", true), // Baobab Bridge: 3.OA.C.7
  s("multiplication.tens", "Times a multiple of 10", "3", ["multiplication.facts_2_5_10", "place_value.hundreds"], "base-ten blocks"), // Baobab Bridge: 3.NBT.A.3
  s("operations.two_step_four_ops", "Two-step problems with all four operations", "3", ["multiplication.fluency_100", "operations.two_step"], "bar model"), // Baobab Bridge: 3.OA.D.8

  // Polar Ice: fractions and area.
  s("fractions.unit", "One part: a unit fraction", "3", ["fractions.thirds", "division.share_group"], "fraction bars"), // Puffin Cliffs: 3.NF.A.1 and 3.G.A.2
  s("fractions.build", "Build a fraction from unit parts", "3", ["fractions.unit"], "fraction bars"),
  s("fractions.number_line", "Fractions on the number line", "3", ["fractions.build", "measurement.ruler"], "number line", true),
  s("fractions.compare", "Compare fractions", "3", ["fractions.number_line"], "fraction bars"),
  s("fractions.equivalent", "Fractions that are the same size", "3", ["fractions.number_line"], "fraction bars"),
  s("fractions.whole_numbers", "Fractions that make wholes", "3", ["fractions.equivalent"], "number line"),
  s("area.tile", "Area with square tiles", "3", ["geometry.rows_columns", "multiplication.arrays"], "array grid"),
  s("area.multiply", "Area as rows times columns", "3", ["area.tile", "multiplication.facts_3_4_6"], "array grid"),
  s("area.perimeter", "Around the edge, or inside", "3", ["area.tile"], "array grid"),
  s("area.decompose", "Split a shape into rectangles to find its area", "3", ["area.multiply", "multiplication.distributive"], "array grid"), // Igloo Village: 3.MD.C.7.c-d

  // Starlit Space: the finale, one new idea per place.
  s("base_ten.round", "Round to the nearest 10 and 100", "3", ["place_value.hundreds", "place_value.compare_three_digit"], "number line"), // Moon Garden: 3.NBT.A.1
  s("time.elapsed", "How much time has passed", "3", ["time.five_minutes", "base_ten.subtract_100"], "number line"), // Planet Parade: 3.MD.A.1 (elapsed time)
  s("data.line_plot_whole", "Line plots of whole-number lengths", "2", ["measurement.ruler", "data.picture_graph"], "number line"), // Comet Slide: 2.MD.D.9, the first rung
  s("data.line_plot", "Line plots of measurements", "3", ["data.line_plot_whole", "data.bar_graph", "fractions.number_line"], "number line"), // Comet Slide: 3.MD.B.4
  s("data.scaled_graph", "Picture and bar graphs where one mark stands for many", "3", ["data.bar_graph", "multiplication.facts_2_5_10"], "bar model"), // Comet Slide: 3.MD.B.3
  s("operations.patterns", "Number patterns and rules", "3", ["multiplication.fluency_100"], "array grid", true),

  // Word Waterfall: the sounds you hear (phonological awareness, RF.K.2 a to e, in that order).
  s("reading.pa.rhyme", "Hear and make rhymes", "K", [], "picture cards"), // Rhyme Rocks: RF.K.2.a
  s("reading.pa.syllable", "Clap the beats in a word", "K", ["reading.pa.rhyme"], "log drums"), // Drum Ledge: RF.K.2.b
  s("reading.pa.blend", "Blend a first sound and the rest", "K", ["reading.pa.syllable"], "sound slide"), // Slide Rapids: RF.K.2.c (onset and rime)
  s("reading.pa.blend_phonemes", "Blend every sound into a word", "1", ["reading.pa.blend"], "sound slide"), // Slide Rapids: RF.1.2.b (single sounds, consonant blends)
  s("reading.pa.initial", "Hear the first sound", "K", ["reading.pa.syllable"], "sound pools"), // Sound Pools: RF.K.2.d (first sound)
  s("reading.pa.final", "Hear the last sound", "K", ["reading.pa.initial"], "sound pools"), // Sound Pools: RF.K.2.d (last sound)
  s("reading.pa.medial", "Hear the middle sound", "K", ["reading.pa.final"], "sound pools"), // Sound Pools: RF.K.2.d and RF.1.2.c (middle vowel)
  s("reading.pa.segment", "Say each sound in a word", "1", ["reading.pa.medial", "reading.pa.blend"], "sound boxes", true), // Box Bridge: RF.1.2.d only (RF.K.2.d is Sound Pools'); the land's gateway
  s("reading.pa.substitute", "Swap a sound to make a new word", "K", ["reading.pa.medial"], "sound swap"), // Swap Spring: RF.K.2.e (needs the K middle sound, not Grade 1 segmenting)

  // Alphabet Orchard: letters and their sounds (print concepts and phonics, RF.K.1, RF.K.3, RF.1.2, RF.1.3).
  s("reading.print.letters", "Name every letter, big and small", "K", [], "letter cards"), // Letter Garden: RF.K.1.d
  s("reading.phon.letter_sound", "The sound each letter makes", "K", ["reading.print.letters", "reading.pa.initial"], "letter cards"), // Letter Garden: RF.K.3.a
  s("reading.phon.cvc_build", "Build short words from letter sounds", "K", ["reading.phon.letter_sound", "reading.pa.medial"], "letter tiles", true), // Tile Workshop: RF.K.3.a-b and RF.1.3.b; the land's gateway (needs the K middle sound, not Grade 1 segmenting)
  s("reading.phon.word_chain", "Change one letter, read a new word", "K", ["reading.phon.cvc_build", "reading.pa.substitute"], "word ladder"), // Word Ladder: RF.K.3.d
  s("reading.phon.vowels", "Long and short vowels", "1", ["reading.phon.cvc_build"], "vowel switch"), // Vowel Switch: the long-vowel half of RF.K.3.b, RF.1.2.a, RF.1.3.c (final e) and RF.2.3.a
  s("reading.phon.vowel_teams", "Two vowels, one sound", "1", ["reading.phon.vowels"], "vowel switch"), // Vowel Switch: the vowel-team half of RF.1.3.c, RF.2.3.b and RF.2.3.e
  s("reading.phon.digraphs", "Two letters, one sound", "1", ["reading.phon.cvc_build"], "letter magnets"), // Digraph Docks: RF.1.3.a

  // Storybook Town: words, sentences and stories (RF.K.3.c, RF.1.3, RF.K.4, RF.1.4).
  s("reading.words.sight", "Know common words at a look", "K", ["reading.print.letters"], "word stones"), // Sight Word Stones: RF.K.3.c, RF.1.3.g and RF.2.3.f
  s("reading.words.decode", "Sound out and read new words", "1", ["reading.phon.cvc_build", "reading.phon.digraphs"], "picture match", true), // Picture Match Market: RF.1.3.b; the land's gateway
  s("reading.words.multisyllable", "Read big words in parts", "1", ["reading.words.decode", "reading.pa.syllable", "reading.phon.vowels"], "syllable split"), // Syllable Mill: RF.1.3.d-f and RF.2.3.c-d
  s("reading.text.sentences", "Read a sentence and show what it says", "K", ["reading.words.sight", "reading.phon.cvc_build"], "sentence cards"), // Act-It-Out Stage: RF.K.4 and RF.1.4.a
  s("reading.text.fluency", "Read again, smooth and clear", "1", ["reading.text.sentences", "reading.words.decode"], "echo reading"), // Echo Library: RF.1.4.b-c and RF.2.4.b

  // Discovery Grove: living things (NGSS life science).
  s("science.life.needs", "What plants and animals need", "K", [], "needs cards", true), // Needs Garden: K-LS1-1; the land's gateway
  s("science.life.habitats", "Animals live where their needs are met", "K", ["science.life.needs"], "habitat sort"), // Habitat Hills: K-ESS3-1
  s("science.life.change_home", "Living things change the place they live", "K", ["science.life.habitats"], "habitat sort"), // Habitat Hills: K-ESS2-2 (moved off erosion 2026-12-25)
  s("science.life.diversity", "How many kinds live in a place", "2", ["science.life.habitats", "data.sort_classify"], "habitat sort"), // Habitat Hills: 2-LS4-1
  s("science.life.plant_growth", "Plants need water and light to grow", "2", ["science.life.needs", "measurement.compare_length"], "seed pots"), // Seed Trail: 2-LS2-1 (taller or shorter only; measuring is Kite Ridge's)
  s("science.life.seeds_pollen", "Animals carry seeds and pollen", "2", ["science.life.plant_growth"], "seed pots"), // Seed Trail: 2-LS2-2
  s("science.life.parents_young", "Babies are like their parents", "1", ["science.life.needs"], "family cards"), // Family Nest: 1-LS3-1 and 1-LS1-2
  s("science.life.body_parts", "Body parts that help living things", "1", ["science.life.needs"], "family cards"), // Family Nest: 1-LS1-1 (split out of parents_young 2026-12-25)

  // Tinker Canyon: forces, sun and heat, light, sound and materials (NGSS physical science).
  s("science.phys.push_pull", "Pushes and pulls", "K", [], "carts and ramp", true), // Push Park: K-PS2-1; the land's gateway
  s("science.phys.ramps", "Change a push to reach a target", "K", ["science.phys.push_pull"], "carts and ramp"), // Push Park: K-PS2-2
  s("science.phys.sun_warmth", "Sunlight warms things; shade keeps them cool", "K", [], "sun and shade"), // Warm Ledge: K-PS3-1 and K-PS3-2
  s("science.phys.light", "We see things when light is on them", "1", [], "lantern"), // Glow Cave: 1-PS4-2
  s("science.phys.light_materials", "Light through glass, paper and wood", "1", ["science.phys.light"], "lantern"), // Glow Cave: 1-PS4-3
  s("science.phys.sound", "Sound comes from things that shake", "1", [], "drums"), // Drum Hollow: 1-PS4-1
  s("science.phys.signals", "Send a message with light or sound", "1", ["science.phys.sound", "science.phys.light"], "drums"), // Drum Hollow: 1-PS4-4
  s("science.matter.properties", "Sort things by what they are made of", "2", ["data.sort_classify"], "material bins"), // Materials Market: 2-PS1-1
  s("science.matter.choose", "Pick the best material for a job", "2", ["science.matter.properties", "measurement.length_units"], "material bins"), // Materials Market: 2-PS1-2
  s("science.matter.rebuild", "Take a thing apart and build a new one", "2", ["science.matter.properties"], "building pieces"), // Materials Market: 2-PS1-3
  s("science.matter.heat_change", "Heating and cooling change things", "2", ["science.phys.sun_warmth", "science.matter.properties"], "sun and shade"), // Materials Market: 2-PS1-4 (moved from Warm Ledge 2026-12-25)

  // Rainy Wetlands: weather, the sky, land and water, and caring for the earth (NGSS earth and space science).
  s("science.earth.weather", "Watch and count the weather", "K", ["number_sense.count"], "weather tally", true), // Weather Tower: K-ESS2-1 and K-ESS3-2; the land's gateway
  s("science.space.sky_patterns", "Patterns of the sun, moon and seasons", "1", [], "sky wheel"), // Sun & Moon Hill: 1-ESS1-1 and 1-ESS1-2
  s("science.earth.water_maps", "Maps of land and water", "2", [], "land and water map"), // Water Map Bay: 2-ESS2-2 and 2-ESS2-3
  s("science.earth.erosion", "Wind and water change the land", "2", ["science.earth.water_maps"], "sand table"), // Washaway Banks: 2-ESS2-1 and 2-ESS1-1
  // Clean-Up Creek: K-ESS3-3 (communicate solutions that reduce our impact on land, water, air and living things:
  // reduce, reuse, recycle, save water). No prerequisite: sorting litter by what to do with it needs no earlier
  // wetlands skill, and the land's gateway stays science.earth.weather. Distinct from weather, sky patterns,
  // water maps, erosion and science.life.habitats (K-ESS3-1).
  s("science.earth.care", "Ways to care for land, water and air", "K", [], "sorting bins"),
];
