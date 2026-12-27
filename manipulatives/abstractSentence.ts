import type { Activity, Expr } from "../core/types";
import { addThreeTotal, barKey, barWhole } from "../core/garden";
import { missingPart } from "../core/answerKey"; // the make-ten answer key, defined once
import { balanceKey, isJudgeItem } from "../content/balance";
import type { Answer } from "../player/kernel";
import type { ResolvedHint } from "../content/hintLibrary";

/**
 * The ABSTRACT CPA tier for the five spatial activities, as pure data: the number
 * sentence the child reads, and the {@link Answer} a typed number commits.
 *
 * The sentence always has exactly one unknown (drawn as a box) and the child
 * types the number that belongs in it. `answerFromEntry` turns that number into
 * EXACTLY the Answer shape the activity's concrete scene derives, so `gradeAnswer`,
 * `diagnose` and the hint ladder treat an abstract answer like any other:
 *
 *   ten_frame_build  "(t-1) + 1 = ?" (t ≤ 5), "5 + (t-5) = ?" (6–10),
 *                    "10 + (t-10) = ?" (teens)          → { count: n }
 *   make_ten         "addend + ? = 10"                  → { count: n }
 *   number_line_jump "start + d = ?" / "start - d = ?"  → { position: n }
 *   base_ten_compose "tens×10 + ones = ?" ("30 + 4")    → { compose: ⌊n/10⌋ tens, n mod 10 ones }
 *   balance_equation both sides, the box where the item puts it ("? + 3 = 5",
 *                    "3 + 5 = ? + 6", "2 + 3 = ?")      → { count: n }
 *   number_path      "start + d = ?" / "start - d = ?"  → { position: n } (d is 10 for ten more / less)
 *
 * A true/false balance item ("7 = 8 − 1") has no box, so it is not one of these: the child
 * answers it with true or false at every tier (`manipulatives/BalanceScale.tsx`).
 *
 * The ten-frame sentence anchors the target to 5 and 10 (the ten-frame's own two
 * landmarks), so the abstract item is still the ten-frame idea, written down.
 *
 * `abstractHint` re-says each hint rung about the sentence, because the generated
 * ladder talks about the board (cells, hops, rods), which the pad does not show.
 */

export type SpatialActivity = Extract<
  Activity,
  { type: "ten_frame_build" | "make_ten" | "number_line_jump" | "base_ten_compose" | "balance_equation" | "number_bond" | "number_path" | "bar_model" | "add_three" }
>;

export type SentenceToken =
  | { kind: "number"; value: number }
  | { kind: "operator"; symbol: "+" | "-" | "=" }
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
  "bar_model", // Coral Garden
  "add_three",
  "number_bond",
]);

export function isSpatialActivity(activity: Activity): activity is SpatialActivity {
  if (activity.type === "balance_equation" && isJudgeItem(activity)) return false; // true/false: no box to fill
  return SPATIAL_TYPES.has(activity.type);
}

/** Narrow to the five spatial activities (the only ones with an abstract sentence here). */
export function asSpatial(activity: Activity): SpatialActivity {
  if (!isSpatialActivity(activity)) {
    throw new Error(`AbstractPad received a ${activity.type} activity`);
  }
  return activity;
}

const num = (value: number): SentenceToken => ({ kind: "number", value });
const op = (symbol: "+" | "-" | "="): SentenceToken => ({ kind: "operator", symbol });
const UNKNOWN: SentenceToken = { kind: "unknown" };

function exprTokens(e: Expr): SentenceToken[] {
  return typeof e === "number" ? [num(e)] : [num(e.left), op(e.op), num(e.right)];
}

/** The missing side: the whole side is the box, or (`unknown`) one of its two numbers is. */
function boxedTokens(e: Expr, unknown: "left" | "right" | undefined): SentenceToken[] {
  if (unknown === undefined || typeof e === "number") return [UNKNOWN];
  return unknown === "left" ? [UNKNOWN, op(e.op), num(e.right)] : [num(e.left), op(e.op), UNKNOWN];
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
      const tens = Math.floor(a.value / 10);
      const ones = a.value % 10;
      return { tokens: [num(tens * 10), op("+"), num(ones), op("="), UNKNOWN], maxDigits: 2 };
    }
    case "balance_equation": {
      if (isJudgeItem(a)) throw new Error(`${a.id} is a true/false item: it has no box`);
      const left = a.missing === "left" ? boxedTokens(a.left, a.unknown) : exprTokens(a.left);
      const right = a.missing === "right" ? boxedTokens(a.right, a.unknown) : exprTokens(a.right);
      return { tokens: [...left, op("="), ...right], maxDigits: 2 };
    }
    case "number_path": {
      const forward = a.target >= a.start;
      // Up to 120, so the box takes three digits.
      return { tokens: [num(a.start), op(forward ? "+" : "-"), num(Math.abs(a.target - a.start)), op("="), UNKNOWN], maxDigits: 3 };
    }
    case "bar_model": {
      // The story's own sentence: join is a + b = c, leave is c - b = a, with the unknown boxed.
      const [p, q] = a.parts;
      const w = barWhole(a);
      const box = (v: number, isUnknown: boolean) => (isUnknown ? UNKNOWN : num(v));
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
      // Two parts make the whole: "3 + 2 = ?" for the whole, "3 + ? = 5" for a part.
      return a.missing === "whole"
        ? { tokens: [num(a.parts[0]), op("+"), num(a.parts[1]), op("="), UNKNOWN], maxDigits: 2 }
        : { tokens: [num(a.parts[0]), op("+"), UNKNOWN, op("="), num(a.whole)], maxDigits: 2 };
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
      return { kind: "count", value };
    case "number_line_jump":
    case "number_path":
      return { kind: "position", value };
    case "base_ten_compose":
      return { kind: "compose", tens: Math.floor(value / 10), ones: value % 10 };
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
      return missingPart(a); // the answer key, defined once (core/answerKey.ts)
    case "number_line_jump":
    case "number_path":
      return a.target;
    case "base_ten_compose":
      return a.value;
    case "balance_equation":
      return balanceKey(a);
    case "bar_model":
      return barKey(a);
    case "add_three":
      return addThreeTotal(a);
    case "number_bond":
      return a.missing === "whole" ? a.whole : a.parts[1];
    default: {
      const _exhaustive: never = a;
      return _exhaustive;
    }
  }
}

function sentenceWith(sentence: AbstractSentence, box: string): string {
  return sentence.tokens
    .map((t) => (t.kind === "number" ? String(t.value) : t.kind === "operator" ? (t.symbol === "-" ? "−" : t.symbol) : box))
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

const SPOKEN_OP: Record<"+" | "-" | "=", string> = { "+": "plus", "-": "minus", "=": "equals" };

/**
 * The sentence in words for a screen reader ("6 plus what number equals 10?").
 * With an `entry`, the unknown is read as the typed number instead.
 */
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

/**
 * How to work a sentence out, in counting words, without saying the answer:
 *   "a + b = ?" / "a − b = ?" (either side) → start at a and count on / back b;
 *   "a + ? = c", "? + b = c", "c = a + ?"   → start at the number you know and count on to c;
 *   "a + b = ? + d"                          → work out the full side first, then match it;
 *   "? = n" / "n = ?"                        → the equals sign means the same amount.
 */
function sentenceStrategy(sentence: AbstractSentence): string {
  const eq = sentence.tokens.findIndex((t) => t.kind === "operator" && t.symbol === "=");
  const sides = [sentence.tokens.slice(0, eq), sentence.tokens.slice(eq + 1)];
  if (sides.some((s) => s.length === 5)) return "Look for two numbers that make ten. Add them first, then add the last one."; // three addends
  const known = sides.find((s) => s.length === 3 && s.every((t) => t.kind !== "unknown"));
  const partial = sides.find((s) => s.length === 3 && s.some((t) => t.kind === "unknown"));
  if (partial !== undefined) {
    const other = sides.find((s) => s !== partial);
    const [a, o, b] = partial;
    const minus = o.kind === "operator" && o.symbol === "-";
    if (other?.length === 1 && other[0].kind === "number") {
      const c = other[0];
      if (a.kind === "number") {
        return minus
          ? `Start at ${a.value} and count back until you reach ${c.value}.` // c - ? = a (Coral Garden)
          : `Start at ${a.value} and count on until you reach ${c.value}.`; // a + ? = c, c = a + ?
      }
      if (b.kind === "number") {
        return minus
          ? `Start at ${c.value} and count on ${b.value}.` // ? - b = a: the start is a and b together
          : `Start at ${b.value} and count on until you reach ${c.value}.`; // ? + b = c, turned around
      }
    }
    if (known !== undefined) {
      const [a, o, b] = known;
      if (a.kind === "number" && o.kind === "operator" && b.kind === "number") {
        return `Work out ${a.value} ${o.symbol === "-" ? "minus" : "plus"} ${b.value} first. Then make the side with the box the same.`;
      }
    }
  }
  if (known !== undefined) {
    const [a, o, b] = known;
    if (a.kind === "number" && o.kind === "operator" && b.kind === "number") {
      return `Start at ${a.value} and count ${o.symbol === "-" ? "back" : "on"} ${b.value}.`;
    }
  }
  return "The equals sign means both sides are the same amount.";
}

/**
 * The hint ladder's rung for the ABSTRACT tier. The generated ladder (and the
 * misconception corrections) talk about the board — cells, hops, rods, the scale —
 * which is not on screen when the child is answering a sentence on the pad, so here
 * the same rung is re-said about the sentence. The rung, its icon and its highlight
 * (which rings the box on the pad) are kept; only the words change, and as in the
 * generated ladder only the `worked` rung says the answer.
 */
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
