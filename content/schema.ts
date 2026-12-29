/**
 * Zod runtime validation schemas mirroring the 28-type `Activity` union in
 * `core/activityTypes.ts`. Includes a compile-time mutual-assignability guard.
 */

import { z } from "zod";
import type { Activity } from "../core/types";

const grade = z.enum(["PK", "K", "1", "2", "3", "4", "5"]);
const cpa = z.enum(["concrete", "bridge", "pictorial", "abstract"]);
const op = z.enum(["+", "-", "*", "/"]);
const coinKind = z.enum(["penny", "nickel", "dime", "quarter", "dollar"]);
const scienceSim = z.enum([
  "push_pull",
  "ramp_target",
  "sun_shade",
  "heat_change",
  "light_beam",
  "sound_signal",
  "plant_needs",
  "fair_plant_test",
  "weather_forecast",
  "sky_cycle",
  "erosion_defense",
]);
const scienceDomain = z.enum([
  "habitats",
  "traits",
  "materials",
  "matter_states",
  "landforms",
  "water_cycle",
]);

const base = {
  id: z.string().min(1),
  skills: z.array(z.string().min(1)).min(1),
  cpa,
  promptAudio: z.string().min(1),
  misconceptionTags: z.array(z.string()).optional(),
  place: z.string().min(1).optional(),
  rung: z.number().int().min(0).optional(),
  grade: grade.optional(),
  variant: z.string().min(1).optional(),
};

const piece = z.enum(["feather", "berry", "flower", "leaf", "mango"]);

const exprSchema = z.union([
  z.number().finite(),
  z.object({ left: z.number().finite(), op, right: z.number().finite() }).strict(),
]);

export const activitySchema = z.discriminatedUnion("type", [
  // --- Existing 14 Math types ---
  z.object({ ...base, type: z.literal("ten_frame_build"), target: z.number().int().min(0).max(20), frames: z.union([z.literal(1), z.literal(2)]), layout: z.literal("chain").optional() }).strict(),
  z.object({
    ...base,
    type: z.literal("number_line_jump"),
    start: z.number().finite(),
    target: z.number().finite(),
    step: z.number().finite().optional(),
    max: z.number().finite().optional(),
    unit: z.enum(["ones", "fractions", "decimals", "length"]).optional(),
    denominator: z.number().int().positive().optional(),
  }).strict(),
  z.object({ ...base, type: z.literal("make_ten"), addend: z.number().int().min(1).max(9) }).strict(),
  z.object({
    ...base,
    type: z.literal("base_ten_compose"),
    value: z.number().finite().min(0).max(10000),
    mode: z.enum(["tens_ones", "hundreds", "decimals"]).optional(),
  }).strict(),
  z.object({
    ...base,
    type: z.literal("balance_equation"),
    left: exprSchema,
    right: exprSchema,
    missing: z.enum(["left", "right"]),
    judge: z.boolean().optional(),
    leftMissing: z.boolean().optional(),
    rightMissing: z.boolean().optional(),
  }).strict(),
  z.object({
    ...base,
    type: z.literal("compare_quantity"),
    a: z.number().finite(),
    b: z.number().finite(),
    aLabel: z.string().optional(),
    bLabel: z.string().optional(),
    mode: z.enum(["objects", "numerals"]).optional(),
  }).strict(),
  z.object({ ...base, type: z.literal("fact_recall"), fact: z.tuple([z.number().finite(), op, z.number().finite()]) }).strict(),
  z.object({ ...base, type: z.literal("number_path"), start: z.number().int().min(1).max(120), target: z.number().int().min(1).max(120), step: z.union([z.literal(1), z.literal(10)]) }).strict(),
  z.object({
    ...base,
    type: z.literal("bar_model"),
    parts: z.tuple([z.number().finite().min(0), z.number().finite().min(0)]),
    action: z.enum(["join", "leave"]),
    unknown: z.enum(["result", "change", "start", "difference", "larger", "smaller"]),
  }).strict(),
  z.object({ ...base, type: z.literal("add_three"), addends: z.tuple([z.number().int().min(1).max(9), z.number().int().min(1).max(9), z.number().int().min(1).max(9)]) }).strict(),
  z.object({
    ...base,
    type: z.literal("pattern_strip"),
    mode: z.enum(["copy", "extend", "unit", "grow"]),
    unit: z.array(piece).min(1).max(4),
    shown: z.array(piece).min(1).max(16),
    answer: z.array(piece).min(1).max(8),
    rule: z.string().optional(),
  }).strict(),
  z.object({ ...base, type: z.literal("sort_bins"), mode: z.enum(["sort", "match"]), items: z.array(piece).min(2).max(12), bins: z.array(piece).min(2).max(6) }).strict(),
  z.object({ ...base, type: z.literal("number_bond"), whole: z.number().int().min(1).max(20), parts: z.tuple([z.number().int().min(0).max(20), z.number().int().min(0).max(20)]), missing: z.enum(["whole", "part"]) }).strict(),
  z.object({ ...base, type: z.literal("quick_look"), count: z.number().int().min(1).max(10), arrangement: z.enum(["dice", "ten_frame", "fingers", "domino", "scatter"]), groups: z.array(z.number().int().min(1).max(10)).min(1).max(3) }).strict(),

  // --- 6 New Math types ---
  z.object({
    ...base,
    type: z.literal("clock_time"),
    hour: z.number().int().min(0).max(23),
    minute: z.number().int().min(0).max(59),
    mode: z.enum(["read", "set", "elapsed"]),
    endHour: z.number().int().min(0).max(23).optional(),
    endMinute: z.number().int().min(0).max(59).optional(),
    elapsedMinutes: z.number().int().min(0).optional(),
    stepMinutes: z.union([z.literal(1), z.literal(5), z.literal(30), z.literal(60)]).optional(),
  }).strict(),
  z.object({
    ...base,
    type: z.literal("shape_forge"),
    mode: z.enum(["identify", "sides", "corners", "dimension", "classify"]),
    shapes: z.array(z.string().min(1)).min(1),
    target: z.union([z.string().min(1), z.number().finite()]),
    promptHint: z.string().optional(),
  }).strict(),
  z.object({
    ...base,
    type: z.literal("array_grid"),
    rows: z.number().int().positive(),
    cols: z.number().int().positive(),
    layers: z.number().int().positive().optional(),
    mode: z.enum(["array", "area", "perimeter", "distributive", "volume"]),
  }).strict(),
  z.object({
    ...base,
    type: z.literal("fraction_bar"),
    mode: z.enum(["build", "compare", "equivalent", "add_unlike"]),
    numerator: z.number().int().min(0),
    denominator: z.number().int().positive(),
    otherNumerator: z.number().int().min(0).optional(),
    otherDenominator: z.number().int().positive().optional(),
  }).strict(),
  z.object({
    ...base,
    type: z.literal("coin_tray"),
    targetCents: z.number().int().min(0),
    mode: z.enum(["make", "change"]),
    paidCents: z.number().int().min(0).optional(),
    priceCents: z.number().int().min(0).optional(),
    allowed: z.array(coinKind).optional(),
  }).strict(),
  z.object({
    ...base,
    type: z.literal("coordinate_grid"),
    mode: z.enum(["plot", "read", "line_plot"]),
    gridMax: z.number().int().positive(),
    targetX: z.number().finite(),
    targetY: z.number().finite(),
    points: z.array(z.object({ x: z.number().finite(), y: z.number().finite() }).strict()).optional(),
  }).strict(),

  // --- 6 New Reading types (zero microphone) ---
  z.object({
    ...base,
    type: z.literal("rhyme_match"),
    mode: z.enum(["rhyme", "letter", "sight", "decode"]),
    cue: z.string().min(1),
    cueWord: z.string().optional(),
    choices: z.array(z.object({ id: z.string().min(1), label: z.string().min(1), word: z.string().optional(), symbol: z.string().optional() }).strict()).min(2),
    answerId: z.string().min(1),
  }).strict(),
  z.object({
    ...base,
    type: z.literal("syllable_drum"),
    mode: z.enum(["clap", "split"]),
    word: z.string().min(1),
    syllables: z.array(z.string().min(1)).min(1),
    choices: z.array(z.array(z.string().min(1)).min(1)).optional(),
  }).strict(),
  z.object({
    ...base,
    type: z.literal("sound_sort"),
    mode: z.enum(["initial", "final", "medial", "digraph"]),
    bins: z.array(z.string().min(1)).min(2),
    items: z.array(z.object({ id: z.string().min(1), word: z.string().min(1), bin: z.string().min(1) }).strict()).min(1),
  }).strict(),
  z.object({
    ...base,
    type: z.literal("sound_boxes"),
    word: z.string().min(1),
    phonemes: z.array(z.string().min(1)).min(1),
    boxCount: z.number().int().positive(),
  }).strict(),
  z.object({
    ...base,
    type: z.literal("word_build"),
    mode: z.enum(["blend", "swap", "cvc", "chain", "vowel"]),
    targetWord: z.string().min(1),
    tiles: z.array(z.string().min(1)).min(1),
    startWord: z.string().optional(),
    cue: z.string().optional(),
  }).strict(),
  z.object({
    ...base,
    type: z.literal("sentence_build"),
    mode: z.enum(["build", "grammar", "comprehend"]),
    passage: z.string().optional(),
    question: z.string().optional(),
    tokens: z.array(z.string().min(1)),
    answerTokens: z.array(z.string().min(1)),
    choices: z.array(z.object({ id: z.string().min(1), label: z.string().min(1) }).strict()).optional(),
    answerId: z.string().optional(),
  }).strict(),

  // --- 2 New Science inquiry types ---
  z.object({
    ...base,
    type: z.literal("science_lab"),
    sim: scienceSim,
    controlLabel: z.string().min(1),
    options: z.array(z.object({ id: z.string().min(1), label: z.string().min(1), effect: z.string().min(1) }).strict()).min(2),
    targetOptionId: z.string().min(1),
    predictQuestion: z.string().min(1),
    observeFact: z.string().min(1),
    explainOptions: z.array(z.object({ id: z.string().min(1), label: z.string().min(1) }).strict()).min(2),
    explainAnswerId: z.string().min(1),
  }).strict(),
  z.object({
    ...base,
    type: z.literal("science_sort"),
    domain: scienceDomain,
    bins: z.array(z.string().min(1)).min(2),
    items: z.array(z.object({ id: z.string().min(1), label: z.string().min(1), testNote: z.string().optional(), bin: z.string().min(1) }).strict()).min(1),
  }).strict(),
]);

export type ActivityParsed = z.infer<typeof activitySchema>;

// Compile-time guarantee that the schema and the hand-written type agree in both directions.
const _fromSchema: Activity = {} as ActivityParsed;
const _toSchema: ActivityParsed = {} as Activity;
void _fromSchema;
void _toSchema;

export function parseActivity(input: unknown): ActivityParsed {
  return activitySchema.parse(input);
}

export function safeParseActivity(input: unknown) {
  return activitySchema.safeParse(input);
}
