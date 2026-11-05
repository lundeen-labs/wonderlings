import { describe, it, expect } from "vitest";
import { DT, GRAVITY, STEP_HZ, launchVelocity, apexY } from "./ballistic";
import { MAX_TILT, createLever, leverEquilibrium, panOffset, stepLever } from "./lever";
import { advanceTo, at, createClock, stepsAt, MAX_CATCH_UP_STEPS } from "./clock";
import {
  addBody,
  addLever,
  createWorld,
  drop,
  finishAll,
  flyHome,
  follow,
  ghostTo,
  hopAlong,
  jump,
  leverLoads,
  poseOf,
  setAnchor,
  stepWorld,
  swingAlong,
  wiggle,
  worldAsleep,
  type Bounds,
  type World,
} from "./world";

const BOARD: Bounds = { x: 0, y: 0, w: 600, h: 400 };
const HALF = { w: 20, h: 20 };

/** Step a world until it sleeps (or a cap), recording each step's body positions. */
function runUntilAsleep(world: World, id: string, cap = STEP_HZ * 6): Array<{ x: number; y: number }> {
  const path: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < cap && !worldAsleep(world); i++) {
    stepWorld(world);
    const b = world.bodies.get(id);
    if (b) path.push({ x: b.x, y: b.y });
  }
  return path;
}

describe("ballistic launch", () => {
  it("lands exactly on the target at exactly the chosen step under the fixed-step integrator", () => {
    const from = { x: 40, y: 300 };
    const to = { x: 410, y: 120 };
    for (const n of [12, 29, 66]) {
      const v = launchVelocity(from, to, n);
      let { x, y } = from;
      let vy = v.y;
      for (let k = 0; k < n; k++) {
        vy += GRAVITY * DT;
        x += v.x * DT;
        y += vy * DT;
      }
      expect(x).toBeCloseTo(to.x, 9);
      expect(y).toBeCloseTo(to.y, 9);
      expect(apexY(from, v, n)).toBeLessThanOrEqual(Math.min(from.y, to.y) + 1e-9);
    }
  });
});

describe("clock: fixed 120 Hz steps, frame-rate independent", () => {
  /** One scripted play: drag a piece, fling it, drop it into a slot, tap it, hop a frog, load a lever. */
  function play(fps: number): string[] {
    const world = createWorld({ bounds: BOARD });
    addBody(world, "berry", { x: 80, y: 330 }, HALF);
    addBody(world, "frog", { x: 60, y: 60 }, HALF);
    const lever = createLever({ id: "seesaw", pivot: { x: 300, y: 200 }, arm: 130, left: { snapId: "L", fixed: 2 }, right: { snapId: "R", fixed: 0 } });
    addLever(world, lever);
    addBody(world, "stone", { x: 500, y: 350 }, HALF);
    const clock = createClock(world, 1000);
    type Input = [number, () => void];
    const script: Input[] = [
      [1000, () => follow(world, "berry", { x: 80, y: 330 })],
      ...Array.from({ length: 20 }, (_, i): Input => [
        1000 + 7 + i * 13,
        () => setAnchor(world, "berry", { x: 80 + i * 18, y: 330 - i * 11 }),
      ]),
      [1290, () => drop(world, "berry", { x: 300, y: 110 })],
      [1700, () => wiggle(world, "berry", 5)],
      [1100, () => hopAlong(world, "frog", [{ x: 104, y: 60 }, { x: 148, y: 60 }, { x: 192, y: 60 }])],
      [1150, () => drop(world, "stone", { x: 430, y: 240 }, { carrier: "R" })],
    ];
    const inputs = script.sort((a, b) => a[0] - b[0]);
    const trace: string[] = [];
    const rec = (w: World) => {
      const parts = [...w.bodies.values()].map((b) => `${b.id}:${b.x},${b.y},${b.angle},${b.squash},${b.stretch}`);
      trace.push(`${w.steps}|${parts.join("|")}|${w.levers[0].angle}`);
    };
    let input = 0;
    for (let frame = 0; ; frame++) {
      const t = 1000 + (frame * 1000) / fps;
      while (input < inputs.length && inputs[input][0] <= t) {
        advanceTo(clock, inputs[input][0], rec);
        inputs[input][1]();
        input++;
      }
      advanceTo(clock, Math.min(t, 5000), rec);
      if (t >= 5000) break;
    }
    return trace;
  }

  it("the same input sequence gives the identical trajectory at 30, 60 and 144 frames a second", () => {
    const at30 = play(30);
    const at60 = play(60);
    const at144 = play(144);
    expect(at30.length).toBeGreaterThan(400);
    expect(at60).toEqual(at30);
    expect(at144).toEqual(at30);
  });

  it("counts whole steps from its origin and skips a long stall to the end state", () => {
    const world = createWorld({ bounds: BOARD });
    addBody(world, "p", { x: 50, y: 50 }, HALF);
    const clock = createClock(world, 200);
    expect(stepsAt(clock, 200 + 1000 / 120)).toBe(1);
    expect(stepsAt(clock, 200 + 999)).toBe(119);
    at(clock, 210, () => drop(world, "p", { x: 300, y: 300 }));
    // a five-second background-tab stall: no five seconds of steps, just the end state
    expect(advanceTo(clock, 5210)).toBe(0);
    expect(5210 - 200).toBeGreaterThan((MAX_CATCH_UP_STEPS * 1000) / 120);
    const b = world.bodies.get("p")!;
    expect([b.x, b.y]).toEqual([300, 300]);
    expect(worldAsleep(world)).toBe(true);
  });
});

describe("drop: gravity into the slot, exactly one bounce, settles exactly on the slot", () => {
  for (const [label, from] of [
    ["released right over it", { x: 302, y: 104 }],
    ["tapped from the tray below", { x: 60, y: 340 }],
    ["released below it", { x: 320, y: 200 }],
  ] as const) {
    it(label, () => {
      const world = createWorld({ bounds: BOARD });
      addBody(world, "p", from, HALF);
      const slot = { x: 300, y: 100 };
      drop(world, "p", slot);
      const path = runUntilAsleep(world, "p");
      const b = world.bodies.get("p")!;
      expect(b.x).toBe(slot.x);
      expect(b.y).toBe(slot.y);
      expect(b.motion.kind).toBe("rest");
      expect(worldAsleep(world)).toBe(true);
      // landings: arriving exactly on the slot's height from above
      let landings = 0;
      for (let i = 1; i < path.length; i++) if (path[i].y === slot.y && path[i - 1].y < slot.y) landings++;
      expect(landings).toBe(2); // the landing and ONE bounce
      // the bounce is visible: it rises at least 6 px between the two landings
      const first = path.findIndex((p, i) => i > 0 && p.y === slot.y && path[i - 1].y < slot.y);
      const between = path.slice(first + 1);
      expect(slot.y - Math.min(...between.map((p) => p.y))).toBeGreaterThan(6);
      // after the first landing it never sinks below the slot
      for (const p of between) expect(p.y).toBeLessThanOrEqual(slot.y);
    });
  }

  it("squashes on landing and then sleeps with no squash left", () => {
    const world = createWorld({ bounds: BOARD });
    addBody(world, "p", { x: 60, y: 340 }, HALF);
    drop(world, "p", { x: 300, y: 100 });
    let maxSquash = 0;
    for (let i = 0; i < STEP_HZ * 4; i++) {
      stepWorld(world);
      maxSquash = Math.max(maxSquash, world.bodies.get("p")!.squash);
    }
    expect(maxSquash).toBeGreaterThan(0.08);
    expect(world.bodies.get("p")!.squash).toBe(0);
    expect(worldAsleep(world)).toBe(true);
  });
});

describe("drag: no tunnelling and never off the board, however fast the pointer", () => {
  it("a pointer flung far past the board in one move keeps the piece on the board, and the drop still lands exactly", () => {
    const world = createWorld({ bounds: BOARD });
    addBody(world, "p", { x: 100, y: 300 }, HALF);
    follow(world, "p", { x: 100, y: 300 });
    const inBoard = () => {
      const b = world.bodies.get("p")!;
      expect(b.x).toBeGreaterThanOrEqual(BOARD.x + HALF.w);
      expect(b.x).toBeLessThanOrEqual(BOARD.x + BOARD.w - HALF.w);
      expect(b.y).toBeGreaterThanOrEqual(BOARD.y + HALF.h);
      expect(b.y).toBeLessThanOrEqual(BOARD.y + BOARD.h - HALF.h);
    };
    // 20,000 px in one pointer event (≈1.2 million px/s), then back across, then off the top
    for (const anchor of [{ x: 20_100, y: 300 }, { x: -9_000, y: -9_000 }, { x: 300, y: -50_000 }, { x: 590, y: 5 }]) {
      setAnchor(world, "p", anchor);
      for (let i = 0; i < 30; i++) {
        stepWorld(world);
        inBoard();
      }
    }
    const slot = { x: 300, y: 380 - HALF.h };
    drop(world, "p", slot);
    for (let i = 0; i < STEP_HZ * 4; i++) {
      stepWorld(world);
      inBoard();
    }
    const b = world.bodies.get("p")!;
    expect([b.x, b.y]).toEqual([slot.x, slot.y]);
  });

  it("a drop into a top-row slot falls into it from just above, and its arc stays on the board", () => {
    const world = createWorld({ bounds: BOARD });
    addBody(world, "p", { x: 500, y: 380 }, HALF);
    const slot = { x: 40, y: 60 };
    drop(world, "p", slot);
    const path = runUntilAsleep(world, "p");
    for (const p of path) expect(p.y).toBeGreaterThanOrEqual(HALF.h);
    expect(Math.min(...path.map((p) => p.y))).toBeLessThan(slot.y); // came over the top
    const landing = path.findIndex((p) => p.y === slot.y);
    expect(path[landing - 1].y).toBeLessThan(slot.y); // falling into it, not rising
    expect(path.at(-1)).toEqual(slot);
  });

  it("a drop into a slot on the board's top edge moves continuously all the way in (no snap at touchdown)", () => {
    const world = createWorld({ bounds: BOARD });
    addBody(world, "p", { x: 20, y: 380 }, HALF);
    const slot = { x: 580, y: HALF.h };
    drop(world, "p", slot);
    const path = runUntilAsleep(world, "p");
    for (const p of path) expect(p.y).toBeGreaterThanOrEqual(HALF.h);
    // The board edge cuts the arc; the flight re-aims from there, so the landing step moves
    // the piece about as far vertically as the steps before it, never a snap onto the slot
    // (before the re-aim, this landing step jumped 19 px).
    const landing = path.findIndex((p) => p.x === slot.x && p.y === slot.y);
    expect(Math.abs(path[landing].y - path[landing - 1].y)).toBeLessThan(1);
    expect(path.at(-1)).toEqual(slot);
  });

  it("stretches along its speed and leans into the drag, then relaxes when dropped", () => {
    const world = createWorld({ bounds: BOARD });
    addBody(world, "p", { x: 100, y: 200 }, HALF);
    follow(world, "p", { x: 100, y: 200 });
    setAnchor(world, "p", { x: 400, y: 200 });
    let maxStretch = 0;
    let maxLean = 0;
    for (let i = 0; i < 20; i++) {
      stepWorld(world);
      const b = world.bodies.get("p")!;
      maxStretch = Math.max(maxStretch, b.stretch);
      maxLean = Math.max(maxLean, b.angle);
    }
    expect(maxStretch).toBeGreaterThan(0.05);
    expect(maxLean).toBeGreaterThan(0.02);
    expect(poseOf(world, world.bodies.get("p")!).lift).toBeGreaterThan(0.9);
    drop(world, "p", { x: 400, y: 200 });
    runUntilAsleep(world, "p");
    const b = world.bodies.get("p")!;
    expect([b.stretch, b.angle, b.lift]).toEqual([0, 0, 0]);
  });
});

describe("flight home: back to the tray on a spring arc", () => {
  it("rises above both ends on the way and settles exactly on its tray spot", () => {
    const world = createWorld({ bounds: BOARD });
    addBody(world, "p", { x: 300, y: 120 }, HALF);
    flyHome(world, "p", { x: 80, y: 340 });
    const path = runUntilAsleep(world, "p");
    expect(Math.min(...path.map((p) => p.y))).toBeLessThan(120);
    expect(path.at(-1)).toEqual({ x: 80, y: 340 });
  });
});

describe("frog hop: one ballistic arc per tick, landing on each", () => {
  it("lands exactly on every tick in turn with a squash, arcing up between them", () => {
    const world = createWorld({ bounds: BOARD });
    const ticks = [76, 120, 164, 208].map((x) => ({ x, y: 90 }));
    addBody(world, "frog", { x: 32, y: 90 }, HALF);
    hopAlong(world, "frog", ticks);
    const landed: Array<{ x: number; y: number }> = [];
    let peak = 0;
    let squash = 0;
    for (let i = 0; i < STEP_HZ * 5 && !worldAsleep(world); i++) {
      const before = world.bodies.get("frog")!.motion;
      const target = before.kind === "flight" ? { x: before.tx, y: before.ty } : null;
      stepWorld(world);
      const b = world.bodies.get("frog")!;
      peak = Math.max(peak, 90 - b.y);
      squash = Math.max(squash, b.squash);
      if (target !== null && b.motion !== before) landed.push({ x: b.x, y: b.y });
    }
    expect(landed).toEqual(ticks);
    expect(peak).toBeGreaterThan(15);
    expect(squash).toBeGreaterThan(0.05);
    const b = world.bodies.get("frog")!;
    expect([b.x, b.y]).toEqual([208, 90]);
  });
});

describe("Beaker's swing: knot to knot below the vine, landing level on each", () => { // the vine swing
  it("dips below the vine between knots, leans into the swing, and rests exactly on the last knot", () => { // the main path
    const world = createWorld({ bounds: BOARD }); // a moving world
    const knots = [80, 130, 180].map((x) => ({ x, y: 90 })); // three knots along a vine at y = 90
    addBody(world, "beaker", { x: 30, y: 90 }, HALF); // Beaker on the first knot
    swingAlong(world, "beaker", knots); // swing to the third knot
    const reached: Array<{ x: number; y: number }> = []; // where each swing ended
    let dip = 0; // the deepest point below the vine
    let lean = 0; // the biggest tilt
    for (let i = 0; i < STEP_HZ * 5 && !worldAsleep(world); i++) { // run until he settles
      const before = world.bodies.get("beaker")!.motion; // the swing in progress
      stepWorld(world); // one step
      const b = world.bodies.get("beaker")!; // Beaker now
      dip = Math.max(dip, b.y - 90); // below the vine is +y
      lean = Math.max(lean, Math.abs(b.angle)); // how far he tilts
      if (before.kind === "swing" && b.motion !== before) reached.push({ x: b.x, y: b.y }); // a knot reached
    }
    expect(reached).toEqual(knots); // every knot in turn, exactly
    expect(dip).toBeGreaterThan(10); // a real pendulum dip, not a slide along the line
    expect(lean).toBeGreaterThan(0.2); // he visibly leans into each swing
    const b = world.bodies.get("beaker")!; // at rest
    expect([b.x, b.y, b.angle]).toEqual([180, 90, 0]); // on the last knot, level
  });

  it("a short nudge onto a knot barely dips", () => { // a drag released next to a knot
    const world = createWorld({ bounds: BOARD }); // a moving world
    addBody(world, "beaker", { x: 76, y: 90 }, HALF); // just short of the knot
    swingAlong(world, "beaker", [{ x: 80, y: 90 }]); // settle onto it
    const path = runUntilAsleep(world, "beaker"); // every step
    expect(Math.max(...path.map((p) => p.y - 90))).toBeLessThanOrEqual(1.5); // 4 px away dips at most 1.4 px
    expect(path.at(-1)).toEqual({ x: 80, y: 90 }); // on the knot
  });

  it("under reduced motion he is on the last knot at once", () => { // no animation
    const world = createWorld({ bounds: BOARD, instant: true }); // the still world
    addBody(world, "beaker", { x: 30, y: 90 }, HALF); // on the first knot
    swingAlong(world, "beaker", [{ x: 80, y: 90 }, { x: 130, y: 90 }]); // two knots on
    const b = world.bodies.get("beaker")!; // straight away
    expect([b.x, b.y, b.angle]).toEqual([130, 90, 0]); // already there, level
  });
});

describe("lever: the seesaw tilts from real torque, wobbles and settles", () => {
  function settle(left: number, right: number, startAngle: number) {
    const lever = createLever({ id: "l", pivot: { x: 0, y: 0 }, arm: 130, left: { snapId: null, fixed: 0 }, right: { snapId: null, fixed: 0 } });
    lever.angle = startAngle;
    lever.asleep = false;
    const angles: number[] = [];
    for (let i = 0; i < STEP_HZ * 8 && stepLever(lever, left, right); i++) angles.push(lever.angle);
    return { lever, angles };
  }

  it("equal torques settle exactly level, after a wobble", () => {
    const { lever, angles } = settle(3, 3, (10 * Math.PI) / 180);
    expect(lever.asleep).toBe(true);
    expect(lever.angle).toBe(0);
    // it overshoots level at least once on the way (a real wobble, not an ease)
    expect(Math.min(...angles)).toBeLessThan(-0.01);
  });

  it("unequal torques tilt toward the heavier side and settle where the torques cancel", () => {
    const right = settle(2, 3, 0);
    expect(right.lever.angle).toBeGreaterThan(0); // clockwise: the right end goes down
    expect(right.lever.angle).toBeCloseTo(leverEquilibrium(2, 3), 6);
    expect((right.lever.angle * 180) / Math.PI).toBeCloseTo(5, 1);
    const left = settle(5, 3, 0);
    expect(left.lever.angle).toBeLessThan(0);
    expect((left.lever.angle * 180) / Math.PI).toBeCloseTo(-10, 0);
  });

  it("a big difference rests on the end stop and never passes it", () => {
    const { lever, angles } = settle(0, 9, 0);
    for (const a of angles) expect(a).toBeLessThanOrEqual(MAX_TILT);
    expect(lever.angle).toBe(MAX_TILT);
  });

  it("a beam pressed onto its end stop by any load falls asleep there (the frame loop can stop)", () => {
    for (const diff of [4, 5, 7, 10]) {
      const { lever } = settle(0, diff, 0);
      expect(lever.asleep).toBe(true);
      expect(lever.angle).toBe(MAX_TILT);
      expect(lever.speed).toBe(0);
    }
  });

  it("the pans hang from the beam ends: the heavy pan drops, the light pan rises", () => {
    const lever = createLever({ id: "l", pivot: { x: 0, y: 0 }, arm: 130, left: { snapId: null, fixed: 0 }, right: { snapId: null, fixed: 1 } });
    expect(panOffset(lever, "right").y).toBeGreaterThan(10);
    expect(panOffset(lever, "left").y).toBeLessThan(-10);
  });

  it("stones count only once they land on the pan, and they ride the pan down", () => {
    const world = createWorld({ bounds: BOARD });
    const lever = createLever({ id: "l", pivot: { x: 300, y: 150 }, arm: 130, left: { snapId: "L", fixed: 1 }, right: { snapId: "R", fixed: 0 } });
    addLever(world, lever);
    addBody(world, "s", { x: 430, y: 350 }, HALF);
    expect(lever.angle).toBeLessThan(0);
    drop(world, "s", { x: 430, y: 190 }, { carrier: "R" });
    expect(leverLoads(world, lever)).toEqual({ left: 1, right: 0 }); // still in the air
    for (let i = 0; i < STEP_HZ * 8 && !worldAsleep(world); i++) stepWorld(world);
    expect(leverLoads(world, lever)).toEqual({ left: 1, right: 1 });
    expect(lever.angle).toBe(0);
    const pose = poseOf(world, world.bodies.get("s")!);
    expect([pose.x, pose.y]).toEqual([430, 190]);
  });
});

describe("base-ten bundle: ten ones gather into a ten, which then jumps to its zone", () => {
  it("the ten stays hidden until its ten ghost ones have gathered, then lands exactly", () => {
    const world = createWorld({ bounds: BOARD });
    const ones = Array.from({ length: 10 }, (_, i) => `u${i}`);
    ones.forEach((id, i) => addBody(world, id, { x: 400 + (i % 3) * 24, y: 300 - Math.floor(i / 3) * 24 }, { w: 11, h: 11 }));
    const centre = { x: 424, y: 264 };
    for (const id of ones) ghostTo(world, id, centre);
    addBody(world, "ten", centre, { w: 11, h: 110 }, ones);
    drop(world, "ten", { x: 120, y: 200 });
    expect(poseOf(world, world.bodies.get("ten")!).hidden).toBe(true);
    let revealedAt = -1;
    for (let i = 0; i < STEP_HZ * 6 && !worldAsleep(world); i++) {
      stepWorld(world);
      if (revealedAt < 0 && !poseOf(world, world.bodies.get("ten")!).hidden) revealedAt = i;
    }
    expect(revealedAt).toBeGreaterThan(3);
    for (const id of ones) expect(world.bodies.has(id)).toBe(false);
    const ten = world.bodies.get("ten")!;
    expect([ten.x, ten.y]).toEqual([120, 200]);
  });
});

describe("tap wiggle", () => {
  it("is a damped wobble on rotation that dies out to exactly zero", () => {
    const world = createWorld({ bounds: BOARD });
    addBody(world, "p", { x: 100, y: 100 }, HALF);
    wiggle(world, "p", 5);
    const angles: number[] = [];
    for (let i = 0; i < STEP_HZ * 4 && !worldAsleep(world); i++) {
      stepWorld(world);
      angles.push(world.bodies.get("p")!.angle);
    }
    expect(Math.max(...angles)).toBeGreaterThan(0.15);
    expect(Math.min(...angles)).toBeLessThan(-0.05); // swings back past upright
    expect(world.bodies.get("p")!.angle).toBe(0);
    expect(worldAsleep(world)).toBe(true);
  });
});

describe("reduced motion and calm mode: every motion jumps straight to its end state", () => {
  it("no step is needed: drop, home, hop, ghosts and the lever are at their ends at once", () => {
    const world = createWorld({ bounds: BOARD, instant: true });
    const lever = createLever({ id: "l", pivot: { x: 300, y: 150 }, arm: 130, left: { snapId: "L", fixed: 2 }, right: { snapId: "R", fixed: 0 } });
    addLever(world, lever);
    addBody(world, "a", { x: 50, y: 350 }, HALF);
    addBody(world, "b", { x: 300, y: 100 }, HALF);
    addBody(world, "frog", { x: 32, y: 90 }, HALF);
    addBody(world, "s1", { x: 450, y: 350 }, HALF);
    addBody(world, "s2", { x: 480, y: 350 }, HALF);
    drop(world, "a", { x: 200, y: 120 });
    flyHome(world, "b", { x: 90, y: 340 });
    hopAlong(world, "frog", [{ x: 76, y: 90 }, { x: 120, y: 90 }]);
    drop(world, "s1", { x: 430, y: 190 }, { carrier: "R" });
    drop(world, "s2", { x: 440, y: 190 }, { carrier: "R" });
    follow(world, "a", { x: 10, y: 10 });
    setAnchor(world, "a", { x: 250, y: 250 });
    wiggle(world, "b");
    jump(world, "b", 20);
    finishAll(world);
    expect([world.bodies.get("a")!.x, world.bodies.get("a")!.y]).toEqual([250, 250]);
    expect([world.bodies.get("b")!.x, world.bodies.get("b")!.y]).toEqual([90, 340]);
    expect(world.bodies.get("b")!.angle).toBe(0);
    expect([world.bodies.get("frog")!.x, world.bodies.get("frog")!.y]).toEqual([120, 90]);
    expect(lever.angle).toBe(0); // two stones each side: level, with no swing
    expect(world.steps).toBe(0);
  });
});
