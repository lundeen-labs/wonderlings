/**
 * build-frame-manifest.mjs: turns the per-animal frame plan into the full painting list, checks it, and writes the doc.
 * Inputs: docs/product/chibi-spec.json (what each animal does) and docs/product/frame-plan.json (planned frames).
 * Outputs: docs/product/frame-manifest.json (every frame to paint) and docs/product/frame-manifest.md (readable list).
 * Exits with code 1 and lists every defect when a planned frame breaks a rule, so a bad plan never ships quietly.
 */
import { readFileSync, writeFileSync } from "node:fs"; // read the spec and plan, write the manifest and doc
import { dirname, join } from "node:path"; // build paths relative to this script
import { fileURLToPath } from "node:url"; // turn this module's URL into a file path

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", ".."); // the repo root, two folders up from scripts/docs
const PRODUCT = join(ROOT, "docs", "product"); // the folder that holds the spec, the plan and the outputs
const spec = JSON.parse(readFileSync(join(PRODUCT, "chibi-spec.json"), "utf8")); // the 14 lands with their 67 animals
const plan = JSON.parse(readFileSync(join(PRODUCT, "frame-plan.json"), "utf8")); // the planners' frames: { animals, notes }

/** Rhubarb lip-sync mouth shapes A-F: the six mouths every talking animal needs, with what each one is for. */
const MOUTHS = [
  ["A", "lips closed, for M, B and P"], // closed mouth
  ["B", "mouth slightly open, teeth together, for K, S, T and most consonants"], // small opening
  ["C", "mouth open, for E and A as in bed and cat"], // medium opening
  ["D", "mouth wide open, for A as in father"], // widest opening
  ["E", "mouth slightly rounded, for O as in go"], // rounded
  ["F", "lips puckered, for U, W and OO"], // puckered
];

/**
 * Shared frames every animal already has, reused rather than repainted: the chosen base picture, the closed-eye
 * blink and the six mouths, all drawn earlier into E:/tmp/sprites-raw/<id>/ (base<chosen>, v2/<id>_blink_01, v2/<id>_mouth_01..06).
 * `reused_from` names the existing raw file, so the painter skips them and nothing is drawn twice.
 */
function sharedSequences(id) {
  return [
    // the base picture every other frame is edited from, so the character stays on model
    { name: "base", kind: "base", source: "the chosen base picture", duration_ms: 0, frames: [{ file: "base.webp", pose: "neutral standing pose", face: "warm resting smile, eyes open", hold_ms: 0, peak: true, reused_from: `${id}/base<chosen.txt>.raw.png` }] },
    // the blink: the existing closed-eye frame, shown over any pose every 3-4 seconds
    { name: "blink", kind: "blink", source: "blink every 3-4 s", duration_ms: 180, frames: [{ file: "blink_01.webp", pose: "neutral standing pose", face: "eyes fully closed", hold_ms: 180, peak: true, reused_from: `${id}/v2/${id}_blink_01.raw.png` }] },
    // the six lip-sync mouths, swapped over the face while the animal speaks
    ...MOUTHS.map(([shape, use], i) => ({ name: `mouth_${shape}`, kind: "mouth", source: use, duration_ms: 0, frames: [{ file: `mouth_${shape}.webp`, pose: "neutral standing pose", face: use, hold_ms: 0, peak: true, reused_from: `${id}/v2/${id}_mouth_${two(i + 1)}.raw.png` }] })),
  ];
}

const defects = []; // every broken rule found, as a sentence naming the animal and sequence
const flag = (id, seq, text) => defects.push(`${id} ${seq}: ${text}`); // record one defect

/** Checks one planned sequence: frame count, file names, hold-time total and exactly one peak frame. */
function checkSequence(id, seq, wantFrames, wantMs, wantFile) {
  if (seq.frames.length !== wantFrames) flag(id, seq.name, `${seq.frames.length} frames, rule says ${wantFrames}`); // wrong number of paintings
  if (seq.duration_ms !== wantMs) flag(id, seq.name, `duration ${seq.duration_ms} ms, spec says ${wantMs} ms`); // length disagrees with the spec
  const held = seq.frames.reduce((sum, f) => sum + f.hold_ms, 0); // how long the frames last when played back to back
  if (held !== wantMs) flag(id, seq.name, `frames hold ${held} ms in total, must equal ${wantMs} ms`); // timing does not add up
  const peaks = seq.frames.filter((f) => f.peak).length; // how many frames claim to be the still pose
  if (peaks !== 1) flag(id, seq.name, `${peaks} peak frames, needs exactly 1 (the still pose for reduced motion)`); // still pose must be unique
  seq.frames.forEach((f, i) => { if (f.file !== wantFile(i)) flag(id, seq.name, `frame ${i + 1} file ${f.file}, expected ${wantFile(i)}`); }); // file names follow the pattern
  seq.frames.forEach((f, i) => { if (!f.pose?.trim() || !f.face?.trim()) flag(id, seq.name, `frame ${i + 1} has no pose or face`); }); // every frame is described
}

const two = (n) => String(n).padStart(2, "0"); // frame numbers are written with two digits: 01, 02 ...
const planned = new Map(plan.animals.map((a) => [a.id, a])); // look up each animal's plan by id
const manifest = []; // the finished list: one entry per animal with every sequence and frame

for (const land of spec) { // walk the spec land by land so the order matches the doc
  for (const animal of land.animals) { // every animal the spec names must have a plan
    const p = planned.get(animal.id); // this animal's planned frames
    if (!p) { flag(animal.id, "-", "missing from the plan"); continue; } // an animal with no plan is a defect
    const byName = new Map(p.sequences.map((s) => [s.name, s])); // look up each planned sequence by name
    animal.expressions.forEach((text, i) => { // one single-frame sequence per expression, in spec order
      const s = byName.get(`expr_${i + 1}`); // the planned frame for this expression
      if (!s) return flag(animal.id, `expr_${i + 1}`, "missing"); // expression not planned
      if (s.source !== text) flag(animal.id, s.name, `source "${s.source}" is not the spec text "${text}"`); // wrong expression in this slot
      checkSequence(animal.id, s, 1, 0, () => `expr_${i + 1}.webp`); // one painting, no playback time
    });
    animal.gestures.forEach((text, i) => { // one four-frame sequence per gesture, in spec order
      const s = byName.get(`gesture${i + 1}`); // the planned frames for this gesture
      if (!s) return flag(animal.id, `gesture${i + 1}`, "missing"); // gesture not planned
      if (s.source !== text) flag(animal.id, s.name, `source "${s.source}" is not the spec text "${text}"`); // wrong gesture in this slot
      checkSequence(animal.id, s, 4, 2000, (j) => `gesture${i + 1}_${two(j + 1)}.webp`); // anticipation, action, peak, settle over 2 s
    });
    const idle = byName.get("idle"); // the idle routine: two frames per beat
    if (!idle) flag(animal.id, "idle", "missing"); // idle routine not planned
    else checkSequence(animal.id, idle, animal.idle_routine.beats.length * 2, Math.round(animal.idle_routine.length_s * 1000), (j) => `idle_${two(j + 1)}.webp`); // beats x2 over the spec length
    const sig = byName.get("signature"); // the signature action: two frames per beat
    if (!sig) flag(animal.id, "signature", "missing"); // signature action not planned
    else checkSequence(animal.id, sig, animal.signature_action.beats.length * 2, Math.round(animal.signature_action.length_s * 1000), (j) => `signature_${two(j + 1)}.webp`); // beats x2 over the spec length
    const wanted = 6 + 4 + 2; // expressions + gestures + idle + signature: the number of planned sequences allowed
    if (p.sequences.length !== wanted) flag(animal.id, "-", `${p.sequences.length} planned sequences, expected ${wanted}`); // extra or duplicate sequences
    manifest.push({ id: animal.id, name: animal.name, species: animal.species, land: land.land, land_name: land.land_name, sequences: [...sharedSequences(animal.id), ...p.sequences] }); // shared frames first, then the planned ones
  }
}
for (const id of planned.keys()) if (!spec.some((l) => l.animals.some((a) => a.id === id))) flag(id, "-", "planned but not in the spec"); // the plan invents no animals

const count = (pred) => manifest.reduce((n, a) => n + a.sequences.filter(pred).reduce((m, s) => m + s.frames.length, 0), 0); // frames across all animals in matching sequences
const KINDS = ["base", "expression", "blink", "mouth", "gesture", "idle", "signature"]; // the order the totals are reported in
const totals = Object.fromEntries(KINDS.map((k) => [k, count((s) => s.kind === k)])); // frames per kind, all animals
const total = Object.values(totals).reduce((a, b) => a + b, 0); // every frame the game uses
const reused = manifest.reduce((n, a) => n + a.sequences.reduce((m, s) => m + s.frames.filter((f) => f.reused_from).length, 0), 0); // frames that already exist and are not repainted
const toPaint = total - reused; // frames the painter still has to draw

writeFileSync(join(PRODUCT, "frame-manifest.json"), `${JSON.stringify({ totals, total, reused, to_paint: toPaint, animals: manifest, planner_notes: plan.notes }, null, 1)}\n`); // the machine-readable list the painter reads

const lines = []; // the markdown doc, line by line
lines.push("# Chibi frame manifest: every painting, every animal"); // title
lines.push(""); // blank line
lines.push(`Generated by \`npm run docs:frames\` from \`chibi-spec.json\` and \`frame-plan.json\`. ${manifest.length} animals, ${total} frames: **${toPaint} to paint**, ${reused} reused from the existing sprites (base, blink, mouths; marked ♻).`); // one-line summary
lines.push(""); // blank line
lines.push("| Kind | Frames per animal | All animals |"); // totals table header
lines.push("|---|---|---|"); // table rule
for (const k of KINDS) lines.push(`| ${k} | ${(totals[k] / manifest.length).toFixed(1).replace(/\.0$/, "")} | ${totals[k]} |`); // one row per kind
lines.push(`| **total** | ${(total / manifest.length).toFixed(1)} | **${total}** |`); // grand total row
lines.push(""); // blank line
lines.push("Key: *hold* = milliseconds the frame stays on screen; ★ = the still pose shown when motion is reduced."); // compact key
for (const a of manifest) { // one section per animal
  lines.push(""); // blank line
  lines.push(`## ${a.name} (${a.species}), ${a.land_name}: ${a.sequences.reduce((n, s) => n + s.frames.length, 0)} frames`); // animal heading with its frame count
  for (const s of a.sequences) { // one block per sequence
    lines.push(""); // blank line
    lines.push(`**${s.name}** (${s.kind}${s.duration_ms ? `, ${s.duration_ms} ms` : ""}): ${s.source}`); // sequence heading with its spec source
    lines.push(""); // blank line
    lines.push("| File | Pose | Face | Hold |"); // frame table header
    lines.push("|---|---|---|---|"); // table rule
    for (const f of s.frames) lines.push(`| ${f.file}${f.peak ? " ★" : ""}${f.reused_from ? " ♻" : ""} | ${f.pose.replace(/\|/g, "/")} | ${f.face.replace(/\|/g, "/")} | ${f.hold_ms || "—"} |`); // one row per frame, pipes escaped
  }
}
writeFileSync(join(PRODUCT, "frame-manifest.md"), `${lines.join("\n")}\n`); // the readable doc

console.log(JSON.stringify({ animals: manifest.length, totals, total, reused, to_paint: toPaint, defects: defects.length }, null, 1)); // the counts, for the terminal
if (defects.length) { console.error(defects.join("\n")); process.exit(1); } // fail loudly on any broken rule
