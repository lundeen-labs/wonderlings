/**
 * Beaker's swing on the vine: a body travels from knot to knot with an eased start and stop, dips below the vine at
 * the middle of each swing (a pendulum's low point), and trails behind as it sets off then swings ahead as it arrives.
 * `world.ts` queues these motions (`swingAlong`) and steps them (`stepSwing`); this file holds only the swing itself.
 */
import type { Vec } from "./ballistic";

/** One swing from the knot the body is on to the next one. */
export interface SwingMotion {
  kind: "swing";
  tx: number;
  ty: number;
  /** Where the swing starts: set from the body when it begins. */
  fx: number;
  fy: number;
  steps: number;
  elapsed: number;
  /** How far below the vine the body dips mid-swing (px). */
  sag: number;
  /** How far it trails behind and swings ahead (radians). */
  lean: number;
  started: boolean;
}

/** The parts of a body a swing moves. */
interface Swinger {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
}

/** Steps per knot of a swing (0.45 s): long enough to see Beaker swing, short enough for a ten-knot climb. */
const SWING_STEPS = 54;
/** How far below the vine Beaker dips in the middle of a full knot-to-knot swing (scene px). */
const SWING_SAG = 26;
/** How far Beaker trails behind and swings ahead during a swing (radians, about 20 degrees). */
const SWING_LEAN = 0.35;

/** One swing per knot of `path`, starting from `start`. Each swing's dip grows with its length (a short nudge barely dips). */
export function swingMotions(start: Vec, path: Vec[]): SwingMotion[] {
  let from = start; // where each swing leaves from
  return path.map((to) => {
    const span = Math.hypot(to.x - from.x, to.y - from.y); // how far this swing goes
    const sag = Math.min(SWING_SAG, span * 0.35); // a short swing dips less
    from = to; // the next swing leaves from here
    return { kind: "swing", tx: to.x, ty: to.y, fx: 0, fy: 0, steps: SWING_STEPS, elapsed: 0, sag, lean: SWING_LEAN, started: false };
  });
}

/** Advance a swing one step of `dt` seconds. Changes the body and the motion; returns true when it lands on its knot. */
export function stepSwing(b: Swinger, m: SwingMotion, dt: number): boolean {
  if (!m.started) { // the first step: remember where the swing leaves from
    m.started = true;
    m.fx = b.x;
    m.fy = b.y;
  }
  m.elapsed++; // one more step of the swing
  const t = Math.min(1, m.elapsed / m.steps); // how far through the swing, 0 to 1
  const e = t * t * (3 - 2 * t); // eased: sets off gently, speeds up, slows onto the knot
  const px = b.x; // where it was a step ago (to give it a velocity for the landing)
  const py = b.y;
  b.x = m.fx + (m.tx - m.fx) * e; // along the vine
  b.y = m.fy + (m.ty - m.fy) * e + m.sag * Math.sin(Math.PI * e); // dipping below it mid-swing
  b.vx = (b.x - px) / dt;
  b.vy = (b.y - py) / dt;
  const dir = Math.sign(m.tx - m.fx) || 1; // swinging right (+1) or left (-1)
  b.angle = -dir * m.lean * Math.sin(2 * Math.PI * e); // trails behind setting off, swings ahead arriving, level at the knots
  b.spin = 0; // the swing sets the angle itself; the angle spring takes over only when it ends
  if (m.elapsed < m.steps) return false;
  b.x = m.tx; // exactly on the knot
  b.y = m.ty;
  b.vx = 0;
  b.vy = 0;
  return true;
}
