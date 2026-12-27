export type SkillId = string;
export type Op = "+" | "-";
export type AudioRef = string;
export type CpaLevel = "concrete" | "pictorial" | "abstract";

export type Expr = number | { left: number; op: Op; right: number };

export interface ActivityBase {
  id: string;
  skills: SkillId[];
  cpa: CpaLevel;
  promptAudio: AudioRef;
  misconceptionTags?: string[];
  /**
   * The story place an item is played in when it lives outside the Jungle (a place id from
   * `story/lands.ts`, e.g. "shell_beach"). It picks the guide, the board, the pieces and the copy.
   * Absent on every Jungle item, whose place follows from its skills (`game/guides.ts` `regionOf`).
   */
  place?: string;
}

/**
 * A Toucan Treetops piece (Palette's patterns and fruit). Each one differs from every other by its
 * SHAPE as well as its Okabe-Ito colour, so a pattern never rests on colour alone: a long feather, a
 * round berry cluster, a five-petal flower, a pointed leaf and an oval mango (`game/treetops.tsx`).
 */
export type TreetopPiece = "feather" | "berry" | "flower" | "leaf" | "mango";

/**
 * How a pattern strip is played: copy the whole pattern under the model (`copy`), put the next
 * pieces after it (`extend`), build the part that repeats (`unit`), or continue a pattern that grows
 * by one piece each time (`grow`, readiness for skip counting, 2.NBT.2).
 */
export type PatternMode = "copy" | "extend" | "unit" | "grow";

export type Activity =
  // `layout: "chain"` is Barrel of Monkeys in Banana Grove: the ten-frame stood on its side, two
  // chains of five monkeys hooked arm to arm from a branch (the same 5-and-5 structure, same grading).
  | (ActivityBase & { type: "ten_frame_build"; target: number; frames: 1 | 2; layout?: "chain" })
  | (ActivityBase & { type: "number_line_jump"; start: number; target: number; step?: number })
  | (ActivityBase & { type: "make_ten"; addend: number })
  | (ActivityBase & { type: "base_ten_compose"; value: number })
  // Seesaw River. `missing` is the pan the child loads, or "neither": both pans are already loaded and the
  // child says whether the seesaw stays level, i.e. whether the equation is true (1.OA.D.7). `unknown`, on a
  // missing pan written as `a + b`, names which of its two numbers is the box: the other number already sits
  // on that pan as fixed stones, so the box can stand in any place (1.OA.D.8). Without it the whole pan is the box.
  | (ActivityBase & {
      type: "balance_equation";
      left: Expr;
      right: Expr;
      missing: "left" | "right" | "neither";
      unknown?: "left" | "right";
    })
  | (ActivityBase & { type: "compare_quantity"; a: number; b: number })
  | (ActivityBase & { type: "fact_recall"; fact: [number, Op, number] })
  // Octopus Cave's pearl path to 120, in rows of ten (a hundred-chart window): from `start`, find
  // `target` by moving pearl by pearl (`step: 1`, counting on or back) or string by string (`step: 10`:
  // ten more or ten less is the pearl straight below or above). Numbers run 1..120.
  | (ActivityBase & { type: "number_path"; start: number; target: number; step: 1 | 10 })
  // Coral Garden (Clementine): a part-part-whole story problem within 20 (CCSS 1.OA.1). `parts[0]` is
  // the school that was there first (join) or stayed (leave); `parts[1]` the fish that joined or left.
  // The whole is their sum. `unknown` is the story's unknown: the result, the change or the start.
  | (ActivityBase & { type: "bar_model"; parts: [number, number]; action: "join" | "leave"; unknown: "result" | "change" | "start" })
  // Coral Garden: three schools of fish to add (1.OA.2), solved by making a ten first (1.OA.3).
  | (ActivityBase & { type: "add_three"; addends: [number, number, number] })
  // Toucan Treetops. `shown` is the pattern Palette paints (the model row, or the start of the strip);
  // `answer` is what the empty nests must hold, in order; `unit` is the part that repeats (for `grow`,
  // the two pieces whose second one grows by one each time).
  | (ActivityBase & { type: "pattern_strip"; mode: PatternMode; unit: TreetopPiece[]; shown: TreetopPiece[]; answer: TreetopPiece[] })
  // `sort`: every item into the basket of its kind, then how many in each basket (K.MD.3).
  // `match`: one item into each chick's nest (one-to-one, K.CC.4a), then how many were given.
  // `bins[i]` is the kind bin i takes (every nest of a match takes the same kind).
  | (ActivityBase & { type: "sort_bins"; mode: "sort" | "match"; items: TreetopPiece[]; bins: TreetopPiece[] })
  // A number bond (Hammock Hollow): two parts make a whole. `missing: "whole"` asks for the whole from
  // both parts (putting together); `missing: "part"` shows the whole and `parts[0]` and asks for `parts[1]`.
  | (ActivityBase & { type: "number_bond"; whole: number; parts: [number, number]; missing: "whole" | "part" })
  // A quick look (Jaguar Rocks): `count` things in an open arrangement, never flashed or hidden; the
  // child taps the matching number card. `groups` are the parts the eye sees (5 on a die is 4 and 1).
  | (ActivityBase & { type: "quick_look"; count: number; arrangement: QuickLookArrangement; groups: number[] });

/** How a quick look's things are laid out: a die face, a ten-frame, two hands, a domino, or a small scatter. */
export type QuickLookArrangement = "dice" | "ten_frame" | "fingers" | "domino" | "scatter";

export type ActivityType = Activity["type"];

/**
 * One graded interaction, appended to the on-device response log. This is the
 * raw trace the continuous-learning engine learns from — the substrate for
 * spaced review and online difficulty/ability calibration. COPPA-clean by
 * construction: only an activity id, the skills it exercised, the boolean
 * outcome, the model's predicted success, and a timestamp — no PII, no device id.
 */
export interface Attempt {
  activityId: string;
  skills: SkillId[];
  correct: boolean;
  /** P(success) the selector predicted for this item at serve time, in [0,1]. */
  predicted: number;
  ts: number;
  /** The strategy tag the board derived from the child's moves ("made-ten-first"), when it derives one (mastery/strategy.ts). A tag, never a recording. */
  strategy?: string;
  /** What the question was (step 3, IndexedDB v5): what it feeds is one table, `rules/kinds.ts`. Absent on older rows = practice. */
  kind?: AttemptKind;
}

/** What a served question was, as logged (step 3): practice, review, check, near twin, thinking, round or warm-up. */
export type AttemptKind = "practice" | "review" | "check" | "twin" | "thinking" | "round" | "warmup";

/** Where a skill is on the way to learned for good (step 3, `rules/checks.ts`). */
export type CheckStage = "learning" | "check3" | "spot21" | "spot56" | "kept" | "probably";

/** One skill's check row (the `checks` store, IndexedDB v5; rules in `rules/checks.ts`). */
export interface CheckRow {
  skill: SkillId;
  stage: CheckStage;
  dueAt: number | null; // epoch ms the next check question is due; null = nothing scheduled
  right: number; // right answers in the current 3-question check
  wrong: number; // wrong answers in the current 3-question check
  heldAt?: number; // when step one was reached
  everHeld: boolean; // once held, later skills stay unlocked even if a check fails
  from?: "legacy" | "warmup"; // made from an old save, or by the warm-up
  failedAt?: number; // when its 3-question check last failed: step one needs fresh right answers after this
}

/**
 * The hint-ladder rung (spec §8). Canonical home — `player/lifecycle.ts` and
 * `content/hintLibrary.ts` declare structurally identical aliases that a later
 * integration step reconciles to import from here. Four members, escalating from
 * a gentle nudge to a fully worked example; the first miss never reaches "worked".
 */
export type HintStep = "nudge" | "strategy" | "narrowed" | "worked";

/**
 * A declarative overlay directive a renderer may honor to draw attention to the
 * relevant part of its manipulative during a hint. Canonical home (mirrors the
 * alias in `content/hintLibrary.ts`). Renderers branch on `kind`.
 */
export type HintHighlight =
  | { kind: "pulse-cells"; cells: number[] }
  | { kind: "pulse-ticks"; from: number; to: number }
  | { kind: "pulse-snap"; snapId: string };

