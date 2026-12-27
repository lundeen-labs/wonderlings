import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TenFrame from "../manipulatives/TenFrame";
import BalanceScale from "../manipulatives/BalanceScale";
import BaseTenBlocks from "../manipulatives/BaseTenBlocks";
import NumberLine from "../manipulatives/NumberLine";
import type { Activity } from "../core/types";
import type { Answer } from "../player/kernel";
import { artTransform, pieceShadow } from "./poseStyle";
import { buildTenFrameScene } from "../scenes/tenFrameScene";
import { sceneBounds } from "./Stage";

const tf: Activity = {
  id: "tf",
  type: "ten_frame_build",
  target: 3,
  frames: 1,
  skills: ["number_sense.count"],
  cpa: "concrete",
  promptAudio: "a",
};
const bal: Activity = {
  ...tf,
  id: "bal",
  type: "balance_equation",
  left: { left: 3, op: "+", right: 4 },
  right: 7,
  missing: "right",
} as Activity;
const bt: Activity = { ...tf, id: "bt", type: "base_ten_compose", value: 10 } as Activity;
const nl: Activity = {
  ...tf,
  id: "nl",
  type: "number_line_jump",
  start: 2,
  target: 5,
  step: 3,
} as Activity;

function node(id: string): HTMLElement {
  return screen.getAllByTestId("entity-node").find((n) => n.getAttribute("data-entity-id") === id)!;
}
function art(id: string): HTMLElement {
  return node(id).querySelector<HTMLElement>("[data-piece-art]")!;
}

/** Where the stage draws a berry resting in the first cell (read from a still board). */
async function restingTransform(): Promise<string> {
  const user = userEvent.setup();
  const { unmount } = render(<TenFrame activity={tf} reducedMotion onAnswer={vi.fn()} />);
  node("counter-0").focus();
  await user.keyboard("{Enter}{Enter}");
  const t = node("counter-0").style.transform;
  unmount();
  return t;
}

describe("physics on the stage: the scene changes at once, the drawing travels", () => {
  it("a keyboard placement animates the same drop: labels are final at once, the berry lands exactly on its cell", async () => {
    const atRest = await restingTransform();
    const user = userEvent.setup();
    render(<TenFrame activity={tf} reducedMotion={false} onAnswer={vi.fn()} />);
    const inTray = node("counter-0").style.transform;
    node("counter-0").focus();
    await user.keyboard("{Enter}{Enter}");
    // grading and the accessible labels see only the final placed state
    expect(screen.getByTestId("snap-cell-0")).toHaveAttribute("aria-label", "cell 1: filled, 1 of 1");
    expect(node("counter-0")).toHaveAccessibleDescription("banana 1, placed");
    // the drawing is still on its way (it starts from the tray, not from the cell)
    expect(node("counter-0").style.transform).not.toBe(atRest);
    expect(inTray).not.toBe(atRest);
    // ...and comes to rest exactly on the cell, with no squash or wiggle left
    await waitFor(() => expect(node("counter-0").style.transform).toBe(atRest), { timeout: 4000 });
    await waitFor(() => expect(art("counter-0").style.transform).toBe("none"), { timeout: 4000 });
    expect(node("counter-0").style.filter).toBe("drop-shadow(0 2px 2px rgba(0,0,0,.18))");
  });

  it("a pointer drag follows the hand, and the release drops the berry exactly onto the cell under it", async () => {
    const s = buildTenFrameScene(tf, "concrete");
    const b = sceneBounds(s.entities.values(), s.snaps, { x: 0, y: 0, w: 1, h: 1 });
    const at = (p: { x: number; y: number }) => ({ clientX: p.x - b.x, clientY: p.y - b.y });
    const from = at(s.entities.get("counter-0")!.pos);
    const to = at(s.snaps.find((sn) => sn.id === "cell-7")!.pos);
    // where a berry rests in cell 8: its 56 px box (the touch floor) centred on the cell
    const cell = s.snaps.find((sn) => sn.id === "cell-7")!.pos;
    const expected = `translate(${cell.x - b.x - 28}px, ${cell.y - b.y - 28}px) scale(1)`;

    render(<TenFrame activity={tf} reducedMotion={false} onAnswer={vi.fn()} />);
    const stage = screen.getByTestId("dom-mirror");
    fireEvent.pointerDown(stage, { pointerId: 7, ...from, button: 0, timeStamp: 0 });
    fireEvent.pointerMove(stage, { pointerId: 7, clientX: from.clientX + 40, clientY: from.clientY - 40, timeStamp: 16 });
    fireEvent.pointerMove(stage, { pointerId: 7, ...to, timeStamp: 32 });
    // mid-drag the berry is lifted (scaled up) and still catching up with the hand
    await waitFor(() => expect(node("counter-0").style.transform).toMatch(/scale\(1\.\d*[1-9]\d*\)$/), { timeout: 2000 }); // the lift grows over animation frames, so wait for one to run while the hand still holds it
    fireEvent.pointerUp(stage, { pointerId: 7, ...to, button: 0, timeStamp: 48 });
    expect(screen.getByTestId("snap-cell-7")).toHaveAttribute("aria-label", "cell 8: filled, 1 of 1");
    await waitFor(() => expect(node("counter-0").style.transform).toBe(expected), { timeout: 4000 });
  });

  it("reduced motion: the berry is drawn on its cell the moment it is placed", async () => {
    const atRest = await restingTransform();
    const user = userEvent.setup();
    render(<TenFrame activity={tf} reducedMotion onAnswer={vi.fn()} />);
    node("counter-0").focus();
    await user.keyboard("{Enter}{Enter}");
    expect(node("counter-0").style.transform).toBe(atRest);
    expect(art("counter-0").style.transform).toBe("none");
  });

  it("calm mode alone also skips straight to the end state", async () => {
    const atRest = await restingTransform();
    const user = userEvent.setup();
    render(<TenFrame activity={tf} reducedMotion={false} calmMode onAnswer={vi.fn()} />);
    node("counter-0").focus();
    await user.keyboard("{Enter}{Enter}");
    expect(node("counter-0").style.transform).toBe(atRest);
    expect(art("counter-0").style.transform).toBe("none");
  });

  it("the frog hops to the chosen lily pad and ends exactly on it", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const { unmount } = render(<NumberLine activity={nl} reducedMotion onAnswer={vi.fn()} cpaLevel="concrete" />);
    node("marker").focus();
    await user.keyboard("{Enter}{ArrowRight}{ArrowRight}{ArrowRight}{Enter}");
    const atFive = node("marker").style.transform;
    unmount();
    render(<NumberLine activity={nl} reducedMotion={false} onAnswer={onAnswer} cpaLevel="concrete" />);
    node("marker").focus();
    await user.keyboard("{Enter}{ArrowRight}{ArrowRight}{ArrowRight}{Enter}");
    expect(screen.getByTestId("snap-tick-5")).toHaveAttribute("aria-label", "tick 5: filled, 1 of 1");
    expect(node("marker").style.transform).not.toBe(atFive);
    await waitFor(() => expect(node("marker").style.transform).toBe(atFive), { timeout: 4000 });
    await user.click(screen.getByTestId("numberline-done"));
    expect(onAnswer).toHaveBeenLastCalledWith({ kind: "position", value: 5 });
  });
});

describe("the seesaw is a lever: the beam turns from the torque of the stones", () => {
  /** Tap-to-place weights `from`..`to - 1` from the keyboard. */
  async function place(from: number, to: number) {
    const user = userEvent.setup();
    for (let i = from; i < to; i++) {
      node(`weight-${i}`).focus();
      await user.keyboard("{Enter}{Enter}");
    }
  }
  const beam = () => screen.getByTestId("balance-beam");

  it("rests tilted toward the loaded side, levels when the pans match, and tips the other way past it", async () => {
    render(<BalanceScale activity={bal} reducedMotion onAnswer={vi.fn()} />);
    // 7 drawn stones on the left, none on the right: the left end is down, on its stop
    expect(beam()).toHaveAttribute("data-angle", "-15");
    expect(beam().getAttribute("transform")).toMatch(/^rotate\(-15\.000 /);
    await place(0, 6);
    expect(beam()).toHaveAttribute("data-angle", "-5"); // one stone short: 5 degrees
    await place(6, 7);
    expect(beam()).toHaveAttribute("data-angle", "0");
    expect(beam().getAttribute("transform")).toMatch(/^rotate\(0\.000 /);
    expect(screen.getByTestId("balance-state")).toHaveTextContent("balanced");
    await place(7, 9);
    expect(beam()).toHaveAttribute("data-angle", "10"); // two stones over: the right end goes down
  });

  it("the pans hang from the beam ends: the light pan rides up, and so do the stones and the slot on it", () => {
    const { container } = render(<BalanceScale activity={bal} reducedMotion onAnswer={vi.fn()} />);
    const right = container.querySelectorAll('[data-lever-part="pan-right"]');
    expect(right.length).toBeGreaterThanOrEqual(2); // the drawn pan and the pan's drop zone
    for (const part of right) expect(part.getAttribute("transform")).toMatch(/^translate\(-?[\d.]+ -33\.\d+\)$/);
    const left = container.querySelector('[data-lever-part="pan-left"]')!;
    expect(left.getAttribute("transform")).toMatch(/ 33\.\d+\)$/);
  });
});

describe("base ten: a ten breaks into ones and stays broken until a one is dropped back", () => {
  it("drop a ten on the empty Ones zone from the keyboard: ten ones appear, and Done still reads ten", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<BaseTenBlocks activity={bt} reducedMotion onAnswer={onAnswer} />);
    // the break target is announced, but drawn as the Ones zone (no art of its own)
    expect(screen.getByTestId("snap-break-ten")).toHaveAttribute("aria-label", "ones zone, to break a ten into ten ones: empty");
    node("rod-src-4").focus();
    await user.keyboard("{Enter}{ArrowUp}{ArrowRight}{Enter}");
    expect(screen.getByTestId("snap-ones-zone")).toHaveAttribute("aria-label", "ones zone: filled, 10 of 10");
    expect(screen.getByTestId("snap-tens-zone")).toHaveAttribute("aria-label", "tens zone: empty");
    const ids = () => screen.getAllByTestId("entity-node").map((n) => n.getAttribute("data-entity-id"));
    expect(ids()).not.toContain("rod-src-4");
    expect(ids().filter((id) => id?.startsWith("unit-split-"))).toHaveLength(10);
    // a later move does not glue them back together
    node("rod-src-0").focus();
    await user.keyboard("{Enter}{Enter}");
    expect(screen.getByTestId("snap-ones-zone")).toHaveAttribute("aria-label", "ones zone: filled, 10 of 10");
    await user.click(screen.getByTestId("baseten-done"));
    expect(onAnswer).toHaveBeenLastCalledWith({ kind: "compose", tens: 2, ones: 0 });
  });
});

describe("pose → CSS", () => {
  it("a resting pose draws exactly the still layout (no transform on the art, the flat shadow)", () => {
    const rest = { x: 0, y: 0, angle: 0, scaleX: 1, scaleY: 1, stretch: 0, stretchDir: 0, lift: 0, hidden: false, ghost: false };
    expect(artTransform(rest)).toBe("none");
    expect(pieceShadow(rest)).toBe("drop-shadow(0 2px 2px rgba(0,0,0,.18))");
    expect(artTransform({ ...rest, scaleX: 1.2, scaleY: 0.8 })).toContain("scale(1.2000, 0.8000)");
    expect(pieceShadow({ ...rest, lift: 1 })).toBe("drop-shadow(0 10.00px 8.00px rgba(0,0,0,0.280))");
  });
});
