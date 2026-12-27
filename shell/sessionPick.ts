import type { Activity, Attempt, SkillId } from "../core/types";
import { generateEndlessActivity } from "../content/endless"; // endless adaptive play past a place's mastery
import { rungCost, type Ladders, type Solved } from "../mastery/evidence";
import { computeLadderState, type LadderState } from "../mastery/ladder"; // the endless staircase and its level
import { selectNextItem, masteredSet, type MasteryState } from "../mastery/select";
import { retrievability, isDueForReview } from "../mastery/retention";
import { factRetrievability, type FactState } from "../mastery/facts";
import { expectedSuccess, type EloModel } from "../mastery/calibration";

/** Serve a spaced review roughly every Nth new-learning item while reviews are
 *  due, so practice interleaves old and new (the spacing/interleaving that makes
 *  review effective) instead of front-loading or starving either. */
const REVIEW_CADENCE = 4;

/** The live session state the picker reads (owned by `createSession`, mutated by its `submit`). */
export interface PickContext {
  basePool: readonly Activity[];
  placeSkills: readonly SkillId[];
  regionId?: string;
  mastery: MasteryState;
  lastSeen: Record<SkillId, number>;
  factStates: Map<string, FactState>;
  attempts: Attempt[];
  solved: Solved;
  ladders: Ladders;
  keptLadders: Ladders;
  recent: string[];
  bypassLocks?: boolean;
  now: () => number;
  rand: () => number;
  elo: () => EloModel;
}

/** The picker: the next item, and the endless staircase of the place. */
export interface Picker {
  pick(tieBreak?: () => number): Activity | null;
  ladderState(): LadderState | null;
}

/** Build the picker over a session's live state. */
export function createPicker(ctx: PickContext): Picker {
  let sinceReview = 0;

  /** Staleness of a candidate as a review item (lower = more urgent), or null if
   *  it is not review-eligible right now. Facts are due by their DSR schedule;
   *  non-fact items are due when a mastered skill they exercise has decayed. */
  function reviewScore(c: Activity, nowMs: number): number | null {
    if (ctx.recent.includes(c.id)) return null;
    if (c.type === "fact_recall") {
      const fs = ctx.factStates.get(c.id);
      if (fs && fs.reps > 0 && fs.dueAt <= nowMs) return factRetrievability(fs, nowMs);
      return null;
    }
    let best: number | null = null;
    for (const s of c.skills) {
      const st = ctx.mastery[s];
      if (!st) continue;
      const elapsed = nowMs - (ctx.lastSeen[s] ?? nowMs);
      if (isDueForReview(st, elapsed)) {
        const r = retrievability(st, elapsed);
        best = best === null ? r : Math.min(best, r);
      }
    }
    return best;
  }

  function pickReview(nowMs: number): Activity | null {
    let best: Activity | null = null;
    let bestScore = Infinity;
    for (const c of ctx.basePool) {
      const score = reviewScore(c, nowMs);
      if (score === null) continue;
      // Most-forgotten first; ties broken by id so selection is deterministic.
      if (score < bestScore || (score === bestScore && best !== null && c.id < best.id)) {
        bestScore = score;
        best = c;
      }
    }
    return best;
  }

  /** The endless staircase of the place being played, or null with no place (`mastery/ladder.ts`). */
  function ladderState(): LadderState | null {
    return ctx.regionId && ctx.placeSkills.length > 0 ? computeLadderState(ctx.regionId, [...ctx.placeSkills], ctx.attempts, ctx.mastery) : null;
  }

  /**
   * Practice past mastery, so a finished place never dead-ends: once every skill its items teach is
   * mastered, endless adaptive items across all of its kinds of board (`content/endless.ts`); before
   * that, the items of its mastered skills not yet answered right, then the rest in turn. It never gates
   * or unlocks anything.
   */
  function pickStretch(): Activity | null {
    const mastered = masteredSet(ctx.mastery);
    const state = ctx.placeSkills.every((s) => mastered.has(s)) ? ladderState() : null;
    const endless = state ? generateEndlessActivity(state, ctx.elo(), ctx.rand) : null;
    if (endless) return endless;
    const open = ctx.basePool.filter((c) => !ctx.recent.includes(c.id) && c.skills.every((s) => mastered.has(s)));
    return open.find((c) => !c.skills.every((s) => ctx.solved.get(s)?.has(c.id))) ?? open[0] ?? null;
  }

  /** Pick the next item; `tieBreak` draws among equally good candidates (`mastery/select.ts`). */
  function pick(tieBreak: () => number = ctx.rand): Activity | null {
    const nowMs = ctx.now();
    const pool = ctx.basePool.filter((c) => !ctx.recent.includes(c.id));
    const elo = ctx.elo();
    const newItem = selectNextItem(
      pool,
      ctx.mastery,
      undefined,
      (a) => expectedSuccess(elo, a.id),
      ctx.bypassLocks,
      (a) => rungCost(a, ctx.solved, ctx.ladders, ctx.keptLadders),
      tieBreak,
    );
    const reviewItem = pickReview(nowMs);

    // Inject a review when one is due and either new learning is exhausted or the
    // interleave cadence has come round; otherwise keep teaching new material.
    if (reviewItem && (newItem === null || sinceReview >= REVIEW_CADENCE)) {
      sinceReview = 0;
      return reviewItem;
    }
    if (newItem) {
      sinceReview += 1;
      return newItem;
    }
    // Nothing learnable or due: keep practising the region's mastered skills.
    return reviewItem ?? pickStretch();
  }

  return { pick, ladderState };
}
