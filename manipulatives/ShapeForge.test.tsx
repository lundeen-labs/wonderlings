import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ShapeForge from "./ShapeForge";
import type { Activity } from "../core/types";
import { gradeAnswer, type Answer } from "../player/kernel";

const base = { skills: ["geometry.shapes"], cpa: "concrete" as const, promptAudio: "a" };

describe("ShapeForge", () => {
  it("identify commits choice string matching target", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const act: Activity = {
      ...base,
      id: "sf-1",
      type: "shape_forge",
      mode: "identify",
      shapes: ["triangle", "hexagon", "square"],
      target: "hexagon",
    };
    render(<ShapeForge activity={act} reducedMotion onAnswer={onAnswer} />);
    await user.click(screen.getByTestId("shape-choice-hexagon"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "choice", value: "hexagon" });
    expect(gradeAnswer(act, onAnswer.mock.calls[0][0]).correct).toBe(true);
  });

  it("sides commits numeric count", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const act: Activity = {
      ...base,
      id: "sf-2",
      type: "shape_forge",
      mode: "sides",
      shapes: ["pentagon"],
      target: 5,
    };
    render(<ShapeForge activity={act} reducedMotion onAnswer={onAnswer} />);
    await user.click(screen.getByTestId("shape-num-5"));
    await user.click(screen.getByTestId("shape-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 5 });
    expect(gradeAnswer(act, onAnswer.mock.calls[0][0]).correct).toBe(true);
  });

  it("dimension commits 2D or 3D", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const act: Activity = {
      ...base,
      id: "sf-3",
      type: "shape_forge",
      mode: "dimension",
      shapes: ["cube"],
      target: "3D",
    };
    render(<ShapeForge activity={act} reducedMotion onAnswer={onAnswer} />);
    await user.click(screen.getByTestId("shape-choice-3D"));
    expect(gradeAnswer(act, onAnswer.mock.calls[0][0]).correct).toBe(true);
  });
});
