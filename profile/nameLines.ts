/**
 * The lines the characters say with the child's name in them (design: `docs/product/expansion-plan.md` §3).
 * Each line is a template holding {name} once. Narration renders the words around the name as separate
 * clips ("Welcome back," and so on) and the line without a name ("Welcome back!") for a child with none;
 * the name itself is the grown-up's recording or an on-device voice (audio/speakWithName.ts).
 */

import { NARRATOR } from "../game/characters/types"; // the storyteller's voice
import { nameHalves, personalise } from "./profile"; // the name's slot in a line

/** One line that carries the name: its template and who says it. */
export interface NameLine {
  template: string; // e.g. "Welcome back, {name}!"
  speaker: string; // the voice that says it
}

/** The narrator's hello when the Jungle map opens for the first time in a visit (no animal greets the child for the game). */
export const WELCOME_BACK: NameLine = { template: "Welcome back, {name}!", speaker: NARRATOR }; // said once per launch

/** Every line that carries the name, for narration rendering. */
export const NAME_LINES: readonly NameLine[] = [WELCOME_BACK]; // add a line here and narration renders its pieces

/**
 * Every piece of the name lines narration must have a clip for: the words before and after the name
 * (when they hold a letter) and the line said without a name. Returns text and speaker pairs.
 */
export function nameLinePieces(): { text: string; speaker: string }[] {
  const pieces: { text: string; speaker: string }[] = []; // the clips to render
  for (const line of NAME_LINES) {
    const halves = nameHalves(line.template); // the words either side of the name
    for (const part of [halves?.before ?? "", halves?.after ?? "", personalise(line.template, null)]) {
      if (/\p{L}/u.test(part)) pieces.push({ text: part, speaker: line.speaker }); // only pieces with words are spoken
    }
  }
  return pieces; // e.g. "Welcome back," and "Welcome back!"
}
