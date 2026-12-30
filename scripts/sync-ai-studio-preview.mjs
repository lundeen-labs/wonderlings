#!/usr/bin/env node
/**
 * Sync `main` onto the trimmed `ai-studio/preview` branch (< 1,000 tracked files)
 * and push its exact tree to `lundeen-labs/wonderlings-preview` (`refs/heads/main`)
 * so Google AI Studio can import the full web application without file truncation.
 *
 * Preserves the exact allowlist of tracked files and the 4 preview-specific files:
 *   - game/characters/types.ts
 *   - game/characters/sprites.ts
 *   - package.json
 *   - README.md
 *
 * Usage:
 *   node scripts/sync-ai-studio-preview.mjs --dry-run
 *   node scripts/sync-ai-studio-preview.mjs
 */

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const MAX_FILES = 1000;
const PREVIEW_BRANCH = "ai-studio/preview";
const MIRROR_REPO = "https://github.com/lundeen-labs/wonderlings-preview.git";
const WORKTREE_REL = path.join(".worktrees", "ai-studio-preview");
const PREVIEW_OVERRIDES = [
  "game/characters/types.ts",
  "game/characters/sprites.ts",
  "package.json",
  "README.md",
];
const PREVIEW_EXTRA_KEEP = new Set([
  "public/sprites/frame-scales.json",
  "public/sprites/jungle/river_stage_base.webp",
  "public/sprites/jungle/prop_river_log.webp",
]);
const APP_DOMAINS = new Set([
  "a11y", "audio", "content", "core", "game", "interaction", "manipulatives",
  "mastery", "parent", "persistence", "placement", "player", "profile", "rewards",
  "sandbox", "scenes", "settings", "shell", "src", "story", "world", "worldmap",
]);

function isNewRuntimeFile(file) {
  const norm = file.replaceAll("\\", "/");
  const parts = norm.split("/");
  if (parts.length < 2 || !APP_DOMAINS.has(parts[0])) return false;
  if (norm.endsWith("README.md") || /\.test\.[a-z]+$/i.test(norm)) return false;
  return /\.(ts|tsx|css|json)$/i.test(norm);
}

const dryRun = process.argv.includes("--dry-run");
const root = process.cwd();
const worktree = path.join(root, WORKTREE_REL);
const nodeModulesLink = path.join(worktree, "node_modules");

function run(cmd, args, cwd = root, opts = {}) {
  const res = spawnSync(cmd, args, {
    cwd,
    encoding: "utf8",
    stdio: opts.capture ? "pipe" : "inherit",
    shell: opts.shell ?? false,
  });
  if (!opts.allowFail && res.status !== 0) {
    throw new Error(`Command failed (${res.status}): ${cmd} ${args.join(" ")}\n${res.stderr ?? ""}`);
  }
  return res;
}

function lines(cmd, args, cwd = root) {
  return (run(cmd, args, cwd, { capture: true }).stdout ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function removeJunction() {
  if (!existsSync(nodeModulesLink)) return;
  if (process.platform === "win32") {
    run("cmd", ["/c", "rmdir", nodeModulesLink], root, { allowFail: true });
  } else {
    rmSync(nodeModulesLink, { force: true, recursive: false });
  }
}

function cleanupWorktree() {
  removeJunction();
  const distDir = path.join(worktree, "dist");
  if (existsSync(distDir)) rmSync(distDir, { recursive: true, force: true });
  run("git", ["worktree", "remove", "--force", WORKTREE_REL], root, { allowFail: true });
  run("git", ["worktree", "prune"], root, { allowFail: true });
  const parent = path.dirname(worktree);
  if (existsSync(parent) && readdirSync(parent).length === 0) {
    rmSync(parent, { recursive: true, force: true });
  }
}

if (lines("git", ["status", "--short"]).length > 0) {
  throw new Error("Working tree on main must be clean before syncing preview.");
}

cleanupWorktree();
run("git", ["worktree", "add", WORKTREE_REL, PREVIEW_BRANCH]);

function syncCadenceConstants(mainRoot, previewRoot) {
  const specs = [
    { file: "game/characters/types.ts", names: ["IDLE_LOOP_MS"] },
    { file: "game/characters/sprites.ts", names: ["GESTURE_FIRST_MS", "GESTURE_EVERY_MS", "BLINK_GAPS_MS"] },
  ];
  for (const { file, names } of specs) {
    const srcText = readFileSync(path.join(mainRoot, file), "utf8");
    const dstPath = path.join(previewRoot, file);
    let dstText = readFileSync(dstPath, "utf8");
    for (const name of names) {
      const re = new RegExp(`^export const ${name}\\s*=[^\\r\\n]*`, "m");
      const match = srcText.match(re);
      if (match && re.test(dstText)) {
        dstText = dstText.replace(re, match[0].trimEnd());
      }
    }
    writeFileSync(dstPath, dstText, "utf8");
  }
}

try {
  const keep = new Set(lines("git", ["ls-tree", "-r", "--name-only", "HEAD"], worktree));
  run("git", ["merge", "--no-commit", "--no-ff", "-X", "theirs", "main"], worktree, { allowFail: true });
  run("git", ["checkout", "HEAD", "--", ...PREVIEW_OVERRIDES], worktree);
  run("git", ["checkout", "main", "--", ...PREVIEW_EXTRA_KEEP], worktree);
  syncCadenceConstants(root, worktree);
  run("git", ["add", "--", "game/characters/types.ts", "game/characters/sprites.ts"], worktree);

  const unmerged = lines("git", ["ls-files", "-u"], worktree).map((row) => row.split("\t")[1]).filter(Boolean);
  const allTracked = new Set([...lines("git", ["ls-files"], worktree), ...unmerged]);
  const toRemove = [...allTracked].filter((file) => !keep.has(file) && !PREVIEW_EXTRA_KEEP.has(file) && !isNewRuntimeFile(file));

  for (let i = 0; i < toRemove.length; i += 100) {
    run("git", ["rm", "-f", "-q", "--", ...toRemove.slice(i, i + 100)], worktree);
  }
  run("git", ["clean", "-fdq"], worktree);

  const finalFiles = lines("git", ["ls-files"], worktree);
  if (finalFiles.length >= MAX_FILES) {
    throw new Error(`Preview file count ${finalFiles.length} exceeds Google AI Studio's ${MAX_FILES}-file cap.`);
  }
  console.log(`[preview:sync] verified ${finalFiles.length} tracked files (< ${MAX_FILES} cap)`);

  if (process.platform === "win32") {
    run("cmd", ["/c", "mklink", "/J", nodeModulesLink, path.join(root, "node_modules")]);
  } else {
    run("ln", ["-s", path.join(root, "node_modules"), nodeModulesLink]);
  }
  run("npm", ["run", "typecheck"], worktree, { shell: process.platform === "win32" });
  run("npm", ["run", "build"], worktree, { shell: process.platform === "win32" });
  removeJunction();
  const distDir = path.join(worktree, "dist");
  if (existsSync(distDir)) rmSync(distDir, { recursive: true, force: true });

  if (dryRun) {
    console.log("[preview:sync] --dry-run complete; skipping commit and remote push.");
  } else {
    const mainHead = lines("git", ["rev-parse", "--short", "main"], root)[0];
    run("git", ["commit", "-m", `chore(ai-studio): sync trimmed preview with main (${mainHead})`], worktree);
    run("git", ["push", "origin", PREVIEW_BRANCH], worktree);
    run("git", ["push", MIRROR_REPO, "HEAD:refs/heads/main"], worktree);
    console.log(`[preview:sync] pushed ${PREVIEW_BRANCH} and ${MIRROR_REPO} (refs/heads/main)`);
  }
} finally {
  cleanupWorktree();
}
