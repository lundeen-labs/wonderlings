import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ArrayGrid from "./ArrayGrid";
import type { Activity } from "../core/types";
import { gradeAnswer, type Answer } from "../player/kernel";

const base = { skills: ["mul.array"], cpa: "concrete" as const, promptAudio: "a" };

describe("ArrayGrid", () => {
  it("commits entered count for array mode", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const act: Activity = { ...base, id: "ag-1", type: "array_grid", mode: "array", rows: 3, cols: 4 };
    render(<ArrayGrid activity={act} reducedMotion onAnswer={onAnswer} />);
    await user.click(screen.getByTestId("array-key-1"));
    await user.click(screen.getByTestId("array-key-2"));
    await user.click(screen.getByTestId("array-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 12 });
    expect(gradeAnswer(act, onAnswer.mock.calls[0][0]).correct).toBe(true);
  });

  it("supports perimeter mode and distributive split", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const act: Activity = { ...base, id: "ag-2", type: "array_grid", mode: "perimeter", rows: 2, cols: 5 };
    render(<ArrayGrid activity={act} reducedMotion onAnswer={onAnswer} />);
    await user.click(screen.getByTestId("array-key-1"));
    await user.click(screen.getByTestId("array-key-4"));
    await user.click(screen.getByTestId("array-done"));
    expect(gradeAnswer(act, onAnswer.mock.calls[0][0]).correct).toBe(true);
  });

  it("supports Grade 5 isometric volume mode with layer controls", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const act: Activity = { ...base, id: "ag-3", type: "array_grid", mode: "volume", rows: 2, cols: 3, layers: 3 };
    render(<ArrayGrid activity={act} reducedMotion onAnswer={onAnswer} />);
    await user.click(screen.getByTestId("layer-down"));
    await user.click(screen.getByTestId("layer-up"));
    await user.click(screen.getByTestId("array-key-1"));
    await user.click(screen.getByTestId("array-key-8"));
    await user.click(screen.getByTestId("array-done"));
    expect(gradeAnswer(act, onAnswer.mock.calls[0][0]).correct).toBe(true);
  });
});
