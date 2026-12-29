import type { IDBPDatabase } from "idb";
import type { Activity, SkillId } from "../core/types";
import { getLandContentSync, loadLandContent } from "../content/lands";
import { BKT_DEFAULTS } from "../core/constants";
import { isBalanceTrueFalse } from "../core/balance";
import { type BktParams, initBkt, isMastered, updateBkt } from "../mastery/bkt";
import { gatedPKnown, rangeShown, recordSolved, rungCost, skillLadders, solvedFromAttempts } from "../mastery/evidence";
import { selectNextItem, predictSuccess, masteredSet, type MasteryState } from "../mastery/select";
import { retrievability, isDueForReview } from "../mastery/retention";
import { initFact, reviewFact, factRetrievability, type FactState } from "../mastery/facts";
import { fromAttempts, updateElo, expectedSuccess, type EloModel } from "../mastery/calibration";
import {
  openWonderlingsDB,
  putMastery,
  putCollected,
  putAttempt,
  putFact,
  getAllFacts,
  getAllAttempts,
  getOwnedRewards,
  putOwnedReward,
  type WonderlingsDB,
} from "../persistence/db";
import { REGIONS, newlyEarned, type Wonderling } from "../rewards/index";
import { PLACE_GRADE_CATALOG } from "../story/gradeCatalog";
import { openPlaceById } from "../story/lands";
import { earnedItems } from "../rewards/earn";

/** Serve a spaced review roughly every Nth new-learning item while reviews are
 *  due, so practice interleaves old and new (the spacing/interleaving that makes
 *  review effective) instead of front-loading or starving either. */
const REVIEW_CADENCE = 4;

/** Items not served again until this many others have come between. */
const RECENT_WINDOW = 3;

/** Fixed visit round length so young learners reach a natural stopping point. */
export const ROUND_SIZE = 5;

/**
 * BKT's guess rate per activity:
 *   - true/false balance equality (`judge: true`): 0.5
 *   - 3-way compare (`compare_quantity`, `fraction_bar` compare): 1/3
 *   - constructed answers: 0.1
 */
export function bktParamsFor(activityOrType: Activity | Activity["type"]): BktParams {
  if (typeof activityOrType !== "string") {
    if (activityOrType.type === "balance_equation" && isBalanceTrueFalse(activityOrType)) {
      return { ...BKT_DEFAULTS, pGuess: 0.5 };
    }
    if (activityOrType.type === "fraction_bar" && activityOrType.mode === "compare") {
      return { ...BKT_DEFAULTS, pGuess: 1 / 3 };
    }
    if (activityOrType.type === "compare_quantity") {
      return { ...BKT_DEFAULTS, pGuess: 1 / 3 };
    }
    return { ...BKT_DEFAULTS, pGuess: 0.1 };
  }
  if (activityOrType === "compare_quantity") return { ...BKT_DEFAULTS, pGuess: 1 / 3 };
  return { ...BKT_DEFAULTS, pGuess: 0.1 };
}

export interface Session {
  /** The activity the learner should see now, or null if nothing is playable. */
  current(): Activity | null;
  /**
   * Record the outcome of the current activity: update BKT + the spaced-review
   * schedule, log the attempt, persist, award, advance. Returns any Wonderlings
   * newly earned by this answer (a skill crossing the mastery threshold).
   */
  submit(grade: { correct: boolean }): Promise<Wonderling[]>;
  /** Live read of per-skill mastery (for shell UI / debugging). */
  mastery(): Readonly<MasteryState>;
  /** Whether answering the current activity right on the first try would master one of its skills. */
  wouldMaster(correct: boolean): boolean;
  /** Live read of collected Wonderling ids. */
  owned(): ReadonlySet<string>;
  /** 0-based index within the current 5-item visit round. */
  roundIndex(): number;
  /** Number of items per visit round (`5`). */
  roundSize(): number;
  /** True once all 5 items in the current visit round have been completed. */
  roundComplete(): boolean;
  /** Start the next 5-item visit round (resets round progress to 0). */
  startNextRound(): void;
  /** Close the IndexedDB connection (call on unmount / before deleteDB in tests). */
  close(): void;
}

/**
 * The continuous-learning loop. Hydrate mastery + spaced-review state from local
 * storage, then on each `pick` interleave two streams:
 *   - NEW learning: a DAG-fringe item at the [0.75,0.85] success band (selectNextItem).
 *   - REVIEW: a once-mastered skill whose retention has decayed below the review
 *     bar, or a fact whose spaced-repetition slot is due.
 * When nothing is learnable or due, it serves stretch practice from the region's
 * mastered skills, so a learner who has "finished" a region keeps playing instead
 * of dead-ending; it returns `null` only for a region with no playable items. An optional `regionId` scopes the pool to
 * one world-map cluster; an injectable `now` clock makes the time-based review
 * logic deterministic in tests.
 */
export async function createSession(
  db?: IDBPDatabase<WonderlingsDB>,
  regionId?: string,
  now: () => number = () => Date.now(),
  bypassLocks?: boolean,
): Promise<Session> {
  const database = db ?? (await openWonderlingsDB());

  const rows = await database.getAll("mastery");
  const mastery: MasteryState = {};
  const lastSeen: Record<SkillId, number> = {};
  for (const row of rows) {
    mastery[row.skill] = { pKnown: row.pKnown };
    if (row.lastSeenAt !== undefined) lastSeen[row.skill] = row.lastSeenAt;
  }

  const factStates = new Map<string, FactState>();
  for (const f of await getAllFacts(database)) factStates.set(f.factId, f);

  // Online difficulty/ability model, reconstructed from the attempts trace (the
  // trace is the single source of truth; no separate persistence). Updated live
  // on each submit so selection uses observed item difficulty within a session.
  const attempts = await getAllAttempts(database);
  let elo: EloModel = fromAttempts(attempts);
  // Which items of each skill were answered right on the first try (the range behind mastery).
  const solved = solvedFromAttempts(attempts);

  const collectionRows = await database.getAll("collection");
  const owned = new Set<string>(collectionRows.map((c) => c.id));
  const ownedRewards = new Set<string>((await getOwnedRewards(database)).map((r) => r.id)); // every reward already owned (stickers, characters, backgrounds, themes)

  // Load land-specific content lazily so `content/index` stays out of the entry bundle.
  const placeEntry = regionId ? openPlaceById(regionId) : undefined;
  const catalogMeta = regionId ? PLACE_GRADE_CATALOG[regionId] : undefined;
  let allPool: Activity[];
  if (placeEntry) {
    const landItems = getLandContentSync(placeEntry.land.id) ?? (await loadLandContent(placeEntry.land.id));
    allPool = landItems.length > 0 ? landItems : (await import("../content/index")).CONTENT;
  } else {
    allPool = (await import("../content/index")).CONTENT;
  }

  // Exact-place single-activity scope: strict `item.place === regionId && item.type === place.activityType`
  // when `regionId` matches a known place in the catalog; fallback to skill-set scoping otherwise.
  const placeSkillList = REGIONS.find((r) => r.id === regionId)?.skills ?? placeEntry?.place.skills ?? [];
  const intraPlaceSkills = regionId && placeSkillList.length > 0 ? new Set<SkillId>(placeSkillList) : undefined;
  let basePool: Activity[];
  if (regionId && catalogMeta && placeEntry) {
    const strict = allPool.filter((c) => c.place === regionId && c.type === catalogMeta.activityType);
    basePool =
      strict.length > 0
        ? strict
        : (await import("../content/index")).CONTENT.filter((c) => c.place === regionId && c.type === catalogMeta.activityType);
    if (basePool.length === 0 && intraPlaceSkills && intraPlaceSkills.size > 0) {
      basePool = allPool.filter((c) => c.skills.some((s) => intraPlaceSkills.has(s)));
    }
  } else if (intraPlaceSkills && intraPlaceSkills.size > 0) {
    basePool = allPool.filter((c) => c.skills.some((s) => intraPlaceSkills.has(s)));
  } else {
    basePool = allPool;
  }

  const ladders = skillLadders(basePool.length > 0 ? basePool : allPool);
  const recent: string[] = [];
  let sinceReview = 0;
  let stretchCursor = 0;
  let roundDoneCount = 0;

  /** BKT's update for one skill, held under the threshold until its range is shown. */
  function nextState(skill: SkillId, item: Activity, correct: boolean, solvedNow: typeof solved) {
    const before = mastery[skill] ?? initBkt();
    const after = updateBkt(before, correct, bktParamsFor(item));
    return { pKnown: gatedPKnown(before.pKnown, after.pKnown, rangeShown(skill, solvedNow, ladders)) };
  }

  /** The solved sets as they would be after `item` is answered (right or not). */
  function solvedAfter(item: Activity, correct: boolean): typeof solved {
    if (!correct) return solved;
    const copy: typeof solved = new Map([...solved].map(([k, v]) => [k, new Set(v)]));
    recordSolved(copy, item.id, item.skills);
    return copy;
  }

  /** Staleness of a candidate as a review item (lower = more urgent), or null if
   *  it is not review-eligible right now. Facts are due by their DSR schedule;
   *  non-fact items are due when a mastered skill they exercise has decayed. */
  function reviewScore(c: Activity, nowMs: number): number | null {
    if (recent.includes(c.id)) return null;
    if (c.type === "fact_recall") {
      const fs = factStates.get(c.id);
      if (fs && fs.reps > 0 && fs.dueAt <= nowMs) return factRetrievability(fs, nowMs);
      return null;
    }
    let best: number | null = null;
    for (const s of c.skills) {
      const st = mastery[s];
      if (!st) continue;
      const elapsed = nowMs - (lastSeen[s] ?? nowMs);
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
    for (const c of basePool) {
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

  /**
   * Smart stretch practice past mastery: rotate unsolved items first, then top-rung
   * and varied items via a rotating cursor so finished places never loop the 4 easiest items.
   */
  function pickStretch(): Activity | null {
    const mastered = masteredSet(mastery);
    const open = basePool.filter((c) => !recent.includes(c.id) && c.skills.every((s) => mastered.has(s)));
    const pool = open.length > 0 ? open : basePool.filter((c) => c.skills.every((s) => mastered.has(s)));
    if (pool.length === 0) return null;
    const unsolved = pool.filter((c) => !c.skills.every((s) => solved.get(s)?.has(c.id)));
    if (unsolved.length > 0) {
      const sorted = [...unsolved].sort((a, b) => (b.rung ?? 0) - (a.rung ?? 0) || a.id.localeCompare(b.id));
      const pickItem = sorted[stretchCursor % sorted.length];
      stretchCursor += 1;
      return pickItem;
    }
    const maxRung = Math.max(...pool.map((c) => c.rung ?? 0));
    const topAndVaried = [...pool].sort((a, b) => {
      const aTop = (a.rung ?? 0) === maxRung ? 0 : 1;
      const bTop = (b.rung ?? 0) === maxRung ? 0 : 1;
      if (aTop !== bTop) return aTop - bTop;
      const aVar = a.variant ?? "";
      const bVar = b.variant ?? "";
      return aVar.localeCompare(bVar) || a.id.localeCompare(b.id);
    });
    const pickItem = topAndVaried[stretchCursor % topAndVaried.length];
    stretchCursor += 1;
    return pickItem;
  }

  function pick(): Activity | null {
    const nowMs = now();
    const pool = basePool.filter((c) => !recent.includes(c.id));
    const paramsForPool = pool.length > 0 ? bktParamsFor(pool[0]) : BKT_DEFAULTS;
    const newItem = selectNextItem(
      pool,
      mastery,
      paramsForPool,
      (a) => expectedSuccess(elo, a.id),
      bypassLocks,
      (a) => rungCost(a, solved, ladders),
      intraPlaceSkills,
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

  let current = pick();

  return {
    current: () => current,
    mastery: () => mastery,
    owned: () => owned,
    roundIndex: () => Math.min(roundDoneCount, ROUND_SIZE - 1),
    roundSize: () => ROUND_SIZE,
    roundComplete: () => roundDoneCount >= ROUND_SIZE,
    startNextRound: () => {
      roundDoneCount = 0;
    },
    close: () => database.close(),
    wouldMaster(correct) {
      if (!current || !correct) return false;
      const item = current;
      const after = solvedAfter(item, true);
      return item.skills.some((s) => !isMastered(mastery[s] ?? initBkt()) && isMastered(nextState(s, item, true, after)));
    },
    async submit(grade) {
      if (!current) return [];
      const answered = current;
      const nowMs = now();

      // Predicted success at serve time using the same item BKT parameters as updateBkt & selectNextItem.
      const itemParams = bktParamsFor(answered);
      const preds = answered.skills.map((s) => predictSuccess(mastery[s] ?? initBkt(), itemParams));
      const predicted = preds.reduce((a, b) => a + b, 0) / preds.length;

      const solvedNow = solvedAfter(answered, grade.correct);
      for (const skill of answered.skills) {
        const next = nextState(skill, answered, grade.correct, solvedNow);
        mastery[skill] = next;
        lastSeen[skill] = nowMs;
        await putMastery(database, skill, next, nowMs);
      }

      // Fact_recall items also advance their DSR spaced-repetition slot.
      if (answered.type === "fact_recall") {
        const prev = factStates.get(answered.id) ?? initFact(answered.id, nowMs);
        const updated = reviewFact(prev, grade.correct, nowMs);
        factStates.set(answered.id, updated);
        await putFact(database, updated);
      }

      // Append the raw attempt to the on-device trace (continuous-learning substrate).
      await putAttempt(database, {
        activityId: answered.id,
        skills: answered.skills,
        correct: grade.correct,
        predicted,
        ts: nowMs,
      });

      // Advance the online Elo model with this outcome (Birdbrain-style).
      elo = updateElo(elo, answered.id, grade.correct);

      if (grade.correct) recordSolved(solved, answered.id, answered.skills);
      recent.push(answered.id);
      if (recent.length > RECENT_WINDOW) recent.shift();

      // Award any Wonderlings whose skill just crossed the mastery threshold.
      const fresh = newlyEarned(mastery, owned);
      if (fresh.length > 0) {
        for (const m of fresh) {
          owned.add(m.id);
          await putCollected(database, m.id, nowMs);
        }
      }
      // Save every reward this answer earned (stickers, backgrounds, themes, and the Wonderlings as characters).
      for (const item of earnedItems(mastery, ownedRewards)) { // only rewards not owned yet, in catalogue order
        ownedRewards.add(item.id); // owned from now on, so it is never earned twice
        await putOwnedReward(database, { id: item.id, kind: item.kind, earnedAt: nowMs }); // kept on this device
      }

      current = pick();
      roundDoneCount += 1;
      return fresh;
    },
  };
}
