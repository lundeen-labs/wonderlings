/**
 * The TypeScript source of truth, flattened to the plain JSON the Godot build checks
 * itself against (godot/test/test_parity.gd). `npm run godot:data` writes it to
 * godot/data/; scripts/godot-data.test.ts fails the build when the committed files go stale.
 *
 * Pure: no filesystem access, so the export script and the drift guard share one builder.
 */

import type { Activity } from "../core/types";
import { CONTENT } from "../content";
import { praiseFor, storyFor } from "../game/story";
import { SKILL_DAG } from "../mastery/dag";
import { REGIONS } from "../rewards/catalog";
import chibiSpec from "../docs/product/chibi-spec.json";
import motionSketch from "./docs/animation-review/sketch.json";

interface SkillRecord {
  skill_id: string;
  label: string;
  prerequisite_skill_ids: string[];
  is_gateway: boolean;
  region_id: string;
}

interface RegionRecord {
  region_id: string;
  region_name: string;
  skill_ids: string[];
}

interface SkillsExport {
  skills: SkillRecord[];
  regions: RegionRecord[];
}

interface StoryRecord {
  activity_id: string;
  activity_type: Activity["type"];
  skill_ids: string[];
  /** The type-specific fields exactly as the TypeScript Activity carries them. */
  parameters: Record<string, unknown>;
  story_ask: string;
  first_try_praise: string;
  retry_praise: string;
}

interface StoryExport {
  activities: StoryRecord[];
}

/** One beat of a routine as the motion sketch plays it: a body motion, a prop action, an effect. */
export interface AnimalStep {
  motion: string;
  prop: string;
  effect: string;
}

export interface AnimalRecord {
  name: string;
  species: string;
  land: string;
  home: string;
  body: { color: string; belly: string; accent: string; shape: string };
  prop: { label: string; color: string; shape: string };
  idle_routine: { beats: string[]; length_s: number; every_s: [number, number]; steps: AnimalStep[] };
  signature: { name: string; home_prop: string; beats: string[]; length_s: number; steps: AnimalStep[] };
}

export type AnimalsExport = Record<string, AnimalRecord>;

interface GodotData {
  "skills.json": SkillsExport;
  "story.json": StoryExport;
  "animals.json": AnimalsExport;
}

/** The shapes of the two source files the animals export reads (only the fields it uses). */
interface SpecAnimal {
  id: string;
  name: string;
  species: string;
  home: string;
  idle_routine: { beats: string[]; length_s: number; every_s: string };
  signature_action: { name: string; home_prop: string; beats: string[]; length_s: number };
}
interface SpecLand {
  land: string;
  animals: SpecAnimal[];
}
interface SketchBeat extends AnimalStep {
  beat: string;
}
interface SketchAnimal {
  id: string;
  body: AnimalRecord["body"];
  prop: AnimalRecord["prop"];
  idle: SketchBeat[];
  signature: SketchBeat[];
}

/** Fields every Activity shares; everything else is a type-specific parameter. */
const SHARED_FIELDS = new Set(["id", "type", "skills", "cpa", "promptAudio", "misconceptionTags", "place"]);

export function buildSkillsExport(): SkillsExport {
  const regionOf = new Map<string, string>();
  for (const region of REGIONS) {
    for (const skill of region.skills) {
      if (regionOf.has(skill)) throw new Error(`Skill ${skill} is listed in two regions`);
      regionOf.set(skill, region.id);
    }
  }

  // The Godot build plays the Jungle only: a skill of another land (the Coral Reef) is not exported.
  const skills = Object.values(SKILL_DAG).filter((node) => regionOf.has(node.id)).map((node): SkillRecord => {
    const regionId = regionOf.get(node.id);
    if (regionId === undefined) throw new Error(`Skill ${node.id} belongs to no region`);
    return {
      skill_id: node.id,
      label: node.label,
      prerequisite_skill_ids: [...node.prerequisites],
      is_gateway: node.gateway === true,
      region_id: regionId,
    };
  });

  for (const skill of regionOf.keys()) {
    if (!(skill in SKILL_DAG)) throw new Error(`Region lists unknown skill ${skill}`);
  }

  return {
    skills,
    regions: REGIONS.map((region) => ({
      region_id: region.id,
      region_name: region.name,
      skill_ids: [...region.skills],
    })),
  };
}

export function buildStoryExport(): StoryExport {
  return {
    activities: CONTENT.filter((activity) => activity.place === undefined).map((activity): StoryRecord => { // the Jungle's items only
      const parameters: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(activity)) {
        if (!SHARED_FIELDS.has(key)) parameters[key] = value;
      }
      return {
        activity_id: activity.id,
        activity_type: activity.type,
        skill_ids: [...activity.skills],
        parameters,
        story_ask: storyFor(activity).ask,
        first_try_praise: praiseFor(activity, true),
        retry_praise: praiseFor(activity, false),
      };
    }),
  };
}

/** "10-16" (seconds between idle routines) as [10, 16]. */
export function parseEverySeconds(text: string): [number, number] {
  const match = /^(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)$/.exec(text.trim());
  if (match === null) throw new Error(`every_s "${text}" is not "min-max"`);
  const range: [number, number] = [Number(match[1]), Number(match[2])];
  if (range[0] <= 0 || range[1] < range[0]) throw new Error(`every_s "${text}" is not a positive range`);
  return range;
}

function stepsFor(id: string, kind: string, beats: string[], sketch: SketchBeat[]): AnimalStep[] {
  if (sketch.length !== beats.length) {
    throw new Error(`${id} ${kind}: the sketch has ${sketch.length} steps for ${beats.length} beats`);
  }
  sketch.forEach((step, index) => {
    if (step.beat !== beats[index]) throw new Error(`${id} ${kind} beat ${index + 1}: the sketch and the spec disagree`);
  });
  return sketch.map(({ motion, prop, effect }) => ({ motion, prop, effect }));
}

/**
 * Every animal for the Godot AnimalActor (MA1-T66): the chibi spec's routine and signature text
 * plus the motion sketch's per-beat motion, prop action and effect, keyed by animal id in spec order.
 */
export function buildAnimalsExport(
  spec: SpecLand[] = chibiSpec as SpecLand[],
  sketch: SketchAnimal[] = (motionSketch as { animals: SketchAnimal[] }).animals,
): AnimalsExport {
  const sketchOf = new Map(sketch.map((animal) => [animal.id, animal]));
  const out: AnimalsExport = {};
  for (const land of spec) {
    for (const animal of land.animals) {
      if (animal.id in out) throw new Error(`Animal ${animal.id} is in the chibi spec twice`);
      const drawn = sketchOf.get(animal.id);
      if (drawn === undefined) throw new Error(`Animal ${animal.id} has no motion sketch`);
      const idle = animal.idle_routine;
      const signature = animal.signature_action;
      out[animal.id] = {
        name: animal.name,
        species: animal.species,
        land: land.land,
        home: animal.home,
        body: { ...drawn.body },
        prop: { ...drawn.prop },
        idle_routine: {
          beats: [...idle.beats],
          length_s: idle.length_s,
          every_s: parseEverySeconds(idle.every_s),
          steps: stepsFor(animal.id, "idle", idle.beats, drawn.idle),
        },
        signature: {
          name: signature.name,
          home_prop: signature.home_prop,
          beats: [...signature.beats],
          length_s: signature.length_s,
          steps: stepsFor(animal.id, "signature", signature.beats, drawn.signature),
        },
      };
    }
  }
  for (const id of sketchOf.keys()) {
    if (!(id in out)) throw new Error(`The motion sketch has ${id}, which the chibi spec lacks`);
  }
  return out;
}

export function buildGodotData(): GodotData {
  return {
    "skills.json": buildSkillsExport(),
    "story.json": buildStoryExport(),
    "animals.json": buildAnimalsExport(),
  };
}

/** The exact bytes committed to godot/data/: two-space JSON, LF line endings, trailing newline. */
export function serializeGodotData(data: unknown): string {
  return `${JSON.stringify(data, null, 2)}\n`;
}
