/**
 * Narration line extraction — the single list of every string the app can speak
 * aloud. The offline renderer (`scripts/narration/render.py`) turns each line into
 * a clip in the Howler sprite, and the player (`audio/sprite.ts`) looks a line up
 * by the same id, so a line is spoken by the sprite only if it is listed here.
 *
 * Sources, mirroring exactly what `ActivityPlayer` and the feedback panels speak:
 *   ask      `storyFor(...).ask` (Pip's spoken favour, the instruction on screen)
 *   praise   `praiseFor(...)`, first-try and after-a-miss
 *   hint     `hintsFor(...)[rung].speech` for all four rungs of every item
 *   correction  `CORRECTIONS[tag].speech` for every tag an item declares (only those can be said)
 *   world    `worldLines()` (world/state.ts): Newton's World map hello, each land page's host line and the
 *            host's line at both ends of all 19 paths (38 signpost lines), in the host's voice
 *   name     `nameLinePieces()` (profile/nameLines.ts): the words before and after the child's name, and each
 *            name line said without a name; the name itself is never rendered (it stays on the device)
 * Items come from `CONTENT`, the finite pool `shell/session.ts` serves, so the
 * set is closed: a content change without a re-render fails `lines.test.ts`.
 */

import type { Activity, CpaLevel } from "../core/types";
import { CONTENT } from "../content/index";
import { hintsFor } from "../content/hintLibrary";
import { CORRECTIONS } from "../content/misconceptions";
import { guideFor, HINT_GUIDE } from "../game/guides";
import { TAP_ME_LINE } from "../player/guideTalk"; // the guide's offer to explain again
import { praiseFor, storyFor } from "../game/story";
import { isTreetopActivity } from "../game/treetopsStory"; // Toucan Treetops' boards play at every tier too
import { abstractHint, isSpatialActivity } from "../manipulatives/abstractSentence";
import { allStoryBeats, beatSpeech } from "../story/progress";
import { openPlaceById } from "../story/lands";
import { worldLines } from "../world/state"; // every line the World map, land pages and signposts speak
import { nameLinePieces } from "../profile/nameLines"; // the pieces of the lines that carry the child's name
import { narrationLineId, normalizeNarrationText } from "./lineId";

type NarrationLineKind = "ask" | "nudge" | "praise" | "hint" | "correction" | "story" | "world" | "name"; // "world": a line the World's screens speak; "name": a piece of a line around the child's name

interface NarrationLine {
  /** Stable id: a short hash of the speaker and the normalised text (see `narrationLineId`). */
  id: string;
  /** The text exactly as spoken, whitespace-normalised. */
  text: string;
  /** Who says it: the voice it is rendered in and the face that lip-syncs it. */
  speaker: string;
  /** Every source that can speak this text (a hint can repeat across items). */
  kinds: NarrationLineKind[];
}

const HINT_RUNGS = ["nudge", "strategy", "narrowed", "worked"] as const;
const LEVELS: readonly CpaLevel[] = ["concrete", "bridge", "pictorial", "abstract"];

/** Every string the app can speak, with its speaker, deduplicated by id, in a stable order. */
export function allNarrationLines(items: readonly Activity[] = CONTENT): NarrationLine[] {
  const byId = new Map<string, NarrationLine>();

  const add = (raw: string, speaker: string, kind: NarrationLineKind): void => {
    const text = normalizeNarrationText(raw);
    if (text === "") return;
    const id = narrationLineId(text, speaker);
    const existing = byId.get(id);
    if (existing === undefined) {
      byId.set(id, { id, text, speaker, kinds: [kind] });
      return;
    }
    if (existing.text !== text || existing.speaker !== speaker) {
      throw new Error(`Narration id collision: "${existing.text}" and "${text}" both hash to ${id}`);
    }
    if (!existing.kinds.includes(kind)) existing.kinds.push(kind);
  };

  const isJungleItem = (item: Activity): boolean =>
    item.place === undefined || openPlaceById(item.place)?.land.id === "jungle";

  for (const item of items) {
    const guide = guideFor(item);
    const hintVoice = isJungleItem(item) ? HINT_GUIDE : guide;
    add(TAP_ME_LINE, guide, "nudge"); // the guide offers to explain again after quiet time
    // The ask as it is shown at every tier the item can be played at (tapping the guide says it again).
    for (const level of isSpatialActivity(item) || isTreetopActivity(item) ? LEVELS : (["concrete"] as const)) {
      const ask = storyFor(item, level).ask;
      add(ask, guide, "ask");
      for (const firstTry of [true, false]) add(praiseFor(item, firstTry, level), guide, "praise");
    }
    const hints = hintsFor(item);
    for (const rung of HINT_RUNGS) {
      add(hints[rung].speech, hintVoice, "hint");
      // On the abstract pad the rung is re-said about the sentence.
      if (isSpatialActivity(item)) add(abstractHint(item, hints[rung]).speech, hintVoice, "hint");
    }
  }
  // Every correction an item can be given (the tags it declares; content validation ties them to CORRECTIONS),
  // routed to the place's own guide voice outside the Jungle and Newton inside the Jungle.
  for (const item of items) {
    const hintVoice = isJungleItem(item) ? HINT_GUIDE : guideFor(item);
    for (const tag of item.misconceptionTags ?? []) {
      const c = CORRECTIONS[tag];
      if (c) add(c.speech, hintVoice, "correction");
    }
  }
  for (const beat of allStoryBeats()) add(beatSpeech(beat), beat.speaker, "story");
  for (const line of worldLines()) add(line.text, line.speaker, "world"); // the World's hello, host lines and signpost lines
  for (const piece of nameLinePieces()) add(piece.text, piece.speaker, "name"); // the words around the child's name, and each line without it

  return [...byId.values()].sort((a, b) => (a.text < b.text ? -1 : a.text > b.text ? 1 : a.speaker < b.speaker ? -1 : a.speaker > b.speaker ? 1 : 0));
}
