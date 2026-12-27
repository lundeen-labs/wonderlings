import { useMemo } from "react";
import type { Activity, HintStep } from "../core/types";
import { nearTwin } from "../content/twin";

/**
 * The beats after a miss that need more than the hint ladder (step 3): the near twin the second miss works step by
 * step. The twin is found once per question, so every re-render shows the same one. `itemFor(step)` is the question
 * a rung is worded about: the twin on the worked rung (when there is one), else the child's own question.
 */
export function useMissBeats(activity: Activity): { twin: Activity | null; itemFor: (step: HintStep) => Activity } {
  const twin = useMemo(() => nearTwin(activity), [activity]);
  return useMemo(() => ({ twin, itemFor: (step: HintStep) => (step === "worked" && twin ? twin : activity) }), [activity, twin]);
}
