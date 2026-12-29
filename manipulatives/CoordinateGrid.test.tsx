import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CoordinateGrid from "./CoordinateGrid";
import type { Activity } from "../core/types";
import { gradeAnswer, type Answer } from "../player/kernel";

const base = { skills: ["coord.plot"], cpa: "concrete" as const, promptAudio: "a" };

describe("CoordinateGrid", () => {
  it("plot mode selects an intersection and commits { kind: 'coords', x, y }", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const act: Activity = { ...base, id: "cg-1", type: "coordinate_grid", mode: "plot", gridMax: 5, targetX: 2, targetY: 4 };
    render(<CoordinateGrid activity={act} reducedMotion onAnswer={onAnswer} />);
    await user.click(screen.getByTestId("grid-pt-2-4"));
    expect(screen.getByTestId("grid-readout")).toHaveTextContent("(2, 4)");
    await user.click(screen.getByTestId("grid-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "coords", x: 2, y: 4 });
    expect(gradeAnswer(act, onAnswer.mock.calls[0][0]).correct).toBe(true);
  });

  it("read mode dials x and y steppers to match plotted star", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const act: Activity = { ...base, id: "cg-2", type: "coordinate_grid", mode: "read", gridMax: 5, targetX: 3, targetY: 1 };
    render(<CoordinateGrid activity={act} reducedMotion onAnswer={onAnswer} />);
    await user.click(screen.getByTestId("grid-x-plus"));
    await user.click(screen.getByTestId("grid-x-plus"));
    await user.click(screen.getByTestId("grid-x-plus"));
    await user.click(screen.getByTestId("grid-y-plus"));
    await user.click(screen.getByTestId("grid-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "coords", x: 3, y: 1 });
    expect(gradeAnswer(act, onAnswer.mock.calls[0][0]).correct).toBe(true);
  });

  it("line_plot mode toggles multiple points and grades correctly", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const act: Activity = {
      ...base,
      id: "cg-3",
      type: "coordinate_grid",
      mode: "line_plot",
      gridMax: 4,
      targetX: 1,
      targetY: 1,
      points: [{ x: 1, y: 1 }, { x: 3, y: 2 }],
    };
    render(<CoordinateGrid activity={act} reducedMotion onAnswer={onAnswer} />);
    await user.click(screen.getByTestId("grid-pt-1-1"));
    await user.click(screen.getByTestId("grid-pt-3-2"));
    await user.click(screen.getByTestId("grid-done"));
    expect(gradeAnswer(act, onAnswer.mock.calls[0][0]).correct).toBe(true);
  });
});
