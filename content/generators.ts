import type { Activity } from "../core/types";
import { PRODUCIBLE_TAGS } from "../player/diagnose";

export function makeTenItems(): Activity[] {
  const items: Activity[] = [];
  for (let addend = 1; addend <= 9; addend++) {
    items.push(
      { id: `make_ten:${addend}`, type: "make_ten", addend, skills: ["fluency.make_ten"], cpa: "concrete", place: "fact_forest", grade: "K", variant: "frame", promptAudio: `make_ten.${addend}`, misconceptionTags: PRODUCIBLE_TAGS.make_ten },
      // Keep prerequisite and dependent skills on separate items to prevent BKT unlock deadlocks.
      { id: `make_ten:bridge:${addend}`, type: "make_ten", addend, skills: [addend <= 4 ? "fluency.make_ten" : "fluency.add_within_20"], cpa: addend >= 5 ? "bridge" : "pictorial", place: "fact_forest", grade: "K", variant: "bridge", promptAudio: `make_ten.bridge.${addend}`, misconceptionTags: PRODUCIBLE_TAGS.make_ten },
    );
  }
  return items;
}

export function tenFrameBuildItems(): Activity[] {
  const items: Activity[] = [];
  for (let target = 1; target <= 20; target++) {
    const skills = target <= 5 ? ["number_sense.count"] : target <= 10 ? ["number_sense.cardinality"] : ["place_value.teen"];
    items.push({ id: `ten_frame_build:${target}`, type: "ten_frame_build", target, frames: target > 10 ? 2 : 1, skills, cpa: target <= 10 ? "concrete" : "bridge", place: "number_meadow", grade: "K", promptAudio: `build.${target}`, misconceptionTags: PRODUCIBLE_TAGS.ten_frame_build });
    if (target >= 3 && target <= 10) {
      items.push({ id: `ten_frame_build:chain-${target}`, type: "ten_frame_build", target, frames: 1, layout: "chain", skills: target <= 5 ? ["number_sense.count"] : target <= 8 ? ["number_sense.cardinality"] : ["number_sense.compare"], cpa: "concrete", place: "number_meadow", grade: "K", promptAudio: `chain.${target}`, misconceptionTags: PRODUCIBLE_TAGS.ten_frame_build });
    }
  }
  return items;
}

export function factRecallItems(): Activity[] {
  const items: Activity[] = [];
  const additions: [number, number][] = [];
  for (let a = 0; a <= 10; a++) for (let b = 0; b <= 10; b++) additions.push([a, b]);
  const rank = ([a, b]: [number, number]) => (a + b > 10 ? 2 : a === 0 || b === 0 ? 1 : 0);
  additions.sort((x, y) => rank(x) - rank(y) || x[0] + x[1] - (y[0] + y[1]) || x[0] - y[0]);
  for (const [a, b] of additions) {
    items.push({ id: `fact:${a}+${b}`, type: "fact_recall", fact: [a, "+", b], skills: ["fluency.add_within_20"], cpa: a + b <= 10 && a > 0 && b > 0 ? "pictorial" : "abstract", place: "kelp_forest", grade: "1", promptAudio: `fact.${a}.add.${b}`, misconceptionTags: PRODUCIBLE_TAGS.fact_recall });
  }
  for (let a = 0; a <= 20; a++) {
    for (let b = 0; b <= 10; b++) {
      if (a - b < 0) continue;
      items.push({ id: `fact:${a}-${b}`, type: "fact_recall", fact: [a, "-", b], skills: [a >= 10 && a - b <= 5 ? "subtraction.missing_addend" : "subtraction.within_20"], cpa: "abstract", place: "kelp_forest", grade: "1", promptAudio: `fact.${a}.sub.${b}`, misconceptionTags: PRODUCIBLE_TAGS.fact_recall });
    }
  }
  return items;
}

export function baseTenItems(): Activity[] {
  const items: Activity[] = [];
  for (let value = 11; value <= 99; value++) {
    items.push({ id: `base_ten:${value}`, type: "base_ten_compose", value, mode: "tens_ones", skills: [value <= 19 ? "place_value.teen" : "place_value.two_digit"], cpa: "concrete", place: "place_valley", grade: "K", promptAudio: `compose.${value}`, misconceptionTags: PRODUCIBLE_TAGS.base_ten_compose });
  }
  return items;
}

export function numberLineJumpItems(): Activity[] {
  const items: Activity[] = [];
  const push = (id: string, start: number, target: number, step: number, skill: string, cpa: Activity["cpa"]) =>
    items.push({ id, type: "number_line_jump", start, target, step, skills: [skill], cpa, place: "shell_beach", grade: "1", promptAudio: `jump.${start}.${target}`, misconceptionTags: PRODUCIBLE_TAGS.number_line_jump });
  for (let target = 1; target <= 10; target++) push(`number_line_jump:0-${target}`, 0, target, target, "subtraction.take_away_10", target <= 5 ? "concrete" : "pictorial");
  for (let start = 1; start <= 5; start++) for (let jump = 1; jump <= 5; jump++) push(`number_line_jump:${start}-${start + jump}`, start, start + jump, jump, "subtraction.part_whole", "pictorial");
  for (let start = 5; start <= 10; start++) for (let jump = 1; jump <= 4; jump++) if (start - jump >= 0) push(`number_line_jump:${start}-${start - jump}`, start, start - jump, -jump, "subtraction.take_away_10", "pictorial");
  return items;
}

export function leapFrogItems(): Activity[] {
  const items: Activity[] = [];
  for (let start = 5; start <= 9; start++) {
    for (let step = 3; step <= 8; step++) {
      const target = start + step;
      if (target <= 10 || target > 17) continue;
      items.push({ id: `number_line_jump:leap-${start}-${target}`, type: "number_line_jump", start, target, step, skills: ["subtraction.part_whole"], cpa: target <= 13 ? "concrete" : "pictorial", place: "shell_beach", grade: "1", promptAudio: `leap.${start}.${target}`, misconceptionTags: PRODUCIBLE_TAGS.number_line_jump });
    }
  }
  return items;
}

export function compareQuantityItems(): Activity[] {
  const items: Activity[] = [];
  const seen = new Set<string>();
  for (let a = 1; a <= 9; a++) {
    for (const delta of [-3, -1, 0, 1, 3]) {
      const b = a + delta;
      const id = `compare:${a}v${b}`;
      if (b < 0 || b > 10 || seen.has(id)) continue;
      seen.add(id);
      items.push({ id, type: "compare_quantity", a, b, mode: "objects", skills: ["number_sense.compare"], cpa: "concrete", place: "oasis", grade: "2", promptAudio: `compare.${a}.${b}`, misconceptionTags: PRODUCIBLE_TAGS.compare_quantity });
    }
  }
  return items;
}

export function balanceEquationItems(): Activity[] {
  const items: Activity[] = [];
  // Fixes the legacy `? = 5` bug: missing-left shows an expression on the right,
  // plus both-sides expressions and true/false (`judge: true`) equality checks.
  for (let a = 1; a <= 5; a++) {
    for (let b = 1; b <= 5; b++) {
      const cpa = a + b <= 5 ? "concrete" : "pictorial";
      items.push(
        { id: `balance:${a}+${b}:r`, type: "balance_equation", left: { left: a, op: "+", right: b }, right: a + b, missing: "right", rightMissing: true, skills: ["equality.relation"], cpa, place: "balance_bay", grade: "K", promptAudio: `balance.${a}.${b}.r`, misconceptionTags: PRODUCIBLE_TAGS.balance_equation },
        { id: `balance:${a}+${b}:l`, type: "balance_equation", left: a, right: { left: a + b, op: "-", right: b }, missing: "left", leftMissing: true, skills: ["equality.relation"], cpa, place: "balance_bay", grade: "K", promptAudio: `balance.${a}.${b}.l`, misconceptionTags: PRODUCIBLE_TAGS.balance_equation },
      );
    }
  }
  const bothSides: [[number, number], [number, number], "left" | "right"][] = [
    [[2, 3], [4, 1], "right"], [[3, 4], [5, 2], "right"], [[1, 5], [2, 4], "left"],
    [[4, 4], [3, 5], "left"], [[6, 2], [5, 3], "right"], [[5, 4], [6, 3], "left"],
  ];
  bothSides.forEach(([[a, b], [c, d], missing], i) => {
    items.push({ id: `balance:both:${i}`, type: "balance_equation", left: { left: a, op: "+", right: b }, right: { left: c, op: "+", right: d }, missing, skills: ["equality.relation"], cpa: "bridge", place: "balance_bay", grade: "K", promptAudio: `balance.both.${i}`, misconceptionTags: PRODUCIBLE_TAGS.balance_equation });
  });
  const judges: [number, number, number][] = [[2, 3, 5], [3, 4, 7], [4, 2, 6], [5, 1, 6], [2, 3, 6], [3, 4, 6], [4, 3, 8], [5, 2, 8]];
  judges.forEach(([a, b, r], i) => {
    items.push({ id: `balance:tf:${i}`, type: "balance_equation", left: { left: a, op: "+", right: b }, right: r, missing: "right", judge: true, skills: ["equality.relation"], cpa: "abstract", place: "balance_bay", grade: "K", promptAudio: `balance.tf.${i}`, misconceptionTags: PRODUCIBLE_TAGS.balance_equation });
  });
  return items;
}

export function reefItems(): Activity[] {
  const items: Activity[] = [];
  const line = (id: string, skill: string, start: number, take: number, cpa: Activity["cpa"]): Activity => ({
    id, type: "number_line_jump", start, target: start - take, step: -take, skills: [skill], cpa, place: "shell_beach", grade: "1", promptAudio: id.replace(/:/g, "."), misconceptionTags: PRODUCIBLE_TAGS.number_line_jump,
  });
  const fact = (skill: string, a: number, b: number): Activity => ({
    id: `reef:kelp_forest:fact:${a}-${b}`, type: "fact_recall", fact: [a, "-", b], skills: [skill], cpa: "abstract", place: "kelp_forest", grade: "1", promptAudio: `reef.kelp_forest.fact.${a}.${b}`, misconceptionTags: PRODUCIBLE_TAGS.fact_recall,
  });
  for (let start = 3; start <= 10; start++) for (let take = 1; take <= Math.min(5, start); take++) items.push(line(`reef:shell_beach:hop:${start}-${take}`, "subtraction.take_away_10", start, take, start <= 6 ? "concrete" : "pictorial"));
  for (let whole = 4; whole <= 12; whole++) for (let part = 1; part < Math.min(whole, 6); part++) items.push(line(`reef:shell_beach:pw:${whole}-${part}`, "subtraction.part_whole", whole, part, whole <= 8 ? "concrete" : "pictorial"));
  for (let whole = 11; whole <= 18; whole++) for (let diff = 1; diff <= 5; diff++) items.push(fact("subtraction.missing_addend", whole, whole - diff));
  for (let a = 11; a <= 20; a++) for (let b = 2; b <= 9; b++) if (a - b > 5) items.push(fact("subtraction.within_20", a, b));
  return items;
}

export function octopusCaveItems(): Activity[] {
  const items: Activity[] = [];
  const path = (skill: string, start: number, target: number, step: 1 | 10): Activity => {
    const kind = step === 10 ? "tens" : "count";
    return { id: `reef:octopus_cave:${kind}:${start}-${target}`, type: "number_path", start, target, step, skills: [skill], cpa: Math.max(start, target) <= 60 ? "concrete" : "pictorial", place: "octopus_cave", grade: "1", promptAudio: `reef.octopus_cave.${kind}.${start}.${target}`, misconceptionTags: PRODUCIBLE_TAGS.number_path };
  };
  const count = (start: number, target: number) => {
    if (start >= 1 && start <= 120 && target >= 1 && target <= 120) items.push(path("number_sense.count_120", start, target, 1));
  };
  for (let ten = 0; ten <= 110; ten += 10) {
    for (let before = 1; before <= 3; before++) for (const past of [1, 2]) count(ten + 10 - before, ten + 10 + past);
    count(ten + 2, ten + 6);
    for (let after = 1; after <= 3; after++) for (const past of [1, 2]) count(ten + after, ten - past);
  }
  for (let start = 1; start <= 120; start++) {
    if (![0, 3, 6, 8].includes(start % 10)) continue;
    if (start + 10 <= 120) items.push(path("place_value.ten_more_less", start, start + 10, 10));
    if (start - 10 >= 1) items.push(path("place_value.ten_more_less", start, start - 10, 10));
  }
  return items;
}

export function jungleAreaItems(): Activity[] {
  const items: Activity[] = [];
  const bond = (id: string, skill: string, whole: number, known: number, missing: "whole" | "part", cpa: Activity["cpa"]): Activity => ({
    id: `hollow:${id}`, type: "number_bond", whole, parts: [known, whole - known], missing, skills: [skill], cpa, place: "hammock_hollow", grade: "K", promptAudio: `hollow.${id.replace(/[:-]/g, ".")}`, misconceptionTags: PRODUCIBLE_TAGS.number_bond,
  });
  const tier = (whole: number, concreteTo: number): Activity["cpa"] => (whole <= concreteTo ? "concrete" : "pictorial");
  for (let a = 1; a <= 9; a++) for (let b = 1; a + b <= 10; b++) items.push(bond(`join:${a}-${b}`, "operations.join_separate_10", a + b, a, "whole", tier(a + b, 6)));
  for (let whole = 2; whole <= 10; whole++) for (let out = 1; out < whole; out++) items.push(bond(`roll:${whole}-${out}`, "operations.join_separate_10", whole, out, "part", tier(whole, 6)));
  for (let start = 1; start <= 8; start++) for (let more = 1; more <= 5 && start + more <= 10; more++) items.push(bond(`brings:${start}-${more}`, "operations.story_problems_10", start + more, start, "part", tier(start + more, 6)));
  for (let whole = 3; whole <= 10; whole++) for (let left = Math.max(1, whole - 5); left < whole; left++) items.push(bond(`shares:${whole}-${left}`, "operations.story_problems_10", whole, left, "part", tier(whole, 6)));
  for (let whole = 2; whole <= 10; whole++) for (let k = 1; k < whole; k++) items.push(bond(`split:${whole}-${k}`, "operations.number_bonds_10", whole, k, "part", tier(whole, 5)));
  for (let a = 1; a <= 4; a++) for (let b = 1; a + b <= 5; b++) {
    items.push(bond(`quick:${a}-${b}`, "fluency.within_5", a + b, a, "whole", "abstract"), bond(`qpart:${a}-${b}`, "fluency.within_5", a + b, a, "part", "abstract"));
  }
  const look = (id: string, arrangement: Extract<Activity, { type: "quick_look" }>["arrangement"], groups: number[], cpa: Activity["cpa"]): Activity => ({
    id: `rocks:${id}`, type: "quick_look", count: groups.reduce((s, g) => s + g, 0), arrangement, groups, skills: ["number_sense.subitize"], cpa, place: "jaguar_rocks", grade: "PK", promptAudio: `rocks.${id.replace(/[:-]/g, ".")}`, misconceptionTags: PRODUCIBLE_TAGS.quick_look,
  });
  const DIE: Record<number, number[]> = { 1: [1], 2: [2], 3: [3], 4: [2, 2], 5: [4, 1], 6: [3, 3] };
  for (let n = 1; n <= 6; n++) items.push(look(`dice:${n}`, "dice", DIE[n], "concrete"));
  for (const groups of [[1], [2], [3], [2, 1], [2, 2], [3, 1], [3, 2], [4, 1]]) items.push(look(`scatter:${groups.join("-")}`, "scatter", groups, "concrete"));
  for (let n = 1; n <= 10; n++) {
    const groups = n <= 5 ? [n] : [5, n - 5];
    items.push(look(`frame:${n}`, "ten_frame", groups, n <= 5 ? "concrete" : "pictorial"), look(`hands:${n}`, "fingers", groups, "concrete"));
  }
  for (let a = 1; a <= 5; a++) for (let b = a; b <= 5; b++) if (a + b >= 3) items.push(look(`domino:${a}-${b}`, "domino", [a, b], a + b <= 5 ? "concrete" : "pictorial"));
  return items;
}
