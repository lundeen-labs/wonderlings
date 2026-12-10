import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { WONDERLINGS } from "./catalog";
import { FriendshipMoment } from "./FriendshipMoment";

describe("FriendshipMoment", () => {
  it("shows only the mastered skill's own place animal: no butterfly flies in from elsewhere", () => {
    for (const m of WONDERLINGS) {
      const { unmount } = render(<FriendshipMoment earned={[m]} owned={new Set([m.id])} reducedMotion calmMode />);
      const card = screen.getByTestId("celebration");
      const drawn = [...card.querySelectorAll("[data-animal]")].map((el) => el.getAttribute("data-animal"));
      for (const animal of drawn) expect(animal, m.id).toBe(card.getAttribute("data-animal")); // at most one animal, the station's guide (none while SHOW_PLAY_GUIDES is off)
      expect(drawn, m.id).not.toContain("journey");
      unmount();
    }
  });
});
