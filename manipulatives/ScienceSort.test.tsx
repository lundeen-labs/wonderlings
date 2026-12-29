import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ScienceSort from "./ScienceSort";
import { gradeAnswer, type Answer } from "../player/kernel";
import type { Activity } from "../core/types";

const mockSpeak = vi.fn();
vi.mock("../audio/narration", () => ({
  speakText: (...args: unknown[]) => mockSpeak(...args),
}));

const SCI_SORT: Activity = {
  id: "scis-1",
  type: "science_sort",
  domain: "materials",
  bins: ["Clear", "Opaque"],
  items: [
    { id: "glass", label: "Glass pane", testNote: "Light passes straight through.", bin: "Clear" },
    { id: "wood", label: "Wood plank", testNote: "Blocks the lantern beam.", bin: "Opaque" },
  ],
  skills: ["science.materials"],
  cpa: "concrete",
  promptAudio: "scis",
};

describe("ScienceSort", () => {
  beforeEach(() => {
    mockSpeak.mockClear();
  });

  it("expands Test clue notes and speaks them aloud", async () => {
    const user = userEvent.setup();
    render(<ScienceSort activity={SCI_SORT} reducedMotion={false} onAnswer={vi.fn()} />);

    expect(screen.queryByTestId("sci-note-glass")).not.toBeInTheDocument();
    await user.click(screen.getByTestId("sci-clue-glass"));
    expect(screen.getByTestId("sci-note-glass")).toHaveTextContent("Light passes straight through.");
    expect(mockSpeak).toHaveBeenCalledWith("Light passes straight through.", "narrator");
  });

  it("sorts items into bins and emits graded sort answer", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<ScienceSort activity={SCI_SORT} reducedMotion={true} onAnswer={onAnswer} />);

    await user.click(screen.getByTestId("sci-chip-glass"));
    await user.click(screen.getByTestId("sci-bin-0"));
    await user.click(screen.getByTestId("sci-chip-wood"));
    await user.click(screen.getByTestId("sci-bin-1"));
    await user.click(screen.getByTestId("science-sort-done"));

    expect(onAnswer).toHaveBeenCalledWith({
      kind: "sort",
      bins: [["glass"], ["wood"]],
      counts: [1, 1],
    });
    expect(gradeAnswer(SCI_SORT, onAnswer.mock.calls[0][0]).correct).toBe(true);
  });
});
