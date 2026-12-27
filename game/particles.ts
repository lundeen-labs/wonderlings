/**
 * A tiny, deterministic particle system: the sparkle when a piece lands and the confetti burst when
 * an answer is right, the two effects Tyler's ages 3-5 animation preferences name ("sparkles and
 * soft glows", "confetti bursts"). Pure data + a pure `step`, so it is unit-tested without a canvas
 * and replays identically (no Math.random: a seeded LCG drives the spread). Every colour is from the
 * jungle palette. The stage draws the live particles on an `aria-hidden` 2D canvas; under reduced
 * motion or calm mode the stage never emits, so nothing moves.
 */

import { PALETTE } from "./palette";

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Remaining life (ms). */
  life: number;
  /** Total life (ms) — `life / maxLife` is the fade. */
  maxLife: number;
  size: number;
  color: string;
  shape: "dot" | "star" | "strip" | "sparkle";
  /** Spin (radians) for strips and sparkles; advances with `spin` per second. */
  angle: number;
  spin: number;
}

export interface Emitter {
  particles: Particle[];
  /** LCG state — deterministic spread. */
  seed: number;
}

/** Confetti colours: the bright half of the jungle palette. Colour carries no meaning here. */
export const CONFETTI = [
  PALETTE.orange,
  PALETTE.sky,
  PALETTE.lemon,
  PALETTE.purple,
  PALETTE.coral,
  PALETTE.aqua,
  PALETTE.golden,
  PALETTE.turquoise,
];

/** Sparkle colours: warm light, as soft glows. */
export const SPARKLE = [PALETTE.lemon, PALETTE.golden, "#FFFFFF", PALETTE.peach];

/** Downward acceleration (scene px / s²). */
const GRAVITY = 900;
/** Hard cap so a burst-happy child can never tank frame rate. */
export const MAX_PARTICLES = 240;

export function createEmitter(seed = 1): Emitter {
  return { particles: [], seed: seed >>> 0 || 1 };
}

/** Next pseudo-random number in [0, 1). */
function rand(e: Emitter): number {
  e.seed = (Math.imul(e.seed, 1664525) + 1013904223) >>> 0;
  return e.seed / 4294967296;
}

export interface BurstOpts {
  count: number;
  /** Initial speed range (scene px / s). */
  speed: [number, number];
  life: [number, number];
  size: [number, number];
  colors: readonly string[];
  /** One shape, or `mix` for confetti: strips, stars and dots in turn. */
  shape?: Particle["shape"] | "mix";
  /** Launch cone: centre angle (radians, 0 = right, -π/2 = up) and spread. */
  angle?: number;
  spread?: number;
}

/** A small sparkle for a piece landing in its slot: twinkling four-point stars. */
export const LAND_PUFF: BurstOpts = {
  count: 9,
  speed: [110, 230],
  life: [320, 560],
  size: [3.5, 7],
  colors: SPARKLE,
  shape: "sparkle",
  angle: -Math.PI / 2,
  spread: Math.PI * 2,
};

/** The celebration: paper strips and stars thrown up and fluttering back down. */
export const CELEBRATION: BurstOpts = {
  count: 70,
  speed: [380, 760],
  life: [1000, 1700],
  size: [5, 10],
  colors: CONFETTI,
  shape: "mix",
  angle: -Math.PI / 2,
  spread: Math.PI * 0.9,
};

/** The big one, for a mastered skill: more confetti, thrown higher, staying up longer. */
export const BIG_CELEBRATION: BurstOpts = { ...CELEBRATION, count: 110, speed: [460, 900], life: [1400, 2400] };

const MIX: readonly Particle["shape"][] = ["strip", "star", "strip", "dot"];

/** Add `opts.count` particles at (x, y). Respects {@link MAX_PARTICLES}. */
export function burst(e: Emitter, x: number, y: number, opts: BurstOpts): void {
  const room = MAX_PARTICLES - e.particles.length;
  const n = Math.max(0, Math.min(opts.count, room));
  const centre = opts.angle ?? -Math.PI / 2;
  const spread = opts.spread ?? Math.PI * 2;
  for (let i = 0; i < n; i++) {
    const a = centre + (rand(e) - 0.5) * spread;
    const sp = opts.speed[0] + rand(e) * (opts.speed[1] - opts.speed[0]);
    const life = opts.life[0] + rand(e) * (opts.life[1] - opts.life[0]);
    e.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life,
      maxLife: life,
      size: opts.size[0] + rand(e) * (opts.size[1] - opts.size[0]),
      color: opts.colors[Math.floor(rand(e) * opts.colors.length) % opts.colors.length],
      shape: opts.shape === "mix" ? MIX[i % MIX.length] : (opts.shape ?? "dot"),
      angle: rand(e) * Math.PI * 2,
      spin: (rand(e) - 0.5) * 14,
    });
  }
}

/** Advance every particle by `dtMs` in-place (zero per-frame heap allocation); dead ones are dropped. Returns live count. */
export function stepEmitter(e: Emitter, dtMs: number): number {
  const dt = Math.min(dtMs, 50) / 1000; // clamp: a backgrounded tab must not teleport
  const arr = e.particles;
  let write = 0;
  for (let i = 0; i < arr.length; i++) {
    const p = arr[i];
    const life = p.life - dtMs;
    if (life <= 0) continue;
    // Paper strips feel the air: they fall slower than stars, so confetti flutters.
    const drag = p.shape === "strip" ? 0.965 : 0.99;
    const vy = Math.min(p.vy + GRAVITY * dt, p.shape === "strip" ? 220 : 900);
    p.life = life;
    p.vx *= drag;
    p.vy = vy;
    p.x += p.vx * dt;
    p.y += vy * dt;
    p.angle += p.spin * dt;
    arr[write++] = p;
  }
  arr.length = write;
  return write;
}

/** Draw the live particles onto a 2D context (scene px; caller handles scale). */
export function drawParticles(ctx: CanvasRenderingContext2D, e: Emitter): void {
  for (const p of e.particles) {
    const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    if (p.shape === "strip") {
      // A paper strip: a short ribbon that turns as it falls and catches a glint on its front face.
      const w = p.size * 1.6;
      const flip = Math.cos(p.angle * 1.3);
      const h = p.size * 0.7 * Math.abs(flip) + 1;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.rect(-w / 2, -h / 2, w, h);
      ctx.fill();
      if (flip > 0.25 && h > 2.2) {
        ctx.fillStyle = "rgba(255,255,255,0.3)";
        ctx.beginPath();
        ctx.rect(-w / 2, -h / 2, w, h * 0.42);
        ctx.fill();
      }
      ctx.restore();
      continue;
    } else if (p.shape === "sparkle") {
      // A four-point twinkle with a warm bright core.
      const r = p.size;
      for (let k = 0; k < 8; k++) {
        const rr = k % 2 === 0 ? r : r * 0.3;
        const a = (Math.PI / 4) * k + p.angle * 0.2;
        const px = p.x + Math.cos(a) * rr;
        const py = p.y + Math.sin(a) * rr;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1, r * 0.22), 0, Math.PI * 2);
      ctx.fill();
      continue;
    } else if (p.shape === "star") {
      const r = p.size;
      for (let k = 0; k < 10; k++) {
        const rr = k % 2 === 0 ? r : r * 0.45;
        const a = (Math.PI / 5) * k - Math.PI / 2;
        const px = p.x + Math.cos(a) * rr;
        const py = p.y + Math.sin(a) * rr;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else {
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
