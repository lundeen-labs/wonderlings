/**
 * Tests for My Jungle: three 56 px tabs (Friends, Stickers, Choose) switch the panel by tap and by
 * the arrow keys, and the props reach each panel.
 */

import { describe, it, expect, vi } from "vitest"; // repo convention: import the test API explicitly
import { render, screen } from "@testing-library/react"; // render and query the view
import userEvent from "@testing-library/user-event"; // real click and key events
import MyJungleView from "./MyJungleView"; // the view under test

/** Renders My Jungle with empty ownership and fresh handlers; extra props override. Returns the handlers. */
function renderJungle(extra: Partial<Parameters<typeof MyJungleView>[0]> = {}) {
  const onBack = vi.fn(); // the shell's navigation
  const onChoose = vi.fn(); // the shell's save
  render(<MyJungleView owned={new Set()} choices={{}} onChoose={onChoose} onBack={onBack} {...extra} />); // the screen
  return { onBack, onChoose }; // for the assertions
}

describe("MyJungleView", () => {
  it("opens on Friends with three 56 px tabs", () => {
    renderJungle(); // default tab
    const tabs = screen.getAllByRole("tab"); // the tab bar
    expect(tabs.map((t) => t.textContent)).toEqual(["Friends", "Stickers", "Choose"]); // the three words, in order
    for (const tab of tabs) expect(tab.className).toContain("h-14"); // each 56 px tall
    expect(screen.getByRole("tab", { name: "Friends" })).toHaveAttribute("aria-selected", "true"); // Friends is open
    expect(screen.getByTestId("collection")).toBeInTheDocument(); // the Jungle Friends panel shows
    expect(screen.getByRole("tabpanel")).toHaveAccessibleName("Friends"); // the panel is named by its tab
  });

  it("tapping a tab switches the panel", async () => {
    const user = userEvent.setup(); // a simulated child
    renderJungle(); // start on Friends
    await user.click(screen.getByRole("tab", { name: "Stickers" })); // open Stickers
    expect(screen.getByTestId("sticker-book")).toBeInTheDocument(); // the sticker book shows
    expect(screen.queryByTestId("collection")).toBeNull(); // Friends is gone
    expect(screen.getByRole("tab", { name: "Stickers" })).toHaveAttribute("aria-selected", "true"); // Stickers is open
    await user.click(screen.getByRole("tab", { name: "Choose" })); // open Choose
    expect(screen.getByTestId("chooser")).toBeInTheDocument(); // the chooser shows
    expect(screen.queryByTestId("sticker-book")).toBeNull(); // the sticker book is gone
  });

  it("the arrow keys, Home and End move between tabs", async () => {
    const user = userEvent.setup(); // a simulated keyboard user
    renderJungle(); // start on Friends
    screen.getByRole("tab", { name: "Friends" }).focus(); // focus the open tab
    await user.keyboard("{ArrowRight}"); // one step right
    expect(screen.getByRole("tab", { name: "Stickers" })).toHaveFocus(); // focus followed
    expect(screen.getByTestId("sticker-book")).toBeInTheDocument(); // and the panel switched
    await user.keyboard("{End}"); // jump to the last
    expect(screen.getByTestId("chooser")).toBeInTheDocument(); // Choose is open
    await user.keyboard("{ArrowRight}"); // wraps to the first
    expect(screen.getByTestId("collection")).toBeInTheDocument(); // Friends again
    await user.keyboard("{ArrowLeft}"); // wraps back to the last
    expect(screen.getByRole("tab", { name: "Choose" })).toHaveFocus(); // focus on Choose
    await user.keyboard("{Home}"); // jump to the first
    expect(screen.getByRole("tab", { name: "Friends" })).toHaveAttribute("aria-selected", "true"); // Friends is open
  });

  it("only the open tab is in the Tab order", () => {
    renderJungle({ initialTab: "stickers" }); // start on Stickers
    expect(screen.getByRole("tab", { name: "Stickers" })).toHaveAttribute("tabindex", "0"); // reachable with Tab
    expect(screen.getByRole("tab", { name: "Friends" })).toHaveAttribute("tabindex", "-1"); // reached with the arrows
    expect(screen.getByRole("tab", { name: "Choose" })).toHaveAttribute("tabindex", "-1"); // reached with the arrows
  });

  it("passes the props through: Back from any panel, and picks from the chooser", async () => {
    const user = userEvent.setup(); // a simulated child
    const { onBack, onChoose } = renderJungle({ initialTab: "choose" }); // start on Choose
    await user.click(screen.getByTestId("chooser-kind-theme")); // open Colours
    await user.click(screen.getByTestId("choice-theme.calm")); // pick calm
    expect(onChoose).toHaveBeenCalledWith("theme", "theme.calm"); // the pick reached the shell
    await user.click(screen.getByTestId("chooser-back")); // Back from Choose
    await user.click(screen.getByRole("tab", { name: "Friends" })); // switch to Friends
    await user.click(screen.getByTestId("collection-back")); // Back from Friends
    expect(onBack).toHaveBeenCalledTimes(2); // both Backs reached the shell
  });

  it("an owned Wonderling grows its friendship in the Friends panel", () => {
    renderJungle({ owned: new Set(["tally"]) }); // Tally owned
    expect(screen.getByTestId("friend-beaker")).toHaveAttribute("data-met", "true"); // Beaker's friendship grew
  });
});
