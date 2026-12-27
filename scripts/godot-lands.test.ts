import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { LANDS } from "../story/lands";
import { guideHello } from "../world/state";
import { serializeGodotData } from "./godot-data";
import { buildLandsExport } from "./godot-lands";

const file = join(dirname(fileURLToPath(import.meta.url)), "..", "godot", "data", "lands.json");

describe("godot/data/lands.json", () => {
  it("equals a fresh export (run npm run godot:data)", () => {
    expect(readFileSync(file, "utf8").replace(/\r\n/g, "\n")).toBe(serializeGodotData(buildLandsExport()));
  });

  it("carries every land and place, with the web app's own hello words", () => {
    const { lands } = buildLandsExport();
    expect(lands.map((l) => l.land_id)).toEqual(LANDS.map((l) => l.id));
    lands.forEach((land, i) => {
      expect(land.places.map((p) => p.hello)).toEqual(LANDS[i].places.map(guideHello));
      for (const place of land.places) expect(place.stage === null, place.place_id).toBe(land.land_id === "jungle");
    });
  });
});
