import { z } from "zod/mini";

/**
 * The Zod schemas for every backup version the app can read (zod/mini). v1 carries SM-2 facts, v2
 * the continuous-learning state, v3 the child's profile and rewards. A file is checked against the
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
  name: z.string().check(z.minLength(1), z.maxLength(20)), // the child's name, already validated when it was set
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

export const snapshotSchema = z.discriminatedUnion("version", [v1SnapshotSchema, v2SnapshotSchema, v3SnapshotSchema]); // any supported version

/** A v1 fact row in the retired SM-2 shape. */
export type Sm2Fact = z.infer<typeof sm2FactSchema>;
