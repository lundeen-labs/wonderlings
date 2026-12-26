import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import WorldMapView, { startStation } from "./WorldMapView";
import { REGIONS } from "../rewards/catalog";
import type { MasteryState } from "../mastery/select";
import { MASTERY_THRESHOLD } from "../core/constants";

const known = { pKnown: MASTERY_THRESHOLD }; // exactly at threshold => mastered
const unknown = { pKnown: 0.2 };

function renderMap(mastery: MasteryState, overrides = {}) {
  const props = {
    mastery,
    onStartRegion: vi.fn<(id: string) => void>(),
    onOpenCollection: vi.fn(),
    onOpenSettings: vi.fn(),
    ...overrides,
  };
  render(<WorldMapView {...props} />);
  return props;
}

describe("WorldMapView", () => {
  it("each place says its subject and topic above its guide, and shows no progress counter", () => {
    renderMap({ "number_sense.count": known, "number_sense.cardinality": unknown, "number_sense.compare": unknown });
    const card = screen.getByTestId("region-number_meadow");
    const topic = screen.getByTestId("topic-number_meadow"); // the see-through card over the guide's head
    expect(topic).toHaveTextContent("Math"); // the subject tag
    expect(topic).toHaveTextContent("Counting"); // the topic
    expect(topic).not.toHaveTextContent("Banana Grove"); // the name is spoken, not printed over the scenery
    expect(card).toHaveAccessibleName("Banana Grove: Math, Counting"); // what a screen reader hears
    expect(card).toHaveTextContent(/with Beaker/); // the guide is still described
    expect(within(card).queryByRole("progressbar")).toBeNull(); // no "1 / 3" counter
    expect(card).not.toHaveTextContent(/\d+ \/ \d+/); // no counter text of any kind
  });

  it("tapping an open region card calls onStartRegion with that region id once", async () => {
    const user = userEvent.setup();
    const { onStartRegion } = renderMap({});
    await user.click(screen.getByTestId("region-number_meadow"));
    expect(onStartRegion).toHaveBeenCalledTimes(1);
    expect(onStartRegion).toHaveBeenCalledWith("number_meadow");
  });

  it("if locks are ever switched back on, a locked place says what to finish first and tapping it explains", async () => {
    const user = userEvent.setup();
    const { onStartRegion } = renderMap({}, { bypassLocks: false }); // the fallback path, not the default
    const forest = screen.getByTestId("region-fact_forest");
    expect(forest).toHaveAttribute("aria-disabled", "true");
    expect(forest).toHaveAccessibleName("Lily Pond: Math, Adding to 20, locked: practise more in Banana Grove first");
    await user.click(forest);
    expect(onStartRegion).not.toHaveBeenCalled();
    expect(screen.getByTestId("locked-notice")).toHaveTextContent(
      "Lily Pond opens after a little more practice in Banana Grove. Keep going!",
    );
    // It is laid over the map, so it never pushes the map or the buttons below it off the screen.
    expect(screen.getByTestId("journey")).toContainElement(screen.getByTestId("locked-notice"));
    expect(screen.getByTestId("locked-notice").parentElement?.className).toMatch(/(^| )(absolute|fixed)( |$)/);
  });

  it("with locks switched back on, a region opens once its prerequisite is mastered", async () => {
    const user = userEvent.setup();
    const { onStartRegion } = renderMap(
      { "number_sense.count": known, "number_sense.cardinality": known },
      { bypassLocks: false }, // the fallback path, not the default
    );
    await user.click(screen.getByTestId("region-fact_forest"));
    expect(onStartRegion).toHaveBeenCalledWith("fact_forest");
    expect(screen.getByTestId("region-balance_bay")).toHaveAttribute("aria-disabled", "true");
  });

  it("bypassLocks makes every region playable", async () => {
    const user = userEvent.setup();
    const { onStartRegion } = renderMap({}, { bypassLocks: true });
    await user.click(screen.getByTestId("region-balance_bay"));
    expect(onStartRegion).toHaveBeenCalledWith("balance_bay");
    expect(screen.queryAllByTestId(/^lock-badge-/)).toHaveLength(0);
  });

  it("Collection and Grown-ups entries fire their callbacks", async () => {
    const user = userEvent.setup();
    const { onOpenCollection, onOpenSettings } = renderMap({});

    const collection = screen.getByTestId("open-collection");
    expect(collection).toHaveAccessibleName("Jungle Friends");
    await user.click(collection);
    expect(onOpenCollection).toHaveBeenCalledTimes(1);

    const settings = screen.getByTestId("open-settings");
    expect(settings).toHaveAccessibleName(/grown|settings/i);
    await user.click(settings);
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
  });

  it("by default every place is open, even with nothing mastered", async () => {
    const user = userEvent.setup();
    const { onStartRegion } = renderMap({}); // no mastery at all, default props
    for (const region of REGIONS) {
      expect(screen.getByTestId(`region-${region.id}`)).not.toHaveAttribute("aria-disabled"); // nothing is locked
    }
    await user.click(screen.getByTestId("region-balance_bay")); // the last place on the trail
    expect(onStartRegion).toHaveBeenCalledWith("balance_bay"); // opens straight away
  });

  it("renders one region card per catalog region", () => {
    renderMap({});
    expect(screen.getAllByTestId(/^region-/)).toHaveLength(REGIONS.length);
  });

  it("shows the Free play button only when a sandbox handler is given", () => {
    renderMap({});
    expect(screen.queryByTestId("open-sandbox")).not.toBeInTheDocument();
  });

  it("the Free play button opens the sandbox", async () => {
    const user = userEvent.setup();
    const onOpenSandbox = vi.fn();
    renderMap({}, { onOpenSandbox });
    const btn = screen.getByRole("button", { name: "Free play" });
    expect(btn).toHaveAttribute("data-testid", "open-sandbox");
    await user.click(btn);
    expect(onOpenSandbox).toHaveBeenCalledTimes(1);
  });

  it("the button bar shows plain icons, no animal: Palette, Echo and Sage live in their own places only", () => {
    renderMap({}, { onOpenSandbox: vi.fn(), onOpenJournal: vi.fn() });
    for (const id of ["open-sandbox", "open-collection", "open-journal", "open-settings"]) expect(screen.getByTestId(id).querySelector("[data-animal]"), id).toBeNull();
    expect(screen.getByTestId("sandbox-icon").querySelector('[data-icon="blocks"]')).not.toBeNull(); // toy blocks
    expect(screen.getByTestId("journal-icon").querySelector('[data-icon="book"]')).not.toBeNull(); // a book
    expect(screen.getByTestId("grown-ups-icon").querySelector('[data-icon="gear"]')).not.toBeNull(); // a gear
    expect(screen.getByRole("button", { name: "Grown-ups" })).toBeInTheDocument(); // accessible names unchanged
    expect(screen.getByRole("button", { name: "My Journal" })).toBeInTheDocument();
  });

  it("every station shows its jungle guide from the cast", () => {
    renderMap({});
    const guides: Record<string, string> = { number_meadow: "beaker", fact_forest: "rhythm", place_valley: "atlas", balance_bay: "pixel" };
    for (const [id, animal] of Object.entries(guides)) {
      const card = screen.getByTestId(`region-${id}`);
      expect(card.querySelector(`[data-testid="character"][data-animal="${animal}"]`)).not.toBeNull();
    }
  });

  it("the map starts on the first open station that is not finished", () => {
    expect(startStation({})).toBe("number_meadow");
    expect(
      startStation({
        "number_sense.count": known,
        "number_sense.one_more_less": known,
        "number_sense.cardinality": known,
        "number_sense.compare": known,
      }),
    ).toBe("fact_forest");
    expect(startStation({}, true)).toBe("number_meadow");
  });

  it("shows no companion: Beaker, the Jungle's host, beside its name, and Newton nowhere on the Jungle map", () => {
    renderMap({});
    expect(screen.getByTestId("world-map").querySelector('[data-animal="newton"]')).toBeNull(); // Newton lives at Clean-Up Creek, not here
    const host = screen.getByTestId("jungle-host"); // the host beside the title
    expect(host.querySelector('[data-animal="beaker"]')).not.toBeNull(); // is Beaker, the first place's animal
    expect(host.closest("h1")).toHaveTextContent("Wonderlings Jungle"); // in the Jungle's title, like every land page's host
  });

  it("calm mode holds the jungle still, with no Zen hanging over the map and no Journey on the nav (one place each)", () => {
    renderMap({}, { calmMode: true });
    expect(screen.queryByTestId("calm-zen")).toBeNull();
    expect(screen.getByTestId("world-map").querySelector('[data-animal="zen"]')).toBeNull(); // Zen lives in Hammock Hollow
    expect(screen.getByTestId("world-map").querySelector('[data-animal="journey"]')).toBeNull(); // Journey lives in Butterfly Meadow
    expect(screen.getByTestId("jungle-backdrop")).toHaveAttribute("data-still", "true");
  });
});
