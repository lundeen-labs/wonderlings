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
      hintGuide="newton"
      guideState="idle"
      pulse={0}
      reducedMotion
      calm={false}
    />
  );
}

describe("PlayWords — clean replay icon without duplicate character heads", () => {
  it("renders the replay icon button and hint text cleanly (the full host stands in StageHost)", () => {
    render(words(<p>Count each bunch.</p>));
    const again = screen.getByTestId("say-again");
    expect(again.querySelector("svg")).not.toBeNull();
    expect(again.querySelector('[data-testid="character"]')).toBeNull();
    expect(screen.getByTestId("hint-area")).toHaveTextContent("Count each bunch.");
    expect(screen.queryByTestId("hint-guide")).not.toBeInTheDocument();
  });
});
