import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { RoundCard } from "./RoundCard";

describe("RoundCard", () => {
  it("offers a round with only the child's own last count, and says it", () => {
    const answer = vi.fn();
    const speak = vi.fn();
    render(<RoundCard offer={{ skill: "fluency.add_within_20", lastCount: 7 }} done={null} speak={speak} onAnswer={answer} onSeen={() => {}} />);
    expect(screen.getByTestId("round-card")).toHaveTextContent("Want a quick round of facts?");
    expect(screen.getByTestId("round-last")).toHaveTextContent("Last time: 7");
    expect(speak).toHaveBeenCalledWith("Want a quick round of facts? Last time you answered 7.");
    fireEvent.click(screen.getByTestId("round-no"));
    expect(answer).toHaveBeenCalledWith(false);
  });

  it("shows only the count when a round ends: no clock, nothing won", () => {
    const seen = vi.fn();
    render(<RoundCard offer={null} done={{ count: 9 }} onAnswer={() => {}} onSeen={seen} />);
    expect(screen.getByTestId("round-card")).toHaveTextContent("You answered 9!");
    expect(screen.getByTestId("round-card")).not.toHaveTextContent(/second|minute|star|coin|win/i);
    fireEvent.click(screen.getByTestId("round-ok"));
    expect(seen).toHaveBeenCalledOnce();
  });

  it("renders nothing with no offer and no count", () => {
    const { container } = render(<RoundCard offer={null} done={null} onAnswer={() => {}} onSeen={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });
});
