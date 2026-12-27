// Bundle budget gate: gzip every built JS and CSS asset, print a table and fail the build
// when a chunk or the JS total grows past its budget.
//
// Budgets are measured sizes plus 15% headroom (rounded to the nearest 10 B), so a new dependency or an
// accidental import of a heavy library fails here instead of reaching a child's tablet.
// Re-baselined 2026-12-27, a second time (total JS only) for the step 3 level and practice rules: the rules
// modules, the check schedule, levels, the worked twin and the session's slot order grew the entry 4,074 B
// (199,411 to 203,485 B, inside its 222,870 B budget), and the slim per-place rows (story/activities/placeRows.json,
// fetched lazily when a place opens, 6,878 B) replaced the full curriculum table (25,102 B) the session first
// loaded. The total reached 341,861 B, over its 335,570 B budget, so it is re-baselined to measured + 15%.
// Re-baselined 2026-12-27 (app entry and unnamed chunks only) for the restored curriculum-wave commit acf9defc:
// endless adaptive play (content/endless*.ts, mastery/ladder.ts, the Bonus play cue), painting video loops and
// the board and piece craft, with no new dependency. The entry measured 190,177 B before and 193,798 B after,
// over its 191,350 B budget, so it is re-baselined to measured + 15%: 222,870 B. The total stays inside its budget.
// Re-baselined 2026-11-29, a second time (total JS only, plus a named budget for the sound engine) for music and
// sound effects in every land (docs/plans/specs/audio-music-sfx.md): the lazy sound engine (audio/soundEngine.ts:
// mixer, music loader, scheduler, tap and board sounds, diagnostics) is fetched on the first tap only and measured
// 9,924 B; the facade the entry keeps (audio/sound.ts) and its call sites added 973 B to the entry (175,139 to
// 176,112 B, measured on a copy of the tree with the sound changes reverted), inside its unchanged 191,350 B budget.
// The total reached 291,803 B over the 291,320 B budget, while the Blender piece art and the new Jungle and Reef
// boards also grow it, so it is re-baselined to measured + 15%. SFX's effects module is a lazy chunk of its own,
// audio/sfx/effects.ts -> effects-*.js (renamed from index.ts so it no longer fell under the entry's pattern),
// with its own row: 8,077 B measured 2026-11-29, +15%.
// Re-baselined 2026-11-29 (total JS only) for the Coral Reef's new boards: Octopus Cave's pearl path and Coral
// Garden's bar model and three schools. Every activity board is now its own lazy chunk (shell/App.tsx
// RENDERER_LOADERS), fetched in idle time after start-up and precached for offline play, so a child's first
// screen does not wait on any of them, but the total counts every chunk. It reached 253,319 B (budget 252,850 B)
// with the entry at 166,707 B, inside its unchanged 191,350 B budget. In exchange each board chunk now has its own
// budget, 16,000 B gzip (BOARD_CHUNK_BUDGET below; the largest, the pearl path, is 5,231 B), so no one board can
// bloat inside the larger total.
// Re-baselined 2026-11-02 (total JS and stylesheet only) for the World, the child's name and the rewards: from
// 2026-10-31 the entry had grown 17.7% (166,390 to 195,896 B) with 14 lands and 64 areas of story data, 38
// rewards, the name screen and My Jungle, and no new dependency. The ten screens a child reaches after the map
// (name, warm-up, My Jungle, free play, World, land page, the grown-ups' gate, hub, play-together cards,
// settings) became lazy chunks, which brought the entry back to 180,916 B, inside its unchanged 191,350 B
// budget. The total counts every chunk, so it rose to 219,868 B (budget 252,850 B); the stylesheet rose to
// 9,533 B with the seven colour themes (budget 10,960 B).
// Re-baselined 2026-10-31 for the mobile companion: since 2026-10-16 the entry grew 15.2% (144,444 to
// 166,390 B) with the jungle story, journal, animal voices and lip sync (2026-10-17 to 10-30) plus the
// phone layout (short-screen classes and game/viewport.ts, about 300 B). Capacitor itself is not in the
// entry: the native start-up is a lazy chunk browsers never request. Each of the ten animals' drawings
// is its own lazy chunk (2 to 3 KB gzip each, "unnamed chunk" below). Earlier baselines (2026-10-16 jungle
// game flow, 2026-10-15 research roadmap, the first) are in the history.
//   measured (gzip, level 9)            budget (+15%)
//   index-*.js                166,390 B   191,350 B  (the app: React, Zod, idb, the game, the character engine, the story)
//   howler-*.js                 9,982 B    11,480 B  (narration sprite player, loaded on first speech)
//   workbox-window.*.js         2,357 B     2,710 B  (service-worker registration)
//   index-*.css                 9,533 B    10,960 B  (Tailwind output, the activity screen's keyframes, the colour themes; 2026-11-02)
//   index-*.css                11,055 B    12,710 B  (+ the fit pass's narrow-phone and short-screen variants; 2026-12-27)
//   total JS                  291,803 B   335,570 B  (the entry, the lazy screen, board and character chunks, the sound engine, Howler, Workbox, native start-up; 2026-11-29)
//   soundEngine-*.js            9,924 B    11,410 B  (music and sound effects, loaded on the first tap; 2026-11-29)
//   effects-*.js                8,077 B     9,290 B  (the synthesized effects, audio/sfx/effects.ts, after the engine; 2026-11-29)
//   each board chunk                        16,000 B  (a manipulatives/*.tsx renderer, or game/boards.tsx; 2026-11-29)
// Raising a budget is a deliberate edit to this file, reviewed like any other change.
//
// Run after `vite build`:  node scripts/check-bundle-budget.mjs   (npm run budget)

import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ASSETS_DIR = join(ROOT, "dist", "assets");

const TOTAL_JS_BUDGET = 393_140; // every built script together, gzip bytes (341,861 B measured 2026-12-27 with the step 3 rules, +15%)

/**
 * Every activity board is its own lazy chunk, named after its renderer (manipulatives/*.tsx) or the shared board
 * drawings (game/boards.tsx). Each may be at most this many gzip bytes, so a new board, or one grown too large,
 * fails here even while the total has room.
 */
const BOARD_CHUNK_BUDGET = 16_000;
const BOARD_NAMES = [
  ...readdirSync(join(ROOT, "manipulatives"))
    .filter((name) => /^[A-Z]\w*\.tsx$/.test(name)) // the renderers (PascalCase components; tests are *.test.tsx)
    .map((name) => name.replace(/\.tsx$/, "")),
  "boards",
];

/** Per-chunk gzip budgets, matched by file-name pattern. First match wins. */
const CHUNK_BUDGETS = [
  { pattern: /^index-.*\.js$/, budget: 222_870, label: "app entry" },
  { pattern: /^howler-.*\.js$/, budget: 11_480, label: "narration player" },
  { pattern: /^workbox-window.*\.js$/, budget: 2_710, label: "service-worker registration" },
  { pattern: /^soundEngine-.*\.js$/, budget: 11_410, label: "sound engine" }, // 9,924 B measured 2026-11-29, +15% (the spec's cap is 25 KB)
  { pattern: /^effects-.*\.js$/, budget: 9_290, label: "sound effects" }, // 8,077 B measured 2026-11-29, +15%
  { pattern: /\.css$/, budget: 12_710, label: "stylesheet" }, // the one stylesheet, gzip bytes (11,055 B measured 2026-12-27 after the fit pass, +15%)
  { pattern: new RegExp(`^(?:${BOARD_NAMES.join("|")})-[\\w-]+\\.js$`), budget: BOARD_CHUNK_BUDGET, label: "activity board" },
];

/** A chunk with no named budget (a new lazy chunk) may not be larger than the app entry. */
const UNNAMED_JS_BUDGET = 222_870;

function formatBytes(bytes) {
  return `${bytes.toLocaleString("en-US")} B`;
}

function listAssets() {
  let names;
  try {
    names = readdirSync(ASSETS_DIR);
  } catch {
    console.error(`No build output at ${ASSETS_DIR}. Run "vite build" first.`);
    process.exit(2);
  }
  return names
    .filter((name) => /\.(js|css)$/.test(name) && statSync(join(ASSETS_DIR, name)).isFile())
    .sort();
}

const rows = listAssets().map((name) => {
  const raw = readFileSync(join(ASSETS_DIR, name));
  const gzip = gzipSync(raw, { level: 9 }).length;
  const named = CHUNK_BUDGETS.find((entry) => entry.pattern.test(name));
  const budget = named ? named.budget : UNNAMED_JS_BUDGET;
  return { name, raw: raw.length, gzip, budget, label: named ? named.label : "unnamed chunk" };
});

if (rows.length === 0) {
  console.error(`No .js or .css files in ${ASSETS_DIR}.`);
  process.exit(2);
}

const totalJs = rows.filter((row) => row.name.endsWith(".js")).reduce((sum, row) => sum + row.gzip, 0);

const failures = [];
const header = ["asset", "what", "raw", "gzip", "budget", "used"];
const table = rows.map((row) => {
  const used = Math.round((row.gzip / row.budget) * 100);
  if (row.gzip > row.budget) {
    failures.push(`${row.name}: ${formatBytes(row.gzip)} gzip is over its ${formatBytes(row.budget)} budget`);
  }
  return [row.name, row.label, formatBytes(row.raw), formatBytes(row.gzip), formatBytes(row.budget), `${used}%`];
});
table.push([
  "TOTAL JS",
  "all scripts",
  "",
  formatBytes(totalJs),
  formatBytes(TOTAL_JS_BUDGET),
  `${Math.round((totalJs / TOTAL_JS_BUDGET) * 100)}%`,
]);
if (totalJs > TOTAL_JS_BUDGET) {
  failures.push(`total JS: ${formatBytes(totalJs)} gzip is over the ${formatBytes(TOTAL_JS_BUDGET)} budget`);
}

const widths = header.map((title, column) => Math.max(title.length, ...table.map((line) => line[column].length)));
const render = (cells) => cells.map((cell, column) => cell.padEnd(widths[column])).join("  ");
console.log(render(header));
console.log(widths.map((width) => "-".repeat(width)).join("  "));
for (const line of table) console.log(render(line));

if (failures.length > 0) {
  console.error(`\nBundle budget exceeded:\n  ${failures.join("\n  ")}`);
  process.exit(1);
}
console.log("\nBundle budget met.");
