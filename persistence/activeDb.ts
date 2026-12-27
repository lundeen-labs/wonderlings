import type { IDBPDatabase } from "idb";
import type { WonderlingsDB } from "./db";

let active: IDBPDatabase<WonderlingsDB> | null = null;

/**
 * The playing child's open database, for screens that only read from it (a land page's level badge). Set by the
 * shell when a child's database opens and cleared when it closes; null before boot and between children.
 */
export function setActiveDb(db: IDBPDatabase<WonderlingsDB> | null): void {
  active = db;
}

/** The playing child's open database, or null. */
export function activeDb(): IDBPDatabase<WonderlingsDB> | null {
  return active;
}
