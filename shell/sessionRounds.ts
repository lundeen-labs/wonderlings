import type { Activity, SkillId } from "../core/types";
import { roundEnds, roundKindFor, roundOfferNow, roundSummary } from "../rules/rounds";

/** A standing practice-round offer: the skill, and the child's own count last time (null the first time). */
export interface RoundOffer {
  skill: SkillId;
  lastCount: number | null;
}

/**
 * Practice rounds in a session (step 3, design section 3.11): facts and words only, once the skill is held,
 * offered (never forced) once per skill per visit and only after a few questions. A round serves that skill's
 * questions until about a minute has passed inside (never shown) or 15 are answered; the child then sees only
 * their own count, which is kept per skill so the next offer can say "Last time: N".
 */
export interface Rounds {
  /** The offer standing now (after `consider`), or null. */
  offer(): RoundOffer | null;
  /** Look at the question just served and decide whether to offer a round for its skill. */
  consider(item: Activity | null, servedThisVisit: number, held: (s: SkillId) => boolean): void;
  /** Say no: the offer goes and is not made again this visit. */
  decline(): void;
  /** Say yes: the round starts now. Returns its skill, or null with no offer standing. */
  start(now: number): SkillId | null;
  /** The skill of the round being played, or null. */
  active(): SkillId | null;
  /** One answer in the round; returns the round's count when this answer ended it, else null. */
  answered(now: number): number | null;
  /** The count of the round that just ended, until it is acknowledged. */
  done(): { count: number } | null;
  /** The child has seen their count. */
  acknowledge(): void;
}

/** Build the rounds over the place's pool and the child's last counts (`learner.lastRoundCount`). */
export function createRounds(pool: readonly Activity[], lastCounts: Partial<Record<SkillId, number>>): Rounds {
  const offered = new Set<SkillId>();
  let standing: RoundOffer | null = null;
  let round: { skill: SkillId; startedAt: number; count: number } | null = null;
  let finished: { count: number } | null = null;

  const typesOf = (skill: SkillId) => pool.filter((c) => c.skills.includes(skill)).map((c) => c.type);

  return {
    offer: () => standing,
    consider(item, servedThisVisit, held) {
      if (round || standing || !item) return;
      const skill = item.skills[0];
      if (!roundOfferNow(servedThisVisit, roundKindFor(skill, typesOf(skill)), held(skill), offered.has(skill))) return;
      offered.add(skill);
      standing = { skill, lastCount: lastCounts[skill] ?? null };
    },
    decline() {
      standing = null;
    },
    start(now) {
      if (!standing) return null;
      round = { skill: standing.skill, startedAt: now, count: 0 };
      standing = null;
      return round.skill;
    },
    active: () => round?.skill ?? null,
    answered(now) {
      if (!round) return null;
      round.count += 1;
      if (!roundEnds(now - round.startedAt, round.count)) return null;
      const count = roundSummary(round.count).count;
      lastCounts[round.skill] = count;
      finished = { count };
      round = null;
      return count;
    },
    done: () => finished,
    acknowledge() {
      finished = null;
    },
  };
}
