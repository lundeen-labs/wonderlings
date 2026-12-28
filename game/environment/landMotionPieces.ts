/**
 * Pure TypeScript port of Godot's moving-land piece waveform & gear geometry engine
 * (`land_motion.gd`, `land_gears.gd`). Zero DOM/WebGL imports so all 15 land manifests
 * can be deterministically verified in unit tests.
 */

export const MAP_W = 1664;
export const MAP_H = 928;
export const MAX_GEARS = 12;

export type TrackTuple = readonly [string, number, number?, number?];

export interface PieceSpec {
  readonly i: string;
  readonly x: number;
  readonly y: number;
  readonly px: number;
  readonly py: number;
  readonly s: number;
  readonly r?: number;
  readonly flip?: boolean;
  readonly qx?: number;
  readonly add?: number;
  readonly clip?: number;
  readonly dx?: readonly TrackTuple[];
  readonly dy?: readonly TrackTuple[];
  readonly rot?: readonly TrackTuple[];
  readonly sc?: readonly TrackTuple[];
  readonly sx?: readonly TrackTuple[];
  readonly sy?: readonly TrackTuple[];
  readonly sk?: readonly TrackTuple[];
  readonly a?: readonly TrackTuple[];
}

export interface GearSpec {
  readonly x: number;
  readonly y: number;
  readonly wide: number;
  readonly tip: number;
  readonly root: number;
  readonly hole: number;
  readonly eye: number;
  readonly teeth: number;
  readonly half: number;
  readonly top: number;
  readonly spokes: number;
  readonly spoke: number;
  readonly deep: readonly [number, number];
  readonly phase: number;
  readonly turn: number;
  readonly lean: number;
  readonly tile: number;
}

export interface LandMotionUniforms {
  readonly per: readonly [number, number, number, number];
  readonly flow?: readonly [number, number, number, number];
  readonly sway: readonly [number, number, number, number];
  readonly glow: readonly [number, number];
  readonly glowc: readonly [number, number, number];
  readonly heat: readonly [number, number, number, number];
  readonly shade: readonly [number, number, number, number];
  readonly caus: readonly [number, number, number, number];
  readonly rings: readonly (readonly [number, number, number, number])[];
}

export interface LandMotionData {
  readonly id: string;
  readonly name: string;
  readonly atlas: Readonly<Record<string, readonly [number, number, number, number]>>;
  readonly pieces: readonly PieceSpec[];
  readonly u: LandMotionUniforms;
  readonly gears?: readonly GearSpec[];
  readonly front?: readonly [number, number, number, number];
}

export interface PieceBatch {
  /** Interleaved floats: `[x, y, u, v, alpha, add, clipHalf]` × 6 vertices per quad. */
  readonly data: Float32Array;
  readonly vertexCount: number;
}

const TAU = Math.PI * 2;
const DEG2RAD = Math.PI / 180;
export const PIECE_STRIDE_FLOATS = 7;
export const GEAR_STRIDE_FLOATS = 5;

function fposmod(x: number, m: number): number {
  const r = x % m;
  return r < 0 ? r + m : r;
}

/** Exact port of `land_motion.gd:_wave` (x runs `[0, 1)`). */
export function evalWave(kind: string, x: number): number {
  switch (kind) {
    case "sin":
      return Math.sin(TAU * x);
    case "cos":
      return Math.cos(TAU * x);
    case "saw":
      return x;
    case "par":
      return 4 * x * (1 - x);
    case "fade":
      return Math.min(1, Math.min(x * 5, (1 - x) * 5));
    case "pop":
      return x < 0.12 ? x / 0.12 : Math.max(0, 1 - (x - 0.12) / 0.88);
    case "abs":
      return Math.abs(Math.cos(TAU * x));
    case "tw":
      return Math.max(0, Math.cos(TAU * x)) ** 3;
    case "ease":
      return 0.5 - 0.5 * Math.cos(TAU * x);
    case "half":
      return x < 0.5 ? 1 : 0;
    case "flap":
      return 0.36 + 0.64 * Math.abs(Math.cos(Math.PI * x));
    default:
      return 0;
  }
}

export function evalSum(tracks: readonly TrackTuple[] | undefined, start: number, timeS: number): number {
  if (!tracks) return start;
  let total = start;
  for (const q of tracks) {
    const per = q[2] ?? 1;
    const ph = q[3] ?? 0;
    total += q[1] * evalWave(q[0], fposmod(timeS / per + ph, 1));
  }
  return total;
}

export function evalProduct(tracks: readonly TrackTuple[] | undefined, timeS: number): number {
  if (!tracks) return 1;
  let total = 1;
  for (const q of tracks) {
    if (q[0] === "k") {
      total *= q[1];
      continue;
    }
    const per = q[2] ?? 1;
    const ph = q[3] ?? 0;
    const f = evalWave(q[0], fposmod(timeS / per + ph, 1));
    total *= q[1] < 0 ? 1 + q[1] * (1 - f) : q[1] * f;
  }
  return total;
}

/** Builds a tightly packed triangle buffer for all visible cutout pieces at `timeS`. */
export function buildPieceBatch(
  data: LandMotionData,
  timeS: number,
  atlasW: number,
  atlasH: number,
  scratch?: Float32Array,
): PieceBatch {
  const maxFloats = data.pieces.length * 6 * PIECE_STRIDE_FLOATS;
  const out = scratch && scratch.length >= maxFloats ? scratch : new Float32Array(maxFloats);
  let ptr = 0;

  for (const p of data.pieces) {
    const rect = data.atlas[p.i];
    if (!rect) continue;
    let alpha = evalProduct(p.a, timeS);
    if (alpha <= 0.003) continue;

    const atX = evalSum(p.dx, p.x, timeS);
    const atY = evalSum(p.dy, p.y, timeS);
    const turn = evalSum(p.rot, p.r ?? 0, timeS) * DEG2RAD;
    const grow = evalSum(p.sc, 1, timeS) * p.s;
    const sx = grow * evalProduct(p.sx, timeS) * (p.flip ? -1 : 1);
    const sy = grow * evalProduct(p.sy, timeS);

    const x0 = -p.px * rect[2] * sx;
    const x1 = (1 - p.px) * rect[2] * sx;
    const y0 = -p.py * rect[3] * sy;
    const y1 = (1 - p.py) * rect[3] * sy;
    alpha *= Math.min(1, Math.min(Math.abs(x1 - x0), Math.abs(y1 - y0)) / 3);
    if (alpha <= 0.003) continue;

    const skew = evalSum(p.sk, 0, timeS);
    const squash = p.qx ?? 1;
    const cosT = Math.cos(turn);
    const sinT = Math.sin(turn);

    const u0 = rect[0] / atlasW;
    const v0 = rect[1] / atlasH;
    const u1 = (rect[0] + rect[2]) / atlasW;
    const v1 = (rect[1] + rect[3]) / atlasH;
    const aVal = Math.min(1, alpha);
    const addVal = p.add ?? 0;
    const clipHalf = (p.clip ?? 0) * 0.5;

    const xs = [x0, x1, x1, x0];
    const ys = [y0, y0, y1, y1];
    const us = [u0, u1, u1, u0];
    const vs = [v0, v0, v1, v1];
    const order = [0, 1, 2, 0, 2, 3];

    for (const k of order) {
      const lx = xs[k] + skew * ys[k];
      const ly = ys[k];
      out[ptr++] = atX + (lx * cosT - ly * sinT) * squash;
      out[ptr++] = atY + (lx * sinT + ly * cosT);
      out[ptr++] = us[k];
      out[ptr++] = vs[k];
      out[ptr++] = aVal;
      out[ptr++] = addVal;
      out[ptr++] = clipHalf;
    }
  }

  return { data: out, vertexCount: ptr / PIECE_STRIDE_FLOATS };
}

/** Updates `uTurn[12]` (`Float32Array(48)`) for turning 3D-extruded canyon gears. */
export function computeGearTurn(gears: readonly GearSpec[], timeS: number, out: Float32Array): void {
  out.fill(0);
  const count = Math.min(MAX_GEARS, gears.length);
  for (let i = 0; i < count; i++) {
    const g = gears[i];
    const angle = g.phase * DEG2RAD + TAU * fposmod(timeS / g.turn, 1);
    const base = i * 4;
    out[base] = g.deep[0];
    out[base + 1] = g.deep[1];
    out[base + 2] = angle;
    out[base + 3] = angle + g.lean * DEG2RAD;
  }
}

/** Builds static per-gear quad vertices: `[x, y, u, v, gearIndex]` × 6 per gear. */
export function buildGearQuads(gears: readonly GearSpec[], tileH: number, atlasW: number, atlasH: number): Float32Array {
  const count = Math.min(MAX_GEARS, gears.length);
  const out = new Float32Array(count * 6 * GEAR_STRIDE_FLOATS);
  let ptr = 0;

  for (let i = 0; i < count; i++) {
    const g = gears[i];
    const cornerX = Math.round(g.x) - tileH * 0.5;
    const cornerY = Math.round(g.y) - tileH * 0.5;
    const reachX = g.tip * Math.max(g.wide, g.eye) + 2;
    const reachY = g.tip + 2;

    const fx0 = g.x - reachX;
    const fy0 = g.y - reachY;
    const fx1 = g.x + reachX;
    const fy1 = g.y + reachY;

    const x0 = Math.min(fx0, fx0 + g.deep[0]);
    const y0 = Math.min(fy0, fy0 + g.deep[1]);
    const x1 = Math.max(fx1, fx1 + g.deep[0]);
    const y1 = Math.max(fy1, fy1 + g.deep[1]);

    const u0 = (x0 - cornerX + g.tile) / atlasW;
    const v0 = (y0 - cornerY) / atlasH;
    const u1 = (x1 - cornerX + g.tile) / atlasW;
    const v1 = (y1 - cornerY) / atlasH;

    const verts = [
      [x0, y0, u0, v0],
      [x1, y0, u1, v0],
      [x1, y1, u1, v1],
      [x0, y0, u0, v0],
      [x1, y1, u1, v1],
      [x0, y1, u0, v1],
    ];
    for (const v of verts) {
      out[ptr++] = v[0];
      out[ptr++] = v[1];
      out[ptr++] = v[2];
      out[ptr++] = v[3];
      out[ptr++] = i;
    }
  }
  return out;
}
