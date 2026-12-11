import { z } from "zod/mini";
import type { Activity } from "../core/types";

const cpa = z.enum(["concrete", "pictorial", "abstract"]);
const op = z.enum(["+", "-"]);

const base = {
  id: z.string().check(z.minLength(1)),
  skills: z.array(z.string().check(z.minLength(1))).check(z.minLength(1)),
  cpa,
  promptAudio: z.string().check(z.minLength(1)),
  misconceptionTags: z.optional(z.array(z.string())),
};

const exprSchema = z.union([
  z.int(),
  z.strictObject({ left: z.int(), op, right: z.int() }),
]);

export const activitySchema = z.discriminatedUnion("type", [
  z.strictObject({ ...base, type: z.literal("ten_frame_build"), target: z.int().check(z.minimum(0), z.maximum(20)), frames: z.union([z.literal(1), z.literal(2)]), layout: z.optional(z.literal("chain")) }),
  z.strictObject({ ...base, type: z.literal("number_line_jump"), start: z.int(), target: z.int(), step: z.optional(z.int()) }),
  z.strictObject({ ...base, type: z.literal("make_ten"), addend: z.int().check(z.minimum(1), z.maximum(9)) }),
  z.strictObject({ ...base, type: z.literal("base_ten_compose"), value: z.int().check(z.minimum(0), z.maximum(100)) }),
  z.strictObject({ ...base, type: z.literal("balance_equation"), left: exprSchema, right: exprSchema, missing: z.enum(["left", "right", "neither"]), unknown: z.optional(z.enum(["left", "right"])) }),
  z.strictObject({ ...base, type: z.literal("compare_quantity"), a: z.int(), b: z.int() }),
  z.strictObject({ ...base, type: z.literal("fact_recall"), fact: z.tuple([z.int(), op, z.int()]) }),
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
