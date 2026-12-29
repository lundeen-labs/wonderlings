import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import JournalView from "./JournalView";
import { LANDS } from "./lands";
import { nextBeat, storyState } from "./progress";
import { StoryMoment } from "./StoryMoment";

describe("StoryMoment", () => {
  it("speaks the prologue, focuses the answer, and goes to the place it asks for", async () => {
    const user = userEvent.setup();
    const beat = nextBeat({ pKnown: {} }, new Set());
    if (!beat) throw new Error("a fresh child has the prologue due");
    const onDone = vi.fn();
    render(<StoryMoment beat={beat} onDone={onDone} reducedMotion />);
    expect(screen.getByRole("dialog")).toHaveTextContent("Hello, explorer! I'm Newton.");
    expect(screen.getByTestId("story-go")).toHaveFocus();
    await user.click(screen.getByTestId("story-go"));
    expect(onDone).toHaveBeenCalledWith(beat, true);
  });

  it("can be put off with Later, which never sends the child anywhere", async () => {
    const user = userEvent.setup();
    const beat = nextBeat({ pKnown: {} }, new Set());
    if (!beat) throw new Error("prologue due");
    const onDone = vi.fn();
    render(<StoryMoment beat={beat} onDone={onDone} reducedMotion />);
    await user.click(screen.getByTestId("story-later"));
    expect(onDone).toHaveBeenCalledWith(beat, false);
  });
});

describe("JournalView", () => {
  it("opens on the Jungle in PK→K order, stamps helped places, and keeps unvisited facts hidden", () => {
    const firstPlace = LANDS[0].places[0]; // jaguar_rocks (PK)
    expect(firstPlace.id).toBe("jaguar_rocks");
    const pKnown = Object.fromEntries(firstPlace.skills.map((s) => [s, 0.99]));
    render(<JournalView story={storyState({ pKnown })} onBack={vi.fn()} reducedMotion />);
    expect(screen.getByTestId("journal-land-jungle")).toBeInTheDocument();
    expect(screen.getByTestId("journal-count")).toHaveTextContent("1 stamp, 0 souvenirs");
    expect(screen.getByTestId("journal-place-jaguar_rocks")).toHaveAttribute("data-state", "helped");
    expect(screen.getByTestId("journal-place-jaguar_rocks")).toHaveTextContent("Stamp!");
    expect(screen.getByTestId("journal-place-jaguar_rocks")).toHaveTextContent(firstPlace.guide.fact);
    expect(screen.getByTestId("journal-place-balance_bay")).not.toHaveTextContent(LANDS[0].places[6].guide.fact);
  });

  it("shows all 14 lands including Sky Isles as open", async () => {
    const user = userEvent.setup();
    render(<JournalView story={storyState({ pKnown: {} })} onBack={vi.fn()} reducedMotion />);
    while (!screen.queryByTestId("journal-tab-sky")) await user.click(screen.getByTestId("journal-next-land"));
    expect(LANDS).toHaveLength(14);
    expect(LANDS.every((l) => l.status === "open")).toBe(true);
    expect(screen.getByTestId("journal-land-sky")).not.toHaveTextContent("Coming soon");
    expect(screen.getByTestId("journal-place-cloud_meadow")).not.toHaveAttribute("data-state", "charted");
  });
});
