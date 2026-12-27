import type { Activity, SkillId } from "../core/types";
import { CONTENT } from "../content/index";
import { hintVoiceFor } from "../game/guides"; // the place's own animal says the line
import { REGIONS } from "../rewards/catalog";
import { R } from "../rules/constants";
import { thinkingLine } from "../rules/thinking";
import { openPlaceById } from "../story/lands";
import byPlace from "../story/activities/placeRows.json";

/** One place row as the thinking line reads it (the slim export `scripts/godot-rules.ts` writes). */
interface ThinkRow {
  skill: string;
  covers?: string[];
  childThinks: string;
}

/** The questions a place serves: those touching its skills (as `shell/session.ts` builds its pool). */
function placePool(placeId: string, items: readonly Activity[]): Activity[] {
  const skills = new Set<SkillId>(REGIONS.find((r) => r.id === placeId)?.skills ?? openPlaceById(placeId)?.place.skills ?? []);
  return items.filter((c) => c.skills.some((s) => skills.has(s)));
}

/**
 * Every thinking line the app can say (step 3, design section 3.7): each step's name and each of a place's rows'
 * "child thinks" lines, in the voice of the animal of every question that place serves (`hintVoiceFor`, the one
 * who reads it aloud). A place with no questions says none. Listed for narration by `audio/lines.ts`; the device
 * voice says them until the next render.
 */
export function allThinkingLines(items: readonly Activity[] = CONTENT): { text: string; speaker: string }[] {
  const out: { text: string; speaker: string }[] = [];
  for (const [placeId, rows] of Object.entries(byPlace as Record<string, ThinkRow[]>)) {
    const voices = [...new Set(placePool(placeId, items).map((item) => hintVoiceFor(item)))].sort();
    for (const voice of voices) for (const row of rows) for (const step of R.THINK_STEPS) out.push({ text: thinkingLine(step, row.childThinks), speaker: voice });
  }
  return out;
}
