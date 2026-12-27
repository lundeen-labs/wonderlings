/**
 * The grown-up's two questions before an older backup (from before child profiles, so it holds one child) is
 * restored: which child it is for (each child on the device by name, or "a new child"), then a confirm step that
 * names that child and says what will happen. Nothing is replaced until "Yes" is tapped. Presentational: it only
 * fires callbacks, and the shell does the restore.
 */
import { useState } from "react";
import { jungleButton } from "../game/environment/ui";
import { childLabel } from "../profile/grades";

/** Where the backup goes: a child on the device, by id, or a new child (persistence's `OneChildTarget`). */
export type RestoreTarget = { kind: "child"; id: string } | { kind: "new" };

export interface RestoreChooserProps {
  /** Every child on the device, in picker order, with their name when given. */
  kids: readonly { id: string; name: string | null }[];
  /** The grown-up confirmed: restore into this child. */
  onConfirm: (target: RestoreTarget) => void;
  /** Leave without restoring anything. */
  onCancel: () => void;
}

/** The two steps described above. Returns the current step; holds only the child picked so far. */
export default function RestoreChooser({ kids, onConfirm, onCancel }: RestoreChooserProps) {
  const [target, setTarget] = useState<RestoreTarget | null>(null); // the child picked, before the confirm step

  if (target) {
    const index = target.kind === "child" ? kids.findIndex((k) => k.id === target.id) : -1;
    const label = index >= 0 ? childLabel(kids[index].name, index) : "";
    return (
      <section data-testid="restore-confirm-step" aria-labelledby="restore-confirm-title" className="jg-plaque flex flex-col gap-3 px-4 py-3">
        <h2 id="restore-confirm-title" className="m-0 text-2xl font-black [overflow-wrap:anywhere]">
          {target.kind === "new" ? "Add this backup as a new child?" : `Replace ${label}'s progress with this backup?`}
        </h2>
        <p className="m-0 text-lg leading-snug">
          {target.kind === "new"
            ? "A new child is added with the backup's progress. Every child already on this device stays as they are."
            : `Everything ${label} has now is replaced by the backup. The other children are not changed.`}
        </p>
        <div className="flex flex-wrap gap-3">
          <button type="button" data-testid="restore-confirm" data-wiggle="" onClick={() => onConfirm(target)} className={`${jungleButton.primary} max-w-full [overflow-wrap:anywhere]`}>
            {target.kind === "new" ? "Yes, add a new child" : `Yes, replace ${label}'s progress`}
          </button>
          <button type="button" data-testid="restore-back" data-wiggle="" onClick={() => setTarget(null)} className={jungleButton.secondary}>
            Back
          </button>
        </div>
      </section>
    );
  }

  return (
    <section data-testid="restore-chooser" aria-labelledby="restore-chooser-title" className="jg-plaque flex flex-col gap-3 px-4 py-3">
      <h2 id="restore-chooser-title" className="m-0 text-2xl font-black">
        Which child is this backup for?
      </h2>
      <p className="m-0 text-lg leading-snug">This backup is from before child profiles, so it holds one child's progress.</p>
      <div className="flex flex-wrap gap-3">
        {kids.map((kid, i) => (
          <button
            key={kid.id}
            type="button"
            data-testid={`restore-for-${kid.id}`}
            data-wiggle=""
            onClick={() => setTarget({ kind: "child", id: kid.id })}
            className={`${jungleButton.secondary} max-w-full [overflow-wrap:anywhere]`}
          >
            {childLabel(kid.name, i)}
          </button>
        ))}
        <button type="button" data-testid="restore-for-new" data-wiggle="" onClick={() => setTarget({ kind: "new" })} className={jungleButton.secondary}>
          A new child
        </button>
      </div>
      <button type="button" data-testid="restore-cancel" data-wiggle="" onClick={onCancel} className={`${jungleButton.secondary} self-start`}>
        Cancel
      </button>
    </section>
  );
}
