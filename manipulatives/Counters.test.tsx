import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Counters from "./Counters";
import type { Activity } from "../core/types";
import type { Answer } from "../player/kernel";

function makeActivity(a: number, b: number): Activity {
  return {
    id: "cq",
    type: "compare_quantity",
    a,
    b,
    skills: ["number_sense.compare"],
    cpa: "concrete",
    promptAudio: "a",
  };
}

describe("Counters (compare_quantity)", () => {
  it("commits value 'a' once when A-has-more is chosen", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<Counters activity={makeActivity(5, 2)} reducedMotion={false} onAnswer={onAnswer} />);

    await user.click(screen.getByTestId("choose-a"));

    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith({ kind: "choice", value: "a" });
  });

  it("commits value 'equal' when Same is chosen for equal groups", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<Counters activity={makeActivity(3, 3)} reducedMotion={false} onAnswer={onAnswer} />);

    await user.click(screen.getByTestId("choose-equal"));

    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith({ kind: "choice", value: "equal" });
  });

  it("renders exactly `a` dots in group A and `b` dots in group B", () => {
    render(<Counters activity={makeActivity(5, 2)} reducedMotion={false} onAnswer={vi.fn()} />);

    expect(screen.getAllByTestId("a-dot")).toHaveLength(5);
    expect(screen.getAllByTestId("b-dot")).toHaveLength(2);
  });

  it("commits value 'b' when B-has-more is chosen (renderer does not grade)", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    // a > b here, but the renderer must commit exactly what the child taps.
    render(<Counters activity={makeActivity(7, 1)} reducedMotion={false} onAnswer={onAnswer} />);

    await user.click(screen.getByTestId("choose-b"));

    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith({ kind: "choice", value: "b" });
  });

  it("tapping a bunch card answers for that bunch: bunch B is a real button (Tyler: tapping bunch B did nothing)", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<Counters activity={makeActivity(2, 5)} reducedMotion={false} onAnswer={onAnswer} />);

    const bunchB = screen.getByTestId("group-b");
    expect(bunchB.tagName).toBe("BUTTON");
    expect(bunchB).toHaveAccessibleName("bunch B has 5 bananas. Bunch B has more");
    await user.click(bunchB);
    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith({ kind: "choice", value: "b" });

    await user.click(screen.getByTestId("group-a"));
    expect(onAnswer).toHaveBeenLastCalledWith({ kind: "choice", value: "a" });
  });

  it("a bunch card answers from the keyboard too (Tab to it, Enter)", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<Counters activity={makeActivity(2, 5)} reducedMotion={false} onAnswer={onAnswer} />);
    await user.tab(); // bunch A
    await user.tab(); // bunch B
    expect(screen.getByTestId("group-b")).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(onAnswer).toHaveBeenCalledWith({ kind: "choice", value: "b" });
  });

  it("keeps the three answer buttons, with their names", () => {
    render(<Counters activity={makeActivity(2, 5)} reducedMotion={false} onAnswer={vi.fn()} />);
    expect(screen.getByTestId("choose-a")).toHaveAccessibleName("bunch A has more");
    expect(screen.getByTestId("choose-equal")).toHaveAccessibleName("they are the same");
    expect(screen.getByTestId("choose-b")).toHaveAccessibleName("bunch B has more");
  });

  it("an empty bunch says 'no bananas' instead of showing a blank mat", () => {
    render(<Counters activity={makeActivity(0, 3)} reducedMotion={false} onAnswer={vi.fn()} />);
    expect(screen.getByTestId("a-empty")).toHaveTextContent("no bananas");
    expect(screen.queryAllByTestId("a-dot")).toHaveLength(0);
    expect(screen.getByTestId("group-a")).toHaveAccessibleName("bunch A has 0 bananas. Bunch A has more");
    expect(screen.queryByTestId("b-empty")).not.toBeInTheDocument();
  });

  it("supports numerals mode, custom labels, and hint highlight ring", () => {
    const act: Activity = {
      id: "cq-num",
      type: "compare_quantity",
      a: 24,
      b: 19,
      aLabel: "Oasis A",
      bLabel: "Oasis B",
      mode: "numerals",
      skills: ["compare.numerals"],
      cpa: "abstract",
      promptAudio: "a",
    };
    render(<Counters activity={act} reducedMotion onAnswer={vi.fn()} hintHighlight={{ kind: "pulse-cells", cells: [0] }} />);
    expect(screen.getByTestId("a-numeral")).toHaveTextContent("24");
    expect(screen.getByTestId("b-numeral")).toHaveTextContent("19");
    expect(screen.queryAllByTestId("a-dot")).toHaveLength(0);
    expect(screen.getByTestId("group-a")).toHaveAttribute("data-highlight", "true");
    expect(screen.getByTestId("choose-a")).toHaveTextContent("Oasis A more");
  });
});
