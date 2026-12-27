import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import fixture from "../rules/cases.json";
import { serializeGodotData } from "./godot-data";
import { buildPlaceRowsExport, buildRuleCasesExport, buildRulesExport, buildWarmupExport } from "./godot-rules";

const data = join(dirname(fileURLToPath(import.meta.url)), "..", "godot", "data");
const read = (name: string) => readFileSync(join(data, name), "utf8").replace(/\r\n/g, "\n");

describe("godot/data rules exports", () => {
  it("rules.json equals a fresh export (run npm run godot:data)", () => {
    expect(read("rules.json")).toBe(serializeGodotData(buildRulesExport()));
  });

  it("rule_cases.json equals rules/cases.json (run npm run godot:data)", () => {
    expect(read("rule_cases.json")).toBe(serializeGodotData(buildRuleCasesExport()));
  });

  it("warmup.json equals a fresh export (run npm run godot:data)", () => {
    expect(read("warmup.json")).toBe(serializeGodotData(buildWarmupExport()));
  });

  it("story/activities/placeRows.json equals a fresh export (run npm run godot:data)", () => {
    const file = join(data, "..", "..", "story", "activities", "placeRows.json");
    expect(readFileSync(file, "utf8").replace(/\r\n/g, "\n")).toBe(serializeGodotData(buildPlaceRowsExport()));
  });
});

/** The function names a runner's dispatch table lists, read from its source. */
function dispatchNames(source: string, pattern: RegExp): string[] {
  return [...source.matchAll(pattern)].map((m) => m[1]).sort();
}

describe("both engines run every shared rule case", () => {
  const root = join(data, "..", "..");
  const web = readFileSync(join(root, "rules", "cases.test.ts"), "utf8").replace(/\r\n/g, "\n");
  const godot = readFileSync(join(root, "godot", "test", "test_rule_cases.gd"), "utf8").replace(/\r\n/g, "\n");
  const fns = [...fixture.fns].sort();

  it("the web runner has a dispatcher for every function and no other", () => {
    const block = web.slice(web.indexOf("export const DISPATCH"), web.indexOf("\n};\n", web.indexOf("export const DISPATCH")));
    expect(dispatchNames(block, /^ {2}(\w+): \(i\)/gm)).toEqual(fns);
  });

  it("the Godot runner has a dispatcher for every function and no other", () => {
    expect(dispatchNames(godot, /^\t\t"(\w+)": func/gm)).toEqual(fns);
  });

  it("neither runner skips a case: both count every case they ran against the fixture", () => {
    expect(web).toContain("expect(ran.size).toBe(fixture.cases.length)");
    expect(godot).toContain('assert_eq(ran.size(), cases.size(), "every case ran, none skipped")');
    for (const source of [web, godot]) expect(source).not.toMatch(/it\.skip|it\.todo|describe\.skip|pending\(|skip_script/);
  });
});
