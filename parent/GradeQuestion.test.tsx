import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import GradeQuestion from "./GradeQuestion";

describe("parent/GradeQuestion", () => {
  it("names the child (or Child N), says progress stays, and answers with a grade or null", async () => {
    const onAnswer = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<GradeQuestion kid={{ id: "child-1", name: "Mia" }} index={0} onAnswer={onAnswer} />);
    expect(screen.getByRole("heading")).toHaveTextContent("Which grade is Mia in?");
    expect(screen.getByTestId("grade-question-note")).toHaveTextContent("Every bit of Mia's progress stays as it is");
    await user.click(screen.getByTestId("grade-K"));
    expect(onAnswer).toHaveBeenLastCalledWith("K");
    expect(screen.getByTestId("grade-skip")).toHaveTextContent("Not now");
    await user.click(screen.getByTestId("grade-skip"));
    expect(onAnswer).toHaveBeenLastCalledWith(null);
    rerender(<GradeQuestion kid={{ id: "child-2", name: null }} index={1} onAnswer={onAnswer} />);
    expect(screen.getByRole("heading")).toHaveTextContent("Which grade is Child 2 in?");
  });
});
