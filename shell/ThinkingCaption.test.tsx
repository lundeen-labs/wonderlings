import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ThinkingCaption } from "./ThinkingCaption";

describe("ThinkingCaption", () => {
  it("shows the thinking line with its step, and nothing without one", () => {
    const { rerender } = render(<ThinkingCaption thinking={{ step: "guess_first", line: "Guess first: how many?", form: "tap_or_move" }} />);
    expect(screen.getByTestId("thinking-caption")).toHaveTextContent("Guess first: how many?");
    expect(screen.getByTestId("thinking-caption")).toHaveAttribute("data-step", "guess_first");
    rerender(<ThinkingCaption />);
    expect(screen.queryByTestId("thinking-caption")).toBeNull();
  });
});
