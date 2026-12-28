import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import NumberPath, { passedPearls, ringedPearls } from "./NumberPath";
import type { Activity } from "../core/types";
import type { Answer } from "../player/kernel";
import { gradeAnswer } from "../player/kernel";

function path(start: number, target: number, step: 1 | 10, cpa: Activity["cpa"] = "concrete"): Activity {
  return { id: "np", type: "number_path", start, target, step, skills: ["number_sense.count_120"], cpa, promptAudio: "a", place: "octopus_cave" };
}

function setup(activity: Activity, extra: { cpaLevel?: Activity["cpa"]; onUntouchedDone?: () => void } = {}) {
  const onAnswer = vi.fn<(a: Answer) => void>();
  render(<NumberPath activity={activity} reducedMotion onAnswer={onAnswer} {...extra} />);
  return { onAnswer, user: userEvent.setup() };
}

describe("NumberPath (Octopus Cave's pearl path)", () => {
  it("shows a window of three strings of ten, every pearl a button named by its number, Inky on the start", () => {
    setup(path(98, 102, 1));
    const pearls = screen.getAllByRole("button", { name: /^pearl \d+/ });
    expect(pearls).toHaveLength(30);
    expect(pearls[0]).toHaveAccessibleName("pearl 91");
    expect(pearls[29]).toHaveAccessibleName("pearl 120");
    expect(screen.getByTestId("pearl-98")).toHaveAccessibleName("pearl 98, Inky is here, start");
    expect(screen.getByTestId("inky")).toHaveAccessibleName("Inky the octopus, on 98");
    expect(screen.getByTestId("number-path")).toHaveAttribute("data-tier", "concrete");
  });

  it("moves Inky pearl by pearl with the arrow keys, across the end of a string, and commits the pearl", async () => {
    const { onAnswer, user } = setup(path(98, 102, 1));
    screen.getByTestId("inky").focus();
    for (let i = 0; i < 4; i++) await user.keyboard("{ArrowRight}");
    expect(screen.getByTestId("inky")).toHaveAccessibleName("Inky the octopus, on 102");
    expect(screen.getByTestId("pearl-path-live")).toHaveTextContent("Inky on pearl 102");
    for (const n of [99, 100, 101, 102]) expect(screen.getByTestId(`pearl-${n}`)).toHaveAttribute("data-lit", "true"); // the count is drawn
    await user.click(screen.getByTestId("numberpath-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "position", value: 102 });
    expect(gradeAnswer(path(98, 102, 1), onAnswer.mock.calls[0][0]).correct).toBe(true);
  });

  it("moves one string down or up with the step buttons and the up and down arrows (ten more, ten less)", async () => {
    const { onAnswer, user } = setup(path(46, 56, 10));
    await user.click(screen.getByRole("button", { name: "Down one string: ten more" }));
    expect(screen.getByTestId("inky")).toHaveAccessibleName("Inky the octopus, on 56");
    screen.getByTestId("inky").focus();
    await user.keyboard("{ArrowUp}{ArrowUp}");
    expect(screen.getByTestId("inky")).toHaveAccessibleName("Inky the octopus, on 36");
    await user.keyboard("{ArrowUp}"); // 26 is off the window: Inky stays
    expect(screen.getByTestId("inky")).toHaveAccessibleName("Inky the octopus, on 36");
    expect(screen.getByRole("button", { name: "Up one string: ten less" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "On one pearl" }));
    await user.click(screen.getByTestId("numberpath-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "position", value: 37 });
  });

  it("swims Inky to a tapped pearl", async () => {
    const { onAnswer, user } = setup(path(38, 41, 1));
    await user.click(screen.getByTestId("pearl-41"));
    expect(screen.getByTestId("pearl-41")).toHaveAttribute("data-here", "true");
    await user.click(screen.getByTestId("numberpath-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "position", value: 41 });
  });

  it("asks for a hint instead of grading an untouched path", async () => {
    const onUntouchedDone = vi.fn();
    const { onAnswer, user } = setup(path(38, 41, 1), { onUntouchedDone });
    await user.click(screen.getByTestId("numberpath-done"));
    expect(onUntouchedDone).toHaveBeenCalledOnce();
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it("keeps Inky's cave and pearls on the pictorial tier, with the same moves", async () => {
    const { onAnswer, user } = setup(path(41, 38, 1, "pictorial"));
    expect(screen.getByTestId("number-path")).toHaveAttribute("data-tier", "pictorial");
    expect(screen.getByTestId("inky-art")).toBeInTheDocument();
    expect(screen.getByTestId("inky")).toHaveAccessibleName("Inky the octopus, on 41");
    expect(screen.getByTestId("pearl-41")).toHaveAccessibleName("pearl 41, Inky is here, start");
    await user.click(screen.getByRole("button", { name: "Back one pearl" }));
    await user.click(screen.getByRole("button", { name: "Back one pearl" }));
    await user.click(screen.getByRole("button", { name: "Back one pearl" }));
    await user.click(screen.getByTestId("numberpath-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "position", value: 38 });
  });

  it("asks for the number in the box on the abstract tier", async () => {
    const { onAnswer, user } = setup(path(96, 106, 10), { cpaLevel: "abstract" });
    expect(screen.getByTestId("number-path")).toHaveAttribute("data-tier", "abstract");
    for (const d of ["1", "0", "6"]) await user.click(screen.getByRole("button", { name: d }));
    await user.click(screen.getByRole("button", { name: /done/i }));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "position", value: 106 });
  });

  it("rings the pearls a hint points at", () => {
    render(<NumberPath activity={path(38, 41, 1)} reducedMotion onAnswer={vi.fn()} hintHighlight={{ kind: "pulse-ticks", from: 38, to: 41 }} />);
    expect(screen.getAllByTestId("hint-ring").map((r) => r.getAttribute("data-pearl"))).toEqual(["38", "39", "40", "41"]);
  });
});

describe("pearl path helpers", () => {
  it("lists the pearls passed, start excluded and Inky's pearl included, either way", () => {
    expect(passedPearls(98, 101)).toEqual([99, 100, 101]);
    expect(passedPearls(41, 38)).toEqual([40, 39, 38]);
    expect(passedPearls(5, 5)).toEqual([]);
  });

  it("rings a run of pearls or one pearl, only among those shown", () => {
    const shown = [31, 32, 33, 34, 35];
    expect([...ringedPearls({ kind: "pulse-ticks", from: 34, to: 30 }, shown)]).toEqual([31, 32, 33, 34]);
    expect([...ringedPearls({ kind: "pulse-snap", snapId: "pearl-33" }, shown)]).toEqual([33]);
    expect([...ringedPearls({ kind: "pulse-snap", snapId: "pearl-99" }, shown)]).toEqual([]);
    expect([...ringedPearls(undefined, shown)]).toEqual([]);
  });
});
