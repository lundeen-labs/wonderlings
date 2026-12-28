#!/usr/bin/env node
/**
 * Sync Godot's 15 approved moving-land runtime packs (`godot/assets/lands/<id>/`)
 * into `public/motion/lands/<id>/` so the web WebGL2 moving-land engine renders the
 * exact same flowing streams, sway masks, painted cutouts, and Tinker Canyon gears.
 *
 * Usage:
 *   node scripts/sync-web-land-motion.mjs
 */

import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";

const LANDS = [
  "jungle",
  "canopy",
  "reef",
  "waterfall",
  "sky",
  "desert",
  "mountains",
  "savanna",
  "polar",
  "space",
  "orchard",
  "town",
  "grove",
  "canyon",
  "wetlands",
];

const REQUIRED = ["plate.webp", "mask.png", "wave1.png", "wave2.png", "sway.png", "atlas.webp", "land.json"];
const OPTIONAL = ["gears.webp", "front.webp"];

const root = process.cwd();
const srcBase = path.join(root, "godot", "assets", "lands");
const dstBase = path.join(root, "public", "motion", "lands");

let copied = 0;
for (const id of LANDS) {
  const srcDir = path.join(srcBase, id);
  const dstDir = path.join(dstBase, id);
  if (!existsSync(srcDir)) {
    throw new Error(`Missing Godot land pack directory: ${srcDir}`);
  }
  mkdirSync(dstDir, { recursive: true });
  for (const name of REQUIRED) {
    const src = path.join(srcDir, name);
    if (!existsSync(src)) {
      throw new Error(`Missing required moving-land asset: ${src}`);
    }
    copyFileSync(src, path.join(dstDir, name));
    copied++;
  }
  for (const name of OPTIONAL) {
    const src = path.join(srcDir, name);
    if (existsSync(src)) {
      copyFileSync(src, path.join(dstDir, name));
      copied++;
    }
  }
}

console.log(`[motion:sync] synced ${copied} files across ${LANDS.length} moving-land packs into public/motion/lands/`);
