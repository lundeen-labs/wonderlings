import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ACTIVITIES } from "../story/activities/index";
import { ACTIVITIES_EXPORT_VERSION, buildActivitiesExport } from "./godot-activities";
import { serializeGodotData } from "./godot-data";

const file = join(dirname(fileURLToPath(import.meta.url)), "..", "godot", "data", "activities.json");

describe("godot/data/activities.json", () => {
  it("equals a fresh export (run npm run godot:data)", () => {
    expect(readFileSync(file, "utf8").replace(/\r\n/g, "\n")).toBe(serializeGodotData(buildActivitiesExport()));
  });

  it("carries all 204 rows with the thinking line, version 1", () => {
    const data = buildActivitiesExport() as { version: number; activities: { id: string; child_thinks: string }[] };
    expect(data.version).toBe(ACTIVITIES_EXPORT_VERSION);
    expect(data.activities.map((a) => a.id)).toEqual(ACTIVITIES.map((r) => r.id));
    expect(data.activities.map((a) => a.child_thinks)).toEqual(ACTIVITIES.map((r) => r.childThinks));
  });
});
