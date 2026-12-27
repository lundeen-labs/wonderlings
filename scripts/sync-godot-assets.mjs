/**
 * npm run godot:assets — copies verified painted environments and animated Jungle cast
 * sprites from `public/sprites/` into `godot/assets/sprites/` so the Godot 4 build renders
 * the exact same illustrated world assets without drifting duplicates.
 */

import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "public", "sprites");
const DST = join(ROOT, "godot", "assets", "sprites");

const JUNGLE_FILES = [
  "map_landscape_wide.webp",
  "mask_map_landscape.webp",
  "fg_map_landscape_wide.webp",
  "map_canopy_wide.webp",
  "mask_map_canopy.webp",
  "fg_map_canopy_wide.webp",
  "grove_01.webp",
  "pond_01.webp",
  "cliffs_01.webp",
  "river_01.webp",
];

const JUNGLE_CAST = ["beaker", "rhythm", "atlas", "pixel", "sage", "palette", "zen", "newton"];
const FRAME_PREFIX = /^(?:idle|blink|mouth|gesture|demonstrate|welcome|attention|encourage|hint|celebrate1)_/;

/**
 * The other lands' guides, read from the exported `godot/data/lands.json` (run `npm run godot:data` first).
 * They stand on their stages and say hello, so they need only the frames `AnimalAI`'s default profile plays.
 */
const LANDS = JSON.parse(readFileSync(join(ROOT, "godot", "data", "lands.json"), "utf8")).lands;
const LAND_CAST = [...new Set(LANDS.flatMap((land) => land.places.map((place) => place.guide_id)))].filter(
  (animal) => !JUNGLE_CAST.includes(animal),
);
const LAND_FRAMES = /^(?:(?:idle|blink|gesture|welcome|attention)_\d+|mouth_[BE])\.webp$/;

let copied = 0;

function copyIfPresent(srcFile, dstFile) {
  if (!existsSync(srcFile)) return;
  mkdirSync(dirname(dstFile), { recursive: true });
  copyFileSync(srcFile, dstFile);
  copied += 1;
}

for (const name of JUNGLE_FILES) {
  copyIfPresent(join(SRC, "jungle", name), join(DST, "jungle", name));
}

for (const animal of JUNGLE_CAST) {
  const dir = join(SRC, animal);
  if (!existsSync(dir)) continue;
  for (const entry of readdirSync(dir)) {
    if (entry.endsWith(".webp") && FRAME_PREFIX.test(entry)) {
      copyIfPresent(join(dir, entry), join(DST, animal, entry));
    }
  }
}

for (const animal of LAND_CAST) {
  const dir = join(SRC, animal);
  if (!existsSync(dir)) throw new Error(`godot:assets: no frames for ${animal} in public/sprites/`);
  for (const entry of readdirSync(dir)) {
    if (LAND_FRAMES.test(entry)) copyIfPresent(join(dir, entry), join(DST, animal, entry));
  }
}

console.log(`godot:assets synced ${copied} sprite files into godot/assets/sprites/`);
