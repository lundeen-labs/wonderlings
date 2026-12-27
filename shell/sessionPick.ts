import type { Activity, Attempt, AttemptKind, SkillId } from "../core/types";
import { generateEndlessActivity } from "../content/endless"; // endless adaptive play past a place's mastery
import { nearTwin } from "../content/twin"; // the near twin a new skill's worked example is paired with
import { rungCost, type Ladders, type Solved } from "../mastery/evidence";
import { computeLadderState, type LadderState } from "../mastery/ladder"; // the endless staircase and its level
import { selectNextItem, masteredSet, type MasteryState } from "../mastery/select";
import type { FactState } from "../mastery/facts";
import { expectedSuccess, type EloModel } from "../mastery/calibration";
import { R } from "../rules/constants";
import { isNoMix, lookAlikesOf } from "../rules/lookAlikes";
import { mixSlot } from "../rules/mix";
import { answerMode, buildPreferred, reviewAllowed, type AnswerMode, type ServedKind } from "../rules/share";
import { type ReadAloud, type ThinkForm, type ThinkStep, thinkingAsk, thinkingForm, thinkingLine, thinkingReadAloud, thinkingSlot, thinkingStep } from "../rules/thinking";
import { FACT_TYPE, workedRoundsFor } from "../rules/rounds"; // worked rounds a skill opens with; the facts round's questions
import type { CheckBook } from "./sessionChecks";
import type { LevelBook, PlaceRow } from "./sessionLevels";
import { inRow, type PlaceGuide } from "./sessionOffers"; // the closest row, the skill underneath
import type { Rounds } from "./sessionRounds"; // practice rounds for held facts

/** A thinking question riding on a practice question (step 3): its step, the line asked and how it is answered. */
export interface Thinking {
  step: ThinkStep;
  line: string;
  /** K-1 answer on the board; 2-3 pick a reason from `choices`; 4-5 build it from the sentence parts in `choices`. */
  form: ThinkForm;
  choices?: readonly string[];
  /** When the place's animal reads the line: always (K-1), when asked (2-3), on a tap (4-5). */
  readAloud: ReadAloud;
}

/** What was served: the item, its kind and the beats around it (design section 4). */
export interface Served {
  item: Activity;
  kind: AttemptKind;
  thinking?: Thinking;
  /** A new skill's worked example: shown worked step by step while the child plays `item`, its near twin. */
  workedExample?: Activity;
}

/** The live session state the picker reads (owned by `createSession`, mutated by its `submit`). */
export interface PickContext {
  basePool: readonly Activity[];
  placeSkills: readonly SkillId[];
  placeRows: readonly PlaceRow[];
  regionId?: string;
  mastery: MasteryState;
  lastSeen: Record<SkillId, number>;
  factStates: Map<string, FactState>;
  attempts: Attempt[];
  solved: Solved;
  ladders: Ladders;
  keptLadders: Ladders;
  recent: string[];
  checks: CheckBook;
  levels: LevelBook;
  bypassLocks?: boolean;
  /** Whether a new skill opens with worked rounds: for every item, or for the items whose board can show one. */
  workedRounds?: boolean | ((item: Activity) => boolean);
  /** The place's rows as play reads them: the closest row and the skill underneath. */
  guide: PlaceGuide;
  /** Skills underneath the child took after misses, one question each, served before anything else. */
  underneathQueue: SkillId[];
  /** Practice rounds: while one runs, every question is of its skill. */
  rounds: Rounds;
  now: () => number;
  rand: () => number;
  elo: () => EloModel;
}

/** The picker: the next served question, the endless staircase of the place, and what was served so far. */
export interface Picker {
  pick(tieBreak?: () => number): Served | null;
  ladderState(): LadderState | null;
}

/** Kinds that count as questions on a skill for its "alone first" stretch (design section 3.9). */
const COUNTED: ReadonlySet<AttemptKind | undefined> = new Set(["practice", undefined]);

/** Build the picker over a session's live state. */
export function createPicker(ctx: PickContext): Picker {
  const served: ServedKind[] = []; // every kind served this session, for the 1-in-5 review share and thinking
  const modes: AnswerMode[] = []; // how each question was answered, for the build share
  const usedSteps: ThinkStep[] = []; // thinking steps used, in order
  const worked = new Map<SkillId, number>(); // a new skill's worked rounds still to show
  let sinceMix = 0;
  let sinceThinking = 0;

  /** The due review now, oldest due first: a check of a held skill, or a fact whose slot has come round. */
  function pickReview(nowMs: number): { item: Activity; kind: "check" | "review" } | null {
    const due: { item: Activity; kind: "check" | "review"; at: number }[] = [];
    for (const row of ctx.checks.due(nowMs)) {
      const items = ctx.basePool.filter((c) => c.skills.includes(row.skill) && !ctx.recent.includes(c.id));
      const best = items.sort((a, b) => cost(a) - cost(b) || (a.id < b.id ? -1 : 1))[0];
      if (best) due.push({ item: best, kind: "check", at: row.dueAt ?? nowMs });
    }
    for (const c of ctx.basePool) {
      const fs = c.type === "fact_recall" ? ctx.factStates.get(c.id) : undefined;
      if (fs && fs.reps > 0 && fs.dueAt <= nowMs && !ctx.recent.includes(c.id)) due.push({ item: c, kind: "review", at: fs.dueAt });
    }
    due.sort((a, b) => a.at - b.at || (a.item.id < b.item.id ? -1 : 1));
    return due[0] ?? null;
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

  /** An item's extra choice cost: its ladder rung, the place's level, and the build share. */
  function cost(a: Activity): number {
    const pick = buildPreferred(modes) && answerMode(a) === "pick" ? R.BUILD_PICK_COST : 0;
    return rungCost(a, ctx.solved, ctx.ladders, ctx.keptLadders) + ctx.levels.cost(a) + pick;
  }

  /** The practice question by the band, Elo, rung, level and build costs, with a held look-alike mixed in on its turn. */
  function pickPractice(tieBreak: () => number): Activity | null {
    const open = ctx.basePool.filter((c) => !ctx.recent.includes(c.id));
    // Nothing at the child's level here: play the closest row only (design section 3.4).
    const near = ctx.guide.closest();
    const onRow = near && near.mode !== "level" ? open.filter((c) => inRow(c, near.row)) : [];
    const pool = onRow.length > 0 ? onRow : open;
    const elo = ctx.elo();
    const best = selectNextItem(pool, ctx.mastery, undefined, (a) => expectedSuccess(elo, a.id), ctx.bypassLocks, cost, tieBreak);
    if (!best) return null;
    const skill = best.skills[0];
    const counted = ctx.attempts.filter((a) => a.skills.includes(skill) && COUNTED.has(a.kind)).length;
    const held = (s: SkillId) => ctx.checks.row(s)?.everHeld === true;
    const byAge = lookAlikesOf(skill).sort((a, b) => (ctx.lastSeen[a] ?? 0) - (ctx.lastSeen[b] ?? 0));
    const mixed = mixSlot(counted, sinceMix, byAge, isNoMix(skill), isNoMix, held);
    const mixItem = mixed ? pool.find((c) => c.skills.includes(mixed)) : undefined;
    sinceMix = mixItem ? 0 : sinceMix + 1;
    return mixItem ?? best;
  }

  /**
   * A skill's first served question opens with worked rounds, unless it is probably known (design section 3.5) or
   * it is a place's easier row played as review (review is never a new skill's first sight).
   */
  function workedFor(item: Activity): Activity | undefined {
    const on = typeof ctx.workedRounds === "function" ? ctx.workedRounds(item) : ctx.workedRounds === true;
    if (!on || ctx.guide.closest()?.mode === "review") return undefined;
    const skill = item.skills[0];
    if (!worked.has(skill)) {
      const metBefore = ctx.attempts.some((a) => a.skills.includes(skill));
      worked.set(skill, workedRoundsFor(metBefore, ctx.checks.row(skill)?.stage ?? null)); // rules/rounds.ts
    }
    return (worked.get(skill) ?? 0) > 0 ? item : undefined;
  }

  /**
   * The thinking question a practice question carries on its turn, in its grade's form when the row has content for
   * it (2-3 reasons, 4-5 sentence parts arrive with step 5). The line is the row the item belongs to, so it fits
   * the board on screen; else the row of the item's grade.
   */
  function thinkingFor(item: Activity): Thinking | undefined {
    if (!thinkingSlot(sinceThinking, "practice")) return undefined;
    const grade = ctx.levels.gradeOf(item);
    const row = ctx.guide.rowOf(item) ?? ctx.placeRows.find((r) => r.grade === grade);
    if (!grade || !row) return undefined;
    const ask = thinkingAsk(thinkingForm(grade), row.reasons, row.reasonParts);
    if (!ask) return undefined;
    const held = ctx.checks.row(item.skills[0])?.everHeld === true;
    const step = thinkingStep(grade, held, usedSteps, false);
    usedSteps.push(step);
    const choices = ask.choices ? { choices: ask.choices } : {};
    return { step, line: thinkingLine(step, row.childThinks), form: ask.form, ...choices, readAloud: thinkingReadAloud(grade) };
  }

  /** A question of the round's skill while a round runs (not one just played, when there is another), else null. */
  function pickRound(): Activity | null {
    const skill = ctx.rounds.active();
    if (!skill) return null;
    const all = ctx.basePool.filter((c) => c.skills.includes(skill) && c.type === FACT_TYPE); // a facts round asks number facts only
    const fresh = all.filter((c) => !ctx.recent.includes(c.id));
    return (fresh.length > 0 ? fresh : all).sort((a, b) => cost(a) - cost(b) || (a.id < b.id ? -1 : 1))[0] ?? null;
  }

  /** The next question of a skill underneath the child took, easiest first; drops a skill with nothing left. */
  function pickUnderneath(): Activity | null {
    while (ctx.underneathQueue.length > 0) {
      const skill = ctx.underneathQueue[0];
      const items = ctx.basePool.filter((c) => c.skills.includes(skill) && !ctx.recent.includes(c.id));
      ctx.underneathQueue.shift();
      const best = items.sort((a, b) => cost(a) - cost(b) || (a.id < b.id ? -1 : 1))[0];
      if (best) return best;
    }
    return null;
  }

  /** Note what was served, for the shares; returns it. */
  function note(s: Served): Served {
    served.push(s.thinking ? "thinking" : s.kind);
    modes.push(answerMode(s.item));
    sinceThinking = s.thinking ? 0 : s.kind === "practice" ? sinceThinking + 1 : sinceThinking;
    return s;
  }

  /** Pick the next question; `tieBreak` draws among equally good candidates (`mastery/select.ts`). */
  function pick(tieBreak: () => number = ctx.rand): Served | null {
    const nowMs = ctx.now();
    const inRound = pickRound();
    if (inRound) return note({ item: inRound, kind: "round" });
    const under = pickUnderneath();
    if (under) return note({ item: under, kind: "review" });
    const newItem = pickPractice(tieBreak);
    const review = pickReview(nowMs);
    // A due check or fact at most once in any 5 questions, even when there is nothing new to learn (stretch
    // practice fills the gaps); a place still opens on its own first board when it has new work.
    if (review && reviewAllowed(served) && (newItem === null || served.length > 0)) return note(review);
    if (newItem) {
      const example = workedFor(newItem);
      const twin = example ? nearTwin(example, ctx.basePool.filter((c) => !ctx.recent.includes(c.id)), ctx.rand) : null; // never one just played
      if (example && twin) {
        worked.set(example.skills[0], (worked.get(example.skills[0]) ?? 1) - 1);
        return note({ item: twin, kind: "twin", workedExample: example });
      }
      // A row below the child's level plays as review (design section 3.4): no thinking line rides on it.
      if (ctx.guide.closest()?.mode === "review") return note({ item: newItem, kind: "review" });
      const thinking = thinkingFor(newItem);
      return note({ item: newItem, kind: thinking ? "thinking" : "practice", ...(thinking ? { thinking } : {}) });
    }
    // Nothing new to learn: keep practising the region's mastered skills between reviews (a review only when
    // there is nothing else at all).
    const stretch = pickStretch();
    if (stretch) return note({ item: stretch, kind: "practice" });
    return review ? note(review) : null;
  }

  return { pick, ladderState };
}
