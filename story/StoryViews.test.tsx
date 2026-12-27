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
    expect(screen.getByRole("dialog")).toHaveTextContent("Hello, explorer!");
    expect(screen.getByRole("dialog")).not.toHaveTextContent("Newton"); // no animal tells the story
    expect(screen.getByTestId("story-narrator")).toBeInTheDocument(); // the narrator's storybook, not an animal
    expect(screen.getByRole("dialog").querySelector("[data-animal]")).toBeNull();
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
  it("opens on the current land, stamps helped places, and keeps facts for friends not met yet", () => {
    const pKnown = Object.fromEntries(LANDS[0].places[0].skills.map((s) => [s, 0.99]));
    render(<JournalView story={storyState({ pKnown })} onBack={vi.fn()} reducedMotion />);
    expect(screen.getByTestId("journal-land-jungle")).toBeInTheDocument();
    expect(screen.getByTestId("journal-count")).toHaveTextContent("1 stamp, 0 souvenirs");
    expect(screen.getByTestId("journal-place-number_meadow")).toHaveAttribute("data-state", "helped");
    expect(screen.getByTestId("journal-place-number_meadow")).toHaveTextContent("Stamp!");
    expect(screen.getByTestId("journal-place-number_meadow")).toHaveTextContent(LANDS[0].places[0].guide.fact);
    expect(screen.getByTestId("journal-place-balance_bay")).not.toHaveTextContent(LANDS[0].places[3].guide.fact);
  });

  it("shows a land still being built as coming soon", async () => {
    const user = userEvent.setup();
    render(<JournalView story={storyState({ pKnown: {} })} onBack={vi.fn()} reducedMotion />);
    while (!screen.queryByTestId("journal-tab-sky")) await user.click(screen.getByTestId("journal-next-land")); // walk the ▶ arrow to the Sky Isles
    expect(screen.getByTestId("journal-land-sky")).toHaveTextContent("Coming soon");
    expect(screen.getByTestId("journal-place-cloud_meadow")).toHaveAttribute("data-state", "charted");
  });
});
