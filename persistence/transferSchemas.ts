import { z } from "zod/mini";
import { GRADES } from "../core/grade";

/**
 * The Zod schemas for every backup version the app can read (zod/mini). v1 carries SM-2 facts, v2
 * the continuous-learning state, v3 the child's profile and rewards, v4 every child on the device, v5 the check schedule, attempt kinds and level peaks. A file is checked against the
 * one schema its `version` names before anything is written.
 */

const masteryRowSchema = z.object({
  skill: z.string(), // the skill id
  pKnown: z.number(), // BKT probability known
  lastSeenAt: z.optional(z.number()), // last practice time, when recorded
});

// v2+ facts: the DSR (Difficulty/Stability/Retrievability) scheduler shape.
const dsrFactSchema = z.object({
  factId: z.string(), // e.g. "fact:7+6"
  stability: z.number(), // days until recall drops to target
  difficulty: z.number(), // 1-10 difficulty
  lastReviewedAt: z.number(), // epoch ms
  dueAt: z.number(), // epoch ms the fact is due
  reps: z.number(), // reviews so far
});

// v1 facts: the retired SM-2 scheduler shape (migrated on import).
const sm2FactSchema = z.object({
  factId: z.string(), // fact id
  repetitions: z.number(), // SM-2 repetitions
  intervalDays: z.number(), // SM-2 interval
  ease: z.number(), // SM-2 ease factor
  dueAt: z.number(), // epoch ms due
});

const attemptSchema = z.object({
  activityId: z.string(), // which item
  skills: z.array(z.string()), // skills it practised
  correct: z.boolean(), // first-try correct
  predicted: z.number(), // predicted success before answering
  ts: z.number(), // epoch ms answered
  strategy: z.optional(z.string()), // the strategy tag a board derived, when it derived one (mastery/strategy.ts)
  kind: z.optional(z.enum(["practice", "review", "check", "twin", "thinking", "round", "warmup"])), // v5: what the question was
});

const collectionRowSchema = z.object({
  id: z.string(), // Wonderling id
  unlockedAt: z.number(), // epoch ms earned
});

const keyValueSchema = z.object({
  key: z.string(), // the row's key
  value: z.unknown(), // whatever was stored
});

const profileSchema = z.object({
  name: z.string().check(z.minLength(1), z.refine((n) => [...n].length <= 20)), // the child's name, 1-20 characters counted as checkName counts them (code points, not UTF-16 units)
  updatedAt: z.number(), // epoch ms of the last change
});

const nameAudioSchema = z.object({
  base64: z.string(), // the recording's bytes as base64
  mime: z.string(), // its media type
  durationMs: z.number(), // how long it plays
  recordedAt: z.number(), // epoch ms it was recorded
});

const ownedRewardSchema = z.object({
  id: z.string(), // reward id
  kind: z.enum(["sticker", "character", "background", "theme"]), // reward sort
  earnedAt: z.number(), // epoch ms earned
});

const v1SnapshotSchema = z.object({
  version: z.literal(1), // the first format
  mastery: z.array(masteryRowSchema), // mastery rows
  facts: z.array(sm2FactSchema), // SM-2 facts
  collection: z.array(collectionRowSchema), // Wonderlings
  settings: z.optional(z.array(keyValueSchema)), // settings, when present
});

const v2SnapshotSchema = z.object({
  version: z.literal(2), // the continuous-learning format
  mastery: z.array(masteryRowSchema), // mastery rows
  facts: z.array(dsrFactSchema), // DSR facts
  collection: z.array(collectionRowSchema), // Wonderlings
  attempts: z.optional(z.array(attemptSchema)), // response log
  settings: z.optional(z.array(keyValueSchema)), // settings
});

const v3SnapshotSchema = z.extend(v2SnapshotSchema, {
  version: z.literal(3), // the profile-and-rewards format
  profile: z.optional(profileSchema), // the name, unless left out
  nameAudio: z.optional(nameAudioSchema), // the recording, only when opted in
  rewardsOwned: z.array(ownedRewardSchema), // owned rewards
  choices: z.array(keyValueSchema), // the child's picks
});

/** The formats that hold one child (v1 to v3): they restore into the child who is playing. */
export const olderSnapshotSchema = z.discriminatedUnion("version", [v1SnapshotSchema, v2SnapshotSchema, v3SnapshotSchema]);

// v4: the learner row is loose, so fields a later build adds pass through.
const learnerSchema = z.looseObject({
  gradePicked: z.nullable(z.enum([...GRADES, "not_sure"])), // the grade picked, "not sure", or never asked
  readAloud: z.enum(["auto", "always", "tap"]), // read-aloud preference
  heldLands: z.array(z.string()), // land ids
  updatedAt: z.number(), // epoch ms of the last change
});

const levelSchema = z.object({
  skill: z.string(), // any skill id
  level: z.string(), // the level as text
  setAt: z.number(), // epoch ms it was set
  peak: z.optional(z.string()), // v5: the highest level reached
});

// v5: the check schedule per skill (rules/checks.ts).
const checkSchema = z.object({
  skill: z.string(), // any skill id
  stage: z.enum(["learning", "check3", "spot21", "spot56", "kept", "probably"]), // where the skill is
  dueAt: z.nullable(z.number()), // epoch ms the next check question is due
  right: z.number(), // right answers in the current 3-question check
  wrong: z.number(), // wrong answers in it
  heldAt: z.optional(z.number()), // when step one was reached
  everHeld: z.boolean(), // later skills stay unlocked
  from: z.optional(z.enum(["legacy", "warmup"])), // made from an old save or by the warm-up
  failedAt: z.optional(z.number()), // when its 3-question check last failed
});

/** One child in a v4 file: a v3 body (no version) plus the child's id, order, learner row and levels. */
const childV4Schema = z.extend(z.omit(v3SnapshotSchema, { version: true }), {
  id: z.string().check(z.regex(/^child-\d+$/)), // "child-1", "child-2", ... (never a name)
  order: z.number(), // picker order
  uid: z.optional(z.string().check(z.minLength(1), z.maxLength(64))), // the child's random device-independent id (restore matches on it)
  learner: z.optional(learnerSchema), // grade, read-aloud, held lands
  levels: z.optional(z.array(levelSchema)), // level per skill
});

const v4SnapshotSchema = z.object({
  version: z.literal(4), // the every-child format
  exportedAt: z.optional(z.string()), // when the file was written
  device: z.optional(z.looseObject({})), // the device's sound settings (checked again when loaded)
  activeChild: z.optional(z.string()), // who was playing
  children: z.array(childV4Schema), // every child
});

/** One child in a v5 file: a v4 child plus its check schedule (attempt kinds and level peaks ride in the shared rows). */
const childV5Schema = z.extend(childV4Schema, {
  checks: z.optional(z.array(checkSchema)), // the check schedule per skill
});

const v5SnapshotSchema = z.extend(v4SnapshotSchema, {
  version: z.literal(5), // the level-and-practice-rules format
  children: z.array(childV5Schema), // every child
});

export const snapshotSchema = z.discriminatedUnion("version", [v1SnapshotSchema, v2SnapshotSchema, v3SnapshotSchema, v4SnapshotSchema, v5SnapshotSchema]); // any supported version

/** A file in one of the one-child formats (v1 to v3). */
export type OlderSnapshot = z.infer<typeof olderSnapshotSchema>;
/** One child's part of a v4 file. */
export type ChildSnapshotV4 = z.infer<typeof childV4Schema>;
/** One child's part of a v5 file. */
export type ChildSnapshotV5 = z.infer<typeof childV5Schema>;
/** A whole v5 file, the format written today. */
export type SnapshotV5 = z.infer<typeof v5SnapshotSchema>;

/** A v1 fact row in the retired SM-2 shape. */
export type Sm2Fact = z.infer<typeof sm2FactSchema>;
