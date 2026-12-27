/**
 * What the World's screens show and say, computed from the story data (`story/lands.ts`), the World
 * graph (`world/graph.ts`) and the child's mastery, and nothing else (design: `docs/product/world-design.md` §4).
 *
 * - Which lands are shown, and whether each one is built (has a playable area) or still being painted.
 * - One dot per area: a ring (not started), a half-filled ring (started) or a star (every skill mastered).
 * - The words a screen reader hears for a land and for a signpost, with every count said in words.
 * - Every line the World speaks, with its speaker, so the narration build can render each one.
 */

import { SHOW_UNBUILT_LANDS } from "../core/constants";
import type { SkillId } from "../core/types";
import { type CastId, NARRATOR, type Speaker } from "../game/characters/types"; // any animal, each with its own voice, and the narrator
import { landById, LANDS, livePlaces } from "../story/lands";
import type { StoryState } from "../story/progress";
import type { Land, Place } from "../story/types";
import { HOME_LAND, type Direction, type Signpost, SUBJECT_LOOK, signpostsOf, WORLD_LANDS, type WorldLand, worldLand } from "./graph";

/** How far the child has come in one area, drawn as a dot's shape (never by colour alone). */
export type AreaDot = "ring" | "half" | "star";

/** A land's story entry, by id. Throws on an unknown id, which is a data bug (every World land has a story entry). */
export function storyLand(landId: string): Land {
  const land = landById(landId); // the land's story entry
  if (!land) throw new Error(`world: no story land ${landId}`); // the graph and the story must agree
  return land; // the story entry
}

/** A land's World entry, by id. Throws on an unknown id, which is a data bug. */
export function mapLand(landId: string): WorldLand {
  const land = worldLand(landId); // the land's World entry
  if (!land) throw new Error(`world: no world land ${landId}`); // the story and the graph must agree
  return land; // the World entry
}

/**
 * Is the land built: open, with at least one playable area? Input: a land id. Returns true when the
 * child can play somewhere in it. Changes nothing.
 */
export function landIsBuilt(landId: string): boolean {
  const land = storyLand(landId); // the land's story entry
  return land.status === "open" && livePlaces(land).length > 0; // open and holding a live (not charted) area
}

/**
 * Is the land on the World map? Input: a land id. Returns true for every land while SHOW_UNBUILT_LANDS
 * is on, and only for built lands when it is off (the design's "hidden until shipped" rule). Changes nothing.
 */
export function landIsShown(landId: string): boolean {
  return SHOW_UNBUILT_LANDS || landIsBuilt(landId); // every land, or only the shipped ones
}

/** The lands on the World map, in the graph's order (north to south, west to east). Changes nothing. */
export function shownLands(): WorldLand[] {
  return WORLD_LANDS.filter((l) => landIsShown(l.id)); // keep the lands the current rule shows
}

/**
 * The signpost arrows drawn on a land's map, clockwise from north. Input: a land id. Returns its arrows
 * that lead to a shown land (an arrow to a hidden land is not drawn at all). Changes nothing.
 */
export function shownSignposts(landId: string): Signpost[] {
  return signpostsOf(landId).filter((s) => landIsShown(s.to)); // drop arrows to hidden lands
}

/** The child's mastery as the World reads it: whether each practised skill is mastered. */
export type SkillProgress = Readonly<Record<SkillId, { pKnown: number }>>;

/**
 * One area's dot. Inputs: the land, the area, the story state (which areas are helped) and the mastery
 * rows (which skills have been practised). Returns "star" when the story says the area is helped (every
 * skill mastered), "half" when any of its skills has been practised, and "ring" otherwise; a charted
 * area, or an area of a land still being painted, is always a ring. Changes nothing.
 */
export function areaDot(land: Land, place: Place, story: StoryState, mastery: SkillProgress): AreaDot {
  if (land.status !== "open" || place.charted) return "ring"; // not playable yet: nothing started
  if (story.places[place.id] === "helped") return "star"; // every skill mastered
  if (place.skills.some((s) => mastery[s] !== undefined)) return "half"; // at least one skill practised
  return "ring"; // not started
}

/** Every area's dot of one land, in story order. Inputs: a land id, the story state and the mastery rows. Changes nothing. */
export function landDots(landId: string, story: StoryState, mastery: SkillProgress): AreaDot[] {
  const land = storyLand(landId); // the land's story entry
  return land.places.map((p) => areaDot(land, p, story, mastery)); // one dot per area
}

/** Whole numbers a child hears, zero to twenty. */
const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];

/** A count said in words ("four"); a count above twenty falls back to its numeral. Input: a whole number. */
export function countWord(n: number): string {
  return WORDS[n] ?? String(n); // the word, or the numeral past twenty
}

/** The first letter made a capital ("four" to "Four"). Input: any text. Returns the text with a capital first letter. */
function capital(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1); // capital first letter, the rest as it was
}

/** "Four places" or "One place": a count of areas said in words. Input: a count. */
export function placesWord(n: number): string {
  return `${capital(countWord(n))} ${n === 1 ? "place" : "places"}`; // singular for one
}

/**
 * What a screen reader hears for a land on the World map, every count in words. Inputs: a land id and
 * its dots. Returns e.g. "Coral Reef. Math. Four places, one helped. Host: Shelly the Hermit Crab.", with
 * " Being painted." added for a land not built yet. Changes nothing.
 */
export function landLabel(landId: string, dots: readonly AreaDot[]): string {
  const land = storyLand(landId); // name
  const place = mapLand(landId); // subject and host
  const helped = dots.filter((d) => d === "star").length; // areas with every skill mastered
  const painted = landIsBuilt(landId) ? "" : " Being painted."; // say it when nothing here plays yet
  return `${land.name}. ${SUBJECT_LOOK[place.subject].word}. ${placesWord(dots.length)}, ${helped === 0 ? "none" : countWord(helped)} helped. Host: ${place.host.name}.${painted}`; // the full sentence
}

/** How a direction is said in a signpost's label ("east", "north-east", "up"). */
const DIRECTION_WORD: Record<Direction, string> = {
  north: "north", // straight up the map
  east: "east", // to the right
  south: "south", // down the map
  west: "west", // to the left
  "north-east": "north-east", // the top-right corner
  "south-west": "south-west", // the bottom-left corner
  up: "up", // the rocket into space
  down: "down", // the rocket back down
};

/**
 * What a screen reader hears for one signpost, e.g. "Go east to Word Waterfall. Reading. Six places."
 * Input: the signpost. Returns the label. Changes nothing.
 */
export function signpostLabel(sign: Signpost): string {
  const land = storyLand(sign.to); // where it leads
  const subject = SUBJECT_LOOK[mapLand(sign.to).subject].word; // that land's subject word
  return `Go ${DIRECTION_WORD[sign.dir]} to ${land.name}. ${subject}. ${placesWord(land.places.length)}.`; // the full label
}

/** The voice a land's host speaks in: always the host's own voice, drawn yet or not. Input: a land id. */
export function hostVoice(landId: string): CastId {
  return mapLand(landId).host.cast; // every animal has its own voice
}

/** What the host says when the child takes a signpost, e.g. "This way to Word Waterfall, for reading!" Input: the destination land id. */
export function signpostLine(to: string): string {
  return `This way to ${storyLand(to).name}, for ${SUBJECT_LOOK[mapLand(to).subject].word.toLowerCase()}!`; // the neighbour and its subject
}

/**
 * What a land's host says on the land's page. Input: a land id. Returns the land's arrival line when it
 * is built, otherwise the being-painted line, "This land is still being painted!", said by the land's own
 * host (the Jungle has its own map). Changes nothing.
 */
export function hostLine(landId: string): string {
  if (landIsBuilt(landId)) return storyLand(landId).arrival; // a built land greets the child with its arrival line
  return "This land is still being painted!"; // the being-painted line, in the host's own voice
}

/**
 * What an area's guide says when the child taps its card on a land page, in the guide's own voice: its
 * sound, its name and its catchphrase, e.g. "Click, clack! I am Shelly the Hermit Crab. Let's look in the
 * pools!". Input: the area. Returns the line. Changes nothing.
 */
export function guideHello(place: Place): string {
  return `${place.guide.sound} I am ${place.guide.name}. ${place.guide.catchphrase}`; // sound, name, catchphrase
}

/** One row of the grown-ups' World key: the counts for a subject, a land or the whole World. */
export interface WorldKeyRow {
  /** What the row counts: "Math", "Coral Reef" or "Whole World". */
  name: string;
  /** "subject", "land" or "total". */
  kind: "subject" | "land" | "total";
  /** How many subjects the row covers (3 on the total row, 1 on a subject row, 0 on a land row). */
  subjects: number;
  /** How many lands the row covers. */
  lands: number;
  /** How many areas (places) those lands hold, built or not. */
  areas: number;
  /** How many of those areas can be played today: live areas of open lands. */
  playable: number;
  /** How many different skills those areas teach. */
  skills: number;
  /** How many of those skills the child has mastered. */
  mastered: number;
}

/**
 * The grown-ups' World key (world-design §4): one row per subject, each followed by its lands, then the
 * whole World. Input: the set of skills the child has mastered. Returns the rows, every number counted
 * from `LANDS` (areas, playable areas, skills) and `WORLD_LANDS` (subjects), never typed in. Changes nothing.
 */
export function worldKey(mastered: ReadonlySet<SkillId>): WorldKeyRow[] {
  /** The counts for a set of lands. */
  const count = (lands: readonly Land[], name: string, kind: WorldKeyRow["kind"], subjects: number): WorldKeyRow => {
    const skills = new Set(lands.flatMap((l) => l.places.flatMap((p) => p.skills))); // every different skill taught there
    return {
      name, // what the row counts
      kind, // subject, land or total
      subjects, // subjects covered
      lands: lands.length, // lands covered
      areas: lands.reduce((n, l) => n + l.places.length, 0), // every area, built or not
      playable: lands.reduce((n, l) => n + (l.status === "open" ? livePlaces(l).length : 0), 0), // live areas of open lands
      skills: skills.size, // different skills
      mastered: [...skills].filter((s) => mastered.has(s)).length, // of those, the ones mastered
    };
  };
  const rows: WorldKeyRow[] = []; // the table, top to bottom
  const subjects = [...new Set(WORLD_LANDS.map((l) => l.subject))]; // math, reading, science, in the graph's order
  for (const subject of subjects) {
    const lands = LANDS.filter((l) => mapLand(l.id).subject === subject); // the subject's lands, in story order
    rows.push(count(lands, SUBJECT_LOOK[subject].word, "subject", 1)); // the subject's row
    for (const land of lands) rows.push(count([land], land.name, "land", 0)); // then each of its lands
  }
  rows.push(count(LANDS, "Whole World", "total", subjects.length)); // the whole World
  return rows; // subject, its lands, ..., total
}

/** A share as a whole percentage ("25%"), or "no skills" when there is nothing to share. Inputs: the part and the whole. */
export function percent(part: number, whole: number): string {
  return whole === 0 ? "no skills" : `${Math.round((part / whole) * 100)}%`; // whole numbers only
}

/** What the narrator says when the World map opens. */
export const WORLD_HELLO = "Where shall we go? Tap a land!";

/** One line the World can speak, with the voice that speaks it. */
export interface WorldLine {
  /** The words exactly as spoken. */
  text: string;
  /** Who says it: the narrator or an animal. */
  speaker: Speaker;
}

/**
 * Every line the World can speak, whatever SHOW_UNBUILT_LANDS is set to, so the narration build renders
 * them all: the narrator's World map hello, every land page's host line, the host's line at both ends of all
 * 19 paths (38 signpost lines), and every area guide's hello on its land page. Returns them in a stable
 * order. Changes nothing.
 */
export function worldLines(): WorldLine[] {
  const out: WorldLine[] = [{ text: WORLD_HELLO, speaker: NARRATOR }]; // the World map hello, by the narrator
  for (const land of LANDS) if (land.id !== HOME_LAND) out.push({ text: hostLine(land.id), speaker: hostVoice(land.id) }); // each land page's host line (the Jungle has its own map)
  for (const land of WORLD_LANDS) for (const sign of signpostsOf(land.id)) out.push({ text: signpostLine(sign.to), speaker: hostVoice(land.id) }); // the host at every arrow
  for (const land of LANDS) if (land.id !== HOME_LAND) for (const place of land.places) out.push({ text: guideHello(place), speaker: place.guide.cast }); // each guide's hello, in its own voice
  return out; // in a stable order: hello, pages, arrows, guides
}
