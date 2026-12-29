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

interface GodotData {
  "skills.json": SkillsExport;
  "story.json": StoryExport;
}

/** Fields every Activity shares; everything else is a type-specific parameter. */
const SHARED_FIELDS = new Set(["id", "type", "skills", "cpa", "promptAudio", "misconceptionTags", "place", "grade"]);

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

const GODOT_STORY_PREFIXES = ["ten_frame_build:", "make_ten:", "fact:", "base_ten:", "balance:", "number_line_jump:", "compare:"];

function isGodotCoreActivity(activity: Activity): boolean {
  return GODOT_STORY_PREFIXES.some((prefix) => activity.id.startsWith(prefix));
}

export function buildStoryExport(): StoryExport {
  return {
    activities: CONTENT.filter(isGodotCoreActivity).map((activity): StoryRecord => {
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

export function buildGodotData(): GodotData {
  return { "skills.json": buildSkillsExport(), "story.json": buildStoryExport() };
}

/** The exact bytes committed to godot/data/: two-space JSON, LF line endings, trailing newline. */
export function serializeGodotData(data: unknown): string {
  return `${JSON.stringify(data, null, 2)}\n`;
}
