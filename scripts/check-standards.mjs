/**
 * Automated architecture, SOLID, COPPA, and folder-README standards guard for Wonderlings.
 *
 * Exports pure validation helpers (unit-tested in `scripts/check-standards.test.ts`) plus a CLI
 * runner invoked by `npm run standards`, `.githooks/pre-commit`, `.githooks/pre-push`, and CI.
 */

import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, posix, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const APP_DOMAINS = new Set([
  "a11y",
  "audio",
  "content",
  "core",
  "game",
  "interaction",
  "manipulatives",
  "mastery",
  "parent",
  "persistence",
  "placement",
  "player",
  "profile",
  "rewards",
  "sandbox",
  "scenes",
  "settings",
  "shell",
  "src",
  "story",
  "world",
  "worldmap",
]);

/** Pure / headless / engine domains that must never pull top-level UI view domains in via DIP. */
const LAYER_RESTRICTED = new Set(["core", "a11y", "mastery", "persistence", "content", "interaction", "scenes"]);
const TOP_UI_DOMAINS = new Set(["shell", "worldmap", "world", "parent", "settings", "sandbox", "placement", "profile"]);

/** Default single-responsibility line limit for non-test `.ts`/`.tsx` modules. */
export const DEFAULT_MAX_LINES = 400;

/**
 * Legacy files above `DEFAULT_MAX_LINES` recorded on 2026-12-10: each may shrink over time, never grow.
 * New files must stay `<= 400` lines.
 */
export const LEGACY_LINE_CEILINGS = {
  "audio/soundEngine.ts": 706,
  "content/generators.ts": 437,
  "content/hintLibrary.ts": 716,
  "game/Stage.tsx": 896,
  "game/art.tsx": 763,
  "game/physics/world.ts": 786,
  "game/story.ts": 483,
  "game/usePhysics.ts": 488,
  "manipulatives/NumberPath.tsx": 458,
  "player/ActivityPlayer.tsx": 538,
  "shell/App.tsx": 883,
  "story/lands.ts": 1461,
  "world/pieces.tsx": 438,
};

const SKIP_README_PREFIXES = [
  "public/",
  "art/",
  "android/",
  "ios/",
  "godot/.godot/",
  "godot/addons/",
  "godot/assets/",
  "godot/builds/",
  "notebooks/__marimo__/",
];

const TRACKER_HOSTS = [
  "google-analytics.com",
  "googletagmanager.com",
  "segment.io",
  "mixpanel.com",
  "amplitude.com",
  "sentry.io",
  "posthog.com",
];

function isExcludedFromReadmeTree(relPath) {
  if (SKIP_README_PREFIXES.some((prefix) => relPath.startsWith(prefix))) return true;
  if (relPath.includes(".spec.ts-snapshots/")) return true;
  if (relPath.startsWith("Mathlings-") || relPath.startsWith(".claude/") || relPath.startsWith(".remember/")) return true;
  return false;
}

/**
 * Checks that every first-party tracked folder has a `README.md` with a Markdown `# ` heading
 * and lists every tracked non-README file and tracked first-party direct subfolder inside that folder.
 */
export function validateReadmeCoverage(trackedPaths, readText) {
  /** @type {Map<string, { files: Set<string>; subdirs: Set<string> }>} */
  const tree = new Map();
  const ensure = (folder) => {
    let entry = tree.get(folder);
    if (!entry) {
      entry = { files: new Set(), subdirs: new Set() };
      tree.set(folder, entry);
    }
    return entry;
  };

  for (const rawPath of trackedPaths) {
    const filePath = rawPath.replaceAll("\\", "/");
    if (isExcludedFromReadmeTree(filePath)) continue;
    const parts = filePath.split("/");
    const folder = parts.length === 1 ? "." : parts.slice(0, -1).join("/");
    const name = parts[parts.length - 1];
    if (name !== "README.md") ensure(folder).files.add(name);
    else ensure(folder);
    for (let i = 1; i < parts.length; i++) {
      const parent = i === 1 ? "." : parts.slice(0, i - 1).join("/");
      const child = parts[i - 1];
      const childRel = parent === "." ? child : `${parent}/${child}`;
      if (!isExcludedFromReadmeTree(`${childRel}/`)) {
        ensure(parent).subdirs.add(child);
      }
    }
  }

  /** @type {string[]} */
  const errors = [];
  for (const folder of [...tree.keys()].sort()) {
    const readmePath = folder === "." ? "README.md" : `${folder}/README.md`;
    const content = readText(readmePath);
    if (content === null) {
      errors.push(`${folder}: missing ${readmePath}`);
      continue;
    }
    if (!/^#\s+\S/m.test(content)) {
      errors.push(`${readmePath}: missing top-level '# Title' heading`);
    }
    const { files, subdirs } = tree.get(folder);
    for (const file of [...files].sort()) {
      if (!content.includes(file)) {
        errors.push(`${readmePath}: missing tracked file '${file}' in inventory`);
      }
    }
    for (const sub of [...subdirs].sort()) {
      if (!content.includes(sub)) {
        errors.push(`${readmePath}: missing tracked subfolder '${sub}' in inventory`);
      }
    }
  }
  return errors;
}

const IMPORT_RE = /(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?["'](\.[^"']+)["']/g;

/** Enforces layered Dependency Inversion (DIP) boundaries across the 22 DDFA application domains. */
export function validateDomainBoundaries(sourceFiles) {
  /** @type {string[]} */
  const errors = [];
  for (const { path: rawPath, content } of sourceFiles) {
    const relPath = rawPath.replaceAll("\\", "/");
    const domain = relPath.split("/")[0];
    if (!APP_DOMAINS.has(domain)) continue;
    if (relPath.endsWith(".test.ts") || relPath.endsWith(".test.tsx")) continue;

    const dir = posix.dirname(relPath);
    for (const match of content.matchAll(IMPORT_RE)) {
      const spec = match[1];
      const resolved = posix.normalize(posix.join(dir, spec));
      const targetDomain = resolved.split("/")[0];
      if (!APP_DOMAINS.has(targetDomain) || targetDomain === domain) continue;

      if (domain === "core" || domain === "a11y") {
        errors.push(`${relPath}: foundation domain '${domain}' must not import from '${targetDomain}'`);
      } else if (domain === "mastery" && targetDomain !== "core") {
        errors.push(`${relPath}: 'mastery' may only import from 'core' (found '${targetDomain}')`);
      } else if (domain === "persistence" && targetDomain !== "core" && targetDomain !== "mastery") {
        errors.push(`${relPath}: 'persistence' may only import from 'core'/'mastery' (found '${targetDomain}')`);
      }
      if (targetDomain === "shell" && domain !== "src") {
        errors.push(`${relPath}: only 'src' may import from 'shell'`);
      }
      if (targetDomain === "src") {
        errors.push(`${relPath}: app domains must not import from boot shim 'src'`);
      }
      if (LAYER_RESTRICTED.has(domain) && TOP_UI_DOMAINS.has(targetDomain)) {
        errors.push(`${relPath}: lower-layer domain '${domain}' must not import UI shell domain '${targetDomain}'`);
      }
    }
  }
  return errors;
}

/** Enforces DDFA folder depth (`<= 2` levels inside app domains, except grandfathered `game/characters/backstories/`). */
export function validateDdfaDepth(trackedPaths) {
  /** @type {string[]} */
  const errors = [];
  for (const rawPath of trackedPaths) {
    const relPath = rawPath.replaceAll("\\", "/");
    const parts = relPath.split("/");
    if (!APP_DOMAINS.has(parts[0])) continue;
    if (relPath.startsWith("game/characters/backstories/")) continue;
    if (parts.length > 3) {
      errors.push(`${relPath}: exceeds 2-level DDFA nesting limit inside '${parts[0]}/'`);
    }
  }
  return errors;
}

/** Enforces SRP line ceilings (`<= 400` lines for new files; ratcheted ceilings for legacy files). */
export function validateFileSizes(sourceFiles, ceilings = LEGACY_LINE_CEILINGS) {
  /** @type {string[]} */
  const errors = [];
  for (const { path: rawPath, content } of sourceFiles) {
    const relPath = rawPath.replaceAll("\\", "/");
    const domain = relPath.split("/")[0];
    if (!APP_DOMAINS.has(domain)) continue;
    if (relPath.endsWith(".test.ts") || relPath.endsWith(".test.tsx")) continue;
    const trimmed = content.endsWith("\n") ? content.slice(0, -1) : content;
    const lines = trimmed.length === 0 ? 0 : trimmed.split(/\r?\n/).length;
    const maxLines = ceilings[relPath] ?? DEFAULT_MAX_LINES;
    if (lines > maxLines) {
      errors.push(`${relPath}: ${lines} lines exceeds SRP ceiling of ${maxLines}`);
    }
  }
  return errors;
}

/**
 * Every Claude session reads `CLAUDE.md` before anything else, so it holds only what each one needs. It had grown to
 * 64 KB of dated history by 2026-12-27; that now lives in `docs/history.md`.
 */
export const MAX_GUIDE_BYTES = 16_384;

/** Keeps `CLAUDE.md` short: dated entries belong in `docs/history.md`. */
export function validateGuideSize(content, maxBytes = MAX_GUIDE_BYTES) {
  if (content === null) return ["CLAUDE.md: missing"];
  const bytes = Buffer.byteLength(content, "utf8");
  if (bytes <= maxBytes) return [];
  return [`CLAUDE.md: ${bytes} bytes exceeds ${maxBytes}; move dated entries to docs/history.md`];
}

/** Enforces COPPA zero-telemetry rule across non-test source files. */
export function validateNoTelemetry(sourceFiles) {
  /** @type {string[]} */
  const errors = [];
  for (const { path: rawPath, content } of sourceFiles) {
    const relPath = rawPath.replaceAll("\\", "/");
    if (!APP_DOMAINS.has(relPath.split("/")[0])) continue;
    if (relPath.endsWith(".test.ts") || relPath.endsWith(".test.tsx")) continue;
    const lower = content.toLowerCase();
    for (const host of TRACKER_HOSTS) {
      if (lower.includes(host)) {
        errors.push(`${relPath}: forbidden telemetry host reference '${host}' (COPPA invariant)`);
      }
    }
  }
  return errors;
}

function collectAppSources(root) {
  /** @type {Array<{ path: string; content: string }>} */
  const files = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = resolve(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === "node_modules" || entry.name === "dist") continue;
        walk(full);
      } else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
        const rel = full.slice(root.length + 1).replaceAll("\\", "/");
        files.push({ path: rel, content: readFileSync(full, "utf8") });
      }
    }
  };
  for (const domain of [...APP_DOMAINS].sort()) {
    const domainDir = resolve(root, domain);
    if (existsSync(domainDir)) walk(domainDir);
  }
  return files;
}

function runCli() {
  const here = dirname(fileURLToPath(import.meta.url));
  const root = resolve(here, "..");
  const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean);
  const staged = execFileSync("git", ["diff", "--cached", "--name-only", "-z", "--diff-filter=AM"], {
    cwd: root,
    encoding: "utf8",
  })
    .split("\0")
    .filter(Boolean);
  const allRelevant = [...new Set([...tracked, ...staged])];

  const readText = (relPath) => {
    const full = resolve(root, relPath);
    return existsSync(full) ? readFileSync(full, "utf8") : null;
  };
  const appSources = collectAppSources(root);

  const errors = [
    ...validateReadmeCoverage(allRelevant, readText),
    ...validateDdfaDepth(allRelevant),
    ...validateDomainBoundaries(appSources),
    ...validateFileSizes(appSources),
    ...validateNoTelemetry(appSources),
    ...validateGuideSize(readText("CLAUDE.md")),
  ];

  if (errors.length > 0) {
    console.error(`[standards] ${errors.length} violation(s) found:\n  - ${errors.join("\n  - ")}`);
    process.exit(1);
  }
  console.log(`[standards] OK (${allRelevant.length} paths checked; README coverage, DDFA, DIP, SRP, guide size, and COPPA clean).`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runCli();
}
