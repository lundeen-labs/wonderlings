import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import BaseTenBlocks from "./BaseTenBlocks";
import type { Activity } from "../core/types";
import type { Answer } from "../player/kernel";

function makeActivity(value: number): Extract<Activity, { type: "base_ten_compose" }> {
  return {
    id: "bt",
    type: "base_ten_compose",
    value,
    skills: ["place_value.compose"],
    cpa: "concrete",
    promptAudio: "a",
  };
}

/** Draggable entity buttons in the DOM mirror filtered by aria-label prefix. */
function nodesLabelled(prefix: string): HTMLElement[] {
  return screen
    .getAllByTestId("entity-node")
    .filter((n) => (n.getAttribute("aria-label") ?? "").startsWith(prefix));
}

/** Source pieces still in the tray (occupancy text "free", not yet placed in a zone). */
function freeNodes(prefix: string): HTMLElement[] {
  return nodesLabelled(prefix).filter((n) => /,\s*free/.test(n.textContent ?? ""));
}

/**
 * Drive the DomBackend keyboard-drag path. The tray sits BELOW the two drop zones,
 * so "up" reaches the zones; `accepts` on each zone (tens←rod, ones←unit) routes a
 * piece to the correct zone automatically, so a single ArrowUp aims correctly.
 *
 *   focus piece → Enter (pick up) → ArrowUp (aim at the accepting zone) → Enter (drop)
 */
async function drag(
  user: ReturnType<typeof userEvent.setup>,
  node: HTMLElement,
): Promise<void> {
  node.focus();
  await user.keyboard("{Enter}");
  await user.keyboard("{ArrowUp}");
  await user.keyboard("{Enter}");
}

async function placeRods(user: ReturnType<typeof userEvent.setup>, n: number): Promise<void> {
  // Re-query each iteration and take the first STILL-FREE rod (a placed piece keeps
  // its "ten rod" label, so we must skip already-placed ones).
  for (let i = 0; i < n; i++) await drag(user, freeNodes("bamboo stick of ten")[0]);
}

async function placeUnits(user: ReturnType<typeof userEvent.setup>, n: number): Promise<void> {
  // Re-query each iteration: a group-of-ten collapse deletes unit nodes mid-loop,
  // and a placed unit keeps its "one cube" label — so always grab the first FREE one.
  for (let i = 0; i < n; i++) await drag(user, freeNodes("bamboo shoot")[0]);
}

describe("BaseTenBlocks (direct-manipulation, DOM mirror path)", () => {
  it("renders the accessible mirror with a tens zone, a ones zone, and a tray", () => {
    render(
      <BaseTenBlocks activity={makeActivity(34)} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );
    expect(screen.getByTestId("dom-mirror")).toBeInTheDocument();
    expect(screen.getByTestId("snap-tens-zone")).toBeInTheDocument();
    expect(screen.getByTestId("snap-ones-zone")).toBeInTheDocument();
    expect(nodesLabelled("bamboo stick of ten").length).toBe(9);
    expect(nodesLabelled("bamboo shoot").length).toBe(10);
  });

  it("commits the composed value when Done is pressed (3 tens + 4 ones = 34)", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <BaseTenBlocks activity={makeActivity(34)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );

    await placeRods(user, 3);
    await placeUnits(user, 4);
    await user.click(screen.getByTestId("baseten-done"));

    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith({ kind: "compose", tens: 3, ones: 4 });
  });

  it("a wrong composition commits a value that does not equal the target", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <BaseTenBlocks activity={makeActivity(34)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );

    await placeRods(user, 2);
    await placeUnits(user, 5); // 25, not 34
    await user.click(screen.getByTestId("baseten-done"));

    const arg = onAnswer.mock.calls[0][0];
    expect(arg).toEqual({ kind: "compose", tens: 2, ones: 5 });
    expect(arg.kind === "compose" ? arg.tens * 10 + arg.ones : -1).not.toBe(34);
  });

  it("an empty build commits {tens:0, ones:0}", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <BaseTenBlocks activity={makeActivity(20)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );
    await user.click(screen.getByTestId("baseten-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "compose", tens: 0, ones: 0 });
  });

  it("dropping 10 units triggers a group-of-ten collapse: a rod appears and units vanish", async () => {
    const user = userEvent.setup();
    render(
      <BaseTenBlocks activity={makeActivity(10)} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );

    // Before: 10 unit cubes in the tray.
    expect(nodesLabelled("bamboo shoot").length).toBe(10);

    await placeUnits(user, 10);

    // After the collapse: the 10 unit cubes are consumed, and the carried rod now
    // occupies the tens zone (collapseGroupOfTen output, relocated to tens).
    expect(nodesLabelled("bamboo shoot").length).toBe(0);
    const tensZone = screen.getByTestId("snap-tens-zone");
    expect(tensZone.getAttribute("aria-label")).toMatch(/filled/i);
  });

  it("a group-of-ten collapse keeps the committed value correct (10 ones → 1 ten = 10)", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(
      <BaseTenBlocks activity={makeActivity(10)} reducedMotion={false} onAnswer={onAnswer} testHarness />,
    );

    await placeUnits(user, 10);
    await user.click(screen.getByTestId("baseten-done"));

    // Value conserved across the carry: 1 ten, 0 ones === 10.
    expect(onAnswer).toHaveBeenCalledWith({ kind: "compose", tens: 1, ones: 0 });
  });

  it("structural a11y: no Pixi canvas in the harness; mirror is present", () => {
    render(
      <BaseTenBlocks activity={makeActivity(34)} reducedMotion={false} onAnswer={vi.fn()} testHarness />,
    );
    expect(screen.queryByTestId("pixi-canvas")).not.toBeInTheDocument();
    expect(screen.getByTestId("dom-mirror")).toBeInTheDocument();
  });

  it("reducedMotion does not change the committed answer", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<BaseTenBlocks activity={makeActivity(23)} reducedMotion onAnswer={onAnswer} testHarness />);
    await placeRods(user, 2);
    await placeUnits(user, 3);
    await user.click(screen.getByTestId("baseten-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "compose", tens: 2, ones: 3 });
  });

  it("supports hundreds mode up to 1,000", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const act: Activity = { ...makeActivity(234), mode: "hundreds" };
    render(<BaseTenBlocks activity={act} reducedMotion onAnswer={onAnswer} testHarness />);
    await user.click(screen.getByTestId("plus-hundreds"));
    await user.click(screen.getByTestId("plus-hundreds"));
    await user.click(screen.getByTestId("plus-tens"));
    await user.click(screen.getByTestId("plus-tens"));
    await user.click(screen.getByTestId("plus-tens"));
    await user.click(screen.getByTestId("plus-ones"));
    expect(screen.getByTestId("baseten-hundreds-total")).toHaveTextContent("231");
    await user.click(screen.getByTestId("baseten-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "compose", hundreds: 2, tens: 3, ones: 1 });
  });

  it("supports decimals mode (ones, tenths, hundredths)", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const act: Activity = { ...makeActivity(1.25), mode: "decimals" };
    render(<BaseTenBlocks activity={act} reducedMotion onAnswer={onAnswer} testHarness />);
    await user.click(screen.getByTestId("plus-ones"));
    await user.click(screen.getByTestId("plus-tenths"));
    await user.click(screen.getByTestId("plus-tenths"));
    await user.click(screen.getByTestId("plus-hundredths"));
    expect(screen.getByTestId("baseten-decimals-total")).toHaveTextContent("1.21");
    await user.click(screen.getByTestId("baseten-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "compose", tens: 0, ones: 1, tenths: 2, hundredths: 1 });
  });
});
