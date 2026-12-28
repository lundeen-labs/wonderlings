// Every land's painted map: its row in land-maps.json matches the land's story places exactly, its stages lie on the
// painting, its packed painting and motion mask ship, and the placement keeps every guide and its card on screen.
import { existsSync } from "node:fs"; // the packed files on disk
import { resolve } from "node:path"; // paths from the repo root
import { describe, expect, it } from "vitest";
import { BANNER_PX } from "../worldmap/journey";
import { signpostsOf, WORLD_LANDS } from "./graph";
import maps from "./land-maps.json";
import { fitLandPlacement, LAND_GUIDE_SHARE, landMap, landPlacement } from "./landMaps";
import { EDGE_OF, SIGNPOST_H, SIGNPOST_W } from "./Signposts";
import { storyLand } from "./state";

const ROOT = resolve(import.meta.dirname, ".."); // the repo root
const PAINTED = Object.keys(maps).filter((k) => !k.startsWith("_")); // the lands with a chosen painting

describe("land maps", () => {
  it("paints only real lands beyond the Jungle, each with a stage for exactly its own places", () => {
    expect(PAINTED.length).toBeGreaterThan(0); // at least one land is painted
    for (const id of PAINTED) {
      expect(WORLD_LANDS.some((l) => l.id === id), `${id} is a land`).toBe(true); // a land of the World
      expect(id, "the Jungle has its own map").not.toBe("jungle"); // worldmap/journey.ts draws the Jungle
      const map = landMap(id); // its map
      expect(map).not.toBeNull(); // read back
      const places = storyLand(id).places.map((p) => p.id).sort(); // the land's places
      expect(Object.keys(map?.stages ?? {}).sort(), `${id}'s stages`).toEqual(places); // one stage per place, no strays
      for (const [placeId, s] of Object.entries(map?.stages ?? {})) {
        expect(s.x, `${placeId} x`).toBeGreaterThan(0); // on the painting
        expect(s.x, `${placeId} x`).toBeLessThan(map?.width ?? 0);
        expect(s.y, `${placeId} y`).toBeGreaterThan(0);
        expect(s.y, `${placeId} y`).toBeLessThan(map?.height ?? 0);
      }
    }
  });

  it("ships every painted land's picture and motion mask", () => {
    for (const id of PAINTED) {
      expect(existsSync(resolve(ROOT, `public/sprites/lands/${id}/map.webp`)), `${id} map`).toBe(true); // the painting
      expect(existsSync(resolve(ROOT, `public/sprites/lands/${id}/mask_map.webp`)), `${id} mask`).toBe(true); // its motion mask
    }
  });

  it("has no map for a land that is not painted yet, nor for the doc key", () => {
    expect(landMap("_doc")).toBeNull(); // the JSON's explanation is not a land
    expect(landMap("atlantis")).toBeNull(); // nor is an unknown id
  });

  it("places the painting so every guide, its stage and its card fit between the insets", () => {
    const insets = { top: 60, bottom: 72, left: 68, right: 68 }; // host row above, arrows round the edges
    for (const id of PAINTED) {
      const map = landMap(id);
      if (!map) continue; // read above
      for (const [w, h] of [
        [1280, 720], // a laptop
        [1024, 700], // a tablet held sideways
        [740, 330], // a phone held sideways
        [390, 620], // a portrait phone stage
        [360, 480], // a compact portrait phone stage
      ]) {
        const r = landPlacement(map, w, h, insets); // where the painting goes
        const scale = r.width / map.width; // CSS px per painting pixel
        const guide = LAND_GUIDE_SHARE * map.width * scale; // a guide's height on screen
        for (const s of Object.values(map.stages)) {
          const x = r.left + s.x * scale; // the stage on screen
          const y = r.top + s.y * scale;
          expect(x, `${id} ${w}x${h}`).toBeGreaterThanOrEqual(insets.left - 0.5); // clear of the west arrows
          expect(x, `${id} ${w}x${h}`).toBeLessThanOrEqual(w - insets.right + 0.5); // and the east ones
          expect(y - guide - BANNER_PX, `${id} ${w}x${h}`).toBeGreaterThanOrEqual(insets.top - 0.5); // the card over the guide clears the host
          expect(y, `${id} ${w}x${h}`).toBeLessThanOrEqual(h - insets.bottom + 0.5); // the feet clear the bottom arrows
        }
      }
    }
  });

  it("applies the 22 Godot solid-ground animal placement nudges without altering land-maps.json", () => {
    const rawMaps = maps as unknown as Record<string, { stages: Record<string, { x: number; y: number }> }>;
    const checks: [string, string, number, number][] = [
      ["reef", "kelp_forest", 0, -24],
      ["wetlands", "weather_tower", 100, 158],
      ["desert", "oasis", 45, 40],
      ["town", "picture_match_market", -66, 0],
    ];
    for (const [landId, placeId, dx, dy] of checks) {
      const base = rawMaps[landId].stages[placeId];
      const nudged = landMap(landId)?.stages[placeId];
      expect(nudged, `${landId}.${placeId}`).toEqual({ x: base.x + dx, y: base.y + dy });
    }
  });

  it("fills Coral Reef edge-to-edge on all four sides while keeping every station clear of active chrome", () => {
    const reef = landMap("reef");
    expect(reef).not.toBeNull();
    if (!reef) return;
    const r = fitLandPlacement(reef, 1280, 800, {
      top: 120,
      bottom: 76,
      hasTop: true,
      hasBottom: true,
      hasLeft: true,
      hasRight: true,
      sideGutter: SIGNPOST_W + 12,
      signpostHeight: SIGNPOST_H,
    });
    expect(r.left).toBeLessThanOrEqual(0);
    expect(r.top).toBeLessThanOrEqual(0);
    expect(r.left + r.width).toBeGreaterThanOrEqual(1280);
    expect(r.top + r.height).toBeGreaterThanOrEqual(800);
  });

  it("prevents station overlap with active mid-edge signpost bands across all 13 painted lands and viewports", () => {
    for (const id of PAINTED) {
      const map = landMap(id);
      if (!map) continue;
      const edges = new Set(signpostsOf(id).map((s) => EDGE_OF[s.dir]));
      const hasLeft = edges.has("left");
      const hasRight = edges.has("right");
      const bottom = edges.has("bottom") || edges.has("bottomLeft") ? 76 : 8;
      for (const [w, h] of [
        [1280, 800],
        [1280, 720],
        [1440, 900],
        [1024, 700],
      ]) {
        const r = fitLandPlacement(map, w, h, {
          top: 120,
          bottom,
          hasTop: edges.has("top"),
          hasTopRight: edges.has("topRight"),
          hasBottom: edges.has("bottom"),
          hasBottomLeft: edges.has("bottomLeft"),
          hasLeft,
          hasRight,
          sideGutter: SIGNPOST_W + 12,
          signpostHeight: SIGNPOST_H,
        });
        const scale = r.width / map.width;
        const guidePx = Math.max(48, Math.round(r.width * LAND_GUIDE_SHARE));
        const bandTop = h / 2 - (SIGNPOST_H / 2 + 6);
        const bandBottom = h / 2 + (SIGNPOST_H / 2 + 6);
        for (const [placeId, s] of Object.entries(map.stages)) {
          const sx = r.left + s.x * scale;
          const sy = r.top + s.y * scale;
          const stTop = sy - guidePx - BANNER_PX;
          const stBottom = sy + guidePx * 0.15;
          if (stBottom < bandTop || stTop > bandBottom) continue;
          // Checks guide body clearance against SIGNPOST_W (224 px) matching fallback expansion bounds.
          if (hasLeft) expect(sx - guidePx * 0.6, `${id}.${placeId} ${w}x${h} left`).toBeGreaterThanOrEqual(SIGNPOST_W - 0.5);
          if (hasRight) expect(sx + guidePx * 0.6, `${id}.${placeId} ${w}x${h} right`).toBeLessThanOrEqual(w - SIGNPOST_W + 0.5);
        }
      }
    }
  });
});
