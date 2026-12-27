// Tests for shell/LevelBanner.tsx: the endless-play cue shows words and a star, never a number.
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { LevelBanner } from "./LevelBanner";
import { computeLadderState } from "../mastery/ladder";

const ladder = computeLadderState("number_meadow", ["number_sense.count"], [], {});

describe("LevelBanner", () => {
  it("renders nothing outside endless play", () => {
    const { container } = render(<LevelBanner ladder={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("says Bonus play and shows no level number, count, score or timer", () => {
    render(<LevelBanner ladder={{ ...ladder, level: 7, solvedInLevel: 3 }} />);
    const banner = screen.getByTestId("level-banner");
    expect(banner).toHaveAccessibleName("Bonus play");
    expect(banner.textContent).toBe("Bonus play");
    expect(banner.textContent).not.toMatch(/\d/);
  });

  it("adds a gentle tag on a stretch level, still without a number", () => {
    render(<LevelBanner ladder={{ ...ladder, level: 10, isChallengeLevel: true }} />);
    const banner = screen.getByTestId("level-banner");
    expect(banner).toHaveAttribute("data-challenge", "true");
    expect(banner).toHaveAccessibleName("Bonus play: a tricky one");
    expect(banner.textContent).not.toMatch(/\d/);
  });
});
