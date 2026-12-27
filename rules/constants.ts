/**
 * The one constants file for the level and practice rules (step 3 of the 2026-12-27 plan). Every number the
 * rules use lives here, with a tag and a reason that travel with it: `npm run godot:data` exports this object
 * to `godot/data/rules.json`, which Godot reads through `godot/scripts/rules/rules.gd`, so both engines play by
 * the same numbers. Tags: `E` research backs the idea, `O` our own starting number (to tune with real
 * children), `E+O` the idea is backed and the number is ours, `kept` a number the engine already had.
 *
 * This file imports nothing: `core/constants.ts` re-exports the names that lived there before, so no importer
 * had to change, and the foundation domain may read it (scripts/check-standards.mjs allows only this file).
 */

/** One rule: its value, where it comes from and why. */
export interface Rule<T> {
  value: T;
  tag: "E" | "O" | "E+O" | "kept";
  why: string;
}

const rule = <T>(value: T, tag: Rule<T>["tag"], why: string): Rule<T> => ({ value, tag, why });

/** Every rule, by name. Read the values through `R`. */
export const RULES = {
  LEVEL_NAMES: rule(
    ["K.0", "K.5", "1.0", "1.5", "2.0", "2.5", "3.0", "3.5", "4.0", "4.5", "5.0", "5.5"] as const,
    "O",
    "half-grade steps from the start of kindergarten to the second half of 5th grade; index 0..11, stored as text",
  ),
  LEVEL_STEP: rule(1, "O", "one index is half a grade"),
  LEVELS_PER_GRADE: rule(2, "O", "two levels per grade: x.0 plays the easier half of a skill's questions, x.5 the harder half"),
  NOT_SURE_GRADE: rule("1" as const, "O", "a grown-up who is not sure plays as 1st grade, like playedGrade"),
  WARMUP_QUESTIONS: rule(6, "O", "six warm-up questions per subject"),
  WARMUP_START_OFFSET: rule(-1, "O", "the warm-up starts half a grade below the grade picked"),
  WARMUP_STEP_BEFORE_TURN: rule(2, "O", "a whole grade per answer until the first change of direction"),
  WARMUP_STEP_AFTER_TURN: rule(1, "O", "half a grade per answer after the first change of direction"),
  WARMUP_CEILING_ABOVE_ITEMS: rule(1, "O", "the warm-up climbs at most half a grade above the hardest level it has questions at (or stays where it started, when that is higher)"),
  PLAY_START_OFFSET: rule(-1, "O", "play begins one half-grade notch easier than where the warm-up ended"),
  SUCCESS_BAND: rule({ min: 0.75, max: 0.85 } as const, "E+O", "items picked so a child gets about 4 in 5 right first try"),
  LEVEL_UP_RIGHT: rule(8, "O", "at least 8 first-try right answers since the last level change to move up"),
  LEVEL_UP_ACCURACY: rule(0.85, "O", "and at least 85% of them right"),
  LEVEL_DOWN_MISSES_IN_ROW: rule(2, "O", "two different questions missed in a row move down"),
  LEVEL_DOWN_ACCURACY: rule(0.6, "O", "or under 60% right once there are enough answers"),
  LEVEL_DOWN_AFTER: rule(6, "O", "the accuracy rule for moving down waits for 6 counted answers"),
  NEW_SKILL_WORKED_ROUNDS: rule(2, "E+O", "a new skill opens with a worked example and a near twin, twice; right examples only"),
  WORKED_EXAMPLE_THRESHOLD: rule(2, "E+O", "the second miss on a question shows a different, similar question worked step by step"),
  OFFER_AFTER_DIFFERENT_MISSES: rule(2, "O", "first-try misses on two different questions offer the picture version or the skill underneath"),
  UNDERNEATH_QUESTIONS: rule(3, "O", "taking the skill underneath plays up to 3 of its questions (as review), then back to the place's own work"),
  CPA_ORDER: rule(["concrete", "pictorial", "abstract"] as const, "E", "objects, then pictures, then numbers"),
  CPA_STEP_AFTER_RIGHT: rule(3, "O", "first-try right answers in a skill before the next stage of objects, pictures, numbers"),
  CPA_FALLBACK_MISSES: rule(2, "kept", "misses on one question before stepping one stage toward objects"),
  MIX_ALONE_QUESTIONS: rule(6, "E+O", "a new skill plays alone for its first 6 counted questions"),
  MIX_EVERY: rule(3, "O", "after that every 3rd practice question is a held look-alike"),
  MIX_LOOK_ALIKES: rule(
    [
      ["fluency.add_within_20", "subtraction.within_20"],
      ["subtraction.take_away_10", "subtraction.missing_addend"],
      ["area.multiply", "area.perimeter"],
      ["reading.phon.vowels", "reading.phon.vowel_r"],
      ["reading.phon.digraphs", "reading.phon.silent"],
    ] as const,
    "O",
    "pairs of skills that look alike and are worth telling apart once both are held; here so both engines mix the same pairs",
  ),
  MIX_NO_MIX_GROUPS: rule(
    {
      letter_sounds: ["reading.phon.letter_sound", "reading.phon.cvc_build", "reading.phon.vowels", "reading.phon.digraphs", "reading.phon.vowel_r", "reading.phon.silent"],
      words: ["reading.words.sight", "reading.words.decode", "reading.words.multisyllable", "reading.words.odd_2", "reading.words.two_meanings"],
    } as const,
    "E",
    "new letter sounds and new words are never mixed with each other while either is being learned",
  ),
  MASTERY_THRESHOLD: rule(0.95, "kept", "learned step one: chance known at or above 95%"),
  MASTERY_MIN_ITEMS: rule(4, "kept", "learned step one: 4 different questions right first try, one from the hardest third"),
  MASTERY_HARD_FROM: rule({ num: 2, den: 3 } as const, "kept", "the hard question of step one comes from the last third of the skill's questions (index from floor((n-1)*2/3))"),
  STEP_ONE_MARGIN: rule(0.01, "kept", "a skill short of its range (or just failed its check) is held this far under 95%"),
  CHECK_FIRST_DAYS: rule(7, "E+O", "the first check comes 7 days after step one"),
  CHECK_QUESTIONS: rule(3, "O", "the first check asks up to 3 questions"),
  CHECK_PASS: rule(2, "O", "2 right pass it, 2 wrong end it"),
  CHECK_SPOT_DAYS: rule([21, 56] as const, "E+O", "then one question at 21 days and one at 56 days"),
  REVIEW_WINDOW: rule(5, "O", "review share counted over windows of 5 questions"),
  REVIEW_MAX_IN_WINDOW: rule(1, "O", "at most 1 review or check in any 5"),
  IMPLICIT_REVIEW: rule("right-only" as const, "O", "a right answer on work that uses an older skill passes its due question; a miss there is not held against it"),
  PROBABLY_KNOWN_PKNOWN: rule(0.6, "kept", "skills below the warm-up's start are seeded at 60%, never marked held"),
  ANSWER_BY_TYPE: rule(
    {
      ten_frame_build: "build",
      number_line_jump: "build",
      make_ten: "build",
      base_ten_compose: "build",
      balance_equation: "build",
      compare_quantity: "pick",
      fact_recall: "build",
      number_path: "build",
      bar_model: "build",
      add_three: "build",
      pattern_strip: "build",
      sort_bins: "build",
      number_bond: "build",
      quick_look: "pick",
    } as const,
    "E+O",
    "how each kind of question is answered, by building or by picking; the true-or-false seesaw is picked",
  ),
  BUILD_MIN_SHARE: rule(0.5, "E+O", "at least half of the questions are answered by building, not picking"),
  BUILD_WINDOW: rule(10, "O", "the build share is counted over the last 10 questions"),
  BUILD_PICK_COST: rule(0.05, "O", "while building is short of half, a pick question costs this much more in the item choice"),
  LEVEL_COST_PER_HALF: rule(0.05, "O", "each half grade a question sits above the place's level costs this much in the item choice"),
  ROUND_MAX_MS: rule(60000, "E", "a practice round lasts about a minute, measured inside and never shown"),
  ROUND_MAX_QUESTIONS: rule(15, "O", "or 15 questions, whichever comes first"),
  ROUND_FACT_SHARE: rule(0.5, "O", "a skill practises facts when more than half of its questions are number-fact questions; a round asks only those"),
  ROUND_OFFER_AFTER: rule(4, "O", "a practice round is offered only after this many questions of the visit, so a visit opens on the place's own work"),
  THINK_EVERY: rule(5, "E+O", "about 1 question in 5 is a thinking question"),
  THINK_STEPS: rule(
    ["guess_first", "show_why", "compare_two", "change_one", "find_mistake"] as const,
    "E",
    "the five thinking steps, the same words in every land",
  ),
  THINK_FORMS: rule(
    { K: "tap_or_move", "1": "tap_or_move", "2": "pick_reason", "3": "pick_reason", "4": "build_reason", "5": "build_reason" } as const,
    "E+O",
    "K-1 answer by tapping or moving, 2-3 pick a reason, 4-5 build the reason",
  ),
  THINK_READ_ALOUD: rule(
    { K: "always", "1": "always", "2": "on_ask", "3": "on_ask", "4": "on_tap", "5": "on_tap" } as const,
    "E",
    "the place's animal reads the thinking line: K-1 always (pre-readers), 2-3 when the child asks to hear it, 4-5 voice on a tap",
  ),
  THINK_REASON_CHOICES: rule([2, 3] as const, "O", "2nd and 3rd grade pick from 2 or 3 reasons"),
  FIND_MISTAKE_GRADES: rule(["4", "5"] as const, "E+O", "find the mistake only in 4th and 5th grade, once the skill is held"),
  BKT_DEFAULTS: rule({ pInit: 0.2, pTransit: 0.15, pSlip: 0.1, pGuess: 0.2 } as const, "kept", "Bayesian Knowledge Tracing priors"),
  RECENT_ITEM_WINDOW: rule(6, "kept", "a question is not served again until 6 others have come between"),
  LEGACY_HALF_LIFE_DAYS: rule(14, "kept", "the retired forgetting half-life; only old saves' first check date reads it"),
  LEGACY_REVIEW_THRESHOLD: rule(0.8, "kept", "the retired review bar of the half-life; only old saves' first check date reads it"),
  DAY_MS: rule(86400000, "kept", "one day in milliseconds"),
  SIM: rule(
    {
      children: 2000,
      seed: 20261227,
      steepness: 1.2,
      spread: 1.5,
      settleWithin: 15,
      settleTolerance: 1,
      settleHold: 15,
      settleShare: 0.9,
      accWindow: 60,
      playQuestions: 80,
      notSureShare: 0.2,
      rightGradeShare: 0.6,
      lowGradeShare: 0.2,
      successAtLevel: 4,
      traces: 20,
      traceAnswers: 30,
      under70: 0.7,
      under70MaxShare: 0.1,
      warmupLevels: [0, 1, 2, 3],
      placeableGrades: 3,
      steepnessSweep: [1.0, 1.2, 1.4, 1.6],
      exactShareMin: 0.5,
    } as const,
    "O",
    "the simulated children: of K-2 children (the grades the math warm-up and content reach), 9 in 10 settle within 6 warm-up + 15 play questions across steepness 1.0-1.6, at most 1 in 10 under 70% first try (also K-5), at least half of play at the exact target",
  ),
} as const;

type Values<T> = { readonly [K in keyof T]: T[K] extends Rule<infer V> ? V : never };

function valuesOf<T extends Record<string, Rule<unknown>>>(rules: T): Values<T> {
  return Object.fromEntries(Object.entries(rules).map(([name, r]) => [name, r.value])) as Values<T>;
}

/** The values alone: `R.LEVEL_UP_RIGHT === 8`, typed. */
export const R = valuesOf(RULES);
