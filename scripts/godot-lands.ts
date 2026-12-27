/**
 * The World's 14 lands for the Godot build: each land's name, subject, places, guides and the spot on the
 * painting where each guide stands. `npm run godot:data` writes it to `godot/data/lands.json`, which
 * `godot/scripts/world/lands.gd` reads; `scripts/godot-lands.test.ts` fails when the committed file goes stale.
 *
 * Pure: no filesystem access, so the export script and the drift guard share one builder.
 */

import { EXTRA_SKILLS } from "../story/finished";
import { LANDS } from "../story/lands";
import type { Place } from "../story/types";
import { SUBJECT_LOOK, worldLand } from "../world/graph";
import landMaps from "../world/land-maps.json";

interface PlaceRecord {
  place_id: string;
  name: string;
  topic: string;
  guide_id: string;
  guide_name: string;
  /** What the guide says when it is tapped: its sound, its name and its catchphrase. */
  hello: string;
  /** Where the guide's feet rest, in pixels of the 1664 x 928 painting. Null in the Jungle (`living_jungle.gd` has its own). */
  stage: { x: number; y: number } | null;
  /** The skills the place teaches, the six extras left out (`story/finished.ts`): Godot's finished rule reads them. */
  skills: string[];
  /** True on a designed area not playable yet: it counts toward nothing, as on the web (`livePlaces`). */
  charted: boolean;
}

interface LandRecord {
  land_id: string;
  name: string;
  subject: string;
  subject_colour: string;
  /** "open" or "charted" (being built): only an open land can be finished. */
  status: string;
  places: PlaceRecord[];
}

export interface LandsExport {
  lands: LandRecord[];
}

type Stages = Record<string, { x: number; y: number }>;

/** The painted stages of one land, or null for a land whose map is not in `land-maps.json` (the Jungle). */
function stagesOf(landId: string): Stages | null {
  const entry = (landMaps as Record<string, unknown>)[landId];
  return entry && typeof entry === "object" ? (entry as { stages: Stages }).stages : null;
}

function placeRecord(landId: string, stages: Stages | null, place: Place): PlaceRecord {
  const stage = stages?.[place.id] ?? null;
  if (stages && !stage) throw new Error(`Place ${place.id} has no stage on the ${landId} map`);
  return {
    place_id: place.id,
    name: place.name,
    topic: place.topic ?? place.name,
    guide_id: place.guide.cast,
    guide_name: place.guide.name,
    hello: `${place.guide.sound} I am ${place.guide.name}. ${place.guide.catchphrase}`, // the same words as `guideHello` in world/state.ts
    stage,
    skills: place.skills.filter((s) => !EXTRA_SKILLS.has(s)),
    charted: place.charted === true,
  };
}

/** Every land in story order, the Jungle first. */
export function buildLandsExport(): LandsExport {
  return {
    lands: LANDS.map((land) => {
      const world = worldLand(land.id);
      if (!world) throw new Error(`Land ${land.id} is not in the World graph`);
      const look = SUBJECT_LOOK[world.subject];
      const stages = stagesOf(land.id);
      return {
        land_id: land.id,
        name: land.name,
        subject: look.word,
        subject_colour: look.colour,
        status: land.status,
        places: land.places.map((place) => placeRecord(land.id, stages, place)),
      };
    }),
  };
}
