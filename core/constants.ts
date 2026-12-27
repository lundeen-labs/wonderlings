import { R } from "../rules/constants"; // the level and practice rules' one constants file (step 3)

/**
 * Product-level audio kill switch. Off from 2026-10-14 ("get rid of the audio for now"); back on
 * 2026-10-18 (Tyler: "we need add audio for these animals ... when the animals talk the audio lines
 * up with mouth movement"): every animal speaks in its own voice and lip-syncs (`audio/mouth.ts`).
 * While false the app makes no sound at all and hides every audio control; the grown-up's Sound
 * setting still mutes it per device.
 */
export const AUDIO_FEATURE_ENABLED = true;

/**
 * Music and sound effects in every land (Tyler, 2026-11-29: "Also add music and sound effects to every land";
 * design: docs/plans/specs/audio-music-sfx.md). OFF until Tyler has listened through the spec's section 4.4
 * checklist on a phone and on headphones: nobody who built it could hear it, every check was a measurement.
 * While false no music, nature sound or sound effect plays and the grown-ups' Music and Sound effects rows are
 * hidden, so a merge reaches no family device; narration is unaffected. A grown-up can still listen on one
 * device by opening the app once with `?soundscape=1` (`?soundscape=0` turns it back off; audio/sound.ts).
 * Turn this on once Tyler has signed the checklist off. Sound stays subject to AUDIO_FEATURE_ENABLED.
 */
export const SOUNDSCAPE_FEATURE_ENABLED: boolean = false; // false: music and effects only with the ?soundscape=1 preview

/** Learned step one: chance known at or above this (moved to rules/constants.ts, re-exported here). */
export const MASTERY_THRESHOLD = R.MASTERY_THRESHOLD;

/** The predicted first-try success items are picked for (moved to rules/constants.ts). */
export const SUCCESS_BAND = R.SUCCESS_BAND;

/** Learned step one also needs this many different questions right first try (rules/constants.ts). */
export const MASTERY_MIN_ITEMS = R.MASTERY_MIN_ITEMS;

/** The hard question's third and the margin under 95% a skill is held at (rules/constants.ts). */
export const MASTERY_HARD_FROM = R.MASTERY_HARD_FROM;
export const STEP_ONE_MARGIN = R.STEP_ONE_MARGIN;

/**
 * Miss count at which the hint ladder works an example (step 3, changed on purpose on 2026-12-27): the second
 * miss on a question shows a DIFFERENT, similar question (`content/twin.ts`) worked step by step, then the child
 * goes back to their own. The hard invariant stays (spec §8): the first miss never auto-solves; `ladderStep` maps
 * 1→nudge (with the diagnosed correction), 2→worked twin, 3+→narrowed. From rules/constants.ts.
 */
export const WORKED_EXAMPLE_THRESHOLD = R.WORKED_EXAMPLE_THRESHOLD;

/**
 * Celebration-beat durations (ms). The crux of the "not a flashcard" fix: after a
 * correct answer the machine sits in `celebrating` for this long so the feedback
 * beat actually renders before `advancing` fires `onComplete`. Reduced-motion /
 * calm mode shortens the beat (`*_CALM`) rather than removing it — a quieter
 * acknowledgement, not a jarring instant swap. Tap-to-continue can cut it short.
 */
export const CELEBRATE_MS = 1400;
export const CELEBRATE_MS_CALM = 900;
/** How long a correct board must stay still before it answers by itself (player/autoCommit.ts): long enough
 * for a piece to land and for a child counting past the target to keep going, short enough to feel instant. */
export const AUTO_COMMIT_SETTLE_MS = 900; // milliseconds of no change on a correct board before it commits

/** The retired 14-day forgetting half-life and its review bar, kept only to date old saves' first checks (rules/constants.ts). */
export const LEGACY_HALF_LIFE_MS = R.LEGACY_HALF_LIFE_DAYS * R.DAY_MS;
export const LEGACY_REVIEW_THRESHOLD = R.LEGACY_REVIEW_THRESHOLD;

/** Bayesian Knowledge Tracing priors (moved to rules/constants.ts, re-exported here). */
export const BKT_DEFAULTS = R.BKT_DEFAULTS;

/**
 * DSR (Difficulty / Stability / Retrievability) fact scheduler — the FSRS-lite
 * memory model that replaces SM-2. SM-2 ratchets an "ease" factor that only ever
 * decreases on hard cards ("ease hell"); the DSR model instead mean-reverts
 * difficulty toward a baseline, so a fact the learner struggled with can recover
 * a growing review interval once they start getting it right.
 */
export const DSR_DEFAULTS = {
  targetRetention: 0.9, // schedule the next review when predicted recall hits this
  initStability: 1, // days
  minStability: 0.5, // days — interval floor (prevents collapse to zero)
  defaultDifficulty: 5, // [1,10] midpoint; difficulty mean-reverts toward this
  minDifficulty: 1,
  maxDifficulty: 10,
  difficultyStep: 1.5, // ± per review before mean reversion
  meanReversion: 0.2, // pull of difficulty back toward defaultDifficulty
  minGrowth: 1.3, // a correct review multiplies stability by at least this
  stabilityGain: 4, // extra stability gain when recall was hard (low R / high difficulty)
  lapseFactor: 0.4, // a lapse multiplies stability by this (then floored)
} as const;

/**
 * Online Elo calibration — the Duolingo-"Birdbrain" move. Per-item difficulty and
 * a per-learner ability are updated after every attempt (and replayable from the
 * attempts trace), so item selection uses the *observed* difficulty of each item
 * for this learner, not just BKT's static slip/guess. Units are logits; expected
 * success is the logistic of (ability − difficulty).
 */
export const CALIBRATION_DEFAULTS = {
  learningRate: 0.3, // Elo K-factor (logit step per attempt)
  initAbility: 0,
  initDifficulty: 0,
} as const;

/**
 * CPA (Concrete-Pictorial-Abstract) presentation policy. A child starts an
 * activity at its authored `cpa` level; the engine steps one level more abstract
 * once the item's primary skill is well learned, and reactively drops back toward
 * concrete on repeated misses (a struggling child should always be able to reach
 * for blocks). Fallback wins over progression when both apply.
 */
/**
 * Every map area is open, always (Tyler, 2026-10-31: "All areas should be unlocked 24/7"). The skill
 * graph still orders what a session serves first and the map still suggests where to go next; it no
 * longer stops a child from walking anywhere. Overrides the saved `bypassLocks` setting.
 */
export const ALL_AREAS_OPEN = true as const; // true: no locked places, padlocks or "after X" badges anywhere

/**
 * Show every land of the World, built or not (Tyler, 2026-11-01: he wants to SEE the whole world now).
 * true: all 14 lands are on the World map and have a page; a land with no playable area is shown as
 * "being painted" (a paintbrush mark and a muted painting, never a padlock) and is still tappable, and
 * every signpost arrow is drawn. false: the design's Wave 0 rule (docs/product/world-design.md §4,
 * "Hidden until shipped"): a land appears only once it has a playable area, and arrows to hidden lands
 * are not drawn.
 */
export const SHOW_UNBUILT_LANDS: boolean = true; // true: the whole world is visible; false: only shipped lands

/**
 * Draw the guides on the play screen (Tyler, 2026-12-06: "The elephant doesn't need to be the guide.
 * There should be no guide right now at all."). false: no place host, no Newton, no Zen, no Journey,
 * no friendship figures and no guide standing in as a board marker while a child plays; a plain
 * speaker button says the task again and a plain marker hops the number lines. Narration is unchanged:
 * every line is still spoken in its character's voice. true brings every figure back where it was.
 */
export const SHOW_PLAY_GUIDES: boolean = false; // false: no character figures on the play screen; the voices stay

/**
 * How fast every voice speaks, as a playback rate (1 = as recorded). Tyler, 2026-11-01: "slow down 0.5",
 * then "the voice still sounds kind of robotish". Measured on the new human-reference voices (UTMOS
 * naturalness, 1-5, E:/tools/chatterbox-audition/slow_experiment.py): as recorded 4.40, at 0.8 4.36,
 * at 0.7 4.26, at 0.6 4.04, at 0.5 3.51. Stretching speech to half speed is what made it sound
 * robotic, so 0.7 is the slowest rate that keeps it natural (each line takes 43% longer).
 * Since 2026-11-03 this speed is BAKED INTO the recorded clips: scripts/narration/render.py reads this
 * number and slows every clip in the same PSOLA pass that makes the cartoon voice (toon.py), and the
 * sprite plays as recorded. Slowing in the browser on top of the cartoon pass stretched the audio twice,
 * which Tyler heard as "a lot of reverb". Changing it needs a re-render (`npm run narration:build`).
 * The device-voice fallback speaks at this rate, and waits for a device-voice line divide by it.
 */
export const NARRATION_RATE = 0.7; // 70% speed: slow and clear for little kids, still natural

export const CPA_FALLBACK_MISSES = R.CPA_FALLBACK_MISSES; // misses before stepping one level toward concrete (rules/constants.ts)
export const CPA_PROGRESS_MASTERY = 0.7 as const; // pKnown above which to present one step more abstract

/*
 * The quiet-time offer to explain again (Tyler, 2026-11-01: "after every few seconds of not completing,
 * says click on me to explain the problem again"). Since 2026-12-06 the task's words stay in their own
 * row above or beside the board (never over it), so they no longer time out; the offer is spoken and
 * the "say it again" button glows.
 */
export const NUDGE_FIRST_MS = 12000; // quiet time on a task before the offer to explain again
export const NUDGE_REPEAT_MS = 20000; // and again after this much more quiet time
export const NUDGE_SHOW_MS = 4000; // how long the button glows for the offer

/**
 * Endless-level ladder (Kaernbach 1991 weighted up-down staircase). The rating
 * climbs by `hitStep` on a first-try success and falls by `missStep` on a miss;
 * the staircase settles where p·hitStep = (1 − p)·missStep, i.e. at
 * p = missStep / (hitStep + missStep) = 1 / (0.25 + 1) = 0.8 — the centre of
 * SUCCESS_BAND. One tier = four clean answers in a row; one miss = one tier back.
 *
 * Levels are a separate, MONOTONE counter (one level per `roundSize` finished
 * items) so the child's visible progress never goes backwards — only the hidden
 * difficulty adapts (non-punitive by design, see Non-negotiables).
 */
export const ENDLESS_DEFAULTS = {
  targetSuccess: 0.8,
  hitStep: 0.25,
  missStep: 1.0,
  /** Finished items per level. */
  roundSize: 5,
  /** Every Nth level is a "challenge level": items one tier harder. */
  challengeEvery: 5,
  /** Tier offset on challenge levels (tension). */
  challengeOffset: 1,
  /** Tier offset on the first item of an ordinary level (release / warm-up). */
  warmupOffset: -1,
  /** Recent problems (ids or signatures) the generator refuses to repeat. */
  recentWindow: 6,
} as const;

/** Selector tie tolerance: candidates this close to the best distance tie. */
export const SELECT_TIE_EPS = 0.001;

/** Curriculum items not repeated while anything else is playable (no-repeat window). */
export const RECENT_ITEM_WINDOW = R.RECENT_ITEM_WINDOW; // rules/constants.ts
