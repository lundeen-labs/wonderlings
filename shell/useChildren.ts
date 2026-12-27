import { type RefObject, useCallback, useRef, useState } from "react";
import { setActiveDb } from "../persistence/activeDb"; // the playing child's database, for read-only screens
import type { IDBPDatabase } from "idb";
import { DB_NAME, putNameAudio, putProfile, putSetting, type WonderlingsDB } from "../persistence/db";
import { addChild as addChildRow, FIRST_CHILD_ID, getActiveChild, listChildren, openChildDB, setActiveChild } from "../persistence/children";
import { putLearner } from "../persistence/learner";
import type { ChildRow, GradePick } from "../persistence/learnerTypes";
import { exportBackup, importBackup, type OneChildTarget } from "../persistence/transferDevice";
import { adoptRestoredSound, loadChildSettings, saveChildSettings } from "../settings/deviceSettings";
import type { Settings } from "../settings/settings";
import type { NewChild } from "../profile/AddChildView";
import { bootDevice, type ChildState, type ChildSummary, loadChildState, loadChildSummaries, NAME_ASKED_KEY, openChild } from "./boot";

/**
 * The children on this device, for the shell: the device database, the playing child's database (the shell's `dbRef`,
 * which every session and save uses, kept up to date here), the picker's list, and the actions that change who is playing. Child 1's database
 * is the device database itself, so it is closed only once.
 */
export function useChildren(dbRef: RefObject<IDBPDatabase<WonderlingsDB> | null>) {
  const deviceRef = useRef<IDBPDatabase<WonderlingsDB> | null>(null); // "mathlings": the list, the device settings, child 1
  const activeRef = useRef<ChildRow | null>(null); // the playing child's row
  const [kids, setKids] = useState<ChildSummary[]>([]); // every child's name, recording and grade
  const [activeId, setActiveId] = useState<string>(FIRST_CHILD_ID); // who is playing

  /** Close the playing child's database unless it is the device's own. */
  const closeChild = useCallback(() => {
    if (dbRef.current && dbRef.current !== deviceRef.current) dbRef.current.close();
    dbRef.current = null;
    setActiveDb(null);
  }, [dbRef]);

  /** Re-read the picker's list (after adding a child, a restore or a name or grade change). */
  const refreshKids = useCallback(async () => {
    const device = deviceRef.current;
    if (!device) return;
    try {
      setKids(await loadChildSummaries(device, await listChildren(device)));
    } catch (err) {
      console.warn("Could not re-read the children (the app may be closing):", err); // never logs a name
    }
  }, []);

  /** Boot: open everything. Returns the playing child's state and whether to ask who is playing (2+ children). */
  const boot = useCallback(async (): Promise<{ state: ChildState; ask: boolean; close: () => void }> => {
    const booted = await bootDevice();
    const close = () => {
      closeChild(); // whichever child is playing by then
      booted.device.close();
      deviceRef.current = null;
    };
    deviceRef.current = booted.device;
    dbRef.current = booted.db;
    setActiveDb(booted.db); // read by the land pages' level badge
    activeRef.current = booted.active;
    setKids(booted.children);
    setActiveId(booted.active.id);
    return { state: booted.state, ask: booted.children.length >= 2, close };
  }, [dbRef, closeChild]);

  /** Play as another child: closes the old child's database, opens the new one and remembers the choice. */
  const switchTo = useCallback(
    async (id: string): Promise<ChildState | null> => {
      const device = deviceRef.current;
      if (!device) return null;
      const row = await getActiveChild(device, (await listChildren(device)).filter((c) => c.id === id));
      closeChild();
      const { db, state } = await openChild(device, row);
      dbRef.current = db;
      setActiveDb(db);
      activeRef.current = row;
      setActiveId(row.id);
      await setActiveChild(device, row.id);
      return state;
    },
    [dbRef, closeChild],
  );

  /** Add a child with a name, recording and grade, in a new database of the child's own. Returns the new id. */
  const addChild = useCallback(
    async (child: NewChild): Promise<string | null> => {
      const device = deviceRef.current;
      if (!device) return null;
      const row = await addChildRow(device);
      const db = await openChildDB(row);
      try {
        await putProfile(db, { name: child.name, updatedAt: Date.now() });
        if (child.audio) await putNameAudio(db, child.audio);
        await putSetting(db, NAME_ASKED_KEY, true); // the name was asked when the child was added
        await putLearner(db, { gradePicked: child.grade });
      } finally {
        db.close();
      }
      await refreshKids();
      return row.id;
    },
    [refreshKids],
  );

  /**
   * Answer a child's grade question (the grown-ups' card, the hub's one-time question, or first launch for the
   * playing child): a grade is saved; null ("not now") keeps the grade unpicked. Either way the question is marked
   * asked, so the hub never asks it again. No progress is touched.
   */
  const setGrade = useCallback(
    async (id: string, grade: GradePick) => {
      const device = deviceRef.current;
      if (!device) return;
      const row = (await listChildren(device)).find((c) => c.id === id);
      if (!row) return;
      const patch = grade === null ? { gradeAsked: true } : { gradePicked: grade, gradeAsked: true };
      if (dbRef.current && row.id === activeRef.current?.id) await putLearner(dbRef.current, patch);
      else if (row.dbName === DB_NAME) await putLearner(device, patch);
      else {
        const db = await openChildDB(row);
        await putLearner(db, patch);
        db.close();
      }
      await refreshKids();
    },
    [dbRef, refreshKids],
  );

  /** Save the settings: sound for the device, the rest for the playing child. */
  const saveSettings = useCallback(async (s: Settings) => {
    if (deviceRef.current && dbRef.current) await saveChildSettings(deviceRef.current, dbRef.current, s);
  }, [dbRef]);

  /** Download the whole device's backup file (every child, snapshot v4). The file name never holds a child's name. */
  const downloadBackup = useCallback(async () => {
    const device = deviceRef.current;
    if (!device) return;
    const text = JSON.stringify(await exportBackup(device), null, 2);
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "wonderlings-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  /** Restore a backup file (an older one into the child the grown-up chose); returns the playing child's state, re-read. */
  const restore = useCallback(
    async (raw: unknown, into?: OneChildTarget): Promise<ChildState | null> => {
      const device = deviceRef.current;
      const db = dbRef.current;
      const row = activeRef.current;
      if (!device || !db || !row) return null;
      const result = await importBackup(device, { row, db }, raw, Date.now(), into);
      if (result.kind === "one" && result.childId === row.id) await adoptRestoredSound(device, db); // an older file's volume comes back with the playing child
      await refreshKids();
      return loadChildState(db, await loadChildSettings(device, db)); // the playing child, through the connection already open
    },
    [dbRef, refreshKids],
  );

  return { kids, activeId, boot, switchTo, addChild, setGrade, saveSettings, downloadBackup, restore, refreshKids };
}
