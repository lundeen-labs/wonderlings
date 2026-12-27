import type { IDBPDatabase } from "idb";
import { DB_NAME, type WonderlingsDB } from "./db";
import { childDbName, ensureFirstChild, getActiveChild, openChildDB, putChildRow } from "./children";
import { LEARNER_KEY } from "./learner";
import type { ChildRow } from "./learnerTypes";
import { type ExportOptions, exportSnapshot, importSnapshot, writeChild } from "./transfer";
import { type ChildSnapshotV4, type SnapshotV4, snapshotSchema } from "./transferSchemas";

/**
 * The whole device's backup (snapshot v4): every child, the device's sound settings and who was playing. Names
 * travel only inside each child's `profile`, as in v3, and never in a file name. Older files (v1 to v3) hold one
 * child and restore into the child who is playing, through today's one-child path.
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

/** One child's part of the file. Reads only. */
async function exportChild(db: IDBPDatabase<WonderlingsDB>, row: ChildRow, options: ExportOptions): Promise<ChildSnapshotV4> {
  const { version: _v3, ...body } = await exportSnapshot(db, options);
  const learner = await db.get("learner", LEARNER_KEY);
  const levels = await db.getAll("levels");
  return { ...body, id: row.id, order: row.order, ...(learner ? { learner: { ...learner } } : {}), levels };
}

/**
 * Read every child into a v4 file. Inputs: the device database and what the grown-up chose to include (applied to
 * every child). Writes nothing except child 1's list row on an install that has none yet.
 */
export async function exportBackup(device: IDBPDatabase<WonderlingsDB>, options: ExportOptions = {}): Promise<SnapshotV4> {
  const rows = await ensureFirstChild(device);
  const children: ChildSnapshotV4[] = [];
  for (const row of rows) children.push(await withChildDb(device, row, (db) => exportChild(db, row, options)));
  const sound = await device.get("device", DEVICE_SETTINGS_KEY);
  return {
    version: 4,
    exportedAt: new Date().toISOString(),
    ...(sound && typeof sound === "object" ? { device: sound as Record<string, unknown> } : {}),
    activeChild: (await getActiveChild(device, rows)).id,
    children,
  };
}

/** What a restore did: one child replaced from an older file, or every child in a v4 file. */
export type RestoreResult = { kind: "one"; childId: string } | { kind: "all"; childIds: string[] };

/**
 * Restore a backup file. Inputs: the device database, the child who is playing (row and open database) and the
 * parsed file. The whole file is validated before anything is written.
 * - v1, v2, v3: replaces the playing child only; every other child is untouched.
 * - v4: each child in the file replaces that child's own database; a child this device lacks is added (a list row and
 *   a new database); no child on the device is deleted, even when the file lacks it. The device's sound settings
 *   come from the file when it has them; who is playing does not change.
 */
export async function importBackup(
  device: IDBPDatabase<WonderlingsDB>,
  active: { row: ChildRow; db: IDBPDatabase<WonderlingsDB> },
  raw: unknown,
  now: number = Date.now(),
): Promise<RestoreResult> {
  const snap = snapshotSchema.parse(raw); // throws before any write
  if (snap.version !== 4) {
    await importSnapshot(active.db, snap);
    return { kind: "one", childId: active.row.id };
  }
  const rows = await ensureFirstChild(device, now);
  for (const child of snap.children) {
    let row = rows.find((r) => r.id === child.id);
    if (!row) {
      row = { id: child.id, order: child.order, dbName: childDbName(child.id), createdAt: now };
      await putChildRow(device, row);
      rows.push(row);
    }
    if (row.dbName === active.db.name) await writeChild(active.db, child);
    else await withChildDb(device, row, (db) => writeChild(db, child));
  }
  if (snap.device) await device.put("device", snap.device, DEVICE_SETTINGS_KEY);
  return { kind: "all", childIds: snap.children.map((c) => c.id) };
}
