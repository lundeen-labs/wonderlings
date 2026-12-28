import { useEffect, useState } from "react";

/**
 * A phone held sideways: 360-430 CSS px tall. The play screen puts the prompt beside the board
 * and the map shrinks its labels. Keep in step with the `short` variant in src/index.css.
 */
export const SHORT_SCREEN_QUERY = "(max-height: 500px)";

/** A phone or compact viewport where maps switch to docked flex-column chrome and collision-free labels. */
export const PHONE_SCREEN_QUERY = "(max-width: 899px), (max-height: 500px)";

/** The current answer to a media query, without subscribing (for layout measurements). */
export function matchesMedia(query: string): boolean {
  try {
    return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(query).matches;
  } catch {
    return false;
  }
}

/** A media query's answer that re-renders when it changes (rotation, window resize). */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => matchesMedia(query));
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mql = window.matchMedia(query);
    setMatches(mql.matches);
    const onChange = (e: MediaQueryListEvent) => setMatches(e.matches);
    mql.addEventListener?.("change", onChange);
    return () => mql.removeEventListener?.("change", onChange);
  }, [query]);
  return matches;
}

export function useShortScreen(): boolean {
  return useMediaQuery(SHORT_SCREEN_QUERY);
}

export function usePhoneScreen(): boolean {
  return useMediaQuery(PHONE_SCREEN_QUERY);
}
