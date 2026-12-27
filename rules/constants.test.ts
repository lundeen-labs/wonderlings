import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { R, RULES } from "./constants";
import { BKT_DEFAULTS, CPA_FALLBACK_MISSES, MASTERY_THRESHOLD, RECENT_ITEM_WINDOW, SUCCESS_BAND } from "../core/constants";

/** The constants themselves, and the simulator, whose numbers are its random generator's (mulberry32, Box-Muller). */
const NUMBERS_OF_THEIR_OWN = new Set(["constants.ts", "sim.ts"]);

describe("the rules' one constants file", () => {
  it("tags every rule and says why", () => {
    for (const [name, rule] of Object.entries(RULES)) {
      expect(["E", "O", "E+O", "kept"], name).toContain(rule.tag);
      expect(rule.why.length, name).toBeGreaterThan(10);
    }
  });

  it("gives the values alone through R", () => {
    expect(R.LEVEL_UP_RIGHT).toBe(8);
    expect(R.LEVEL_NAMES).toHaveLength(12);
    expect(R.CHECK_SPOT_DAYS).toEqual([21, 56]);
  });

  it("is where core's old constants now come from", () => {
    expect(MASTERY_THRESHOLD).toBe(R.MASTERY_THRESHOLD);
    expect(SUCCESS_BAND).toBe(R.SUCCESS_BAND);
    expect(BKT_DEFAULTS).toBe(R.BKT_DEFAULTS);
    expect(CPA_FALLBACK_MISSES).toBe(R.CPA_FALLBACK_MISSES);
    expect(RECENT_ITEM_WINDOW).toBe(R.RECENT_ITEM_WINDOW);
  });

  it("keeps bare numbers out of the rules modules: every number other than 0 and 1 comes from here", () => {
    const dir = __dirname;
    const modules = readdirSync(dir).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts") && !NUMBERS_OF_THEIR_OWN.has(f));
    for (const file of modules) {
      const code = readFileSync(join(dir, file), "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "") // block comments
        .replace(/\/\/.*$/gm, "") // line comments
        .replace(/(["'`])(?:\\.|(?!\1).)*\1/g, '""'); // strings
      const bare = code.match(/(?<![\w.])(?:[2-9]|\d{2,}|\d*\.\d+)(?![\w.])/g) ?? [];
      expect(bare, file).toEqual([]);
    }
  });
});
