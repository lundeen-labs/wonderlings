import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { serializeGodotData } from "./godot-data";
import { buildNamesExport } from "./godot-names";

const file = join(dirname(fileURLToPath(import.meta.url)), "..", "godot", "data", "names.json");

describe("godot/data/names.json", () => {
  it("equals a fresh export (run npm run godot:data)", () => {
    expect(readFileSync(file, "utf8").replace(/\r\n/g, "\n")).toBe(serializeGodotData(buildNamesExport()));
  });

  it("covers every rule, accepted and refused", () => {
    const { cases } = buildNamesExport();
    expect(new Set(cases.map((c) => c.problem ?? "ok"))).toEqual(new Set(["ok", "empty", "too-long", "characters", "no-letters", "not-allowed"]));
  });
});
