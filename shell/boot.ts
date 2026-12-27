import type { IDBPDatabase } from "idb";
import type { SkillId } from "../core/types";
import {
  getChoices,
  getCollection,
  getNameAudio,
  getOwnedRewards,
  getProfile,
  getSetting,
  type NameAudioRow,
  type WonderlingsDB,
} from "../persistence/db";
import { loadSettings, type Settings } from "../settings/settings";
import type { MasteryState } from "../mastery/select";
import { isDueForReview } from "../mastery/retention";
import { dueBeats } from "../story/progress";
import { WONDERLINGS } from "../rewards/catalog";
import { needsPlacement } from "../placement/placement";
import type { Choices } from "../rewards/ChooserView";

/** The settings-store key saying the name screen has been shown once (true even when the grown-up skipped it). */
export const NAME_ASKED_KEY = "nameAsked";

/** The settings-store key holding the story moments already shown (story/progress.ts beat keys). */
export const STORY_SEEN_KEY = "storySeen";

/**
 * The story's saved memory: the moments already shown, and the mastered skills due for review.
 * A learner from before the story existed (progress but no saved moments) is not greeted with a
 * backlog of thank-yous: the moments already earned count as seen; the prologue still plays.
 */
export async function loadStoryMemory(
  db: IDBPDatabase<WonderlingsDB>,
  masteryRows: readonly { skill: SkillId; pKnown: number; lastSeenAt?: number }[],
  ownedIds: readonly string[],
): Promise<{ seen: Set<string>; due: Set<SkillId> }> {
  const raw = await getSetting(db, STORY_SEEN_KEY);
  const now = Date.now();
  const due = new Set(
    masteryRows.filter((r) => r.lastSeenAt !== undefined && isDueForReview({ pKnown: r.pKnown }, now - (r.lastSeenAt ?? now))).map((r) => r.skill),
  );
  if (Array.isArray(raw)) return { seen: new Set(raw.filter((k): k is string => typeof k === "string")), due };
  const pKnown = Object.fromEntries(masteryRows.map((r) => [r.skill, r.pKnown]));
  const earned = new Set(WONDERLINGS.filter((m) => ownedIds.includes(m.id)).map((m) => m.skill));
  const backlog = dueBeats({ pKnown, earned }).filter((b) => b.kind === "place_helped" || b.kind === "land_helped").map((b) => b.key);
  return { seen: new Set(backlog), due };
}

/** Everything the shell shows for one child, read from that child's database. */
export interface ChildState {
  settings: Settings; // calm, motion, sound and the first-launch flags
  mastery: MasteryState; // P(known) per skill
  owned: Set<string>; // Wonderlings collected
  storySeen: Set<string>; // story moments already shown
  dueReview: Set<SkillId>; // mastered skills due for review
  childName: string | null; // the name, when a grown-up gave one
  nameAudio: NameAudioRow | undefined; // the grown-up's recording of it
  rewardIds: Set<string>; // every reward owned
  choices: Choices; // background, theme and buddy picks
  /** Where the first-launch name screen goes next: the warm-up when it is still owed, else the map. */
  afterName: "placement" | "home";
  /** The screen to open on: the name screen (first launch), the warm-up, or the map. */
  firstView: "name" | "placement" | "home";
}

/**
 * Read one child's state for the shell. Input: the child's open database (and, optionally, the
 * settings already worked out for it). Reads only, writes nothing.
 */
export async function loadChildState(db: IDBPDatabase<WonderlingsDB>, settings?: Settings): Promise<ChildState> {
  const loadedSettings = settings ?? (await loadSettings(db));
  const masteryRows = await db.getAll("mastery");
  const mastery: MasteryState = {};
  for (const row of masteryRows) mastery[row.skill] = { pKnown: row.pKnown };
  const collected = await getCollection(db);
  const { seen, due } = await loadStoryMemory(db, masteryRows, collected.map((c) => c.id));
  const attempts = await db.count("attempts");
  const profile = await getProfile(db); // the child's name, when given
  const nameAsked = (await getSetting(db, NAME_ASKED_KEY)) === true; // the name screen has been shown before
  const placement = needsPlacement({ placementDone: loadedSettings.placementDone, masteryRows: masteryRows.length, attempts }); // a first launch still owes the warm-up
  return {
    settings: loadedSettings,
    mastery,
    owned: new Set(collected.map((c) => c.id)),
    storySeen: seen,
    dueReview: due,
    childName: profile?.name ?? null,
    nameAudio: await getNameAudio(db),
    rewardIds: new Set((await getOwnedRewards(db)).map((r) => r.id)),
    choices: (await getChoices(db)) as Choices,
    afterName: placement ? "placement" : "home",
    firstView: !profile && !nameAsked ? "name" : placement ? "placement" : "home", // the grown-up is asked for the name once, before anything else
  };
}
