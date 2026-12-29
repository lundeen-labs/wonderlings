// The World map: 14 land buttons, one dot per area, counts in words, Newton on the current land,
// the paintbrush on lands being painted, and a tap opens the land.
import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LANDS } from "../story/lands";
import { storyState } from "../story/progress";
import { WORLD_PATHS, WORLD_TITLE } from "./graph";
import WorldView from "./WorldView";

const story = storyState({ pKnown: {} }); // a child with nothing mastered

/** Draw the World map with the Jungle as the current land. Returns the tap handler. */
function renderWorld(currentLandId = "jungle") {
  const onOpenLand = vi.fn<(id: string) => void>(); // records land taps
  render(<WorldView story={story} mastery={{}} currentLandId={currentLandId} onOpenLand={onOpenLand} />); // the map
  return onOpenLand; // for the tap test
}

describe("WorldView", () => {
  it("is titled with WORLD_TITLE and shows 14 land buttons", () => {
    renderWorld();
    expect(screen.getByRole("heading", { name: WORLD_TITLE })).toBeInTheDocument(); // the one-constant title
    expect(screen.getAllByTestId(/^land-/)).toHaveLength(14); // every land
  });

  it("gives each land one dot per area and a compact grade-band badge", () => {
    renderWorld();
    for (const land of LANDS) {
      const dots = screen.getByTestId(`dots-${land.id}`); // the land's dots
      expect(dots.querySelectorAll("[data-dot]")).toHaveLength(land.places.length); // one per area
      expect(screen.getByTestId(`grade-band-${land.id}`).textContent?.length).toBeGreaterThan(0);
    }
    expect(screen.getByTestId("grade-band-jungle")).toHaveTextContent("PK–K");
    expect(screen.getByTestId("grade-band-reef")).toHaveTextContent("G1");
    expect(screen.getByTestId("grade-band-space")).toHaveTextContent("G5");
  });

  it("says each land's counts in words", () => {
    renderWorld();
    expect(screen.getByTestId("land-reef")).toHaveAccessibleName("Coral Reef. Math. Four places, none helped. Host: Shelly the Hermit Crab.");
    expect(screen.getByTestId("land-sky")).toHaveAccessibleName("Sky Isles. Math. Four places, none helped. Host: Bluebell the Bluebird.");
    expect(screen.getByTestId("land-jungle")).toHaveAccessibleName("Wonderlings Jungle. Math. Seven places, none helped. Host: Newton the Elephant. You are here.");
  });

  it("rings the current land only, and keeps Newton in his own land, the Jungle", () => {
    renderWorld("reef");
    const here = screen.getAllByRole("button").filter((b) => b.getAttribute("data-here") === "true"); // the you-are-here tiles
    expect(here.map((b) => b.getAttribute("data-testid"))).toEqual(["land-reef"]); // only the Reef
    expect(screen.getByTestId("land-reef").style.outline).toContain("solid"); // wearing the ring
    expect(screen.getByTestId("land-jungle").style.outline).toBe(""); // the Jungle does not
    const newtons = screen.getByTestId("world-view").querySelectorAll('[data-animal="newton"]'); // every Newton on the map
    expect([...newtons].map((n) => n.closest("[data-here]")?.getAttribute("data-testid"))).toEqual(["land-jungle"]); // one, his face on the Jungle tile
  });

  it("shows all 14 lands open with no paintbrush marks and keeps every land tappable", async () => {
    const onOpenLand = renderWorld();
    for (const land of LANDS) {
      const tile = screen.getByTestId(`land-${land.id}`);
      expect(tile).toHaveAttribute("data-built", "true");
      expect(within(tile).queryByTestId("paintbrush")).toBeNull();
      expect(tile).not.toHaveAttribute("aria-disabled");
    }
    await userEvent.setup().click(screen.getByTestId("land-sky"));
    expect(onOpenLand).toHaveBeenCalledWith("sky");
  });

  it("draws one dotted trail per path", () => {
    renderWorld();
    expect(screen.getByTestId("world-trails").querySelectorAll("line")).toHaveLength(WORLD_PATHS.length); // 19 trails
  });
});
