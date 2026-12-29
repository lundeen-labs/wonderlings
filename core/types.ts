/**
 * Shared foundation types for Wonderlings. Zero dependencies on other domains.
 * Extended Activity discriminated union lives in `core/activityTypes.ts` and
 * arithmetic primitives live in `core/math.ts`; both are re-exported here so
 * existing callers importing from `core/types` stay compatible.
 */

export type SkillId = string;
export type AudioRef = string;

/** PK–5 curriculum grade levels. */
export type GradeLevel = "PK" | "K" | "1" | "2" | "3" | "4" | "5";

/** Four-tier Concrete–Bridge–Pictorial–Abstract representation level. */
export type CpaLevel = "concrete" | "bridge" | "pictorial" | "abstract";

export type { Op, Expr } from "./math";
export type {
  Activity,
  ActivityBase,
  ActivityType,
  CoinKind,
  PatternMode,
  QuickLookArrangement,
  ScienceSimKind,
  ScienceSortDomain,
  TreetopPiece,
} from "./activityTypes";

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
 * The hint-ladder rung (spec §8). Four members, escalating from a gentle nudge
 * to a fully worked example; the first miss never reaches "worked".
 */
export type HintStep = "nudge" | "strategy" | "narrowed" | "worked";

/**
 * A declarative overlay directive a renderer may honor to draw attention to the
 * relevant part of its manipulative during a hint. Renderers branch on `kind`.
 */
export type HintHighlight =
  | { kind: "pulse-cells"; cells: number[] }
  | { kind: "pulse-ticks"; from: number; to: number }
  | { kind: "pulse-snap"; snapId: string };
