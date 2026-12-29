import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SentenceBuild from "./SentenceBuild";
import { gradeAnswer, type Answer } from "../player/kernel";
import type { Activity } from "../core/types";

const mockSpeak = vi.fn();
vi.mock("../audio/narration", () => ({
  speakText: (...args: unknown[]) => mockSpeak(...args),
}));

const BUILD_ACTIVITY: Activity = {
  id: "sen-b",
  type: "sentence_build",
  mode: "build",
  tokens: ["runs", "Pip", "fast"],
  answerTokens: ["Pip", "runs", "fast"],
  skills: ["reading.syntax"],
  cpa: "pictorial",
  promptAudio: "sb",
};

const COMP_ACTIVITY: Activity = {
  id: "sen-c",
  type: "sentence_build",
  mode: "comprehend",
  passage: "The heron waited quietly by the calm pond until dawn.",
  question: "Where did the heron wait?",
  tokens: [],
  answerTokens: [],
  choices: [
    { id: "a", label: "By the calm pond" },
    { id: "b", label: "Inside a volcano" },
  ],
  answerId: "a",
  skills: ["reading.comprehend"],
  cpa: "abstract",
  promptAudio: "sc",
};

describe("SentenceBuild", () => {
  beforeEach(() => {
    mockSpeak.mockClear();
  });

  it("orders word tiles and emits exact sequence in build mode", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<SentenceBuild activity={BUILD_ACTIVITY} reducedMotion={false} onAnswer={onAnswer} />);

    await user.click(screen.getByTestId("sentence-token-1"));
    await user.click(screen.getByTestId("sentence-token-0"));
    await user.click(screen.getByTestId("sentence-token-2"));
    await user.click(screen.getByTestId("sentence-done"));

    expect(onAnswer).toHaveBeenCalledWith({ kind: "sequence", value: ["Pip", "runs", "fast"] });
    expect(gradeAnswer(BUILD_ACTIVITY, onAnswer.mock.calls[0][0]).correct).toBe(true);
  });

  it("renders passage + choice cards in comprehend mode and grades choice", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<SentenceBuild activity={COMP_ACTIVITY} reducedMotion={true} onAnswer={onAnswer} />);

    expect(screen.getByTestId("sentence-passage")).toHaveTextContent("calm pond");
    await user.click(screen.getByTestId("sentence-hear"));
    expect(mockSpeak).toHaveBeenCalled();

    await user.click(screen.getByTestId("sentence-choice-a"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "choice", value: "a" });
    expect(gradeAnswer(COMP_ACTIVITY, onAnswer.mock.calls[0][0]).correct).toBe(true);
  });
});
