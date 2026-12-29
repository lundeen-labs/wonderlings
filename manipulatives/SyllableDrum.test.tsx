import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SyllableDrum from "./SyllableDrum";
import { gradeAnswer, type Answer } from "../player/kernel";
import type { Activity } from "../core/types";

const mockSpeak = vi.fn();
vi.mock("../audio/narration", () => ({
  speakText: (...args: unknown[]) => mockSpeak(...args),
}));

const CLAP_ACTIVITY: Activity = {
  id: "sd-clap",
  type: "syllable_drum",
  mode: "clap",
  word: "banana",
  syllables: ["ba", "na", "na"],
  skills: ["reading.syllable"],
  cpa: "concrete",
  promptAudio: "sd",
};

const SPLIT_ACTIVITY: Activity = {
  id: "sd-split",
  type: "syllable_drum",
  mode: "split",
  word: "sunset",
  syllables: ["sun", "set"],
  choices: [["su", "nset"], ["sun", "set"]],
  skills: ["reading.syllable"],
  cpa: "pictorial",
  promptAudio: "sd",
};

describe("SyllableDrum", () => {
  beforeEach(() => {
    mockSpeak.mockClear();
  });

  it("counts beats in clap mode and commits matching count", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<SyllableDrum activity={CLAP_ACTIVITY} reducedMotion={false} onAnswer={onAnswer} />);

    await user.click(screen.getByTestId("drum-hear"));
    expect(mockSpeak).toHaveBeenCalledWith("banana", "narrator");

    await user.click(screen.getByTestId("drum-beat"));
    await user.click(screen.getByTestId("drum-beat"));
    await user.click(screen.getByTestId("drum-beat"));
    await user.click(screen.getByTestId("syllable-done"));

    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 3 });
    expect(gradeAnswer(CLAP_ACTIVITY, onAnswer.mock.calls[0][0]).correct).toBe(true);
  });

  it("supports splitting via splitter blades in split mode", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<SyllableDrum activity={SPLIT_ACTIVITY} reducedMotion={true} onAnswer={onAnswer} />);

    await user.click(screen.getByTestId("split-gap-3"));
    await user.click(screen.getByTestId("syllable-done"));

    expect(onAnswer).toHaveBeenCalledWith({ kind: "sequence", value: ["sun", "set"] });
    expect(gradeAnswer(SPLIT_ACTIVITY, onAnswer.mock.calls[0][0]).correct).toBe(true);
  });

  it("supports quick-pick split choices", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<SyllableDrum activity={SPLIT_ACTIVITY} reducedMotion={false} onAnswer={onAnswer} />);

    await user.click(screen.getByTestId("split-choice-1"));
    await user.click(screen.getByTestId("syllable-done"));

    expect(onAnswer).toHaveBeenCalledWith({ kind: "sequence", value: ["sun", "set"] });
  });
});
