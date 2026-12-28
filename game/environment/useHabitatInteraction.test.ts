import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type HabitatResident, useHabitatInteraction } from "./useHabitatInteraction";

const REEF_RESIDENTS: readonly HabitatResident[] = [
  { id: "shelly", u: 0.25, v: 0.5 },
  { id: "inky", u: 0.7, v: 0.5 },
];

const NO_RESIDENTS: readonly HabitatResident[] = [];

describe("useHabitatInteraction", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("caps live disturbance ripples at 4, runs autonomous AI loops, and expires reactions after 2200 ms", () => {
    vi.useFakeTimers();
    const { result, unmount } = renderHook(() => useHabitatInteraction("reef", REEF_RESIDENTS, false));

    act(() => {
      for (let i = 0; i < 6; i++) {
        result.current.emitDisturbance(0.1 * i, 0.5, "tap");
      }
    });
    expect(result.current.ripplesRef.current).toHaveLength(4);

    act(() => {
      result.current.emitDisturbance(0.25, 0.5, "tap");
    });
    expect(result.current.reactions.shelly?.state).toBe("welcome");

    act(() => {
      vi.advanceTimersByTime(2250);
    });
    expect(result.current.reactions.shelly).toBeUndefined();
    expect(result.current.phase).toBeGreaterThan(0);

    // Advance so independent AnimalBrain timers trigger autonomous activity on at least one resident.
    let sawAutonomous = false;
    for (let step = 0; step < 120; step++) {
      act(() => {
        vi.advanceTimersByTime(250);
      });
      if (Object.keys(result.current.reactions).length > 0) {
        sawAutonomous = true;
        break;
      }
    }
    expect(sawAutonomous).toBe(true);
    unmount();
  });

  it("updates shader refs without polling React state when no residents are attached", () => {
    vi.useFakeTimers();
    const { result, unmount } = renderHook(() => useHabitatInteraction("jungle", NO_RESIDENTS, false));

    act(() => {
      result.current.emitDisturbance(0.4, 0.6, "tap");
      vi.advanceTimersByTime(9500);
    });
    expect(result.current.phase).toBe(0);
    expect(result.current.ripplesRef.current.length).toBeGreaterThan(0);
    unmount();
  });

  it("holds still and emits zero timers or ripples when calm/reduced-motion is active", () => {
    vi.useFakeTimers();
    const { result, rerender, unmount } = renderHook(
      ({ still }) => useHabitatInteraction("reef", REEF_RESIDENTS, still),
      { initialProps: { still: false } },
    );

    act(() => {
      result.current.emitDisturbance(0.25, 0.5, "tap");
    });
    expect(result.current.ripplesRef.current.length).toBeGreaterThan(0);

    rerender({ still: true });
    expect(result.current.ripplesRef.current).toEqual([]);
    expect(result.current.reactions).toEqual({});

    act(() => {
      result.current.emitDisturbance(0.25, 0.5, "tap");
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.ripplesRef.current).toEqual([]);
    expect(result.current.gustRef.current).toBe(0);
    unmount();
  });

  it("initializes gustRef to 0, clamps tap impulses to 0.65, and decays cleanly", () => {
    vi.useFakeTimers();
    const { result, unmount } = renderHook(() => useHabitatInteraction("jungle", REEF_RESIDENTS, false));
    expect(result.current.gustRef.current).toBe(0);

    act(() => {
      for (let i = 0; i < 6; i++) result.current.emitDisturbance(0.4, 0.5, "tap");
    });
    expect(result.current.gustRef.current).toBeCloseTo(0.65, 3);

    act(() => {
      vi.advanceTimersByTime(640);
    });
    expect(result.current.gustRef.current).toBeLessThan(0.65);
    unmount();
  });
});
