import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { CONTENT } from "../content/index";
import { hintsFor } from "../content/hintLibrary";
import { CORRECTIONS } from "../content/misconceptions";
import { guideFor, hintVoiceFor } from "../game/guides";
import { TAP_ME_LINE } from "../player/guideTalk";
import { praiseFor, storyFor } from "../game/story";
import { allStoryBeats, beatSpeech } from "../story/progress";
import { worldLines } from "../world/state"; // the World's hello, land-page and signpost lines
import { allNarrationLines } from "./lines";
import { narrationLineId, normalizeNarrationText } from "./lineId";

// Vitest runs from the repo root (the single shared config lives there).
const root = process.cwd();

function readJson<T>(relativePath: string): T {
  return JSON.parse(readFileSync(resolve(root, relativePath), "utf8")) as T;
}

describe("narrationLineId", () => {
  it("is stable: the same text always has the same id", () => {
    expect(narrationLineId("Put 7 berries in my basket.")).toBe(narrationLineId("Put 7 berries in my basket."));
  });

  it("ignores cosmetic whitespace", () => {
    expect(normalizeNarrationText("  Look   again.\n")).toBe("Look again.");
    expect(narrationLineId("  Look   again.\n")).toBe(narrationLineId("Look again."));
  });

  it("separates different text, including a one-character change", () => {
    expect(narrationLineId("Make 7.")).not.toBe(narrationLineId("Make 8."));
  });

  it("separates the same words said by two animals (each has its own voice)", () => {
    expect(narrationLineId("Hello!", "beaker")).not.toBe(narrationLineId("Hello!", "rhythm"));
    expect(narrationLineId("Hello!", "beaker")).toBe(narrationLineId(" Hello! ", "beaker"));
  });

  it("is a short, file-safe token", () => {
    expect(narrationLineId("anything")).toMatch(/^n[0-9a-f]{14}$/);
  });
});

describe("allNarrationLines", () => {
  const lines = allNarrationLines();

  it("lists each distinct line once, with an id that matches its text", () => {
    expect(lines.length).toBeGreaterThan(0);
    expect(new Set(lines.map((line) => line.id)).size).toBe(lines.length);
    for (const line of lines) {
      expect(line.text).toBe(normalizeNarrationText(line.text));
      expect(line.id).toBe(narrationLineId(line.text, line.speaker));
      expect(line.kinds.length).toBeGreaterThan(0);
    }
  });

  it("covers everything a child can hear for every item the session serves", () => {
    const ids = new Set(lines.map((line) => line.id));
    const heard = (text: string, speaker: string) => ids.has(narrationLineId(text, speaker));
    for (const item of CONTENT) {
      const guide = guideFor(item);
      expect(heard(storyFor(item).ask, guide), `ask for ${item.id}`).toBe(true);
      expect(heard(TAP_ME_LINE, guide), `the guide's "tap me" offer for ${item.id}`).toBe(true); // spoken after quiet time
      expect(heard(praiseFor(item, true), guide), `first-try praise for ${item.id}`).toBe(true);
      expect(heard(praiseFor(item, false), guide), `retry praise for ${item.id}`).toBe(true);
      for (const [rung, hint] of Object.entries(hintsFor(item))) {
        expect(heard(hint.speech, hintVoiceFor(item)), `${rung} hint for ${item.id}`).toBe(true); // in the place's own animal's voice
      }
      for (const correction of Object.values(CORRECTIONS)) {
        expect(heard(correction.speech, hintVoiceFor(item)), `correction ${correction.tag} at ${item.id}`).toBe(true); // any mistake, named by this place's animal
      }
    }
    for (const beat of allStoryBeats()) expect(heard(beatSpeech(beat), beat.speaker), `story ${beat.key}`).toBe(true);
    for (const line of worldLines()) expect(heard(line.text, line.speaker), `world line "${line.text}" by ${line.speaker}`).toBe(true); // every World line, in its host's voice
  });

  it("lists the World's lines in their hosts' voices, tagged world", () => {
    const byId = new Map(lines.map((line) => [line.id, line])); // every line by id
    expect(byId.get(narrationLineId("This way to Word Waterfall, for reading!", "beaker"))?.kinds).toContain("world"); // Beaker, the Jungle's host, at its east arrow
    expect(byId.get(narrationLineId("This land is still being painted!", "dash"))?.kinds).toContain("world"); // Dash on Word Waterfall's page
    expect(byId.get(narrationLineId("This way to Wonderlings Jungle, for math!", "shelly"))?.speaker).toBe("shelly"); // Shelly speaks at her own land's arrows, drawn or not
    expect(byId.get(narrationLineId("Click, clack! I am Shelly the Hermit Crab. Let's look in the pools!", "shelly"))?.kinds).toContain("world"); // her hello on the Reef's page
    expect(lines.filter((line) => line.kinds.includes("world"))).toHaveLength(110); // 110 World lines (Clean-Up Creek's hello joined, 2026-12-10), all different now that every land has its own host and every guide its own hello
  });

  it("is deterministic, so a re-run writes an identical file", () => {
    expect(allNarrationLines()).toEqual(lines);
  });

  it("tags each line with the source that speaks it", () => {
    const first = CONTENT[0];
    const byId = new Map(lines.map((line) => [line.id, line]));
    const guide = guideFor(first);
    expect(byId.get(narrationLineId(storyFor(first).ask, guide))?.kinds).toContain("ask");
    expect(byId.get(narrationLineId(TAP_ME_LINE, guide))?.kinds).toContain("nudge"); // the guide's offer to explain again
    expect(byId.get(narrationLineId(praiseFor(first, false), guide))?.kinds).toContain("praise");
    expect(byId.get(narrationLineId(hintsFor(first).nudge.speech, guide))?.kinds).toContain("hint"); // the place's own animal gives the hint
    const [correction] = Object.values(CORRECTIONS);
    expect(byId.get(narrationLineId(correction.speech, guide))?.kinds).toContain("correction");
  });

  it("has no companion voice: Newton says nothing outside his own place, and hints come from the place's animal", () => {
    const creekHello = worldLines().find((l) => l.speaker === "newton")?.text; // his hello at Clean-Up Creek
    expect(creekHello).toMatch(/I am Newton the Elephant/);
    expect(lines.filter((line) => line.speaker === "newton").map((line) => line.text)).toEqual([creekHello]); // nothing else in his voice
    const hintSpeakers = new Set(lines.filter((line) => line.kinds.includes("hint") || line.kinds.includes("correction")).map((line) => line.speaker));
    expect([...hintSpeakers].sort()).toEqual([...new Set(CONTENT.map((item) => guideFor(item)))].sort()); // exactly the places' own animals
    for (const line of lines.filter((l) => l.kinds.includes("story") || l.kinds.includes("world") || l.kinds.includes("name"))) {
      if (line.speaker !== "newton") expect(line.text, line.text).not.toMatch(/Newton/); // no other voice names him as a companion
    }
    expect(hintVoiceFor()).toBe("narrator"); // no place known: the storyteller
  });

  it("accepts an explicit item list", () => {
    const sample = allNarrationLines([CONTENT[0]]);
    expect(sample.length).toBeGreaterThan(0);
    expect(sample.length).toBeLessThan(lines.length);
  });
});

// The pipeline guards. A change to content, story copy, hints or corrections that
// is not followed by `npm run narration:build` fails here, so the sprite can never
// silently lack a line the app can say.
describe("narration pipeline outputs", () => {
  const lines = allNarrationLines();
  const manifestIds = new Set(Object.keys(readJson<Record<string, [number, number]>>("public/audio/narration.json"))); // the lines the sprite holds
  const worldOnly = (line: (typeof lines)[number]) => line.kinds.length === 1 && line.kinds[0] === "world"; // a line only the World says
  // The World's lines are rendered as one batch by the GPU narration build (npm run narration:build). Until that
  // batch is in the sprite, they play in the device voice (audio/narration.ts speakText falls back); once any one
  // of them is in the sprite, every one of them must be, so a partial render still fails here.
  const worldRendered = lines.some((line) => worldOnly(line) && manifestIds.has(line.id)); // has the World batch been rendered
  // The no-companion re-voicing (2026-12-10) is one more batch for the GPU build: every hint and correction now in
  // the voice of the place's own animal, every line the human narrator now tells (the prologue, the land moments,
  // the welcome, the World map hello), and the World lines whose words or voice changed with it (the being-painted
  // line, the Jungle's signposts in Beaker's voice, Newton's hello at Clean-Up Creek). Until that render runs, these
  // play in the device voice; the guide's asks, praise and nudges and its story moments must still be in the sprite.
  // World lines are exempt only where this change re-voiced them: the being-painted line, Newton's hello, and the
  // Jungle's signposts now in Beaker's voice (the Jungle's host). Every other World line must stay in the sprite.
  const revoicedWorld = (line: (typeof lines)[number]) =>
    line.text === "This land is still being painted!" || line.speaker === "newton" || line.speaker === "beaker";
  const revoiced = (line: (typeof lines)[number]) =>
    line.speaker === "narrator" ||
    line.kinds.every((k) => k === "hint" || k === "correction") ||
    (worldOnly(line) && revoicedWorld(line));
  const revoiceRendered = lines.some((line) => line.speaker === "narrator" && manifestIds.has(line.id)); // has the re-voice batch been rendered
  // The rename (2026-12-26: Mathlings became Wonderlings) is one more batch for the GPU build: every line that says
  // the new name (the four "This way to Wonderlings Jungle" signposts in Bluebell's, Dash's, Dottie's and Shelly's
  // voices, and the narrator's prologue, already exempt above). Their old "Mathlings" clips left the manifest with the
  // old text. Until the render runs, these play in the device voice; once any one of them is in the sprite, every one
  // of them must be, so a partial render still fails here.
  const renamed = (line: (typeof lines)[number]) => /\bWonderlings?\b/.test(line.text);
  const renameRendered = lines.some((line) => renamed(line) && manifestIds.has(line.id)); // has the rename batch been rendered
  // Lines new on 2026-12-10 and waiting for the next GPU render (npm run narration:build): Seesaw River's asks and
  // praise (true-or-false equations, a box on either side, stones already on the pan) and Banana Grove's one more,
  // one less. Until it runs they play in the device voice, a known gap (docs/curriculum/land-alignment.md). They are
  // listed one by one in scripts/narration/pending.json, so a partial render cannot hide a line it skipped: a listed
  // line that the sprite now holds must leave the list, and a line not listed must be in the sprite.
  const pending = readJson<{ lines: { id: string; text: string }[] }>("scripts/narration/pending.json").lines;
  const pendingIds = new Set(pending.map((line) => line.id));
  const sprited = lines.filter(
    (line) =>
      (worldRendered || !worldOnly(line)) &&
      (revoiceRendered || !revoiced(line)) &&
      (renameRendered || !renamed(line)) &&
      !pendingIds.has(line.id),
  ); // the lines the sprite must hold now

  it("scripts/narration/pending.json lists only current Seesaw River and Banana Grove asks and praise the sprite lacks", () => {
    const byId = new Map(lines.map((line) => [line.id, line]));
    for (const entry of pending) {
      const line = byId.get(entry.id);
      expect(line, `${entry.text}: no longer said; remove it from pending.json`).toBeDefined();
      if (!line) continue;
      expect(line.text, entry.id).toBe(entry.text);
      expect(manifestIds.has(entry.id), `${entry.text}: rendered now; remove it from pending.json`).toBe(false);
      expect(line.kinds.every((k) => k === "ask" || k === "praise"), entry.text).toBe(true);
      expect(["pixel", "beaker"], entry.text).toContain(line.speaker); // Seesaw River's Pixel, Banana Grove's Beaker
    }
    expect(new Set(pending.map((line) => line.id)).size).toBe(pending.length);
  });

  it("the rename batch is only the Wonderlings signposts and the narrator's prologue", () => {
    const batch = lines.filter(renamed);
    expect(batch.filter((line) => line.speaker !== "narrator").map((line) => [line.speaker, line.text]).sort()).toEqual(
      ["bluebell", "dash", "dottie", "shelly"].map((speaker) => [speaker, "This way to Wonderlings Jungle, for math!"]),
    ); // the only non-narrator lines the rename touched
    expect(batch.filter((line) => line.speaker === "narrator").every((line) => line.kinds.every((k) => k === "story"))).toBe(true);
    expect(batch).toHaveLength(9); // 4 signposts + 5 prologue variants
  });

  it("scripts/narration/lines.json is the current line list", () => {
    const written = readJson<{ lines: unknown }>("scripts/narration/lines.json");
    expect(written.lines).toEqual(lines);
  });

  it("public/audio/narration.json has a clip for every line the app can say", () => {
    const manifest = readJson<Record<string, [number, number]>>("public/audio/narration.json");
    const missing = sprited.filter((line) => !Object.hasOwn(manifest, line.id)); // every line the sprite must hold
    expect(
      missing.map((line) => line.text),
      `${missing.length} lines missing from the sprite manifest; run npm run narration:build`,
    ).toEqual([]);
  });

  it("every manifest entry is a real clip: starts inside the file, has a length, and does not overlap the next", () => {
    const manifest = readJson<Record<string, [number, number]>>("public/audio/narration.json");
    const clips = Object.values(manifest).sort((a, b) => a[0] - b[0]);
    expect(clips.length).toBeGreaterThanOrEqual(sprited.length); // at least one clip per line it must hold
    for (let i = 0; i < clips.length; i++) {
      const [start, duration] = clips[i];
      expect(start).toBeGreaterThanOrEqual(0);
      expect(duration).toBeGreaterThan(0);
      if (i + 1 < clips.length) expect(start + duration).toBeLessThanOrEqual(clips[i + 1][0]);
    }
  });

  it("the manifest holds no clip for text the app no longer says", () => {
    const manifest = readJson<Record<string, [number, number]>>("public/audio/narration.json");
    const known = new Set(lines.map((line) => line.id));
    expect(Object.keys(manifest).filter((id) => !known.has(id))).toEqual([]);
  });
});
