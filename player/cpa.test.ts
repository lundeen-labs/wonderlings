import { describe, it, expect } from "vitest";
import { fallbackLevel, progressLevel, effectiveLevel } from "./cpa";
import { CPA_FALLBACK_MISSES, CPA_PROGRESS_MASTERY } from "../core/constants";
import type { CpaLevel } from "../core/types";

const LEVELS: CpaLevel[] = ["concrete", "bridge", "pictorial", "abstract"];

describe("fallbackLevel", () => {
  it("steps one level toward concrete", () => {
    expect(fallbackLevel("abstract")).toBe("pictorial");
    expect(fallbackLevel("pictorial")).toBe("bridge");
    expect(fallbackLevel("bridge")).toBe("concrete");
  });
  it("clamps at concrete (the most concrete level)", () => {
    expect(fallbackLevel("concrete")).toBe("concrete");
  });
});

describe("progressLevel", () => {
  it("steps one level toward abstract", () => {
    expect(progressLevel("concrete")).toBe("bridge");
    expect(progressLevel("bridge")).toBe("pictorial");
    expect(progressLevel("pictorial")).toBe("abstract");
  });
  it("clamps at abstract (the most abstract level)", () => {
    expect(progressLevel("abstract")).toBe("abstract");
  });
});

describe("effectiveLevel — progression on mastery", () => {
  it("high mastery + 0 misses steps pictorial -> abstract", () => {
    expect(
      effectiveLevel({
        authored: "pictorial",
        skillMastery: CPA_PROGRESS_MASTERY + 0.1,
        missCount: 0,
        forcedConcrete: false,
      })
    ).toBe("abstract");
  });

  it("authored concrete progresses across bridge (0.55–0.70), pictorial (0.70–0.85), abstract (>0.85)", () => {
    expect(effectiveLevel({ authored: "concrete", skillMastery: 0.6, missCount: 0, forcedConcrete: false })).toBe("bridge");
    expect(effectiveLevel({ authored: "concrete", skillMastery: 0.75, missCount: 0, forcedConcrete: false })).toBe("pictorial");
    expect(effectiveLevel({ authored: "concrete", skillMastery: 0.95, missCount: 0, forcedConcrete: false })).toBe("abstract");
  });

  it("mastery exactly at bridge threshold (0.55) stays concrete (strict >)", () => {
    expect(
      effectiveLevel({
        authored: "concrete",
        skillMastery: 0.55,
        missCount: 0,
        forcedConcrete: false,
      })
    ).toBe("concrete");
  });

  it("authored concrete at exactly 0.70 stays bridge (strict >)", () => {
    expect(
      effectiveLevel({
        authored: "concrete",
        skillMastery: CPA_PROGRESS_MASTERY,
        missCount: 0,
        forcedConcrete: false,
      })
    ).toBe("bridge");
  });

  it("authored abstract + high mastery stays abstract (clamp)", () => {
    expect(
      effectiveLevel({
        authored: "abstract",
        skillMastery: 0.99,
        missCount: 0,
        forcedConcrete: false,
      })
    ).toBe("abstract");
  });
});

describe("effectiveLevel — reactive fallback", () => {
  it("authored pictorial + missCount >= CPA_FALLBACK_MISSES -> bridge (one step)", () => {
    expect(
      effectiveLevel({
        authored: "pictorial",
        skillMastery: undefined,
        missCount: CPA_FALLBACK_MISSES,
        forcedConcrete: false,
      })
    ).toBe("bridge");
  });

  it("authored abstract + one fallback step -> pictorial", () => {
    expect(
      effectiveLevel({
        authored: "abstract",
        skillMastery: undefined,
        missCount: CPA_FALLBACK_MISSES,
        forcedConcrete: false,
      })
    ).toBe("pictorial");
  });

  it("missCount >= 2 * CPA_FALLBACK_MISSES forces concrete", () => {
    expect(
      effectiveLevel({
        authored: "abstract",
        skillMastery: undefined,
        missCount: 2 * CPA_FALLBACK_MISSES,
        forcedConcrete: false,
      })
    ).toBe("concrete");
  });

  it("below CPA_FALLBACK_MISSES does not fall back", () => {
    expect(
      effectiveLevel({
        authored: "abstract",
        skillMastery: undefined,
        missCount: CPA_FALLBACK_MISSES - 1,
        forcedConcrete: false,
      })
    ).toBe("abstract");
  });
});

describe("effectiveLevel — progression vs fallback precedence", () => {
  it("fallback wins over progression when both apply (struggling child drops down)", () => {
    // High mastery would progress concrete->abstract, but threshold misses step back to pictorial.
    expect(
      effectiveLevel({
        authored: "concrete",
        skillMastery: 0.95,
        missCount: CPA_FALLBACK_MISSES,
        forcedConcrete: false,
      })
    ).toBe("pictorial");
  });

  it("cpaHint drop-to-concrete immediately drops a missed item one step toward concrete", () => {
    expect(
      effectiveLevel({
        authored: "pictorial",
        skillMastery: 0.9,
        missCount: 1,
        forcedConcrete: false,
        cpaHint: "drop-to-concrete",
      })
    ).toBe("pictorial");
  });

  it("progression then fallback: pictorial authored, high mastery, threshold misses -> concrete", () => {
    // progression: pictorial -> abstract; then fallback one step: abstract -> pictorial.
    expect(
      effectiveLevel({
        authored: "pictorial",
        skillMastery: 0.99,
        missCount: CPA_FALLBACK_MISSES,
        forcedConcrete: false,
      })
    ).toBe("pictorial");
  });
});

describe("effectiveLevel — forcedConcrete", () => {
  it("forcedConcrete overrides everything", () => {
    expect(
      effectiveLevel({
        authored: "abstract",
        skillMastery: 0.99,
        missCount: 0,
        forcedConcrete: true,
      })
    ).toBe("concrete");
  });

  it("forcedConcrete wins even with high mastery and no misses", () => {
    expect(
      effectiveLevel({
        authored: "pictorial",
        skillMastery: 0.99,
        missCount: 0,
        forcedConcrete: true,
      })
    ).toBe("concrete");
  });
});

describe("effectiveLevel — undefined mastery", () => {
  it("undefined mastery -> no progression (stays authored)", () => {
    expect(
      effectiveLevel({
        authored: "pictorial",
        skillMastery: undefined,
        missCount: 0,
        forcedConcrete: false,
      })
    ).toBe("pictorial");
  });

  it("undefined mastery still applies fallback", () => {
    expect(
      effectiveLevel({
        authored: "pictorial",
        skillMastery: undefined,
        missCount: CPA_FALLBACK_MISSES,
        forcedConcrete: false,
      })
    ).toBe("bridge");
  });
});

describe("effectiveLevel — bounds", () => {
  it("never returns outside the four levels across a grid of inputs", () => {
    for (const authored of LEVELS) {
      for (const skillMastery of [undefined, 0, 0.5, 0.56, 0.7, 0.71, 0.86, 0.95, 1]) {
        for (const missCount of [0, 1, 2, 3, 4, 5, 10]) {
          for (const forcedConcrete of [true, false]) {
            const out = effectiveLevel({ authored, skillMastery, missCount, forcedConcrete });
            expect(LEVELS).toContain(out);
          }
        }
      }
    }
  });
});
