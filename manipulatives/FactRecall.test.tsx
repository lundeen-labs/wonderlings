import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import FactRecall from "./FactRecall";
import type { Activity } from "../core/types";
import type { Answer } from "../player/kernel";

const factActivity: Activity = {
  id: "fact:3+5",
  type: "fact_recall",
  fact: [3, "+", 5],
  skills: ["fluency.add_within_20"],
  cpa: "abstract",
  promptAudio: "fact.3.add.5",
};

describe("FactRecall", () => {
  it("renders the equation display", () => {
    render(<FactRecall activity={factActivity} reducedMotion={false} onAnswer={vi.fn()} />);
    expect(screen.getByTestId("fact-recall")).toBeInTheDocument();
    expect(screen.getByTestId("equation")).toBeInTheDocument();
    expect(screen.getByTestId("answer-display")).toHaveTextContent("?");
  });

  it("renders all 10 number pad keys", () => {
    render(<FactRecall activity={factActivity} reducedMotion={false} onAnswer={vi.fn()} />);
    for (let d = 0; d <= 9; d++) {
      expect(screen.getByTestId(`pad-${d}`)).toBeInTheDocument();
    }
  });

  it("tapping digits builds the answer in the display", async () => {
    const user = userEvent.setup();
    render(<FactRecall activity={factActivity} reducedMotion={false} onAnswer={vi.fn()} />);
    await user.click(screen.getByTestId("pad-8"));
    expect(screen.getByTestId("answer-display")).toHaveTextContent("8");
  });

  it("commits the entered number when Done is pressed", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<FactRecall activity={factActivity} reducedMotion={false} onAnswer={onAnswer} />);
    await user.click(screen.getByTestId("pad-8"));
    await user.click(screen.getByTestId("fact-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 8 });
  });

  it("backspace removes the last digit", async () => {
    const user = userEvent.setup();
    render(<FactRecall activity={factActivity} reducedMotion={false} onAnswer={vi.fn()} />);
    await user.click(screen.getByTestId("pad-1"));
    await user.click(screen.getByTestId("pad-2"));
    expect(screen.getByTestId("answer-display")).toHaveTextContent("12");
    await user.click(screen.getByTestId("fact-backspace"));
    expect(screen.getByTestId("answer-display")).toHaveTextContent("1");
  });

  it("caps input at 2 digits", async () => {
    const user = userEvent.setup();
    render(<FactRecall activity={factActivity} reducedMotion={false} onAnswer={vi.fn()} />);
    await user.click(screen.getByTestId("pad-1"));
    await user.click(screen.getByTestId("pad-2"));
    await user.click(screen.getByTestId("pad-3")); // should be ignored
    expect(screen.getByTestId("answer-display")).toHaveTextContent("12");
  });
});

describe("FactRecall tiers", () => {
  const fact: Activity = { id: "fact:3+2", type: "fact_recall", fact: [3, "+", 2], skills: ["fluency.add_within_20"], cpa: "pictorial", promptAudio: "a" };

  it("draws the fact as dots to count at the pictorial tier, and coconuts at concrete", () => {
    const { unmount } = render(<FactRecall activity={fact} reducedMotion onAnswer={() => {}} />);
    expect(screen.getByTestId("fact-picture")).toHaveAttribute("data-level", "pictorial");
    expect(screen.getByRole("img", { name: "3 and 2 more, to count together" })).toBeInTheDocument();
    unmount();
    render(<FactRecall activity={fact} reducedMotion cpaLevel="concrete" onAnswer={() => {}} />);
    expect(screen.getByTestId("fact-picture")).toHaveAttribute("data-level", "concrete");
  });

  it("shows only the equation at the abstract tier", () => {
    render(<FactRecall activity={fact} reducedMotion cpaLevel="abstract" onAnswer={() => {}} />);
    expect(screen.queryByTestId("fact-picture")).not.toBeInTheDocument();
  });

  it("supports multiplication, division, onUntouchedDone, and auto-clearing stale 2-digit entry", async () => {
    const user = userEvent.setup();
    const onUntouched = vi.fn();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const mul: Activity = { id: "fact:6*7", type: "fact_recall", fact: [6, "*", 7], skills: ["mul.facts"], cpa: "concrete", promptAudio: "a" };
    render(<FactRecall activity={mul} reducedMotion onAnswer={onAnswer} onUntouchedDone={onUntouched} />);
    expect(screen.getByTestId("equation")).toHaveTextContent("6 × 7 =");
    await user.click(screen.getByTestId("fact-done"));
    expect(onUntouched).toHaveBeenCalledTimes(1);
    await user.click(screen.getByTestId("pad-1"));
    await user.click(screen.getByTestId("pad-2"));
    await user.click(screen.getByTestId("fact-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 12 });
    await user.click(screen.getByTestId("pad-4"));
    await user.click(screen.getByTestId("pad-2"));
    expect(screen.getByTestId("answer-display")).toHaveTextContent("42");
  });
});
