import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ThinkingCaption } from "./ThinkingCaption";

describe("ThinkingCaption", () => {
  it("shows the thinking line with its step, and nothing without one", () => {
    const { rerender } = render(<ThinkingCaption thinking={{ step: "guess_first", line: "Guess first: how many?", form: "tap_or_move", readAloud: "always" }} />);
    expect(screen.getByTestId("thinking-caption")).toHaveTextContent("Guess first: how many?");
    expect(screen.getByTestId("thinking-caption")).toHaveAttribute("data-step", "guess_first");
    rerender(<ThinkingCaption />);
    expect(screen.queryByTestId("thinking-caption")).toBeNull();
  });

  it("K-1: no hear button (the line is read after the ask); 2nd-5th: a 56 px hear button in the place's voice", () => {
    const hear = vi.fn();
    const { rerender } = render(<ThinkingCaption thinking={{ step: "guess_first", line: "Guess first", form: "tap_or_move", readAloud: "always" }} onHear={hear} />);
    expect(screen.queryByTestId("thinking-hear")).toBeNull();
    rerender(<ThinkingCaption thinking={{ step: "show_why", line: "Show why", form: "pick_reason", choices: ["a", "b"], readAloud: "on_ask" }} onHear={hear} />);
    fireEvent.click(screen.getByTestId("thinking-hear"));
    expect(hear).toHaveBeenCalledWith("Show why");
    expect(screen.getByTestId("thinking-hear").className).toContain("min-h-14");
  });

  it("2nd-3rd pick one reason; 4th-5th build the reason from its parts in order (step 5 grades it)", () => {
    const reason = vi.fn();
    const { rerender } = render(<ThinkingCaption thinking={{ step: "show_why", line: "Why?", form: "pick_reason", choices: ["more", "less"], readAloud: "on_ask" }} onReason={reason} />);
    fireEvent.click(screen.getByTestId("thinking-choice-1"));
    expect(reason).toHaveBeenLastCalledWith("less");
    rerender(<ThinkingCaption key="b" thinking={{ step: "show_why", line: "Why?", form: "build_reason", choices: ["it is", "ten"], readAloud: "on_tap" }} onReason={reason} />);
    fireEvent.click(screen.getByTestId("thinking-choice-0"));
    fireEvent.click(screen.getByTestId("thinking-choice-1"));
    expect(reason).toHaveBeenLastCalledWith("it is ten");
  });
});
