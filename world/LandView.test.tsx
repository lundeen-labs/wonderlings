// A land's page and its signposts: the header and globe, the host's being-painted line, area cards that are
// not buttons while the land is painted, and every land's arrows in the right number, order and words.
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { storyState } from "../story/progress";
import { signpostsOf, WORLD_LANDS } from "./graph";
import LandView from "./LandView";

const { speakText } = vi.hoisted(() => ({ speakText: vi.fn<(text: string, speaker?: string) => Promise<void>>(async () => {}) })); // records what is said, and in whose voice
vi.mock("../audio/narration", () => ({ speakText, stopSpeaking: vi.fn() })); // no audio in the test DOM
import { Signposts } from "./Signposts";

const story = storyState({ pKnown: {} }); // a child with nothing mastered

/** Draw a land's page. Returns its handlers. */
function renderLand(landId: string) {
  const handlers = { onOpenWorld: vi.fn(), onGo: vi.fn<(to: string) => void>(), onStartArea: vi.fn<(id: string) => void>() }; // records taps
  render(<LandView landId={landId} story={story} mastery={{}} {...handlers} audioEnabled reducedMotion />); // the page, still, with speech on
  return handlers; // for the tap tests
}

describe("LandView", () => {
  it("has a slim header: the globe, the land's name and its subject", async () => {
    const { onOpenWorld } = renderLand("reef");
    expect(screen.getByRole("heading", { name: "Coral Reef" })).toBeInTheDocument(); // the land's name
    expect(screen.getByTestId("land-subject")).toHaveAttribute("data-subject", "math"); // its subject badge
    await userEvent.setup().click(screen.getByRole("button", { name: "World map" })); // the globe
    expect(onOpenWorld).toHaveBeenCalledTimes(1); // opens the World map
  });

  it("has the host say the land is being painted, and a painted card lets its own guide say hello", async () => {
    renderLand("waterfall");
    expect(screen.getByTestId("land-host")).toHaveTextContent("This land is still being painted!"); // Dash's line
    const card = screen.getByTestId("area-rhyme_rocks"); // the first area
    expect(card).toHaveTextContent("Rhyme Rocks"); // its name
    expect(card.textContent).toMatch(/READING.*Rhymes/); // its topic (a card's "READING · Rhymes", or the subject tag and topic over a guide on a painted map)
    expect(card).toHaveAttribute("data-dot", "ring"); // not started
    expect(card).toHaveAccessibleName("Rhyme Rocks: Reading, Rhymes, being painted. Hear Dash the Dipper."); // says it cannot be played yet, and who answers
    speakText.mockClear(); // forget the host's greeting
    await userEvent.setup().click(card); // tap the painted card
    expect(speakText).toHaveBeenCalledWith("Bob, bob! I am Dash the Dipper. Say it back to me!", "dash"); // Dash's own hello, in Dash's voice
  });

  it("draws a painted land held sideways like the Jungle: its living painting, each guide on its stage, every place a button", async () => {
    renderLand("reef"); // the Coral Reef has a painted map (land-maps.json)
    expect(screen.getByTestId("land-view")).toHaveAttribute("data-painted", "true"); // the page knows it is painted
    expect(screen.getByTestId("land-backdrop")).toBeInTheDocument(); // the painting behind the page
    const onMap = screen.getByTestId("land-map"); // the painting's rectangle
    for (const id of ["shell_beach", "kelp_forest", "coral_garden", "octopus_cave"]) {
      expect(onMap).toContainElement(screen.getByTestId(`area-${id}`)); // each place stands on the painting
    }
    expect(screen.queryByTestId("land-areas")).toBeNull(); // no card grid on top of it
    speakText.mockClear(); // forget the host's greeting
    await userEvent.setup().click(screen.getByRole("button", { name: /^Shell Beach: Math/ })); // tap Shelly's place
    expect(speakText).toHaveBeenCalledWith(expect.stringContaining("I am Shelly the Hermit Crab."), "shelly"); // Shelly says hello in her own voice
  });

  it("keeps the cards over the painting when the screen is upright", () => {
    const original = window.matchMedia; // the default stub
    window.matchMedia = ((q: string) => ({ matches: q.includes("portrait"), media: q, onchange: null, addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn() })) as typeof window.matchMedia; // an upright phone
    try {
      renderLand("reef");
      expect(screen.getByTestId("land-backdrop")).toBeInTheDocument(); // the painting is still the page's backdrop
      expect(screen.getByTestId("land-areas")).toBeInTheDocument(); // with the cards, readable on a narrow screen
      expect(screen.queryByTestId("land-map")).toBeNull(); // not the sideways map
    } finally {
      window.matchMedia = original; // back to the default stub
    }
  });

  it("takes a signpost: the arrow hands its destination to the shell", async () => {
    const { onGo } = renderLand("reef");
    await userEvent.setup().click(screen.getByRole("button", { name: "Go east to Wonderlings Jungle. Math. Nine places." })); // the Reef's east arrow
    expect(onGo).toHaveBeenCalledWith("jungle"); // back to the Jungle
  });
});

describe("Signposts", () => {
  it("draws every land's arrows, clockwise from north, with the design's counts", () => {
    for (const land of WORLD_LANDS) {
      const { unmount } = render(
        <div className="relative">
          <Signposts landId={land.id} onGo={vi.fn()} reducedMotion /> {/* one land's arrows */}
        </div>,
      );
      const drawn = screen.queryAllByTestId(/^signpost-/); // the arrows in focus order
      expect(drawn.map((el) => el.getAttribute("data-dir")), land.id).toEqual(signpostsOf(land.id).map((s) => s.dir)); // clockwise from north
      expect(drawn.map((el) => el.getAttribute("data-testid")), land.id).toEqual(signpostsOf(land.id).map((s) => `signpost-${s.to}`)); // to the right neighbours
      unmount(); // next land
    }
  });

  it("labels the Jungle's arrows in words and stands each on its edge", () => {
    render(
      <div className="relative">
        <Signposts landId="jungle" onGo={vi.fn()} reducedMotion /> {/* the Jungle's four arrows */}
      </div>,
    );
    expect(screen.getByTestId("signpost-waterfall")).toHaveAccessibleName("Go east to Word Waterfall. Reading. Six places."); // world-design §4 example
    expect(screen.getByTestId("signpost-sky").closest("[data-edge]")).toHaveAttribute("data-edge", "top"); // north at the top
    expect(screen.getByTestId("signpost-grove").closest("[data-edge]")).toHaveAttribute("data-edge", "bottom"); // south at the bottom
    expect(screen.getByTestId("signpost-reef").closest("[data-edge]")).toHaveAttribute("data-edge", "left"); // west on the left
  });

  it("puts Sky Isles' rocket at the top and the way back down at Starlit Space's bottom", () => {
    const { unmount } = render(<Signposts landId="sky" onGo={vi.fn()} reducedMotion />); // Sky Isles
    expect(screen.getByTestId("signpost-space")).toHaveAttribute("data-dir", "up"); // the Star Rocket pad
    unmount(); // next
    render(<Signposts landId="space" onGo={vi.fn()} reducedMotion />); // Starlit Space
    expect(screen.getByTestId("signpost-sky").closest("[data-edge]")).toHaveAttribute("data-edge", "bottom"); // down at the bottom
  });
});
