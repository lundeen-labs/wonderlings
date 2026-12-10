import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { CalmBreath } from "./CalmBreath";

describe("CalmBreath (the third-miss slow breath)", () => {
  it("names the place's animal but never draws a second copy of it (the guide is already in the corner)", () => {
    render(<CalmBreath speaker="atlas" motion={false} />);
    const card = screen.getByTestId("calm-support");
    expect(card).toHaveAttribute("data-speaker", "atlas");
    expect(card.querySelector("[data-animal]")).toBeNull(); // no animal drawn in the card
    expect(card).toHaveTextContent("Atlas says: let's take a slow breath together.");
    expect(card.querySelector("circle")).not.toBeNull(); // the breathing circle
  });

  it("with no speaker: the breathing picture alone, in the narrator's words", () => {
    render(<CalmBreath speaker={null} motion={false} />);
    const card = screen.getByTestId("calm-support");
    expect(card).toHaveAttribute("data-speaker", "narrator");
    expect(card.querySelector("[data-animal]")).toBeNull();
    expect(card).toHaveTextContent(/^Let's take a slow breath together\. Breathe in… and out\. Then we'll try again\.$/);
    expect(card.querySelector("circle")).not.toBeNull();
  });
});
