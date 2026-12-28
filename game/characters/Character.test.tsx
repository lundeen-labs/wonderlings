import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { act, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { Character } from "./Character";
import { ClockContext, createManualClock } from "./clock";
import { ANIMALS } from "./index";
import { allFrames, BLINK_GAPS_MS, GESTURE_FIRST_MS, SEQUENCE_FRAMES, spriteAt, staggerMs, stillFrame } from "./sprites";
import { ACTIVE_STATES, ALL_STATES, type AnimalId, STATE_DURATION_MS } from "./types";

const IDS = Object.keys(ANIMALS) as AnimalId[];

function renderAt(node: ReactNode) {
  const clock = createManualClock(0);
  const utils = render(<ClockContext.Provider value={clock}>{node}</ClockContext.Provider>);
  return { clock, ...utils };
}

function frameOf(container: HTMLElement): string {
  return container.querySelector("[data-testid=character]")?.getAttribute("data-frame") ?? "";
}

describe("sprite schedule (frame-by-frame, as the spec chose)", () => {
  it("has the spec's frame counts: 4 breathing frames and 6 welcome frames", () => {
    expect(SEQUENCE_FRAMES.idle).toBe(4);
    expect(SEQUENCE_FRAMES.welcome).toBe(6);
  });

  it("cycles the 4 breathing frames once every 3.4 s while idle", () => {
    const seen = [0, 900, 1750, 2600, 3450].map((t) => spriteAt("idle", t, 100, false));
    expect(seen.map((f) => `${f.sequence}${f.n}`)).toEqual(["idle1", "idle2", "idle3", "idle4", "idle1"]);
  });

  it("spreads every state's frames evenly over its spec duration and ends on the last frame", () => {
    for (const state of ACTIVE_STATES) {
      const count = SEQUENCE_FRAMES[state];
      const d = STATE_DURATION_MS[state];
      expect(spriteAt(state, 0, 100, false)).toMatchObject({ sequence: state, n: 1 });
      expect(spriteAt(state, d - 1, 100, false).n).toBe(count);
      const ns = new Set<number>();
      for (let t = 0; t < d; t += 10) ns.add(spriteAt(state, t, 100, false).n);
      expect(ns.size).toBe(count);
    }
  });

  it("shows the blink frame calmly every 4.2 to 5.6 s while idle", () => {
    expect(spriteAt("idle", 100, BLINK_GAPS_MS[0] - 100, false).sequence).toBe("blink");
    expect(spriteAt("idle", 100, BLINK_GAPS_MS[0] - 300, false).sequence).toBe("idle");
    let blinks = 0;
    let prev = false;
    for (let age = 0; age < 20_000; age += 10) {
      const b = spriteAt("idle", 100, age, false).sequence === "blink";
      if (b && !prev) blinks++;
      prev = b;
    }
    expect(blinks).toBeGreaterThanOrEqual(3);
    expect(blinks).toBeLessThanOrEqual(5);
  });

  it("plays the personality gesture during a long idle", () => {
    expect(spriteAt("idle", GESTURE_FIRST_MS + 600, 1000, false).sequence).toBe("gesture");
  });

  it("holds one peak frame per state under reduced motion, and still blinks", () => {
    for (const state of ACTIVE_STATES) {
      const a = spriteAt(state, 0, 100, true);
      const b = spriteAt(state, STATE_DURATION_MS[state] - 1, 100, true);
      expect(a).toEqual(b);
      expect(a.n).toBe(stillFrame(state));
    }
    expect(spriteAt("idle", 0, 1000, true)).toMatchObject({ sequence: "idle", n: 1 });
    expect(spriteAt("idle", 0, BLINK_GAPS_MS[0] - 100, true).sequence).toBe("blink");
  });

  it("is deterministic: the same times give the same frame", () => {
    for (const state of ALL_STATES) {
      for (const t of [0, 333, 1234, 2999]) expect(spriteAt(state, t, t, false)).toEqual(spriteAt(state, t, t, false));
    }
  });

  it("ships every frame file for all ten animals", () => {
    const pub = resolve(__dirname, "../../public");
    const missing = IDS.flatMap((id) => allFrames(id)).filter((url) => !existsSync(resolve(pub, url.replace(/^\//, ""))));
    expect(missing).toEqual([]);
  });
});

describe("Character", () => {
  it.each(IDS)("%s plays and finishes every state", (animal) => {
    for (const state of ALL_STATES) {
      const onStateEnd = vi.fn();
      const { clock, container, unmount } = renderAt(<Character animal={animal} state={state} size={64} onStateEnd={onStateEnd} />);
      const img = container.querySelector("img");
      expect(img?.getAttribute("src")).toMatch(new RegExp(`sprites/${animal}/(${state}|blink|idle)_[0-9]{2}[.]webp$`));
      const length = state === "idle" ? 4000 : STATE_DURATION_MS[state];
      act(() => {
        for (let t = 0; t < length + 50; t += 50) clock.advance(50);
      });
      if (state === "idle") expect(onStateEnd).not.toHaveBeenCalled();
      else {
        expect(onStateEnd).toHaveBeenCalledTimes(1);
        expect(onStateEnd).toHaveBeenCalledWith(state);
      }
      unmount();
    }
  });

  it("changes frame over time in motion mode", () => {
    const { clock, container } = renderAt(<Character animal="beaker" state="welcome" size={64} />);
    expect(frameOf(container)).toBe("welcome_01");
    act(() => clock.advance(1100));
    expect(frameOf(container)).toBe("welcome_04");
  });

  it("holds still under reduced motion", () => {
    const { clock, container } = renderAt(<Character animal="beaker" state="welcome" size={64} reducedMotion />);
    const first = frameOf(container);
    act(() => clock.advance(1500));
    expect(frameOf(container)).toBe(first);
    expect(container.querySelector("[data-still]")?.getAttribute("data-still")).toBe("true");
  });

  it("only writes the parts that changed, so a still pose costs no work frame after frame", () => {
    const { clock, container } = renderAt(<Character animal="newton" state="idle" size={64} reducedMotion />);
    const parts = [...container.querySelectorAll("[data-part]")].filter((el) => el.getAttribute("data-part") !== "lid");
    const writes = parts.map((el) => vi.spyOn(el, "setAttribute"));
    act(() => {
      // Long enough for blinks: a blink re-poses the eyelids only.
      for (let t = 0; t < 8000; t += 50) clock.advance(50);
    });
    for (const spy of writes) expect(spy).not.toHaveBeenCalledWith("transform", expect.anything());
  });

  it("is decorative by default and a labelled image when given a label", () => {
    const { container, unmount } = renderAt(<Character animal="newton" state="idle" size={64} />);
    expect(container.querySelector("[data-testid=character]")?.getAttribute("aria-hidden")).toBe("true");
    unmount();
    renderAt(<Character animal="newton" state="idle" size={64} label="Newton the Elephant" />);
    expect(screen.getByRole("img", { name: "Newton the Elephant" })).toBeInTheDocument();
  });

  it("replays the same state when pulse changes", () => {
    const onStateEnd = vi.fn();
    const clock = createManualClock(0);
    const view = (pulse: number) => (
      <ClockContext.Provider value={clock}>
        <Character animal="rhythm" state="celebrate1" size={64} pulse={pulse} onStateEnd={onStateEnd} />
      </ClockContext.Provider>
    );
    const { container, rerender } = render(view(0));
    act(() => clock.advance(1000));
    rerender(view(1));
    expect(frameOf(container)).toBe("celebrate1_01");
    act(() => clock.advance(1000));
    expect(onStateEnd).not.toHaveBeenCalled();
    act(() => clock.advance(600));
    expect(onStateEnd).toHaveBeenCalledTimes(1);
  });

  it("throws confetti for the level 3 celebration only", () => {
    const { clock, container, unmount } = renderAt(<Character animal="journey" state="celebrate3" size={64} />);
    act(() => clock.advance(500));
    expect(container.querySelector("[data-confetti]")).not.toBeNull();
    unmount();
    const other = renderAt(<Character animal="journey" state="celebrate2" size={64} />);
    act(() => other.clock.advance(500));
    expect(other.container.querySelector("[data-confetti]")).toBeNull();
  });

  it("lets Pixel the Chameleon change colour at runtime", () => {
    const { container } = renderAt(<Character animal="pixel" state="idle" size={64} tint="#FFC93C" />);
    expect(container.querySelector("[data-tint]")?.getAttribute("data-tint")).toBe("#FFC93C");
  });

  it("cycles lively facial expressions calmly on idle stages while staying core when calm", () => {
    const targetMs = (((5400 - staggerMs("beaker")) % 14_000) + 14_000) % 14_000 || 5400;
    const { clock, container, unmount } = renderAt(<Character animal="beaker" state="idle" size={64} lively />);
    act(() => clock.advance(targetMs));
    expect(container.querySelector("[data-testid=character]")?.getAttribute("data-face")).toBe("lively");
    for (let ms = 0; ms < 14_000; ms += 500) {
      act(() => clock.advance(500));
      expect(container.querySelector("[data-testid=character]")?.getAttribute("data-frame")).not.toBe("mouth_C");
    }
    unmount();
    const stillView = renderAt(<Character animal="beaker" state="idle" size={64} lively calm />);
    act(() => stillView.clock.advance(targetMs));
    expect(stillView.container.querySelector("[data-testid=character]")?.getAttribute("data-face")).toBe("core");
  });

  it("copies the spec's names for all ten animals", () => {
    expect(IDS).toHaveLength(10);
    for (const a of Object.values(ANIMALS)) {
      expect(a.fullName).toBe(`${a.name} the ${a.species}`);
      expect(a.voice.length).toBeGreaterThan(5);
      expect(a.signature.length).toBeGreaterThan(5);
    }
  });
});
