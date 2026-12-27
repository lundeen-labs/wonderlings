import { describe, it, expect, vi } from "vitest"; // the test runner
import { render } from "@testing-library/react"; // render a board
import { scienceBoardFor } from "./index"; // the kind → board lookup
import { scienceItems } from "../../content/scienceKinds"; // every real science item

describe("SCIENCE_BOARDS", () => { // suite: science boards
  it.each(scienceItems().map((i) => [i.id, i] as const))("draws a board for %s with its polite live region", (_id, item) => { // test: every item draws a board with a live region
    const Board = scienceBoardFor(item); // the board for this kind
    const { getByTestId, unmount } = render(<Board item={item} onAnswer={vi.fn()} reducedMotion />); // draw it
    expect(getByTestId("science-live")).toHaveAttribute("aria-live", "polite"); // every board announces changes
    unmount(); // clean up before the next item
  });
});
