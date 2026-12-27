import { useCallback, useState } from "react";
import { backupKind, type OneChildTarget } from "../persistence/transferDevice";

/** What the grown-up sees after choosing a file: nothing yet, the "which child?" questions, or a result line. */
export interface RestoreFlow {
  /** The file read, waiting for the grown-up to say which child it is for (an older one-child file), or null. */
  pending: { raw: unknown } | null;
  /** The result in words ("restored", or why not), shown in a status line; null before any file. */
  message: string | null;
  /** A file was chosen: read it, then restore it at once (every child) or ask which child (one child). */
  pickFile: (file: File) => Promise<void>;
  /** The grown-up confirmed the child: restore the waiting file into it. */
  confirm: (into: OneChildTarget) => Promise<void>;
  /** The grown-up cancelled: nothing is restored. */
  cancel: () => void;
}

/**
 * The restore steps of the grown-ups' hub. A file is read and checked (`backupKind`) before anything is written; a
 * whole-device file (v4, v5) restores at once, and an older one-child file (v1 to v3) waits for the grown-up to
 * pick the child and confirm. Input: the shell's restore, which writes and re-reads the playing child.
 */
export function useRestoreFlow(onRestore: (raw: unknown, into?: OneChildTarget) => Promise<void>): RestoreFlow {
  const [pending, setPending] = useState<{ raw: unknown } | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const restore = useCallback(
    async (raw: unknown, into?: OneChildTarget) => {
      setPending(null);
      try {
        await onRestore(raw, into);
        setMessage("The backup is restored.");
      } catch (err) {
        console.warn("Could not restore the backup:", err); // the error only, never the file
        setMessage("The backup could not be restored.");
      }
    },
    [onRestore],
  );

  const pickFile = useCallback(
    async (file: File) => {
      setMessage(null);
      let raw: unknown;
      let kind: "one" | "all";
      try {
        raw = JSON.parse(await file.text());
        kind = backupKind(raw);
      } catch {
        setMessage("That file is not a Wonderlings backup. Nothing was changed.");
        return;
      }
      if (kind === "one") setPending({ raw });
      else await restore(raw);
    },
    [restore],
  );

  const confirm = useCallback(async (into: OneChildTarget) => {
    if (pending) await restore(pending.raw, into);
  }, [pending, restore]);

  const cancel = useCallback(() => setPending(null), []);

  return { pending, message, pickFile, confirm, cancel };
}
