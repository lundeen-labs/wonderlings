import { describe, it, expect, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TenFrame from "../manipulatives/TenFrame";
import BaseTenBlocks from "../manipulatives/BaseTenBlocks";
import MakeTen from "../manipulatives/MakeTen";
import NumberLine, { hopArcs, markerTick } from "../manipulatives/NumberLine";
import { buildNumberLineScene } from "../scenes/numberLineScene";
import { AXIS_Y, canvasSize as numberLineCanvas, tickX } from "../manipulatives/numberLineLayout";
import BalanceScale from "../manipulatives/BalanceScale";
import type { Activity } from "../core/types";
import type { Answer } from "../player/kernel";
import { beginDrag, dragTo, type SceneEvent } from "../interaction/scene";
import { buildTenFrameScene } from "../scenes/tenFrameScene";
import { demoMove, highlightedSnapIds, sceneBounds } from "./Stage";
import { PALETTE } from "./palette";

const tf: Activity = {
  id: "tf",
  type: "ten_frame_build",
  target: 3,
  frames: 1,
  skills: ["number_sense.count"],
  cpa: "concrete",
  promptAudio: "a",
};

/** happy-dom lays nothing out, so the stage scale stays 1 and its origin is (0,0):
 *  client coords = scene coords − the fitted bounds' origin. */
function clientOf(pos: { x: number; y: number }) {
  const s = buildTenFrameScene(tf, "concrete");
  const b = sceneBounds(s.entities.values(), s.snaps, { x: 0, y: 0, w: 1, h: 1 });
  return { clientX: pos.x - b.x, clientY: pos.y - b.y };
}

function counter(i: number) {
  return screen.getAllByTestId("entity-node").find((n) => n.getAttribute("data-entity-id") === `counter-${i}`)!;
}

describe("Stage — the unified play surface", () => {
  it("one layer: every piece is a real focusable button drawn as a berry; no canvas swallows input", () => {
    render(<TenFrame activity={tf} reducedMotion onAnswer={vi.fn()} />);
    expect(screen.queryByTestId("pixi-canvas")).not.toBeInTheDocument();
    const nodes = screen.getAllByTestId("entity-node");
    expect(nodes).toHaveLength(10);
    for (const n of nodes) expect(n.tagName).toBe("BUTTON");
    expect(nodes[0].querySelector("svg")).not.toBeNull();
  });

  it("a pointer TAP on a free berry hops it into the first empty cell, in reading order", () => {
    const events: SceneEvent[] = [];
    render(<TenFrame activity={tf} reducedMotion onAnswer={vi.fn()} onSceneEvent={(e) => events.push(e)} />);
    const stage = screen.getByTestId("dom-mirror");
    const s = buildTenFrameScene(tf, "concrete");
    const at = clientOf(s.entities.get("counter-4")!.pos);
    fireEvent.pointerDown(stage, { pointerId: 1, ...at, button: 0, timeStamp: 0 });
    fireEvent.pointerUp(stage, { pointerId: 1, ...at, button: 0, timeStamp: 60 });
    expect(screen.getByTestId("snap-cell-0")).toHaveAttribute("aria-label", "cell 1: filled, 1 of 1");
    expect(events.at(-1)).toMatchObject({ type: "drop", entityId: "counter-4", snapId: "cell-0", via: "tap" });
  });

  it("a pointer DRAG carries a berry and drops it into the cell under it", () => {
    render(<TenFrame activity={tf} reducedMotion onAnswer={vi.fn()} />);
    const stage = screen.getByTestId("dom-mirror");
    const s = buildTenFrameScene(tf, "concrete");
    const from = clientOf(s.entities.get("counter-0")!.pos);
    const cell7 = s.snaps.find((sn) => sn.id === "cell-7")!;
    const to = clientOf(cell7.pos);
    fireEvent.pointerDown(stage, { pointerId: 2, ...from, button: 0, timeStamp: 0 });
    fireEvent.pointerMove(stage, { pointerId: 2, clientX: from.clientX + 30, clientY: from.clientY - 30, timeStamp: 16 });
    fireEvent.pointerMove(stage, { pointerId: 2, ...to, timeStamp: 32 });
    fireEvent.pointerUp(stage, { pointerId: 2, ...to, button: 0, timeStamp: 48 });
    expect(screen.getByTestId("snap-cell-7")).toHaveAttribute("aria-label", "cell 8: filled, 1 of 1");
  });

  it("keyboard: Enter picks up, Enter again (no aim) places it in the next open cell; a second tap sends it home", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<TenFrame activity={tf} reducedMotion onAnswer={onAnswer} />);
    for (let i = 0; i < 3; i++) {
      counter(i).focus();
      await user.keyboard("{Enter}{Enter}");
    }
    expect(screen.getByTestId("snap-cell-2")).toHaveAttribute("aria-label", "cell 3: filled, 1 of 1");
    expect(screen.getByTestId("dom-mirror-live")).toHaveTextContent(/placed in cell 3/);
    await user.click(screen.getByTestId("tenframe-done"));
    expect(onAnswer).toHaveBeenLastCalledWith({ kind: "count", value: 3 });

    counter(2).focus();
    await user.keyboard("{Enter}{Enter}");
    expect(screen.getByTestId("snap-cell-2")).toHaveAttribute("aria-label", "cell 3: empty");
    expect(screen.getByTestId("dom-mirror-live")).toHaveTextContent(/back in the tray/);
  });

  it("Escape puts a held piece down without moving it", async () => {
    const user = userEvent.setup();
    render(<TenFrame activity={tf} reducedMotion onAnswer={vi.fn()} />);
    counter(0).focus();
    await user.keyboard("{Enter}");
    expect(counter(0)).toHaveAttribute("aria-pressed", "true");
    await user.keyboard("{Escape}");
    expect(counter(0)).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByTestId("snap-cell-0")).toHaveAttribute("aria-label", "cell 1: empty");
  });

  it("while celebrating, pieces are no longer interactive and the Done button is disabled", () => {
    render(<TenFrame activity={tf} reducedMotion onAnswer={vi.fn()} celebrating />);
    expect(screen.queryAllByTestId("entity-node")).toHaveLength(0);
    expect(screen.getByTestId("tenframe-done")).toBeDisabled();
  });

  it("base-ten: blocks in the Ones zone rest side by side (not piled on one point)", async () => {
    const user = userEvent.setup();
    const bt: Activity = { ...tf, id: "bt", type: "base_ten_compose", value: 3 } as Activity;
    render(<BaseTenBlocks activity={bt} reducedMotion onAnswer={vi.fn()} />);
    const units = screen
      .getAllByTestId("entity-node")
      .filter((n) => n.getAttribute("data-entity-id")?.startsWith("unit-src"))
      .slice(0, 3);
    for (const u of units) {
      u.focus();
      await user.keyboard("{Enter}{Enter}");
    }
    await act(async () => {});
    const transforms = new Set(units.map((u) => u.style.transform));
    expect(transforms.size).toBe(3);
    expect(screen.getByTestId("snap-ones-zone")).toHaveAttribute("aria-label", "ones zone: filled, 3 of 10");
  });
});

const nl: Activity = {
  id: "nl",
  type: "number_line_jump",
  start: 3,
  target: 7,
  step: 4,
  skills: ["number_sense.count"],
  cpa: "pictorial",
  promptAudio: "a",
};
const mt: Activity = { ...tf, id: "mt", type: "make_ten", addend: 6 } as Activity;
const bt: Activity = { ...tf, id: "bt", type: "base_ten_compose", value: 34 } as Activity;
const bal: Activity = {
  ...tf,
  id: "bal",
  type: "balance_equation",
  left: { left: 3, op: "+", right: 4 },
  right: 7,
  missing: "right",
} as Activity;

function ringIds(): string[] {
  return screen.queryAllByTestId("hint-ring").map((r) => r.getAttribute("data-snap-id") ?? "");
}

describe("Stage — hint highlight overlay", () => {
  it("highlightedSnapIds maps each directive to this scene's snaps and drops ids it does not have", () => {
    const s = buildTenFrameScene(tf, "concrete");
    expect(highlightedSnapIds({ kind: "pulse-cells", cells: [0, 2, 42] }, s.snaps)).toEqual(["cell-0", "cell-2"]);
    expect(highlightedSnapIds({ kind: "pulse-snap", snapId: "cell-4" }, s.snaps)).toEqual(["cell-4"]);
    expect(highlightedSnapIds({ kind: "pulse-snap", snapId: "mat" }, s.snaps, { mat: ["cell-1", "cell-3"] })).toEqual([
      "cell-1",
      "cell-3",
    ]);
    expect(highlightedSnapIds({ kind: "pulse-ticks", from: 0, to: 3 }, s.snaps)).toEqual([]);
    expect(highlightedSnapIds(undefined, s.snaps)).toEqual([]);
  });

  it("pulse-cells rings exactly those ten-frame cells, inside the aria-hidden drawing layer", () => {
    render(
      <TenFrame activity={tf} reducedMotion onAnswer={vi.fn()} hintHighlight={{ kind: "pulse-cells", cells: [0, 1, 2] }} />,
    );
    expect(ringIds()).toEqual(["cell-0", "cell-1", "cell-2"]);
    for (const ring of screen.getAllByTestId("hint-ring")) {
      expect(ring.closest("svg")).toHaveAttribute("aria-hidden", "true");
      // thick orange ring + dashed ink ring: the pattern carries it, not the colour alone
      const [outer, inner] = ring.querySelectorAll("rect");
      expect(outer).toHaveAttribute("stroke", PALETTE.orange);
      expect(outer).toHaveAttribute("stroke-width", "6");
      expect(inner).toHaveAttribute("stroke-dasharray", "7 5");
    }
  });

  it("pulse-cells on make-ten rings the empty cells the hint names", () => {
    render(
      <MakeTen activity={mt} reducedMotion onAnswer={vi.fn()} hintHighlight={{ kind: "pulse-cells", cells: [6, 7, 8, 9] }} />,
    );
    expect(ringIds()).toEqual(["cell-6", "cell-7", "cell-8", "cell-9"]);
  });

  it("pulse-ticks rings every number-line tick from..to, at both scene tiers", () => {
    for (const tier of ["concrete", "pictorial"] as const) {
      const { unmount } = render(
        <NumberLine
          activity={nl}
          reducedMotion
          onAnswer={vi.fn()}
          cpaLevel={tier}
          hintHighlight={{ kind: "pulse-ticks", from: 3, to: 7 }}
        />,
      );
      expect(ringIds()).toEqual(["tick-3", "tick-4", "tick-5", "tick-6", "tick-7"]);
      unmount();
    }
  });

  it("pulse-snap place-value-mat rings both base-ten zones", () => {
    render(
      <BaseTenBlocks
        activity={bt}
        reducedMotion
        onAnswer={vi.fn()}
        hintHighlight={{ kind: "pulse-snap", snapId: "place-value-mat" }}
      />,
    );
    expect(ringIds()).toEqual(["tens-zone", "ones-zone"]);
  });

  it("pulse-snap balance-<missing> rings the missing pan; the other side's name rings nothing", () => {
    const { unmount } = render(
      <BalanceScale activity={bal} reducedMotion onAnswer={vi.fn()} hintHighlight={{ kind: "pulse-snap", snapId: "balance-right" }} />,
    );
    expect(ringIds()).toEqual(["missing-pan"]);
    unmount();
    render(
      <BalanceScale activity={bal} reducedMotion onAnswer={vi.fn()} hintHighlight={{ kind: "pulse-snap", snapId: "balance-left" }} />,
    );
    expect(ringIds()).toEqual([]);
  });

  it("pulses only when motion is allowed: static under reduced motion and under calm mode", () => {
    const hl = { kind: "pulse-cells" as const, cells: [0] };
    const { rerender } = render(<TenFrame activity={tf} reducedMotion={false} onAnswer={vi.fn()} hintHighlight={hl} />);
    let ring = screen.getByTestId("hint-ring");
    expect(ring).toHaveAttribute("data-pulse", "true");
    expect(ring).toHaveClass("hint-ring-pulse");

    rerender(<TenFrame activity={tf} reducedMotion onAnswer={vi.fn()} hintHighlight={hl} />);
    ring = screen.getByTestId("hint-ring");
    expect(ring).toHaveAttribute("data-pulse", "false");
    expect(ring).not.toHaveClass("hint-ring-pulse");

    rerender(<TenFrame activity={tf} reducedMotion={false} calmMode onAnswer={vi.fn()} hintHighlight={hl} />);
    expect(screen.getByTestId("hint-ring")).toHaveAttribute("data-pulse", "false");

    rerender(<TenFrame activity={tf} reducedMotion={false} onAnswer={vi.fn()} />);
    expect(screen.queryByTestId("hint-ring")).not.toBeInTheDocument();
  });
});

describe("Stage — pictorial tier", () => {
  it("Banana Grove keeps bananas and a woven basket even at pictorial tier (zero generic dots)", () => {
    const { container } = render(<TenFrame activity={tf} reducedMotion onAnswer={vi.fn()} cpaLevel="pictorial" />);
    expect(screen.getByTestId("ten-frame")).toHaveAttribute("data-tier", "pictorial");
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute("data-tier", "pictorial");
    const nodes = screen.getAllByTestId("entity-node");
    expect(nodes.every((n) => /^banana \d+$/.test(n.getAttribute("aria-label") ?? ""))).toBe(true);
    expect(nodes[0].querySelectorAll("path").length).toBeGreaterThan(0);
    expect(container.querySelectorAll('[data-board="basket"]')).toHaveLength(1);
    for (const n of nodes) expect(n.tagName).toBe("BUTTON");
  });

  it("Banana Grove chain layout keeps bananas and two woven baskets at pictorial tier", () => {
    const chainTf: Activity = { ...tf, id: "tf-chain", layout: "chain" };
    const { container } = render(<TenFrame activity={chainTf} reducedMotion onAnswer={vi.fn()} cpaLevel="pictorial" />);
    expect(screen.getByTestId("ten-frame")).toHaveAttribute("data-tier", "pictorial");
    const nodes = screen.getAllByTestId("entity-node");
    expect(nodes.every((n) => /^banana \d+$/.test(n.getAttribute("aria-label") ?? ""))).toBe(true);
    expect(nodes[0].querySelectorAll("path").length).toBeGreaterThan(0);
    expect(container.querySelectorAll('[data-board="basket"]')).toHaveLength(2);
    expect(container.querySelectorAll('[data-board="chain"]')).toHaveLength(0);
  });

  it("Stage generic pictorial skin still draws plain dots on boards that do not opt into themedSlots", () => {
    const mt: Activity = {
      id: "mt",
      type: "make_ten",
      addend: 4,
      skills: ["fluency.make_ten"],
      cpa: "concrete",
      promptAudio: "m",
    };
    const { unmount } = render(<MakeTen activity={mt} reducedMotion onAnswer={vi.fn()} cpaLevel="concrete" />);
    const concreteIds = screen.getAllByTestId("entity-node").map((n) => n.getAttribute("data-entity-id"));
    const concreteLabels = screen.getAllByTestId("entity-node").map((n) => n.getAttribute("aria-label"));
    unmount();

    render(<MakeTen activity={mt} reducedMotion onAnswer={vi.fn()} cpaLevel="pictorial" />);
    expect(screen.getByTestId("make-ten")).toHaveAttribute("data-tier", "pictorial");
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute("data-tier", "pictorial");
    const nodes = screen.getAllByTestId("entity-node");
    expect(nodes.map((n) => n.getAttribute("data-entity-id"))).toEqual(concreteIds);
    expect(nodes.map((n) => n.getAttribute("aria-label"))).toEqual(concreteLabels.map((l) => l?.replace("coconut", "dot")));
    expect(nodes[0].querySelectorAll("path")).toHaveLength(0);
    expect(nodes[0].querySelectorAll("ellipse")).toHaveLength(0);
    expect(nodes[0].querySelectorAll("circle")).toHaveLength(1);
  });

  it("pictorial ten-frame plays exactly like concrete: keyboard place three bananas, Done commits count 3", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<TenFrame activity={tf} reducedMotion onAnswer={onAnswer} cpaLevel="pictorial" />);
    for (let i = 0; i < 3; i++) {
      counter(i).focus();
      await user.keyboard("{Enter}{Enter}");
    }
    await user.click(screen.getByTestId("tenframe-done"));
    expect(onAnswer).toHaveBeenLastCalledWith({ kind: "count", value: 3 });
  });

  it("pictorial number line draws one hop arc per number from the start to the marker", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<NumberLine activity={nl} reducedMotion onAnswer={onAnswer} cpaLevel="pictorial" />);
    expect(screen.queryAllByTestId("hop-arc")).toHaveLength(0);
    const marker = screen.getAllByTestId("entity-node")[0];
    marker.focus();
    await user.keyboard("{Enter}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{Enter}");
    expect(screen.getAllByTestId("hop-arc")).toHaveLength(4);
    await user.click(screen.getByTestId("numberline-done"));
    expect(onAnswer).toHaveBeenLastCalledWith({ kind: "position", value: 7 });
  });

  it("the hop arcs follow the marker while it is carried, not only once it is set down", async () => {
    render(<NumberLine activity={nl} reducedMotion onAnswer={vi.fn()} cpaLevel="pictorial" />);
    const scene = buildNumberLineScene(nl, "pictorial");
    const { width, height } = numberLineCanvas(10);
    const b = sceneBounds(scene.entities.values(), scene.snaps, {
      x: 0,
      y: AXIS_Y - 54,
      w: width,
      h: height - AXIS_Y + 54,
    });
    const at = (n: number) => ({ clientX: tickX(n) - b.x, clientY: AXIS_Y - b.y });
    const stage = screen.getByTestId("dom-mirror");
    fireEvent.pointerDown(stage, { pointerId: 3, ...at(3), button: 0, timeStamp: 0 });
    fireEvent.pointerMove(stage, { pointerId: 3, ...at(4), timeStamp: 16 });
    fireEvent.pointerMove(stage, { pointerId: 3, ...at(5), timeStamp: 32 });
    // Mid-drag, lifted off its lily pad: the two hops so far are already drawn.
    expect(screen.getAllByTestId("hop-arc")).toHaveLength(2);
    fireEvent.pointerMove(stage, { pointerId: 3, ...at(6), timeStamp: 48 });
    fireEvent.pointerUp(stage, { pointerId: 3, ...at(6), button: 0, timeStamp: 64 });
    expect(screen.getAllByTestId("hop-arc")).toHaveLength(3);
  });

  it("markerTick reads the snap when set down and the nearest tick mid-drag", () => {
    const scene = buildNumberLineScene(nl, "pictorial");
    expect(markerTick(scene, 3)).toBe(3);
    beginDrag(scene, "marker");
    dragTo(scene, "marker", { x: tickX(5) + 8, y: 0 });
    expect(markerTick(scene, 3)).toBe(5);
  });

  it("hopArcs runs unit hops forwards and backwards", () => {
    expect(hopArcs(3, 6)).toEqual([[3, 4], [4, 5], [5, 6]]);
    expect(hopArcs(8, 6)).toEqual([[8, 7], [7, 6]]);
    expect(hopArcs(4, 4)).toEqual([]);
  });

  it("pictorial base ten draws sticks and squares; pictorial balance draws the known side as dots", () => {
    const { unmount } = render(<BaseTenBlocks activity={bt} reducedMotion onAnswer={vi.fn()} cpaLevel="pictorial" />);
    const rod = screen.getAllByTestId("entity-node").find((n) => n.getAttribute("data-entity-id") === "rod-src-0")!;
    expect(rod.querySelectorAll("line")).toHaveLength(9); // a stick with nine notches = ten ones
    unmount();
    render(<BalanceScale activity={bal} reducedMotion onAnswer={vi.fn()} cpaLevel="pictorial" />);
    expect(screen.getAllByTestId("known-dot")).toHaveLength(7);
    expect(screen.getByTestId("balance-state")).toHaveTextContent("needs more");
  });
});

describe("Stage — the guide's demonstration", () => {
  it("demoMove carries the first free piece to its first open slot, and Rhythm one lily pad along", () => {
    const s = buildTenFrameScene(tf, "concrete");
    const move = demoMove(s);
    expect(move?.entity.id).toBe("counter-0");
    expect(move?.to).toEqual(s.snaps[0].pos);

    const line = buildNumberLineScene(
      { id: "nl", type: "number_line_jump", start: 2, target: 6, skills: [], cpa: "concrete", promptAudio: "a" },
      "concrete",
    );
    const hop = demoMove(line);
    expect(hop?.entity.id).toBe("marker");
    expect(hop?.to).toEqual({ x: tickX(3), y: AXIS_Y });
  });

  it("while demonstrating, a see-through piece is drawn (aria-hidden, never a button) and the board is unchanged", () => {
    render(<TenFrame activity={tf} reducedMotion={false} calmMode={false} demonstrating onAnswer={vi.fn()} />);
    const ghost = screen.getByTestId("demo-ghost");
    expect(ghost).toHaveAttribute("aria-hidden", "true");
    expect(ghost).toHaveAttribute("data-motion", "on");
    expect(ghost.querySelector(".demo-carry")).not.toBeNull();
    expect(ghost.querySelector("button")).toBeNull();
    expect(document.querySelectorAll('[data-snap-id][aria-label*="filled"]')).toHaveLength(0);
  });

  it("with reduced motion the demonstration is a still picture: the piece waiting at its slot and a dashed path", () => {
    render(<TenFrame activity={tf} reducedMotion demonstrating onAnswer={vi.fn()} />);
    const ghost = screen.getByTestId("demo-ghost");
    expect(ghost).toHaveAttribute("data-motion", "off");
    expect(ghost.querySelector(".demo-carry")).toBeNull();
    expect(ghost.querySelector("path[stroke-dasharray]")).not.toBeNull();
  });

  it("the demonstration goes away the moment the child touches the board", () => {
    render(<TenFrame activity={tf} reducedMotion demonstrating onAnswer={vi.fn()} />);
    fireEvent.pointerDown(screen.getByTestId("dom-mirror"), { pointerId: 1, clientX: 0, clientY: 0 });
    expect(screen.queryByTestId("demo-ghost")).not.toBeInTheDocument();
  });

  it("no demonstration once the guide has finished it", () => {
    const { rerender } = render(<TenFrame activity={tf} reducedMotion demonstrating onAnswer={vi.fn()} />);
    rerender(<TenFrame activity={tf} reducedMotion demonstrating={false} onAnswer={vi.fn()} />);
    expect(screen.queryByTestId("demo-ghost")).not.toBeInTheDocument();
  });
});

describe("Stage — the region's board", () => {
  it("the board says which place it is and starts with its physics and particle loops at rest", () => {
    render(<TenFrame activity={tf} reducedMotion onAnswer={vi.fn()} />);
    const stage = screen.getByTestId("dom-mirror");
    expect(stage).toHaveAttribute("data-theme", "basket");
    expect(stage).toHaveAttribute("data-physics", "asleep");
    expect(stage).toHaveAttribute("data-particles", "idle");
  });

  it("every piece is named for its story object, with where it is", () => {
    render(<TenFrame activity={tf} reducedMotion onAnswer={vi.fn()} />);
    const first = screen.getAllByTestId("entity-node")[0];
    expect(first).toHaveAccessibleName("banana 1");
    expect(first).toHaveAccessibleDescription("banana 1, free");
  });
});
