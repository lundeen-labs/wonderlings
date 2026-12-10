import type { SkillId } from "../core/types";

export interface SkillNode {
  id: SkillId;
  label: string;
  prerequisites: SkillId[];
  gateway?: boolean;
}

export const SKILL_DAG: Record<SkillId, SkillNode> = {
  "number_sense.count": { id: "number_sense.count", label: "Counting & cardinality", prerequisites: [], gateway: true },
  "number_sense.one_more_less": { id: "number_sense.one_more_less", label: "One more, one less", prerequisites: ["number_sense.count"] },
  "number_sense.cardinality": { id: "number_sense.cardinality", label: "Cardinality", prerequisites: ["number_sense.count"] },
  "number_sense.compare": { id: "number_sense.compare", label: "Compare quantities", prerequisites: ["number_sense.cardinality"] },
  "fluency.make_ten": { id: "fluency.make_ten", label: "Make ten", prerequisites: ["number_sense.cardinality"] },
  "fluency.add_within_20": { id: "fluency.add_within_20", label: "Add within 20", prerequisites: ["fluency.make_ten"], gateway: true },
  "place_value.teen": { id: "place_value.teen", label: "Teen numbers as ten + ones", prerequisites: ["number_sense.cardinality"] },
  "place_value.two_digit": { id: "place_value.two_digit", label: "Two-digit place value", prerequisites: ["place_value.teen"], gateway: true },
  "equality.relation": { id: "equality.relation", label: "Equal sign as a relation", prerequisites: ["fluency.add_within_20"], gateway: true },
  // Wonderlings Jungle, Jaguar Rocks and Hammock Hollow. Prerequisites follow `story/skills.ts`; quick looks,
  // which the charted graph lists as a root, lean on the live counting root so a first launch still starts there.
  "number_sense.subitize": { id: "number_sense.subitize", label: "Quick looks: see how many at once", prerequisites: ["number_sense.count"] },
  "operations.join_separate_10": { id: "operations.join_separate_10", label: "Add to and take from within 10", prerequisites: ["number_sense.cardinality"] },
  "operations.story_problems_10": { id: "operations.story_problems_10", label: "Story problems within 10", prerequisites: ["operations.join_separate_10"] },
  "operations.number_bonds_10": { id: "operations.number_bonds_10", label: "Number bonds: two parts make a whole", prerequisites: ["operations.join_separate_10"] },
  "fluency.within_5": { id: "fluency.within_5", label: "Add and subtract within 5", prerequisites: ["operations.number_bonds_10", "number_sense.subitize"] },
  // Coral Reef (land 2): Shell Beach and Kelp Forest. Prerequisites follow `story/skills.ts`, with the
  // Jungle's charted add-to/take-from skill replaced by the live cardinality skill it builds on.
  "subtraction.take_away_10": { id: "subtraction.take_away_10", label: "Take away within 10", prerequisites: ["number_sense.cardinality"] },
  "subtraction.part_whole": { id: "subtraction.part_whole", label: "Parts and whole", prerequisites: ["subtraction.take_away_10", "fluency.make_ten"] },
  "subtraction.missing_addend": { id: "subtraction.missing_addend", label: "Subtract as a missing part", prerequisites: ["subtraction.part_whole"] },
  "subtraction.within_20": { id: "subtraction.within_20", label: "Subtract within 20", prerequisites: ["subtraction.missing_addend", "fluency.add_within_20"], gateway: true }, // the reef's gateway (the warm-up probes the Jungle's only)
  // Octopus Cave (Inky's pearl path to 120): prerequisites as charted in `story/skills.ts`.
  "number_sense.count_120": { id: "number_sense.count_120", label: "Count to 120, on and back", prerequisites: ["number_sense.count"] }, // 1.NBT.1
  "place_value.ten_more_less": { id: "place_value.ten_more_less", label: "10 more, 10 less", prerequisites: ["place_value.two_digit"] }, // 1.NBT.5
  // Coral Garden (Clementine): story problems on the bar model, three addends, make-ten-first. The
  // prerequisites are the ones `story/skills.ts` charted, all live skills.
  "operations.story_problems_20": { id: "operations.story_problems_20", label: "Story problems within 20", prerequisites: ["subtraction.within_20"] },
  "operations.add_three": { id: "operations.add_three", label: "Add three numbers", prerequisites: ["fluency.add_within_20"] },
  "operations.properties": { id: "operations.properties", label: "Turn-around and grouping strategies", prerequisites: ["operations.add_three"] },
  // Toucan Treetops (the Jungle's fifth place, Palette): patterns, sorting and one-to-one matching. Ids and
  // prerequisites from `story/skills.ts` (docs/curriculum/architecture.md, PreK and K strands); no gateway.
  "number_sense.match": { id: "number_sense.match", label: "Match and count", prerequisites: [] }, // K.CC.4a
  "patterns.repeat": { id: "patterns.repeat", label: "Copy a repeating pattern", prerequisites: [] },
  "patterns.extend_create": { id: "patterns.extend_create", label: "Extend and make patterns", prerequisites: ["patterns.repeat"] },
  "patterns.growing": { id: "patterns.growing", label: "Growing patterns", prerequisites: ["patterns.extend_create", "number_sense.count"] }, // readiness for 2.NBT.2
  "data.sort_classify": { id: "data.sort_classify", label: "Sort and describe", prerequisites: ["number_sense.count"] }, // K.MD.3
  "equality.unknown_position": { id: "equality.unknown_position", label: "The unknown in any place", prerequisites: ["equality.relation"] },
};

export function prerequisitesOf(id: SkillId): SkillId[] {
  return SKILL_DAG[id]?.prerequisites ?? [];
}

export function isUnlocked(id: SkillId, masteredIds: ReadonlySet<SkillId>): boolean {
  return prerequisitesOf(id).every((p) => masteredIds.has(p));
}

export function hasCycle(dag: Record<SkillId, SkillNode>): boolean {
  const visiting = new Set<SkillId>();
  const done = new Set<SkillId>();

  function visit(id: SkillId): boolean {
    if (done.has(id)) return false;
    if (visiting.has(id)) return true;
    visiting.add(id);
    for (const pre of dag[id]?.prerequisites ?? []) {
      if (visit(pre)) return true;
    }
    visiting.delete(id);
    done.add(id);
    return false;
  }

  return Object.keys(dag).some((id) => visit(id));
}
