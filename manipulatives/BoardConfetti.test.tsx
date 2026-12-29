import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import BoardConfetti from "./BoardConfetti";

describe("BoardConfetti", () => {
  it("renders nothing when not celebrating", () => {
    render(<BoardConfetti celebrating={false} reducedMotion={false} />);
    expect(screen.queryByTestId("board-confetti")).not.toBeInTheDocument();
  });

  it("renders an animated burst when celebrating with motion allowed", () => {
    render(<BoardConfetti celebrating reducedMotion={false} bigCelebration />);
    const el = screen.getByTestId("board-confetti");
    expect(el).toHaveAttribute("data-motion", "burst");
    expect(el).toHaveAttribute("data-big", "true");
    expect(el).toHaveAttribute("aria-hidden", "true");
  });

  it("renders a still badge under reducedMotion or calmMode", () => {
    const { rerender } = render(<BoardConfetti celebrating reducedMotion />);
    expect(screen.getByTestId("board-confetti")).toHaveAttribute("data-motion", "still");
    expect(screen.getByTestId("board-confetti")).toHaveTextContent("Nice!");

    rerender(<BoardConfetti celebrating reducedMotion={false} calmMode bigCelebration />);
    expect(screen.getByTestId("board-confetti")).toHaveAttribute("data-motion", "still");
    expect(screen.getByTestId("board-confetti")).toHaveTextContent("Amazing!");
  });
});
