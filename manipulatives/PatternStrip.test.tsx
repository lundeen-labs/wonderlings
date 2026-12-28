import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PatternStrip from "./PatternStrip";
import type { Activity } from "../core/types";
import { gradeAnswer, type Answer } from "../player/kernel";

const strip: Activity = {
  id: "tt:extend:feather-feather-berry",
  type: "pattern_strip",
  mode: "extend",
  unit: ["feather", "feather", "berry"],
  shown: ["feather", "feather", "berry", "feather", "feather", "berry"],
  answer: ["feather", "feather", "berry"],
  skills: ["patterns.extend_create"],
  cpa: "concrete",
  place: "toucan_treetops",
  promptAudio: "a",
};

/** The tray piece buttons named as this piece, still in the tray. */
function free(name: string): HTMLElement[] {
  return screen.getAllByTestId("entity-node").filter((n) => n.getAttribute("aria-label")?.startsWith(name) && /free/.test(n.textContent ?? ""));
}

/** Keyboard: focus a tray piece, Enter to pick it up, Enter again to put it in the next empty nest. */
async function put(user: ReturnType<typeof userEvent.setup>, name: string): Promise<void> {
  free(name)[0].focus();
  await user.keyboard("{Enter}{Enter}");
}

describe("PatternStrip", () => {
  it("draws Palette's nests filled and named, the child's nests empty, and a tray of real buttons", () => {
    render(<PatternStrip activity={strip} reducedMotion onAnswer={vi.fn()} />);
    const board = screen.getByTestId("dom-mirror");
    expect(board).toHaveAttribute("data-theme", "treetops");
    expect(screen.getByTestId("snap-shown-nest-2")).toHaveAccessibleName("Palette's nest 3: berry: filled, 1 of 1");
    for (let i = 0; i < 3; i++) expect(screen.getByTestId(`snap-slot-${i}`)).toHaveAccessibleName(`your nest ${i + 1}: empty`);
    const pieces = screen.getAllByTestId("entity-node");
    expect(pieces.map((p) => p.getAttribute("aria-label"))).toEqual(["feather 1", "feather 2", "feather 3", "berry 1", "berry 2"]);
    for (const p of pieces) expect(p.tagName).toBe("BUTTON");
    expect(within(board).getAllByRole("button")).toHaveLength(5); // Palette's own pieces are drawn, not pressable
  });

  it("builds the pattern from the keyboard and commits the sequence the grader marks right", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<PatternStrip activity={strip} reducedMotion onAnswer={onAnswer} />);
    await put(user, "feather");
    await put(user, "feather");
    await put(user, "berry");
    await user.click(screen.getByTestId("pattern-done"));
    const answer = onAnswer.mock.calls[0][0];
    expect(answer).toEqual({ kind: "sequence", value: ["feather", "feather", "berry"] });
    expect(gradeAnswer(strip, answer).correct).toBe(true);
  });

  it("asks for a hint instead of grading an untouched board", async () => {
    const onAnswer = vi.fn();
    const onUntouchedDone = vi.fn();
    render(<PatternStrip activity={strip} reducedMotion onAnswer={onAnswer} onUntouchedDone={onUntouchedDone} />);
    await userEvent.setup().click(screen.getByTestId("pattern-done"));
    expect(onUntouchedDone).toHaveBeenCalled();
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it("keeps themed treetop pieces on the pictorial tier and plays as letter tiles on the abstract tier", async () => {
    const { unmount } = render(<PatternStrip activity={strip} cpaLevel="pictorial" reducedMotion onAnswer={vi.fn()} />);
    expect(screen.getByTestId("pattern-strip")).toHaveAttribute("data-tier", "pictorial");
    expect(screen.getAllByTestId("entity-node")[0]).toHaveAccessibleName("feather 1");
    await waitFor(() => expect(document.querySelector('[data-piece="feather"]')).not.toBeNull()); // the piece art is its own chunk
    unmount();
    render(<PatternStrip activity={strip} cpaLevel="abstract" reducedMotion onAnswer={vi.fn()} />);
    expect(screen.getAllByTestId("entity-node")[3]).toHaveAccessibleName("letter B 1");
    expect(screen.getByTestId("snap-shown-nest-0")).toHaveAccessibleName("Palette's nest 1: letter A: filled, 1 of 1");
  });

  it("rings the first empty nest on the narrowed hint", () => {
    render(<PatternStrip activity={strip} reducedMotion onAnswer={vi.fn()} hintHighlight={{ kind: "pulse-snap", snapId: "slot-0" }} />);
    expect(screen.getByTestId("hint-ring")).toHaveAttribute("data-snap-id", "slot-0");
  });
});
