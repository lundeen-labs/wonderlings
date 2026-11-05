/**
 * The board's physics world: one rigid body per piece, a fixed 120 Hz step, and the
 * handful of behaviours the game is made of. Pure TypeScript (no DOM, no React, no clock
 * reads), so the same inputs give the same trajectory every time; {@link import("./clock")}
 * turns frame times into whole steps.
 *
 * A body has a position and velocity, an angle and angular speed, and three "feel"
 * channels that do not move it: squash (a damped spring; impacts kick it), stretch (from
 * its speed while dragged) and lift (held off the board). What a body is doing is its
 * {@link Motion}, with a queue of motions to run after it:
 *
 *   follow  a spring-damper to the pointer (the drag);
 *   flight  a ballistic arc that lands EXACTLY on its target at a chosen step (the drop,
 *           the frog hop, the celebration jump), then optionally ONE bounce, then rest;
 *   spring  a spring-damper to a target (home to the tray on an arc, a shuffle in a zone,
 *           a cube rushing into a bundle), which snaps exactly onto the target to finish;
 *   rest    asleep on its target.
 *
 * Every motion ends with the body set exactly on its target, so a piece never rests half
 * placed. Positions are clamped to the board (inset by the body's half size), and a flight
 * cannot tunnel through its landing point because the landing is a step count, not a
 * collision test. Bodies at rest fall asleep; {@link worldAsleep} tells the frame loop
 * when it can stop.
 *
 * `instant` (reduced motion or calm mode): every command jumps straight to its end state.
 */

import { DT, GRAVITY, apexY, arrivalSpeed, dropSteps, hopSteps, jumpSteps, launchVelocity, type Vec } from "./ballistic";
import { leverEquilibrium, panOffset, settleLever, stepLever, type Lever } from "./lever";

export interface Bounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type Motion =
  | { kind: "rest" }
  | { kind: "follow"; ax: number; ay: number }
  | {
      kind: "flight";
      tx: number;
      ty: number;
      steps: number;
      elapsed: number;
      /** Steps to wait before launching (a stagger). */
      delay: number;
      /** Bounce once on landing (a drop) or stop dead (a hop, a jump, the bounce itself). */
      bounce: boolean;
      /** Set when the flight launches: the velocity that lands it at step `steps`. */
      launched: boolean;
    }
  | {
      kind: "spring";
      tx: number;
      ty: number;
      stiffness: number;
      damping: number;
      /** Upward speed added at the start (scene px / s): the arc of a flight home. */
      kick: number;
      /** Snap onto the target once this close (scene px). */
      within: number;
      elapsed: number;
      delay: number;
      started: boolean;
    }
  | {
      /**
       * A swing from one vine knot to the next (Beaker on the vine): the body travels along the vine with an
       * eased start and stop, dips `sag` px below it at the middle of the swing (a pendulum's low point), and
       * trails behind as it sets off then swings ahead as it arrives (`lean` radians), level again at each knot.
       */
      kind: "swing";
      tx: number;
      ty: number;
      /** Where the swing starts: set from the body when it begins. */
      fx: number;
      fy: number;
      steps: number;
      elapsed: number;
      sag: number;
      lean: number;
      started: boolean;
    };

export interface Body {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Radians, clockwise positive; rests at 0. */
  angle: number;
  spin: number;
  /** + flattens (wider and shorter), − stretches tall. */
  squash: number;
  squashSpeed: number;
  /** Elongation along `stretchDir` from speed while dragged (0 = round). */
  stretch: number;
  stretchDir: number;
  /** 0 = on the board, 1 = held up off it. */
  lift: number;
  held: boolean;
  /** Half size, for keeping the whole piece on the board. */
  hw: number;
  hh: number;
  motion: Motion;
  queue: Motion[];
  /** The lever pan snap this body rides on (its drawn position moves with the pan). */
  carrier: string | null;
  /** 0..1: how much of the pan's movement is added (blends in over a flight onto it). */
  carrierWeight: number;
  /** Has landed on its carrier pan, so its weight counts on the lever. */
  landed: boolean;
  /** No longer in the scene: drawn only until its motions finish, then removed. */
  ghost: boolean;
  /** Hidden and frozen until these ghost bodies are gone (a ten appearing from its ones). */
  waitFor: string[];
  asleep: boolean;
}

export interface World {
  bodies: Map<string, Body>;
  levers: Lever[];
  bounds: Bounds | null;
  instant: boolean;
  /** Fixed steps taken since the world was made. */
  steps: number;
  /** Drops that touched down since the reader last drained this (for the landing puff). */
  landings: Array<{ id: string; x: number; y: number }>;
}

// ---- tuning (scene px, seconds) --------------------------------------------
/** The drag spring: stiff enough to keep up with a finger, soft enough to feel weighty. */
const FOLLOW_K = 1400;
const FOLLOW_C = 2 * 0.8 * Math.sqrt(FOLLOW_K);
/** The flight home to the tray: a looser spring with an upward kick, so it arcs and overshoots a little. */
const HOME_K = 170;
const HOME_C = 2 * 0.5 * Math.sqrt(HOME_K);
const HOME_KICK = 380;
/** A shuffle inside a zone when a neighbour leaves. */
const GLIDE_K = 260;
const GLIDE_C = 2 * 0.8 * Math.sqrt(GLIDE_K);
/** A cube rushing into its ten-bundle. */
const GATHER_K = 520;
const GATHER_C = 2 * 0.7 * Math.sqrt(GATHER_K);
/** A spring motion that has not settled after this long snaps onto its target (3 s). */
const SPRING_MAX_STEPS = 360;
/** Bounce: kept fraction of the landing speed, and the floor and ceiling of the bounce speed. */
const RESTITUTION = 0.36;
const BOUNCE_MIN = 210;
const BOUNCE_MAX = 420;
/** Squash: kick per unit landing speed, its cap, and its spring (a 3.3 Hz jiggle). */
const SQUASH_GAIN = 0.01;
const SQUASH_KICK_MAX = 6;
const SQUASH_K = 420;
const SQUASH_C = 2 * 0.3 * Math.sqrt(SQUASH_K);
const SQUASH_LIMIT = 0.38;
/** Stretch from drag speed. */
const STRETCH_PER_SPEED = 1 / 4000;
const STRETCH_MAX = 0.22;
const STRETCH_RATE = 18;
/** Angle spring (the tap wiggle; a 2.8 Hz wobble that dies out in about a second). */
const ANGLE_K = 300;
const ANGLE_C = 2 * 0.16 * Math.sqrt(ANGLE_K);
/** Lean into the drag: radians per unit horizontal speed, and its cap. */
const LEAN_PER_SPEED = 0.00022;
const LEAN_MAX = 0.3;
const LIFT_RATE = 14;
/** A flight never takes fewer steps than this when it is shortened to stay on the board. */
const MIN_FLIGHT_STEPS = 12;
/** Nor more than this when it is lengthened to land falling (0.8 s). */
const MAX_FLIGHT_STEPS = 96;
/** A drop lands falling at least this fast (scene px / s), or at least the floor if the board is short. */
const ARRIVE_SPEED = 320;
const ARRIVE_FLOOR = 140;

const EPS = 0.002;

export function createWorld(opts: { bounds?: Bounds | null; instant?: boolean } = {}): World {
  return {
    bodies: new Map(),
    levers: [],
    bounds: opts.bounds ?? null,
    instant: opts.instant ?? false,
    steps: 0,
    landings: [],
  };
}

export function addBody(
  world: World,
  id: string,
  pos: Vec,
  half: { w: number; h: number } = { w: 0, h: 0 },
  waitFor: string[] = [],
): Body {
  const body: Body = {
    id,
    x: pos.x,
    y: pos.y,
    vx: 0,
    vy: 0,
    angle: 0,
    spin: 0,
    squash: 0,
    squashSpeed: 0,
    stretch: 0,
    stretchDir: 0,
    lift: 0,
    held: false,
    hw: half.w,
    hh: half.h,
    motion: { kind: "rest" },
    queue: [],
    carrier: null,
    carrierWeight: 0,
    landed: false,
    ghost: false,
    waitFor: world.instant ? [] : waitFor,
    asleep: waitFor.length === 0 || world.instant,
  };
  world.bodies.set(id, body);
  return body;
}

export function addLever(world: World, lever: Lever): void {
  world.levers.push(lever);
}

// ---- where a body is going ---------------------------------------------------

function motionEnd(m: Motion, b: Body): Vec {
  switch (m.kind) {
    case "rest":
      return { x: b.x, y: b.y };
    case "follow":
      return { x: m.ax, y: m.ay };
    case "flight":
    case "spring":
    case "swing": // a swing ends on its knot
      return { x: m.tx, y: m.ty };
    default: {
      const never: never = m;
      return never;
    }
  }
}

/** Where a body will come to rest once its current motion and queue have run. */
export function restTarget(b: Body): Vec {
  const last = b.queue.length > 0 ? b.queue[b.queue.length - 1] : b.motion;
  return motionEnd(last, b);
}

// ---- the board -------------------------------------------------------------

function limits(world: World, b: Body, target?: Vec): { x0: number; x1: number; y0: number; y1: number } | null {
  const bd = world.bounds;
  if (bd === null) return null;
  let x0 = bd.x + b.hw;
  let x1 = bd.x + bd.w - b.hw;
  let y0 = bd.y + b.hh;
  let y1 = bd.y + bd.h - b.hh;
  if (x0 > x1) x0 = x1 = bd.x + bd.w / 2;
  if (y0 > y1) y0 = y1 = bd.y + bd.h / 2;
  // A resting place is always allowed, even one that sits closer to the edge than half a piece.
  if (target !== undefined) {
    x0 = Math.min(x0, target.x);
    x1 = Math.max(x1, target.x);
    y0 = Math.min(y0, target.y);
    y1 = Math.max(y1, target.y);
  }
  return { x0, x1, y0, y1 };
}

function clampToBoard(world: World, b: Body, target?: Vec): void {
  const l = limits(world, b, target);
  if (l === null) return;
  if (b.x < l.x0) {
    b.x = l.x0;
    if (b.vx < 0) b.vx = 0;
  } else if (b.x > l.x1) {
    b.x = l.x1;
    if (b.vx > 0) b.vx = 0;
  }
  if (b.y < l.y0) {
    b.y = l.y0;
    if (b.vy < 0) b.vy = 0;
  } else if (b.y > l.y1) {
    b.y = l.y1;
    if (b.vy > 0) b.vy = 0;
  }
}

/** Clamp a pointer anchor onto the board so a flung pointer cannot drag a piece off it. */
function clampPoint(world: World, b: Body, p: Vec): Vec {
  const l = limits(world, b);
  if (l === null) return p;
  return { x: Math.min(l.x1, Math.max(l.x0, p.x)), y: Math.min(l.y1, Math.max(l.y0, p.y)) };
}

// ---- commands ---------------------------------------------------------------

function wake(b: Body): void {
  b.asleep = false;
}

/** Run a motion now (or, while the body waits for its ghosts, as soon as it appears). */
function command(world: World, b: Body, motion: Motion, then: Motion[] = []): void {
  wake(b);
  if (b.waitFor.length > 0) {
    b.queue = [motion, ...then];
    return;
  }
  b.motion = motion;
  b.queue = then;
  if (world.instant) finishBody(world, b);
}

function flight(to: Vec, steps: number, bounce: boolean, delay = 0): Motion {
  return { kind: "flight", tx: to.x, ty: to.y, steps, elapsed: 0, delay, bounce, launched: false };
}

function spring(to: Vec, stiffness: number, damping: number, kick = 0, within = 0.4, delay = 0): Motion {
  return { kind: "spring", tx: to.x, ty: to.y, stiffness, damping, kick, within, elapsed: 0, delay, started: false };
}

/** Bake the pan's movement into the body's position and step off the pan. */
function leaveCarrier(world: World, b: Body): void {
  if (b.carrier === null) return;
  const off = carrierOffset(world, b);
  b.x += off.x;
  b.y += off.y;
  b.carrier = null;
  b.carrierWeight = 0;
  b.landed = false;
}

/** Pick a body up: it follows `anchor` through the drag spring and lifts off the board. */
export function follow(world: World, id: string, anchor: Vec): void {
  const b = world.bodies.get(id);
  if (b === undefined) return;
  leaveCarrier(world, b);
  b.waitFor = [];
  b.held = true;
  const a = clampPoint(world, b, anchor);
  command(world, b, { kind: "follow", ax: a.x, ay: a.y });
}

/** Move the drag anchor (the pointer, already projected onto the piece's track). */
export function setAnchor(world: World, id: string, anchor: Vec): void {
  const b = world.bodies.get(id);
  if (b === undefined || b.motion.kind !== "follow") return;
  const a = clampPoint(world, b, anchor);
  b.motion.ax = a.x;
  b.motion.ay = a.y;
  wake(b);
  if (world.instant) {
    b.x = a.x;
    b.y = a.y;
  }
}

/** Mark a body held (keyboard pick-up) or put down: it lifts without moving. */
export function setHeld(world: World, id: string, held: boolean): void {
  const b = world.bodies.get(id);
  if (b === undefined || b.held === held) return;
  b.held = held;
  wake(b);
  if (world.instant) b.lift = held ? 1 : 0;
}

/**
 * Drop a body into a slot: a ballistic arc that lands exactly on `to`, ONE bounce, then
 * rest exactly on `to`. `carrier` names a lever pan the slot rides on.
 */
export function drop(world: World, id: string, to: Vec, opts: { carrier?: string | null; delay?: number } = {}): void {
  const b = world.bodies.get(id);
  if (b === undefined) return;
  leaveCarrier(world, b);
  b.held = false;
  b.carrier = opts.carrier ?? null;
  b.carrierWeight = 0;
  b.landed = false;
  const from = b.waitFor.length > 0 ? restTarget(b) : { x: b.x, y: b.y };
  const steps = fitFlight(world, b, from, to, dropSteps(Math.hypot(to.x - from.x, to.y - from.y)));
  command(world, b, flight(to, steps, true, opts.delay ?? 0));
}

/**
 * Choose a drop's length: long enough that it lands falling at {@link ARRIVE_SPEED} or
 * more (a slot above the piece is reached over the top of an arc, never from below), then
 * shortened again while its apex would leave the board, down to a gentler
 * {@link ARRIVE_FLOOR} landing speed.
 */
function fitFlight(world: World, b: Body, from: Vec, to: Vec, steps: number): number {
  const dy = to.y - from.y;
  let n = steps;
  while (n < MAX_FLIGHT_STEPS && arrivalSpeed(dy, n) < ARRIVE_SPEED) n++;
  const l = limits(world, b, to);
  if (l === null) return n;
  while (
    n > MIN_FLIGHT_STEPS &&
    arrivalSpeed(dy, n - 1) >= ARRIVE_FLOOR &&
    apexY(from, launchVelocity(from, to, n), n) < l.y0
  ) {
    n--;
  }
  return n;
}

/** Send a body home to the tray: a spring with an upward kick, so it flies back on an arc. */
export function flyHome(world: World, id: string, to: Vec): void {
  const b = world.bodies.get(id);
  if (b === undefined) return;
  leaveCarrier(world, b);
  b.held = false;
  command(world, b, spring(to, HOME_K, HOME_C, HOME_KICK));
}

/**
 * Slide a body to a new resting place in the same zone (a neighbour left). A body that is
 * still on its way somewhere finishes that first, then slides.
 */
export function glide(world: World, id: string, to: Vec): void {
  const b = world.bodies.get(id);
  if (b === undefined) return;
  const slide = spring(to, GLIDE_K, GLIDE_C);
  if (b.motion.kind !== "rest" || b.queue.length > 0) {
    b.queue.push(slide);
    wake(b);
    if (world.instant) finishBody(world, b);
    return;
  }
  command(world, b, slide);
}

/** A piece that just appeared pops up tall and settles (a squash kick, no movement). */
export function pop(world: World, id: string): void {
  const b = world.bodies.get(id);
  if (b === undefined || world.instant) return;
  b.squashSpeed -= 2.5;
  wake(b);
}

/**
 * Hop along a path of points (the frog along its lily pads): one ballistic hop per point,
 * each landing exactly on it with a squash, no bounce. The last point is where it rests.
 */
export function hopAlong(world: World, id: string, path: Vec[], opts: { carrier?: string | null } = {}): void {
  const b = world.bodies.get(id);
  if (b === undefined || path.length === 0) return;
  leaveCarrier(world, b);
  b.held = false;
  b.carrier = opts.carrier ?? null;
  const n = hopSteps(path.length);
  const hops = path.map((p) => flight(p, n, false));
  command(world, b, hops[0], hops.slice(1));
}

/** Steps per knot of a swing (0.45 s): long enough to see Beaker swing, short enough for a ten-knot climb. */
const SWING_STEPS = 54;
/** How far below the vine Beaker dips in the middle of a full knot-to-knot swing (scene px). */
const SWING_SAG = 26;
/** How far Beaker trails behind and swings ahead during a swing (radians, about 20 degrees). */
const SWING_LEAN = 0.35;

/**
 * Swing a body along `path`, knot by knot (Beaker on the vine), instead of hopping. Each swing's dip grows with its
 * length (a short nudge onto a knot barely dips). Inputs: the world, the body's id, the knots in order. Changes the
 * body's motion and queue; under reduced motion it jumps straight to the last knot (`command` finishes it).
 */
export function swingAlong(world: World, id: string, path: Vec[], opts: { carrier?: string | null } = {}): void {
  const b = world.bodies.get(id); // the body to move
  if (b === undefined || path.length === 0) return; // nothing to swing
  leaveCarrier(world, b); // step off any pan
  b.held = false; // let go of the hand
  b.carrier = opts.carrier ?? null; // ride a pan if the last knot is on one
  let from = { x: b.x, y: b.y }; // where each swing leaves from
  const swings: Motion[] = path.map((to) => { // one swing per knot
    const span = Math.hypot(to.x - from.x, to.y - from.y); // how far this swing goes
    const sag = Math.min(SWING_SAG, span * 0.35); // a short swing dips less
    from = to; // the next swing leaves from here
    return { kind: "swing", tx: to.x, ty: to.y, fx: 0, fy: 0, steps: SWING_STEPS, elapsed: 0, sag, lean: SWING_LEAN, started: false }; // the swing
  });
  command(world, b, swings[0], swings.slice(1)); // start the first, queue the rest
}

/** Jump in place `height` px, `times` times, after `delay` steps (a celebration). */
export function jump(world: World, id: string, height: number, times = 1, delay = 0): void {
  const b = world.bodies.get(id);
  if (b === undefined || world.instant) return;
  const at = restTarget(b);
  const n = jumpSteps(height);
  const hops = Array.from({ length: times }, (_, i) => flight(at, n, false, i === 0 ? delay : 4));
  if (b.motion.kind === "rest" && b.queue.length === 0) command(world, b, hops[0], hops.slice(1));
  else b.queue.push(...hops);
  wake(b);
}

/** A tap: a damped spring wiggle on rotation. `strength` is the angular kick (radians / s). */
export function wiggle(world: World, id: string, strength = 5): void {
  const b = world.bodies.get(id);
  if (b === undefined || world.instant) return;
  b.spin += strength;
  wake(b);
}

/**
 * Turn a body into a ghost that finishes its current motion, then rushes to `to` and is
 * removed (ten cubes gathering into a ten-bundle).
 */
export function ghostTo(world: World, id: string, to: Vec): void {
  const b = world.bodies.get(id);
  if (b === undefined) return;
  b.ghost = true;
  b.held = false;
  b.queue.push(spring(to, GATHER_K, GATHER_C, 0, 2));
  wake(b);
  if (world.instant) {
    world.bodies.delete(id);
    return;
  }
  if (b.motion.kind === "rest") nextMotion(world, b);
}

/** Turn a body into a ghost that finishes its current motion and is then removed. */
export function ghost(world: World, id: string): void {
  const b = world.bodies.get(id);
  if (b === undefined) return;
  if (world.instant || (b.motion.kind === "rest" && b.queue.length === 0)) {
    world.bodies.delete(id);
    return;
  }
  b.ghost = true;
  b.held = false;
}

export function removeBody(world: World, id: string): void {
  world.bodies.delete(id);
}

// ---- stepping ---------------------------------------------------------------

function nextMotion(world: World, b: Body): void {
  b.vx = 0;
  b.vy = 0;
  const next = b.queue.shift();
  b.motion = next ?? { kind: "rest" };
  if (next === undefined && b.ghost) world.bodies.delete(b.id);
}

function launch(b: Body, m: Extract<Motion, { kind: "flight" }>): void {
  const v = launchVelocity({ x: b.x, y: b.y }, { x: m.tx, y: m.ty }, m.steps);
  b.vx = v.x;
  b.vy = v.y;
  m.launched = true;
}

function land(world: World, b: Body, m: Extract<Motion, { kind: "flight" }>): void {
  const impact = Math.max(0, b.vy);
  b.x = m.tx;
  b.y = m.ty;
  b.squashSpeed += Math.min(SQUASH_KICK_MAX, impact * SQUASH_GAIN);
  if (b.carrier !== null) {
    b.carrierWeight = 1;
    b.landed = true;
  }
  if (m.bounce) {
    world.landings.push({ id: b.id, x: m.tx, y: m.ty });
    const speed = Math.min(BOUNCE_MAX, Math.max(BOUNCE_MIN, impact * RESTITUTION));
    const n = jumpSteps((speed * speed) / (2 * GRAVITY));
    b.vx = 0;
    b.vy = 0;
    b.motion = flight({ x: m.tx, y: m.ty }, n, false);
    return;
  }
  nextMotion(world, b);
}

function stepMotion(world: World, b: Body): void {
  const m = b.motion;
  switch (m.kind) {
    case "rest":
      return;
    case "follow": {
      const ax = FOLLOW_K * (m.ax - b.x) - FOLLOW_C * b.vx;
      const ay = FOLLOW_K * (m.ay - b.y) - FOLLOW_C * b.vy;
      b.vx += ax * DT;
      b.vy += ay * DT;
      b.x += b.vx * DT;
      b.y += b.vy * DT;
      clampToBoard(world, b);
      return;
    }
    case "flight": {
      if (m.delay > 0) {
        m.delay--;
        return;
      }
      if (!m.launched) launch(b, m);
      m.elapsed++;
      b.vy += GRAVITY * DT;
      b.x += b.vx * DT;
      b.y += b.vy * DT;
      if (b.carrier !== null) b.carrierWeight = Math.min(1, m.elapsed / m.steps);
      if (m.elapsed >= m.steps) {
        land(world, b, m);
        return;
      }
      const bx = b.x;
      const by = b.y;
      clampToBoard(world, b, { x: m.tx, y: m.ty });
      if (b.x !== bx || b.y !== by) {
        // The board edge cut the arc: re-aim from here so it still lands exactly at step
        // `steps`, moving continuously, instead of snapping onto the slot at touchdown.
        const v = launchVelocity({ x: b.x, y: b.y }, { x: m.tx, y: m.ty }, m.steps - m.elapsed);
        b.vx = v.x;
        b.vy = v.y;
      }
      return;
    }
    case "swing": {
      if (!m.started) { // the first step: remember where the swing leaves from
        m.started = true; // started
        m.fx = b.x; // the knot it leaves
        m.fy = b.y; // on the vine
      }
      m.elapsed++; // one more step of the swing
      const t = Math.min(1, m.elapsed / m.steps); // how far through the swing, 0 to 1
      const e = t * t * (3 - 2 * t); // eased: sets off gently, speeds up, slows onto the knot
      const px = b.x; // where it was a step ago
      const py = b.y; // (to give it a velocity for the landing)
      b.x = m.fx + (m.tx - m.fx) * e; // along the vine
      b.y = m.fy + (m.ty - m.fy) * e + m.sag * Math.sin(Math.PI * e); // dipping below it mid-swing
      b.vx = (b.x - px) / DT; // horizontal speed
      b.vy = (b.y - py) / DT; // vertical speed
      const dir = Math.sign(m.tx - m.fx) || 1; // swinging right (+1) or left (-1)
      b.angle = -dir * m.lean * Math.sin(2 * Math.PI * e); // trails behind setting off, swings ahead arriving, level at the knots
      b.spin = 0; // the swing sets the angle itself; the angle spring takes over only when it ends
      if (m.elapsed >= m.steps) { // arrived on the knot
        b.x = m.tx; // exactly on it
        b.y = m.ty; // on the vine
        b.vx = 0; // stopped
        b.vy = 0;
        nextMotion(world, b); // the next knot's swing, or rest
      }
      return;
    }
    case "spring": {
      if (m.delay > 0) {
        m.delay--;
        return;
      }
      if (!m.started) {
        m.started = true;
        b.vy -= m.kick;
      }
      m.elapsed++;
      const ax = m.stiffness * (m.tx - b.x) - m.damping * b.vx;
      const ay = m.stiffness * (m.ty - b.y) - m.damping * b.vy;
      b.vx += ax * DT;
      b.vy += ay * DT;
      b.x += b.vx * DT;
      b.y += b.vy * DT;
      clampToBoard(world, b, { x: m.tx, y: m.ty });
      const near = Math.hypot(m.tx - b.x, m.ty - b.y) < m.within && Math.hypot(b.vx, b.vy) < 12 + m.within * 20;
      if (near || m.elapsed >= SPRING_MAX_STEPS) {
        b.x = m.tx;
        b.y = m.ty;
        nextMotion(world, b);
      }
      return;
    }
    default: {
      const never: never = m;
      void never;
    }
  }
}

function stepFeel(b: Body): void {
  const following = b.motion.kind === "follow";
  // angle: wiggle spring, leaning into a drag
  const lean = following ? Math.max(-LEAN_MAX, Math.min(LEAN_MAX, b.vx * LEAN_PER_SPEED)) : 0;
  if (b.motion.kind !== "swing") { // a swing sets the angle itself (see stepMotion)
    b.spin += (-ANGLE_K * (b.angle - lean) - ANGLE_C * b.spin) * DT; // the wiggle spring, pulling toward the lean
    b.angle += b.spin * DT; // turn by the spin
  }
  // squash spring
  b.squashSpeed += (-SQUASH_K * b.squash - SQUASH_C * b.squashSpeed) * DT;
  b.squash = Math.max(-SQUASH_LIMIT, Math.min(SQUASH_LIMIT, b.squash + b.squashSpeed * DT));
  // stretch from speed while dragged
  const speed = Math.hypot(b.vx, b.vy);
  const target = following ? Math.min(STRETCH_MAX, speed * STRETCH_PER_SPEED) : 0;
  b.stretch += (target - b.stretch) * (1 - Math.exp(-STRETCH_RATE * DT));
  if (following && speed > 40) b.stretchDir = Math.atan2(b.vy, b.vx);
  // lift
  const liftTarget = b.held || following ? 1 : 0;
  b.lift += (liftTarget - b.lift) * (1 - Math.exp(-LIFT_RATE * DT));
  if (Math.abs(b.lift - liftTarget) < EPS) b.lift = liftTarget;
}

function settled(b: Body): boolean {
  return (
    b.motion.kind === "rest" &&
    b.queue.length === 0 &&
    b.waitFor.length === 0 &&
    Math.abs(b.angle) < EPS &&
    Math.abs(b.spin) < 10 * EPS &&
    Math.abs(b.squash) < EPS &&
    Math.abs(b.squashSpeed) < 10 * EPS &&
    b.stretch < EPS &&
    b.lift === (b.held ? 1 : 0)
  );
}

function sleep(b: Body): void {
  b.vx = 0;
  b.vy = 0;
  b.angle = 0;
  b.spin = 0;
  b.squash = 0;
  b.squashSpeed = 0;
  b.stretch = 0;
  b.asleep = true;
}

/** The stones resting on each side of a lever. */
export function leverLoads(world: World, lever: Lever): { left: number; right: number } {
  let left = lever.left.fixed;
  let right = lever.right.fixed;
  for (const b of world.bodies.values()) {
    if (b.ghost || !b.landed || b.carrier === null) continue;
    if (b.carrier === lever.left.snapId) left++;
    else if (b.carrier === lever.right.snapId) right++;
  }
  return { left, right };
}

/** Advance the world one fixed step. */
export function stepWorld(world: World): void {
  world.steps++;
  for (const b of [...world.bodies.values()]) {
    if (b.asleep) continue;
    if (b.waitFor.length > 0) {
      b.waitFor = b.waitFor.filter((id) => world.bodies.has(id));
      if (b.waitFor.length > 0) continue;
      b.squashSpeed -= 3.2; // pop up tall as it appears
      if (b.motion.kind === "rest") nextMotion(world, b);
    }
    stepMotion(world, b);
    if (!world.bodies.has(b.id)) continue; // a ghost that just finished
    stepFeel(b);
    if (settled(b)) sleep(b);
  }
  for (const lever of world.levers) {
    const { left, right } = leverLoads(world, lever);
    stepLever(lever, left, right);
  }
}

/** True when nothing is moving: the frame loop can stop. */
export function worldAsleep(world: World): boolean {
  for (const b of world.bodies.values()) if (!b.asleep) return false;
  for (const l of world.levers) {
    if (!l.asleep) return false;
    const { left, right } = leverLoads(world, l);
    if (l.angle !== leverEquilibrium(left, right)) return false;
  }
  return true;
}

/** Jump one body to the end of everything it is doing (reduced motion, or a long stall). */
export function finishBody(world: World, b: Body): void {
  b.waitFor = [];
  let guard = 0;
  while ((b.motion.kind !== "rest" || b.queue.length > 0) && guard++ < 64) {
    const m = b.motion;
    if (m.kind === "follow") {
      b.x = m.ax;
      b.y = m.ay;
      break; // a drag in progress stays a drag, pinned to the pointer
    }
    const end = motionEnd(m, b);
    b.x = end.x;
    b.y = end.y;
    if (m.kind === "flight" && b.carrier !== null) {
      b.carrierWeight = 1;
      b.landed = true;
    }
    nextMotion(world, b);
    if (!world.bodies.has(b.id)) return;
  }
  b.lift = b.held || b.motion.kind === "follow" ? 1 : 0;
  if (b.motion.kind === "rest") sleep(b);
}

/** Jump everything to its end state. */
export function finishAll(world: World): void {
  for (const b of [...world.bodies.values()]) {
    if (b.ghost) {
      world.bodies.delete(b.id);
      continue;
    }
    finishBody(world, b);
  }
  for (const l of world.levers) {
    const { left, right } = leverLoads(world, l);
    settleLever(l, left, right);
  }
}

// ---- reading poses -----------------------------------------------------------

/** How far the pan a body rides on has moved from its level position. */
export function carrierOffset(world: World, b: Body): Vec {
  if (b.carrier === null || b.carrierWeight === 0) return { x: 0, y: 0 };
  for (const l of world.levers) {
    const side = l.left.snapId === b.carrier ? "left" : l.right.snapId === b.carrier ? "right" : null;
    if (side === null) continue;
    const off = panOffset(l, side);
    return { x: off.x * b.carrierWeight, y: off.y * b.carrierWeight };
  }
  return { x: 0, y: 0 };
}

export interface Pose {
  /** Drawn centre (scene px), including any pan movement. */
  x: number;
  y: number;
  /** Degrees, clockwise. */
  angle: number;
  /** Horizontal and vertical scale from squash. */
  scaleX: number;
  scaleY: number;
  /** Drag stretch amount and direction (degrees). */
  stretch: number;
  stretchDir: number;
  lift: number;
  /** Not drawn yet (a ten waiting for its ones to gather). */
  hidden: boolean;
  ghost: boolean;
}

export function poseOf(world: World, b: Body): Pose {
  const off = carrierOffset(world, b);
  return {
    x: b.x + off.x,
    y: b.y + off.y,
    angle: (b.angle * 180) / Math.PI,
    scaleX: 1 + b.squash,
    scaleY: 1 - b.squash,
    stretch: b.stretch,
    stretchDir: (b.stretchDir * 180) / Math.PI,
    lift: b.lift,
    hidden: b.waitFor.length > 0,
    ghost: b.ghost,
  };
}
