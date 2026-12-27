// Runs the sprite pipeline's Python tests (scripts/sprites/test_*.py): `npm run sprites:test`.
// No GPU and no ComfyUI needed. Uses COMFY_PYTHON when set (the ComfyUI venv on Tyler's PC), else python3, else python.
import { spawnSync } from "node:child_process";

const args = ["-m", "unittest", "discover", "-s", "scripts/sprites", "-p", "test_*.py"];
const candidates = [process.env.COMFY_PYTHON, "python3", "python"].filter(Boolean);
for (const py of candidates) {
  const probe = spawnSync(py, ["--version"], { encoding: "utf8" });
  if (probe.status !== 0) continue; // not installed (Windows' python3 is often a Store stub that fails)
  const run = spawnSync(py, args, { stdio: "inherit", env: { ...process.env, PYTHONIOENCODING: "utf-8" } });
  process.exit(run.status ?? 1);
}
console.error(`No Python found (tried ${candidates.join(", ")}). Set COMFY_PYTHON to a Python 3.10+ with Pillow and numpy.`);
process.exit(1);
