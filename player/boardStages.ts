import type { Activity, CpaLevel } from "../core/types";
import { hintsFor } from "../content/hintLibrary";
import { isSpatialActivity } from "../manipulatives/abstractSentence";

/** Every stage: objects, pictures, numbers. */
const ALL: readonly CpaLevel[] = ["concrete", "pictorial", "abstract"];

/**
 * Boards that need the screen's whole width: on a sideways phone their words sit in the short top band, which has
 * no room for a worked example's steps above the board (`ActivityPlayer` lays them out the same way).
 */
export const WIDE_BOARDS: ReadonlySet<Activity["type"]> = new Set<Activity["type"]>(["number_path", "bar_model", "add_three"]);

/**
 * The stages a board can draw an item at (step 3, design section 3.6). The five spatial boards draw objects,
 * pictures and the number sentence (`AbstractPad`), and the fact pad shows objects on request, so they follow
 * the object-picture-number order; every other board draws its question one way, its authored stage.
 */
export function renderableStages(item: Activity): readonly CpaLevel[] {
  return isSpatialActivity(item) || item.type === "fact_recall" ? ALL : [item.cpa];
}

/**
 * Whether a new skill's worked round can be shown for this item: its worked hint has steps, and its board leaves
 * room for them beside or above it on every screen (not the full-width boards).
 */
export function canShowWorked(item: Activity): boolean {
  return !WIDE_BOARDS.has(item.type) && (hintsFor(item).worked.workedExample?.steps.length ?? 0) > 0;
}
