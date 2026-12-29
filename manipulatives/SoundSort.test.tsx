import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SoundSort from "./SoundSort";
import { gradeAnswer, type Answer } from "../player/kernel";
import type { Activity } from "../core/types";

const mockSpeak = vi.fn();
vi.mock("../audio/narration", () => ({
  speakText: (...args: unknown[]) => mockSpeak(...args),
}));

const SORT_ACTIVITY: Activity = {
  id: "ss-1",
  type: "sound_sort",
  mode: "digraph",
  bins: ["sh", "ch"],
  items: [
    { id: "i1", word: "ship", bin: "sh" },
    { id: "i2", word: "chip", bin: "ch" },
  ],
  skills: ["reading.digraph"],
  cpa: "concrete",
  promptAudio: "ss",
};

describe("SoundSort", () => {
  beforeEach(() => {
    mockSpeak.mockClear();
  });

  it("supports tap-to-select and tap-to-bin sorting with item IDs", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<SoundSort activity={SORT_ACTIVITY} reducedMotion={false} onAnswer={onAnswer} />);

    await user.click(screen.getByTestId("sort-chip-i1"));
    expect(mockSpeak).toHaveBeenCalledWith("ship", "narrator");
    await user.click(screen.getByTestId("sound-bin-0"));

    await user.click(screen.getByTestId("sort-chip-i2"));
    await user.click(screen.getByTestId("sound-bin-1"));

    await user.click(screen.getByTestId("sound-sort-done"));
    expect(onAnswer).toHaveBeenCalledWith({
      kind: "sort",
      bins: [["i1"], ["i2"]],
      counts: [1, 1],
    });
    expect(gradeAnswer(SORT_ACTIVITY, onAnswer.mock.calls[0][0]).correct).toBe(true);
  });

  it("calls onUntouchedDone when Done pressed with zero items placed", async () => {
    const user = userEvent.setup();
    const onUntouched = vi.fn();
    render(
      <SoundSort activity={SORT_ACTIVITY} reducedMotion={false} onUntouchedDone={onUntouched} onAnswer={vi.fn()} />,
    );
    await user.click(screen.getByTestId("sound-sort-done"));
    expect(onUntouched).toHaveBeenCalledTimes(1);
  });
});
