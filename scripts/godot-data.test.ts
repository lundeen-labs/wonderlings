import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CONTENT } from "../content";
import { SKILL_DAG } from "../mastery/dag";
import { REGIONS } from "../rewards/catalog";
import { FIRST_TRY_CHEER } from "../game/story";
import { buildAnimalsExport, buildGodotData, buildSkillsExport, buildStoryExport, parseEverySeconds, serializeGodotData } from "./godot-data";
import chibiSpec from "../docs/product/chibi-spec.json";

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

  it("exports the story copy of every CONTENT activity, once, in CONTENT order", () => {
    const { activities } = buildStoryExport();
    expect(activities.map((a) => a.activity_id)).toEqual(CONTENT.filter((a) => a.place === undefined).map((a) => a.id)); // the Jungle's items
    expect(new Set(activities.map((a) => a.activity_type)).size).toBe(7);
    for (const record of activities) {
      expect(record.story_ask).not.toBe("");
      expect(record.first_try_praise).not.toBe("");
      // The retry line leads with the persistence, the first-try line with the guide's cheer, and
      // both then name the same work.
      expect(record.retry_praise.startsWith("You kept trying! ")).toBe(true);
      const work = record.retry_praise.slice("You kept trying! ".length);
      const cheer = Object.values(FIRST_TRY_CHEER).find((c) => record.first_try_praise === `${c} ${work}`);
      expect(cheer, record.activity_id).toBeDefined();
    }
  });

  it("keeps type-specific fields in parameters and shared fields out of them", () => {
    const { activities } = buildStoryExport();
    const fact = activities.find((a) => a.activity_id === "fact:7+3");
    expect(fact?.parameters).toEqual({ fact: [7, "+", 3] });
    const balance = activities.find((a) => a.activity_id === "balance:4+3=?+5");
    expect(balance?.parameters).toEqual({
      left: { left: 4, op: "+", right: 3 },
      right: { left: 2, op: "+", right: 5 },
      missing: "right",
      unknown: "left",
    });
    expect(activities.some((a) => a.activity_id === "fact:7-3")).toBe(false); // subtraction waits for Kelp Forest
    for (const record of activities) {
      for (const shared of ["id", "type", "skills", "cpa", "promptAudio", "misconceptionTags"]) {
        expect(record.parameters).not.toHaveProperty(shared);
      }
    }
  });
});

/** The motions godot/scripts/ui/animal_actor.gd knows how to play (its MOTIONS list). */
const ACTOR_MOTIONS = [
  "idle", "bounce", "hop", "jump", "squash", "stretch", "tilt_left", "tilt_right", "lean_forward", "lean_back",
  "spin", "wiggle", "nod", "shake_head", "sway", "crouch", "peek", "shrink", "flip", "dash_left", "dash_right",
  "wobble", "puff", "sleepy", "freeze",
];

describe("godot animals export (AnimalActor, MA1-T66)", () => {
  const animals = buildAnimalsExport();
  const specIds = (chibiSpec as { animals: { id: string }[] }[]).flatMap((land) => land.animals.map((a) => a.id));

  it("exports all 67 animals of the chibi spec, once each, in spec order", () => {
    expect(Object.keys(animals)).toEqual(specIds);
    expect(Object.keys(animals)).toHaveLength(67);
  });

  it("gives every beat one step, every step a motion the actor plays, and every_s as [min, max]", () => {
    for (const [id, animal] of Object.entries(animals)) {
      for (const routine of [animal.idle_routine, animal.signature]) {
        expect(routine.steps, id).toHaveLength(routine.beats.length);
        expect(routine.length_s, id).toBeGreaterThan(0);
        for (const step of routine.steps) expect(ACTOR_MOTIONS, `${id} ${step.motion}`).toContain(step.motion);
      }
      const [low, high] = animal.idle_routine.every_s;
      expect(low, id).toBeGreaterThan(0);
      expect(high, id).toBeGreaterThanOrEqual(low);
      expect(animal.body.color, id).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
    expect(animals.beaker.idle_routine.every_s).toEqual([10, 16]);
  });

  it("parses every_s and rejects text that is not a range", () => {
    expect(parseEverySeconds("10-16")).toEqual([10, 16]);
    expect(parseEverySeconds(" 12 - 18 ")).toEqual([12, 18]);
    expect(() => parseEverySeconds("often")).toThrow();
    expect(() => parseEverySeconds("16-10")).toThrow();
  });

  it("refuses a sketch whose beats do not match the spec", () => {
    const spec = [{ land: "jungle", animals: [{ id: "x", name: "X", species: "Fox", home: "h",
      idle_routine: { beats: ["a", "b"], length_s: 2, every_s: "10-16" },
      signature_action: { name: "s", home_prop: "p", beats: ["c"], length_s: 1 } }] }];
    const step = { motion: "nod", prop: "none", effect: "none" };
    const body = { color: "#000000", belly: "#ffffff", accent: "#ff0000", shape: "round" };
    const prop = { label: "Stick", color: "#00ff00", shape: "stick" };
    expect(() => buildAnimalsExport(spec, [{ id: "x", body, prop, idle: [{ beat: "a", ...step }], signature: [{ beat: "c", ...step }] }])).toThrow();
    expect(() => buildAnimalsExport(spec, [])).toThrow();
    const ok = buildAnimalsExport(spec, [{ id: "x", body, prop, idle: [{ beat: "a", ...step }, { beat: "b", ...step }], signature: [{ beat: "c", ...step }] }]);
    expect(ok.x.idle_routine.steps).toHaveLength(2);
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
