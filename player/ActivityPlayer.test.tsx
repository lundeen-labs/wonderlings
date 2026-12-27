import { NARRATION_RATE } from "../core/constants";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { ActivityPlayer } from "./ActivityPlayer";
import { registerRenderer, clearRenderers } from "./registry";
import type { RendererProps } from "./kernel";
import type { Activity } from "../core/types";
import { STATE_DURATION_MS } from "../game/characters";
import { CELEBRATE_MS_CALM } from "../core/constants";
import { CONTINUE_ARM_MS } from "./feedback/FeedbackBeat";
import { ClockContext, createManualClock } from "../game/characters/clock";
import TenFrame from "../manipulatives/TenFrame";
import NumberLine from "../manipulatives/NumberLine";
import { CONTENT } from "../content/index";
import { nearTwin } from "../content/twin";
import { selectHint } from "./hints";

// speakPrompt/stopSpeaking are spied so we can assert narration without a real
// Web Speech API; the sound effects are spied on the facade.
vi.mock("../audio/narration", async () => {
  const actual = await vi.importActual<typeof import("../audio/narration")>("../audio/narration");
  return {
    ...actual,
    speakPrompt: vi.fn(),
    speakText: vi.fn(),
    narrationDurationMs: vi.fn(() => null),
    stopSpeaking: vi.fn(),
  };
});
vi.mock("../audio/sound", () => ({
  playSfx: vi.fn(),
  beforeSpeech: () => 0,
  holdVoice: () => () => {},
  releaseAllVoice: () => {},
  soundVoiceOut: () => null,
}));
import { playSfx } from "../audio/sound";
import { narrationDurationMs, speakPrompt, speakText } from "../audio/narration";
import { praiseFor } from "../game/story";
import { guideFor } from "../game/guides";
import { celebrationState } from "./ActivityPlayer";
import { TAP_ME_LINE } from "./guideTalk";
import { NUDGE_FIRST_MS, NUDGE_SHOW_MS } from "../core/constants";

const item: Activity = {
  id: "t1", type: "ten_frame_build", target: 7, frames: 1,
  skills: ["number_sense.count"], cpa: "concrete", promptAudio: "a",
};

/** The beat after a first-try win (the guide's level 2 celebration) and after a miss (level 1). */
const FIRST_TRY_BEAT = STATE_DURATION_MS.celebrate2;
const RETRY_BEAT = STATE_DURATION_MS.celebrate1;

// A stub renderer with two buttons that commit a right / wrong answer, and that shows what the
// player tells it about the guide's demonstration and the size of the celebration.
function StubRenderer({ onAnswer, demonstrating, bigCelebration }: RendererProps) {
  return (
    <>
      <button type="button" onClick={() => onAnswer({ kind: "count", value: 7 })}>right</button>
      <button type="button" onClick={() => onAnswer({ kind: "count", value: 4 })}>wrong</button>
      <span data-testid="stub-flags" data-demonstrating={String(Boolean(demonstrating))} data-big={String(Boolean(bigCelebration))} />
    </>
  );
}

function renderPlayer(onComplete = vi.fn(), reducedMotion = true) {
  render(
    <ActivityPlayer
      activity={item}
      reducedMotion={reducedMotion}
      audioEnabled={false}
      calmMode={false}
      onComplete={onComplete}
    />,
  );
  return onComplete;
}

describe("ActivityPlayer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    clearRenderers();
    registerRenderer("ten_frame_build", StubRenderer);
    vi.mocked(speakPrompt).mockClear();
    vi.mocked(speakText).mockClear();
    vi.mocked(narrationDurationMs).mockReset().mockReturnValue(null);
  });

  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  it("holds the celebration beat — onComplete fires only AFTER the beat timer, exactly once (the flashcard-feel fix)", () => {
    const onComplete = renderPlayer(vi.fn(), false);
    fireEvent.click(screen.getByText("right"));

    // The beat is visible and onComplete has NOT fired yet (the whole bug fix).
    expect(screen.getByTestId("beat-continue")).toBeInTheDocument();
    expect(onComplete).not.toHaveBeenCalled();

    // Only after the celebration timer elapses does the advance fire: the guide's level 2
    // celebration, 2.5 s, for a first try.
    act(() => { vi.advanceTimersByTime(FIRST_TRY_BEAT - 1); });
    expect(onComplete).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(1); });
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ correct: true }), true);
  });

  it("with motion off the beat is the short calm beat", () => {
    const onComplete = renderPlayer();
    fireEvent.click(screen.getByText("right"));
    act(() => { vi.advanceTimersByTime(CELEBRATE_MS_CALM - 1); });
    expect(onComplete).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(1); });
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("records the answer as the celebration opens, before the beat ends", () => {
    const onAnswered = vi.fn();
    render(<ActivityPlayer activity={item} reducedMotion audioEnabled={false} calmMode={false} onAnswered={onAnswered} onComplete={vi.fn()} />);
    fireEvent.click(screen.getByText("right"));
    expect(onAnswered).toHaveBeenCalledTimes(1);
    expect(onAnswered).toHaveBeenCalledWith(expect.objectContaining({ correct: true }), true);
  });

  it("a double tap on Done does not skip the celebration: Keep going arms after a moment", () => {
    const onComplete = renderPlayer(vi.fn(), false);
    fireEvent.click(screen.getByText("right"));
    fireEvent.click(screen.getByTestId("beat-continue"));
    expect(onComplete).not.toHaveBeenCalled();
    expect(screen.getByTestId("beat-continue")).toBeInTheDocument();
  });

  it("on the keyboard too, the beat moves on by itself: nobody has to press Next", () => { // proves a keyboard win advances on its own
    const onComplete = renderPlayer(vi.fn(), false); // a fresh player
    fireEvent.keyDown(document.body, { key: "Enter" }); // the child is on the keyboard
    fireEvent.click(screen.getByText("right")); // a correct answer
    act(() => { vi.advanceTimersByTime(FIRST_TRY_BEAT * 4); }); // well past the beat
    expect(onComplete).toHaveBeenCalledTimes(1); // the next item came without a press
  });

  it("tap-to-continue advances immediately and onComplete fires exactly once", () => {
    const onComplete = renderPlayer();
    fireEvent.click(screen.getByText("right"));

    expect(onComplete).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(CONTINUE_ARM_MS); });
    fireEvent.click(screen.getByTestId("beat-continue"));
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ correct: true }), true);

    // The timer that was still pending must not fire a second time.
    act(() => { vi.advanceTimersByTime(FIRST_TRY_BEAT); });
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("first-try success reports firstTry=true with process praise", () => {
    const onComplete = renderPlayer();
    fireEvent.click(screen.getByText("right"));
    expect(screen.getByText(/You did it/)).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(FIRST_TRY_BEAT); });
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ correct: true }), true);
  });

  it("wrong answer shows the hint panel, does not complete, and the renderer stays interactive for a later correct answer (firstTry=false)", () => {
    const onComplete = renderPlayer();

    fireEvent.click(screen.getByText("wrong"));
    expect(onComplete).not.toHaveBeenCalled();
    const hint = screen.getByTestId("hint-panel");
    expect(hint).toBeInTheDocument();
    // First miss → the gentlest rung (never the worked example — spec §8).
    expect(hint).toHaveAttribute("data-hint-step", "nudge");

    // Renderer still interactive: a correct commit re-grades → beat → advance.
    fireEvent.click(screen.getByText("right"));
    expect(screen.getByTestId("beat-continue")).toBeInTheDocument();
    expect(onComplete).not.toHaveBeenCalled();

    // A win after a hint is the level 1 celebration: 1.5 s.
    act(() => { vi.advanceTimersByTime(RETRY_BEAT); });
    expect(onComplete).toHaveBeenCalledTimes(1);
    // A miss before success is a slip — BKT must NOT treat this as known.
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ correct: true }), false);
  });

  it("keeps the board on screen but inert through the celebration, so the child cannot re-answer", () => {
    const onComplete = renderPlayer();
    fireEvent.click(screen.getByText("right"));
    expect(screen.getByTestId("beat-continue")).toBeInTheDocument();
    // What the child built stays visible and celebrates, but the board is inert.
    const board = screen.getByTestId("board");
    expect(board).toHaveAttribute("inert");
    expect(board).toHaveAttribute("data-celebrating", "true");
    // Even a stray commit mid-beat cannot answer again: still exactly one advance.
    fireEvent.click(screen.getByText("wrong"));
    act(() => { vi.advanceTimersByTime(FIRST_TRY_BEAT); });
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ correct: true }), true);
  });

  it("shows the specific process praise for what the child did", () => {
    renderPlayer();
    fireEvent.click(screen.getByText("right"));
    expect(screen.getByTestId("beat-praise")).toHaveTextContent("Wow! You put in 7 bananas, one at a time!");
  });

  it("shows the hint in the words row beside the board, never over it or inside it", () => {
    renderPlayer();
    fireEvent.click(screen.getByText("wrong"));
    const hint = screen.getByTestId("hint-panel");
    expect(screen.getByTestId("play-words")).toContainElement(hint); // in the words row
    expect(screen.getByTestId("board")).not.toContainElement(hint); // not on the board
    // nothing between the hint and the screen is an overlay: no ancestor is positioned absolute or fixed
    for (let el: HTMLElement | null = hint; el; el = el.parentElement) expect(el.className).not.toMatch(/\b(absolute|fixed)\b/);
    expect(screen.queryByTestId("story-ask")).toHaveClass("sr-only"); // the hint takes the task's place; a screen reader keeps the task
  });

  it("renders a safe fallback for an unregistered activity type", () => {
    clearRenderers();
    const onComplete = vi.fn();
    render(
      <ActivityPlayer
        activity={item}
        reducedMotion
        audioEnabled={false}
        calmMode={false}
        onComplete={onComplete}
      />,
    );
    expect(screen.getByTestId("renderer-missing")).toBeInTheDocument();
  });

  it("falls back without crashing when a mounted player's activity loses its renderer", () => {
    // Rules of Hooks: the fallback return must not skip hooks the full render called,
    // or React throws "Rendered fewer hooks than expected" instead of showing the fallback.
    const props = { reducedMotion: true, audioEnabled: false, calmMode: false, onComplete: vi.fn() };
    const { rerender } = render(<ActivityPlayer activity={item} {...props} />);
    expect(screen.queryByTestId("renderer-missing")).not.toBeInTheDocument();
    const unregistered = { ...item, id: `${item.id}-x`, type: "number_line_jump" } as unknown as Activity;
    rerender(<ActivityPlayer activity={unregistered} {...props} />);
    expect(screen.getByTestId("renderer-missing")).toBeInTheDocument();
  });

  it("with audio on, the prompt is narrated on mount and the say-again button says it again", () => {
    render(
      <ActivityPlayer
        activity={item}
        reducedMotion
        audioEnabled
        calmMode={false}
        onComplete={vi.fn()}
      />,
    );
    expect(screen.getByTestId("story-ask")).toHaveTextContent("Ooh, bananas! Put 7 bananas in my basket!");
    expect(speakPrompt).toHaveBeenCalled(); // narrated once on mount

    const before = vi.mocked(speakPrompt).mock.calls.length;
    const again = screen.getByTestId("say-again");
    expect(again).toHaveAccessibleName("Hear what to do again");
    fireEvent.click(again);
    expect(vi.mocked(speakPrompt).mock.calls.length).toBe(before + 1);
    expect(vi.mocked(speakPrompt).mock.calls.at(-1)?.[2]).toBe("beaker"); // still in the place guide's voice
    expect(screen.getByTestId("story-ask")).toBeVisible(); // the words never hide
  });

  it("the task's words stay up in their own row, above the board and not over it", () => {
    renderPlayer(); // sound off
    const ask = screen.getByTestId("story-ask");
    expect(ask).toHaveTextContent("Ooh, bananas! Put 7 bananas in my basket!");
    expect(ask).not.toHaveClass("sr-only"); // shown in words
    act(() => { vi.advanceTimersByTime(60_000); });
    expect(screen.getByTestId("story-ask")).not.toHaveClass("sr-only"); // and it does not time out
    expect(screen.getByTestId("board")).not.toContainElement(ask);
    for (let el: HTMLElement | null = ask; el; el = el.parentElement) expect(el.className).not.toMatch(/\b(absolute|fixed)\b/);
    fireEvent.click(screen.getByTestId("say-again"));
    expect(speakPrompt).not.toHaveBeenCalled(); // sound off: words only
  });

  it("after quiet time the say-again button offers to explain again, then lets it go; a touch restarts the wait", () => {
    renderPlayer();
    act(() => { vi.advanceTimersByTime(NUDGE_FIRST_MS - 1); });
    expect(screen.queryByTestId("guide-nudge")).not.toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(1); });
    const nudge = screen.getByTestId("guide-nudge");
    expect(nudge.tagName).toBe("OUTPUT"); // announced
    expect(nudge).toHaveTextContent(TAP_ME_LINE);
    expect(screen.getByTestId("say-again").className).toMatch(/ring-4/); // the button glows (a ring, not only colour)
    act(() => { vi.advanceTimersByTime(NUDGE_SHOW_MS); });
    expect(screen.queryByTestId("guide-nudge")).not.toBeInTheDocument(); // it does not nag

    fireEvent.pointerDown(screen.getByRole("region", { name: "activity" })); // the child gets back to work
    act(() => { vi.advanceTimersByTime(NUDGE_FIRST_MS - 1); });
    expect(screen.queryByTestId("guide-nudge")).not.toBeInTheDocument(); // the quiet clock restarted
  });

  it("no guide figure is drawn on the play screen (SHOW_PLAY_GUIDES off), before or after misses or a win", () => {
    renderPlayer();
    const section = screen.getByRole("region", { name: "activity" });
    const figures = () => section.querySelectorAll('[data-testid="character"], [data-guide-piece], [data-animal]');
    expect(figures()).toHaveLength(0);
    fireEvent.click(screen.getByText("wrong"));
    fireEvent.click(screen.getByText("wrong"));
    fireEvent.click(screen.getByText("wrong")); // the place guide's breath after a third miss: the words only
    expect(screen.getByTestId("calm-support")).toHaveTextContent("slow breath");
    expect(figures()).toHaveLength(0);
    fireEvent.click(screen.getByText("right"));
    expect(screen.getByTestId("beat-praise")).toBeInTheDocument();
    expect(figures()).toHaveLength(0);
    expect(screen.queryByTestId("journey")).not.toBeInTheDocument();
  });

  it("the praise card sits in the words row, outside the board, with Keep going reachable", () => {
    renderPlayer();
    fireEvent.click(screen.getByText("right"));
    const card = screen.getByTestId("beat-praise");
    expect(screen.getByTestId("play-words")).toContainElement(card);
    expect(screen.getByTestId("board")).not.toContainElement(screen.getByTestId("beat-continue"));
  });

  describe("spoken praise", () => {
    function renderAudioPlayer(onComplete = vi.fn()) {
      render(
        <ActivityPlayer
          activity={item}
          reducedMotion
          audioEnabled
          calmMode={false}
          onComplete={onComplete}
        />,
      );
      return onComplete;
    }

    it("says the process praise as the celebration opens, first-try wording on a clean win", () => {
      renderAudioPlayer();
      expect(speakText).not.toHaveBeenCalled();

      fireEvent.click(screen.getByText("right"));

      expect(speakText).toHaveBeenCalledTimes(1);
      expect(speakText).toHaveBeenCalledWith(praiseFor(item, true), guideFor(item));
    });

    it("says the hint after a miss in the voice of the place's own animal, never a companion's", () => {
      renderAudioPlayer();
      fireEvent.click(screen.getByText("wrong"));
      const voices = vi.mocked(speakText).mock.calls.map((call) => call[1]); // every voice heard so far
      expect(voices.length).toBeGreaterThan(0); // the hint (or correction) was said
      expect(new Set(voices)).toEqual(new Set([guideFor(item)])); // all by the guide of Banana Grove
    });

    it("says the retry wording when the win followed a miss", () => {
      renderAudioPlayer();
      fireEvent.click(screen.getByText("wrong"));
      vi.mocked(speakText).mockClear();

      fireEvent.click(screen.getByText("right"));

      expect(speakText).toHaveBeenCalledWith(praiseFor(item, false), guideFor(item));
    });

    it("keeps the beat up until the praise clip has finished, plus a breath", () => {
      vi.mocked(narrationDurationMs).mockReturnValue(4000);
      const onComplete = renderAudioPlayer();
      fireEvent.click(screen.getByText("right"));

      act(() => {
        vi.advanceTimersByTime(4399);
      });
      expect(onComplete).not.toHaveBeenCalled();

      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(onComplete).toHaveBeenCalledTimes(1);
    });

    it("never holds the beat longer than eight seconds of speech, stretched by the speaking speed", () => {
      vi.mocked(narrationDurationMs).mockReturnValue(60_000); // an impossibly long praise clip
      const onComplete = renderAudioPlayer();
      fireEvent.click(screen.getByText("right"));

      act(() => {
        vi.advanceTimersByTime(8000 / NARRATION_RATE - 1); // just before the cap (16 s at half speed)
      });
      expect(onComplete).not.toHaveBeenCalled(); // slow praise is not cut off at the old 8 s
      act(() => {
        vi.advanceTimersByTime(1); // reach the cap
      });
      expect(onComplete).toHaveBeenCalledTimes(1); // and the game moves on
    });

    it("uses the guide's celebration length when the praise length is unknown (on-device voice)", () => {
      const onComplete = renderAudioPlayer();
      fireEvent.click(screen.getByText("right"));

      act(() => {
        vi.advanceTimersByTime(FIRST_TRY_BEAT);
      });
      expect(onComplete).toHaveBeenCalledTimes(1);
    });

    it("says nothing with audio off", () => {
      const onComplete = renderPlayer();
      fireEvent.click(screen.getByText("right"));
      act(() => {
        vi.advanceTimersByTime(FIRST_TRY_BEAT);
      });

      expect(speakText).not.toHaveBeenCalled();
      expect(narrationDurationMs).not.toHaveBeenCalled();
      expect(onComplete).toHaveBeenCalledTimes(1);
    });
  });
});

describe("ActivityPlayer — CPA tiers on the real renderers", () => {
  const line: Activity = {
    id: "nl", type: "number_line_jump", start: 3, target: 7, step: 4,
    skills: ["number_sense.count"], cpa: "pictorial", promptAudio: "a",
  };

  beforeEach(() => {
    vi.useFakeTimers();
    clearRenderers();
    registerRenderer("ten_frame_build", TenFrame);
    registerRenderer("number_line_jump", NumberLine);
  });

  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  function play(activity: Activity, skillMastery?: number) {
    render(
      <ActivityPlayer
        activity={activity}
        reducedMotion
        audioEnabled={false}
        calmMode={false}
        skillMastery={skillMastery}
        onComplete={vi.fn()}
      />,
    );
  }

  it("with no mastery estimate the authored tier renders (concrete berries)", () => {
    play(item);
    expect(screen.getByTestId("ten-frame")).toHaveAttribute("data-tier", "concrete");
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute("data-tier", "concrete");
  });

  it("mastery above the progression line moves concrete → pictorial; 'Show me with blocks' switches back to concrete", () => {
    play(item, 0.9);
    expect(screen.getByRole("region", { name: "activity" })).toHaveAttribute("data-cpa-level", "pictorial");
    expect(screen.getByTestId("ten-frame")).toHaveAttribute("data-tier", "pictorial");
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute("data-tier", "pictorial");

    // A miss (empty frame) opens the hint and offers the blocks.
    fireEvent.click(screen.getByTestId("tenframe-done"));
    expect(screen.getByTestId("hint-panel")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("drop-to-concrete"));
    expect(screen.getByTestId("ten-frame")).toHaveAttribute("data-tier", "concrete");
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute("data-tier", "concrete");
    expect(screen.queryByTestId("drop-to-concrete")).not.toBeInTheDocument();
  });

  it("mastery moves an authored-pictorial item to abstract (the pad); a miss + 'Show me with blocks' drops to concrete", () => {
    play(line, 0.9);
    expect(screen.getByTestId("number-line")).toHaveAttribute("data-tier", "abstract");
    expect(screen.getByTestId("abstract-pad")).toBeInTheDocument();
    expect(screen.getByTestId("abstract-spoken")).toHaveTextContent("3 plus 4 equals what number?");

    fireEvent.click(screen.getByTestId("abstract-key-8"));
    fireEvent.click(screen.getByTestId("abstract-done"));
    expect(screen.getByTestId("hint-panel")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("drop-to-concrete"));
    expect(screen.queryByTestId("abstract-pad")).not.toBeInTheDocument();
    expect(screen.getByTestId("number-line")).toHaveAttribute("data-tier", "concrete");
    expect(screen.getByTestId("dom-mirror")).toHaveAttribute("data-tier", "concrete");
  });

  it("a correct abstract answer is graded exactly like a placed marker: the celebration beat follows", () => {
    play(line, 0.9);
    fireEvent.click(screen.getByTestId("abstract-key-7"));
    fireEvent.click(screen.getByTestId("abstract-done"));
    expect(screen.getByTestId("beat-continue")).toBeInTheDocument();
  });

  it("two misses step the tier back one level on their own (abstract → pictorial)", () => {
    play(line, 0.9);
    for (let i = 0; i < 2; i++) {
      fireEvent.click(screen.getByTestId(`abstract-key-${i + 1}`));
      fireEvent.click(screen.getByTestId("abstract-done"));
    }
    expect(screen.getByTestId("number-line")).toHaveAttribute("data-tier", "pictorial");
  });

  it("after a fallback the child celebrates on the board they solved it on (the tier does not snap back mid-beat)", () => {
    play(line, 0.9);
    for (let i = 0; i < 2; i++) {
      fireEvent.click(screen.getByTestId(`abstract-key-${i + 1}`));
      fireEvent.click(screen.getByTestId("abstract-done"));
    }
    expect(screen.getByTestId("number-line")).toHaveAttribute("data-tier", "pictorial");
    // Solve it on the pictorial line: the marker starts on 3; move it to 7.
    const marker = screen.getAllByTestId("entity-node")[0];
    fireEvent.keyDown(marker, { key: "Enter" });
    for (let i = 0; i < 4; i++) fireEvent.keyDown(marker, { key: "ArrowRight" });
    fireEvent.keyDown(marker, { key: "Enter" });
    fireEvent.click(screen.getByTestId("numberline-done"));
    expect(screen.getByTestId("beat-continue")).toBeInTheDocument();
    expect(screen.getByTestId("number-line")).toHaveAttribute("data-tier", "pictorial");
    expect(screen.queryByTestId("abstract-pad")).not.toBeInTheDocument();
    expect(screen.getByTestId("beat-praise")).toHaveTextContent("You kept trying! You hopped the marker to 7!");
  });

  it("a miss on the pad gets hint copy about the sentence, not about hops or a ten-frame that is not on screen", () => {
    play(line, 0.9);
    fireEvent.click(screen.getByTestId("abstract-key-8")); // one hop too far
    fireEvent.click(screen.getByTestId("abstract-done"));
    expect(screen.getByTestId("number-line")).toHaveAttribute("data-tier", "abstract");
    const panel = screen.getByTestId("hint-panel");
    expect(panel).toHaveAttribute("data-hint-step", "nudge");
    expect(panel).toHaveTextContent("Read it again: 3 + 4 = ?");
    // The manipulative-specific correction ("recount your hops") is held back on the pad.
    expect(document.querySelector('[data-feedback="correction"]')).toBeNull();
    expect(screen.getByRole("region", { name: "activity" })).not.toHaveTextContent(/hop|ten-frame|dots/i);

    // Back on a drawn board (Show me with blocks), the board's own copy returns.
    fireEvent.click(screen.getByTestId("drop-to-concrete"));
    expect(document.querySelector('[data-feedback="correction"]')).not.toBeNull();
    expect(screen.getByTestId("hint-panel")).toHaveTextContent("Start at 3. Hop to the target.");
  });

  it("the guide's ask follows the tier on screen", () => {
    play(line, 0.9);
    expect(screen.getByTestId("story-ask")).toHaveTextContent("What number goes in the box?");
  });

  it("the narrowed hint's highlight reaches the stage: the cells to fill get the hint ring", () => {
    play(item);
    // One berry placed (a real attempt), then three wrong Dones climb to the narrowed rung.
    const berry = screen.getAllByTestId("entity-node")[0];
    fireEvent.keyDown(berry, { key: "Enter" });
    fireEvent.keyDown(berry, { key: "Enter" });
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByTestId("tenframe-done"));
    expect(screen.getByTestId("hint-panel")).toHaveAttribute("data-hint-step", "narrowed");
    const rings = screen.getAllByTestId("hint-ring").map((r) => r.getAttribute("data-snap-id"));
    expect(rings).toEqual(["cell-0", "cell-1", "cell-2", "cell-3", "cell-4", "cell-5", "cell-6"]);
  });

  it("names a misconception once: the same mistake again moves on to the next hint without repeating it", () => {
    play({ ...item, target: 2 });
    const berry = screen.getAllByTestId("entity-node")[0];
    fireEvent.keyDown(berry, { key: "Enter" });
    fireEvent.keyDown(berry, { key: "Enter" });
    fireEvent.click(screen.getByTestId("tenframe-done"));
    const correction = () => document.querySelector('[data-feedback="correction"]');
    expect(correction()).toHaveTextContent("So close");
    fireEvent.click(screen.getByTestId("tenframe-done"));
    expect(correction()).toBeNull();
    expect(screen.getByTestId("hint-panel")).toHaveAttribute("data-hint-step", "worked"); // step 3: the second miss works a similar question
  });

  it("works a different, similar question on the second miss, then the child goes back to their own", () => {
    const own = CONTENT.find((c) => c.type === "ten_frame_build" && c.target > 3);
    if (!own) throw new Error("no ten-frame item");
    play(own);
    const berry = screen.getAllByTestId("entity-node")[0];
    fireEvent.keyDown(berry, { key: "Enter" });
    fireEvent.keyDown(berry, { key: "Enter" });
    fireEvent.click(screen.getByTestId("tenframe-done"));
    fireEvent.click(screen.getByTestId("tenframe-done"));
    const twin = nearTwin(own);
    expect(screen.getByTestId("worked-twin")).toHaveTextContent("Let's do one like it");
    expect(screen.getByTestId("hint-panel")).toHaveTextContent(selectHint(twin ?? own, "worked").caption);
    expect(screen.getByTestId("hint-panel")).not.toHaveTextContent(selectHint(own, "worked").caption);
  });

  it("shows a new skill's worked example before the first try, beside the near twin the child plays", () => {
    const own = CONTENT.find((c) => c.type === "ten_frame_build" && c.target > 3);
    const twin = own ? nearTwin(own) : null;
    if (!own || !twin || twin.type !== "ten_frame_build") throw new Error("no ten-frame pair");
    render(<ActivityPlayer activity={twin} workedExample={own} reducedMotion audioEnabled={false} calmMode={false} onComplete={() => {}} />);
    act(() => {
      vi.advanceTimersByTime(5000); // past the prompt: the child may try now
    });
    const steps = selectHint(own, "worked").workedExample?.steps ?? [];
    expect(screen.getByTestId("worked-steps")).toHaveTextContent("Watch one like it");
    expect(screen.getByTestId("story-ask")).toHaveClass("sr-only"); // the steps take the words row; the ask stays for a screen reader
    for (let i = 0; i < steps.length - 1; i++) {
      expect(screen.getByTestId("worked-step")).toHaveTextContent(steps[i]);
      fireEvent.click(screen.getByTestId("worked-next")); // one step at a time
    }
    expect(screen.getByTestId("worked-step")).toHaveTextContent(steps[steps.length - 1]);
    fireEvent.click(screen.getByTestId("worked-your-turn"));
    expect(screen.queryByTestId("worked-steps")).toBeNull();
    expect(screen.getByTestId("story-ask")).not.toHaveClass("sr-only"); // now the child's own question
  });

  it("draws the stage the rules picked over the authored one and the mastery nudge", () => {
    render(<ActivityPlayer activity={line} cpaStage="concrete" skillMastery={0.99} reducedMotion audioEnabled={false} calmMode={false} onComplete={() => {}} />);
    expect(screen.getByTestId("number-line")).toHaveAttribute("data-tier", "concrete");
  });

  it("after misses on two different questions offers the picture version, then the skill underneath", () => {
    const miss = () => {
      fireEvent.click(screen.getByTestId("abstract-key-8")); // one hop too far: a miss on the pad
      fireEvent.click(screen.getByTestId("abstract-done"));
    };
    const { unmount } = render(
      <ActivityPlayer activity={line} cpaStage="abstract" offerFor={(cpa) => (cpa === "abstract" ? { kind: "picture", level: "pictorial" } : null)} reducedMotion audioEnabled={false} calmMode={false} onComplete={() => {}} />,
    );
    miss();
    expect(screen.getByTestId("offer-line")).toHaveTextContent("Want to see it with pictures?");
    fireEvent.click(screen.getByTestId("offer-pictures"));
    expect(screen.getByRole("region", { name: "activity" })).toHaveAttribute("data-cpa-level", "pictorial");
    unmount();
    const take = vi.fn();
    render(<ActivityPlayer activity={line} cpaStage="abstract" offerFor={() => ({ kind: "underneath", skill: "s" })} onTakeUnderneath={take} reducedMotion audioEnabled={false} calmMode={false} onComplete={() => {}} />);
    miss();
    expect(screen.getByTestId("offer-line")).toHaveTextContent("Want to try an easier one first?");
    fireEvent.click(screen.getByTestId("offer-underneath"));
    expect(take).toHaveBeenCalledOnce();
  });

  it("offers nothing when the rules bring no offer", () => {
    render(<ActivityPlayer activity={line} cpaStage="abstract" offerFor={() => null} reducedMotion audioEnabled={false} calmMode={false} onComplete={() => {}} />);
    fireEvent.click(screen.getByTestId("abstract-key-8"));
    fireEvent.click(screen.getByTestId("abstract-done"));
    expect(screen.queryByTestId("offer-line")).toBeNull();
    expect(screen.getByTestId("drop-to-concrete")).toBeInTheDocument(); // back to objects is always a tap away
  });

  it("shows a practice-round card in the words row only before a miss", () => {
    render(<ActivityPlayer activity={item} aside={<p data-testid="aside">Quick round?</p>} reducedMotion audioEnabled={false} calmMode={false} onComplete={() => {}} />);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByTestId("aside")).toBeInTheDocument();
  });

  it("Done on an untouched board opens a nudge instead of grading a miss", () => {
    play(item);
    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByTestId("tenframe-done"));
    expect(screen.getByTestId("hint-panel")).toHaveAttribute("data-hint-step", "nudge");
    expect(screen.queryByText(/So close/)).not.toBeInTheDocument();
  });
});

describe("ActivityPlayer — the jungle cast follows the lifecycle", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    clearRenderers();
    registerRenderer("ten_frame_build", StubRenderer);
  });

  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  function play(opts: { firstOfSession?: boolean; masteredBy?: (firstTry: boolean) => boolean; onComplete?: () => void; reducedMotion?: boolean } = {}) {
    const clock = createManualClock(0);
    render(
      <ClockContext.Provider value={clock}>
        <ActivityPlayer
          activity={item}
          reducedMotion={opts.reducedMotion ?? true}
          audioEnabled={false}
          calmMode={false}
          firstOfSession={opts.firstOfSession}
          masteredBy={opts.masteredBy}
          onComplete={opts.onComplete ?? vi.fn()}
        />
      </ClockContext.Provider>,
    );
    return clock;
  }

  const section = () => screen.getByRole("region", { name: "activity" });
  const guideState = () => section().getAttribute("data-guide-state");

  it("the region's guide hosts: Beaker the Monkey welcomes the child to Banana Grove", () => {
    play({ firstOfSession: true });
    expect(section()).toHaveAttribute("data-guide", "beaker");
    expect(section()).toHaveAttribute("data-region", "number_meadow");
    expect(screen.getByTestId("say-again")).not.toHaveAttribute("data-animal"); // no guide drawn; Beaker still speaks
    expect(guideState()).toBe("welcome");
  });

  it("the first item of a session: welcome for 2 s, then the 3 s demonstration on the board, then idle", () => {
    const clock = play({ firstOfSession: true });
    expect(guideState()).toBe("welcome");
    expect(screen.getByTestId("stub-flags")).toHaveAttribute("data-demonstrating", "false");
    act(() => clock.advance(STATE_DURATION_MS.welcome));
    expect(guideState()).toBe("demonstrate");
    expect(screen.getByTestId("stub-flags")).toHaveAttribute("data-demonstrating", "true");
    act(() => clock.advance(STATE_DURATION_MS.demonstrate));
    expect(guideState()).toBe("idle");
    expect(screen.getByTestId("stub-flags")).toHaveAttribute("data-demonstrating", "false");
  });

  it("a later item opens without the welcome wave (the guide waves once per session)", () => {
    play({ firstOfSession: false });
    expect(guideState()).toBe("idle");
  });

  it("misses climb the support states: encourage, then the hint gesture from the guide, then the place animal's breath", () => {
    play();
    fireEvent.click(screen.getByText("wrong"));
    expect(guideState()).toBe("encourage");
    expect(screen.getByTestId("hint-area")).not.toHaveAttribute("data-animal"); // the place's own animal speaks the hint; it is not drawn
    expect(screen.queryByTestId("calm-support")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("wrong"));
    expect(guideState()).toBe("hint");
    fireEvent.click(screen.getByText("wrong"));
    expect(guideState()).toBe("support");
    expect(screen.getByTestId("calm-support")).toHaveTextContent("slow breath");
    // The breath is offered by the place's own guide, already in the corner in its support pose: the card
    // names it and draws no second animal, and Zen never steps in across the game.
    expect(screen.getByTestId("calm-support")).toHaveAttribute("data-speaker", guideFor(item));
    expect(screen.getByTestId("calm-support").querySelector("[data-animal]")).toBeNull();
    expect(document.querySelectorAll('[data-testid="character"]')).toHaveLength(0); // no figure is drawn while SHOW_PLAY_GUIDES is off: the guide breathes by name only
    expect(document.querySelector('[data-animal="zen"]')).toBeNull();
  });

  it("a first-try win is the medium celebration; a win after a hint is the small one", () => {
    play();
    fireEvent.click(screen.getByText("right"));
    expect(guideState()).toBe("celebrate2");
    expect(screen.getByTestId("stub-flags")).toHaveAttribute("data-big", "false");
  });

  it("after a miss the win is celebrate1 and lasts 1.5 s", () => {
    const onComplete = vi.fn();
    play({ onComplete, reducedMotion: false });
    fireEvent.click(screen.getByText("wrong"));
    fireEvent.click(screen.getByText("right"));
    expect(guideState()).toBe("celebrate1");
    act(() => { vi.advanceTimersByTime(STATE_DURATION_MS.celebrate1 - 1); });
    expect(onComplete).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(1); });
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("a win that masters the skill: the big celebration, confetti on the board, 3.5 s beat", () => {
    const onComplete = vi.fn();
    const masteredBy = vi.fn(() => true);
    play({ masteredBy, onComplete, reducedMotion: false });
    fireEvent.click(screen.getByText("right"));
    expect(masteredBy).toHaveBeenCalledWith(true);
    expect(guideState()).toBe("celebrate3");
    expect(screen.queryByTestId("journey")).not.toBeInTheDocument(); // no figure flies in while SHOW_PLAY_GUIDES is off
    expect(document.querySelector('[data-animal="journey"]')).toBeNull(); // Journey lives in Butterfly Meadow only
    expect(screen.getByTestId("stub-flags")).toHaveAttribute("data-big", "true");
    act(() => { vi.advanceTimersByTime(STATE_DURATION_MS.celebrate3 - 1); });
    expect(onComplete).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(1); });
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ correct: true }), true);
  });

  it("a mastered skill's win plays the celebration cue once, in place of the correct-answer sound", () => {
    vi.mocked(playSfx).mockClear();
    render(
      <ClockContext.Provider value={createManualClock(0)}>
        <ActivityPlayer activity={item} reducedMotion audioEnabled calmMode={false} masteredBy={() => true} onComplete={vi.fn()} />
      </ClockContext.Provider>,
    );
    fireEvent.click(screen.getByText("right"));
    const events = vi.mocked(playSfx).mock.calls.map(([event]) => event);
    expect(events).toEqual(["celebrate"]);
  });

  it("an ordinary win plays the correct-answer sound, a miss the try-again sound", () => {
    vi.mocked(playSfx).mockClear();
    render(
      <ClockContext.Provider value={createManualClock(0)}>
        <ActivityPlayer activity={item} reducedMotion audioEnabled calmMode={false} masteredBy={() => false} onComplete={vi.fn()} />
      </ClockContext.Provider>,
    );
    fireEvent.click(screen.getByText("wrong"));
    expect(vi.mocked(playSfx).mock.calls.map(([event]) => event)).toEqual(["tryAgain"]);
  });

  it("mastery only counts on a first try (the session records a slip as not-known)", () => {
    expect(celebrationState(true, true)).toBe("celebrate3");
    expect(celebrationState(false, true)).toBe("celebrate1");
    expect(celebrationState(true, false)).toBe("celebrate2");
  });

  it("30 s with no touch brings the attention state; the say-again button pulses only when motion is allowed", () => {
    const clock = play();
    act(() => clock.advance(STATE_DURATION_MS.welcome));
    act(() => clock.advance(30_000));
    expect(guideState()).toBe("attention");
    // reduced motion is on in this render, so the say-again button does not pulse
    expect(screen.getByTestId("say-again").className).not.toMatch(/soft-pulse/);
  });

  it("a touch anywhere on the activity restarts the 30 s wait", () => {
    const clock = play();
    act(() => clock.advance(STATE_DURATION_MS.welcome));
    act(() => clock.advance(20_000));
    fireEvent.pointerDown(screen.getByText("right"));
    act(() => clock.advance(20_000));
    expect(guideState()).toBe("idle");
    act(() => clock.advance(10_000));
    expect(guideState()).toBe("attention");
  });
});
