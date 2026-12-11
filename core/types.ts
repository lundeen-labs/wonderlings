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
}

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
  | (ActivityBase & { type: "fact_recall"; fact: [number, Op, number] });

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

