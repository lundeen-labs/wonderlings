// npm run narration:build: extract every spoken line, then render and pack the sprite.
//
// Rendering uses Chatterbox (Resemble AI, MIT) with one human reference voice per speaker
// (E:/tools/chatterbox-voices/<speaker>.wav, LibriTTS-R CC BY 4.0; credits in voice-credits.json).
// It needs the Chatterbox Python venv outside the repo (E:/tools/chatterbox-venv by default;
// override with NARRATION_PYTHON) with chatterbox-tts, pyloudnorm, soundfile and a CUDA build of
// torch, plus ffmpeg on PATH. Clips are cached in E:/tools/chatterbox-cache, so a re-run only
// renders lines whose text changed. Extra arguments are passed through to render.py
// (for example `--engine kokoro` renders the old Kokoro voices instead).
import { spawnSync } from "node:child_process"; // runs each step and waits for it
import { existsSync } from "node:fs"; // checks the venv interpreter exists
import { dirname, resolve } from "node:path"; // path helpers
import { fileURLToPath } from "node:url"; // this file's own path

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../.."); // the repo root
const venvPython = // the interpreter inside the Chatterbox venv, per platform
  process.platform === "win32"
    ? "E:/tools/chatterbox-venv/Scripts/python.exe"
    : "E:/tools/chatterbox-venv/bin/python";
const python = process.env.NARRATION_PYTHON ?? venvPython; // an override wins

/** Run one command in the repo root, streaming its output; exit with its status if it fails. */
function run(command, args) {
  const result = spawnSync(command, args, { cwd: root, stdio: "inherit" }); // run and wait
  if (result.status !== 0) process.exit(result.status ?? 1); // stop the build on the first failure
}

if (!existsSync(python)) { // no venv: say where it was expected and stop
  console.error(`Narration Python not found at ${python}. Set NARRATION_PYTHON to the venv interpreter.`);
  process.exit(1);
}

const defaults = [ // the production voice setup; any argument given on the command line overrides these
  "--engine", "chatterbox", // natural human-reference voices
  "--ref-dir", "E:/tools/chatterbox-voices", // one reference clip per speaker
  "--cache", "E:/tools/chatterbox-cache", // rendered clips, reused across runs
  "--tempo", "1.0", // record at natural speed; the app slows playback with NARRATION_RATE
  "--stretch", "none", // so no offline time-stretch
];
const extra = process.argv.slice(2); // options given after `npm run narration:build --`
const kokoro = extra.join(" ").includes("--engine kokoro"); // the old engine renders in one process
run(process.execPath, ["scripts/narration/export-lines.mjs"]); // write lines.json from the app's copy
if (kokoro) {
  run(python, ["-I", "scripts/narration/render.py", ...defaults, ...extra]); // render, lip-sync and pack in one process
} else {
  // Chatterbox: several GPU workers capped at 50% GPU compute / 60% VRAM,
  // then one final pass for leftovers, lip sync and packing.
  run(python, ["-I", "scripts/narration/render_parallel.py", "--cap", "50", "--vram-cap", "60", "--", ...defaults, ...extra]);
}
