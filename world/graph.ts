/**
 * The World: 14 lands on one painted continent and the 19 two-way paths between them
 * (design: `docs/product/world-design.md` §2). Every signpost arrow and every dotted trail on the
 * World map is drawn from `WORLD_PATHS`, so the two can never disagree.
 *
 * What lives here is geography and subject only. A land's story (places, guides, vehicle, souvenir)
 * stays in `story/lands.ts`, keyed by the same ids.
 */

import { castInfo } from "../game/characters/roster"; // every animal's full name
import { type AnimalId, type CastId, isDrawn } from "../game/characters/types"; // the drawn cast, every animal, and which are drawn

/** A land's host: one of the land's own animals, who greets the child and speaks at its signposts in its own voice. */
export interface Host {
  /** Who the host is (sets the voice). */
  cast: CastId;
  /** The host's full name, from the roster ("Shelly the Hermit Crab"). */
  name: string;
  /** The host's sprite, present once its frames are drawn. */
  sprite?: AnimalId;
}

/** A host from its cast id. Input: a cast id. Returns its name from the roster and its sprite when drawn. Changes nothing. */
const host = (cast: CastId): Host => ({ cast, name: castInfo(cast).fullName, ...(isDrawn(cast) ? { sprite: cast } : {}) }); // derived, so the name can never disagree with the roster

/** The three subjects of the World. */
export type Subject = "math" | "reading" | "science";

/** How a subject is shown: a word, an icon name and an Okabe-Ito colour (meaning never rests on colour alone). */
export interface SubjectLook {
  /** The word a child hears and a grown-up reads ("Math"). */
  word: string;
  /** The badge's picture: number blocks, an open book or a magnifying glass. */
  icon: "blocks" | "book" | "magnifier";
  /** Okabe-Ito colour of the badge. */
  colour: string;
}

/** The badge for each subject (world-design §4: blue blocks, orange book, bluish-green magnifier). */
export const SUBJECT_LOOK: Record<Subject, SubjectLook> = {
  math: { word: "Math", icon: "blocks", colour: "#0072B2" }, // Okabe-Ito blue
  reading: { word: "Reading", icon: "book", colour: "#E69F00" }, // Okabe-Ito orange
  science: { word: "Science", icon: "magnifier", colour: "#009E73" }, // Okabe-Ito bluish-green
};

/** Which way a signpost points off a land's map. */
export type Direction = "north" | "east" | "south" | "west" | "north-east" | "south-west" | "up" | "down";

/** A land's place in the world: its subject, its host and its cell on the continent's grid. */
export interface WorldLand {
  /** The land id, the same as `Land.id` in `story/lands.ts`. */
  id: string;
  /** The one subject the land is home to. */
  subject: Subject;
  /** The host who stands at the land's signposts (world-design §5). */
  host: Host;
  /** Column on the landscape grid, 1 to 5 (west to east). */
  col: number;
  /** Row on the landscape grid: 0 is the sky band above the map, 1 to 3 run north to south. */
  row: number;
}

/** The 14 lands, in the design's grid (world-design §2). Starlit Space floats in row 0 above Sky Isles. */
export const WORLD_LANDS: readonly WorldLand[] = [
  { id: "space", subject: "math", host: host("lumi"), col: 3, row: 0 }, // above Sky Isles
  { id: "polar", subject: "math", host: host("frost"), col: 1, row: 1 }, // north-west corner
  { id: "mountains", subject: "math", host: host("gracie"), col: 2, row: 1 }, // north
  { id: "sky", subject: "math", host: host("bluebell"), col: 3, row: 1 }, // north, above the Jungle
  { id: "orchard", subject: "reading", host: host("bea"), col: 4, row: 1 }, // north-east
  { id: "town", subject: "reading", host: host("penny"), col: 5, row: 1 }, // far north-east
  { id: "savanna", subject: "math", host: host("mo"), col: 1, row: 2 }, // west
  { id: "reef", subject: "math", host: host("shelly"), col: 2, row: 2 }, // west of the Jungle
  { id: "jungle", subject: "math", host: host("beaker"), col: 3, row: 2 }, // the middle, where the child starts; hosted by its first place's animal
  { id: "waterfall", subject: "reading", host: host("dash"), col: 4, row: 2 }, // east of the Jungle
  { id: "desert", subject: "math", host: host("cammie"), col: 1, row: 3 }, // south-west
  { id: "wetlands", subject: "science", host: host("hattie"), col: 2, row: 3 }, // south
  { id: "grove", subject: "science", host: host("dottie"), col: 3, row: 3 }, // south of the Jungle
  { id: "canyon", subject: "science", host: host("bruno"), col: 4, row: 3 }, // south-east
];

/** One two-way path: an arrow at `from` pointing `dir`, and the reverse arrow at `to`. */
export interface WorldPath {
  from: string;
  dir: Direction;
  to: string;
  /** What the path is, in a few words a grown-up reads ("the river under the canopy"). */
  what: string;
}

/** The 19 paths of world-design §2, in its table order. Each one is an arrow at both ends: 38 arrows. */
export const WORLD_PATHS: readonly WorldPath[] = [
  { from: "polar", dir: "east", to: "mountains", what: "an icy pass" }, // 1
  { from: "mountains", dir: "east", to: "sky", what: "a cloud bridge off the peaks" }, // 2
  { from: "sky", dir: "east", to: "orchard", what: "a balloon landing in the orchard" }, // 3
  { from: "orchard", dir: "east", to: "town", what: "the orchard lane into town" }, // 4
  { from: "savanna", dir: "east", to: "reef", what: "the dusty track down to the beach" }, // 5
  { from: "reef", dir: "east", to: "jungle", what: "the beach path into the trees" }, // 6
  { from: "jungle", dir: "east", to: "waterfall", what: "the river under the canopy" }, // 7
  { from: "desert", dir: "east", to: "wetlands", what: "a dry wash that turns into a marsh" }, // 8
  { from: "wetlands", dir: "east", to: "grove", what: "a boardwalk over the reeds" }, // 9
  { from: "grove", dir: "east", to: "canyon", what: "a trail into red rock" }, // 10
  { from: "mountains", dir: "south", to: "reef", what: "a mountain stream down to the sea" }, // 11
  { from: "reef", dir: "south", to: "wetlands", what: "the tidal marsh" }, // 12
  { from: "sky", dir: "south", to: "jungle", what: "the balloon's rope ladder" }, // 13
  { from: "jungle", dir: "south", to: "grove", what: "the flower path" }, // 14
  { from: "orchard", dir: "south", to: "waterfall", what: "the stream from the orchard pond" }, // 15
  { from: "waterfall", dir: "south", to: "canyon", what: "the river into the canyon" }, // 16
  { from: "savanna", dir: "south", to: "desert", what: "the dry lands" }, // 17
  { from: "town", dir: "south-west", to: "waterfall", what: "the river road" }, // 18
  { from: "sky", dir: "up", to: "space", what: "the Star Rocket pad" }, // 19
];

/** The direction that points back along a path (east ↔ west, up ↔ down, and so on). */
export function opposite(dir: Direction): Direction {
  // A lookup table: each direction's reverse.
  const back: Record<Direction, Direction> = {
    north: "south", // north's reverse
    south: "north", // south's reverse
    east: "west", // east's reverse
    west: "east", // west's reverse
    "north-east": "south-west", // diagonal reverse
    "south-west": "north-east", // diagonal reverse
    up: "down", // the rocket goes up; the way back is down
    down: "up", // and the reverse of down is up
  };
  return back[dir]; // the reverse of the given direction
}

/** One signpost arrow on a land's map: where it points and which land it leads to. */
export interface Signpost {
  dir: Direction;
  to: string;
  /** The path it walks along, for grown-up text and a screen reader's longer description. */
  what: string;
}

/** Clockwise order from north, the focus order of a land's arrows (world-design §4, keyboard). */
const CLOCKWISE: readonly Direction[] = ["up", "north", "north-east", "east", "south", "south-west", "west", "down"];

/**
 * The signpost arrows on one land's map, clockwise from north (the keyboard focus order).
 * Input: a land id. Returns one arrow per path that touches the land, pointing the way that path leaves it.
 */
export function signpostsOf(landId: string): Signpost[] {
  const out: Signpost[] = []; // the arrows found so far
  for (const p of WORLD_PATHS) {
    if (p.from === landId) out.push({ dir: p.dir, to: p.to, what: p.what }); // this land is the path's start: arrow points the path's way
    else if (p.to === landId) out.push({ dir: opposite(p.dir), to: p.from, what: p.what }); // this land is the path's end: arrow points back
  }
  return out.sort((a, b) => CLOCKWISE.indexOf(a.dir) - CLOCKWISE.indexOf(b.dir)); // clockwise from north
}

/** A land's place in the world, by id. Returns undefined for an unknown id. */
export function worldLand(landId: string): WorldLand | undefined {
  return WORLD_LANDS.find((l) => l.id === landId); // the one entry with this id
}

/** The subject a land is home to. Throws on an unknown land, which is a data bug. */
export function subjectOf(landId: string): Subject {
  const land = worldLand(landId); // the land's world entry
  if (!land) throw new Error(`world: unknown land ${landId}`); // every story land must be on the map
  return land.subject; // its one subject
}

/** The land the child starts in (world-design §2). */
export const HOME_LAND = "jungle";

/** The World map's title, in one place so the product-name decision changes one line (world-design §7.7). */
export const WORLD_TITLE = "The Wonderlings World";
