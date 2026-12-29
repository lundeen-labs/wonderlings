/**
 * Complete discriminated union of all 28 activity types across Math (14 existing + 6 new),
 * Reading (6 new, zero microphone), and Science (2 new inquiry types).
 * Re-exported from `core/types.ts` to keep both modules concise and single-responsibility.
 */

import type { Expr, Op } from "./math";
import type { AudioRef, CpaLevel, GradeLevel, SkillId } from "./types";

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
  /** Optional difficulty rung inside the skill ladder. */
  rung?: number;
  /** Optional authored grade level (PK–5). */
  grade?: GradeLevel;
  /** Optional generator variant discriminator for repeatable pools. */
  variant?: string;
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

/** How a quick look's things are laid out: a die face, a ten-frame, two hands, a domino, or a small scatter. */
export type QuickLookArrangement = "dice" | "ten_frame" | "fingers" | "domino" | "scatter";

export type CoinKind = "penny" | "nickel" | "dime" | "quarter" | "dollar";

export type ScienceSimKind =
  | "push_pull"
  | "ramp_target"
  | "sun_shade"
  | "heat_change"
  | "light_beam"
  | "sound_signal"
  | "plant_needs"
  | "fair_plant_test"
  | "weather_forecast"
  | "sky_cycle"
  | "erosion_defense";

export type ScienceSortDomain =
  | "habitats"
  | "traits"
  | "materials"
  | "matter_states"
  | "landforms"
  | "water_cycle";

export type Activity =
  // --- Existing 14 Math Activity Types ---
  | (ActivityBase & { type: "ten_frame_build"; target: number; frames: 1 | 2; layout?: "chain" })
  | (ActivityBase & {
      type: "number_line_jump";
      start: number;
      target: number;
      step?: number;
      max?: number;
      unit?: "ones" | "fractions" | "decimals" | "length";
      denominator?: number;
    })
  | (ActivityBase & { type: "make_ten"; addend: number })
  | (ActivityBase & {
      type: "base_ten_compose";
      value: number;
      mode?: "tens_ones" | "hundreds" | "decimals";
    })
  | (ActivityBase & {
      type: "balance_equation";
      left: Expr;
      right: Expr;
      missing: "left" | "right";
      judge?: boolean;
      leftMissing?: boolean;
      rightMissing?: boolean;
    })
  | (ActivityBase & {
      type: "compare_quantity";
      a: number;
      b: number;
      aLabel?: string;
      bLabel?: string;
      mode?: "objects" | "numerals";
    })
  | (ActivityBase & { type: "fact_recall"; fact: [number, Op, number] })
  | (ActivityBase & { type: "number_path"; start: number; target: number; step: 1 | 10 })
  | (ActivityBase & {
      type: "bar_model";
      parts: [number, number];
      action: "join" | "leave";
      unknown: "result" | "change" | "start" | "difference" | "larger" | "smaller";
    })
  | (ActivityBase & { type: "add_three"; addends: [number, number, number] })
  | (ActivityBase & {
      type: "pattern_strip";
      mode: PatternMode;
      unit: TreetopPiece[];
      shown: TreetopPiece[];
      answer: TreetopPiece[];
      rule?: string;
    })
  | (ActivityBase & { type: "sort_bins"; mode: "sort" | "match"; items: TreetopPiece[]; bins: TreetopPiece[] })
  | (ActivityBase & { type: "number_bond"; whole: number; parts: [number, number]; missing: "whole" | "part" })
  | (ActivityBase & { type: "quick_look"; count: number; arrangement: QuickLookArrangement; groups: number[] })
  // --- 6 New Math Activity Types ---
  | (ActivityBase & {
      type: "clock_time";
      hour: number;
      minute: number;
      mode: "read" | "set" | "elapsed";
      endHour?: number;
      endMinute?: number;
      elapsedMinutes?: number;
      stepMinutes?: 1 | 5 | 30 | 60;
    })
  | (ActivityBase & {
      type: "shape_forge";
      mode: "identify" | "sides" | "corners" | "dimension" | "classify";
      shapes: string[];
      target: string | number;
      promptHint?: string;
    })
  | (ActivityBase & {
      type: "array_grid";
      rows: number;
      cols: number;
      layers?: number;
      mode: "array" | "area" | "perimeter" | "distributive" | "volume";
    })
  | (ActivityBase & {
      type: "fraction_bar";
      mode: "build" | "compare" | "equivalent" | "add_unlike";
      numerator: number;
      denominator: number;
      otherNumerator?: number;
      otherDenominator?: number;
    })
  | (ActivityBase & {
      type: "coin_tray";
      targetCents: number;
      mode: "make" | "change";
      paidCents?: number;
      priceCents?: number;
      allowed?: CoinKind[];
    })
  | (ActivityBase & {
      type: "coordinate_grid";
      mode: "plot" | "read" | "line_plot";
      gridMax: number;
      targetX: number;
      targetY: number;
      points?: { x: number; y: number }[];
    })
  // --- 6 New Reading Activity Types (Zero Microphone) ---
  | (ActivityBase & {
      type: "rhyme_match";
      mode: "rhyme" | "letter" | "sight" | "decode";
      cue: string;
      cueWord?: string;
      choices: { id: string; label: string; word?: string; symbol?: string }[];
      answerId: string;
    })
  | (ActivityBase & {
      type: "syllable_drum";
      mode: "clap" | "split";
      word: string;
      syllables: string[];
      choices?: string[][];
    })
  | (ActivityBase & {
      type: "sound_sort";
      mode: "initial" | "final" | "medial" | "digraph";
      bins: string[];
      items: { id: string; word: string; bin: string }[];
    })
  | (ActivityBase & {
      type: "sound_boxes";
      word: string;
      phonemes: string[];
      boxCount: number;
    })
  | (ActivityBase & {
      type: "word_build";
      mode: "blend" | "swap" | "cvc" | "chain" | "vowel";
      targetWord: string;
      tiles: string[];
      startWord?: string;
      cue?: string;
    })
  | (ActivityBase & {
      type: "sentence_build";
      mode: "build" | "grammar" | "comprehend";
      passage?: string;
      question?: string;
      tokens: string[];
      answerTokens: string[];
      choices?: { id: string; label: string }[];
      answerId?: string;
    })
  // --- 2 New Science Inquiry Activity Types ---
  | (ActivityBase & {
      type: "science_lab";
      sim: ScienceSimKind;
      controlLabel: string;
      options: { id: string; label: string; effect: string }[];
      targetOptionId: string;
      predictQuestion: string;
      observeFact: string;
      explainOptions: { id: string; label: string }[];
      explainAnswerId: string;
    })
  | (ActivityBase & {
      type: "science_sort";
      domain: ScienceSortDomain;
      bins: string[];
      items: { id: string; label: string; testNote?: string; bin: string }[];
    });

export type ActivityType = Activity["type"];
