import type { IDBPDatabase } from "idb";
import type { SkillId } from "../core/types";
import { getCollection, type WonderlingsDB } from "../persistence/db";
import { getChecks, getLearner, putLearner } from "../persistence/learner";
import { WONDERLINGS } from "../rewards/catalog";
import { finishedLands, heldLandsAfter } from "../story/finished";

/**
 * Fill a child's `learner.heldLands` from the finished rule (`story/finished.ts`), from what the child's database
 * already holds: P(known) per skill, the Wonderlings collected and the check rows ever held (the same skills the
 * map counts as held). Run at boot and on a switch (so an old save gets its held lands the first time it opens)
 * and after every answer. Writes only when a land is newly finished; never takes a land off the list.
 * Input: the child's open database. Returns the held lands.
 */
export async function syncHeldLands(db: IDBPDatabase<WonderlingsDB>, now: number = Date.now()): Promise<string[]> {
  const pKnown: Record<SkillId, number> = {};
  for (const row of await db.getAll("mastery")) pKnown[row.skill] = row.pKnown;
  const owned = new Set((await getCollection(db)).map((c) => c.id));
  const earned = new Set<SkillId>(WONDERLINGS.filter((w) => owned.has(w.id)).map((w) => w.skill));
  for (const row of await getChecks(db)) if (row.everHeld) earned.add(row.skill);
  const saved = (await getLearner(db)).heldLands;
  const next = heldLandsAfter(saved, finishedLands(pKnown, earned));
  if (next === null) return saved;
  await putLearner(db, { heldLands: next }, now);
  return next;
}
