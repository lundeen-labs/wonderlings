/**
 * Authoritative cycle-free skill DAG covering all 14 lands and 64 places across
 * Math (lands 1–8), Reading (lands 9–11), and Science (lands 12–14).
 */

import type { GradeLevel, SkillId } from "../core/types";

export type SkillSubject = "math" | "reading" | "science";

export interface SkillNode {
  id: SkillId;
  label: string;
  prerequisites: SkillId[];
  gateway?: boolean;
  grade?: GradeLevel;
  subject?: SkillSubject;
}

const node = (
  id: SkillId,
  label: string,
  prerequisites: SkillId[],
  grade: GradeLevel,
  subject: SkillSubject,
  gateway = false,
): SkillNode => ({
  id,
  label,
  prerequisites,
  grade,
  subject,
  ...(gateway ? { gateway } : {}),
});

export const SKILL_DAG: Record<SkillId, SkillNode> = {
  // --- 1. Wonderlings Jungle (PK–K, Math) ---
  "number_sense.count": node("number_sense.count", "Counting & cardinality", [], "K", "math", true),
  "number_sense.cardinality": node("number_sense.cardinality", "Cardinality", ["number_sense.count"], "K", "math"),
  "number_sense.compare": node("number_sense.compare", "Compare quantities", ["number_sense.cardinality"], "K", "math"),
  "fluency.make_ten": node("fluency.make_ten", "Make ten", ["number_sense.cardinality"], "K", "math"),
  "fluency.add_within_20": node("fluency.add_within_20", "Add within 20", ["fluency.make_ten"], "K", "math", true),
  "place_value.teen": node("place_value.teen", "Teen numbers as ten + ones", ["number_sense.cardinality"], "K", "math"),
  "place_value.two_digit": node("place_value.two_digit", "Two-digit place value", ["place_value.teen"], "K", "math", true),
  "equality.relation": node("equality.relation", "Equal sign as a relation", ["fluency.add_within_20"], "K", "math", true),
  "number_sense.subitize": node("number_sense.subitize", "Quick looks: see how many at once", ["number_sense.count"], "PK", "math"),
  "operations.join_separate_10": node("operations.join_separate_10", "Add to and take from within 10", ["number_sense.cardinality"], "K", "math"),
  "operations.story_problems_10": node("operations.story_problems_10", "Story problems within 10", ["operations.join_separate_10"], "K", "math"),
  "operations.number_bonds_10": node("operations.number_bonds_10", "Number bonds: two parts make a whole", ["operations.join_separate_10"], "K", "math"),
  "fluency.within_5": node("fluency.within_5", "Add and subtract within 5", ["operations.number_bonds_10", "number_sense.subitize"], "K", "math"),
  "number_sense.match": node("number_sense.match", "Match and count", [], "PK", "math"),
  "patterns.repeat": node("patterns.repeat", "Copy a repeating pattern", [], "PK", "math"),
  "patterns.extend_create": node("patterns.extend_create", "Extend and make patterns", ["patterns.repeat"], "PK", "math"),
  "patterns.growing": node("patterns.growing", "Growing patterns", ["patterns.extend_create", "number_sense.count"], "PK", "math"),
  "data.sort_classify": node("data.sort_classify", "Sort and describe", ["number_sense.count"], "PK", "math"),

  // --- 2. Coral Reef (Grade 1, Math) ---
  "subtraction.take_away_10": node("subtraction.take_away_10", "Take away within 10", ["number_sense.cardinality"], "1", "math"),
  "subtraction.part_whole": node("subtraction.part_whole", "Parts and whole", ["subtraction.take_away_10", "fluency.make_ten"], "1", "math"),
  "subtraction.missing_addend": node("subtraction.missing_addend", "Subtract as a missing part", ["subtraction.part_whole"], "1", "math"),
  "subtraction.within_20": node("subtraction.within_20", "Subtract within 20", ["subtraction.missing_addend", "fluency.add_within_20"], "1", "math", true),
  "number_sense.count_120": node("number_sense.count_120", "Count to 120, on and back", ["number_sense.count"], "1", "math"),
  "place_value.ten_more_less": node("place_value.ten_more_less", "10 more, 10 less", ["place_value.two_digit"], "1", "math"),
  "operations.story_problems_20": node("operations.story_problems_20", "Story problems within 20", ["subtraction.within_20"], "1", "math"),
  "operations.add_three": node("operations.add_three", "Add three numbers", ["fluency.add_within_20"], "1", "math"),
  "operations.properties": node("operations.properties", "Turn-around and grouping strategies", ["operations.add_three"], "1", "math"),

  // --- 3. Sky Isles (Grade 2, Math) ---
  "measurement.compare_length": node("measurement.compare_length", "Compare and order lengths", ["number_sense.compare"], "2", "math"),
  "measurement.length_units": node("measurement.length_units", "Measure with units end to end", ["measurement.compare_length"], "2", "math"),
  "measurement.ruler": node("measurement.ruler", "Measure with a ruler", ["measurement.length_units", "fluency.add_within_20"], "2", "math"),
  "measurement.length_problems": node("measurement.length_problems", "Add and compare lengths", ["measurement.ruler", "subtraction.within_20"], "2", "math"),
  "time.hour_half": node("time.hour_half", "Time to the hour and half hour", ["number_sense.count"], "2", "math"),
  "skip_count.fives_tens": node("skip_count.fives_tens", "Skip count by 5s and 10s", ["place_value.two_digit"], "2", "math", true),
  "time.five_minutes": node("time.five_minutes", "Time to 5 minutes", ["time.hour_half", "skip_count.fives_tens"], "2", "math"),
  "data.picture_graph": node("data.picture_graph", "Sort and make a picture graph", ["number_sense.compare", "data.sort_classify"], "2", "math"),
  "data.bar_graph": node("data.bar_graph", "Bar graphs: how many more", ["data.picture_graph", "subtraction.within_20"], "2", "math"),

  // --- 4. Sunny Desert (Grade 2, Math) ---
  "geometry.shapes_2d": node("geometry.shapes_2d", "Name flat shapes any way round", ["number_sense.count"], "2", "math"),
  "geometry.attributes": node("geometry.attributes", "What makes a shape that shape", ["geometry.shapes_2d"], "2", "math"),
  "geometry.shapes_3d": node("geometry.shapes_3d", "Solid shapes and flat shapes", ["geometry.shapes_2d"], "2", "math"),
  "geometry.compose": node("geometry.compose", "Build shapes from shapes", ["geometry.attributes"], "2", "math"),
  "fractions.halves_quarters": node("fractions.halves_quarters", "Equal shares: halves and quarters", ["geometry.attributes", "number_sense.compare"], "2", "math", true),
  "fractions.thirds": node("fractions.thirds", "Thirds: more shares, smaller shares", ["fractions.halves_quarters"], "2", "math"),
  "geometry.rows_columns": node("geometry.rows_columns", "Rows and columns of squares", ["geometry.compose", "fluency.add_within_20"], "2", "math"),
  "geometry.quadrilaterals": node("geometry.quadrilaterals", "Sort shapes by sides and corners", ["geometry.attributes"], "2", "math"),

  // --- 5. Snowy Mountains (Grade 3, Math) ---
  "place_value.hundreds": node("place_value.hundreds", "Hundreds, tens and ones", ["place_value.two_digit"], "3", "math", true),
  "place_value.compare_three_digit": node("place_value.compare_three_digit", "Compare three-digit numbers", ["place_value.hundreds"], "3", "math"),
  "place_value.mental_ten_hundred": node("place_value.mental_ten_hundred", "10 or 100 more and less in your head", ["place_value.ten_more_less", "place_value.hundreds"], "3", "math"),
  "base_ten.add_100": node("base_ten.add_100", "Add within 100", ["place_value.two_digit", "fluency.add_within_20"], "3", "math"),
  "base_ten.add_100_regroup": node("base_ten.add_100_regroup", "Add within 100, making a new ten", ["base_ten.add_100"], "3", "math"),
  "base_ten.subtract_100": node("base_ten.subtract_100", "Subtract within 100", ["base_ten.add_100_regroup", "subtraction.within_20"], "3", "math", true),
  "base_ten.add_subtract_1000": node("base_ten.add_subtract_1000", "Add and subtract within 1000", ["base_ten.subtract_100", "place_value.hundreds"], "3", "math"),
  "money.coins": node("money.coins", "Coin names and values", ["skip_count.fives_tens"], "3", "math"),
  "money.amounts": node("money.amounts", "Count coins and notes", ["money.coins", "base_ten.add_100"], "3", "math"),
  "operations.two_step": node("operations.two_step", "Two-step story problems", ["base_ten.subtract_100", "operations.story_problems_20"], "3", "math"),

  // --- 6. Sunny Savanna (Grade 3–4, Math) ---
  "multiplication.odd_even": node("multiplication.odd_even", "Odd and even by pairing", ["fluency.add_within_20"], "3", "math"),
  "multiplication.arrays": node("multiplication.arrays", "Arrays and adding again and again", ["geometry.rows_columns", "multiplication.odd_even"], "3", "math"),
  "multiplication.equal_groups": node("multiplication.equal_groups", "Equal groups as times", ["multiplication.arrays", "skip_count.fives_tens"], "3", "math"),
  "multiplication.facts_2_5_10": node("multiplication.facts_2_5_10", "Times 2, 5 and 10", ["multiplication.equal_groups"], "3", "math"),
  "division.share_group": node("division.share_group", "Sharing and grouping", ["multiplication.equal_groups"], "4", "math"),
  "multiplication.facts_3_4_6": node("multiplication.facts_3_4_6", "Times 3, 4 and 6", ["multiplication.facts_2_5_10"], "4", "math"),
  "division.missing_factor": node("division.missing_factor", "Division as a missing factor", ["division.share_group", "multiplication.facts_2_5_10"], "4", "math"),
  "multiplication.distributive": node("multiplication.distributive", "Break a fact into easy facts", ["multiplication.arrays", "multiplication.facts_2_5_10"], "4", "math"),
  "multiplication.facts_7_8_9": node("multiplication.facts_7_8_9", "Times 7, 8 and 9", ["multiplication.facts_3_4_6", "multiplication.distributive"], "4", "math"),
  "multiplication.fluency_100": node("multiplication.fluency_100", "Know every product to 100", ["multiplication.facts_7_8_9", "division.missing_factor"], "4", "math", true),

  // --- 7. Polar Ice (Grade 4–5, Math) ---
  "fractions.unit": node("fractions.unit", "One part: a unit fraction", ["fractions.thirds", "division.share_group"], "4", "math"),
  "fractions.build": node("fractions.build", "Build a fraction from unit parts", ["fractions.unit"], "4", "math"),
  "fractions.number_line": node("fractions.number_line", "Fractions on the number line", ["fractions.build", "measurement.ruler"], "5", "math", true),
  "fractions.compare": node("fractions.compare", "Compare fractions", ["fractions.number_line"], "5", "math"),
  "fractions.equivalent": node("fractions.equivalent", "Fractions that are the same size", ["fractions.number_line"], "5", "math"),
  "fractions.whole_numbers": node("fractions.whole_numbers", "Fractions that make wholes", ["fractions.equivalent"], "5", "math"),
  "area.tile": node("area.tile", "Area with square tiles", ["geometry.rows_columns", "multiplication.arrays"], "4", "math"),
  "area.multiply": node("area.multiply", "Area as rows times columns", ["area.tile", "multiplication.facts_3_4_6"], "4", "math"),
  "area.perimeter": node("area.perimeter", "Around the edge, or inside", ["area.tile"], "4", "math"),

  // --- 8. Starlit Space (Grade 5, Math) ---
  "base_ten.round": node("base_ten.round", "Round to the nearest 10 and 100", ["base_ten.add_subtract_1000"], "5", "math"),
  "time.elapsed": node("time.elapsed", "How much time has passed", ["time.five_minutes", "base_ten.subtract_100"], "5", "math"),
  "data.line_plot": node("data.line_plot", "Line plots of measurements", ["data.bar_graph", "fractions.number_line"], "5", "math"),
  "operations.patterns": node("operations.patterns", "Number patterns and rules", ["multiplication.fluency_100"], "5", "math", true),

  // --- 9. Word Waterfall (PK–K, Reading) ---
  "reading.pa.rhyme": node("reading.pa.rhyme", "Hear and make rhymes", [], "PK", "reading"),
  "reading.pa.syllable": node("reading.pa.syllable", "Clap the beats in a word", ["reading.pa.rhyme"], "PK", "reading"),
  "reading.pa.blend": node("reading.pa.blend", "Blend a first sound and the rest", ["reading.pa.syllable"], "K", "reading"),
  "reading.pa.initial": node("reading.pa.initial", "Hear the first sound", ["reading.pa.syllable"], "K", "reading"),
  "reading.pa.final": node("reading.pa.final", "Hear the last sound", ["reading.pa.initial"], "K", "reading"),
  "reading.pa.medial": node("reading.pa.medial", "Hear the middle sound", ["reading.pa.final"], "K", "reading"),
  "reading.pa.segment": node("reading.pa.segment", "Say each sound in a word", ["reading.pa.medial", "reading.pa.blend"], "K", "reading", true),
  "reading.pa.substitute": node("reading.pa.substitute", "Swap a sound to make a new word", ["reading.pa.segment"], "K", "reading"),

  // --- 10. Alphabet Orchard (K–2, Reading) ---
  "reading.print.letters": node("reading.print.letters", "Name every letter, big and small", [], "K", "reading"),
  "reading.phon.letter_sound": node("reading.phon.letter_sound", "The sound each letter makes", ["reading.print.letters", "reading.pa.initial"], "K", "reading"),
  "reading.phon.cvc_build": node("reading.phon.cvc_build", "Build short words from letter sounds", ["reading.phon.letter_sound", "reading.pa.segment"], "1", "reading", true),
  "reading.phon.word_chain": node("reading.phon.word_chain", "Change one letter, read a new word", ["reading.phon.cvc_build", "reading.pa.substitute"], "1", "reading"),
  "reading.phon.vowels": node("reading.phon.vowels", "Long and short vowels", ["reading.phon.cvc_build"], "2", "reading"),
  "reading.phon.digraphs": node("reading.phon.digraphs", "Two letters, one sound", ["reading.phon.cvc_build"], "2", "reading"),

  // --- 11. Storybook Town (Grade 1–5, Reading) ---
  "reading.words.sight": node("reading.words.sight", "Know common words at a look", ["reading.print.letters"], "1", "reading"),
  "reading.words.decode": node("reading.words.decode", "Sound out and read new words", ["reading.phon.cvc_build", "reading.phon.digraphs"], "2", "reading", true),
  "reading.words.multisyllable": node("reading.words.multisyllable", "Read big words in parts", ["reading.words.decode", "reading.pa.syllable", "reading.phon.vowels"], "3", "reading"),
  "reading.text.sentences": node("reading.text.sentences", "Read a sentence and show what it says", ["reading.words.sight", "reading.phon.cvc_build"], "4", "reading"),
  "reading.text.fluency": node("reading.text.fluency", "Read again, smooth and clear", ["reading.text.sentences", "reading.words.decode"], "5", "reading"),

  // --- 12. Discovery Grove (K–3, Science) ---
  "science.life.needs": node("science.life.needs", "What plants and animals need", [], "K", "science", true),
  "science.life.habitats": node("science.life.habitats", "Animals live where their needs are met", ["science.life.needs"], "1", "science"),
  "science.life.diversity": node("science.life.diversity", "How many kinds live in a place", ["science.life.habitats", "data.sort_classify"], "1", "science"),
  "science.life.plant_growth": node("science.life.plant_growth", "Plants need water and light to grow", ["science.life.needs"], "2", "science"),
  "science.life.seeds_pollen": node("science.life.seeds_pollen", "Animals carry seeds and pollen", ["science.life.plant_growth"], "2", "science"),
  "science.life.parents_young": node("science.life.parents_young", "Babies are like their parents", ["science.life.needs"], "3", "science"),

  // --- 13. Tinker Canyon (Grade 1–4, Science) ---
  "science.phys.push_pull": node("science.phys.push_pull", "Pushes and pulls", [], "1", "science", true),
  "science.phys.ramps": node("science.phys.ramps", "Change a push to reach a target", ["science.phys.push_pull"], "1", "science"),
  "science.phys.sun_warmth": node("science.phys.sun_warmth", "Sunlight warms things; shade keeps them cool", [], "2", "science"),
  "science.phys.light": node("science.phys.light", "We see things when light is on them", [], "3", "science"),
  "science.phys.light_materials": node("science.phys.light_materials", "Light through glass, paper and wood", ["science.phys.light"], "3", "science"),
  "science.phys.sound": node("science.phys.sound", "Sound comes from things that shake", [], "3", "science"),
  "science.phys.signals": node("science.phys.signals", "Send a message with light or sound", ["science.phys.sound", "science.phys.light"], "3", "science"),
  "science.matter.properties": node("science.matter.properties", "Sort things by what they are made of", ["data.sort_classify"], "4", "science"),
  "science.matter.choose": node("science.matter.choose", "Pick the best material for a job", ["science.matter.properties"], "4", "science"),
  "science.matter.rebuild": node("science.matter.rebuild", "Take a thing apart and build a new one", ["science.matter.properties"], "4", "science"),
  "science.matter.heat_change": node("science.matter.heat_change", "Heating and cooling change things", ["science.phys.sun_warmth", "science.matter.properties"], "2", "science"),

  // --- 14. Rainy Wetlands (Grade 2–5, Science) ---
  "science.earth.weather": node("science.earth.weather", "Watch and count the weather", ["number_sense.count"], "2", "science", true),
  "science.space.sky_patterns": node("science.space.sky_patterns", "Patterns of the sun, moon and seasons", ["science.earth.weather"], "3", "science"),
  "science.earth.water_maps": node("science.earth.water_maps", "Maps of land and water", [], "4", "science"),
  "science.earth.erosion": node("science.earth.erosion", "Wind and water change the land", ["science.earth.water_maps"], "5", "science"),
};

export function prerequisitesOf(id: SkillId): SkillId[] {
  return SKILL_DAG[id]?.prerequisites ?? [];
}

export function isUnlocked(id: SkillId, masteredIds: ReadonlySet<SkillId>): boolean {
  return prerequisitesOf(id).every((p) => masteredIds.has(p));
}

export function hasCycle(dag: Record<SkillId, SkillNode>): boolean {
  const visiting = new Set<SkillId>();
  const done = new Set<SkillId>();

  function visit(id: SkillId): boolean {
    if (done.has(id)) return false;
    if (visiting.has(id)) return true;
    visiting.add(id);
    for (const pre of dag[id]?.prerequisites ?? []) {
      if (visit(pre)) return true;
    }
    visiting.delete(id);
    done.add(id);
    return false;
  }

  return Object.keys(dag).some((id) => visit(id));
}
