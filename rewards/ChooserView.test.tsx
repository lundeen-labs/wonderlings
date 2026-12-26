/**
 * Tests for the chooser: locked items are visible but cannot be picked and point at their rule,
 * a pick calls onChoose with its key, the current pick is marked with an icon and a word, defaults
 * apply when nothing is saved, and the calm and high-contrast colours are always pickable.
 */

import { describe, it, expect, vi } from "vitest"; // repo convention: import the test API explicitly
import { render, screen } from "@testing-library/react"; // render and query the view
import userEvent from "@testing-library/user-event"; // real click events
import ChooserView, { DEFAULT_CHOICES, effectiveChoice } from "./ChooserView"; // the view and its defaults
import { BACKGROUNDS, CHARACTERS, describeRule, THEMES } from "./rewardCatalog"; // the items per kind

/** A locked background: the first one that is not always owned. */
const LOCKED_BACKGROUND = BACKGROUNDS.find((b) => b.rule.type !== "alwaysOwned")!; // e.g. "background.number_meadow"

describe("ChooserView", () => {
  it("shows locked items, disabled, described by their rule, and never calls onChoose for them", async () => {
    const user = userEvent.setup(); // a simulated child
    const onChoose = vi.fn(); // the shell's save
    render(<ChooserView owned={new Set()} choices={{}} onChoose={onChoose} onBack={vi.fn()} />); // nothing earned
    const locked = screen.getByTestId(`choice-${LOCKED_BACKGROUND.id}`); // a background not earned yet
    expect(locked).toBeVisible(); // still on the page
    expect(locked).toBeDisabled(); // cannot be picked
    expect(locked).toHaveAttribute("data-available", "false"); // marked not yet
    expect(locked).toHaveAccessibleDescription(`Not yet. ${describeRule(LOCKED_BACKGROUND.rule)}.`); // the rule, via aria-describedby
    await user.click(locked); // try to pick it anyway
    expect(onChoose).not.toHaveBeenCalled(); // nothing was chosen
  });

  it("a pick of an owned item calls onChoose with its key and id", async () => {
    const user = userEvent.setup(); // a simulated child
    const onChoose = vi.fn(); // the shell's save
    render(<ChooserView owned={new Set([LOCKED_BACKGROUND.id])} choices={{}} onChoose={onChoose} onBack={vi.fn()} />); // that background earned
    const card = screen.getByTestId(`choice-${LOCKED_BACKGROUND.id}`); // now available
    expect(card).toBeEnabled(); // pickable
    expect(card).not.toHaveAttribute("aria-describedby"); // no "not yet" words
    await user.click(card); // pick it
    expect(onChoose).toHaveBeenCalledWith("background", LOCKED_BACKGROUND.id); // saved under "background"
  });

  it("marks the current pick with a tick and the word Chosen, defaulting to the jungle path", () => {
    render(<ChooserView owned={new Set()} choices={{}} onChoose={vi.fn()} onBack={vi.fn()} />); // nothing saved
    const path = screen.getByTestId(`choice-${DEFAULT_CHOICES.background}`); // the default background
    expect(path).toHaveAttribute("data-chosen", "true"); // it is the pick in effect
    expect(path).toHaveAttribute("aria-pressed", "true"); // a screen reader hears it pressed
    expect(path).toHaveTextContent("Chosen"); // the word, not colour alone
    expect(path.querySelector('svg[data-shape="chosen"]')).not.toBeNull(); // the tick icon
    expect(screen.getAllByTestId("chosen-mark")).toHaveLength(1); // only one pick per kind
  });

  it("the calm and high-contrast colours are always pickable, and picking one calls onChoose with theme", async () => {
    const user = userEvent.setup(); // a simulated child
    const onChoose = vi.fn(); // the shell's save
    render(<ChooserView owned={new Set()} choices={{}} onChoose={onChoose} onBack={vi.fn()} />); // nothing earned
    await user.click(screen.getByTestId("chooser-kind-theme")); // open Colours
    expect(screen.getByTestId("choice-theme.default")).toHaveAttribute("data-chosen", "true"); // the default theme is in effect
    for (const id of ["theme.default", "theme.calm", "theme.high_contrast"]) expect(screen.getByTestId(`choice-${id}`)).toBeEnabled(); // accessibility is never a reward
    for (const t of THEMES.filter((x) => x.rule.type !== "alwaysOwned")) expect(screen.getByTestId(`choice-${t.id}`)).toBeDisabled(); // decorative themes wait to be earned
    await user.click(screen.getByTestId("choice-theme.high_contrast")); // pick high contrast
    expect(onChoose).toHaveBeenCalledWith("theme", "theme.high_contrast"); // saved under "theme"
    await user.click(screen.getByTestId("choice-theme.calm")); // pick calm
    expect(onChoose).toHaveBeenLastCalledWith("theme", "theme.calm"); // saved under "theme"
  });

  it("the Buddy kind lists the Wonderlings and marks the saved companion", async () => {
    const user = userEvent.setup(); // a simulated child
    const onChoose = vi.fn(); // the shell's save
    const companion = CHARACTERS[1]; // a Wonderling the child owns and chose
    render(<ChooserView owned={new Set([companion.id])} choices={{ companion: companion.id }} onChoose={onChoose} onBack={vi.fn()} />); // one Wonderling owned and chosen
    await user.click(screen.getByTestId("chooser-kind-companion")); // open Buddy
    expect(screen.getAllByTestId(/^choice-/)).toHaveLength(CHARACTERS.length); // every Wonderling is shown
    expect(screen.getByTestId(`choice-${companion.id}`)).toHaveAttribute("data-chosen", "true"); // the saved companion is marked
    expect(screen.getByTestId(`choice-${CHARACTERS[0].id}`)).toBeDisabled(); // an unearned Wonderling cannot be picked
  });

  it("the kind buttons are 56 px targets that say which kind is open", async () => {
    const user = userEvent.setup(); // a simulated child
    render(<ChooserView owned={new Set()} choices={{}} onChoose={vi.fn()} onBack={vi.fn()} />); // render the chooser
    const places = screen.getByTestId("chooser-kind-background"); // the Places button
    expect(places.className).toContain("min-h-14"); // at least 56 px tall
    expect(places).toHaveAttribute("aria-pressed", "true"); // open first
    await user.click(screen.getByTestId("chooser-kind-theme")); // open Colours
    expect(places).toHaveAttribute("aria-pressed", "false"); // no longer open
    expect(screen.getByTestId("chooser-kind-theme")).toHaveAttribute("aria-pressed", "true"); // Colours is open
  });

  it("calls onBack when Back is pressed", async () => {
    const user = userEvent.setup(); // a simulated child
    const onBack = vi.fn(); // the shell's navigation
    render(<ChooserView owned={new Set()} choices={{}} onChoose={vi.fn()} onBack={onBack} />); // render the chooser
    await user.click(screen.getByTestId("chooser-back")); // press Back
    expect(onBack).toHaveBeenCalledTimes(1); // the shell was asked to go back once
  });
});

describe("effectiveChoice", () => {
  it("uses the saved pick, else the default for that key", () => {
    expect(effectiveChoice({}, "background")).toBe("background.journey"); // default scenery
    expect(effectiveChoice({}, "theme")).toBe("theme.default"); // default colours
    expect(effectiveChoice({}, "companion")).toBeUndefined(); // no companion until one is chosen
    expect(effectiveChoice({ theme: "theme.autumn" }, "theme")).toBe("theme.autumn"); // a saved pick wins
  });
});
