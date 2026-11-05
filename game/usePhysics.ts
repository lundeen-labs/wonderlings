/**
 * Binds a {@link Scene} to the board's physics world ({@link import("./physics/world")}).
 *
 * The scene stays the single source of truth for WHERE a piece is: grading, the live
 * captions and every button's label read the scene, and the scene changes in one step
 * (a drop puts the piece in its slot at once). The physics world only decides how the
 * piece is DRAWN getting there: it follows the hand through a spring, falls into the slot
 * with one bounce, flies home on an arc, hops tick by tick, rides the seesaw pan. Every
 * motion ends exactly on the scene position, so what is drawn at rest is what is counted.
 *
 * Scene → world:
 *  - scene events: a pick-up starts the drag spring; a drop into a slot starts a drop
 *    flight (a frog on its track hops lily pad by lily pad instead); a drop with no slot
 *    flies the piece home;
 *  - {@link PhysicsBinding.sync} on every render: moves the drag anchor, adds bodies for
 *    new pieces, removes bodies for gone ones, glides a piece the scene moved without an
 *    event (a neighbour left its zone), and turns "ten ones vanished and a ten appeared"
 *    into the ones gathering into the ten (and a ten broken into ones into the ones
 *    springing out of it).
 *
 * The frame loop runs only while something moves: it advances the fixed-step clock to the
 * frame time, writes each moving piece's transform straight onto its element (no React
 * render per frame), and stops as soon as the world is asleep. Under reduced motion or
 * calm mode the world is `instant`: no loop runs, every motion is already at its end.
 */

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Entity, Scene, SceneEvent } from "../interaction/scene";
import { onSceneEvent } from "../interaction/scene";
import { advanceTo, createClock, type Clock } from "./physics/clock";
import { createLever, leverEquilibrium, panOffset, type Lever, type LeverSide } from "./physics/lever";

import {
  addBody,
  addLever,
  createWorld,
  drop,
  finishAll,
  flyHome,
  follow,
  ghost,
  ghostTo,
  glide,
  hopAlong,
  swingAlong,
  jump,
  leverLoads,
  poseOf,
  pop,
  removeBody,
  restTarget,
  setAnchor,
  setHeld,
  wiggle,
  worldAsleep,
  type Bounds,
  type Pose,
  type World,
} from "./physics/world";

/** How far a dragged piece is drawn toward the open slot it is over (0 = none, 1 = onto it). */
const MAGNET_PULL = 0.35;

/**
 * Where a dragged piece is drawn: under the finger, leaning a third of the way into the open slot
 * it is inside the capture radius of, so the child feels "it will go there" before letting go.
 */
function magnetised(scene: Scene, e: Entity): { x: number; y: number } {
  let best: Scene["snaps"][number] | null = null;
  let bestD = Infinity;
  for (const s of scene.snaps) {
    if (!s.accepts.includes(e.kind) || s.occupants.length >= s.capacity) continue;
    const d = Math.hypot(s.pos.x - e.pos.x, s.pos.y - e.pos.y);
    if (d <= s.radius && d < bestD) {
      best = s;
      bestD = d;
    }
  }
  if (best === null) return e.pos;
  return { x: e.pos.x + (best.pos.x - e.pos.x) * MAGNET_PULL, y: e.pos.y + (best.pos.y - e.pos.y) * MAGNET_PULL };
}

/** A seesaw on the board: where it pivots, how long its arms are, and which pan snap is which side. */
export interface StageLever {
  pivot: { x: number; y: number };
  arm: number;
  left: LeverSide;
  right: LeverSide;
}

/** What the decor needs to draw the seesaw where the physics has it. */
export interface LeverView {
  /** Beam angle now, degrees clockwise. */
  angle: number;
  /** The angle the beam settles at for the stones on it now, whole degrees. */
  restAngle: number;
  left: { x: number; y: number };
  right: { x: number; y: number };
}

/** A piece removed from the scene that is still being drawn (gathering into a ten). */
export interface GhostPiece {
  id: string;
  kind: Entity["kind"];
  shape: Entity["shape"];
  locked: boolean;
}

/** Extra lift scale and shadow at full lift. */
const LIFT_SCALE = 0.14;

const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

function half(e: Entity): { w: number; h: number } {
  return e.shape.type === "circle" ? { w: e.shape.r, h: e.shape.r } : { w: e.shape.w / 2, h: e.shape.h / 2 };
}

/** The outer (button) transform and shadow for a pose. At rest it is exactly the static layout's. */
export function pieceTransform(pose: Pose, box: { w: number; h: number }, origin: { x: number; y: number }): string {
  const left = pose.x - origin.x - box.w / 2;
  const top = pose.y - origin.y - box.h / 2;
  return `translate(${left}px, ${top}px) scale(${1 + LIFT_SCALE * pose.lift})`;
}

export function pieceShadow(pose: Pose): string {
  const l = pose.lift;
  if (l === 0) return "drop-shadow(0 2px 2px rgba(0,0,0,.18))";
  return `drop-shadow(0 ${(2 + 8 * l).toFixed(2)}px ${(2 + 6 * l).toFixed(2)}px rgba(0,0,0,${(0.18 + 0.1 * l).toFixed(3)}))`;
}

/** The art's own transform: wiggle angle, landing squash, drag stretch. `none` at rest. */
export function artTransform(pose: Pose): string {
  const still = pose.angle === 0 && pose.scaleX === 1 && pose.scaleY === 1 && pose.stretch === 0;
  if (still) return "none";
  const s = 1 + pose.stretch;
  return (
    `rotate(${pose.angle.toFixed(3)}deg) scale(${pose.scaleX.toFixed(4)}, ${pose.scaleY.toFixed(4)}) ` +
    `rotate(${pose.stretchDir.toFixed(2)}deg) scale(${s.toFixed(4)}, ${(1 / s).toFixed(4)}) rotate(${(-pose.stretchDir).toFixed(2)}deg)`
  );
}

export interface PhysicsBinding {
  world: World;
  /** Reconcile the world with the scene (call during render; idempotent). */
  sync: () => void;
  pose: (id: string) => Pose | null;
  /**
   * Register a piece's element (`art` is the inner element that squashes and wiggles;
   * `z` its stacking order at rest — a moving piece is drawn above everything).
   */
  register: (
    id: string,
    el: HTMLElement | null,
    art: HTMLElement | null,
    box: { w: number; h: number },
    z: number,
  ) => void;
  /** Pieces gone from the scene that are still drawn on their way out (read after {@link sync}). */
  ghosts: () => GhostPiece[];
  /** The seesaw's pose now (read after {@link sync}), or null when the board has none. */
  readonly lever: LeverView | null;
  wiggle: (id: string, strength?: number) => void;
  setHeld: (id: string, held: boolean) => void;
  /** Placed pieces jump in turn (the celebration). */
  celebrate: (ids: string[]) => void;
  /** True while a pick-up event has fired since `markPress` (so a release was a drag, not a tap). */
  pickedSincePress: () => boolean;
  markPress: () => void;
}

export interface UsePhysicsOpts {
  scene: Scene;
  bounds: Bounds;
  motion: boolean;
  lever?: StageLever;
  /** Scene origin of the stage's drawing (scene px at the stage's top-left). */
  origin: { x: number; y: number };
  /** Root element: lever parts (`[data-lever-part]`) inside it are moved every frame. */
  root: React.RefObject<HTMLElement | null>;
  /** A drop just landed (for the landing puff). Scene px. */
  onLand?: (x: number, y: number) => void;
  /** How a piece that travels along a line moves between its stops: hops (the frog, the stones) or swings (Beaker on the vine). */
  axisTravel?: "hop" | "swing";
}

export function usePhysics(opts: UsePhysicsOpts): PhysicsBinding {
  const { scene, bounds, motion } = opts;
  const alongLine = opts.axisTravel === "swing" ? swingAlong : hopAlong; // how a piece on a line moves between stops
  const state = useRef<{
    world: World;
    clock: Clock;
    lever: Lever | null;
    known: Map<string, GhostPiece>;
  } | null>(null);
  if (state.current === null) {
    const world = createWorld({ bounds, instant: !motion });
    let lever: Lever | null = null;
    if (opts.lever !== undefined) {
      const occ = (side: LeverSide) =>
        side.snapId === null ? 0 : (scene.snaps.find((s) => s.id === side.snapId)?.occupants.length ?? 0);
      lever = createLever({ id: "seesaw", ...opts.lever }, occ(opts.lever.left), occ(opts.lever.right));
      addLever(world, lever);
    }
    for (const e of scene.entities.values()) {
      const b = addBody(world, e.id, e.pos, half(e));
      if (lever !== null && e.occupies !== null && (e.occupies === lever.left.snapId || e.occupies === lever.right.snapId)) {
        b.carrier = e.occupies;
        b.carrierWeight = 1;
        b.landed = true;
      }
    }
    state.current = { world, clock: createClock(world, now()), lever, known: new Map() };
  }
  const st = state.current;
  const { world, clock } = st;
  world.bounds = bounds;

  const els = useRef(
    new Map<string, { el: HTMLElement; art: HTMLElement | null; box: { w: number; h: number }; z: number; still: boolean }>(),
  );
  const raf = useRef<number | null>(null);
  const picked = useRef(false);
  const [, setFrame] = useState(0);
  const optsRef = useRef(opts);
  optsRef.current = opts;

  const leverPans = useCallback(
    (snapId: string | null) => st.lever !== null && snapId !== null && (snapId === st.lever.left.snapId || snapId === st.lever.right.snapId),
    [st],
  );

  // ---- the frame loop ------------------------------------------------------
  const write = useCallback(() => {
    const { origin, root } = optsRef.current;
    for (const [id, rec] of els.current) {
      const b = world.bodies.get(id);
      if (b === undefined) continue;
      // A sleeping piece on a still pan is written once, then left alone.
      const riding = b.carrier !== null && st.lever !== null && !st.lever.asleep;
      if (b.asleep && !riding && rec.still) continue;
      const pose = poseOf(world, b);
      rec.el.style.transform = pieceTransform(pose, rec.box, origin);
      rec.el.style.filter = pieceShadow(pose);
      rec.el.style.opacity = pose.hidden ? "0" : "";
      rec.el.style.zIndex = String(b.asleep ? rec.z : Math.max(rec.z, 30));
      if (rec.art !== null) rec.art.style.transform = artTransform(pose);
      rec.still = b.asleep && !riding;
    }
    const l = st.lever;
    const r = root.current;
    if (l !== null && r !== null) {
      const view = leverView(world, l);
      for (const part of r.querySelectorAll<SVGElement>("[data-lever-part]")) {
        const which = part.getAttribute("data-lever-part");
        if (which === "beam") {
          part.setAttribute("transform", `rotate(${view.angle.toFixed(3)} ${l.pivot.x} ${l.pivot.y})`);
          part.setAttribute("data-angle", String(view.restAngle));
        } else if (which === "pan-left" || which === "pan-right") {
          const o = which === "pan-left" ? view.left : view.right;
          part.setAttribute("transform", `translate(${o.x.toFixed(3)} ${o.y.toFixed(3)})`);
        }
      }
    }
  }, [world, st]);

  const countGhosts = useCallback(() => {
    let n = 0;
    for (const b of world.bodies.values()) if (b.ghost || b.waitFor.length > 0) n++;
    return n;
  }, [world]);

  const tick = useCallback(
    (t: number) => {
      raf.current = null;
      const before = countGhosts();
      advanceTo(clock, t);
      const onLand = optsRef.current.onLand;
      for (const l of world.landings.splice(0)) {
        const b = world.bodies.get(l.id);
        const p = b === undefined ? l : poseOf(world, b);
        onLand?.(p.x, p.y);
      }
      write();
      if (countGhosts() !== before) setFrame((f) => f + 1);
      if (!worldAsleep(world) && !world.instant) raf.current = requestAnimationFrame(tick);
      // Say on the board whether the physics frame loop is running, so a test (and a curious
      // grown-up in devtools) can see it stop once everything has come to rest.
      optsRef.current.root.current?.setAttribute("data-physics", raf.current === null ? "asleep" : "moving");
    },
    [clock, world, write, countGhosts],
  );

  const kick = useCallback(() => {
    if (world.instant) {
      finishAll(world);
      world.landings.length = 0;
      return;
    }
    if (raf.current !== null || typeof requestAnimationFrame === "undefined") return;
    if (worldAsleep(world)) return;
    raf.current = requestAnimationFrame(tick);
    optsRef.current.root.current?.setAttribute("data-physics", "moving");
  }, [world, tick]);

  useEffect(
    () => () => {
      if (raf.current !== null) cancelAnimationFrame(raf.current);
      raf.current = null;
    },
    [],
  );

  // Motion switched off mid-flight: everything jumps to its end.
  useLayoutEffect(() => {
    world.instant = !motion;
    if (!motion) {
      finishAll(world);
      world.landings.length = 0;
      write();
    }
  }, [motion, world, write]);

  /** Bring the world up to now, then apply a command there. */
  const command = useCallback(
    (fn: () => void) => {
      if (!world.instant) advanceTo(clock, now());
      fn();
      kick();
    },
    [clock, world, kick],
  );

  // ---- scene events --------------------------------------------------------
  const hopPath = useCallback(
    (e: Entity): Array<{ x: number; y: number }> => {
      const c = e.constraint;
      const b = world.bodies.get(e.id);
      if (c === undefined || c.type !== "axis" || b === undefined) return [e.pos];
      const dx = c.to.x - c.from.x;
      const dy = c.to.y - c.from.y;
      const len = Math.hypot(dx, dy) || 1;
      const proj = (p: { x: number; y: number }) => ((p.x - c.from.x) * dx + (p.y - c.from.y) * dy) / len;
      const start = proj({ x: b.x, y: b.y });
      const end = proj(e.pos);
      const dir = Math.sign(end - start);
      if (dir === 0) return [e.pos];
      const stops = scene.snaps
        .filter((s) => s.accepts.includes(e.kind))
        .map((s) => ({ p: s.pos, d: proj(s.pos) }))
        .filter((s) => (s.d - start) * dir > 1 && (end - s.d) * dir > 1)
        .sort((a, z) => (a.d - z.d) * dir)
        .map((s) => ({ x: s.p.x, y: s.p.y }));
      return [...stops, { x: e.pos.x, y: e.pos.y }];
    },
    [scene, world],
  );

  useEffect(
    () =>
      onSceneEvent(scene, (ev: SceneEvent) => {
        const e = scene.entities.get(ev.entityId);
        if (e === undefined || !world.bodies.has(ev.entityId)) return;
        if (ev.type === "pickup") {
          picked.current = true;
          command(() => follow(world, e.id, e.pos));
          return;
        }
        if (e.occupies === null) {
          command(() => flyHome(world, e.id, e.pos));
          return;
        }
        // Read where the piece IS, not where the event says: a listener may already have
        // moved it on (free play sends a tapped stone to its own side's pan).
        const carrier = leverPans(e.occupies) ? e.occupies : null;
        if (e.constraint?.type === "axis") command(() => alongLine(world, e.id, hopPath(e), { carrier })); // hop or swing stop by stop
        else command(() => drop(world, e.id, e.pos, { carrier }));
      }),
    [scene, world, command, hopPath, leverPans],
  );

  // ---- render-time reconcile ------------------------------------------------
  const sync = useCallback(() => {
    const present = scene.entities;
    for (const e of present.values()) {
      st.known.set(e.id, { id: e.id, kind: e.kind, shape: e.shape, locked: Boolean(e.data?.locked) });
    }
    const removed = [...world.bodies.values()].filter((b) => !b.ghost && !present.has(b.id));
    const added = [...present.values()].filter((e) => !world.bodies.has(e.id));
    if (removed.length > 0 || added.length > 0) {
      const rods = added.filter((e) => e.kind === "rod");
      if (removed.length >= 2 && rods.length === 1) {
        // ten ones gathered into a ten: the ones rush together, the ten appears and jumps to its zone
        const ends = removed.map(restTarget);
        const c = { x: ends.reduce((s, p) => s + p.x, 0) / ends.length, y: ends.reduce((s, p) => s + p.y, 0) / ends.length };
        for (const b of removed) ghostTo(world, b.id, c);
        const rod = rods[0];
        addBody(world, rod.id, c, half(rod), removed.map((b) => b.id));
        drop(world, rod.id, rod.pos);
        for (const e of added) if (e !== rod) addBody(world, e.id, e.pos, half(e));
      } else if (removed.length === 1 && st.known.get(removed[0].id)?.kind === "rod" && added.length >= 2) {
        // a ten broken into ones: the ones spring out of where the ten lands
        const from = restTarget(removed[0]);
        ghost(world, removed[0].id);
        const waitFor = world.bodies.has(removed[0].id) ? [removed[0].id] : [];
        added.forEach((e, i) => {
          addBody(world, e.id, from, half(e), waitFor);
          drop(world, e.id, e.pos, { delay: i * 3 });
        });
      } else {
        for (const b of removed) removeBody(world, b.id);
        for (const e of added) {
          addBody(world, e.id, e.pos, half(e));
          pop(world, e.id);
        }
      }
    }
    for (const e of present.values()) {
      const b = world.bodies.get(e.id);
      if (b === undefined) continue;
      if (b.motion.kind === "follow") {
        setAnchor(world, e.id, magnetised(scene, e));
        continue;
      }
      const end = restTarget(b);
      const onPan = leverPans(e.occupies) ? e.occupies : null;
      if (Math.abs(end.x - e.pos.x) < 0.5 && Math.abs(end.y - e.pos.y) < 0.5 && b.carrier === onPan) continue;
      // The scene moved it without an event (a zone re-arranged after a neighbour left).
      if (b.carrier !== onPan) drop(world, e.id, e.pos, { carrier: onPan });
      else if (e.constraint?.type === "axis") alongLine(world, e.id, hopPath(e), { carrier: onPan }); // hop or swing stop by stop
      else glide(world, e.id, e.pos);
    }
    if (world.instant) {
      finishAll(world);
      world.landings.length = 0;
    }
  }, [scene, world, st, hopPath, leverPans]);

  // After each render: write the current poses and run the loop if anything moves.
  useLayoutEffect(() => {
    write();
    kick();
  });

  // One binding object for the life of the board: every method is stable, so effects
  // that call them (the celebration, the keyboard lift) never re-run on a re-render.
  return useMemo<PhysicsBinding>(
    () => ({
      world,
      sync,
      pose: (id) => {
        const b = world.bodies.get(id);
        return b === undefined ? null : poseOf(world, b);
      },
      register: (id, el, art, box, z) => {
        if (el === null) els.current.delete(id);
        else els.current.set(id, { el, art, box, z, still: false });
      },
      ghosts: () => {
        const out: GhostPiece[] = [];
        for (const b of world.bodies.values()) {
          const g = b.ghost ? st.known.get(b.id) : undefined;
          if (g !== undefined) out.push(g);
        }
        return out;
      },
      get lever() {
        return st.lever === null ? null : leverView(world, st.lever);
      },
      wiggle: (id, strength) => command(() => wiggle(world, id, strength)),
      setHeld: (id, held) => command(() => setHeld(world, id, held)),
      celebrate: (ids) =>
        command(() => {
          ids.forEach((id, i) => jump(world, id, 16, 2, i * 6));
        }),
      pickedSincePress: () => picked.current,
      markPress: () => {
        picked.current = false;
      },
    }),
    [world, sync, st, command],
  );
}

function leverView(world: World, l: Lever): LeverView {
  const { left, right } = leverLoads(world, l);
  return {
    angle: (l.angle * 180) / Math.PI,
    restAngle: Math.round((leverEquilibrium(left, right) * 180) / Math.PI),
    left: panOffset(l, "left"),
    right: panOffset(l, "right"),
  };
}
