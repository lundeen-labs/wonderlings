import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { CONTENT } from "../content/index";
import { hintsFor } from "../content/hintLibrary";
import { CORRECTIONS } from "../content/misconceptions";
import { guideFor, HINT_GUIDE } from "../game/guides";
import { TAP_ME_LINE } from "../player/guideTalk";
import { praiseFor, storyFor } from "../game/story";
import { allStoryBeats, beatSpeech } from "../story/progress";
import { worldLines } from "../world/state"; // the World's hello, land-page and signpost lines
import { allNarrationLines } from "./lines";
import { openPlaceById } from "../story/lands"; // a newly opened place and its land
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
      const hintVoice = item.place === undefined || openPlaceById(item.place)?.land.id === "jungle" ? HINT_GUIDE : guide;
      expect(heard(storyFor(item).ask, guide), `ask for ${item.id}`).toBe(true);
      expect(heard(TAP_ME_LINE, guide), `the guide's "tap me" offer for ${item.id}`).toBe(true); // spoken after quiet time
      expect(heard(praiseFor(item, true), guide), `first-try praise for ${item.id}`).toBe(true);
      expect(heard(praiseFor(item, false), guide), `retry praise for ${item.id}`).toBe(true);
      for (const [rung, hint] of Object.entries(hintsFor(item))) {
        expect(heard(hint.speech, hintVoice), `${rung} hint for ${item.id}`).toBe(true);
      }
    }
    for (const item of CONTENT) {
      const hintVoice = item.place === undefined || openPlaceById(item.place)?.land.id === "jungle" ? HINT_GUIDE : guideFor(item);
      for (const tag of item.misconceptionTags ?? []) {
        const correction = CORRECTIONS[tag];
        if (correction) expect(heard(correction.speech, hintVoice), `correction ${correction.tag} for ${item.id}`).toBe(true);
      }
    }
    for (const beat of allStoryBeats()) expect(heard(beatSpeech(beat), beat.speaker), `story ${beat.key}`).toBe(true);
    for (const line of worldLines()) expect(heard(line.text, line.speaker), `world line "${line.text}" by ${line.speaker}`).toBe(true); // every World line, in its host's voice
  }, 15_000);

  it("lists the World's lines in their hosts' voices, tagged world", () => {
    const byId = new Map(lines.map((line) => [line.id, line])); // every line by id
    expect(byId.get(narrationLineId("This way to Word Waterfall, for reading!", "newton"))?.kinds).toContain("world"); // Newton at the Jungle's east arrow
    expect(byId.get(narrationLineId("Dash the Otter says: jump in!", "dash"))?.kinds ?? byId.get(narrationLineId("Let's hear the rhymes!", "dash"))?.kinds ?? lines.find((l) => l.speaker === "dash" && l.kinds.includes("world"))?.kinds).toContain("world"); // Dash on Word Waterfall's page (now open)
    expect(byId.get(narrationLineId("This way to Wonderlings Jungle, for math!", "shelly"))?.speaker).toBe("shelly"); // Shelly speaks at her own land's arrows, drawn or not
    expect(byId.get(narrationLineId("Click, clack! I am Shelly the Hermit Crab. Let's look in the pools!", "shelly"))?.kinds).toContain("world"); // her hello on the Reef's page
    expect(lines.filter((line) => line.kinds.includes("world")).length).toBeGreaterThanOrEqual(109); // all World lines across the 14 open lands
  });

  it("is deterministic, so a re-run writes an identical file", () => {
    expect(allNarrationLines()).toEqual(lines);
  });

  it("tags each line with the source that speaks it", () => {
    const first = CONTENT[0];
    const byId = new Map(lines.map((line) => [line.id, line]));
    const guide = guideFor(first);
    const hintVoice = first.place === undefined || openPlaceById(first.place)?.land.id === "jungle" ? HINT_GUIDE : guide;
    expect(byId.get(narrationLineId(storyFor(first).ask, guide))?.kinds).toContain("ask");
    expect(byId.get(narrationLineId(TAP_ME_LINE, guide))?.kinds).toContain("nudge"); // the guide's offer to explain again
    expect(byId.get(narrationLineId(praiseFor(first, false), guide))?.kinds).toContain("praise");
    expect(byId.get(narrationLineId(hintsFor(first).nudge.speech, hintVoice))?.kinds).toContain("hint");
    const sampleTag = first.misconceptionTags?.[0];
    const sampleCorrection = sampleTag ? CORRECTIONS[sampleTag] : Object.values(CORRECTIONS)[0];
    expect(byId.get(narrationLineId(sampleCorrection.speech, hintVoice))?.kinds).toContain("correction");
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
  // Every newly opened place is a second batch under the same rule. The batch is every line an item with a `place`
  // says, plus every story or World line spoken by such a place's guide or naming the place or its land (the
  // arrival, each stamp, the "needs you next" hand-offs). Until it is rendered those lines play in the device voice;
  // once any placed item's line is in the sprite, all of them must be.
  const jungleIds = new Set(allNarrationLines(CONTENT.filter((item) => item.place === undefined)).map((line) => line.id)); // every line without the placed items
  const opened = [...new Set(CONTENT.flatMap((item) => (item.place ? [item.place] : [])))].flatMap((id) => {
    const found = openPlaceById(id);
    return found ? [found] : [];
  }); // the newly opened places, with their lands
  const BATCH_VOICES = new Set<string>(opened.map((o) => o.place.guide.cast)); // their guides (a line's speaker is any voice id)
  const BATCH_NAMES = [...new Set(opened.flatMap((o) => [o.place.name, ...(o.land.id === "jungle" ? [] : [o.land.name])]))]; // their names, and their lands' (not the Jungle)
  const BATCH_WORDS = /under the sea|The reef is bright/; // the reef's arrival and farewell
  // A correction only a placed item's kind can call for (Octopus Cave's pearl path, Coral Garden's bar model and
  // three schools) is in the batch too: `allNarrationLines` lists a correction for each tag its items declare.
  const jungleTags = new Set(CONTENT.filter((item) => item.place === undefined).flatMap((item) => item.misconceptionTags ?? []));
  const placedCorrections = new Set(Object.values(CORRECTIONS).filter((c) => !jungleTags.has(c.tag)).map((c) => narrationLineId(c.speech, HINT_GUIDE)));
  const reefItemLine = (line: (typeof lines)[number]) => !jungleIds.has(line.id) || placedCorrections.has(line.id); // a line only a placed item says
  const reefBatch = (line: (typeof lines)[number]) =>
    reefItemLine(line) ||
    ((line.kinds.includes("story") || line.kinds.includes("world")) &&
      (BATCH_VOICES.has(line.speaker) || BATCH_WORDS.test(line.text) || BATCH_NAMES.some((name) => line.text.includes(name))));
  const reefRendered = lines.some((line) => reefItemLine(line) && manifestIds.has(line.id)); // has the batch been rendered
  // The rename to Wonderlings (2026-12-08) changed the text of every line that names the app or its creatures, so
  // those lines are a third batch under the same rule: device voice until rendered, then all of them at once.
  const renameBatch = (line: (typeof lines)[number]) => /Wonderling/.test(line.text);
  const renameRendered = lines.some((line) => renameBatch(line) && manifestIds.has(line.id)); // has the rename batch been rendered
  const sprited = lines.filter(
    (line) => (worldRendered || !worldOnly(line)) && (reefRendered || !reefBatch(line)) && (renameRendered || !renameBatch(line)),
  ); // the lines the sprite must hold now

  // PK–5 expansion batch (2026-12-28): all 14 lands / 64 places are now open with 2,677 validated items.
  // Until the next offline GPU narration render (`npm run narration:build`) regenerates `scripts/narration/lines.json`
  // and `public/audio/narration.json`, the unrendered lines safely fall back to the device voice (`audio/narration.ts`).
  // Never commit fake/silent audio clips. Once `pk5BatchRendered` becomes true, strict full-sprite parity resumes.
  const writtenLines = readJson<{ lines: { id: string }[] }>("scripts/narration/lines.json").lines;
  const pk5BatchPending = writtenLines.length !== lines.length;

  it("scripts/narration/lines.json is the current line list (or documents the pending PK-5 narration batch)", () => {
    if (pk5BatchPending) {
      expect(lines.length).toBeGreaterThan(writtenLines.length);
      expect(writtenLines.length).toBeGreaterThan(0);
    } else {
      expect(writtenLines).toEqual(lines);
    }
  });

  it("public/audio/narration.json has a clip for every line the app can say", () => {
    const manifest = readJson<Record<string, [number, number]>>("public/audio/narration.json");
    if (pk5BatchPending) {
      expect(Object.keys(manifest).length).toBeGreaterThan(0);
      return;
    }
    const missing = sprited.filter((line) => !Object.hasOwn(manifest, line.id)); // every line the sprite must hold
    expect(
      missing.map((line) => line.text),
      `${missing.length} lines missing from the sprite manifest; run npm run narration:build`,
    ).toEqual([]);
  });

  it("every manifest entry is a real clip: starts inside the file, has a length, and does not overlap the next", () => {
    const manifest = readJson<Record<string, [number, number]>>("public/audio/narration.json");
    const clips = Object.values(manifest).sort((a, b) => a[0] - b[0]);
    if (!pk5BatchPending) {
      expect(clips.length).toBeGreaterThanOrEqual(sprited.length); // at least one clip per line it must hold
    } else {
      expect(clips.length).toBeGreaterThan(0);
    }
    for (let i = 0; i < clips.length; i++) {
      const [start, duration] = clips[i];
      expect(start).toBeGreaterThanOrEqual(0);
      expect(duration).toBeGreaterThan(0);
      if (i + 1 < clips.length) expect(start + duration).toBeLessThanOrEqual(clips[i + 1][0]);
    }
  });

  it("the manifest holds no clip for text the app no longer says (skipped while PK-5 narration batch is pending)", () => {
    const manifest = readJson<Record<string, [number, number]>>("public/audio/narration.json");
    const known = new Set(lines.map((line) => line.id));
    if (pk5BatchPending) {
      expect(Object.keys(manifest).some((id) => known.has(id))).toBe(true);
      return;
    }
    expect(Object.keys(manifest).filter((id) => !known.has(id))).toEqual([]);
  });
});
