import type { Activity, CpaLevel, SkillId } from "../core/types";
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
  // Pond's, which keeps addition facts only (docs/curriculum/land-alignment.md). They keep the ids main
  // served at Lily Pond and play at Kelp Forest in Otto's words, so a save's solves and fact reviews still count.
  for (let a = 0; a <= 20; a++) {
    for (let b = 0; b <= 10; b++) {
      if (a - b < 0) continue;
      items.push({
        id: `fact:${a}-${b}`,
        type: "fact_recall",
        fact: [a, "-", b],
        skills: ["subtraction.within_20"],
        cpa: "abstract",
        place: "kelp_forest",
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

export { balanceEquationItems, savedBalanceItems } from "./balanceItems"; // Seesaw River's items

/**
 * The Coral Reef's two open places (`story/lands.ts`), played on the boards the engine already has,
 * each item tagged with its `place` so the guide, board, pieces and copy are the reef's:
 * - Shell Beach (Shelly): the waves take shells away. Take away within 10 is a hop back along the
 *   sandbar and the bare fact; parts and whole is the clam seesaw, with the whole and one part shown
 *   on one side and the other part to find.
 * - Kelp Forest (Otto): otters swim off the raft. Subtracting as a missing part is a fact with a small
 *   difference, solved by counting on; subtracting within 20 is a hop back from a teen and the fact.
 */
export function reefItems(): Activity[] {
  const items: Activity[] = [];
  const line = (place: string, skill: string, start: number, take: number, cpa: Activity["cpa"]): Activity => ({
    id: `reef:${place}:hop:${start}-${take}`,
    type: "number_line_jump",
    start,
    target: start - take,
    step: -take,
    skills: [skill],
    cpa,
    place,
    promptAudio: `reef.${place}.hop.${start}.${take}`,
    misconceptionTags: PRODUCIBLE_TAGS.number_line_jump,
  });
  const fact = (place: string, skill: string, a: number, b: number): Activity => ({
    id: `reef:${place}:fact:${a}-${b}`,
    type: "fact_recall",
    fact: [a, "-", b],
    skills: [skill],
    cpa: "abstract",
    place,
    promptAudio: `reef.${place}.fact.${a}.${b}`,
    misconceptionTags: PRODUCIBLE_TAGS.fact_recall,
  });
  // Shell Beach: take away within 10, hopping back (up to 5) and as a fact.
  for (let start = 3; start <= 10; start++) {
    for (let take = 1; take <= Math.min(5, start); take++) items.push(line("shell_beach", "subtraction.take_away_10", start, take, start <= 6 ? "concrete" : "pictorial"));
  }
  for (let a = 2; a <= 10; a++) for (let b = 1; b <= a; b++) items.push(fact("shell_beach", "subtraction.take_away_10", a, b));
  // Shell Beach: parts and whole. One side shows the whole and the part in Shelly's shell; the child
  // puts the other part on the empty side to level the clam.
  for (let whole = 3; whole <= 10; whole++) {
    for (let part = 1; part < whole; part++) {
      items.push({
        id: `reef:shell_beach:parts:${whole}-${part}`,
        type: "balance_equation",
        left: { left: whole, op: "-", right: part },
        right: whole - part,
        missing: "right",
        skills: ["subtraction.part_whole"],
        cpa: whole <= 6 ? "concrete" : "pictorial",
        place: "shell_beach",
        promptAudio: `reef.shell_beach.parts.${whole}.${part}`,
        misconceptionTags: PRODUCIBLE_TAGS.balance_equation,
      });
    }
  }
  // Kelp Forest: subtract as a missing part (teen minus a near number, a difference of 1 to 5).
  for (let whole = 11; whole <= 18; whole++) {
    for (let diff = 1; diff <= 5; diff++) items.push(fact("kelp_forest", "subtraction.missing_addend", whole, whole - diff));
  }
  // Kelp Forest: subtract within 20, hopping back from a teen (2 to 8) and as a fact.
  for (let start = 11; start <= 18; start++) {
    for (let take = 2; take <= 8; take++) items.push(line("kelp_forest", "subtraction.within_20", start, take, take <= 4 ? "concrete" : "pictorial"));
  }
  // The near-number facts (a difference of 5 or less) are the missing-part skill above, solved by
  // counting on; within 20 here is taking a small number from a teen, back through ten.
  for (let a = 11; a <= 20; a++) for (let b = 2; b <= 9; b++) if (a - b > 5) items.push(fact("kelp_forest", "subtraction.within_20", a, b));
  return items;
}

/**
 * Octopus Cave (Coral Reef, Inky): the pearl path to 120 in strings of ten (`number_path`).
 * - Count to 120, on and back (1.NBT.1): from a start, count on or back 2 to 5 pearls, most of them
 *   across the end of a string of ten (39 to 42, 103 to 99), so every decade and 100 are crossed, plus
 *   one count inside each string.
 * - 10 more, 10 less (1.NBT.5): the pearl straight below or above, from starts ending in 0, 3, 6 or 8,
 *   across 100 as well (96 to 106, 113 to 103).
 * Up to 60 the authored start is Inky's pearls; past 60 it is the plain chart (the CPA policy still
 * drops a child back to the pearls after misses).
 */
export function octopusCaveItems(): Activity[] {
  const items: Activity[] = [];
  const path = (skill: string, start: number, target: number, step: 1 | 10): Activity => {
    const kind = step === 10 ? "tens" : "count";
    return {
      id: `reef:octopus_cave:${kind}:${start}-${target}`,
      type: "number_path",
      start,
      target,
      step,
      skills: [skill],
      cpa: Math.max(start, target) <= 60 ? "concrete" : "pictorial",
      place: "octopus_cave",
      promptAudio: `reef.octopus_cave.${kind}.${start}.${target}`,
      misconceptionTags: PRODUCIBLE_TAGS.number_path,
    };
  };
  const count = (start: number, target: number) => {
    if (start >= 1 && start <= 120 && target >= 1 && target <= 120) items.push(path("number_sense.count_120", start, target, 1));
  };
  for (let ten = 0; ten <= 110; ten += 10) {
    for (let before = 1; before <= 3; before++) {
      for (const past of [1, 2]) count(ten + 10 - before, ten + 10 + past); // on, across the end of a string
    }
    count(ten + 2, ten + 6); // on, inside one string
    for (let after = 1; after <= 3; after++) {
      for (const past of [1, 2]) count(ten + after, ten - past); // back, across the start of a string
    }
  }
  for (let start = 1; start <= 120; start++) {
    if (![0, 3, 6, 8].includes(start % 10)) continue;
    if (start + 10 <= 120) items.push(path("place_value.ten_more_less", start, start + 10, 10));
    if (start - 10 >= 1) items.push(path("place_value.ten_more_less", start, start - 10, 10));
  }
  return items;
}

/**
 * Two of the Jungle's three new areas (`story/lands.ts`), each item tagged with its `place`:
 * - Hammock Hollow (Zen): coconuts drop into the hammock and roll out. Number bonds of two parts and a
 *   whole within 10: putting together and taking apart (K.OA.1), story problems (K.OA.2), every way to
 *   split a number (K.OA.3), and facts within 5 (K.OA.5) as quick sums and bonds.
 * - Jaguar Rocks (Sage): quick looks. Things shown openly in a pattern (a die, a ten-frame, two hands,
 *   a domino, small clusters), never flashed or hidden, to 5 and then structured to 10; the child taps
 *   the number card. `groups` are the parts the eye sees.
 */
export function jungleAreaItems(): Activity[] {
  const items: Activity[] = [];
  const bond = (id: string, skill: string, whole: number, known: number, missing: "whole" | "part", cpa: Activity["cpa"]): Activity => ({
    id: `hollow:${id}`,
    type: "number_bond",
    whole,
    parts: [known, whole - known],
    missing,
    skills: [skill],
    cpa,
    place: "hammock_hollow",
    promptAudio: `hollow.${id.replace(/[:-]/g, ".")}`,
    misconceptionTags: PRODUCIBLE_TAGS.number_bond,
  });
  const tier = (whole: number, concreteTo: number): Activity["cpa"] => (whole <= concreteTo ? "concrete" : "pictorial");
  // Putting together: two parts drop into the hammock, find the whole. Taking apart: some roll out.
  for (let a = 1; a <= 9; a++) for (let b = 1; a + b <= 10; b++) items.push(bond(`join:${a}-${b}`, "operations.join_separate_10", a + b, a, "whole", tier(a + b, 6)));
  for (let whole = 2; whole <= 10; whole++) for (let out = 1; out < whole; out++) items.push(bond(`roll:${whole}-${out}`, "operations.join_separate_10", whole, out, "part", tier(whole, 6)));
  // Story problems: Beaker brings more (the change is unknown), or Zen shares some (how many he gave).
  for (let start = 1; start <= 8; start++) for (let more = 1; more <= 5 && start + more <= 10; more++) items.push(bond(`brings:${start}-${more}`, "operations.story_problems_10", start + more, start, "part", tier(start + more, 6)));
  for (let whole = 3; whole <= 10; whole++) for (let left = Math.max(1, whole - 5); left < whole; left++) items.push(bond(`shares:${whole}-${left}`, "operations.story_problems_10", whole, left, "part", tier(whole, 6)));
  // Every way to split a whole into two nests.
  for (let whole = 2; whole <= 10; whole++) for (let k = 1; k < whole; k++) items.push(bond(`split:${whole}-${k}`, "operations.number_bonds_10", whole, k, "part", tier(whole, 5)));
  // Within 5, fast: the bond as a sentence and the bare facts.
  for (let a = 1; a <= 4; a++) for (let b = 1; a + b <= 5; b++) items.push(bond(`quick:${a}-${b}`, "fluency.within_5", a + b, a, "whole", "abstract"));
  for (let a = 0; a <= 5; a++) {
    for (let b = 0; a + b <= 5; b++) {
      if (a + b === 0) continue;
      items.push({ id: `hollow:fact:${a}+${b}`, type: "fact_recall", fact: [a, "+", b], skills: ["fluency.within_5"], cpa: "abstract", place: "hammock_hollow", promptAudio: `hollow.fact.${a}.plus.${b}`, misconceptionTags: PRODUCIBLE_TAGS.fact_recall });
    }
  }
  for (let a = 1; a <= 5; a++) {
    for (let b = 0; b <= a; b++) items.push({ id: `hollow:fact:${a}-${b}`, type: "fact_recall", fact: [a, "-", b], skills: ["fluency.within_5"], cpa: "abstract", place: "hammock_hollow", promptAudio: `hollow.fact.${a}.minus.${b}`, misconceptionTags: PRODUCIBLE_TAGS.fact_recall });
  }

  // Jaguar Rocks: quick looks.
  const look = (id: string, arrangement: Extract<Activity, { type: "quick_look" }>["arrangement"], groups: number[], cpa: Activity["cpa"]): Activity => ({
    id: `rocks:${id}`,
    type: "quick_look",
    count: groups.reduce((s, g) => s + g, 0),
    arrangement,
    groups,
    skills: ["number_sense.subitize"],
    cpa,
    place: "jaguar_rocks",
    promptAudio: `rocks.${id.replace(/[:-]/g, ".")}`,
    misconceptionTags: PRODUCIBLE_TAGS.quick_look,
  });
  // A die's faces: the eye sees 4 as two pairs, 5 as the corners and the middle, 6 as two rows of 3.
  const DIE: Record<number, number[]> = { 1: [1], 2: [2], 3: [3], 4: [2, 2], 5: [4, 1], 6: [3, 3] };
  for (let n = 1; n <= 6; n++) items.push(look(`dice:${n}`, "dice", DIE[n], "concrete"));
  // Small clusters of paw prints, the same counts in different groupings.
  for (const groups of [[1], [2], [3], [2, 1], [2, 2], [3, 1], [3, 2], [4, 1]]) items.push(look(`scatter:${groups.join("-")}`, "scatter", groups, "concrete"));
  // Structured to 10: a ten-frame and two hands, read as 5 and some more.
  for (let n = 1; n <= 10; n++) {
    const groups = n <= 5 ? [n] : [5, n - 5];
    items.push(look(`frame:${n}`, "ten_frame", groups, n <= 5 ? "concrete" : "pictorial"));
    items.push(look(`hands:${n}`, "fingers", groups, "concrete"));
  }
  // A domino: two halves, each a die pattern.
  for (let a = 1; a <= 5; a++) for (let b = a; b <= 5; b++) if (a + b >= 3) items.push(look(`domino:${a}-${b}`, "domino", [a, b], a + b <= 5 ? "concrete" : "pictorial"));
  return items;
}
