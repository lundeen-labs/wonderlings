import { describe, expect, it } from "vitest";
import { validateCommitMessage } from "./check-commit-msg.mjs";
import { configureHooks } from "./setup-hooks.mjs";
import {
  APP_DOMAINS,
  DEFAULT_MAX_LINES,
  validateDdfaDepth,
  validateDomainBoundaries,
  validateFileSizes,
  validateNoTelemetry,
  validateReadmeCoverage,
} from "./check-standards.mjs";

describe("standards guards", () => {
  it("recognises all 23 DDFA application domains", () => {
    expect(APP_DOMAINS.has("core")).toBe(true);
    expect(APP_DOMAINS.has("shell")).toBe(true);
    expect(APP_DOMAINS.size).toBe(23);
  });

  it("enforces folder README presence, title heading, and file/subfolder inventories", () => {
    const tracked = ["core/types.ts", "core/sub/helper.ts", "core/README.md"];
    const docs: Record<string, string> = {
      "README.md": "# Root\n\ncore/\n",
      "core/README.md": "# Core\n\n- types.ts\n- sub/\n",
      "core/sub/README.md": "# Sub\n\n- helper.ts\n",
    };
    expect(validateReadmeCoverage(tracked, (p) => docs[p] ?? null)).toEqual([]);

    const incomplete = validateReadmeCoverage(tracked, (p) => (p === "core/README.md" ? "# Core\n\n- types.ts\n" : docs[p] ?? null));
    expect(incomplete).toEqual(["core/README.md: missing tracked subfolder 'sub' in inventory"]);

    const missing = validateReadmeCoverage(tracked, (p) => (p === "core/sub/README.md" ? null : docs[p] ?? null));
    expect(missing).toEqual(["core/sub: missing core/sub/README.md"]);
  });

  it("enforces layered DIP domain import boundaries", () => {
    const badCore = validateDomainBoundaries([{ path: "core/bad.ts", content: 'import { x } from "../player/hooks";' }]);
    expect(badCore[0]).toMatch(/foundation domain 'core' must not import from 'player'/);

    const badMastery = validateDomainBoundaries([{ path: "mastery/bad.ts", content: 'import { x } from "../shell/App";' }]);
    expect(badMastery.length).toBeGreaterThanOrEqual(2);

    const goodMastery = validateDomainBoundaries([{ path: "mastery/ok.ts", content: 'import type { SkillId } from "../core/types";' }]);
    expect(goodMastery).toEqual([]);

    const coreReadsRules = validateDomainBoundaries([{ path: "core/constants.ts", content: 'import { R } from "../rules/constants";' }]);
    expect(coreReadsRules).toEqual([]); // the one file the foundation may read
    const coreReadsLevel = validateDomainBoundaries([{ path: "core/x.ts", content: 'import { y } from "../rules/level";' }]);
    expect(coreReadsLevel[0]).toMatch(/foundation domain 'core' must not import from 'rules'/);
    const rulesConstantsImport = validateDomainBoundaries([{ path: "rules/constants.ts", content: 'import { y } from "../core/types";' }]);
    expect(rulesConstantsImport[0]).toMatch(/must import nothing/);
  });

  it("enforces DDFA depth limit except grandfathered backstories", () => {
    expect(validateDdfaDepth(["game/characters/backstories/groupA.ts", "game/physics/world.ts"])).toEqual([]);
    expect(validateDdfaDepth(["core/a/b/tooDeep.ts"])).toEqual([
      "core/a/b/tooDeep.ts: exceeds 2-level DDFA nesting limit inside 'core/'",
    ]);
  });

  it("enforces SRP line ceilings for new files and ratchets legacy files", () => {
    const bigNew = Array.from({ length: DEFAULT_MAX_LINES + 5 }, (_, i) => `const v${i} = ${i};`).join("\n");
    expect(validateFileSizes([{ path: "core/huge.ts", content: bigNew }])).toEqual([
      `core/huge.ts: ${DEFAULT_MAX_LINES + 5} lines exceeds SRP ceiling of ${DEFAULT_MAX_LINES}`,
    ]);
    expect(validateFileSizes([{ path: "core/huge.ts", content: bigNew }], { "core/huge.ts": DEFAULT_MAX_LINES + 10 })).toEqual([]);
  });

  it("rejects forbidden third-party telemetry hosts in non-test app code", () => {
    const clean = validateNoTelemetry([{ path: "shell/App.tsx", content: 'const ok = "self";' }]);
    expect(clean).toEqual([]);
    const leak = validateNoTelemetry([{ path: "shell/App.tsx", content: 'fetch("https://www.google-analytics.com/collect");' }]);
    expect(leak[0]).toMatch(/COPPA invariant/);
  });

  it("validates Conventional Commits while allowing git merge/revert headlines", () => {
    expect(validateCommitMessage("feat(game): add hint pulse\n")).toBeNull();
    expect(validateCommitMessage("chore(standards)!: enable strict biome rules")).toBeNull();
    expect(validateCommitMessage("Merge branch 'main' into feat/x")).toBeNull();
    expect(validateCommitMessage("Revert \"old commit\"")).toBeNull();
    expect(validateCommitMessage("wip fix stuff")).toMatch(/Conventional Commits/);
    expect(validateCommitMessage("# comment only\n")).toMatch(/empty/);
  });

  it("handles hook installation configuration edge cases safely", () => {
    expect(configureHooks("Z:/nonexistent-dir-12345")).toMatch(/skipped/);
  });
});
