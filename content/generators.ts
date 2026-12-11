import type { Activity, CpaLevel, Expr, SkillId } from "../core/types";
import { PRODUCIBLE_TAGS } from "../player/diagnose";

export function makeTenItems(): Activity[] {
  const items: Activity[] = [];
  for (let addend = 1; addend <= 9; addend++) {
    items.push({
      id: `make_ten:${addend}`,
      type: "make_ten",
      addend,
      skills: ["fluency.make_ten"],
      cpa: "concrete",
      promptAudio: `make_ten.${addend}`,
      misconceptionTags: PRODUCIBLE_TAGS.make_ten,
    });
  }
  return items;
}

export function tenFrameBuildItems(): Activity[] {
  const items: Activity[] = [];
  for (let target = 1; target <= 20; target++) {
    items.push({
      id: `ten_frame_build:${target}`,
      type: "ten_frame_build",
      target,
      frames: target > 10 ? 2 : 1,
      // Building small quantities is the root counting skill; 6-10 is cardinality;
      // >10 seeds teen place value. The root must carry content or a brand-new
      // learner has nothing unlocked to start on.
      skills: target <= 5 ? ["number_sense.count"] : target <= 10 ? ["number_sense.cardinality"] : ["place_value.teen"],
      cpa: "concrete",
      promptAudio: `build.${target}`,
      misconceptionTags: PRODUCIBLE_TAGS.ten_frame_build,
    });
    // Barrel of Monkeys, beside the banana basket at the same size: the same count, built as two
    // chains of five monkeys hooked from a branch (Banana Grove's own game).
    if (target >= 3 && target <= 10) {
      items.push({
        id: `ten_frame_build:chain-${target}`,
        type: "ten_frame_build",
        target,
        frames: 1,
        layout: "chain",
        skills: target <= 5 ? ["number_sense.count"] : ["number_sense.cardinality"],
        cpa: "concrete",
        promptAudio: `chain.${target}`,
        misconceptionTags: PRODUCIBLE_TAGS.ten_frame_build,
      });
    }
  }
  return items;
}

export function factRecallItems(): Activity[] {
  const items: Activity[] = [];
  // 1. Addition facts within 20, easiest first (the order the skill's ladder climbs): sums to 10,
  // then the zero facts (nothing to count on), then sums past 10. Sums to 10 start pictorial (the
  // fact drawn as dots to count) and fade to the bare equation as the skill grows.
  const additions: [number, number][] = [];
  for (let a = 0; a <= 10; a++) for (let b = 0; b <= 10; b++) additions.push([a, b]);
  const rank = ([a, b]: [number, number]) => (a + b > 10 ? 2 : a === 0 || b === 0 ? 1 : 0);
  additions.sort((x, y) => rank(x) - rank(y) || x[0] + x[1] - (y[0] + y[1]) || x[0] - y[0]);
  for (const [a, b] of additions) {
    items.push({
      id: `fact:${a}+${b}`,
      type: "fact_recall",
      fact: [a, "+", b],
      skills: ["fluency.add_within_20"],
      cpa: a + b <= 10 && a > 0 && b > 0 ? "pictorial" : "abstract",
      promptAudio: `fact.${a}.add.${b}`,
      misconceptionTags: PRODUCIBLE_TAGS.fact_recall,
    });
  }
  // 2. Subtraction facts within 20. They are Kelp Forest's (Coral Reef, `subtraction.within_20`), not Lily
  // Pond's, which keeps addition facts only (docs/curriculum/land-alignment.md). Their skill is charted, not
  // live, so `content/index.ts` holds them out of the served pool until the Reef opens.
  for (let a = 0; a <= 20; a++) {
    for (let b = 0; b <= 10; b++) {
      if (a - b < 0) continue;
      items.push({
        id: `fact:${a}-${b}`,
        type: "fact_recall",
        fact: [a, "-", b],
        skills: ["subtraction.within_20"],
        cpa: "abstract",
        promptAudio: `fact.${a}.sub.${b}`,
        misconceptionTags: PRODUCIBLE_TAGS.fact_recall,
      });
    }
  }
  return items;
}

export function baseTenItems(): Activity[] {
  const items: Activity[] = [];
  for (let value = 11; value <= 99; value++) {
    items.push({
      id: `base_ten:${value}`,
      type: "base_ten_compose",
      value,
      skills: ["place_value.two_digit"],
      cpa: "concrete",
      promptAudio: `compose.${value}`,
      misconceptionTags: PRODUCIBLE_TAGS.base_ten_compose,
    });
  }
  return items;
}

/**
 * Banana Grove's number line. Counting hops from 0 to n are counting (`number_sense.count`); a hop of
 * exactly one, on or back, from every start in 0-10 is "one more, one less" (`number_sense.one_more_less`,
 * K.CC.B.4c), told in counting words on Beaker's vines. Hops of 2 or more within 10 are adding to and
 * taking from (K.OA.A.1), Hammock Hollow's `operations.join_separate_10`: they keep their ids and copy but
 * are held out of the served pool (`content/index.ts`) until Hammock Hollow opens. (0 to 1 is the first
 * counting hop, so one more starts at 1.)
 */
export function numberLineJumpItems(): Activity[] {
  const items: Activity[] = [];
  const hop = (start: number, target: number, skill: SkillId, cpa: CpaLevel): Activity => ({
    id: `number_line_jump:${start}-${target}`,
    type: "number_line_jump",
    start,
    target,
    step: target - start,
    skills: [skill],
    cpa,
    promptAudio: `jump.${start}.${target}`,
    misconceptionTags: PRODUCIBLE_TAGS.number_line_jump,
  });
  // 1. Counting hops from 0. CPA starts concrete: the first, shortest hops are with Beaker on the vines.
  for (let target = 1; target <= 10; target++) items.push(hop(0, target, "number_sense.count", target <= 5 ? "concrete" : "pictorial"));
  // 2. One more, from every start 1-9 (ids kept from the old hops of one).
  for (let start = 1; start <= 9; start++) items.push(hop(start, start + 1, "number_sense.one_more_less", "pictorial"));
  // 3. One less, from every start 10 down to 1.
  for (let start = 10; start >= 1; start--) items.push(hop(start, start - 1, "number_sense.one_more_less", "pictorial"));
  // 4. Adding to: hops of 2-5 on from 1-5 (Hammock Hollow, waiting).
  for (let start = 1; start <= 5; start++) {
    for (let jump = 2; jump <= 5; jump++) items.push(hop(start, start + jump, "operations.join_separate_10", "pictorial"));
  }
  // 5. Taking from: hops of 2-4 back from 5-10 (Hammock Hollow, waiting).
  for (let start = 5; start <= 10; start++) {
    for (let jump = 2; jump <= 4; jump++) items.push(hop(start, start - jump, "operations.join_separate_10", "pictorial"));
  }
  return items;
}

/**
 * Leap Frog at Lily Pond: Rhythm starts on a lily pad and leaps on past 10, counting on across the
 * ten (start 5 to 9, totals 11 to 17), the bridge-through-ten strategy for adding within 20.
 */
export function leapFrogItems(): Activity[] {
  const items: Activity[] = [];
  for (let start = 5; start <= 9; start++) {
    for (let step = 3; step <= 8; step++) {
      const target = start + step;
      if (target <= 10 || target > 17) continue;
      items.push({
        id: `number_line_jump:leap-${start}-${target}`,
        type: "number_line_jump",
        start,
        target,
        step,
        skills: ["fluency.add_within_20"],
        cpa: target <= 13 ? "concrete" : "pictorial",
        promptAudio: `leap.${start}.${target}`,
        misconceptionTags: PRODUCIBLE_TAGS.number_line_jump,
      });
    }
  }
  return items;
}

export function compareQuantityItems(): Activity[] {
  const items: Activity[] = [];
  const seen = new Set<string>();
  // Spread of pairs in 0..10: clear differences (±3), close calls (±1), and
  // equalities (0). Curated rather than the full 121-pair cross product so the
  // pool stays a manageable, varied set for the [0.75,0.85] selector band.
  for (let a = 1; a <= 9; a++) {
    for (const delta of [-3, -1, 0, 1, 3]) {
      const b = a + delta;
      if (b < 0 || b > 10) continue;
      const id = `compare:${a}v${b}`;
      if (seen.has(id)) continue;
      seen.add(id);
      items.push({
        id,
        type: "compare_quantity",
        a,
        b,
        skills: ["number_sense.compare"],
        cpa: "concrete",
        promptAudio: `compare.${a}.${b}`,
        misconceptionTags: PRODUCIBLE_TAGS.compare_quantity,
      });
    }
  }
  return items;
}

/** A side of an equation as an id fragment: "7", "8-1". */
function exprId(e: Expr): string {
  return typeof e === "number" ? String(e) : `${e.left}${e.op}${e.right}`;
}

/**
 * A true/false equation on the seesaw ("7 = 8 − 1"): both pans loaded, the child says if it stays level.
 * Authored concrete (the log seesaw); the progression policy lifts it at most to the drawing. The written
 * sentence, with its = sign, is shown above the seesaw at every tier (`manipulatives/BalanceScale.tsx`
 * JudgeBoard), so the child always reads the equation they judge (1.OA.D.7 is about the symbol).
 */
function judgeItem(left: Expr, right: Expr): Activity {
  return {
    id: `balance:tf:${exprId(left)}=${exprId(right)}`,
    type: "balance_equation",
    left,
    right,
    missing: "neither",
    skills: ["equality.relation"],
    cpa: "concrete",
    promptAudio: `balance.tf.${exprId(left)}.${exprId(right)}`,
    misconceptionTags: PRODUCIBLE_TAGS.balance_equation,
  };
}

const plus = (left: number, right: number): Expr => ({ left, op: "+", right });
const minus = (left: number, right: number): Expr => ({ left, op: "-", right });

/** How far the known number on the box's side moves from the other side's second number, tried in turn. */
const SHIFTS = [1, 2, -1, -2] as const;

/**
 * Seesaw River, which owns the meaning of the equals sign. Plain sums ("a + b = ?") are not asked here:
 * they are Lily Pond's and Hammock Hollow's (docs/curriculum/land-alignment.md).
 *
 * `equality.relation` (1.OA.D.7) is true/false only, easiest first: the same number on both sides
 * ("6 = 6"), a number first ("7 = 8 − 1", "5 = 2 + 4"), the turn-around ("5 + 2 = 2 + 5" beside the
 * look-alike "5 + 2 = 2 + 6", so it is an equals-sign check, not the properties lesson, which is Coral
 * Garden's) and expressions on both sides ("4 + 1 = 3 + 3"). Every family has true and false members,
 * so neither "always true" nor "same numbers swapped is true" is a rule that works.
 *
 * `equality.unknown_position` (1.OA.D.8), the box anywhere, easiest first:
 *   1. "? + b = c": b stones already on the pan, the child adds the box;
 *   2. "c = a + ?": the box on the right-hand side, after the plus;
 *   3. expressions on both sides with a box ("3 + 5 = ? + 6", "? + 4 = 2 + 3", "4 + 3 = 5 + ?"): the
 *      box's side holds a different known number each time (one or two more or less than the other
 *      side's), so the box is never just "one less than the first number" and the other side's total
 *      is never the answer.
 */
export function balanceEquationItems(): Activity[] {
  const items: Activity[] = [];
  // equality.relation: true or false.
  for (const n of [3, 6, 9]) items.push(judgeItem(n, n)); // "6 = 6"
  for (const [n, m] of [[4, 5], [7, 6]]) items.push(judgeItem(n, m)); // "4 = 5" is false
  for (const [n, a, b] of [[5, 8, 3], [7, 8, 1], [4, 6, 2], [6, 9, 3]]) {
    items.push(judgeItem(n, minus(a, b))); // "7 = 8 − 1": true
    items.push(judgeItem(n + 1, minus(a, b))); // "8 = 8 − 1": false
  }
  for (const [n, a, b] of [[5, 2, 3], [6, 2, 4], [8, 5, 3]]) {
    items.push(judgeItem(n, plus(a, b))); // "5 = 2 + 3": true
    items.push(judgeItem(n - 1, plus(a, b))); // "4 = 2 + 3": false
  }
  for (const [a, b, wrong] of [[5, 2, 6], [3, 4, 4], [6, 1, 5]]) {
    items.push(judgeItem(plus(a, b), plus(b, a))); // "5 + 2 = 2 + 5": true
    items.push(judgeItem(plus(a, b), plus(b, wrong))); // "5 + 2 = 2 + 6": false, the same look
  }
  for (const [a, b, c, d] of [
    [4, 2, 3, 3], // true
    [4, 1, 3, 3], // false
    [5, 3, 4, 4], // true
    [2, 5, 3, 3], // false
    [6, 2, 5, 3], // true
    [3, 4, 2, 6], // false
  ]) {
    items.push(judgeItem(plus(a, b), plus(c, d)));
  }

  // equality.unknown_position 1. "? + b = c": b stones already on the left pan; the child adds the box.
  // A fresh id (not the old "missing left" `balance:a+b:l`, which asked "? = c"), so the old item's
  // difficulty and solved record never attach to this question.
  for (let a = 1; a <= 5; a++) {
    for (let b = 1; b <= 5; b++) {
      items.push({
        id: `balance:?+${b}=${a + b}`,
        type: "balance_equation",
        left: plus(a, b),
        right: a + b,
        missing: "left",
        unknown: "left",
        skills: ["equality.unknown_position"],
        cpa: a + b <= 5 ? "concrete" : "pictorial",
        promptAudio: `balance.${a}.${b}.l`,
        misconceptionTags: PRODUCIBLE_TAGS.balance_equation,
      });
    }
  }
  // 2. "c = a + ?": the sum first, the box after the plus.
  for (let a = 1; a <= 5; a++) {
    for (let b = 1; b <= 5; b++) {
      items.push({
        id: `balance:${a + b}=${a}+?`,
        type: "balance_equation",
        left: a + b,
        right: plus(a, b),
        missing: "right",
        unknown: "right",
        skills: ["equality.unknown_position"],
        cpa: a + b <= 5 ? "concrete" : "pictorial",
        promptAudio: `balance.${a + b}.${a}.r`,
        misconceptionTags: PRODUCIBLE_TAGS.balance_equation,
      });
    }
  }
  // 3. Expressions on both sides with a box. The box's side holds d = b + shift beside the box, so the
  // box is a − shift; the shift and the box's place both vary from item to item. d is never a, so no item
  // is a turn-around whose box could be copied from the other side.
  let i = 0;
  for (let a = 2; a <= 5; a++) {
    for (let b = 2; b <= 5; b++, i++) {
      const shift = [...SHIFTS.slice(i % 4), ...SHIFTS.slice(0, i % 4)].find((k) => b + k >= 1 && a - k >= 1 && b + k !== a) ?? 1;
      const d = b + shift;
      const box = a - shift;
      const cpa: CpaLevel = a + b <= 6 ? "concrete" : "pictorial";
      const common = { type: "balance_equation" as const, skills: ["equality.unknown_position"], cpa, misconceptionTags: PRODUCIBLE_TAGS.balance_equation };
      const form = i % 3;
      if (form === 0) {
        // "a + b = ? + d"
        items.push({ ...common, id: `balance:${a}+${b}=?+${d}`, left: plus(a, b), right: plus(box, d), missing: "right", unknown: "left", promptAudio: `balance.${a}.${b}.both.${d}` });
      } else if (form === 1) {
        // "? + d = a + b"
        items.push({ ...common, id: `balance:?+${d}=${a}+${b}`, left: plus(box, d), right: plus(a, b), missing: "left", unknown: "left", promptAudio: `balance.${a}.${b}.boxleft.${d}` });
      } else {
        // "a + b = d + ?"
        items.push({ ...common, id: `balance:${a}+${b}=${d}+?`, left: plus(a, b), right: plus(d, box), missing: "right", unknown: "right", promptAudio: `balance.${a}.${b}.boxright.${d}` });
      }
    }
  }
  return items;
}
