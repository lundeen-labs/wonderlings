import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SoundBoxes from "./SoundBoxes";
import { gradeAnswer, type Answer } from "../player/kernel";
import type { Activity } from "../core/types";

const mockSpeak = vi.fn();
vi.mock("../audio/narration", () => ({
  speakText: (...args: unknown[]) => mockSpeak(...args),
}));

const BOX_ACTIVITY: Activity = {
  id: "sb-1",
  type: "sound_boxes",
  word: "cat",
  phonemes: ["k", "a", "t"],
  boxCount: 3,
  skills: ["reading.segment"],
  cpa: "concrete",
  promptAudio: "sb",
};

describe("SoundBoxes", () => {
  beforeEach(() => {
    mockSpeak.mockClear();
  });

  it("renders at least one extra plank so sound count cannot be guessed", () => {
    render(<SoundBoxes activity={BOX_ACTIVITY} reducedMotion={false} onAnswer={vi.fn()} />);
    expect(screen.getByTestId("sound-box-3")).toBeInTheDocument();
  });

  it("pushes pebbles, sweeps to blend, and commits exact phoneme count", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<SoundBoxes activity={BOX_ACTIVITY} reducedMotion={true} onAnswer={onAnswer} />);

    await user.click(screen.getByTestId("boxes-push"));
    await user.click(screen.getByTestId("boxes-push"));
    await user.click(screen.getByTestId("sound-box-2"));
    await user.click(screen.getByTestId("boxes-sweep"));
    expect(mockSpeak).toHaveBeenCalledWith("cat", "narrator");

    await user.click(screen.getByTestId("sound-boxes-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 3 });
    expect(gradeAnswer(BOX_ACTIVITY, onAnswer.mock.calls[0][0]).correct).toBe(true);
  });
});
