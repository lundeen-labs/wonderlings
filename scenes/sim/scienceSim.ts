/**
 * Pure deterministic simulation lookup & NGSS assessment-boundary helpers for
 * all 11 science investigation models. Zero React, zero DOM, zero RNG.
 */

import type { ScienceSimKind } from "../../core/types";

export interface SimMeta {
  sim: ScienceSimKind;
  title: string;
  ngss: string;
  boundaryNote: string;
  accent: string;
  icon: string;
  controlHint: string;
}

export interface SimOutcome {
  sim: ScienceSimKind;
  stageKey: string;
  headline: string;
  detail: string;
  /** Normalized 0–100 visual cue position (distance, growth, shade, light, sound, sky arc). */
  levelPct: number;
  /** Relative qualitative label (no Fahrenheit/Celsius numbers in K–2 heat/shade; no hours in sky). */
  relativeTag: string;
  /** Explicit soil loss percentage for erosion_defense (0–100). */
  soilLossPct?: number;
  /** Single-variable fair-test check for fair_plant_test / push_pull. */
  fairTest?: { fair: boolean; changedCount: number; note: string };
  /** Extra visual cue descriptor used by the SVG consequence renderer. */
  visualState: "low" | "mid" | "high" | "clear" | "soft" | "blocked" | "day" | "dusk" | "night";
}

export const SIM_CATALOG: Record<ScienceSimKind, SimMeta> = {
  push_pull: {
    sim: "push_pull",
    title: "Push & Pull Track",
    ngss: "K-PS2-1",
    boundaryNote: "Vary strength OR direction only; no magnets or formulas.",
    accent: "#E69F00",
    icon: "➡️",
    controlHint: "Pick one push or pull, then run.",
  },
  ramp_target: {
    sim: "ramp_target",
    title: "Ramp Target",
    ngss: "K-PS2-2",
    boundaryNote: "Observe push/ramp distance without friction equations.",
    accent: "#D55E00",
    icon: "📐",
    controlHint: "Choose a ramp setting to roll to the flag.",
  },
  sun_shade: {
    sim: "sun_shade",
    title: "Sun & Shade Shelter",
    ngss: "K-PS3-1",
    boundaryNote: "Relative warmth only (warmer / cooler); no degree numbers.",
    accent: "#F0E442",
    icon: "☂️",
    controlHint: "Test sunlight vs shade covers.",
  },
  heat_change: {
    sim: "heat_change",
    title: "Warm & Cool Tray",
    ngss: "2-PS1-4",
    boundaryNote: "Relative warming or cooling only; no degree numbers.",
    accent: "#D55E00",
    icon: "🧊",
    controlHint: "Pick warm or cool and watch the change.",
  },
  light_beam: {
    sim: "light_beam",
    title: "Lantern Beam",
    ngss: "1-PS4-3",
    boundaryNote: "Test clear, cloudy, or solid materials; no light-speed math.",
    accent: "#56B4E9",
    icon: "🔦",
    controlHint: "Place a material in front of the beam.",
  },
  sound_signal: {
    sim: "sound_signal",
    title: "Sound & Vibrations",
    ngss: "1-PS4-1",
    boundaryNote: "Link vibrations to sound signals without wave equations.",
    accent: "#CC79A7",
    icon: "〰️",
    controlHint: "Test a gentle, steady, or strong signal.",
  },
  plant_needs: {
    sim: "plant_needs",
    title: "Plant Needs Garden",
    ngss: "K-LS1-1",
    boundaryNote: "Plants need light and water; animals need food, water, and shelter.",
    accent: "#009E73",
    icon: "🌱",
    controlHint: "Give the sprout what it needs to perk up.",
  },
  fair_plant_test: {
    sim: "fair_plant_test",
    title: "Fair Plant Test",
    ngss: "2-LS2-1",
    boundaryNote: "Change only ONE variable while holding the other constant.",
    accent: "#009E73",
    icon: "⚖️",
    controlHint: "Compare two pots with one fair change.",
  },
  weather_forecast: {
    sim: "weather_forecast",
    title: "Weather Prep Tower",
    ngss: "K-ESS3-2",
    boundaryNote: "Prepare for local weather patterns safely and practically.",
    accent: "#0072B2",
    icon: "🌧️",
    controlHint: "Pick weather gear, then step outside.",
  },
  sky_cycle: {
    sim: "sky_cycle",
    title: "Sky Cycle Arc",
    ngss: "1-ESS1-1",
    boundaryNote: "Patterns only; stars at night, no hours of daylight numbers.",
    accent: "#0072B2",
    icon: "🌙",
    controlHint: "Step the sky to see the pattern.",
  },
  erosion_defense: {
    sim: "erosion_defense",
    title: "Riverbank Defense",
    ngss: "2-ESS2-1",
    boundaryNote: "Compare bare soil, plant roots, and rock walls during runoff.",
    accent: "#7a5233",
    icon: "🪨",
    controlHint: "Test a barrier against flowing water.",
  },
};

const DEGREE_PATTERN = /\b\d+\s*(?:°|deg(?:rees?)?|fahrenheit|celsius)\b/i;
const HOURS_PATTERN = /\b\d+\s*(?:hrs?|hours?)\b|\bhours?\s+of\s+daylight\b/i;

/** Returns true when text illegally mentions numeric degrees (e.g. "72°F", "20 degrees"). */
export function containsTemperatureNumber(text: string): boolean {
  return DEGREE_PATTERN.test(text);
}

/** Returns true when text illegally mentions daylight hours in K–2 sky copy. */
export function containsDaylightHours(text: string): boolean {
  return HOURS_PATTERN.test(text);
}

/** Validates copy against NGSS K–2 assessment boundaries for a simulation. */
export function checkNgssCopy(sim: ScienceSimKind, text: string): { ok: boolean; issue?: string } {
  if ((sim === "sun_shade" || sim === "heat_change") && containsTemperatureNumber(text)) {
    return { ok: false, issue: "Use relative words (warmer/cooler), not numeric degrees." };
  }
  if (sim === "sky_cycle" && containsDaylightHours(text)) {
    return { ok: false, issue: "Compare daylight by bar length, not hours." };
  }
  return { ok: true };
}

/** Checks control-of-variables strategy: a fair test changes exactly one variable. */
export function evaluateFairTest(
  changedVars: readonly string[],
  heldVars: readonly string[],
): { fair: boolean; changedCount: number; note: string } {
  const changedCount = changedVars.length;
  if (changedCount === 1) {
    return {
      fair: true,
      changedCount,
      note: `Fair test: only ${changedVars[0]} changed${heldVars.length > 0 ? ` (${heldVars.join(", ")} stayed the same)` : ""}.`,
    };
  }
  if (changedCount === 0) {
    return {
      fair: false,
      changedCount,
      note: "Nothing changed between the two pots yet.",
    };
  }
  return {
    fair: false,
    changedCount,
    note: `Not a fair test: ${changedCount} things changed at once (${changedVars.join(" and ")}).`,
  };
}

function includesAny(haystack: string, needles: readonly string[]): boolean {
  const s = haystack.toLowerCase();
  return needles.some((n) => s.includes(n));
}

function soilLossFromText(text: string): number {
  const s = text.toLowerCase();
  if (includesAny(s, ["bare", "none", "open", "no wall", "no roots", "flat sand", "uncovered"])) return 78;
  if (includesAny(s, ["root", "grass", "plant", "willow", "shrub", "reeds", "moss", "sod"])) return 22;
  if (includesAny(s, ["rock", "stone", "dam", "boulder", "rip-rap", "log wall", "gabion"])) return 14;
  if (includesAny(s, ["mulch", "straw", "pebble", "gravel", "fence", "terraced"])) return 34;
  return 48;
}

/**
 * Pure deterministic outcome resolver for every science_lab option.
 * Uses only option label + effect text — never random, never physics-jittered.
 */
export function simulateScienceRun(
  sim: ScienceSimKind,
  optionLabel: string,
  effect: string,
): SimOutcome {
  const combined = `${optionLabel} ${effect}`.toLowerCase();

  switch (sim) {
    case "push_pull": {
      if (includesAny(combined, ["pull", "back", "left", "toward"])) {
        return {
          sim,
          stageKey: "pull-left",
          headline: "Pulled closer",
          detail: effect,
          levelPct: 20,
          relativeTag: "direction: toward",
          visualState: "low",
        };
      }
      if (includesAny(combined, ["big", "strong", "hard", "far", "firm", "two hands"])) {
        return {
          sim,
          stageKey: "stop-far",
          headline: "Rolled far past the marker",
          detail: effect,
          levelPct: 90,
          relativeTag: "strong push · farthest",
          visualState: "high",
        };
      }
      if (includesAny(combined, ["medium", "steady", "middle", "flag"])) {
        return {
          sim,
          stageKey: "stop-flag",
          headline: "Stopped near the middle",
          detail: effect,
          levelPct: 58,
          relativeTag: "medium push · middle",
          visualState: "mid",
        };
      }
      return {
        sim,
        stageKey: "stop-short",
        headline: "Moved a little way",
        detail: effect,
        levelPct: 28,
        relativeTag: "gentle push · shortest",
        visualState: "low",
      };
    }

    case "ramp_target": {
      if (includesAny(combined, ["high", "steep", "tall", "far", "past"])) {
        return { sim, stageKey: "ramp-high", headline: "Fast roll past target", detail: effect, levelPct: 92, relativeTag: "steepest · farthest", visualState: "high" };
      }
      if (includesAny(combined, ["medium", "middle", "two book", "flag", "just right"])) {
        return { sim, stageKey: "ramp-flag", headline: "Hit the target flag", detail: effect, levelPct: 60, relativeTag: "middle ramp · on flag", visualState: "mid" };
      }
      return { sim, stageKey: "ramp-low", headline: "Stopped short of the flag", detail: effect, levelPct: 26, relativeTag: "gentle slope · short", visualState: "low" };
    }

    case "sun_shade": {
      if (includesAny(combined, ["shade", "canopy", "umbrella", "tent", "leaf", "cool", "roof", "tarp"])) {
        return { sim, stageKey: "cool-shade", headline: "Noticeably cooler in shade", detail: effect, levelPct: 24, relativeTag: "cooler surface", visualState: "low" };
      }
      if (includesAny(combined, ["partial", "thin", "net", "dappled", "mesh", "screen"])) {
        return { sim, stageKey: "mild-shade", headline: "A little cooler than sun", detail: effect, levelPct: 54, relativeTag: "less warm", visualState: "mid" };
      }
      return { sim, stageKey: "warm-sun", headline: "Warmer in full sunlight", detail: effect, levelPct: 88, relativeTag: "warmer surface", visualState: "high" };
    }

    case "heat_change": {
      if (includesAny(combined, ["cool", "cold", "freeze", "ice", "shade", "solid", "chill", "harden"])) {
        return { sim, stageKey: "cooled", headline: "Cooled down", detail: effect, levelPct: 20, relativeTag: "cooler · firmer", visualState: "low" };
      }
      if (includesAny(combined, ["warm", "melt", "heat", "sun", "soft", "boil", "steam", "cook"])) {
        return { sim, stageKey: "warmed", headline: "Warmed up", detail: effect, levelPct: 88, relativeTag: "warmer · softer", visualState: "high" };
      }
      return { sim, stageKey: "room", headline: "Stayed about the same", detail: effect, levelPct: 50, relativeTag: "no big change", visualState: "mid" };
    }

    case "light_beam": {
      if (includesAny(combined, ["clear", "glass", "pass", "through", "window", "plastic wrap", "bright"])) {
        return { sim, stageKey: "pass-clear", headline: "Light passed right through", detail: effect, levelPct: 95, relativeTag: "transparent · bright", visualState: "clear" };
      }
      if (includesAny(combined, ["wax", "paper", "frosted", "soft", "glow", "fabric", "some", "translucent"])) {
        return { sim, stageKey: "scatter-soft", headline: "Some light glowed through", detail: effect, levelPct: 55, relativeTag: "translucent · soft glow", visualState: "soft" };
      }
      return { sim, stageKey: "block-shadow", headline: "Light blocked — shadow formed", detail: effect, levelPct: 12, relativeTag: "opaque · dark shadow", visualState: "blocked" };
    }

    case "sound_signal": {
      if (includesAny(combined, ["drum", "loud", "strong", "big", "horn", "far", "hard", "ring", "bell"])) {
        return { sim, stageKey: "wave-strong", headline: "Strong vibrations traveled far", detail: effect, levelPct: 90, relativeTag: "big vibration · louder", visualState: "high" };
      }
      if (includesAny(combined, ["tap", "medium", "steady", "string", "buzz", "hum", "clap"])) {
        return { sim, stageKey: "wave-mid", headline: "Steady vibrations made sound", detail: effect, levelPct: 58, relativeTag: "steady vibration", visualState: "mid" };
      }
      return { sim, stageKey: "wave-soft", headline: "Tiny or stopped vibration", detail: effect, levelPct: 20, relativeTag: "quiet or muted", visualState: "low" };
    }

    case "plant_needs": {
      if (includesAny(combined, ["water and sun", "sun and water", "both", "light and water", "water + sun", "perk", "bloom", "tall"])) {
        return { sim, stageKey: "thrive", headline: "Sprout grew strong and upright", detail: effect, levelPct: 92, relativeTag: "water + light", visualState: "high" };
      }
      if (includesAny(combined, ["water", "sun", "light", "soil", "rain"])) {
        return { sim, stageKey: "partial", headline: "Needs one more thing to thrive", detail: effect, levelPct: 50, relativeTag: "missing one need", visualState: "mid" };
      }
      return { sim, stageKey: "droop", headline: "Still droopy — waiting for needs", detail: effect, levelPct: 18, relativeTag: "drooping", visualState: "low" };
    }

    case "fair_plant_test": {
      const optLower = optionLabel.toLowerCase();
      const unfair = includesAny(combined, ["changed both", "both changed", "two things", "and also", "different pot and", "all changed", "unfair", "both water and", "water and sun", "sun and water"]);
      const changedWater = includesAny(optLower, ["water", "dry", "wet", "rain"]);
      const changedLight = includesAny(optLower, ["sun", "light", "dark", "shade"]);
      const changed = [changedWater ? "water" : null, changedLight ? "light" : null].filter(Boolean) as string[];
      if (changed.length === 0) changed.push(optionLabel);
      const held = changedWater && !changedLight ? ["light", "pot", "soil"] : changedLight && !changedWater ? ["water", "pot", "soil"] : [];
      const check = !unfair && changed.length === 1 ? evaluateFairTest(changed, held) : evaluateFairTest(changed.length >= 2 ? changed : ["water", "light"], []);
      return {
        sim,
        stageKey: check.fair ? "fair-compare" : "unfair-compare",
        headline: check.fair ? "Fair single-variable test" : "Too many things changed",
        detail: effect,
        levelPct: check.fair ? 82 : 34,
        relativeTag: check.fair ? "1 variable changed" : "mixed variables",
        fairTest: check,
        visualState: check.fair ? "high" : "low",
      };
    }

    case "weather_forecast": {
      if (includesAny(combined, ["boot", "coat", "umbrella", "rain gear", "hat", "scarf", "shade hat", "sunglass", "shelter", "jacket", "dry", "safe", "prepared"])) {
        return { sim, stageKey: "prepared", headline: "Ready and protected outside", detail: effect, levelPct: 88, relativeTag: "weather-ready", visualState: "high" };
      }
      if (includesAny(combined, ["flip", "sandal", "short", "thin", "nothing", "wet", "cold", "chilly", "unprepared"])) {
        return { sim, stageKey: "unprepared", headline: "Not quite right for this weather", detail: effect, levelPct: 24, relativeTag: "needs better gear", visualState: "low" };
      }
      return { sim, stageKey: "partial-gear", headline: "Partly ready for the sky", detail: effect, levelPct: 55, relativeTag: "partly ready", visualState: "mid" };
    }

    case "sky_cycle": {
      if (includesAny(combined, ["night", "moon", "star", "dark", "sleep"])) {
        return { sim, stageKey: "night", headline: "Night sky — moon and stars", detail: effect, levelPct: 85, relativeTag: "stars visible at night", visualState: "night" };
      }
      if (includesAny(combined, ["sunset", "sunrise", "dusk", "dawn", "horizon", "evening", "morning", "low"])) {
        return { sim, stageKey: "dusk", headline: "Low sun on the horizon", detail: effect, levelPct: 48, relativeTag: "sun near horizon", visualState: "dusk" };
      }
      return { sim, stageKey: "day", headline: "Bright daytime sky", detail: effect, levelPct: 20, relativeTag: "sun high · bright day", visualState: "day" };
    }

    case "erosion_defense": {
      const soilLossPct = soilLossFromText(combined);
      const savedPct = 100 - soilLossPct;
      return {
        sim,
        stageKey: soilLossPct <= 25 ? "erosion-held" : soilLossPct <= 45 ? "erosion-slowed" : "erosion-washed",
        headline: soilLossPct <= 25 ? "Bank held strong" : soilLossPct <= 45 ? "Some soil slowed" : "Lots of soil washed away",
        detail: effect,
        levelPct: savedPct,
        relativeTag: `${soilLossPct}% soil lost`,
        soilLossPct,
        visualState: soilLossPct <= 25 ? "high" : soilLossPct <= 45 ? "mid" : "low",
      };
    }
  }
}
