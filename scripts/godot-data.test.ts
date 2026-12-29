import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CONTENT } from "../content";
import { SKILL_DAG } from "../mastery/dag";
import { REGIONS } from "../rewards/catalog";
import { FIRST_TRY_CHEER } from "../game/story";
import { placeGuide } from "../game/guides";
import { buildGodotData, buildSkillsExport, buildStoryExport, serializeGodotData } from "./godot-data";

const dataDirectory = join(dirname(fileURLToPath(import.meta.url)), "..", "godot", "data");

function committed(fileName: string): string {
  // A checkout with CRLF line endings must not read as drift.
  return readFileSync(join(dataDirectory, fileName), "utf8").replace(/\r\n/g, "\n");
}

describe("godot/data drift guard", () => {
  // If one of these fails, the TypeScript changed without `npm run godot:data` being re-run.
  for (const [fileName, data] of Object.entries(buildGodotData())) {
    it(`godot/data/${fileName} equals a fresh export (run npm run godot:data)`, () => {
      expect(committed(fileName)).toBe(serializeGodotData(data));
    });
  }
});

describe("godot data export", () => {
  it("exports every skill with its prerequisites, gateway flag and one home region", () => {
    const { skills, regions } = buildSkillsExport();
    const jungleSkills = REGIONS.flatMap((r) => r.skills); // the Godot build plays the Jungle only
    expect(skills.map((s) => s.skill_id)).toEqual(Object.keys(SKILL_DAG).filter((id) => jungleSkills.includes(id)));
    for (const skill of skills) {
      expect(skill.prerequisite_skill_ids).toEqual(SKILL_DAG[skill.skill_id].prerequisites);
      expect(skill.is_gateway).toBe(SKILL_DAG[skill.skill_id].gateway === true);
      const home = regions.find((r) => r.region_id === skill.region_id);
      expect(home?.skill_ids).toContain(skill.skill_id);
    }
    expect(skills.filter((s) => s.is_gateway).map((s) => s.skill_id)).toEqual([
      "number_sense.count",
      "fluency.add_within_20",
      "place_value.two_digit",
      "equality.relation",
    ]);
  });

  it("exports the story copy of every core activity, once, in CONTENT order", () => {
    const { activities } = buildStoryExport();
    const expectedIds = CONTENT.filter((a) =>
      ["ten_frame_build:", "make_ten:", "fact:", "base_ten:", "balance:", "number_line_jump:", "compare:"].some((p) => a.id.startsWith(p)),
    ).map((a) => a.id);
    expect(activities.map((a) => a.activity_id)).toEqual(expectedIds);
    expect(new Set(activities.map((a) => a.activity_type)).size).toBe(7);
    const byId = new Map(CONTENT.map((a) => [a.id, a]));
    for (const record of activities) {
      expect(record.story_ask).not.toBe("");
      expect(record.first_try_praise).not.toBe("");
      // The retry line leads with the persistence, the first-try line with the guide's cheer, and
      // both then name the same work.
      expect(record.retry_praise.startsWith("You kept trying! ")).toBe(true);
      const work = record.retry_praise.slice("You kept trying! ".length);
      const src = byId.get(record.activity_id);
      const guideSound = src ? placeGuide(src)?.sound : undefined;
      const cheers = [...Object.values(FIRST_TRY_CHEER), ...(guideSound ? [guideSound] : [])];
      const cheer = cheers.find((c) => record.first_try_praise === `${c} ${work}`);
      expect(cheer, record.activity_id).toBeDefined();
    }
  });

  it("keeps type-specific fields in parameters and shared fields out of them", () => {
    const { activities } = buildStoryExport();
    const fact = activities.find((a) => a.activity_id === "fact:7-3");
    expect(fact?.parameters).toEqual({ fact: [7, "-", 3] });
    const balance = activities.find((a) => a.activity_id === "balance:2+3:r");
    expect(balance?.parameters).toEqual({ left: { left: 2, op: "+", right: 3 }, right: 5, missing: "right", rightMissing: true });
    for (const record of activities) {
      for (const shared of ["id", "type", "skills", "cpa", "promptAudio", "misconceptionTags"]) {
        expect(record.parameters).not.toHaveProperty(shared);
      }
    }
  });
});

const repositoryRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Resolves an extensionless relative import to the TypeScript file it names, or null. */
function resolveImport(fromFile: string, specifier: string): string | null {
  const base = resolve(dirname(fromFile), specifier);
  for (const candidate of [`${base}.ts`, `${base}.tsx`, join(base, "index.ts"), join(base, "index.tsx")]) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  return null;
}

/** Every repository file the exporter transitively imports, as forward-slash paths from the root. */
function exportSources(): string[] {
  const seen = new Set<string>();
  const visit = (file: string): void => {
    if (seen.has(file)) return;
    seen.add(file);
    // `import type` / `export type` are erased at build time, so they cannot change the exported data.
    const importPattern = /(?:^[ \t]*(import|export)\s+(type\s+)?[^;]*?from|\bimport\s*\()\s*["'](\.[^"']+)["']/gm;
    for (const match of readFileSync(file, "utf8").matchAll(importPattern)) {
      if (match[2] !== undefined) continue;
      const target = resolveImport(file, match[3]);
      if (target !== null) visit(target);
    }
  };
  visit(join(repositoryRoot, "scripts", "godot-data.ts"));
  return [...seen].map((file) => relative(repositoryRoot, file).split(sep).join("/")).sort();
}

/** The `paths:` globs under one trigger (push or pull_request) of the workflow. */
function workflowPaths(trigger: "push" | "pull_request"): string[] {
  const workflow = readFileSync(join(repositoryRoot, ".github", "workflows", "godot.yml"), "utf8").replace(/\r\n/g, "\n");
  const block = workflow.match(new RegExp(`^  ${trigger}:\n    paths:\n((?:      - .*\n)+)`, "m"));
  if (block === null) throw new Error(`godot.yml has no paths filter under ${trigger}`);
  return [...block[1].matchAll(/- "([^"]+)"/g)].map((match) => match[1]);
}

function covers(globs: string[], file: string): boolean {
  return globs.some((glob) => (glob.endsWith("/**") ? file.startsWith(glob.slice(0, -2)) : glob === file));
}

describe("godot.yml triggers", () => {
  // A source the export reads but the workflow does not watch changes the data without running CI.
  for (const trigger of ["push", "pull_request"] as const) {
    it(`${trigger} watches every file the export imports, the data and the workflow itself`, () => {
      const globs = workflowPaths(trigger);
      const sources = exportSources();
      expect(sources).toContain("game/story.ts");
      expect(sources).toContain("mastery/dag.ts");
      const unwatched = [...sources, "godot/data/skills.json", ".github/workflows/godot.yml", "package-lock.json"].filter(
        (file) => !covers(globs, file),
      );
      expect(unwatched).toEqual([]);
    });
  }

  it("watches the same paths for push and pull_request", () => {
    expect(workflowPaths("pull_request")).toEqual(workflowPaths("push"));
  });
});
