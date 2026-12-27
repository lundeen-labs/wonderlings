import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { createRef } from "react";

// The flag turned ON: the guides come back exactly where the words are, still never over the board.
vi.mock("../core/constants", async () => {
  const actual = await vi.importActual<typeof import("../core/constants")>("../core/constants");
  return { ...actual, SHOW_PLAY_GUIDES: true };
});
import { PlayWords } from "./PlayWords";

function words(hint: React.ReactNode | null) {
  return (
    <PlayWords
      ask="Which bunch has more?"
      askRef={createRef<HTMLParagraphElement>()}
      speaking={false}
      onSayAsk={vi.fn()}
      onSayNudge={vi.fn()}
      hint={hint}
      praise={null}
      quietKey={0}
      awaiting
      compact={false}
      motion={false}
      guide="beaker"
      hintGuide="beaker"
      guideState="idle"
      pulse={0}
      reducedMotion
      calm={false}
    />
  );
}

describe("PlayWords with SHOW_PLAY_GUIDES on", () => {
  it("draws the place's guide as the say-again button and beside the hint (no companion)", () => {
    render(words(<p>Count each bunch.</p>));
    const again = screen.getByTestId("say-again");
    expect(again).toHaveAttribute("data-animal", "beaker"); // its tap plays the guide's sting
    expect(again.querySelector('[data-testid="character"][data-animal="beaker"]')).not.toBeNull();
    expect(screen.getByTestId("hint-area")).toHaveAttribute("data-animal", "beaker"); // the place's own animal gives the hint
    expect(screen.getByTestId("hint-guide").querySelector('[data-animal="beaker"]')).not.toBeNull();
  });
});
