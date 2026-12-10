// The World map: 14 land buttons, one dot per area, counts in words, a ring on the current land (no companion),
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

  it("gives each land one dot per area, and no numerals", () => {
    renderWorld();
    for (const land of LANDS) {
      const dots = screen.getByTestId(`dots-${land.id}`); // the land's dots
      expect(dots.querySelectorAll("[data-dot]")).toHaveLength(land.places.length); // one per area
      expect(screen.getByTestId(`land-${land.id}`).textContent).not.toMatch(/\d/); // the child's map carries no numerals
    }
  });

  it("says each land's counts in words", () => {
    renderWorld();
    expect(screen.getByTestId("land-reef")).toHaveAccessibleName("Coral Reef. Math. Four places, none helped. Host: Shelly the Hermit Crab."); // world-design §4: the reef is open
    expect(screen.getByTestId("land-sky")).toHaveAccessibleName("Sky Isles. Math. Four places, none helped. Host: Bluebell the Bluebird. Being painted."); // a land still being painted
    expect(screen.getByTestId("land-jungle")).toHaveAccessibleName("Wonderlings Jungle. Math. Eight places, none helped. Host: Beaker the Monkey. You are here."); // the current land
  });

  it("rings the current land only, and shows no companion: Newton is on no World tile", () => {
    renderWorld("reef");
    const here = screen.getAllByRole("button").filter((b) => b.getAttribute("data-here") === "true"); // the you-are-here tiles
    expect(here.map((b) => b.getAttribute("data-testid"))).toEqual(["land-reef"]); // only the Reef
    expect(screen.getByTestId("land-reef").style.outline).toContain("solid"); // wearing the ring
    expect(screen.getByTestId("land-jungle").style.outline).toBe(""); // the Jungle does not
    expect(screen.getByTestId("world-view").querySelector('[data-animal="newton"]')).toBeNull(); // Newton hosts no land; he lives at Clean-Up Creek
    expect(screen.getByTestId("land-jungle").querySelector('[data-animal="beaker"]')).not.toBeNull(); // the Jungle tile shows its host, Beaker
  });

  it("marks lands being painted with a paintbrush, never a padlock, and keeps them tappable", async () => {
    const onOpenLand = renderWorld();
    const sky = screen.getByTestId("land-sky"); // a land being painted
    expect(within(sky).getByTestId("paintbrush")).toBeInTheDocument(); // the paintbrush mark
    expect(within(screen.getByTestId("land-jungle")).queryByTestId("paintbrush")).toBeNull(); // the built Jungle has none
    expect(within(screen.getByTestId("land-reef")).queryByTestId("paintbrush")).toBeNull(); // nor the open Coral Reef
    expect(sky).not.toHaveAttribute("aria-disabled"); // never disabled
    await userEvent.setup().click(sky); // tap it
    expect(onOpenLand).toHaveBeenCalledWith("sky"); // it opens
  });

  it("draws one dotted trail per path", () => {
    renderWorld();
    expect(screen.getByTestId("world-trails").querySelectorAll("line")).toHaveLength(WORLD_PATHS.length); // 19 trails
  });
});
