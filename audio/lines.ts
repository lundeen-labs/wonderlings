/**
 * Narration line extraction — the single list of every string the app can speak
 * aloud. The offline renderer (`scripts/narration/render.py`) turns each line into
 * a clip in the Howler sprite, and the player (`audio/sprite.ts`) looks a line up
 * by the same id, so a line is spoken by the sprite only if it is listed here.
 *
 * Sources, mirroring exactly what `ActivityPlayer` and the feedback panels speak:
 *   ask      `storyFor(...).ask` (the guide's spoken favour, the instruction on screen)
 *   praise   `praiseFor(...)`, first-try and after-a-miss
 *   hint     `hintsFor(...)[rung].speech` for all four rungs of every item, in the voice of the place's own animal
 *   correction  `CORRECTIONS[tag].speech` for every tag an item declares (only those can be said), in the voice of that item's place animal
 *   story    `allStoryBeats()`: the narrator's prologue and land moments, each guide's thanks and visits
 *   world    `worldLines()` (world/state.ts): the narrator's World map hello, each land page's host line and the
 *            host's line at both ends of all 19 paths (38 signpost lines), in the host's voice
 *   name     `nameLinePieces()` (profile/nameLines.ts): the words before and after the child's name, and each
 *            name line said without a name; the name itself is never rendered (it stays on the device)
 *   think    `allThinkingLines()` (player/thinkLines.ts): each thinking step with each place row's "child thinks"
 *            line, in the voice of that place's animal (step 3)
 *   offer    `OFFER_LINES` after misses on two different questions and `ROUND_LINES` around a practice round
 *            (player/offerLines.ts), in the voice of each item's place animal (rounds: fact questions only)
 *   nudge    also the on-ramp offer (`onRampLine`, mastery/pick.ts): each Jungle station's own animal offering
 *            every other station ("Want to try Banana Grove for a bit?")
 * Items come from `CONTENT`, the finite pool `shell/session.ts` serves, so the
 * set is closed: a content change without a re-render fails `lines.test.ts`.
 */

import type { Activity, CpaLevel } from "../core/types";
import { CONTENT } from "../content/index";
import { hintsFor } from "../content/hintLibrary";
import { CORRECTIONS } from "../content/misconceptions";
import { guideFor, hintVoiceFor } from "../game/guides"; // the place's guide, who also gives its hints
import { TAP_ME_LINE } from "../player/guideTalk"; // the guide's offer to explain again
import { praiseFor, storyFor } from "../game/story";
import { isTreetopActivity } from "../game/treetopsStory"; // Toucan Treetops' boards play at every tier too
import { abstractHint, isSpatialActivity } from "../manipulatives/abstractSentence";
import { allStoryBeats, beatSpeech } from "../story/progress";
import { worldLines } from "../world/state"; // every line the World map, land pages and signposts speak
import { nameLinePieces } from "../profile/nameLines"; // the pieces of the lines that carry the child's name
import { onRampLine } from "../mastery/pick"; // the on-ramp offer ("Want to try Banana Grove for a bit?")
import { JUNGLE_STATIONS } from "../worldmap/stations"; // the stations that can offer, and be offered
import { narrationLineId, normalizeNarrationText } from "./lineId";
import { allThinkingLines } from "../player/thinkLines"; // step 3's thinking lines, in each place animal's voice
import { OFFER_LINES, ROUND_LINES } from "../player/offerLines"; // step 3's offers after misses and practice rounds
import { R } from "../rules/constants";

type NarrationLineKind = "ask" | "nudge" | "praise" | "hint" | "correction" | "story" | "world" | "name" | "think" | "offer"; // "world": a line the World's screens speak; "name": a piece of a line around the child's name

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
const LEVELS: readonly CpaLevel[] = ["concrete", "pictorial", "abstract"];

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

  for (const item of items) {
    const guide = guideFor(item);
    add(TAP_ME_LINE, guide, "nudge"); // the guide offers to explain again after quiet time
    // The ask as it is shown at every tier the item can be played at (tapping the guide says it again).
    for (const level of isSpatialActivity(item) || isTreetopActivity(item) ? LEVELS : (["concrete"] as const)) {
      const ask = storyFor(item, level).ask;
      add(ask, guide, "ask");
      for (const firstTry of [true, false]) add(praiseFor(item, firstTry, level), guide, "praise");
    }
    const hints = hintsFor(item);
    for (const rung of HINT_RUNGS) {
      add(hints[rung].speech, hintVoiceFor(item), "hint"); // the place's own animal gives the hint
      // On the abstract pad the rung is re-said about the sentence.
      if (isSpatialActivity(item)) add(abstractHint(item, hints[rung]).speech, hintVoiceFor(item), "hint");
    }
  }
  // Every correction an item can be given (the tags it declares; content validation ties them to CORRECTIONS),
  // in the voice of that item's place animal (the one who gives its hints), so a place's own corrections
  // belong to its items' batch.
  const declared = new Map<string, Set<string>>(); // voice -> the tags its items declare
  for (const item of items) {
    const voice = hintVoiceFor(item);
    const tags = declared.get(voice) ?? new Set<string>();
    for (const tag of item.misconceptionTags ?? []) tags.add(tag);
    declared.set(voice, tags);
  }
  for (const voice of [...declared.keys()].sort())
    for (const tag of Object.keys(CORRECTIONS).sort()) if (declared.get(voice)?.has(tag)) add(CORRECTIONS[tag].speech, voice, "correction");
  for (const beat of allStoryBeats()) add(beatSpeech(beat), beat.speaker, "story");
  for (const line of worldLines()) add(line.text, line.speaker, "world"); // the World's hello, host lines and signpost lines
  for (const piece of nameLinePieces()) add(piece.text, piece.speaker, "name"); // the words around the child's name, and each line without it
  for (const line of allThinkingLines(items)) add(line.text, line.speaker, "think");
  for (const voice of new Set(items.map((item) => hintVoiceFor(item)))) for (const text of Object.values(OFFER_LINES)) add(text, voice, "offer");
  for (const voice of new Set(items.filter((item) => item.type === "fact_recall").map((item) => hintVoiceFor(item)))) {
    add(ROUND_LINES.offer, voice, "offer");
    for (let n = 1; n <= R.ROUND_MAX_QUESTIONS; n += 1) [ROUND_LINES.last(n), ROUND_LINES.count(n)].forEach((text) => add(text, voice, "offer"));
  }
  for (const here of JUNGLE_STATIONS) {
    for (const there of JUNGLE_STATIONS) if (there.id !== here.id) add(onRampLine(there.name), here.guide, "nudge"); // the place's own animal offers another place
  }

  return [...byId.values()].sort((a, b) => (a.text < b.text ? -1 : a.text > b.text ? 1 : a.speaker < b.speaker ? -1 : a.speaker > b.speaker ? 1 : 0));
}
