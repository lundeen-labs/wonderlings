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
      expect(new Set(drawn), m.id).toEqual(new Set([card.getAttribute("data-animal")])); // one animal: the station's guide
      expect(drawn, m.id).not.toContain("journey");
      unmount();
    }
  });
});
