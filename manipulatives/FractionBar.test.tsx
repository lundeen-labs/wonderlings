import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import FractionBar from "./FractionBar";
import type { Activity } from "../core/types";
import { gradeAnswer, type Answer } from "../player/kernel";

const base = { skills: ["fractions.unit"], cpa: "concrete" as const, promptAudio: "a" };

describe("FractionBar", () => {
  it("build mode commits { kind: 'fraction', numerator, denominator }", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const act: Activity = { ...base, id: "fb-1", type: "fraction_bar", mode: "build", numerator: 3, denominator: 4 };
    render(<FractionBar activity={act} reducedMotion onAnswer={onAnswer} />);
    await user.click(screen.getByTestId("fraction-seg-2"));
    expect(screen.getByTestId("fraction-readout")).toHaveTextContent("3/4");
    await user.click(screen.getByTestId("fraction-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "fraction", numerator: 3, denominator: 4 });
    expect(gradeAnswer(act, onAnswer.mock.calls[0][0]).correct).toBe(true);
  });

  it("compare mode commits choice 'a' | 'b' | 'equal'", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const act: Activity = {
      ...base,
      id: "fb-2",
      type: "fraction_bar",
      mode: "compare",
      numerator: 2,
      denominator: 3,
      otherNumerator: 1,
      otherDenominator: 4,
    };
    render(<FractionBar activity={act} reducedMotion onAnswer={onAnswer} />);
    await user.click(screen.getByTestId("fraction-choose-a"));
    expect(gradeAnswer(act, onAnswer.mock.calls[0][0]).correct).toBe(true);
  });

  it("add_unlike toggles common denominator slices and grades sum", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const act: Activity = {
      ...base,
      id: "fb-3",
      type: "fraction_bar",
      mode: "add_unlike",
      numerator: 1,
      denominator: 2,
      otherNumerator: 1,
      otherDenominator: 4,
    };
    render(<FractionBar activity={act} reducedMotion onAnswer={onAnswer} />);
    await user.click(screen.getByTestId("fraction-common-toggle"));
    await user.click(screen.getByTestId("fraction-seg-2")); // 3/4
    await user.click(screen.getByTestId("fraction-done"));
    expect(gradeAnswer(act, onAnswer.mock.calls[0][0]).correct).toBe(true);
  });
});
