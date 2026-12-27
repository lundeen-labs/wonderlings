import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import WorldMapView, { EXTRA_STATIONS, startStation } from "./WorldMapView";
import { CANOPY_LANDSCAPE, CANOPY_PORTRAIT } from "./journey";
import { REGIONS } from "../rewards/catalog";
import { landById, livePlaces } from "../story/lands"; // the Jungle's places, to match the stations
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

  it("rings only the suggested place, with no words, and none when nothing is suggested", () => {
    const { unmount } = render(<WorldMapView mastery={{}} onStartRegion={vi.fn()} onOpenCollection={vi.fn()} onOpenSettings={vi.fn()} />);
    expect(screen.queryAllByTestId("suggested-place")).toHaveLength(0);
    unmount();
    renderMap({}, { suggested: "place_valley" });
    expect(screen.getAllByTestId("suggested-place")).toHaveLength(1);
    expect(within(screen.getByTestId("region-place_valley")).getByTestId("suggested-place")).toBeEmptyDOMElement();
    expect(screen.getByTestId("region-place_valley")).toHaveAttribute("data-suggested", "true");
    expect(screen.getByTestId("region-number_meadow")).not.toHaveAttribute("data-suggested");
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

  it("defaults to Jungle Trail regions and exposes Canopy & Glade stations cleanly in their own zone", async () => {
    const user = userEvent.setup();
    renderMap({});
    expect(screen.getByTestId("world-map")).toHaveAttribute("data-zone", "trail");
    expect(screen.getAllByTestId(/^region-/)).toHaveLength(REGIONS.length);
    const jungle = landById("jungle")!;
    const regionIds = new Set(REGIONS.map((r) => r.id));
    const newer = livePlaces(jungle).filter((p) => !regionIds.has(p.id));
    expect(EXTRA_STATIONS.map((s) => [s.id, s.guide])).toEqual(newer.map((p) => [p.id, p.guide.cast]));
    expect(EXTRA_STATIONS.map((s) => s.id)).toEqual(["jaguar_rocks", "toucan_treetops", "hammock_hollow"]);
    for (const layout of [CANOPY_LANDSCAPE, CANOPY_PORTRAIT]) {
      for (const s of EXTRA_STATIONS) expect(layout.stages[s.id], `${layout.name} ${s.id}`).toBeDefined();
    }
    await user.click(screen.getByTestId("toggle-jungle-zone"));
    expect(screen.getByTestId("world-map")).toHaveAttribute("data-zone", "canopy");
    expect(screen.getAllByTestId(/^region-/)).toHaveLength(EXTRA_STATIONS.length);
  });

  it("starts opened Canopy & Glade areas from the zone toggle and returns cleanly on returnTo", async () => {
    const user = userEvent.setup();
    const onStartRegion = vi.fn();
    renderMap({}, { onStartRegion });
    await user.click(screen.getByTestId("toggle-jungle-zone"));
    const names: Record<string, string> = {
      toucan_treetops: "Toucan Treetops: Math, Patterns & Sorting",
      jaguar_rocks: "Jaguar Rocks: Math, Quick Looks",
      hammock_hollow: "Hammock Hollow: Math, Adding & Taking Away",
    };
    for (const s of EXTRA_STATIONS) {
      const station = screen.getByTestId(`region-${s.id}`);
      expect(station).toHaveAccessibleName(names[s.id]);
      await user.click(station);
      expect(onStartRegion).toHaveBeenCalledWith(s.id);
    }
    await user.click(screen.getByTestId("toggle-jungle-zone"));
    expect(screen.getByTestId("world-map")).toHaveAttribute("data-zone", "trail");
  });

  it("opens directly onto Canopy & Glade when returning from a canopy station", () => {
    renderMap({}, { returnTo: "jaguar_rocks" });
    expect(screen.getByTestId("world-map")).toHaveAttribute("data-zone", "canopy");
    expect(screen.getByTestId("region-jaguar_rocks")).toBeInTheDocument();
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
    expect(screen.getByTestId("jungle-foreground")).toHaveAttribute("data-still", "true");
  });

  it("wires Jungle stations to ecological home motion and biome disturbance reactions", async () => {
    const user = userEvent.setup();
    const { onStartRegion } = renderMap({}, { reducedMotion: false, calmMode: false });
    expect(screen.getByTestId("jungle-backdrop")).toHaveAttribute("data-biome", "jungle");
    const fg = screen.getByTestId("jungle-foreground");
    expect(fg).toBeInTheDocument();
    expect(fg).toHaveAttribute("data-still", "false");
    const grove = screen.getByTestId("region-number_meadow");
    const motionWrap = grove.querySelector('[data-testid="character"]')?.parentElement;
    expect(motionWrap?.style.transform).toMatch(/translate3d\(/);
    await user.hover(grove);
    expect(grove.querySelector('[data-testid="character"]')).toHaveAttribute("data-state", "welcome");
    await user.click(grove);
    expect(onStartRegion).toHaveBeenCalledWith("number_meadow");
  });
});
