import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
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
