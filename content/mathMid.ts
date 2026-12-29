/**
 * Curated PK–5 Math content packs for Sky Isles (Grade 2), Sunny Desert (Grade 2),
 * and Snowy Mountains (Grade 3). Strict 1-animal = 1-activity-type invariant.
 */

import type { Activity, CoinKind, CpaLevel, TreetopPiece } from "../core/types";
import { PRODUCIBLE_TAGS } from "../player/diagnose";

const SORT_PIECES: readonly TreetopPiece[] = ["mango", "berry", "flower", "leaf", "feather"];

function deal(kinds: readonly TreetopPiece[], counts: readonly number[]): TreetopPiece[] {
  const left = [...counts];
  const out: TreetopPiece[] = [];
  while (left.some((n) => n > 0)) {
    for (let i = kinds.length - 1; i >= 0; i--) if (left[i] > 0) { out.push(kinds[i]); left[i]--; }
  }
  return out;
}

export function skyIslesItems(): Activity[] {
  const items: Activity[] = [];
  const twoCounts: [number, number][] = [[2, 3], [4, 2], [3, 1], [1, 4], [3, 3]];
  const threeCounts: [number, number, number][] = [[1, 2, 3], [3, 1, 2], [2, 3, 1], [2, 2, 1], [3, 2, 2]];
  let k = 0;
  for (let i = 0; i < SORT_PIECES.length; i++) {
    for (let j = i + 1; j < SORT_PIECES.length; j++) {
      const c = twoCounts[k % twoCounts.length];
      const bins: TreetopPiece[] = [SORT_PIECES[i], SORT_PIECES[j]];
      items.push({ id: `sky:cloud_meadow:sort:${bins.map((b, idx) => `${b}${c[idx]}`).join("-")}`, type: "sort_bins", mode: "sort", items: deal(bins, c), bins, skills: ["data.picture_graph"], cpa: k % 2 === 0 ? "concrete" : "pictorial", place: "cloud_meadow", grade: "2", promptAudio: `sky.cloud_meadow.sort.${k}`, misconceptionTags: PRODUCIBLE_TAGS.sort_bins });
      k++;
    }
  }
  k = 0;
  for (let i = 0; i < SORT_PIECES.length; i++) {
    for (let j = i + 1; j < SORT_PIECES.length; j++) {
      for (let m = j + 1; m < SORT_PIECES.length; m++) {
        const c = threeCounts[k % threeCounts.length];
        const bins: TreetopPiece[] = [SORT_PIECES[i], SORT_PIECES[j], SORT_PIECES[m]];
        items.push({ id: `sky:cloud_meadow:bar:${bins.map((b, idx) => `${b}${c[idx]}`).join("-")}`, type: "sort_bins", mode: "sort", items: deal(bins, c), bins, skills: ["data.bar_graph"], cpa: k % 3 === 0 ? "bridge" : "pictorial", place: "cloud_meadow", grade: "2", promptAudio: `sky.cloud_meadow.bar.${k}`, misconceptionTags: PRODUCIBLE_TAGS.sort_bins });
        k++;
      }
    }
  }
  for (const kind of ["berry", "mango"] as const) {
    for (let chicks = 2; chicks <= 5; chicks++) {
      items.push({ id: `sky:cloud_meadow:match:${kind}:${chicks}`, type: "sort_bins", mode: "match", items: Array.from({ length: chicks + 1 }, () => kind), bins: Array.from({ length: chicks }, () => kind), skills: ["data.picture_graph"], cpa: "concrete", place: "cloud_meadow", grade: "2", promptAudio: `sky.cloud_meadow.match.${kind}.${chicks}`, misconceptionTags: PRODUCIBLE_TAGS.sort_bins });
    }
  }
  const lengthSpecs: [number, number, number, string][] = [
    [0, 4, 4, "measurement.compare_length"], [0, 7, 7, "measurement.compare_length"], [0, 10, 10, "measurement.compare_length"], [0, 12, 12, "measurement.compare_length"],
    [2, 8, 6, "measurement.length_units"], [3, 11, 8, "measurement.length_units"], [5, 14, 9, "measurement.length_units"], [4, 15, 11, "measurement.length_units"],
    [1, 13, 12, "measurement.ruler"], [0, 18, 18, "measurement.ruler"], [6, 18, 12, "measurement.ruler"], [8, 20, 12, "measurement.ruler"],
    [12, 5, -7, "measurement.ruler"], [16, 9, -7, "measurement.ruler"], [20, 11, -9, "measurement.ruler"], [24, 15, -9, "measurement.ruler"],
  ];
  lengthSpecs.forEach(([start, target, step, skill], idx) => {
    items.push({ id: `sky:kite_ridge:len:${idx}:${start}-${target}`, type: "number_line_jump", start, target, step, max: Math.max(20, start, target), unit: "length", skills: [skill], cpa: idx < 5 ? "concrete" : idx < 11 ? "bridge" : "pictorial", place: "kite_ridge", grade: "2", promptAudio: `sky.kite_ridge.len.${start}.${target}`, misconceptionTags: PRODUCIBLE_TAGS.number_line_jump });
  });
  const triples: [[number, number, number], string, CpaLevel][] = [
    [[2, 3, 5], "measurement.length_problems", "concrete"], [[4, 2, 4], "measurement.length_problems", "concrete"],
    [[5, 5, 3], "skip_count.fives_tens", "concrete"], [[5, 5, 5], "skip_count.fives_tens", "concrete"],
    [[6, 4, 5], "skip_count.fives_tens", "bridge"], [[7, 3, 8], "skip_count.fives_tens", "bridge"],
    [[8, 2, 6], "skip_count.fives_tens", "bridge"], [[9, 1, 7], "skip_count.fives_tens", "bridge"],
    [[3, 6, 4], "measurement.length_problems", "pictorial"], [[4, 7, 3], "measurement.length_problems", "pictorial"],
    [[6, 5, 4], "measurement.length_problems", "pictorial"], [[8, 5, 2], "skip_count.fives_tens", "pictorial"],
    [[5, 8, 5], "skip_count.fives_tens", "abstract"], [[7, 5, 5], "skip_count.fives_tens", "abstract"],
    [[9, 6, 1], "measurement.length_problems", "abstract"], [[8, 7, 3], "measurement.length_problems", "abstract"],
  ];
  triples.forEach(([addends, skill, cpa], idx) => {
    items.push({ id: `sky:balloon_port:three:${addends.join("-")}:${idx}`, type: "add_three", addends, skills: [skill], cpa, place: "balloon_port", grade: "2", promptAudio: `sky.balloon_port.three.${addends.join(".")}`, misconceptionTags: PRODUCIBLE_TAGS.add_three });
  });
  const clocks: [number, number, "read" | "set", 5 | 30 | 60, string][] = [
    [1, 0, "read", 60, "time.hour_half"], [3, 0, "read", 60, "time.hour_half"], [6, 0, "set", 60, "time.hour_half"], [9, 0, "set", 60, "time.hour_half"],
    [2, 30, "read", 30, "time.hour_half"], [5, 30, "read", 30, "time.hour_half"], [7, 30, "set", 30, "time.hour_half"], [11, 30, "set", 30, "time.hour_half"],
    [4, 15, "read", 5, "time.five_minutes"], [8, 45, "read", 5, "time.five_minutes"], [10, 20, "set", 5, "time.five_minutes"], [12, 5, "set", 5, "time.five_minutes"],
    [1, 35, "read", 5, "time.five_minutes"], [6, 50, "set", 5, "time.five_minutes"], [3, 25, "read", 5, "time.five_minutes"], [9, 55, "set", 5, "time.five_minutes"],
  ];
  clocks.forEach(([hour, minute, mode, stepMinutes, skill], idx) => {
    items.push({ id: `sky:sundial_peak:clock:${hour}-${minute}-${mode}`, type: "clock_time", hour, minute, mode, stepMinutes, skills: [skill], cpa: idx < 6 ? "concrete" : idx < 12 ? "bridge" : "pictorial", place: "sundial_peak", grade: "2", promptAudio: `sky.sundial_peak.clock.${hour}.${minute}`, misconceptionTags: PRODUCIBLE_TAGS.clock_time });
  });
  return items;
}

export function sunnyDesertItems(): Activity[] {
  const items: Activity[] = [];
  const pairs: [number, number, "objects" | "numerals", string][] = [
    [4, 7, "objects", "geometry.shapes_2d"], [8, 5, "objects", "geometry.shapes_2d"], [6, 6, "objects", "geometry.shapes_2d"], [9, 3, "objects", "geometry.shapes_2d"],
    [14, 19, "numerals", "geometry.shapes_2d"], [23, 21, "numerals", "geometry.shapes_2d"], [35, 35, "numerals", "geometry.shapes_2d"], [48, 52, "numerals", "geometry.shapes_2d"],
    [67, 61, "numerals", "geometry.shapes_3d"], [74, 83, "numerals", "geometry.shapes_3d"], [90, 90, "numerals", "geometry.shapes_3d"], [105, 98, "numerals", "geometry.shapes_3d"],
    [124, 142, "numerals", "geometry.shapes_3d"], [156, 156, "numerals", "geometry.shapes_3d"], [189, 179, "numerals", "geometry.shapes_3d"], [203, 230, "numerals", "geometry.shapes_3d"],
  ];
  pairs.forEach(([a, b, mode, skill], idx) => {
    items.push({ id: `desert:oasis:cmp:${a}v${b}:${idx}`, type: "compare_quantity", a, b, mode, aLabel: mode === "numerals" ? `${a}` : "Palm A", bLabel: mode === "numerals" ? `${b}` : "Palm B", skills: [skill], cpa: mode === "objects" ? "concrete" : idx < 10 ? "bridge" : "abstract", place: "oasis", grade: "2", promptAudio: `desert.oasis.cmp.${a}.${b}`, misconceptionTags: PRODUCIBLE_TAGS.compare_quantity });
  });
  const shapes: [Extract<Activity, { type: "shape_forge" }>["mode"], string[], string | number, string, string][] = [
    ["identify", ["triangle", "square", "circle"], "triangle", "3 straight sides", "geometry.attributes"], ["identify", ["square", "rectangle", "hexagon"], "hexagon", "6 straight sides", "geometry.attributes"],
    ["identify", ["pentagon", "triangle", "circle"], "pentagon", "5 corners", "geometry.attributes"], ["identify", ["rectangle", "triangle", "circle"], "rectangle", "4 square corners", "geometry.attributes"],
    ["sides", ["triangle"], 3, "Count every side", "geometry.attributes"], ["sides", ["square"], 4, "Count every side", "geometry.quadrilaterals"],
    ["sides", ["pentagon"], 5, "Count every side", "geometry.attributes"], ["sides", ["hexagon"], 6, "Count every side", "geometry.attributes"],
    ["corners", ["triangle"], 3, "Count every corner", "geometry.attributes"], ["corners", ["rectangle"], 4, "Count every corner", "geometry.quadrilaterals"],
    ["corners", ["trapezoid"], 4, "Count every corner", "geometry.quadrilaterals"], ["corners", ["pentagon"], 5, "Count every corner", "geometry.attributes"],
    ["dimension", ["cube", "square"], "solid", "A cube takes up space", "geometry.attributes"], ["dimension", ["circle", "sphere"], "flat", "A circle lies flat", "geometry.attributes"],
    ["classify", ["square", "rectangle", "trapezoid", "triangle"], "quadrilateral", "4-sided family", "geometry.quadrilaterals"], ["classify", ["rhombus", "square", "hexagon"], "quadrilateral", "Count 4 sides", "geometry.quadrilaterals"],
  ];
  shapes.forEach(([mode, list, target, promptHint, skill], idx) => {
    items.push({ id: `desert:cactus_garden:shape:${mode}:${idx}`, type: "shape_forge", mode, shapes: list, target, promptHint, skills: [skill], cpa: idx < 6 ? "concrete" : idx < 12 ? "pictorial" : "abstract", place: "cactus_garden", grade: "2", promptAudio: `desert.cactus_garden.shape.${idx}`, misconceptionTags: PRODUCIBLE_TAGS.shape_forge });
  });
  const arrays: [number, number, string][] = [
    [2, 2, "geometry.compose"], [2, 3, "geometry.compose"], [2, 4, "geometry.compose"], [2, 5, "geometry.compose"], [3, 2, "geometry.compose"], [3, 3, "geometry.compose"],
    [3, 4, "geometry.rows_columns"], [3, 5, "geometry.rows_columns"], [4, 2, "geometry.rows_columns"], [4, 3, "geometry.rows_columns"],
    [4, 4, "geometry.rows_columns"], [4, 5, "geometry.rows_columns"], [5, 3, "geometry.rows_columns"], [5, 5, "geometry.rows_columns"],
  ];
  arrays.forEach(([rows, cols, skill], idx) => {
    items.push({ id: `desert:dune_ridge:arr:${rows}x${cols}`, type: "array_grid", rows, cols, mode: "array", skills: [skill], cpa: idx < 6 ? "concrete" : idx < 11 ? "bridge" : "pictorial", place: "dune_ridge", grade: "2", promptAudio: `desert.dune_ridge.arr.${rows}.${cols}`, misconceptionTags: PRODUCIBLE_TAGS.array_grid });
  });
  const fracs: [number, number, string][] = [
    [1, 2, "fractions.halves_quarters"], [2, 2, "fractions.halves_quarters"], [1, 4, "fractions.halves_quarters"], [2, 4, "fractions.halves_quarters"], [3, 4, "fractions.halves_quarters"], [4, 4, "fractions.halves_quarters"],
    [1, 3, "fractions.thirds"], [2, 3, "fractions.thirds"], [3, 3, "fractions.thirds"], [1, 2, "fractions.halves_quarters"], [1, 4, "fractions.halves_quarters"], [3, 4, "fractions.halves_quarters"], [1, 3, "fractions.thirds"], [2, 3, "fractions.thirds"],
  ];
  fracs.forEach(([numerator, denominator, skill], idx) => {
    items.push({ id: `desert:sunset_tent:frac:${numerator}-${denominator}:${idx}`, type: "fraction_bar", mode: "build", numerator, denominator, skills: [skill], cpa: idx < 7 ? "concrete" : "pictorial", place: "sunset_tent", grade: "2", promptAudio: `desert.sunset_tent.frac.${numerator}.${denominator}`, misconceptionTags: PRODUCIBLE_TAGS.fraction_bar });
  });
  return items;
}

export function snowyMountainsItems(): Activity[] {
  const items: Activity[] = [];
  const hundreds = [105, 124, 150, 208, 236, 312, 340, 405, 427, 519, 560, 603, 725, 814, 902, 999];
  hundreds.forEach((value, idx) => {
    const skill = idx < 6 ? "place_value.hundreds" : idx < 11 ? "place_value.compare_three_digit" : "place_value.mental_ten_hundred";
    items.push({ id: `mountains:switchback_trail:h:${value}`, type: "base_ten_compose", value, mode: "hundreds", skills: [skill], cpa: idx < 6 ? "concrete" : idx < 12 ? "bridge" : "pictorial", place: "switchback_trail", grade: "3", promptAudio: `mountains.switchback_trail.h.${value}`, misconceptionTags: PRODUCIBLE_TAGS.base_ten_compose });
  });
  const bars: [[number, number], "join" | "leave", Extract<Activity, { type: "bar_model" }>["unknown"], string][] = [
    [[24, 15], "join", "result", "base_ten.add_100"], [[32, 26], "join", "result", "base_ten.add_100"], [[45, 22], "join", "change", "base_ten.add_100"], [[51, 18], "join", "change", "base_ten.add_100"],
    [[37, 25], "join", "result", "base_ten.add_100_regroup"], [[48, 36], "join", "result", "base_ten.add_100_regroup"], [[29, 44], "join", "start", "base_ten.add_100_regroup"], [[56, 27], "leave", "result", "base_ten.add_100_regroup"],
    [[64, 28], "leave", "change", "base_ten.add_100_regroup"], [[72, 35], "leave", "difference", "base_ten.add_100_regroup"], [[81, 46], "leave", "difference", "base_ten.add_100_regroup"], [[60, 25], "leave", "larger", "base_ten.add_100"],
    [[54, 19], "leave", "smaller", "base_ten.add_100"], [[43, 38], "join", "result", "base_ten.add_100_regroup"], [[67, 29], "join", "start", "base_ten.add_100_regroup"], [[90, 47], "leave", "difference", "base_ten.add_100_regroup"],
  ];
  bars.forEach(([parts, action, unknown, skill], idx) => {
    items.push({ id: `mountains:pine_hollow:bar:${idx}`, type: "bar_model", parts, action, unknown, skills: [skill], cpa: idx < 5 ? "concrete" : idx < 11 ? "bridge" : "pictorial", place: "pine_hollow", grade: "3", promptAudio: `mountains.pine_hollow.bar.${idx}`, misconceptionTags: PRODUCIBLE_TAGS.bar_model });
  });
  const mkExpr = (x: number | [number, "+" | "-", number]) => (typeof x === "number" ? x : { left: x[0], op: x[1], right: x[2] });
  const eqs: [number | [number, "+" | "-", number], number | [number, "+" | "-", number], "left" | "right", boolean][] = [
    [[42, "-", 12], 30, "right", false], [[65, "-", 25], 40, "right", false], [25, [50, "-", 25], "left", false], [38, [70, "-", 32], "left", false],
    [[40, "+", 25], [80, "-", 15], "right", false], [[90, "-", 30], [35, "+", 25], "left", false], [[100, "-", 40], [30, "+", 30], "right", false], [[120, "-", 50], [45, "+", 25], "right", false],
    [[50, "-", 20], 30, "right", true], [[80, "-", 35], 50, "right", true], [[200, "+", 100], [400, "-", 100], "right", true], [[150, "+", 50], 190, "right", true],
    [[90, "-", 40], [25, "+", 25], "right", true], [[300, "-", 120], 200, "right", true], [[75, "+", 25], [150, "-", 50], "right", true], [[60, "-", 18], 40, "right", true],
  ];
  eqs.forEach(([l, r, missing, judge], idx) => {
    items.push({ id: `mountains:snow_lodge:${judge ? "tf" : "bal"}:${idx}`, type: "balance_equation", left: mkExpr(l), right: mkExpr(r), missing, ...(judge ? { judge: true } : {}), skills: [idx % 8 < 4 ? "base_ten.subtract_100" : "base_ten.add_subtract_1000"], cpa: judge ? "abstract" : idx < 4 ? "bridge" : "abstract", place: "snow_lodge", grade: "3", promptAudio: `mountains.snow_lodge.eq.${idx}`, misconceptionTags: PRODUCIBLE_TAGS.balance_equation });
  });
  const allowed: CoinKind[] = ["penny", "nickel", "dime", "quarter", "dollar"];
  const coins: [number, "make" | "change", number | undefined, number | undefined, string][] = [
    [15, "make", undefined, undefined, "money.coins"], [25, "make", undefined, undefined, "money.coins"], [30, "make", undefined, undefined, "money.coins"], [40, "make", undefined, undefined, "money.coins"],
    [47, "make", undefined, undefined, "money.amounts"], [63, "make", undefined, undefined, "money.amounts"], [75, "make", undefined, undefined, "money.amounts"], [86, "make", undefined, undefined, "money.amounts"],
    [99, "make", undefined, undefined, "money.amounts"], [125, "make", undefined, undefined, "money.amounts"], [25, "change", 100, 75, "operations.two_step"], [35, "change", 100, 65, "operations.two_step"],
    [15, "change", 50, 35, "operations.two_step"], [40, "change", 100, 60, "operations.two_step"], [55, "change", 200, 145, "operations.two_step"], [18, "change", 100, 82, "operations.two_step"],
  ];
  coins.forEach(([targetCents, mode, paidCents, priceCents, skill], idx) => {
    items.push({ id: `mountains:summit_market:coin:${mode}:${targetCents}:${idx}`, type: "coin_tray", targetCents, mode, paidCents, priceCents, allowed, skills: [skill], cpa: idx < 5 ? "concrete" : idx < 11 ? "bridge" : "abstract", place: "summit_market", grade: "3", promptAudio: `mountains.summit_market.coin.${idx}`, misconceptionTags: PRODUCIBLE_TAGS.coin_tray });
  });
  return items;
}

export function mathMidItems(): Activity[] {
  return [...skyIslesItems(), ...sunnyDesertItems(), ...snowyMountainsItems()];
}
