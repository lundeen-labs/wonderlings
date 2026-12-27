import type { GradePick } from "../persistence/learnerTypes";

export type { GradePick }; // for screens that must not import persistence (parent/)

/**
 * The grades a grown-up can pick for a child, in words (never colour alone), youngest first, then "Not sure"
 * (which plays as 1st grade). Preschool is not offered: the activity list starts at Kindergarten.
 */
export const GRADE_CHOICES: readonly { value: Exclude<GradePick, null>; label: string }[] = [
  { value: "K", label: "Kindergarten" },
  { value: "1", label: "1st grade" },
  { value: "2", label: "2nd grade" },
  { value: "3", label: "3rd grade" },
  { value: "4", label: "4th grade" },
  { value: "5", label: "5th grade" },
  { value: "not_sure", label: "Not sure" },
];

/** A grade pick in words: its label, "Preschool" for PK, or "Not picked yet" when never asked. */
export function gradeLabel(pick: GradePick): string {
  if (pick === null) return "Not picked yet";
  if (pick === "PK") return "Preschool";
  return GRADE_CHOICES.find((g) => g.value === pick)?.label ?? pick;
}

/** The label shown for a child with no name: "Child 2" for the second child. Input: the 0-based position. */
export function childLabel(name: string | null, index: number): string {
  return name ?? `Child ${index + 1}`;
}
