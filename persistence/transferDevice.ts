import type { IDBPDatabase } from "idb";
import { DB_NAME, type WonderlingsDB } from "./db";
import { childDbName, ensureFirstChild, getActiveChild, newChildUid, nextChildId, nextChildOrder, openChildDB, putChildRow } from "./children";
import { LEARNER_KEY } from "./learner";
import type { ChildRow } from "./learnerTypes";
import { type ExportOptions, exportSnapshot, importSnapshot, writeChild } from "./transfer";
import { type ChildSnapshotV5, type SnapshotV5, snapshotSchema } from "./transferSchemas";

/**
 * The whole device's backup (snapshot v5 since step 3; v4 still reads): every child, the device's sound settings and who was playing. Names
 * travel only inside each child's `profile`, as in v3, and never in a file name. Older files (v1 to v3) hold one
 * child and restore into the child who is playing, through today's one-child path. Each child carries its random
 * `uid`, which is how a restore tells this device's children from another device's.
 */

/** The device-store key of the sound settings (settings/deviceSettings.ts writes it). */
const DEVICE_SETTINGS_KEY = "deviceSettings";

/** Run `use` on a child's database: the device's own connection for child 1, else a connection opened and closed here. */
async function withChildDb<T>(device: IDBPDatabase<WonderlingsDB>, row: ChildRow, use: (db: IDBPDatabase<WonderlingsDB>) => Promise<T>): Promise<T> {
  if (row.dbName === DB_NAME) return use(device);
  const db = await openChildDB(row);
  try {
    return await use(db);
  } finally {
    db.close();
  }
}

/**
 * Whether a child has nothing to lose: no name, no progress, no attempts and no rewards (a new install's child 1).
 * Only such a child may take a file child with the same id but another uid. Reads only.
 */
async function isBlank(db: IDBPDatabase<WonderlingsDB>): Promise<boolean> {
  const stores = ["profile", "mastery", "facts", "attempts", "collection", "rewardsOwned"] as const;
  for (const store of stores) if ((await db.count(store)) > 0) return false;
  return true;
}

/** One child's part of the file. Reads only. */
async function exportChild(db: IDBPDatabase<WonderlingsDB>, row: ChildRow, options: ExportOptions): Promise<ChildSnapshotV5> {
  const { version: _v3, ...body } = await exportSnapshot(db, options);
  const learner = await db.get("learner", LEARNER_KEY);
  const levels = await db.getAll("levels");
  const checks = await db.getAll("checks");
  return { ...body, id: row.id, order: row.order, ...(row.uid ? { uid: row.uid } : {}), ...(learner ? { learner: { ...learner } } : {}), levels, checks };
}

/**
 * Read every child into a v4 file. Inputs: the device database and what the grown-up chose to include (applied to
 * every child). Writes nothing except child 1's list row on an install that has none yet.
 */
export async function exportBackup(device: IDBPDatabase<WonderlingsDB>, options: ExportOptions = {}): Promise<SnapshotV5> {
  const rows = await ensureFirstChild(device);
  const children: ChildSnapshotV5[] = [];
  for (const row of rows) children.push(await withChildDb(device, row, (db) => exportChild(db, row, options)));
  const sound = await device.get("device", DEVICE_SETTINGS_KEY);
  return {
    version: 5,
    exportedAt: new Date().toISOString(),
    ...(sound && typeof sound === "object" ? { device: sound as Record<string, unknown> } : {}),
    activeChild: (await getActiveChild(device, rows)).id,
    children,
  };
}

/** What a restore did: one child replaced from an older file, or every child in a v4 or v5 file. */
export type RestoreResult = { kind: "one"; childId: string } | { kind: "all"; childIds: string[] };

/**
 * Restore a backup file. Inputs: the device database, the child who is playing (row and open database) and the
 * parsed file. The whole file is validated before anything is written.
 * - v1, v2, v3: replaces the playing child only; every other child is untouched.
 * - v4, v5: children are matched by `uid`, never by `id` (ids count up on every device, so another tablet's child-2 is
 *   a different child). A file child whose uid is on this device replaces that child's database; any other file child
 *   (an unknown uid, or a file written before uids) is added as a new child with the next free id, unless this
 *   device's child with the same id is blank (no name, progress or rewards: a new install), which then takes it. No
 *   child on the device is deleted, and none with anything to lose is overwritten by another device's child. The device's sound settings come from the file when it has
 *   them; who is playing does not change.
 *
 * Each child is written in its own transaction, so a storage error (a full disk) part way can leave earlier children
 * restored and later ones not. List rows are written only after every child is, so a failed restore never lists a
 * child whose database is empty.
 */
export async function importBackup(
  device: IDBPDatabase<WonderlingsDB>,
  active: { row: ChildRow; db: IDBPDatabase<WonderlingsDB> },
  raw: unknown,
  now: number = Date.now(),
): Promise<RestoreResult> {
  const snap = snapshotSchema.parse(raw); // throws before any write
  if (snap.version !== 4 && snap.version !== 5) {
    await importSnapshot(active.db, snap);
    return { kind: "one", childId: active.row.id };
  }
  const rows = await ensureFirstChild(device, now);
  const added: ChildRow[] = []; // new or re-labelled list rows, written after every child's database
  const childIds: string[] = [];
  for (const child of snap.children) {
    let row = child.uid ? rows.find((r) => r.uid === child.uid) : undefined;
    const sameId = rows.find((r) => r.id === child.id);
    if (!row && sameId && !childIds.includes(sameId.id) && (await withChildDb(device, sameId, isBlank))) {
      row = { ...sameId, uid: child.uid ?? sameId.uid ?? newChildUid() }; // a blank child (a new install) takes the file's child
      added.push(row);
    }
    if (!row) {
      const id = nextChildId([...rows, ...added]);
      row = { id, order: nextChildOrder([...rows, ...added]), dbName: childDbName(id), createdAt: now, uid: child.uid ?? newChildUid() };
      added.push(row);
    }
    if (row.dbName === active.db.name) await writeChild(active.db, child);
    else await withChildDb(device, row, (db) => writeChild(db, child));
    childIds.push(row.id);
  }
  for (const row of added) await putChildRow(device, row);
  if (snap.device) await device.put("device", snap.device, DEVICE_SETTINGS_KEY);
  return { kind: "all", childIds };
}
