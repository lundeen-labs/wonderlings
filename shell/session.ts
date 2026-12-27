import type { IDBPDatabase } from "idb";
import type { Activity, Attempt, AttemptKind, CpaLevel, SkillId } from "../core/types";
import { CONTENT, RETIRED_CONTENT, WAITING_CONTENT } from "../content/index";
import { BKT_DEFAULTS, RECENT_ITEM_WINDOW } from "../core/constants";
import { type BktParams, initBkt, isMastered, updateBkt } from "../mastery/bkt";
import { gatedPKnown, rangeShown, recordSolved, skillLadders, solvedFromAttempts, solvedSince } from "../mastery/evidence";
import { isEndlessId, type LadderState } from "../mastery/ladder"; // the endless staircase and its level
import { evidenceFor } from "../mastery/strategy"; // strategy skills learn only from efficient routes
import { predictSuccess, type MasteryState } from "../mastery/select";
import { initFact, reviewFact, type FactState } from "../mastery/facts";
import { fromAttempts, updateElo, type EloModel } from "../mastery/calibration";
import { createPicker, type Served, type Thinking } from "./sessionPick"; // the slot order: worked rounds, reviews, practice, stretch
import { syncHeldLands } from "./heldLands"; // the lands the child has finished (story/finished.ts)
import { openCheckBook } from "./sessionChecks"; // learned step two: checks at 7, 21 and 56 days
import { openLevelBook, type PlaceRow } from "./sessionLevels"; // half-grade levels per skill
import { createPlaceGuide } from "./sessionOffers"; // the closest row, the skill underneath, the CPA stage, the offers
import { createRounds, type RoundOffer } from "./sessionRounds"; // practice rounds for held facts
import { getLearner, putLearner } from "../persistence/learner"; // the child's last round counts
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
import { openPlaceById } from "../story/lands"; // the skills of a place outside the Jungle
import { earnedItems } from "../rewards/earn"; // the reward catalogue's deterministic earning rules
import { feedsFor } from "../rules/feeds"; // what each kind of answer feeds (level, BKT, range, checks)
import { R } from "../rules/constants";
import type { Offer } from "../rules/miss";

/** A tie-break that never swaps: among equally good candidates the first in content order stays. */
const KEEP_FIRST_TIE = (): number => 1;

/** Items not served again until this many others have come between. */
const RECENT_WINDOW = RECENT_ITEM_WINDOW;

/**
 * BKT's guess rate per item: a true-or-false seesaw (two buttons) is a coin flip and a three-way
 * compare a 1-in-3 guess, while a number pad or a board the child builds has a large answer space, so
 * a lucky right answer is rare.
 */
export function bktParamsFor(item: Activity): BktParams {
  if (item.type === "balance_equation" && item.missing === "neither") return { ...BKT_DEFAULTS, pGuess: 0.5 };
  if (item.type === "compare_quantity") return { ...BKT_DEFAULTS, pGuess: 1 / 3 };
  return { ...BKT_DEFAULTS, pGuess: 0.1 };
}

/** What the current question is, for the player (design section 4): its kind and the beats around it. */
export interface ServedInfo {
  kind: AttemptKind;
  thinking?: Thinking;
  workedExample?: Activity;
  /** The answer before this question moved the child's level up (a drop is never reported). */
  levelUp?: true;
  /** The stage to draw it at: objects, pictures, numbers by first-try rights in its skill (design section 3.6). */
  cpa: CpaLevel;
}

/** Session switches. `workedRounds`: a new skill opens with two worked rounds (design section 4, slot 1); the app
 * turns them on for boards that can show the example beside them (`player/boardStages.ts`). `renderable`: the
 * stages a board draws, for the object, picture, number order. */
export interface SessionOptions {
  /** Worked rounds for every new skill, or only for the items whose board can show the example. */
  workedRounds?: boolean | ((item: Activity) => boolean);
  /** The stages a board can draw an item at (objects, pictures, numbers); default: only its authored stage. */
  renderable?: (item: Activity) => readonly CpaLevel[];
}

export interface Session {
  /** The activity the learner should see now, or null if nothing is playable. */
  current(): Activity | null;
  /** The kind of the current question and its beats (thinking line, worked example, a level-up just before). */
  served(): ServedInfo | null;
  /**
   * Record the outcome of the current activity: update BKT + the spaced-review
   * schedule, log the attempt, persist, award, advance. Returns any Wonderlings
   * newly earned by this answer (a skill crossing the mastery threshold).
   */
  submit(grade: { correct: boolean; strategy?: string }): Promise<Wonderling[]>; // `strategy`: the tag a board derived (mastery/strategy.ts)
  /** The offer a first-try miss on the current question brings, given the stage on screen (design section 3.5). */
  offerOnMiss(cpaNow: CpaLevel): Offer;
  /** Take the skill underneath: the current question is recorded as missed, then up to 3 of its questions come next. */
  takeUnderneath(): Promise<Wonderling[]>;
  /** The practice-round offer standing now, the round being played, and the count of a round just ended. */
  round(): { offer: RoundOffer | null; active: boolean; done: { count: number } | null };
  /** Say yes to the round offer (the round's first question replaces the current one) or no. */
  answerRound(yes: boolean): void;
  /** The child has seen their round count. */
  seenRoundCount(): void;
  /** Live read of per-skill mastery (for shell UI / debugging). */
  mastery(): Readonly<MasteryState>;
  /** The endless level state while the current activity is an endless item (`content/endless.ts`), else null. */
  ladder(): LadderState | null;
  /** Whether answering the current activity right on the first try would master one of its skills. */
  wouldMaster(correct: boolean): boolean;
  /** Live read of collected Wonderling ids. */
  owned(): ReadonlySet<string>;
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
  rand: () => number = Math.random, // tie-breaks and endless choices; injectable for deterministic tests
  options: SessionOptions = {},
): Promise<Session> {
  const database = db ?? (await openWonderlingsDB());

  const rows = await database.getAll("mastery");
  const checks = await openCheckBook(database, rows, now()); // old saves' mastered skills get their check rows once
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
  // Which items of each skill were answered right on the first try (the range behind mastery). Each
  // attempt counts under its item's skills as they are now, not as logged: an old save's subtraction
  // facts were logged under fluency.add_within_20 and must not count toward it. An item that is gone
  // keeps its logged skills, and `rangeShown`/`rungCost` then ignore it (it is on no current ladder).
  const skillsNow = new Map([...CONTENT, ...WAITING_CONTENT, ...RETIRED_CONTENT].map((c) => [c.id, c.skills]));
  const solved = solvedFromAttempts(attempts.map((a) => ({ ...a, skills: skillsNow.get(a.activityId) ?? a.skills })));

  const collectionRows = await database.getAll("collection");
  const owned = new Set<string>(collectionRows.map((c) => c.id));
  const ownedRewards = new Set<string>((await getOwnedRewards(database)).map((r) => r.id)); // every reward already owned (stickers, characters, backgrounds, themes)

  // Region scope: restrict the pool to activities touching the region's skills.
  // No region (or an unknown id) → the full content pool.
  const regionSkills = regionId
    ? new Set(REGIONS.find((r) => r.id === regionId)?.skills ?? openPlaceById(regionId)?.place.skills ?? []) // a Jungle region, or a live place of another open land
    : null;
  const basePool =
    regionSkills && regionSkills.size > 0
      ? CONTENT.filter((c) => c.skills.some((s) => regionSkills.has(s)))
      : CONTENT;

  // The place's skills its served items teach (a place may also list charted skills, never mastered here).
  const placeSkills = regionSkills ? [...regionSkills].filter((s) => basePool.some((c) => c.skills.includes(s))) : [];

  // The place's activity rows (one per grade), slim and loaded lazily so they stay out of the first screen.
  const byPlace = (await import("../story/activities/placeRows.json")).default as Record<string, PlaceRow[]>;
  const placeRows: readonly PlaceRow[] = (regionId && byPlace[regionId]) || [];
  const levels = await openLevelBook(database, placeSkills, placeRows, attempts);

  const guide = createPlaceGuide({ basePool, placeRows, attempts, levels });
  const underneathQueue: SkillId[] = [];
  const learner = await getLearner(database);
  const rounds = createRounds(basePool, { ...(learner.lastRoundCount ?? {}) } as Partial<Record<SkillId, number>>);
  const renderable = options.renderable ?? ((item: Activity) => [item.cpa]);

  const ladders = skillLadders(CONTENT);
  // Items a save can hold that are no longer served (waiting or retired): their right answers still count
  // toward their skill's range, so no player loses headway when an item stops being served.
  const keptLadders = skillLadders([...WAITING_CONTENT, ...RETIRED_CONTENT]);
  const recent: string[] = [];

  /**
   * BKT's update for one skill, held under the threshold until its range is shown. After a failed check the
   * range counts only right answers since the failure (`failedAt`): step one needs fresh evidence.
   */
  function nextState(skill: SkillId, item: Activity, correct: boolean, solvedNow: typeof solved, counts = true) {
    const before = mastery[skill] ?? initBkt();
    const after = updateBkt(before, correct, bktParamsFor(item));
    const failedAt = checks.row(skill)?.failedAt;
    const live = counts ? [{ activityId: item.id, skills: item.skills, correct, ts: Number.POSITIVE_INFINITY }] : [];
    const logged = attempts.map((a) => ({ ...a, skills: skillsNow.get(a.activityId) ?? a.skills })); // as the range reads them
    const evidence = failedAt === undefined ? solvedNow : solvedSince(skill, [...logged, ...live], failedAt);
    return { pKnown: gatedPKnown(before.pKnown, after.pKnown, rangeShown(skill, evidence, ladders, keptLadders)) };
  }

  /** The solved sets as they would be after `item` is answered (right or not). */
  function solvedAfter(item: Activity, correct: boolean): typeof solved {
    if (!correct) return solved;
    const copy: typeof solved = new Map([...solved].map(([k, v]) => [k, new Set(v)]));
    recordSolved(copy, item.id, item.skills);
    return copy;
  }

  const picker = createPicker({
    basePool,
    placeSkills,
    placeRows,
    regionId,
    mastery,
    lastSeen,
    factStates,
    attempts,
    solved,
    ladders,
    keptLadders,
    recent,
    checks,
    levels,
    bypassLocks,
    workedRounds: options.workedRounds ?? false,
    guide,
    underneathQueue,
    rounds,
    now,
    rand,
    elo: () => elo,
  });
  const ladderState = picker.ladderState;
  let servedNow: Served | null = null;
  let levelUp = false;
  let servedCount = 0; // questions served this visit, for the round offer
  const held = (s: SkillId) => checks.row(s)?.everHeld === true || isMastered(mastery[s] ?? initBkt());
  function pick(tieBreak?: () => number): Activity | null {
    servedNow = picker.pick(tieBreak);
    if (servedNow) servedCount += 1;
    if (servedNow?.kind === "practice") rounds.consider(servedNow.item, servedCount, held);
    return servedNow?.item ?? null;
  }

  // A place opens on its first board as authored (the same opening every visit); ties are drawn only after that.
  let current = pick(KEEP_FIRST_TIE);

  const session: Session = {
    current: () => current,
    served() {
      if (!servedNow) return null;
      const { item, kind, thinking, workedExample } = servedNow;
      const extras = { ...(thinking ? { thinking } : {}), ...(workedExample ? { workedExample } : {}), ...(levelUp ? { levelUp: true as const } : {}) };
      return { kind, ...extras, cpa: guide.cpa(item, renderable(item)) };
    },
    offerOnMiss: (cpaNow) => (current && servedNow?.kind !== "round" ? guide.offerOnMiss(current, cpaNow) : null),
    async takeUnderneath() {
      const skill = current ? guide.underneath(current) : null;
      if (skill) for (let i = 0; i < R.UNDERNEATH_QUESTIONS; i += 1) underneathQueue.push(skill);
      return session.submit({ correct: false });
    },
    round: () => ({ offer: rounds.offer(), active: rounds.active() !== null, done: rounds.done() }),
    answerRound(yes) {
      if (!yes) return rounds.decline();
      if (rounds.start(now()) !== null) current = pick();
    },
    seenRoundCount: () => rounds.acknowledge(),
    mastery: () => mastery,
    ladder: () => (current && isEndlessId(current.id) ? ladderState() : null),
    owned: () => owned,
    close: () => database.close(),
    wouldMaster(correct) {
      const feeds = feedsFor(servedNow?.kind ?? "practice");
      if (!current || !correct || !feeds.bkt) return false;
      const item = current;
      const after = feeds.range ? solvedAfter(item, true) : solved;
      return item.skills.some((s) => !isMastered(mastery[s] ?? initBkt()) && isMastered(nextState(s, item, true, after, feeds.range)));
    },
    async submit(grade) {
      if (!current) return [];
      const answered = current;
      const kind: AttemptKind = servedNow?.kind ?? "practice";
      const feeds = feedsFor(kind);
      const nowMs = now();

      // Predicted success at serve time (mean over the item's skills) — logged so
      // the calibration pass can compare prediction vs. outcome.
      const preds = answered.skills.map((s) => predictSuccess(mastery[s] ?? initBkt()));
      const predicted = preds.reduce((a, b) => a + b, 0) / preds.length;

      const solvedNow = feeds.range ? solvedAfter(answered, grade.correct) : solved;
      // Each skill's evidence: correctness, except that a strategy skill gains a right answer only by its efficient route.
      for (const ev of feeds.bkt ? evidenceFor(answered.skills, grade.correct, grade.strategy) : []) {
        lastSeen[ev.skill] = nowMs; // practised now, whatever the evidence
        if ("skip" in ev) continue; // right by an inefficient route: no evidence for this strategy skill
        const next = nextState(ev.skill, answered, ev.correct, solvedNow, feeds.range);
        mastery[ev.skill] = next;
        await putMastery(database, ev.skill, next, nowMs);
      }

      // The check schedule: a check answer, a right answer that also passes a due skill, a skill reaching step one.
      for (const skill of await checks.record(answered, kind, grade.correct, nowMs, mastery)) await putMastery(database, skill, mastery[skill], nowMs);
      // The level window: practice answers only, never past the land's last row (endless play).
      levelUp = feeds.level && !isEndlessId(answered.id) && (await levels.record(answered, grade.correct, nowMs)) === "up";

      // Fact_recall items also advance their DSR spaced-repetition slot.
      if (answered.type === "fact_recall" && feeds.bkt) {
        const prev = factStates.get(answered.id) ?? initFact(answered.id, nowMs);
        const updated = reviewFact(prev, grade.correct, nowMs);
        factStates.set(answered.id, updated);
        await putFact(database, updated);
      }

      // Append the raw attempt to the on-device trace (continuous-learning substrate).
      const entry: Attempt = {
        activityId: answered.id,
        skills: answered.skills,
        correct: grade.correct,
        predicted,
        ts: nowMs,
        kind, // what the question was (design section 3.13)
        ...(grade.strategy !== undefined ? { strategy: grade.strategy } : {}), // the strategy tag, only when the board derived one
      };
      attempts.push(entry); // the endless staircase reads the live trace
      await putAttempt(database, entry);

      // Advance the online Elo model with this outcome (Birdbrain-style).
      elo = updateElo(elo, answered.id, grade.correct);

      if (grade.correct && feeds.range) recordSolved(solved, answered.id, answered.skills);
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

      await syncHeldLands(database, nowMs); // a land finished by this answer joins the child's held lands
      const roundCount = kind === "round" ? rounds.answered(nowMs) : null; // a round ends inside, never on a clock shown
      if (roundCount !== null) await putLearner(database, { lastRoundCount: { [answered.skills[0]]: roundCount } }, nowMs);

      current = pick();
      return fresh;
    },
  };
  return session;
}
