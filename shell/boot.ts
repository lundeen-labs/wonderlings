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
import { loadChildSettings } from "../settings/deviceSettings";
import { DB_NAME, openWonderlingsDB } from "../persistence/db";
import { ensureFirstChild, getActiveChild, openChildDB } from "../persistence/children";
import { getChecks, getLearner } from "../persistence/learner";
import type { ChildRow, GradePick } from "../persistence/learnerTypes";
import type { MasteryState } from "../mastery/select";
import { checkFromLegacy, dueChecks } from "../rules/checks"; // reviews are due by the check schedule (step 3)
import { dueBeats } from "../story/progress";
import { WONDERLINGS } from "../rewards/catalog";
import { needsPlacement } from "../placement/firstLaunch";
import type { Choices } from "../rewards/ChooserView";
import { syncHeldLands } from "./heldLands";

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
): Promise<{ seen: Set<string>; due: Set<SkillId>; held: Set<SkillId> }> {
  const raw = await getSetting(db, STORY_SEEN_KEY);
  const now = Date.now();
  // Due by the step 3 check schedule; a mastered skill an older save holds without a check row yet is read as
  // the row the first session will write for it (checkFromLegacy, the same rows `openCheckBook` writes), so
  // its old review date still counts.
  const saved = await getChecks(db);
  const have = new Set(saved.map((r) => r.skill));
  const legacy = masteryRows.filter((r) => !have.has(r.skill)).flatMap((r) => checkFromLegacy(r, now) ?? []);
  const rows = [...saved, ...legacy];
  const due = new Set(dueChecks(rows, now).map((r) => r.skill));
  const held = new Set(rows.filter((r) => r.everHeld).map((r) => r.skill)); // once held: a failed check shows no loss
  if (Array.isArray(raw)) return { seen: new Set(raw.filter((k): k is string => typeof k === "string")), due, held };
  const pKnown = Object.fromEntries(masteryRows.map((r) => [r.skill, r.pKnown]));
  const earned = new Set(WONDERLINGS.filter((m) => ownedIds.includes(m.id)).map((m) => m.skill));
  const backlog = dueBeats({ pKnown, earned }).filter((b) => b.kind === "place_helped" || b.kind === "land_helped").map((b) => b.key);
  return { seen: new Set(backlog), due, held };
}

/** The check schedule as the map reads it: skills due for review, and skills ever held (they keep their stars). */
export interface StoryChecks {
  due: ReadonlySet<SkillId>;
  held: ReadonlySet<SkillId>;
}

/** No checks yet (before the boot has read them). */
export const NO_CHECKS: StoryChecks = { due: new Set(), held: new Set() };

/** Everything the shell shows for one child, read from that child's database. */
export interface ChildState {
  settings: Settings; // calm, motion, sound and the first-launch flags
  mastery: MasteryState; // P(known) per skill
  owned: Set<string>; // Wonderlings collected
  storySeen: Set<string>; // story moments already shown
  dueReview: Set<SkillId>; // mastered skills due for review
  everHeld: Set<SkillId>; // skills ever held (step one reached): helped for stamps and stars even after a failed check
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
  const { seen, due, held } = await loadStoryMemory(db, masteryRows, collected.map((c) => c.id));
  const attempts = await db.count("attempts");
  const profile = await getProfile(db); // the child's name, when given
  const nameAsked = (await getSetting(db, NAME_ASKED_KEY)) === true; // the name screen has been shown before
  const warmupDone = (await getLearner(db)).warmupDone?.math === true; // math's warm-up has run (step 3)
  const placement = needsPlacement({ placementDone: loadedSettings.placementDone, warmupDone, masteryRows: masteryRows.length, attempts }); // a first launch still owes the warm-up
  return {
    settings: loadedSettings,
    mastery,
    owned: new Set(collected.map((c) => c.id)),
    storySeen: seen,
    dueReview: due,
    everHeld: held,
    childName: profile?.name ?? null,
    nameAudio: await getNameAudio(db),
    rewardIds: new Set((await getOwnedRewards(db)).map((r) => r.id)),
    choices: (await getChoices(db)) as Choices,
    afterName: placement ? "placement" : "home",
    firstView: !profile && !nameAsked ? "name" : placement ? "placement" : "home", // the grown-up is asked for the name once, before anything else
  };
}

/** One child as the picker and the grown-ups' card show them: name, recording and grade, never progress. */
export interface ChildSummary {
  id: string; // the child's id
  name: string | null; // the name, when given
  nameAudio: NameAudioRow | undefined; // its recording
  grade: GradePick; // the grade picked, or null
  /** A child who already plays and has no grade, never asked: the grown-ups' hub asks once (`gradeQuestionFor`). */
  askGrade: boolean;
}

/**
 * Whether the grown-ups' hub should ask a child's grade: none picked, never asked (first launch's question,
 * answered or skipped, counts), and the child already plays (some mastery or an attempt). A new child is asked when
 * added, and a fresh install on first launch, so neither is asked here.
 */
export async function gradeQuestionFor(db: IDBPDatabase<WonderlingsDB>): Promise<boolean> {
  const learner = await getLearner(db);
  if (learner.gradePicked !== null || learner.gradeAsked === true) return false;
  return (await db.count("mastery")) > 0 || (await db.count("attempts")) > 0;
}

/** Run `use` on a child's database: the device connection for child 1, else one opened and closed here. */
async function readChild<T>(device: IDBPDatabase<WonderlingsDB>, row: ChildRow, use: (db: IDBPDatabase<WonderlingsDB>) => Promise<T>): Promise<T> {
  if (row.dbName === DB_NAME) return use(device);
  const db = await openChildDB(row);
  try {
    return await use(db);
  } finally {
    db.close();
  }
}

/** Every child's name, recording and grade, in picker order. Input: the device database and the list. */
export async function loadChildSummaries(device: IDBPDatabase<WonderlingsDB>, rows: readonly ChildRow[]): Promise<ChildSummary[]> {
  const out: ChildSummary[] = [];
  for (const row of rows) {
    out.push(
      await readChild(device, row, async (db) => ({
        id: row.id,
        name: (await getProfile(db))?.name ?? null,
        nameAudio: await getNameAudio(db),
        grade: (await getLearner(db)).gradePicked,
        askGrade: await gradeQuestionFor(db),
      })),
    );
  }
  return out;
}

/**
 * Open a child for play: the child's database (the device connection itself for child 1) and the child's state,
 * with the device's sound settings. Fills the child's held lands from their progress first (an old save gets them
 * the first time it opens). The caller closes the database when it is not the device's.
 */
export async function openChild(device: IDBPDatabase<WonderlingsDB>, row: ChildRow): Promise<{ db: IDBPDatabase<WonderlingsDB>; state: ChildState }> {
  const db = row.dbName === DB_NAME ? device : await openChildDB(row);
  void syncHeldLands(db).catch(() => undefined); // fills an older save's held lands; nothing on the first screen waits for it
  return { db, state: await loadChildState(db, await loadChildSettings(device, db)) };
}

/** What the app has after booting: the device database, the children, the one playing, and that child's state. */
export interface DeviceBoot {
  device: IDBPDatabase<WonderlingsDB>;
  children: ChildSummary[];
  active: ChildRow;
  db: IDBPDatabase<WonderlingsDB>;
  state: ChildState;
}

/**
 * Boot the app: open the device database ("mathlings", which is child 1's), make sure child 1 is on the list, read
 * who was playing (child 1 when that id is gone), open that child and read the children for the picker.
 */
export async function bootDevice(): Promise<DeviceBoot> {
  const device = await openWonderlingsDB();
  const rows = await ensureFirstChild(device);
  const active = await getActiveChild(device, rows);
  const { db, state } = await openChild(device, active);
  return { device, children: await loadChildSummaries(device, rows), active, db, state };
}
