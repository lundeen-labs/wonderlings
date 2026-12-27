import type { IDBPDatabase } from "idb";
import { DB_NAME, openWonderlingsDB, type WonderlingsDB } from "./db";
import type { ChildRow } from "./learnerTypes";

/**
 * The children on this device. The device database "mathlings" holds the list (`children` store, no names) and the
 * active child (`device` store). Child 1 is "mathlings" itself, untouched; every later child has a database of its
 * own, "mathlings.child.<id>", opened through the same upgrade ladder. This module adds children and never deletes
 * one: deleting a child would delete a save.
 */

/** The first child's id: the child whose progress is in "mathlings". */
export const FIRST_CHILD_ID = "child-1";

/** The device-store key naming the child who is playing. */
const ACTIVE_CHILD_KEY = "activeChild";

/** The database a child's progress lives in. Input: the child's id. */
export function childDbName(id: string): string {
  return id === FIRST_CHILD_ID ? DB_NAME : `${DB_NAME}.child.${id}`;
}

/** Every child on the device, in picker order. Input: the device database. */
export async function listChildren(device: IDBPDatabase<WonderlingsDB>): Promise<ChildRow[]> {
  const rows = await device.getAll("children");
  return rows.sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
}

/**
 * Make sure child 1 is on the list (an install from before child profiles has progress but no list). Writes the
 * row only when the list is empty, so running it again changes nothing. Returns the list.
 */
export async function ensureFirstChild(device: IDBPDatabase<WonderlingsDB>, now: number = Date.now()): Promise<ChildRow[]> {
  const tx = device.transaction("children", "readwrite");
  if ((await tx.store.count()) === 0) await tx.store.put({ id: FIRST_CHILD_ID, order: 0, dbName: DB_NAME, createdAt: now });
  await tx.done;
  return listChildren(device);
}

/**
 * Add a child: a new list row and a new database with the full schema. Ids count up and are never reused.
 * Input: the device database. Returns the new child's row.
 */
export async function addChild(device: IDBPDatabase<WonderlingsDB>, now: number = Date.now()): Promise<ChildRow> {
  const existing = await ensureFirstChild(device, now);
  const used = existing.map((c) => Number(/^child-(\d+)$/.exec(c.id)?.[1] ?? 0));
  const id = `child-${Math.max(0, ...used) + 1}`;
  const row: ChildRow = { id, order: Math.max(-1, ...existing.map((c) => c.order)) + 1, dbName: childDbName(id), createdAt: now };
  const childDb = await openWonderlingsDB(row.dbName); // creates the database with today's stores
  childDb.close();
  await device.put("children", row);
  return row;
}

/** Put a child on the list as it is (a restore bringing a child this device lacks). Input: the row to keep. */
export async function putChildRow(device: IDBPDatabase<WonderlingsDB>, row: ChildRow): Promise<void> {
  await device.put("children", row);
}

/**
 * The child who is playing: the saved id when it is on the list, else the first child. Input: the device database
 * and the list. Returns the child's row.
 */
export async function getActiveChild(device: IDBPDatabase<WonderlingsDB>, children: readonly ChildRow[]): Promise<ChildRow> {
  const saved = await device.get("device", ACTIVE_CHILD_KEY);
  return children.find((c) => c.id === saved) ?? children[0] ?? { id: FIRST_CHILD_ID, order: 0, dbName: DB_NAME, createdAt: 0 };
}

/** Remember who is playing, for the next launch. Input: the device database and the child's id. */
export async function setActiveChild(device: IDBPDatabase<WonderlingsDB>, id: string): Promise<void> {
  await device.put("device", id, ACTIVE_CHILD_KEY);
}

/** Open a child's database. Input: the child's row. The caller closes it (unless it is the device database). */
export function openChildDB(row: ChildRow): Promise<IDBPDatabase<WonderlingsDB>> {
  return openWonderlingsDB(row.dbName);
}
