/**
 * Lightweight biome-matched translucent surface styling so standalone boards let
 * the zoomed painted landmark shine through as part of the learning environment
 * instead of blocking it behind flat opaque white cards.
 */

import type { CSSProperties } from "react";
import type { Activity } from "../../core/types";
import { placeThemeFor, type PlaceTheme } from "../placeThemes";

/** Inline surface style for translucent cards harmonized with the active place's painted terrain. */
export function envSurfaceStyle(theme: PlaceTheme, extra?: CSSProperties): CSSProperties {
  return {
    background: theme.cardBg,
    borderColor: theme.border,
    backdropFilter: "blur(6px)",
    WebkitBackdropFilter: "blur(6px)",
    ...extra,
  };
}

export function activitySurfaceStyle(activity: Activity, extra?: CSSProperties): CSSProperties {
  return envSurfaceStyle(placeThemeFor(activity), extra);
}
