import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ScienceLab from "./ScienceLab";
import { gradeAnswer, type Answer } from "../player/kernel";
import type { Activity } from "../core/types";

const mockSpeak = vi.fn();
vi.mock("../audio/narration", () => ({
  speakText: (...args: unknown[]) => mockSpeak(...args),
}));

const LAB_ACTIVITY: Activity = {
  id: "sl-1",
  type: "science_lab",
  sim: "push_pull",
  controlLabel: "Choose push strength",
  options: [
    { id: "gentle", label: "Gentle push", effect: "Cart rolls a short way." },
    { id: "medium", label: "Medium push", effect: "Cart stops at the flag." },
    { id: "big", label: "Big push", effect: "Cart rolls past the flag." },
  ],
  targetOptionId: "medium",
  predictQuestion: "Which push will reach the green flag?",
  observeFact: "Stronger pushes send the cart farther.",
  explainOptions: [
    { id: "e1", label: "A medium push gives just enough motion." },
    { id: "e2", label: "The cart only likes yellow." },
  ],
  explainAnswerId: "e1",
  skills: ["science.push_pull"],
  cpa: "concrete",
  promptAudio: "sl",
};

describe("ScienceLab", () => {
  beforeEach(() => {
    mockSpeak.mockClear();
  });

  it("walks through Predict -> Run -> Observe -> Explain and emits graded simRun", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<ScienceLab activity={LAB_ACTIVITY} reducedMotion={false} onAnswer={onAnswer} />);

    await user.click(screen.getByTestId("predict-big"));
    await user.click(screen.getByTestId("lab-opt-medium"));

    expect(screen.getByTestId("lab-observe")).toBeInTheDocument();
    expect(mockSpeak).toHaveBeenCalled();

    await user.click(screen.getByTestId("explain-e1"));
    await user.click(screen.getByTestId("science-lab-done"));

    expect(onAnswer).toHaveBeenCalledWith({
      kind: "simRun",
      optionId: "medium",
      explainId: "e1",
    });
    expect(gradeAnswer(LAB_ACTIVITY, onAnswer.mock.calls[0][0]).correct).toBe(true);
  });

  it("renders erosion soil-loss percentage visually for erosion_defense", async () => {
    const user = userEvent.setup();
    const erosionAct: Activity = {
      ...LAB_ACTIVITY,
      id: "sl-erosion",
      sim: "erosion_defense",
      options: [{ id: "roots", label: "Plant roots", effect: "Roots hold soil in place." }],
      targetOptionId: "roots",
    };
    render(<ScienceLab activity={erosionAct} reducedMotion={true} onAnswer={vi.fn()} />);
    await user.click(screen.getByTestId("lab-opt-roots"));
    expect(screen.getByTestId("lab-observe")).toHaveTextContent("22%");
  });
});
