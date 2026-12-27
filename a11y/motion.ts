import { useEffect, useState } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

/**
 * Reports whether the user has requested reduced motion via the OS/browser
 * `prefers-reduced-motion: reduce` setting. SSR-safe: returns `false` when
 * `window` is unavailable, and subscribes to live changes on the client.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return false;
    }
    return window.matchMedia(QUERY).matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }

    const mql = window.matchMedia(QUERY);
    // Re-sync in case the value changed between the initial render and effect.
    setReduced(mql.matches);

    const onChange = (event: MediaQueryListEvent) => {
      setReduced(event.matches);
    };

    mql.addEventListener("change", onChange);
    return () => {
      mql.removeEventListener("change", onChange);
    };
  }, []);

  return reduced;
}

/**
 * Mirrors the calm and motion settings onto `<html>` for the a11y CSS: `data-calm` (calm mode),
 * `data-reduce-motion` (the OS request OR the in-app toggle, so the in-app toggle stops every animation,
 * the world-map island float included, not only what the OS media query reaches) and `data-motion`
 * ("reduce", "full" when a grown-up chose to play animations although the device asks for less, else
 * "auto"; read by the CSS and by game/characters/motionGate.ts).
 */
export function useDocumentFlags(calmMode: boolean, reducedMotion: boolean, playMotion: boolean): void {
  useEffect(() => {
    document.documentElement.setAttribute("data-calm", calmMode ? "true" : "false");
  }, [calmMode]);
  useEffect(() => {
    document.documentElement.setAttribute("data-reduce-motion", reducedMotion ? "true" : "false");
    document.documentElement.setAttribute("data-motion", reducedMotion ? "reduce" : playMotion ? "full" : "auto");
  }, [reducedMotion, playMotion]);
}
