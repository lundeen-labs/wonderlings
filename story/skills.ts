/**
 * Legacy compatibility export: all skills across all 14 lands (math, reading, and science)
 * have been promoted into `SKILL_DAG` (`mastery/dag.ts`). Retained as an empty array so
 * existing callers referencing `CHARTED_SKILLS` continue to compile.
 */

import type { ChartedSkill } from "./types";

export const CHARTED_SKILLS: readonly ChartedSkill[] = [];
