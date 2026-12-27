import { useEffect, useState } from "react";
import type { SkillId } from "../core/types";
import { activeDb } from "../persistence/activeDb";
import { getLevels } from "../persistence/learner";
import { REGIONS } from "../rewards";
import { landLevels, levelIndex } from "../rules/level";
import { R } from "../rules/constants";
import { landById } from "../story/lands";

/** What the badge shows for a peak level: a plant that grows, and for 2nd grade on, the grade's words too. */
export interface LandLevelLook {
  icon: string;
  words: string;
  /** The words a screen reader hears. */
  label: string;
}

/** The plant for each half-grade of kindergarten and 1st grade: no numbers for pre-readers (step 3). */
const YOUNG = ["🌱", "🌿", "🪴", "🌻"] as const;
const YOUNG_WORDS = ["Sprouting", "Growing", "Blooming", "Bright flower"] as const;

/** The badge for a peak level index (0 = K.0), or null for none. */
export function landLevelLook(peak: number | null, landName: string): LandLevelLook | null {
  if (peak === null) return null;
  if (peak < YOUNG.length) return { icon: YOUNG[peak], words: YOUNG_WORDS[peak], label: `Your ${landName} level: ${YOUNG_WORDS[peak].toLowerCase()}` };
  const grade = R.LEVEL_NAMES[peak].split(".")[0];
  return { icon: "🌳", words: `Grade ${grade}`, label: `Your ${landName} level: grade ${grade} work` };
}

/** The skills a land teaches: its places' skills (the Jungle also its regions'). */
function landSkills(landId: string): SkillId[] {
  const land = landById(landId);
  const fromPlaces = land?.places.flatMap((p) => p.skills) ?? [];
  const fromRegions = landId === "jungle" ? REGIONS.flatMap((r) => r.skills) : [];
  return [...new Set<SkillId>([...fromPlaces, ...fromRegions])];
}

/**
 * The child's level in one land, for its own skills only (step 3, design section 3.2): the highest peak among
 * them, never a drop (a drop is never seen). Shown in kind: a plant that grows through kindergarten and 1st
 * grade with no number, then a tree with the grade from 2nd grade on. Decorative size, not a tap target; the
 * words are for a screen reader. Nothing until the child has a level in the land.
 */
export function LandLevelBadge({ landId, landName }: { landId: string; landName: string }) {
  const [peak, setPeak] = useState<number | null>(null);
  useEffect(() => {
    const db = activeDb();
    if (!db) return;
    let live = true;
    void getLevels(db).then((rows) => {
      const shown = landLevels(landSkills(landId), rows).map((r) => levelIndex(r.shown)).filter((i): i is number => i !== null);
      if (live) setPeak(shown.length ? Math.max(...shown) : null);
    }, () => {});
    return () => {
      live = false;
    };
  }, [landId]);
  const look = landLevelLook(peak, landName);
  if (!look) return null;
  return (
    <span data-testid="land-level" data-peak={peak ?? undefined} role="img" aria-label={look.label} title={look.words} className="inline-flex shrink-0 items-center gap-1 rounded-full border-2 border-jg-ink/50 bg-white/85 px-1.5 text-sm font-bold text-jg-ink">
      <span aria-hidden="true">{look.icon}</span>
      {peak !== null && peak >= YOUNG.length && <span aria-hidden="true" className="short:hidden">{look.words}</span>}
    </span>
  );
}
