import type { Activity, Expr } from "../core/types";
import { evalExpr, opSymbol, type Op } from "../core/math";
import { balanceAnswerValue, balanceMissingSide } from "../core/balance";
import { addThreeTotal, barKey, barWhole } from "../core/garden";
import type { Answer } from "../player/kernel";
import type { ResolvedHint } from "../content/hintLibrary";

/**
 * The ABSTRACT CPA tier for spatial/numeric activities, as pure data: the number
 * sentence the child reads, and the {@link Answer} a typed number commits.
 */

export type SpatialActivity = Extract<
  Activity,
  {
    type:
      | "ten_frame_build"
      | "make_ten"
      | "number_line_jump"
      | "base_ten_compose"
      | "balance_equation"
      | "number_bond"
      | "number_path"
      | "bar_model"
      | "add_three"
      | "array_grid"
      | "coin_tray";
  }
>;

export type SentenceToken =
  | { kind: "number"; value: number }
  | { kind: "operator"; symbol: Op | "=" }
  | { kind: "unknown" };

export interface AbstractSentence {
  tokens: SentenceToken[];
  /** The most digits the answer can have (the pad stops accepting digits after this). */
  maxDigits: number;
}

const SPATIAL_TYPES: ReadonlySet<Activity["type"]> = new Set([
  "ten_frame_build",
  "make_ten",
  "number_line_jump",
  "base_ten_compose",
  "balance_equation",
  "number_path",
  "bar_model",
  "add_three",
  "number_bond",
  "array_grid",
  "coin_tray",
]);

export function isSpatialActivity(activity: Activity): activity is SpatialActivity {
  if (!SPATIAL_TYPES.has(activity.type)) return false;
  if (activity.type === "balance_equation" && activity.judge === true) return false;
  if (activity.type === "base_ten_compose" && activity.mode === "decimals") return false;
  if (activity.type === "number_line_jump" && (activity.unit === "fractions" || activity.unit === "decimals")) return false;
  return true;
}

/** Narrow to activities supported by the abstract numeric sentence pad. */
export function asSpatial(activity: Activity): SpatialActivity {
  if (!isSpatialActivity(activity)) {
    throw new Error(`AbstractPad received a ${activity.type} activity`);
  }
  return activity;
}

const num = (value: number): SentenceToken => ({ kind: "number", value });
const op = (symbol: Op | "="): SentenceToken => ({ kind: "operator", symbol });
const UNKNOWN: SentenceToken = { kind: "unknown" };

function exprTokens(e: Expr): SentenceToken[] {
  return typeof e === "number" ? [num(e)] : [num(e.left), op(e.op), num(e.right)];
}

/** The number sentence for an activity's abstract tier. */
export function abstractSentence(activity: Activity): AbstractSentence {
  const a = asSpatial(activity);
  switch (a.type) {
    case "ten_frame_build": {
      const t = a.target;
      const [x, y] = t <= 5 ? [t - 1, 1] : t <= 10 ? [5, t - 5] : [10, t - 10];
      return { tokens: [num(x), op("+"), num(y), op("="), UNKNOWN], maxDigits: 2 };
    }
    case "make_ten":
      return { tokens: [num(a.addend), op("+"), UNKNOWN, op("="), num(10)], maxDigits: 2 };
    case "number_line_jump": {
      const forward = a.target >= a.start;
      const distance = Math.abs(a.target - a.start);
      return {
        tokens: [num(a.start), op(forward ? "+" : "-"), num(distance), op("="), UNKNOWN],
        maxDigits: 2,
      };
    }
    case "base_ten_compose": {
      if (a.mode === "hundreds" || a.value >= 100) {
        const hundreds = Math.floor(a.value / 100);
        const rem = a.value % 100;
        const tens = Math.floor(rem / 10);
        const ones = rem % 10;
        return {
          tokens: [num(hundreds * 100), op("+"), num(tens * 10), op("+"), num(ones), op("="), UNKNOWN],
          maxDigits: 4,
        };
      }
      const tens = Math.floor(a.value / 10);
      const ones = a.value % 10;
      return { tokens: [num(tens * 10), op("+"), num(ones), op("="), UNKNOWN], maxDigits: 2 };
    }
    case "balance_equation": {
      const missing = balanceMissingSide(a);
      const left = missing === "left" ? [UNKNOWN] : exprTokens(a.left);
      const right = missing === "right" ? [UNKNOWN] : exprTokens(a.right);
      const ans = balanceAnswerValue(a);
      return { tokens: [...left, op("="), ...right], maxDigits: Math.abs(ans) >= 100 ? 3 : 2 };
    }
    case "number_path": {
      const forward = a.target >= a.start;
      return {
        tokens: [num(a.start), op(forward ? "+" : "-"), num(Math.abs(a.target - a.start)), op("="), UNKNOWN],
        maxDigits: 3,
      };
    }
    case "bar_model": {
      const [p, q] = a.parts;
      const w = barWhole(a);
      const box = (v: number, isUnknown: boolean) => (isUnknown ? UNKNOWN : num(v));
      if (a.unknown === "difference") {
        return { tokens: [num(Math.max(p, q)), op("-"), num(Math.min(p, q)), op("="), UNKNOWN], maxDigits: 3 };
      }
      if (a.unknown === "larger" || a.unknown === "smaller") {
        const diff = Math.abs(p - q);
        const baseVal = a.unknown === "larger" ? Math.min(p, q) : Math.max(p, q);
        return {
          tokens: [num(baseVal), op(a.unknown === "larger" ? "+" : "-"), num(diff), op("="), UNKNOWN],
          maxDigits: 3,
        };
      }
      if (a.action === "join") {
        return { tokens: [box(p, a.unknown === "start"), op("+"), box(q, a.unknown === "change"), op("="), box(w, a.unknown === "result")], maxDigits: 2 };
      }
      return { tokens: [box(w, a.unknown === "start"), op("-"), box(q, a.unknown === "change"), op("="), box(p, a.unknown === "result")], maxDigits: 2 };
    }
    case "add_three": {
      const [x, y, z] = a.addends;
      return { tokens: [num(x), op("+"), num(y), op("+"), num(z), op("="), UNKNOWN], maxDigits: 2 };
    }
    case "number_bond":
      return a.missing === "whole"
        ? { tokens: [num(a.parts[0]), op("+"), num(a.parts[1]), op("="), UNKNOWN], maxDigits: 2 }
        : { tokens: [num(a.parts[0]), op("+"), UNKNOWN, op("="), num(a.whole)], maxDigits: 2 };
    case "array_grid": {
      if (a.mode === "perimeter") {
        return { tokens: [num(a.rows + a.cols), op("*"), num(2), op("="), UNKNOWN], maxDigits: 3 };
      }
      if (a.mode === "volume") {
        return { tokens: [num(a.rows), op("*"), num(a.cols), op("*"), num(a.layers ?? 1), op("="), UNKNOWN], maxDigits: 3 };
      }
      return { tokens: [num(a.rows), op("*"), num(a.cols), op("="), UNKNOWN], maxDigits: 3 };
    }
    case "coin_tray": {
      if (a.mode === "change") {
        return { tokens: [num(a.paidCents ?? a.targetCents), op("-"), num(a.priceCents ?? 0), op("="), UNKNOWN], maxDigits: 4 };
      }
      return { tokens: [num(a.targetCents), op("="), UNKNOWN], maxDigits: 4 };
    }
    default: {
      const _exhaustive: never = a;
      return _exhaustive;
    }
  }
}

/** The Answer a typed number commits — the same shape the activity's scene derives. */
export function answerFromEntry(activity: Activity, value: number): Answer {
  const a = asSpatial(activity);
  switch (a.type) {
    case "ten_frame_build":
    case "make_ten":
    case "balance_equation":
    case "bar_model":
    case "add_three":
    case "number_bond":
    case "array_grid":
    case "coin_tray":
      return { kind: "count", value };
    case "number_line_jump":
    case "number_path":
      return { kind: "position", value };
    case "base_ten_compose": {
      if (a.mode === "hundreds" || value >= 100) {
        const hundreds = Math.floor(value / 100);
        const rem = value % 100;
        return { kind: "compose", hundreds, tens: Math.floor(rem / 10), ones: rem % 10 };
      }
      return { kind: "compose", tens: Math.floor(value / 10), ones: value % 10 };
    }
    default: {
      const _exhaustive: never = a;
      return _exhaustive;
    }
  }
}

/** The number that belongs in the box — the answer key `gradeAnswer` checks, as an entry. */
export function correctEntry(activity: Activity): number {
  const a = asSpatial(activity);
  switch (a.type) {
    case "ten_frame_build":
      return a.target;
    case "make_ten":
      return 10 - a.addend;
    case "number_line_jump":
    case "number_path":
      return a.target;
    case "base_ten_compose":
      return a.value;
    case "balance_equation":
      return evalExpr(a[balanceMissingSide(a)]);
    case "bar_model": {
      const [p0, p1] = a.parts;
      if (a.unknown === "difference") return Math.abs(p0 - p1);
      if (a.unknown === "larger") return Math.max(p0, p1);
      if (a.unknown === "smaller") return Math.min(p0, p1);
      return barKey(a);
    }
    case "add_three":
      return addThreeTotal(a);
    case "number_bond":
      return a.missing === "whole" ? a.whole : a.parts[1];
    case "array_grid":
      return a.mode === "perimeter"
        ? 2 * (a.rows + a.cols)
        : a.mode === "volume"
          ? a.rows * a.cols * (a.layers ?? 1)
          : a.rows * a.cols;
    case "coin_tray":
      return a.targetCents;
    default: {
      const _exhaustive: never = a;
      return _exhaustive;
    }
  }
}

function tokenSymbol(symbol: Op | "="): string {
  return symbol === "=" ? "=" : opSymbol(symbol);
}

function sentenceWith(sentence: AbstractSentence, box: string): string {
  return sentence.tokens
    .map((t) => (t.kind === "number" ? String(t.value) : t.kind === "operator" ? tokenSymbol(t.symbol) : box))
    .join(" ");
}

/** The sentence as text with the box filled by `value` ("6 + 4 = 10"); minus is "−". */
export function filledSentence(sentence: AbstractSentence, value: number): string {
  return sentenceWith(sentence, String(value));
}

/** The sentence as text with the box shown as "?" ("6 + ? = 10"); minus is "−". */
export function sentenceText(sentence: AbstractSentence): string {
  return sentenceWith(sentence, "?");
}

const SPOKEN_OP: Record<Op | "=", string> = {
  "+": "plus",
  "-": "minus",
  "*": "times",
  "/": "divided by",
  "=": "equals",
};

/** The sentence in words for a screen reader ("6 plus what number equals 10?"). */
export function spokenSentence(sentence: AbstractSentence, entry?: string): string {
  const words = sentence.tokens.map((t) =>
    t.kind === "number"
      ? String(t.value)
      : t.kind === "operator"
        ? SPOKEN_OP[t.symbol]
        : entry !== undefined && entry !== ""
          ? entry
          : "what number",
  );
  const text = words.join(" ");
  return entry !== undefined && entry !== "" ? text : `${text}?`;
}

function sentenceStrategy(sentence: AbstractSentence): string {
  const eq = sentence.tokens.findIndex((t) => t.kind === "operator" && t.symbol === "=");
  const sides = [sentence.tokens.slice(0, eq), sentence.tokens.slice(eq + 1)];
  if (sides.some((s) => s.some((t) => t.kind === "operator" && t.symbol === "*"))) {
    return "Think of equal groups and add them together.";
  }
  if (sides.some((s) => s.some((t) => t.kind === "operator" && t.symbol === "/"))) {
    return "Think about sharing equally into groups.";
  }
  if (sides.some((s) => s.length === 5)) {
    return "Look for two numbers that make ten. Add them first, then add the last one.";
  }
  const known = sides.find((s) => s.length === 3 && s.every((t) => t.kind !== "unknown"));
  if (known !== undefined) {
    const [a, o, b] = known;
    if (a.kind === "number" && o.kind === "operator" && b.kind === "number") {
      return `Start at ${a.value} and count ${o.symbol === "-" ? "back" : "on"} ${b.value}.`;
    }
  }
  const partial = sides.find((s) => s.length === 3);
  const other = sides.find((s) => s !== partial);
  if (partial !== undefined && other?.length === 1) {
    const [a, o, b] = partial;
    const [c] = other;
    const minus = o.kind === "operator" && o.symbol === "-";
    if (a.kind === "number" && c.kind === "number") {
      return minus
        ? `Start at ${a.value} and count back until you reach ${c.value}.`
        : `Start at ${a.value} and count on until you reach ${c.value}.`;
    }
    if (a.kind === "unknown" && b.kind === "number" && c.kind === "number") {
      return minus
        ? `Start at ${c.value} and count on ${b.value}.`
        : `Start at ${b.value} and count on until you reach ${c.value}.`;
    }
  }
  return "The equals sign means both sides are the same amount.";
}

/** The hint ladder's rung re-said about the sentence on the AbstractPad. */
export function abstractHint(activity: Activity, generated: ResolvedHint): ResolvedHint {
  const sentence = abstractSentence(activity);
  const text = sentenceText(sentence);
  const strategy = sentenceStrategy(sentence);
  const hint: ResolvedHint = { step: generated.step, icon: generated.icon, speech: "", caption: "" };
  if (generated.highlight !== undefined) hint.highlight = generated.highlight;
  switch (generated.step) {
    case "nudge":
      hint.speech = `Read the number sentence again. ${spokenSentence(sentence)}`;
      hint.caption = `Read it again: ${text} What number goes in the box?`;
      break;
    case "strategy":
      hint.speech = strategy;
      hint.caption = strategy;
      break;
    case "narrowed":
      hint.speech = `The glowing box is the number to find. ${strategy}`;
      hint.caption = `The glowing box is the number to find. ${strategy}`;
      break;
    case "worked": {
      const key = correctEntry(activity);
      const filled = filledSentence(sentence, key);
      hint.speech = `Watch: ${strategy} The box is ${key}. Now you try.`;
      hint.caption = `${filled}. Now you try!`;
      hint.workedExample = {
        steps: [`Read it: ${text}`, strategy, `So the box is ${key}: ${filled}.`, "Now you try."],
      };
      break;
    }
    default: {
      const _exhaustive: never = generated.step;
      return _exhaustive;
    }
  }
  return hint;
}
