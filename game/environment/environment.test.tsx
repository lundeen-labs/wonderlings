import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { act, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { ClockContext, createManualClock } from "../characters/clock";
import { JUNGLE_VARIANTS, JungleBackdrop, REGION_VARIANT, SUNBEAM_FRAMES, sceneUrl } from "./JungleBackdrop";
import { layerOffset, layerTransform, PARALLAX_REACH } from "./parallax";
import { sequenceFrame } from "./SpriteLoop";

function renderAt(node: ReactNode) {
  const clock = createManualClock(0);
  const utils = render(<ClockContext.Provider value={clock}>{node}</ClockContext.Provider>);
  return { clock, ...utils };
}

describe("the spec's jungle sprite sequences", () => {
  it("keeps the spec's 4 sunbeam phases", () => {
    expect(SUNBEAM_FRAMES).toBe(4);
  });

  it("steps a loop through every frame and back to frame 1", () => {
    const seen = [0, 1000, 2000, 3000, 4000, 5000, 6000].map((t) => sequenceFrame(6, 6000, true, t, false, 1));
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 1]);
  });

  it("plays a one-shot sequence once and holds its last frame", () => {
    expect(sequenceFrame(5, 3000, false, 0, false, 5)).toBe(1);
    expect(sequenceFrame(5, 3000, false, 2999, false, 5)).toBe(5);
    expect(sequenceFrame(5, 3000, false, 60_000, false, 5)).toBe(5);
  });

  it("holds one frame when motion is off", () => {
    for (const t of [0, 1234, 9999]) expect(sequenceFrame(8, 720, true, t, true, 1)).toBe(1);
  });

  it("ships every frame file", () => {
    const pub = resolve(__dirname, "../../public");
    const urls = [
      ...JUNGLE_VARIANTS.flatMap((v) => Array.from({ length: SUNBEAM_FRAMES }, (_, i) => sceneUrl(v, i + 1))),
      ...["landscape", "portrait"].flatMap((a) => [`/sprites/jungle/map_${a}_wide.webp`, `/sprites/jungle/mask_map_${a}.webp`]),
      ...JUNGLE_VARIANTS.map((v) => `/sprites/jungle/mask_${v}.webp`),
    ];
    expect(urls.filter((u) => !existsSync(resolve(pub, u.replace(/^\//, ""))))).toEqual([]);
  });
});

describe("parallax", () => {
  it("moves near layers more than far ones, opposite the camera, and never past the reach", () => {
    expect(layerOffset(0, 1, 1)).toEqual({ x: -0, y: -0 });
    expect(layerOffset(1, 1, 0).x).toBe(-PARALLAX_REACH.x);
    expect(Math.abs(layerOffset(0.25, 1, 0).x)).toBeLessThan(Math.abs(layerOffset(0.75, 1, 0).x));
    expect(layerOffset(1, 5, -5)).toEqual({ x: -PARALLAX_REACH.x, y: PARALLAX_REACH.y });
  });
});

describe("JungleBackdrop", () => {
  afterEach(() => {
    document.documentElement.removeAttribute("data-calm");
    document.documentElement.removeAttribute("data-reduce-motion");
  });

  it("shows one painted scene, with nothing drawn in another style over it, hidden from screen readers", () => {
    renderAt(<JungleBackdrop />);
    const backdrop = screen.getByTestId("jungle-backdrop");
    expect(backdrop).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByTestId("jungle-scene").getAttribute("src")).toMatch(/sprites\/jungle\/journey_01\.webp$/);
    expect(backdrop.querySelectorAll("img")).toHaveLength(1);
    expect(backdrop).toHaveAttribute("data-still", "false");
  });

  it("steps the scene through the 4 sunbeam frames, 2 s each", () => {
    const { clock } = renderAt(<JungleBackdrop variant="pond" />);
    const frames: string[] = [];
    for (let i = 0; i < 4; i++) {
      frames.push(screen.getByTestId("jungle-scene").getAttribute("data-frame") ?? "");
      act(() => clock.advance(2000));
    }
    expect(frames).toEqual(["1", "2", "3", "4"]);
  });

  it("has a scene for each map region", () => {
    expect(REGION_VARIANT).toEqual({ number_meadow: "grove", fact_forest: "pond", place_valley: "cliffs", balance_bay: "river" });
    for (const variant of ["grove", "pond", "cliffs", "river"] as const) {
      const { unmount } = renderAt(<JungleBackdrop variant={variant} />);
      expect(screen.getByTestId("jungle-scene").getAttribute("src")).toContain(`${variant}_01.webp`);
      unmount();
    }
  });

  it("holds still under reduced motion, from the prop or the in-app switch", () => {
    const { clock, unmount } = renderAt(<JungleBackdrop reducedMotion />);
    expect(screen.getByTestId("jungle-backdrop")).toHaveAttribute("data-still", "true");
    act(() => clock.advance(5000));
    expect(screen.getByTestId("jungle-scene")).toHaveAttribute("data-frame", "1");
    unmount();
    document.documentElement.setAttribute("data-reduce-motion", "true");
    renderAt(<JungleBackdrop />);
    expect(screen.getByTestId("jungle-backdrop")).toHaveAttribute("data-still", "true");
  });

  it("calm mode holds still and lays no animal over the scene (Zen lives in Hammock Hollow only)", () => {
    renderAt(<JungleBackdrop calm />);
    expect(screen.getByTestId("jungle-backdrop")).toHaveAttribute("data-still", "true");
    expect(screen.queryByTestId("calm-zen")).toBeNull();
    expect(screen.getByTestId("jungle-backdrop").querySelector("[data-animal]")).toBeNull();
  });

  it("moves the camera by sliding each layer box", () => {
    renderAt(<JungleBackdrop focus={{ x: 1, y: 0.5 }} />);
    for (const layer of screen.getByTestId("jungle-backdrop").querySelectorAll<HTMLElement>("[data-depth]")) {
      expect(layer.style.transform).toBe(layerTransform(Number(layer.dataset.depth), 1, 0));
    }
  });

  it("keeps the camera centred when still", () => {
    renderAt(<JungleBackdrop calm focus={{ x: 1, y: 1 }} />);
    for (const layer of screen.getByTestId("jungle-backdrop").querySelectorAll<HTMLElement>("[data-depth]")) {
      expect(layer.style.transform).toBe(layerTransform(Number(layer.dataset.depth), 0, 0));
    }
  });
});
