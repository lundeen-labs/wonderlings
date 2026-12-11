import { describe, it, expect, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SandboxView from "./SandboxView";
import { SANDBOX_BOARDS } from "./boards";

function setup() {
  const onExit = vi.fn();
  render(<SandboxView reducedMotion calmMode={false} onExit={onExit} />);
  return { onExit, user: userEvent.setup() };
}

function piece(id: string) {
  return screen.getAllByTestId("entity-node").find((n) => n.getAttribute("data-entity-id") === id)!;
}

/** Keyboard tap-to-place: Enter picks the piece up, Enter again (no aim) places it. */
async function place(user: ReturnType<typeof userEvent.setup>, id: string) {
  piece(id).focus();
  await user.keyboard("{Enter}{Enter}");
}

describe("SandboxView — free play", () => {
  it("the picker shows the five manipulatives as big labelled buttons, and Back to the map", async () => {
    const { onExit, user } = setup();
    expect(screen.getByRole("heading", { name: "Free play" })).toBeInTheDocument();
    for (const b of SANDBOX_BOARDS) {
      const btn = screen.getByTestId(`sandbox-pick-${b.kind}`);
      expect(btn.tagName).toBe("BUTTON");
      expect(btn).toHaveTextContent(b.title);
      expect(btn.className).toMatch(/h-full/); // fills its 120 px grid cell: well over the 56 px touch floor
    }
    await user.click(screen.getByTestId("sandbox-exit"));
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it("says hello beside toy blocks, with no animal: free play is no animal's place", () => {
    render(<SandboxView reducedMotion calmMode={false} onExit={vi.fn()} />);
    expect(screen.getByTestId("sandbox-host")).not.toHaveAttribute("data-animal");
    expect(screen.getByTestId("sandbox-picker").querySelector("[data-animal]")).toBeNull();
    expect(screen.getByTestId("sandbox-host").querySelector('[data-icon="blocks"]')).not.toBeNull();
  });

  it("a board has no Done button, no hints and no grading: just pieces, a live caption, Clear and Back", async () => {
    const { user } = setup();
    await user.click(screen.getByTestId("sandbox-pick-ten_frame"));
    expect(screen.getByTestId("sandbox-board-ten_frame")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /done/i })).not.toBeInTheDocument();
    expect(screen.queryByTestId("hint-panel")).not.toBeInTheDocument();
    const caption = screen.getByTestId("sandbox-caption");
    expect(caption).toHaveAttribute("aria-live", "polite");
    expect(caption).toHaveTextContent("The baskets are empty");
    for (let i = 0; i < 7; i++) await place(user, `counter-${i}`);
    expect(caption).toHaveTextContent("7 berries in the basket");
  });

  it("Clear empties the board; Back returns to the picker", async () => {
    const { user } = setup();
    await user.click(screen.getByTestId("sandbox-pick-make_ten"));
    for (let i = 0; i < 6; i++) await place(user, `counter-${i}`);
    expect(screen.getByTestId("sandbox-caption")).toHaveTextContent("6 berries in the basket. 4 more make 10.");
    await user.click(screen.getByTestId("sandbox-clear"));
    expect(screen.getByTestId("sandbox-caption")).toHaveTextContent("0 berries in the basket. 10 more make 10.");
    expect(screen.getByTestId("snap-cell-0")).toHaveAttribute("aria-label", "cell 1: empty");
    await user.click(screen.getByTestId("sandbox-back"));
    expect(screen.getByTestId("sandbox-picker")).toBeInTheDocument();
  });

  it("towers and blocks: the caption reads tens and ones", async () => {
    const { user } = setup();
    await user.click(screen.getByTestId("sandbox-pick-base_ten"));
    await place(user, "rod-src-0");
    await place(user, "rod-src-1");
    for (let i = 0; i < 3; i++) await place(user, `unit-src-${i}`);
    expect(screen.getByTestId("sandbox-caption")).toHaveTextContent("2 tens and 3 ones is 23");
  });

  it("towers and blocks: the tenth block joins a ten and fresh blocks appear in the tray", async () => {
    const { user } = setup();
    await user.click(screen.getByTestId("sandbox-pick-base_ten"));
    for (let i = 0; i < 10; i++) await place(user, `unit-src-${i}`);
    await act(async () => {});
    expect(screen.getByTestId("sandbox-caption")).toHaveTextContent("1 ten and 0 ones is 10");
    expect(screen.getAllByTestId("entity-node").filter((n) => n.getAttribute("data-entity-id")?.startsWith("unit-free-"))).toHaveLength(10);
  });

  it("number log: arrow keys hop the marker (no animal in free play) and the caption follows", async () => {
    const { user } = setup();
    await user.click(screen.getByTestId("sandbox-pick-number_line"));
    expect(screen.getByTestId("sandbox-caption")).toHaveTextContent("The marker is on 0");
    piece("marker").focus();
    await user.keyboard("{Enter}{ArrowRight}{ArrowRight}{ArrowRight}{Enter}");
    expect(screen.getByTestId("sandbox-caption")).toHaveTextContent("The marker is on 3");
    expect(screen.getByTestId("sandbox").querySelector("[data-animal], [data-guide-piece]")).toBeNull(); // a plain pin, not Rhythm the Frog
  });

  it("seesaw: a stone tapped on each side lands on its own pan; the beam levels and the caption says balanced", async () => {
    const { user } = setup();
    await user.click(screen.getByTestId("sandbox-pick-balance"));
    await place(user, "stone-right-0");
    expect(screen.getByTestId("sandbox-caption")).toHaveTextContent("left 0, right 1: the right side is heavier");
    // one stone more on the right: the lever settles 5 degrees clockwise (right end down)
    expect(screen.getByTestId("sandbox-beam").getAttribute("data-angle")).toBe("5");
    await place(user, "stone-left-0");
    expect(screen.getByTestId("sandbox-caption")).toHaveTextContent("left 1, right 1: balanced");
    expect(screen.getByTestId("sandbox-beam").getAttribute("data-angle")).toBe("0");
  });

  it("every piece on every board is a keyboard-reachable button at least 44px", async () => {
    const { user } = setup();
    for (const b of SANDBOX_BOARDS) {
      await user.click(screen.getByTestId(`sandbox-pick-${b.kind}`));
      const nodes = screen.getAllByTestId("entity-node");
      expect(nodes.length).toBeGreaterThan(0);
      for (const n of nodes) {
        expect(n.tagName).toBe("BUTTON");
        expect(parseFloat(n.style.width)).toBeGreaterThanOrEqual(44);
        expect(parseFloat(n.style.height)).toBeGreaterThanOrEqual(44);
      }
      await user.click(screen.getByTestId("sandbox-back"));
    }
  });
});
