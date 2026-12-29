import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import RhymeMatch from "./RhymeMatch";
import { gradeAnswer, type Answer } from "../player/kernel";
import type { Activity } from "../core/types";

const mockSpeak = vi.fn();
vi.mock("../audio/narration", () => ({
  speakText: (...args: unknown[]) => mockSpeak(...args),
}));

function makeRhyme(mode: "rhyme" | "letter" | "sight" | "decode" = "rhyme"): Activity {
  return {
    id: `rm-${mode}`,
    type: "rhyme_match",
    mode,
    cue: "cat",
    cueWord: "cat",
    choices: [
      { id: "hat", label: "hat", word: "hat" },
      { id: "sun", label: "sun", word: "sun" },
    ],
    answerId: "hat",
    skills: ["reading.rhyme"],
    cpa: "concrete",
    promptAudio: "rhyme",
  };
}

describe("RhymeMatch", () => {
  beforeEach(() => {
    mockSpeak.mockClear();
  });

  it("plays cue and choice audio via speakText and emits graded choice", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const activity = makeRhyme("rhyme");
    render(<RhymeMatch activity={activity} reducedMotion={false} onAnswer={onAnswer} />);

    await user.click(screen.getByTestId("rhyme-hear-cue"));
    expect(mockSpeak).toHaveBeenCalledWith("cat", "narrator");

    await user.click(screen.getByTestId("rhyme-hear-sun"));
    expect(mockSpeak).toHaveBeenCalledWith("sun", "narrator");

    await user.click(screen.getByTestId("rhyme-choice-hat"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "choice", value: "hat" });
    expect(gradeAnswer(activity, onAnswer.mock.calls[0][0]).correct).toBe(true);
  });

  it("hides choice speaker buttons at abstract print tier", () => {
    render(
      <RhymeMatch activity={makeRhyme("decode")} cpaLevel="abstract" reducedMotion={true} onAnswer={vi.fn()} />,
    );
    expect(screen.getByTestId("rhyme-hear-cue")).toBeInTheDocument();
    expect(screen.queryByTestId("rhyme-hear-hat")).not.toBeInTheDocument();
  });

  it("supports all 4 modes: rhyme, letter, sight, decode", () => {
    for (const mode of ["rhyme", "letter", "sight", "decode"] as const) {
      const { unmount } = render(
        <RhymeMatch activity={makeRhyme(mode)} reducedMotion={false} onAnswer={vi.fn()} />,
      );
      expect(screen.getByTestId("rhyme-match")).toHaveAttribute("data-mode", mode);
      unmount();
    }
  });
});
