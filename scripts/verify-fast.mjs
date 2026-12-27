// Fast local gate: the same checks as `npm run verify`, run side by side instead of one after another.
//
// Type check, lint, dead-code scan, repo standards, unit tests and the Vite build do not depend on each other, so they run
// at once (the tests take longest and set the pace); the bundle budget reads the build's output, so it runs
// after the build. Each check's output is held back and printed only if that check fails, so a green run
// stays quiet. Exits non-zero on the first failing check's report.
//
// Used by the pre-push hook (.githooks/pre-push). Run by hand with: npm run verify:fast

import { spawn } from "node:child_process";

/** One check: its label and the npm script it runs. */
const PARALLEL = [
  { label: "types", script: "typecheck" },
  { label: "lint", script: "lint" },
  { label: "dead code", script: "knip" },
  { label: "standards", script: "standards" },
  { label: "unit tests", script: "test" },
  { label: "build", script: "build:bundle", then: { label: "bundle budget", script: "budget" } },
];

/** Run one npm script with its output captured. Resolves to { label, ok, output, ms }. */
function run({ label, script }) {
  const started = Date.now();
  return new Promise((resolve) => {
    // shell: npm is npm.cmd on Windows, which spawn cannot start without one.
    const child = spawn("npm", ["run", "--silent", script], { shell: true, env: { ...process.env, FORCE_COLOR: "1" } });
    let output = "";
    child.stdout.on("data", (d) => (output += d));
    child.stderr.on("data", (d) => (output += d));
    child.on("close", (code) => resolve({ label, ok: code === 0, output, ms: Date.now() - started }));
  });
}

/** Run a check, then its follow-up if it passed (the budget needs a finished build). */
async function runChain(check) {
  const first = await run(check);
  if (!first.ok || !check.then) return [first];
  return [first, await run(check.then)];
}

const started = Date.now();
const results = (await Promise.all(PARALLEL.map(runChain))).flat();

for (const r of results) {
  console.log(`${r.ok ? "ok  " : "FAIL"}  ${r.label.padEnd(14)} ${(r.ms / 1000).toFixed(1)} s`);
}
const failed = results.filter((r) => !r.ok);
for (const r of failed) {
  console.log(`\n──── ${r.label} ────\n${r.output.trimEnd()}`);
}
console.log(`\n${failed.length ? `${failed.length} check(s) failed` : "all checks passed"} in ${((Date.now() - started) / 1000).toFixed(1)} s`);
process.exit(failed.length ? 1 : 0);
