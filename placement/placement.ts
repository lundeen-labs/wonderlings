/**
 * Silent placement — the first-launch warm-up's pure logic (no React, one tiny
 * IndexedDB write). A brand-new learner starts every skill at the BKT prior, so a
 * child who can already count and add would otherwise grind through items they
 * know. Before the world map, a short warm-up runs, probing the DAG's gateway
 * checkpoints in order; the first gate the child misses on a first try ends it.
 *
 * "Silent" is the point: the warm-up never says right or wrong, never shows a
 * score, and its only output is a conservative nudge to the mastery model. It
 * never marks anything mastered, never unlocks a region, never awards a Wonderling.
 *
 * Shape of the run (the adaptive rule, step by step):
 *   gate 1  number_sense.count       3 items (also where the child learns the controls)
 *   gate 2  fluency.add_within_20    1 item
 *   gate 3  place_value.two_digit    1 item
 *   gate 4  equality.relation        1 item
 * A gate passes only when every one of its items is right on the first try. The
 * run always finishes the gate it is on, then stops at the first gate that did
 * not pass, so it is 3 items at the shortest (gate 1 missed) and 6 at the longest.
 */

import type { IDBPDatabase } from "idb";
import type { Activity, SkillId } from "../core/types";
import { CONTENT } from "../content/index";
import { SKILL_DAG, prerequisitesOf } from "../mastery/dag";
import { REGIONS } from "../rewards/catalog"; // the Jungle's skills: the warm-up probes the starting land only
import type { MasteryState } from "../mastery/select";
import { R } from "../rules/constants"; // the probably-known seed
import { getMastery, putMastery, type WonderlingsDB } from "../persistence/db";

/**
 * The pKnown a passed gate seeds into each of its prerequisite skills: 0.6.
 *
 * Why 0.6: it is exactly the BKT posterior after ONE correct first-try answer from
 * the 0.2 prior with the engine's own parameters (slip 0.1, guess 0.2, transit 0.15):
 *   P(known | correct) = 0.2·0.9 / (0.2·0.9 + 0.8·0.2) = 0.529…, then
 *   + (1 − 0.529…)·0.15 = 0.600.
 * So a passed gate counts as one correct observation on each skill beneath it —
 * no stronger than what the engine would conclude from a single item. It stays
 * below CPA_PROGRESS_MASTERY (0.7), so the warm-up alone never moves a child off
 * the concrete presentation, and well below MASTERY_THRESHOLD (0.95), so nothing
 * is marked mastered, nothing unlocks and no Wonderling is earned. What it does buy:
 * a seeded skill reaches mastery after 2 correct answers instead of 3, so the
 * learner climbs to their real fringe one item sooner per known skill.
 */
export const PLACEMENT_SEED_PKNOWN = R.PROBABLY_KNOWN_PKNOWN; // 0.6, from rules/constants.ts

/** Items probing each gateway checkpoint (ids from CONTENT; a test asserts each
 *  exists and exercises its gate's skill). Gate 1 is three gentle items so the
 *  child also meets the ten-frame and the number line before anything harder. */
const GATE_ITEMS: Record<SkillId, string[]> = {
  "number_sense.count": ["ten_frame_build:3", "number_line_jump:0-4", "ten_frame_build:5"],
  "fluency.add_within_20": ["fact:5+3"],
  "place_value.two_digit": ["base_ten:23"],
  "equality.relation": ["balance:tf:8=5+3"],
};

export interface PlacementGate {
  skill: SkillId;
  items: Activity[];
}

/** Depth of a skill in the DAG: 0 for a root, else 1 + the deepest prerequisite. */
function depthOf(skill: SkillId): number {
  const pres = prerequisitesOf(skill);
  return pres.length === 0 ? 0 : 1 + Math.max(...pres.map(depthOf));
}

/**
 * The gateway checkpoints in DAG order: shallower gates first, ties broken by the
 * DAG's own declaration order, the Jungle's gates only. For the K-2 graph this is count →
 * add within 20 → two-digit place value → equality.
 */
export function gatewayOrder(): SkillId[] {
  const ids = Object.keys(SKILL_DAG);
  const jungle = new Set(REGIONS.flatMap((r) => r.skills)); // a later land's gateway is not probed on first launch
  return ids
    .filter((id) => SKILL_DAG[id].gateway === true && jungle.has(id))
    .map((id) => ({ id, depth: depthOf(id), at: ids.indexOf(id) }))
    .sort((a, b) => a.depth - b.depth || a.at - b.at)
    .map((g) => g.id);
}

/** The full warm-up plan: each gate in order with its probe items resolved from CONTENT. */
export function placementPlan(): PlacementGate[] {
  return gatewayOrder().map((skill) => ({
    skill,
    items: (GATE_ITEMS[skill] ?? []).map((id) => {
      const item = CONTENT.find((c) => c.id === id);
      if (!item) throw new Error(`Placement item ${id} is not in CONTENT`);
      return item;
    }),
  }));
}

/** Where the warm-up is. `passed` is always a prefix of the gate order. */
export interface PlacementState {
  gate: number;
  item: number;
  /** True while the current gate has had no first-try miss yet. */
  gateClean: boolean;
  passed: SkillId[];
  done: boolean;
}

export const INITIAL_PLACEMENT: PlacementState = { gate: 0, item: 0, gateClean: true, passed: [], done: false };

/**
 * Record the first-try outcome of the current item and move on. Finishing a gate
 * that stayed clean adds it to `passed` and opens the next gate; finishing a gate
 * with any miss (or the last gate) ends the warm-up.
 */
export function advancePlacement(
  state: PlacementState,
  firstTryCorrect: boolean,
  plan: PlacementGate[] = placementPlan(),
): PlacementState {
  if (state.done) return state;
  const gate = plan[state.gate];
  const clean = state.gateClean && firstTryCorrect;
  if (state.item + 1 < gate.items.length) {
    return { ...state, item: state.item + 1, gateClean: clean };
  }
  if (!clean) return { ...state, gateClean: false, done: true };
  const passed = [...state.passed, gate.skill];
  if (state.gate + 1 >= plan.length) return { gate: state.gate, item: state.item, gateClean: true, passed, done: true };
  return { gate: state.gate + 1, item: 0, gateClean: true, passed, done: false };
}

/** The item to show now, or null once the warm-up is over. */
export function currentPlacementItem(
  state: PlacementState,
  plan: PlacementGate[] = placementPlan(),
): Activity | null {
  if (state.done) return null;
  return plan[state.gate]?.items[state.item] ?? null;
}

/** Every skill strictly beneath `skill` in the DAG (its transitive prerequisites). */
export function prerequisiteClosure(skill: SkillId): SkillId[] {
  const seen = new Set<SkillId>();
  const walk = (s: SkillId) => {
    for (const pre of prerequisitesOf(s)) {
      if (seen.has(pre)) continue;
      seen.add(pre);
      walk(pre);
    }
  };
  walk(skill);
  return Object.keys(SKILL_DAG).filter((id) => seen.has(id));
}

/**
 * The seeds a set of passed gates implies: every prerequisite skill of a passed
 * gate gets {@link PLACEMENT_SEED_PKNOWN}. Gates themselves are not seeded (one
 * item is not evidence enough for the gate skill), and a root gate (counting) has
 * no prerequisites, so passing it alone seeds nothing.
 */
export function placementSeeds(passedGates: SkillId[]): MasteryState {
  const out: MasteryState = {};
  for (const gate of passedGates) {
    for (const skill of prerequisiteClosure(gate)) out[skill] = { pKnown: PLACEMENT_SEED_PKNOWN };
  }
  return out;
}

/**
 * Write the seeds to the `mastery` store — the warm-up's ONLY write besides the
 * settings flag. A seed only ever raises pKnown (an existing higher value wins), and
 * no `lastSeenAt` is stamped, so the spaced-review clock is untouched. Returns the
 * skills actually written with their new state.
 */
export async function seedPlacement(
  db: IDBPDatabase<WonderlingsDB>,
  passedGates: SkillId[],
): Promise<MasteryState> {
  const written: MasteryState = {};
  for (const [skill, seed] of Object.entries(placementSeeds(passedGates))) {
    const existing = await getMastery(db, skill);
    if (existing && existing.pKnown >= seed.pKnown) continue;
    await putMastery(db, skill, seed);
    written[skill] = seed;
  }
  return written;
}

/** What the shell knows at boot when deciding whether to run the warm-up. */
export interface FirstLaunchFacts {
  placementDone: boolean;
  masteryRows: number;
  attempts: number;
}

/**
 * First launch only: run the warm-up when placement has not been done AND the
 * learner has no mastery rows AND no attempts. Any mastery row or attempt means an
 * existing learner (including one from before the warm-up existed), who counts as
 * placed whatever the stored flag says.
 */
export function needsPlacement(f: FirstLaunchFacts): boolean {
  return !f.placementDone && f.masteryRows === 0 && f.attempts === 0;
}

/**
 * Warm, score-free acknowledgements, rotated by item. The SAME words follow a
 * right and a wrong answer — nothing here may reveal correctness, and none promises
 * another item (the run may be about to end). Process words only (what the child
 * did), never ability words.
 */
export const WARMUP_ACKS = [
  "Thank you for showing me!",
  "I liked watching you move those!",
  "You gave it a go. Thank you!",
  "Thanks for trying that with me!",
  "You moved every piece yourself!",
  "You took your time with that one!",
] as const;

export function warmupAck(index: number): string {
  return WARMUP_ACKS[index % WARMUP_ACKS.length];
}
