import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import WordBuild from "./WordBuild";
import { gradeAnswer, type Answer } from "../player/kernel";
import type { Activity } from "../core/types";

const mockSpeak = vi.fn();
vi.mock("../audio/narration", () => ({
  speakText: (...args: unknown[]) => mockSpeak(...args),
}));

const WORD_ACTIVITY: Activity = {
  id: "wb-1",
  type: "word_build",
  mode: "cvc",
  targetWord: "map",
  tiles: ["m", "a", "p", "t"],
  cue: "Build map",
  skills: ["reading.cvc"],
  cpa: "concrete",
  promptAudio: "wb",
};

describe("WordBuild", () => {
  beforeEach(() => {
    mockSpeak.mockClear();
  });

  it("builds word from tapped tiles and commits sequence graded correct", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<WordBuild activity={WORD_ACTIVITY} reducedMotion={false} onAnswer={onAnswer} />);

    await user.click(screen.getByTestId("word-tile-0"));
    await user.click(screen.getByTestId("word-tile-1"));
    await user.click(screen.getByTestId("word-tile-2"));
    expect(screen.getByTestId("word-preview")).toHaveTextContent("map");

    await user.click(screen.getByTestId("word-build-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "sequence", value: ["m", "a", "p"] });
    expect(gradeAnswer(WORD_ACTIVITY, onAnswer.mock.calls[0][0]).correct).toBe(true);
  });

  it("shows startWord in swap and chain modes", () => {
    const swapAct: Activity = { ...WORD_ACTIVITY, mode: "swap", startWord: "tap" };
    render(<WordBuild activity={swapAct} reducedMotion={true} onAnswer={vi.fn()} />);
    expect(screen.getByTestId("word-start")).toHaveTextContent("tap");
  });
});
