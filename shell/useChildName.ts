import { type RefObject, useCallback, useState } from "react";
import type { IDBPDatabase } from "idb";
import { deleteNameAudio, deleteProfile, type NameAudioRow, putNameAudio, putProfile, putSetting, type WonderlingsDB } from "../persistence/db";
import { NAME_ASKED_KEY } from "./boot";

/**
 * The playing child's name and the grown-up's recording of it, for the shell: the values the characters say, and
 * the three things a grown-up can do on the name screen. Each writes only the playing child's database (`dbRef`);
 * the shell decides which screen comes next. The name is child data: nothing here logs it or sends it anywhere.
 */
export function useChildName(dbRef: RefObject<IDBPDatabase<WonderlingsDB> | null>) {
  const [childName, setChildName] = useState<string | null>(null); // null until a grown-up gives one
  const [nameAudio, setNameAudio] = useState<NameAudioRow | undefined>(undefined); // the recording, when there is one

  /** Show a child's name as read at boot, a restore or a switch. */
  const show = useCallback((name: string | null, audio: NameAudioRow | undefined) => {
    setChildName(name);
    setNameAudio(audio);
  }, []);

  /**
   * Save the name a grown-up typed (and the recording, when made). Writes the profile and nameAudio stores (a null
   * recording deletes any old one) and marks the name screen as shown.
   */
  const save = useCallback(
    async (name: string, audio: NameAudioRow | null) => {
      const db = dbRef.current;
      if (db) {
        await putProfile(db, { name, updatedAt: Date.now() }); // the name, child data on this device only
        if (audio) await putNameAudio(db, audio); // the grown-up's recording of it
        else await deleteNameAudio(db); // no recording now: an old one goes
        await putSetting(db, NAME_ASKED_KEY, true); // never asked again on its own
      }
      show(name, audio ?? undefined); // the characters say it from now on, in this voice when recorded
    },
    [dbRef, show],
  );

  /** Go on without a name: the screen is marked as shown so it never comes back on its own. */
  const skip = useCallback(async () => {
    const db = dbRef.current;
    if (db) await putSetting(db, NAME_ASKED_KEY, true); // asked once, answered "later"
  }, [dbRef]);

  /** Remove the name and its recording (grown-ups' hub). Deletes both stores' rows together. */
  const remove = useCallback(async () => {
    const db = dbRef.current;
    if (db) await deleteProfile(db); // the name and the recording, together
    show(null, undefined); // lines go back to their no-name form
  }, [dbRef, show]);

  return { childName, nameAudio, show, save, skip, remove };
}
