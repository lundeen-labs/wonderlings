import { describe, it, expect } from "vitest";
import type { ActivityGrade } from "../core/grade";
import type { Activity, CpaLevel, SkillId } from "../core/types";
import { ladderStep } from "../player/lifecycle";
import fixture from "./cases.json";
import { gatedPKnown, solvedSince } from "../mastery/evidence";
import { type CheckRow, checkAfterAnswer, checkFromLegacy, dueChecks, learnedForGood, onHeld, pKnownAfterFailedCheck, stepOneHeld } from "./checks";
import { closestActivity } from "./closest";
import { cpaStage } from "./cpa";
import { type Counted, landLevels, levelAfterAnswer, levelCost, levelIndex, levelText, placeTarget, shownLevel } from "./level";
import { levelRecord, windowFromAttempts } from "./levelRecord";
import { offerAfterMiss, offerOnMiss, underneathSkill } from "./miss";
import { mixSlot } from "./mix";
import { roundEnds, roundKindFor, roundOffered, roundOfferNow, workedRoundsFor } from "./rounds";
import { feedsFor } from "./feeds";
import { levelTrace, type Script } from "./sim";
import { answerMode, buildPreferred, implicitReview, reviewAllowed, type ServedKind } from "./share";
import { thinkingAsk, thinkingForm, thinkingReadAloud, thinkingSlot, thinkingStep, type ThinkForm, type ThinkStep } from "./thinking";
import { type GradePick, inferredStart, playStart, probablyKnown, startLevelForPick, warmupCeiling, warmupItemLevel, warmupStart, warmupStep, type WarmupState } from "./warmup";

/** Plain JSON in, plain JSON out: levels travel as text, the rules work on indices. */
type Json = any; // biome-ignore lint/suspicious/noExplicitAny: fixture rows are plain JSON of every shape
const idx = (text: string): number => {
  const i = levelIndex(text);
  if (i === null) throw new Error(`unknown level ${text}`);
  return i;
};
const textOrNull = (i: number | null) => (i === null ? null : levelText(i));
const stateIn = (s: Json): WarmupState => ({ ...s, level: idx(s.level), ...(s.ceiling ? { ceiling: idx(s.ceiling) } : {}) });
const stateOut = (s: WarmupState) => ({ ...s, level: levelText(s.level), ...(s.ceiling === undefined ? {} : { ceiling: levelText(s.ceiling) }) });
const lookup = (table: Record<string, SkillId[]>) => (s: SkillId) => table[s] ?? [];

/** Every rule function the fixture names, adapted to plain JSON. Godot keeps the same table in GDScript. */
export const DISPATCH: Record<string, (input: Json) => unknown> = {
  levelIndex: (i) => ({ index: levelIndex(i.text) }),
  levelAfterAnswer: (i) => {
    const move = levelAfterAnswer(idx(i.level), i.window as Counted[], i.answer as Counted);
    return { ...move, level: levelText(move.level) };
  },
  levelRecord: (i) => levelRecord(i.skill, i.saved ?? undefined, i.fallback === null ? null : idx(i.fallback), i.window as Counted[], i.answer as Counted, i.now),
  windowFromAttempts: (i) => ({ window: windowFromAttempts(i.skill, i.saved ?? undefined, i.attempts) }),
  shownLevel: (i) => ({ shown: shownLevel(i.row) }),
  landLevels: (i) => landLevels(i.skills, i.rows),
  placeTarget: (i) => ({ level: textOrNull(placeTarget(i.skills, i.rows, i.start === null ? null : idx(i.start))) }),
  startLevelForPick: (i) => ({ level: textOrNull(startLevelForPick(i.pick as GradePick)) }),
  warmupStart: (i) => stateOut(warmupStart(i.pick as GradePick)),
  warmupStep: (i) => stateOut(warmupStep(stateIn(i.state), i.right)),
  warmupCeiling: (i) => ({ level: textOrNull(warmupCeiling(i.pick as GradePick, (i.available as string[]).map(idx))) }),
  playStart: (i) => ({ level: levelText(playStart(idx(i.end))) }),
  warmupItemLevel: (i) => ({ level: textOrNull(warmupItemLevel(stateIn(i.state), (i.available as string[]).map(idx))) }),
  probablyKnown: (i) => ({ skills: probablyKnown(i.skills, idx(i.start)) }),
  inferredStart: (i) => ({ level: textOrNull(inferredStart(i.skills, (s) => (i.held as string[]).includes(s))) }),
  closestActivity: (i) => closestActivity(i.rows, idx(i.target)),
  offerAfterMiss: (i) => offerAfterMiss(i.misses, i.cpa as CpaLevel, i.underneath),
  offerOnMiss: (i) => offerOnMiss(i.window, i.item, i.cpa as CpaLevel, i.underneath),
  underneathSkill: (i) => ({ skill: underneathSkill(i.row, lookup(i.prerequisites), i.placeRows) }),
  cpaStage: (i) => ({ stage: cpaStage(i.right, i.renderable as CpaLevel[]) }),
  mixSlot: (i) => ({
    skill: mixSlot(i.counted, i.since, i.lookAlikes, i.newIsNoMix, (s) => i.noMix.includes(s), (s) => i.held.includes(s)),
  }),
  checkAfterAnswer: (i) => checkAfterAnswer(i.row as CheckRow, i.right, i.now),
  stepOneHeld: (i) => ({ held: stepOneHeld("s", i.pKnown, new Map([["s", new Set<string>(i.solved)]]), new Map([["s", i.ladder]]), new Map()) }),
  gatedPKnown: (i) => ({ pKnown: gatedPKnown(i.before, i.after, i.shown) }),
  pKnownAfterFailedCheck: (i) => ({ pKnown: Number(pKnownAfterFailedCheck(i.pKnown).toFixed(9)) }),
  solvedSince: (i) => ({ solved: [...(solvedSince(i.skill, i.attempts, i.since ?? undefined).get(i.skill) ?? [])].sort() }),
  onHeld: (i) => onHeld(i.skill, i.now),
  learnedForGood: (i) => ({ forGood: learnedForGood(i.row as CheckRow) }),
  dueChecks: (i) => ({ skills: dueChecks(i.rows as CheckRow[], i.now).map((r) => r.skill) }),
  checkFromLegacy: (i) => checkFromLegacy(i.mastery, i.now),
  reviewAllowed: (i) => ({ allowed: reviewAllowed(i.last as ServedKind[]) }),
  implicitReview: (i) => ({
    skills: implicitReview(i.item, i.primary, (i.due as string[]).map((skill) => ({ skill }) as CheckRow), lookup(i.prerequisites), i.underneath),
  }),
  answerMode: (i) => ({ mode: answerMode(i.item as Activity) }),
  buildPreferred: (i) => ({ build: buildPreferred(i.modes) }),
  thinkingSlot: (i) => ({ thinking: thinkingSlot(i.since, i.kind as ServedKind) }),
  thinkingStep: (i) => ({ step: thinkingStep(i.grade as ActivityGrade, i.held, i.used as ThinkStep[], i.visibleMistake) }),
  thinkingForm: (i) => ({ form: thinkingForm(i.grade as ActivityGrade) }),
  roundEnds: (i) => ({ ends: roundEnds(i.elapsedMs, i.answered) }),
  roundOffered: (i) => ({ offered: roundOffered("any", i.kind, i.held, i.offered) }),
  roundKindFor: (i) => ({ kind: roundKindFor(i.skill, i.types) }),
  roundOfferNow: (i) => ({ offered: roundOfferNow(i.served, i.kind, i.held, i.offered) }),
  thinkingReadAloud: (i) => ({ mode: thinkingReadAloud(i.grade as ActivityGrade) }),
  thinkingAsk: (i) => ({ ask: thinkingAsk(i.form as ThinkForm, i.reasons ?? undefined, i.parts ?? undefined) }),
  feeds: (i) => ({ ...feedsFor(i.kind) }),
  workedRoundsFor: (i) => ({ rounds: workedRoundsFor(i.metBefore, i.stage) }),
  levelTrace: (i) => levelTrace(i as Script),
  ladderStep: (i) => ({ step: ladderStep(i.misses) }),
  levelCost: (i) => ({ cost: Number(levelCost(i.grade, i.target === null ? null : idx(i.target)).toFixed(6)) }),
};

describe("shared rule cases (rules/cases.json, also run by Godot)", () => {
  it("names every function once, each with a web dispatcher and at least 3 cases", () => {
    expect(new Set(fixture.fns).size).toBe(fixture.fns.length);
    for (const fn of fixture.fns) {
      expect(DISPATCH[fn], fn).toBeTypeOf("function");
      expect(fixture.cases.filter((c) => c.fn === fn).length, fn).toBeGreaterThanOrEqual(3);
    }
    for (const c of fixture.cases) expect(fixture.fns, c.id).toContain(c.fn);
  });

  it("gives every case its own id", () => {
    expect(new Set(fixture.cases.map((c) => `${c.fn}/${c.id}`)).size).toBe(fixture.cases.length);
  });

  const ran = new Set<string>(); // every case that ran, so a skipped one fails the last test
  for (const c of fixture.cases) {
    it(`${c.fn}: ${c.id}`, () => {
      expect(DISPATCH[c.fn](c.in)).toEqual(c.out);
      ran.add(`${c.fn}/${c.id}`);
    });
  }

  it("ran every case, none skipped (Godot's runner counts the same: godot/test/test_rule_cases.gd)", () => {
    expect(ran.size).toBe(fixture.cases.length);
  });
});
