/**
 * Curated PK–5 Math content packs for Sunny Savanna (Grade 3–4), Polar Ice (Grade 4–5),
 * and Starlit Space (Grade 5). Every item satisfies strict 1-animal = 1-activity-type
 * (`item.place === place.id && item.type === place.activityType && item.grade === place.grade`).
 */

import type { Activity, Op, TreetopPiece } from "../core/types";
import { PRODUCIBLE_TAGS } from "../player/diagnose";

export function sunnySavannaItems(): Activity[] {
  const items: Activity[] = [];

  // 1. Acacia Shade (G3, mo, array_grid)
  const arrs: [number, number, "array" | "distributive", string][] = [
    [2, 4, "array", "multiplication.odd_even"], [2, 5, "array", "multiplication.odd_even"],
    [2, 6, "array", "multiplication.odd_even"], [3, 3, "array", "multiplication.odd_even"],
    [3, 5, "array", "multiplication.odd_even"], [3, 6, "array", "multiplication.arrays"],
    [4, 4, "array", "multiplication.arrays"], [4, 6, "array", "multiplication.arrays"],
    [5, 6, "distributive", "multiplication.arrays"], [6, 7, "distributive", "multiplication.arrays"],
    [7, 4, "distributive", "multiplication.arrays"], [8, 3, "distributive", "multiplication.arrays"],
    [6, 6, "distributive", "multiplication.arrays"], [7, 8, "distributive", "multiplication.arrays"],
  ];
  arrs.forEach(([rows, cols, mode, skill], idx) => {
    items.push({
      id: `savanna:acacia_shade:arr:${rows}x${cols}:${idx}`,
      type: "array_grid",
      rows,
      cols,
      mode,
      skills: [skill],
      cpa: idx < 5 ? "concrete" : idx < 10 ? "bridge" : "pictorial",
      place: "acacia_shade",
      grade: "3",
      promptAudio: `savanna.acacia_shade.arr.${rows}.${cols}`,
      misconceptionTags: PRODUCIBLE_TAGS.array_grid,
    });
  });

  // 2. Waterhole (G3, gigi, fact_recall, × and ÷)
  const facts: [[number, Op, number], string][] = [
    [[2, "*", 3], "multiplication.equal_groups"], [[2, "*", 6], "multiplication.equal_groups"],
    [[2, "*", 8], "multiplication.facts_2_5_10"], [[5, "*", 3], "multiplication.equal_groups"],
    [[5, "*", 6], "multiplication.facts_2_5_10"], [[5, "*", 9], "multiplication.facts_2_5_10"],
    [[10, "*", 4], "multiplication.facts_2_5_10"], [[10, "*", 7], "multiplication.facts_2_5_10"],
    [[3, "*", 4], "multiplication.equal_groups"], [[4, "*", 6], "multiplication.equal_groups"],
    [[6, "/", 2], "multiplication.facts_2_5_10"], [[14, "/", 2], "multiplication.facts_2_5_10"],
    [[18, "/", 2], "multiplication.facts_2_5_10"], [[20, "/", 5], "multiplication.facts_2_5_10"],
    [[35, "/", 5], "multiplication.facts_2_5_10"], [[45, "/", 5], "multiplication.facts_2_5_10"],
    [[30, "/", 10], "multiplication.facts_2_5_10"], [[80, "/", 10], "multiplication.facts_2_5_10"],
    [[12, "/", 3], "multiplication.equal_groups"], [[24, "/", 4], "multiplication.equal_groups"],
  ];
  facts.forEach(([fact, skill], idx) => {
    items.push({
      id: `savanna:waterhole:fact:${idx}`,
      type: "fact_recall",
      fact,
      skills: [skill],
      cpa: idx < 6 ? "bridge" : "abstract",
      place: "waterhole",
      grade: "3",
      promptAudio: `savanna.waterhole.fact.${idx}`,
      misconceptionTags: PRODUCIBLE_TAGS.fact_recall,
    });
  });

  // 3. Termite Towers (G4, ziggy, bar_model)
  const bars: [[number, number], "join" | "leave", Extract<Activity, { type: "bar_model" }>["unknown"], string][] = [
    [[12, 18], "join", "result", "division.share_group"], [[24, 16], "leave", "difference", "division.share_group"],
    [[36, 12], "leave", "difference", "division.share_group"], [[45, 15], "leave", "larger", "division.share_group"],
    [[48, 24], "leave", "smaller", "division.missing_factor"], [[32, 18], "join", "change", "division.missing_factor"],
    [[54, 27], "leave", "result", "division.missing_factor"], [[60, 15], "leave", "difference", "division.missing_factor"],
    [[18, 18], "join", "result", "multiplication.facts_3_4_6"], [[24, 24], "join", "result", "multiplication.facts_3_4_6"],
    [[36, 36], "join", "result", "multiplication.facts_3_4_6"], [[42, 18], "leave", "difference", "multiplication.facts_3_4_6"],
    [[64, 16], "leave", "start", "multiplication.facts_3_4_6"], [[72, 36], "leave", "difference", "division.share_group"],
    [[84, 28], "leave", "difference", "division.missing_factor"], [[96, 48], "leave", "result", "multiplication.facts_3_4_6"],
  ];
  bars.forEach(([parts, action, unknown, skill], idx) => {
    items.push({
      id: `savanna:termite_towers:bar:${idx}`,
      type: "bar_model",
      parts,
      action,
      unknown,
      skills: [skill],
      cpa: idx < 5 ? "bridge" : "pictorial",
      place: "termite_towers",
      grade: "4",
      promptAudio: `savanna.termite_towers.bar.${idx}`,
      misconceptionTags: PRODUCIBLE_TAGS.bar_model,
    });
  });

  // 4. Baobab Bridge (G4, leo, balance_equation, ×/÷ + judge)
  const missingEqs: Extract<Activity, { type: "balance_equation" }>[] = [
    ...[
      [[6, "*", 4], 24, "right"], [[7, "*", 5], 35, "right"], [[8, "*", 6], 48, "right"], [[9, "*", 7], 63, "right"],
      [36, [4, "*", 9], "left"], [56, [7, "*", 8], "left"],
      [[72, "/", 8], [3, "*", 3], "right"], [[54, "/", 6], [18, "/", 2], "left"],
    ].map(([l, r, missing], idx): Extract<Activity, { type: "balance_equation" }> => ({
      id: `savanna:baobab_bridge:eq:${idx}`,
      type: "balance_equation",
      left: typeof l === "number" ? l : { left: l[0] as number, op: l[1] as Op, right: l[2] as number },
      right: typeof r === "number" ? r : { left: r[0] as number, op: r[1] as Op, right: r[2] as number },
      missing: missing as "left" | "right",
      skills: [idx < 3 ? "multiplication.distributive" : idx < 6 ? "multiplication.facts_7_8_9" : "multiplication.fluency_100"],
      cpa: idx < 4 ? "bridge" : "abstract",
      place: "baobab_bridge",
      grade: "4",
      promptAudio: `savanna.baobab_bridge.eq.${idx}`,
      misconceptionTags: PRODUCIBLE_TAGS.balance_equation,
    })),
    ...[
      [[7, "*", 6], 42], [[8, "*", 7], 54], [[9, "*", 8], [6, "*", 12]], [[81, "/", 9], 9],
      [[48, "/", 6], 7], [[63, "/", 7], [3, "*", 3]], [[9, "*", 4], [6, "*", 6]], [[7, "*", 7], 48],
    ].map(([l, r], idx): Extract<Activity, { type: "balance_equation" }> => ({
      id: `savanna:baobab_bridge:tf:${idx}`,
      type: "balance_equation",
      left: typeof l === "number" ? l : { left: l[0] as number, op: l[1] as Op, right: l[2] as number },
      right: typeof r === "number" ? r : { left: r[0] as number, op: r[1] as Op, right: r[2] as number },
      missing: "right",
      judge: true,
      skills: [idx < 3 ? "multiplication.facts_7_8_9" : "multiplication.fluency_100"],
      cpa: "abstract",
      place: "baobab_bridge",
      grade: "4",
      promptAudio: `savanna.baobab_bridge.tf.${idx}`,
      misconceptionTags: PRODUCIBLE_TAGS.balance_equation,
    })),
  ];
  items.push(...missingEqs);

  return items;
}

export function polarIceItems(): Activity[] {
  const items: Activity[] = [];

  // 1. Igloo Village (G4, frost, array_grid: area/perimeter/volume)
  const grids: [number, number, number | undefined, "area" | "perimeter" | "volume", string][] = [
    [3, 4, undefined, "area", "area.tile"], [4, 5, undefined, "area", "area.tile"],
    [5, 6, undefined, "area", "area.tile"], [6, 7, undefined, "area", "area.multiply"],
    [8, 5, undefined, "area", "area.multiply"], [9, 6, undefined, "area", "area.multiply"],
    [3, 5, undefined, "perimeter", "area.perimeter"], [4, 6, undefined, "perimeter", "area.perimeter"],
    [5, 7, undefined, "perimeter", "area.perimeter"], [6, 8, undefined, "perimeter", "area.perimeter"],
    [7, 7, undefined, "perimeter", "area.perimeter"], [4, 9, undefined, "perimeter", "area.perimeter"],
    [2, 3, 2, "volume", "area.multiply"], [3, 4, 2, "volume", "area.multiply"],
    [3, 3, 3, "volume", "area.multiply"], [4, 2, 3, "volume", "area.multiply"],
  ];
  grids.forEach(([rows, cols, layers, mode, skill], idx) => {
    items.push({
      id: `polar:igloo_village:grid:${mode}:${idx}`,
      type: "array_grid",
      rows,
      cols,
      layers,
      mode,
      skills: [skill],
      cpa: idx < 5 ? "concrete" : idx < 12 ? "bridge" : "pictorial",
      place: "igloo_village",
      grade: "4",
      promptAudio: `polar.igloo_village.grid.${idx}`,
      misconceptionTags: PRODUCIBLE_TAGS.array_grid,
    });
  });

  // 2. Puffin Cliffs (G4, poppy, fraction_bar: build/compare/equivalent)
  const pFracs: ["build" | "compare" | "equivalent", number, number, number | undefined, number | undefined, string][] = [
    ["build", 1, 5, undefined, undefined, "fractions.unit"], ["build", 1, 6, undefined, undefined, "fractions.unit"],
    ["build", 1, 8, undefined, undefined, "fractions.unit"], ["build", 1, 10, undefined, undefined, "fractions.unit"],
    ["build", 3, 8, undefined, undefined, "fractions.build"], ["build", 5, 6, undefined, undefined, "fractions.build"],
    ["build", 4, 5, undefined, undefined, "fractions.build"], ["build", 7, 10, undefined, undefined, "fractions.build"],
    ["compare", 1, 3, 1, 4, "fractions.unit"], ["compare", 2, 5, 3, 5, "fractions.build"],
    ["compare", 3, 4, 5, 8, "fractions.build"], ["compare", 2, 3, 4, 6, "fractions.build"],
    ["equivalent", 1, 2, 2, 4, "fractions.build"], ["equivalent", 1, 3, 2, 6, "fractions.build"],
    ["equivalent", 2, 4, 4, 8, "fractions.build"], ["equivalent", 3, 5, 6, 10, "fractions.build"],
  ];
  pFracs.forEach(([mode, n, d, on, od, skill], idx) => {
    items.push({
      id: `polar:puffin_cliffs:frac:${idx}`,
      type: "fraction_bar",
      mode,
      numerator: n,
      denominator: d,
      otherNumerator: on,
      otherDenominator: od,
      skills: [skill],
      cpa: idx < 6 ? "concrete" : idx < 12 ? "bridge" : "pictorial",
      place: "puffin_cliffs",
      grade: "4",
      promptAudio: `polar.puffin_cliffs.frac.${idx}`,
      misconceptionTags: PRODUCIBLE_TAGS.fraction_bar,
    });
  });

  // 3. Aurora Pond (G5, bo, number_line_jump: fractions & decimals)
  const hops: [number, number, number, number, "fractions" | "decimals", number | undefined, string][] = [
    [0, 0.5, 0.5, 1, "fractions", 2, "fractions.number_line"], [0, 0.25, 0.25, 1, "fractions", 4, "fractions.number_line"],
    [0.25, 0.75, 0.5, 1, "fractions", 4, "fractions.number_line"], [0, 0.75, 0.25, 1, "fractions", 4, "fractions.number_line"],
    [0, 0.375, 0.125, 1, "fractions", 8, "fractions.number_line"], [0.25, 0.875, 0.125, 1, "fractions", 8, "fractions.number_line"],
    [0.5, 1.5, 0.5, 2, "fractions", 2, "fractions.compare"], [0.75, 1.25, 0.25, 2, "fractions", 4, "fractions.compare"],
    [0, 0.3, 0.1, 1, "decimals", undefined, "fractions.number_line"], [0.2, 0.8, 0.2, 1, "decimals", undefined, "fractions.number_line"],
    [0.4, 1.1, 0.1, 2, "decimals", undefined, "fractions.compare"], [0.9, 0.4, -0.1, 1, "decimals", undefined, "fractions.compare"],
    [1.2, 1.7, 0.1, 2, "decimals", undefined, "fractions.compare"], [1.8, 1.3, -0.1, 2, "decimals", undefined, "fractions.compare"],
    [0.5, 1.2, 0.1, 2, "decimals", undefined, "fractions.compare"], [0.2, 0.9, 0.1, 1, "decimals", undefined, "fractions.compare"],
  ];
  hops.forEach(([start, target, step, max, unit, denominator, skill], idx) => {
    items.push({
      id: `polar:aurora_pond:hop:${idx}`,
      type: "number_line_jump",
      start,
      target,
      step,
      max,
      unit,
      denominator,
      skills: [skill],
      cpa: idx < 6 ? "bridge" : "pictorial",
      place: "aurora_pond",
      grade: "5",
      promptAudio: `polar.aurora_pond.hop.${idx}`,
      misconceptionTags: PRODUCIBLE_TAGS.number_line_jump,
    });
  });

  // 4. Whale Bay (G5, bella, fraction_bar: add_unlike / equivalent / compare)
  const wFracs: ["add_unlike" | "equivalent" | "compare", number, number, number, number, string][] = [
    ["add_unlike", 1, 2, 1, 4, "fractions.equivalent"], ["add_unlike", 1, 2, 1, 3, "fractions.equivalent"],
    ["add_unlike", 1, 4, 1, 8, "fractions.equivalent"], ["add_unlike", 2, 3, 1, 6, "fractions.equivalent"],
    ["add_unlike", 1, 3, 1, 4, "fractions.whole_numbers"], ["add_unlike", 3, 4, 1, 8, "fractions.whole_numbers"],
    ["add_unlike", 1, 2, 3, 6, "fractions.whole_numbers"], ["add_unlike", 2, 5, 1, 2, "fractions.whole_numbers"],
    ["equivalent", 2, 3, 4, 6, "fractions.equivalent"], ["equivalent", 3, 4, 6, 8, "fractions.equivalent"],
    ["equivalent", 4, 4, 1, 1, "fractions.whole_numbers"], ["equivalent", 6, 3, 2, 1, "fractions.whole_numbers"],
    ["compare", 5, 6, 3, 4, "fractions.equivalent"], ["compare", 7, 8, 5, 6, "fractions.equivalent"],
    ["compare", 4, 3, 5, 4, "fractions.whole_numbers"], ["compare", 6, 6, 8, 8, "fractions.whole_numbers"],
  ];
  wFracs.forEach(([mode, n, d, on, od, skill], idx) => {
    items.push({
      id: `polar:whale_bay:frac:${idx}`,
      type: "fraction_bar",
      mode,
      numerator: n,
      denominator: d,
      otherNumerator: on,
      otherDenominator: od,
      skills: [skill],
      cpa: idx < 6 ? "bridge" : "abstract",
      place: "whale_bay",
      grade: "5",
      promptAudio: `polar.whale_bay.frac.${idx}`,
      misconceptionTags: PRODUCIBLE_TAGS.fraction_bar,
    });
  });

  return items;
}

export function starlitSpaceItems(): Activity[] {
  const items: Activity[] = [];

  // 1. Moon Garden (G5, lumi, base_ten_compose, mode: "decimals")
  const decimals = [0.4, 0.7, 1.2, 1.8, 2.5, 3.15, 3.6, 4.25, 4.82, 5.05, 5.74, 6.38, 7.19, 8.46, 9.09, 9.95];
  decimals.forEach((value, idx) => {
    items.push({
      id: `space:moon_garden:dec:${idx}`,
      type: "base_ten_compose",
      value,
      mode: "decimals",
      skills: ["base_ten.round"],
      cpa: idx < 6 ? "bridge" : idx < 12 ? "pictorial" : "abstract",
      place: "moon_garden",
      grade: "5",
      promptAudio: `space.moon_garden.dec.${idx}`,
      misconceptionTags: PRODUCIBLE_TAGS.base_ten_compose,
    });
  });

  // 2. Planet Parade (G5, orbit, clock_time, mode: "elapsed")
  const elapsed: [number, number, number, number, number][] = [
    [1, 0, 1, 30, 30], [2, 15, 2, 45, 30], [3, 10, 3, 55, 45], [4, 20, 5, 0, 40],
    [5, 45, 6, 30, 45], [6, 30, 7, 45, 75], [7, 15, 8, 50, 95], [8, 0, 9, 45, 105],
    [9, 40, 11, 10, 90], [10, 25, 12, 5, 100], [11, 50, 13, 20, 90], [12, 15, 14, 45, 150],
    [13, 30, 16, 0, 150], [14, 10, 17, 25, 195],
  ];
  elapsed.forEach(([hour, minute, endHour, endMinute, elapsedMinutes], idx) => {
    items.push({
      id: `space:planet_parade:elap:${idx}`,
      type: "clock_time",
      hour,
      minute,
      endHour,
      endMinute,
      elapsedMinutes,
      mode: "elapsed",
      stepMinutes: 5,
      skills: ["time.elapsed"],
      cpa: idx < 5 ? "bridge" : idx < 10 ? "pictorial" : "abstract",
      place: "planet_parade",
      grade: "5",
      promptAudio: `space.planet_parade.elap.${idx}`,
      misconceptionTags: PRODUCIBLE_TAGS.clock_time,
    });
  });

  // 3. Comet Slide (G5, nova, coordinate_grid)
  const coords: ["plot" | "read" | "line_plot", number, number, { x: number; y: number }[] | undefined][] = [
    ["plot", 2, 3, undefined], ["plot", 4, 1, undefined], ["plot", 1, 5, undefined],
    ["plot", 5, 4, undefined], ["plot", 6, 2, undefined], ["plot", 3, 7, undefined],
    ["read", 2, 5, undefined], ["read", 4, 6, undefined], ["read", 7, 3, undefined],
    ["read", 8, 1, undefined], ["read", 5, 8, undefined], ["read", 9, 4, undefined],
    ["line_plot", 2, 3, [{ x: 1, y: 1 }, { x: 2, y: 3 }, { x: 4, y: 2 }]],
    ["line_plot", 3, 2, [{ x: 2, y: 1 }, { x: 3, y: 2 }, { x: 5, y: 1 }]],
    ["line_plot", 4, 3, [{ x: 1, y: 2 }, { x: 4, y: 3 }, { x: 6, y: 1 }]],
    ["line_plot", 5, 2, [{ x: 3, y: 1 }, { x: 5, y: 2 }, { x: 7, y: 2 }]],
  ];
  coords.forEach(([mode, targetX, targetY, points], idx) => {
    items.push({
      id: `space:comet_slide:coord:${idx}`,
      type: "coordinate_grid",
      mode,
      gridMax: 10,
      targetX,
      targetY,
      points,
      skills: ["data.line_plot"],
      cpa: idx < 6 ? "bridge" : idx < 12 ? "pictorial" : "abstract",
      place: "comet_slide",
      grade: "5",
      promptAudio: `space.comet_slide.coord.${idx}`,
      misconceptionTags: PRODUCIBLE_TAGS.coordinate_grid,
    });
  });

  // 4. Star Bridge (G5, twinkle, pattern_strip with rule)
  const rules: [Extract<Activity, { type: "pattern_strip" }>["mode"], TreetopPiece[], TreetopPiece[], TreetopPiece[], string][] = [
    ["extend", ["feather", "berry"], ["feather", "berry", "feather", "berry", "feather", "berry"], ["feather", "berry"], "Repeat A-B"],
    ["extend", ["flower", "leaf"], ["flower", "leaf", "flower", "leaf", "flower", "leaf"], ["flower", "leaf"], "Repeat A-B"],
    ["extend", ["feather", "feather", "berry"], ["feather", "feather", "berry", "feather", "feather", "berry"], ["feather", "feather", "berry"], "Repeat A-A-B"],
    ["extend", ["berry", "flower", "leaf"], ["berry", "flower", "leaf", "berry", "flower", "leaf"], ["berry", "flower", "leaf"], "Repeat A-B-C"],
    ["extend", ["feather", "berry", "flower"], ["feather", "berry", "flower", "feather", "berry", "flower"], ["feather", "berry", "flower"], "Repeat A-B-C"],
    ["unit", ["feather", "berry", "leaf"], ["feather", "berry", "leaf", "feather", "berry", "leaf"], ["feather", "berry", "leaf"], "Find unit A-B-C"],
    ["unit", ["flower", "leaf", "leaf"], ["flower", "leaf", "leaf", "flower", "leaf", "leaf"], ["flower", "leaf", "leaf"], "Find unit A-B-B"],
    ["unit", ["berry", "feather"], ["berry", "feather", "berry", "feather"], ["berry", "feather"], "Find unit A-B"],
    ["grow", ["feather", "berry"], ["feather", "berry", "feather", "berry", "berry"], ["feather", "berry", "berry", "berry"], "Rule: +1 berry each group"],
    ["grow", ["flower", "leaf"], ["flower", "leaf", "flower", "leaf", "leaf"], ["flower", "leaf", "leaf", "leaf"], "Rule: +1 leaf each group"],
    ["grow", ["berry", "flower"], ["berry", "flower", "flower", "berry", "flower", "flower", "flower"], ["berry", "flower", "flower", "flower", "flower"], "Rule: +1 flower each group"],
    ["grow", ["leaf", "feather"], ["leaf", "feather", "leaf", "feather", "feather"], ["leaf", "feather", "feather", "feather"], "Rule: +1 feather each group"],
    ["copy", ["flower", "berry", "feather"], ["flower", "berry", "feather", "flower", "berry", "feather"], ["flower", "berry", "feather", "flower", "berry", "feather"], "Mirror A-B-C"],
    ["copy", ["leaf", "berry", "berry"], ["leaf", "berry", "berry", "leaf", "berry", "berry"], ["leaf", "berry", "berry", "leaf", "berry", "berry"], "Mirror A-B-B"],
  ];
  rules.forEach(([mode, unit, shown, answer, rule], idx) => {
    items.push({
      id: `space:star_bridge:pat:${idx}`,
      type: "pattern_strip",
      mode,
      unit,
      shown,
      answer,
      rule,
      skills: ["operations.patterns"],
      cpa: idx < 5 ? "bridge" : idx < 10 ? "pictorial" : "abstract",
      place: "star_bridge",
      grade: "5",
      promptAudio: `space.star_bridge.pat.${idx}`,
      misconceptionTags: PRODUCIBLE_TAGS.pattern_strip,
    });
  });

  return items;
}

export function mathAdvItems(): Activity[] {
  return [...sunnySavannaItems(), ...polarIceItems(), ...starlitSpaceItems()];
}
