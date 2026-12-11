import { describe, it, expect } from "vitest";
import { endDrag, beginDrag, dragTo, moveEntityToSnap, onSceneEvent, tapEntity, type Scene } from "../interaction/scene";
import { ONES_ZONE, TENS_ZONE } from "../scenes/baseTenScene";
import {
  LEFT_PAN,
  RIGHT_PAN,
  SANDBOX_ACTIVITIES,
  SANDBOX_BOARDS,
  STONES_PER_SIDE,
  baseTenCounts,
  buildSandboxScene,
  onesTrayHomes,
  panCounts,
  redirectTapToHomePan,
  regroupAndRefill,
  sandboxCaption,
} from "./boards";

function ids(scene: Scene, prefix: string): string[] {
  return [...scene.entities.keys()].filter((id) => id.startsWith(prefix));
}

describe("sandbox boards", () => {
  it("offers the five spatial manipulatives, each with a skill-less activity", () => {
    expect(SANDBOX_BOARDS.map((b) => b.kind)).toEqual(["ten_frame", "make_ten", "base_ten", "number_line", "balance"]);
    for (const b of SANDBOX_BOARDS) {
      expect(SANDBOX_ACTIVITIES[b.kind].skills).toEqual([]);
      expect(buildSandboxScene(b.kind).entities.size).toBeGreaterThan(0);
    }
  });

  it("berry baskets: two baskets of ten and twenty berries; the caption counts each basket", () => {
    const s = buildSandboxScene("ten_frame");
    expect(s.snaps).toHaveLength(20);
    expect(ids(s, "counter-")).toHaveLength(20);
    expect(sandboxCaption("ten_frame", s)).toBe("The baskets are empty. Put in some berries!");
    tapEntity(s, "counter-0");
    expect(sandboxCaption("ten_frame", s)).toBe("1 berry in the basket");
    for (let i = 1; i < 7; i++) tapEntity(s, `counter-${i}`);
    expect(sandboxCaption("ten_frame", s)).toBe("7 berries in the basket");
    for (let i = 7; i < 13; i++) tapEntity(s, `counter-${i}`);
    expect(sandboxCaption("ten_frame", s)).toBe("10 and 3 is 13 berries in the baskets");
  });

  it("berry baskets: berries only in the bottom basket are named as such", () => {
    const s = buildSandboxScene("ten_frame");
    moveEntityToSnap(s, "counter-0", "cell-12");
    moveEntityToSnap(s, "counter-1", "cell-15");
    expect(sandboxCaption("ten_frame", s)).toBe("2 berries in the bottom basket");
  });

  it("make ten: one basket; the caption says how many more make 10", () => {
    const s = buildSandboxScene("make_ten");
    expect(s.snaps).toHaveLength(10);
    expect(sandboxCaption("make_ten", s)).toBe("0 berries in the basket. 10 more make 10.");
    for (let i = 0; i < 6; i++) tapEntity(s, `counter-${i}`);
    expect(sandboxCaption("make_ten", s)).toBe("6 berries in the basket. 4 more make 10.");
    for (let i = 6; i < 10; i++) tapEntity(s, `counter-${i}`);
    expect(sandboxCaption("make_ten", s)).toBe("10 berries: the basket is full. That makes 10!");
  });

  it("towers and blocks: 2 tens and 3 ones is 23", () => {
    const s = buildSandboxScene("base_ten");
    expect(sandboxCaption("base_ten", s)).toBe("No blocks yet. Put towers in Tens and blocks in Ones.");
    tapEntity(s, "rod-src-0");
    tapEntity(s, "rod-src-1");
    for (let i = 0; i < 3; i++) tapEntity(s, `unit-src-${i}`);
    expect(baseTenCounts(s)).toEqual({ tens: 2, ones: 3 });
    expect(sandboxCaption("base_ten", s)).toBe("2 tens and 3 ones is 23");
    tapEntity(s, "unit-src-1"); // a placed block goes home
    tapEntity(s, "unit-src-2");
    tapEntity(s, "rod-src-1");
    expect(sandboxCaption("base_ten", s)).toBe("1 ten and 1 one is 11");
  });

  it("towers and blocks: ten ones join into a ten and the tray refills, so building never runs dry", () => {
    const s = buildSandboxScene("base_ten");
    const homes = onesTrayHomes(s);
    expect(homes).toHaveLength(10);
    for (let i = 0; i < 10; i++) tapEntity(s, `unit-src-${i}`);
    expect(regroupAndRefill(s, homes, 0)).toBe(true);
    expect(baseTenCounts(s)).toEqual({ tens: 1, ones: 0 });
    expect(sandboxCaption("base_ten", s)).toBe("1 ten and 0 ones is 10");
    const fresh = ids(s, "unit-free-0-");
    expect(fresh).toHaveLength(10);
    expect(fresh.map((id) => s.entities.get(id)!.pos)).toEqual(homes);
    // the fresh ones play like any other: tap one in, tap it home
    tapEntity(s, fresh[0]);
    expect(s.snaps.find((z) => z.id === ONES_ZONE)!.occupants).toEqual([fresh[0]]);
    tapEntity(s, fresh[0]);
    expect(s.entities.get(fresh[0])!.pos).toEqual(homes[0]);
    // no regroup when the Ones zone is not full
    expect(regroupAndRefill(s, homes, 1)).toBe(false);
    expect(s.snaps.find((z) => z.id === TENS_ZONE)!.occupants).toHaveLength(1);
  });

  it("towers and blocks: with ten towers already in Tens, ten more ones stay as ones (never a ten stranded in Ones)", () => {
    const s = buildSandboxScene("base_ten");
    const homes = onesTrayHomes(s);
    for (let i = 0; i < 9; i++) tapEntity(s, `rod-src-${i}`);
    for (let i = 0; i < 10; i++) tapEntity(s, `unit-src-${i}`);
    expect(regroupAndRefill(s, homes, 0)).toBe(true);
    expect(sandboxCaption("base_ten", s)).toBe("10 tens and 0 ones is 100");
    for (let i = 0; i < 10; i++) tapEntity(s, `unit-free-0-${i}`);
    // the Tens zone is full: no regroup, no refill, the ten ones stay where the child put them
    expect(regroupAndRefill(s, homes, 1)).toBe(false);
    expect(ids(s, "unit-free-1-")).toHaveLength(0);
    const ones = s.snaps.find((z) => z.id === ONES_ZONE)!.occupants;
    expect(ones.every((id) => s.entities.get(id)!.kind === "unit")).toBe(true);
    expect(baseTenCounts(s)).toEqual({ tens: 10, ones: 10 });
    expect(sandboxCaption("base_ten", s)).toBe("10 tens and 10 ones is 110");
  });

  it("number log: 0 to 20; the caption names the pad the marker is on", () => {
    const s = buildSandboxScene("number_line");
    expect(s.snaps).toHaveLength(21);
    expect(sandboxCaption("number_line", s)).toBe("The marker is on 0");
    moveEntityToSnap(s, "marker", "tick-12");
    expect(sandboxCaption("number_line", s)).toBe("The marker is on 12");
    beginDrag(s, "marker");
    dragTo(s, "marker", s.snaps.find((t) => t.id === "tick-20")!.pos);
    endDrag(s, "marker");
    expect(sandboxCaption("number_line", s)).toBe("The marker is on 20");
  });

  it("seesaw: two empty pans, ten stones under each; left 8, right 8: balanced", () => {
    const s = buildSandboxScene("balance");
    expect(s.snaps.map((p) => p.id)).toEqual([LEFT_PAN, RIGHT_PAN]);
    expect(ids(s, "stone-left-")).toHaveLength(STONES_PER_SIDE);
    expect(ids(s, "stone-right-")).toHaveLength(STONES_PER_SIDE);
    expect(sandboxCaption("balance", s)).toBe("left 0, right 0: balanced");
    for (let i = 0; i < 3; i++) moveEntityToSnap(s, `stone-left-${i}`, LEFT_PAN);
    for (let i = 0; i < 5; i++) moveEntityToSnap(s, `stone-right-${i}`, RIGHT_PAN);
    expect(sandboxCaption("balance", s)).toBe("left 3, right 5: the right side is heavier");
    for (let i = 3; i < 8; i++) moveEntityToSnap(s, `stone-left-${i}`, LEFT_PAN);
    expect(sandboxCaption("balance", s)).toBe("left 8, right 5: the left side is heavier");
    for (let i = 5; i < 8; i++) moveEntityToSnap(s, `stone-right-${i}`, RIGHT_PAN);
    expect(panCounts(s)).toEqual({ left: 8, right: 8 });
    expect(sandboxCaption("balance", s)).toBe("left 8, right 8: balanced");
  });

  it("seesaw: a tapped stone lands on its own side's pan (tap-to-place would fill left first)", () => {
    const s = buildSandboxScene("balance");
    onSceneEvent(s, (ev) => redirectTapToHomePan(s, ev));
    tapEntity(s, "stone-right-0");
    tapEntity(s, "stone-left-0");
    expect(panCounts(s)).toEqual({ left: 1, right: 1 });
    expect(s.entities.get("stone-right-0")!.occupies).toBe(RIGHT_PAN);
    // a drag to the other side is respected
    moveEntityToSnap(s, "stone-right-1", LEFT_PAN);
    expect(panCounts(s)).toEqual({ left: 2, right: 1 });
  });
});
