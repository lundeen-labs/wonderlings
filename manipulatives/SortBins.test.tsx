import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SortBins from "./SortBins";
import type { Activity } from "../core/types";
import { gradeAnswer, type Answer } from "../player/kernel";

const sort: Activity = {
  id: "tt:sort:mango2-berry1",
  type: "sort_bins",
  mode: "sort",
  items: ["berry", "mango", "mango"],
  bins: ["mango", "berry"],
  skills: ["data.sort_classify"],
  cpa: "concrete",
  place: "toucan_treetops",
  promptAudio: "a",
};

const match: Activity = {
  id: "tt:match:berry:2+1",
  type: "sort_bins",
  mode: "match",
  items: ["berry", "berry", "berry"],
  bins: ["berry", "berry"],
  skills: ["number_sense.match"],
  cpa: "concrete",
  place: "toucan_treetops",
  promptAudio: "a",
};

describe("SortBins", () => {
  it("labels each basket with its picture and its word, and counts with a fruit tile per basket", async () => {
    render(<SortBins activity={sort} reducedMotion onAnswer={vi.fn()} />);
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute("data-theme", "treetops");
    expect(screen.getByTestId("snap-bin-0-mango")).toHaveAccessibleName("mangoes basket: empty");
    const label = await waitFor(() => {
      const found = document.querySelector('[data-basket-label="berry"]'); // the basket art is its own chunk
      expect(found).not.toBeNull();
      return found;
    });
    expect(label?.querySelector('[data-piece="berry"]')).not.toBeNull(); // the picture
    expect(label?.textContent).toBe("Berries"); // and the word
    expect(screen.getByRole("group", { name: "How many mangoes in the mangoes basket?" })).toBeInTheDocument();
    expect(screen.getByTestId("count-0-value")).toHaveTextContent("?"); // not counted yet
    for (const b of [screen.getByTestId("count-0-less"), screen.getByTestId("count-0-more")]) expect(b).toHaveAccessibleName(/^One (fewer|more) mango$/);
  });

  it("sorts by dragging to a basket from the keyboard, counts, and commits what the grader marks right", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<SortBins activity={sort} reducedMotion onAnswer={onAnswer} />);
    // The berry: pick it up, aim down to the nearest basket below, then right to the berries basket, drop.
    for (const name of ["mango 1", "mango 2"]) {
      screen.getByRole("button", { name: new RegExp(`^${name}`) }).focus();
      await user.keyboard("{Enter}{Enter}"); // tap-to-place: the first basket with room, the mangoes basket
    }
    screen.getByRole("button", { name: /^berry 1/ }).focus();
    await user.keyboard("{Enter}{ArrowDown}{ArrowRight}{Enter}");
    expect(screen.getByTestId("snap-bin-1-berry")).toHaveAccessibleName("berries basket: filled, 1 of 3");
    await user.click(screen.getByTestId("count-0-more"));
    await user.click(screen.getByTestId("count-0-more"));
    await user.click(screen.getByTestId("count-1-more"));
    expect(screen.getByTestId("count-0-value")).toHaveTextContent("2 mangoes");
    await user.click(screen.getByTestId("sort-done"));
    const answer = onAnswer.mock.calls[0][0];
    expect(answer).toEqual({ kind: "sort", bins: [["mango", "mango"], ["berry"]], counts: [2, 1] });
    expect(gradeAnswer(sort, answer).correct).toBe(true);
  });

  it("feeds one berry to each chick by tapping, then counts the chicks fed", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    render(<SortBins activity={match} reducedMotion onAnswer={onAnswer} />);
    expect(screen.getByTestId("snap-bin-0-berry")).toHaveAccessibleName("chick 1: empty");
    for (const name of ["berry 1", "berry 2"]) {
      screen.getByRole("button", { name: new RegExp(`^${name}`) }).focus();
      await user.keyboard("{Enter}{Enter}");
    }
    expect(document.querySelectorAll('[data-chick="fed"]')).toHaveLength(2); // the fed chicks shut their beaks
    await user.click(screen.getByTestId("count-0-more"));
    await user.click(screen.getByTestId("count-0-more"));
    await user.click(screen.getByTestId("sort-done"));
    expect(gradeAnswer(match, onAnswer.mock.calls[0][0]).correct).toBe(true);
  });

  it("keeps themed treetop pieces and woven baskets on the pictorial and abstract tiers", () => {
    render(<SortBins activity={sort} cpaLevel="abstract" reducedMotion onAnswer={vi.fn()} />);
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute("data-tier", "concrete");
    expect(screen.getByTestId("snap-bin-1-berry")).toHaveAccessibleName("berries basket: empty");
    expect(screen.getAllByTestId("entity-node")[0]).toHaveAccessibleName(/^berry 1/);
  });

  it("rings the first basket on the narrowed hint (the hint names bin-0)", () => {
    render(<SortBins activity={sort} reducedMotion onAnswer={vi.fn()} hintHighlight={{ kind: "pulse-snap", snapId: "bin-0" }} />);
    expect(screen.getByTestId("hint-ring")).toHaveAttribute("data-snap-id", "bin-0-mango");
  });
});
