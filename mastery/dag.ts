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
