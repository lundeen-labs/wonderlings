import { z } from "zod";
import type { Activity } from "../core/types";

const cpa = z.enum(["concrete", "pictorial", "abstract"]);
const op = z.enum(["+", "-"]);

const base = {
  id: z.string().min(1),
  skills: z.array(z.string().min(1)).min(1),
  cpa,
  promptAudio: z.string().min(1),
  misconceptionTags: z.array(z.string()).optional(),
  place: z.string().min(1).optional(),
};

const piece = z.enum(["feather", "berry", "flower", "leaf", "mango"]); // a Toucan Treetops piece

const exprSchema = z.union([
  z.number().int(),
  z.object({ left: z.number().int(), op, right: z.number().int() }).strict(),
]);

export const activitySchema = z.discriminatedUnion("type", [
  z.object({ ...base, type: z.literal("ten_frame_build"), target: z.number().int().min(0).max(20), frames: z.union([z.literal(1), z.literal(2)]), layout: z.literal("chain").optional() }).strict(),
  z.object({ ...base, type: z.literal("number_line_jump"), start: z.number().int(), target: z.number().int(), step: z.number().int().optional() }).strict(),
  z.object({ ...base, type: z.literal("make_ten"), addend: z.number().int().min(1).max(9) }).strict(),
  z.object({ ...base, type: z.literal("base_ten_compose"), value: z.number().int().min(0).max(100) }).strict(),
  z.object({ ...base, type: z.literal("balance_equation"), left: exprSchema, right: exprSchema, missing: z.enum(["left", "right", "neither"]), unknown: z.enum(["left", "right"]).optional() }).strict(),
  z.object({ ...base, type: z.literal("compare_quantity"), a: z.number().int(), b: z.number().int() }).strict(),
  z.object({ ...base, type: z.literal("fact_recall"), fact: z.tuple([z.number().int(), op, z.number().int()]) }).strict(),
  z.object({ ...base, type: z.literal("number_path"), start: z.number().int().min(1).max(120), target: z.number().int().min(1).max(120), step: z.union([z.literal(1), z.literal(10)]) }).strict(),
  z.object({ ...base, type: z.literal("bar_model"), parts: z.tuple([z.number().int().min(1).max(10), z.number().int().min(1).max(10)]), action: z.enum(["join", "leave"]), unknown: z.enum(["result", "change", "start"]) }).strict(),
  z.object({ ...base, type: z.literal("add_three"), addends: z.tuple([z.number().int().min(1).max(9), z.number().int().min(1).max(9), z.number().int().min(1).max(9)]) }).strict(),
  z.object({ ...base, type: z.literal("pattern_strip"), mode: z.enum(["copy", "extend", "unit", "grow"]), unit: z.array(piece).min(2).max(3), shown: z.array(piece).min(2).max(12), answer: z.array(piece).min(1).max(6) }).strict(),
  z.object({ ...base, type: z.literal("sort_bins"), mode: z.enum(["sort", "match"]), items: z.array(piece).min(2).max(9), bins: z.array(piece).min(2).max(6) }).strict(),
  z.object({ ...base, type: z.literal("number_bond"), whole: z.number().int().min(1).max(10), parts: z.tuple([z.number().int().min(0).max(10), z.number().int().min(0).max(10)]), missing: z.enum(["whole", "part"]) }).strict(),
  z.object({ ...base, type: z.literal("quick_look"), count: z.number().int().min(1).max(10), arrangement: z.enum(["dice", "ten_frame", "fingers", "domino", "scatter"]), groups: z.array(z.number().int().min(1).max(10)).min(1).max(3) }).strict(),
]);

export type ActivityParsed = z.infer<typeof activitySchema>;

// Compile-time guarantee that the schema and the hand-written type agree.
const _typeCheck: Activity = {} as ActivityParsed;
void _typeCheck;

export function parseActivity(input: unknown): ActivityParsed {
  return activitySchema.parse(input);
}

export function safeParseActivity(input: unknown) {
  return activitySchema.safeParse(input);
}
