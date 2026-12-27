/**
 * The feel of the board world (`world.ts`): the springs, bounces, squashes and limits that make a piece
 * weighty, springy and alive. Scene px and seconds. Kept apart from the stepping code so the numbers
 * can be read and tuned in one place.
 */

/** The drag spring: stiff enough to keep up with a finger, soft enough to feel weighty. */
export const FOLLOW_K = 1400;
export const FOLLOW_C = 2 * 0.8 * Math.sqrt(FOLLOW_K);
/** The flight home to the tray: a looser spring with an upward kick, so it arcs and overshoots a little. */
export const HOME_K = 170;
export const HOME_C = 2 * 0.5 * Math.sqrt(HOME_K);
export const HOME_KICK = 380;
/** A shuffle inside a zone when a neighbour leaves. */
export const GLIDE_K = 260;
export const GLIDE_C = 2 * 0.8 * Math.sqrt(GLIDE_K);
/** A cube rushing into its ten-bundle. */
export const GATHER_K = 520;
export const GATHER_C = 2 * 0.7 * Math.sqrt(GATHER_K);
/** A spring motion that has not settled after this long snaps onto its target (3 s). */
export const SPRING_MAX_STEPS = 360;
/** Bounce: kept fraction of the landing speed, and the floor and ceiling of the bounce speed. */
export const RESTITUTION = 0.36;
export const BOUNCE_MIN = 210;
export const BOUNCE_MAX = 420;
/** Squash: kick per unit landing speed, its cap, and its spring (a 3.3 Hz jiggle). */
export const SQUASH_GAIN = 0.01;
export const SQUASH_KICK_MAX = 6;
export const SQUASH_K = 420;
export const SQUASH_C = 2 * 0.3 * Math.sqrt(SQUASH_K);
export const SQUASH_LIMIT = 0.38;
/** Stretch from drag speed. */
export const STRETCH_PER_SPEED = 1 / 4000;
export const STRETCH_MAX = 0.22;
export const STRETCH_RATE = 18;
/** Angle spring (the tap wiggle; a 2.8 Hz wobble that dies out in about a second). */
export const ANGLE_K = 300;
export const ANGLE_C = 2 * 0.16 * Math.sqrt(ANGLE_K);
/** Lean into the drag: radians per unit horizontal speed, and its cap. */
export const LEAN_PER_SPEED = 0.00022;
export const LEAN_MAX = 0.3;
export const LIFT_RATE = 14;
/** A flight never takes fewer steps than this when it is shortened to stay on the board. */
export const MIN_FLIGHT_STEPS = 12;
/** Nor more than this when it is lengthened to land falling (0.8 s). */
export const MAX_FLIGHT_STEPS = 96;
/** A drop lands falling at least this fast (scene px / s), or at least the floor if the board is short. */
export const ARRIVE_SPEED = 320;
export const ARRIVE_FLOOR = 140;
