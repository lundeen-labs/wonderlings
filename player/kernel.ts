import type { SceneEvent } from "../interaction/scene";
import type { Activity, CpaLevel, HintHighlight } from "../core/types";
import { checkBalanceJudgment, checkBalanceNumeric, isBalanceTrueFalse } from "../core/balance";
import { addThreeTotal, barKey } from "../core/garden";
import { applyOp, nearlyEqual } from "../core/math";
import { expectedCounts } from "../core/treetops";
import { diagnose } from "./diagnose";

/**
 * What a child commits from a manipulative. Each renderer maps its interaction
 * to one of these shapes; `gradeAnswer` is the single source of truth for
 * correctness so renderers stay free of grading logic.
 */
export type Answer =
  | { kind: "count"; value: number }
  | { kind: "position"; value: number }
  | { kind: "choice"; value: "a" | "b" | "equal" | (string & {}) }
  | { kind: "compose"; tens: number; ones: number; hundreds?: number; tenths?: number; hundredths?: number }
  | { kind: "sequence"; value: string[] }
  | { kind: "sort"; bins: string[][]; counts: (number | null)[] }
  | { kind: "time"; hour: number; minute: number; elapsedMinutes?: number }
  | { kind: "fraction"; numerator: number; denominator: number }
  | { kind: "coords"; x: number; y: number; points?: { x: number; y: number }[] }
  | { kind: "text"; value: string }
  | { kind: "multiChoice"; values: string[] }
  | { kind: "simRun"; optionId: string; explainId: string };

export interface Grade {
  correct: boolean;
  /** Optional misconception id for diagnostic feedback (spec §8). */
  misconceptionTag?: string;
}

/** The single interface every activity renderer implements. */
export interface RendererProps {
  activity: Activity;
  reducedMotion: boolean;
  onAnswer: (answer: Answer) => void;
  cpaLevel?: CpaLevel;
  hintHighlight?: HintHighlight;
  calmMode?: boolean;
  celebrating?: boolean;
  onUntouchedDone?: () => void;
  onSceneEvent?: (ev: SceneEvent) => void;
  demonstrating?: boolean;
  bigCelebration?: boolean;
}

function norm(s: string): string {
  return s.trim().toLowerCase();
}

function matchSortedItems(
  bins: readonly string[],
  items: readonly { id: string; bin: string; word?: string; label?: string }[],
  answerBins: readonly (readonly string[])[],
): boolean {
  if (answerBins.length !== bins.length) return false;
  const byId = new Map(items.map((it) => [it.id, it.bin]));
  const totalPlaced = answerBins.reduce((sum, b) => sum + b.length, 0);
  if (totalPlaced !== items.length) return false;
  const seen = new Set<string>();
  for (let i = 0; i < bins.length; i++) {
    const binName = bins[i];
    for (const entry of answerBins[i]) {
      const targetBin = byId.get(entry) ?? items.find((it) => it.word === entry || it.label === entry)?.bin;
      if (targetBin !== binName) return false;
      if (byId.has(entry)) {
        if (seen.has(entry)) return false;
        seen.add(entry);
      }
    }
  }
  return true;
}

function pointKey(p: { x: number; y: number }): string {
  return `${p.x},${p.y}`;
}

/**
 * Grade a committed answer against an activity. Total over all 28 activity types —
 * adding a variant forces a case here (compile error otherwise).
 */
export function gradeAnswer(activity: Activity, answer: Answer): Grade {
  let correct: boolean;
  switch (activity.type) {
    case "ten_frame_build":
      correct = answer.kind === "count" && answer.value === activity.target;
      break;
    case "make_ten":
      correct = answer.kind === "count" && answer.value === 10 - activity.addend;
      break;
    case "compare_quantity": {
      const want = activity.a > activity.b ? "a" : activity.a < activity.b ? "b" : "equal";
      correct = answer.kind === "choice" && answer.value === want;
      break;
    }
    case "base_ten_compose": {
      if (answer.kind !== "compose") {
        correct = false;
        break;
      }
      const total =
        (answer.hundreds ?? 0) * 100 +
        answer.tens * 10 +
        answer.ones +
        (answer.tenths ?? 0) * 0.1 +
        (answer.hundredths ?? 0) * 0.01;
      correct = nearlyEqual(total, activity.value);
      break;
    }
    case "number_line_jump":
      correct = answer.kind === "position" && nearlyEqual(answer.value, activity.target);
      break;
    case "number_path":
      correct = answer.kind === "position" && answer.value === activity.target;
      break;
    case "fact_recall": {
      const [a, op, b] = activity.fact;
      correct = answer.kind === "count" && nearlyEqual(answer.value, applyOp(a, op, b));
      break;
    }
    case "balance_equation":
      if (isBalanceTrueFalse(activity)) {
        correct = answer.kind === "choice" && (answer.value === "true" || answer.value === "false") && checkBalanceJudgment(activity, answer.value === "true");
      } else {
        correct = answer.kind === "count" && checkBalanceNumeric(activity, answer.value);
      }
      break;
    case "bar_model": {
      const [p0, p1] = activity.parts;
      const expected =
        activity.unknown === "difference"
          ? Math.abs(p0 - p1)
          : activity.unknown === "larger"
            ? Math.max(p0, p1)
            : activity.unknown === "smaller"
              ? Math.min(p0, p1)
              : barKey(activity);
      correct = answer.kind === "count" && nearlyEqual(answer.value, expected);
      break;
    }
    case "add_three":
      correct = answer.kind === "count" && answer.value === addThreeTotal(activity);
      break;
    case "pattern_strip":
      correct =
        answer.kind === "sequence" &&
        answer.value.length === activity.answer.length &&
        answer.value.every((p, i) => p === activity.answer[i]);
      break;
    case "sort_bins": {
      const want = expectedCounts(activity);
      if (answer.kind !== "sort" || answer.bins.length !== activity.bins.length) {
        correct = false;
        break;
      }
      const placed = answer.bins.every((bin, i) => bin.every((p) => p === activity.bins[i]));
      const all =
        activity.mode === "match"
          ? answer.bins.every((bin) => bin.length === 1)
          : answer.bins.reduce((n, bin) => n + bin.length, 0) === activity.items.length;
      const counted = answer.counts.length === want.length && answer.counts.every((c, i) => c === want[i]);
      correct = placed && all && counted;
      break;
    }
    case "number_bond":
      correct = answer.kind === "count" && answer.value === (activity.missing === "whole" ? activity.whole : activity.parts[1]);
      break;
    case "quick_look":
      correct = answer.kind === "count" && answer.value === activity.count;
      break;
    case "clock_time":
      if (activity.mode === "elapsed") {
        correct =
          (answer.kind === "count" && answer.value === activity.elapsedMinutes) ||
          (answer.kind === "time" && answer.elapsedMinutes === activity.elapsedMinutes);
      } else {
        correct =
          answer.kind === "time" &&
          answer.hour % 12 === activity.hour % 12 &&
          answer.minute === activity.minute;
      }
      break;
    case "shape_forge":
      if (typeof activity.target === "number") {
        correct = answer.kind === "count" && answer.value === activity.target;
      } else if (answer.kind === "choice" || answer.kind === "text") {
        correct = norm(answer.value) === norm(activity.target);
      } else {
        correct = false;
      }
      break;
    case "array_grid": {
      const expected =
        activity.mode === "perimeter"
          ? 2 * (activity.rows + activity.cols)
          : activity.mode === "volume"
            ? activity.rows * activity.cols * (activity.layers ?? 1)
            : activity.rows * activity.cols;
      correct = answer.kind === "count" && answer.value === expected;
      break;
    }
    case "fraction_bar": {
      if (activity.mode === "compare") {
        const left = activity.numerator / activity.denominator;
        const right = (activity.otherNumerator ?? 0) / (activity.otherDenominator ?? 1);
        const want = nearlyEqual(left, right) ? "equal" : left > right ? "a" : "b";
        correct = answer.kind === "choice" && answer.value === want;
      } else if (answer.kind !== "fraction" || answer.denominator <= 0) {
        correct = false;
      } else if (activity.mode === "build") {
        correct = answer.numerator === activity.numerator && answer.denominator === activity.denominator;
      } else if (activity.mode === "equivalent") {
        correct = nearlyEqual(answer.numerator / answer.denominator, activity.numerator / activity.denominator);
      } else {
        const target = activity.numerator / activity.denominator + (activity.otherNumerator ?? 0) / (activity.otherDenominator ?? 1);
        correct = nearlyEqual(answer.numerator / answer.denominator, target);
      }
      break;
    }
    case "coin_tray":
      correct = answer.kind === "count" && answer.value === activity.targetCents;
      break;
    case "coordinate_grid":
      if (activity.mode === "line_plot" && activity.points && answer.kind === "coords" && answer.points) {
        const want = activity.points.map(pointKey).sort();
        const got = answer.points.map(pointKey).sort();
        correct = want.length === got.length && want.every((p, i) => p === got[i]);
      } else {
        correct = answer.kind === "coords" && nearlyEqual(answer.x, activity.targetX) && nearlyEqual(answer.y, activity.targetY);
      }
      break;
    case "rhyme_match":
      correct = (answer.kind === "choice" || answer.kind === "text") && answer.value === activity.answerId;
      break;
    case "syllable_drum":
      if (activity.mode === "clap") {
        correct = answer.kind === "count" && answer.value === activity.syllables.length;
      } else {
        correct =
          answer.kind === "sequence" &&
          answer.value.length === activity.syllables.length &&
          answer.value.every((s, i) => norm(s) === norm(activity.syllables[i]));
      }
      break;
    case "sound_sort":
      correct = answer.kind === "sort" && matchSortedItems(activity.bins, activity.items, answer.bins);
      break;
    case "sound_boxes":
      correct =
        (answer.kind === "sequence" &&
          answer.value.length === activity.phonemes.length &&
          answer.value.every((p, i) => norm(p) === norm(activity.phonemes[i]))) ||
        (answer.kind === "count" && answer.value === activity.phonemes.length);
      break;
    case "word_build":
      if (answer.kind === "text") {
        correct = norm(answer.value) === norm(activity.targetWord);
      } else if (answer.kind === "sequence") {
        correct = norm(answer.value.join("")) === norm(activity.targetWord);
      } else {
        correct = false;
      }
      break;
    case "sentence_build":
      if (activity.mode === "build" || !activity.answerId) {
        correct =
          answer.kind === "sequence" &&
          answer.value.length === activity.answerTokens.length &&
          answer.value.every((t, i) => t === activity.answerTokens[i]);
      } else {
        correct = answer.kind === "choice" && answer.value === activity.answerId;
      }
      break;
    case "science_lab":
      correct =
        answer.kind === "simRun" &&
        answer.optionId === activity.targetOptionId &&
        answer.explainId === activity.explainAnswerId;
      break;
    case "science_sort":
      correct = answer.kind === "sort" && matchSortedItems(activity.bins, activity.items, answer.bins);
      break;
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
  return correct ? { correct: true } : { correct: false, misconceptionTag: diagnose(activity, answer) };
}
