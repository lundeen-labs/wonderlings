import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { useDocumentFlags, useReducedMotion } from "./motion";

/**
 * Build a minimal MediaQueryList stub. `matchesReduce` decides what the
 * `(prefers-reduced-motion: reduce)` query resolves to.
 */
function stubMatchMedia(matchesReduce: boolean) {
  window.matchMedia = vi.fn((query: string) => {
    const isReduceQuery = query.includes("reduce");
    return {
      matches: isReduceQuery ? matchesReduce : false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    } as unknown as MediaQueryList;
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useReducedMotion", () => {
  it("returns true when prefers-reduced-motion is reduce", () => {
    stubMatchMedia(true);
    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(true);
  });

  it("returns false when prefers-reduced-motion is not set", () => {
    stubMatchMedia(false);
    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(false);
  });
});

describe("useDocumentFlags", () => {
  it("mirrors calm mode and the motion choice onto <html>", () => {
    const { rerender } = renderHook(({ calm, reduce, play }) => useDocumentFlags(calm, reduce, play), {
      initialProps: { calm: true, reduce: false, play: true },
    });
    const html = document.documentElement;
    expect([html.dataset.calm, html.dataset.reduceMotion, html.dataset.motion]).toEqual(["true", "false", "full"]);
    rerender({ calm: false, reduce: true, play: true });
    expect([html.dataset.calm, html.dataset.reduceMotion, html.dataset.motion]).toEqual(["false", "true", "reduce"]);
    rerender({ calm: false, reduce: false, play: false });
    expect(html.dataset.motion).toBe("auto");
  });
});
