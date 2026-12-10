/**
 * Writes the effects' two generated tables (docs/plans/specs/audio-music-sfx.md section 1.6 and 1.7):
 *
 *   audio/sfx/stings.ts  every guide's and host's sting, from its sound word (story/lands.ts, or
 *                        audio/sfx/soundWords.ts for the animals who guide no place), its land's palette and its reader's
 *                        pitch (scripts/narration/voice-credits.json target_hz), by audio/sfx/stingRules.ts
 *   audio/sfx/levels.ts  every land's level trim for each synthesized effect (snap: one per count-scale degree)
 *
 * Every level is measured, not guessed: each sting and effect is rendered at 48 kHz by the reference renderer and
 * its K-weighted momentary maximum (BS.1770) is moved to 1.5 LU under its ceiling (spec 1.7). Levels are linear in
 * gain, so one pass lands exactly; running it again changes nothing.
 *
 * Run:  npx tsx scripts/sfx/make-stings.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LANDS } from "../../story/lands";
import { JUNGLE_IDS, NATIVE_IDS } from "../../game/characters/types";
import { SOUND_LANDS, type SfxEvent, type SoundLandId } from "../../audio/soundIds";
import { SFX_PALETTES } from "../../audio/sfx/palettes";
import { stingShape } from "../../audio/sfx/stingRules";
import { EXTRA_SOUND_WORDS } from "../../audio/sfx/soundWords";
import { AIM_UNDER_CEILING_DB, SFX_CEILING_LUFS, sfxFor, stingLayers, TOP_LOWPASS_HZ, VARIANT_DB } from "../../audio/sfx/recipes";
import { renderRecipe } from "../../audio/sfx/render";
import { momentaryMaxLufs } from "../../audio/sfx/loudness";
import { LEVELS, type LandLevels } from "../../audio/sfx/levels";
import type { Sting } from "../../audio/sfx/stings";
import type { Recipe } from "../../audio/sfx/types";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const RATE = 48000;

const measure = (recipe: Recipe): number => momentaryMaxLufs(renderRecipe(recipe, RATE), RATE);
const round2 = (x: number): number => Math.round(x * 100) / 100;

/** Every guide's sound word and land: the places' guides, then any animal with no place yet (audio/sfx/soundWords.ts). */
function soundWords(): Map<string, { land: SoundLandId; word: string }> {
  const out = new Map<string, { land: SoundLandId; word: string }>();
  for (const land of LANDS) for (const place of land.places) out.set(place.guide.cast, { land: land.id as SoundLandId, word: place.guide.sound });
  for (const [cast, word] of Object.entries(EXTRA_SOUND_WORDS)) if (!out.has(cast)) out.set(cast, { land: "jungle", word });
  return out;
}

function makeStings(): Record<string, Sting> {
  const credits = JSON.parse(readFileSync(join(ROOT, "scripts/narration/voice-credits.json"), "utf8")) as Record<string, { target_hz: number }>;
  const words = soundWords();
  const aim = SFX_CEILING_LUFS.guide - AIM_UNDER_CEILING_DB;
  const stings: Record<string, Sting> = {};
  for (const cast of [...JUNGLE_IDS, ...NATIVE_IDS]) {
    const entry = words.get(cast);
    if (!entry) throw new Error(`make-stings: ${cast} has no sound word`);
    const hz = credits[cast]?.target_hz;
    if (!hz) throw new Error(`make-stings: ${cast} has no target_hz in voice-credits.json`);
    const shape = stingShape(entry.word, SFX_PALETTES[entry.land], hz);
    const draft: Sting = { land: entry.land, word: entry.word, ...shape, gainDb: 0 };
    const loudness = measure({ event: "guide", layers: stingLayers(draft), lengthSec: 0.75, lowpassHz: TOP_LOWPASS_HZ, pan: 0 });
    stings[cast] = { ...draft, gainDb: round2(aim - loudness) };
  }
  return stings;
}

type Mutable = { -readonly [K in keyof LandLevels]: LandLevels[K] extends readonly number[] ? number[] : number };
const PER_VARIANT = ["tap", "pickup", "return"] as const;
const SINGLE = ["page", "travel", "correct", "tryAgain"] as const;

function makeLevels(): Record<SoundLandId, LandLevels> {
  const out = {} as Record<SoundLandId, LandLevels>;
  for (const land of SOUND_LANDS) {
    const current = LEVELS[land];
    const next: Mutable = { ...current, tap: [...current.tap], pickup: [...current.pickup], return: [...current.return], snap: [...current.snap] };
    const recipe = (event: SfxEvent, variant: 0 | 1 | 2, count?: number) => {
      const r = sfxFor(event, { land, calm: false, variant, count });
      if (!r) throw new Error(`make-stings: ${land}/${event} made no recipe`);
      return r;
    };
    for (const event of SINGLE) next[event] = round2(current[event] + SFX_CEILING_LUFS[event] - AIM_UNDER_CEILING_DB - measure(recipe(event, 0)));
    // Each variant moves its filter a step, which changes loudness by up to 3 LU: each is measured on its own, then
    // keeps its +-1 dB (VARIANT_DB) on top.
    for (const event of PER_VARIANT) {
      for (const v of [0, 1, 2] as const) {
        next[event][v] = round2(current[event][v] + SFX_CEILING_LUFS[event] - AIM_UNDER_CEILING_DB + VARIANT_DB[v] - measure(recipe(event, v)));
      }
    }
    for (let degree = 0; degree < 10; degree += 1) {
      next.snap[degree] = round2(current.snap[degree] + SFX_CEILING_LUFS.snap - AIM_UNDER_CEILING_DB - measure(recipe("snap", 0, degree + 1)));
    }
    out[land] = next;
  }
  return out;
}

const HEADER = "// Generated by scripts/sfx/make-stings.ts. Do not edit by hand: run `npx tsx scripts/sfx/make-stings.ts`.\n";

function writeStings(stings: Record<string, Sting>): void {
  const rows = Object.entries(stings).map(([cast, s]) => {
    const notes = s.notes.map((n) => `{ midi: ${n.midi}, at: ${n.at}, dur: ${n.dur}${n.glideTo !== undefined ? `, glideTo: ${n.glideTo}` : ""} }`).join(", ");
    return `  ${cast}: { land: "${s.land}", word: ${JSON.stringify(s.word)}, timbre: "${s.timbre}", sweep: ${s.sweep}, gainDb: ${s.gainDb}, notes: [${notes}] },`;
  });
  const text = `${HEADER}// Every guide's and host's sting (stingRules.ts), its level measured to peak 1.5 LU under -28 LUFS (momentary).
import type { SoundLandId } from "../soundIds";
import type { StingNote } from "./stingRules";
import type { TimbreId } from "./types";

export interface Sting {
  land: SoundLandId; // the guide's own land (its palette and scale)
  word: string; // the sound word it is made from
  timbre: TimbreId;
  notes: readonly StingNote[];
  sweep: boolean;
  gainDb: number; // measured so the sting peaks 1.5 LU under -28 LUFS
}

export const STINGS: Readonly<Record<string, Sting>> = {
${rows.join("\n")}
};
`;
  writeFileSync(join(ROOT, "audio/sfx/stings.ts"), text);
}

function writeLevels(levels: Record<SoundLandId, LandLevels>): void {
  const rows = SOUND_LANDS.map((land) => {
    const l = levels[land];
    const list = (xs: readonly number[]) => `[${xs.join(", ")}]`;
    return `  ${land}: { tap: ${list(l.tap)}, page: ${l.page}, travel: ${l.travel}, pickup: ${list(l.pickup)}, return: ${list(l.return)}, correct: ${l.correct}, tryAgain: ${l.tryAgain}, snap: ${list(l.snap)} },`;
  });
  const text = `${HEADER}// Each effect's level trim (dB), measured so it peaks 1.5 LU under its ceiling (K-weighted momentary maximum).
import type { SoundLandId } from "../soundIds";

export interface LandLevels {
  tap: readonly number[]; // per variant 0-2 (each variant's filter is a step higher or lower)
  page: number;
  travel: number;
  pickup: readonly number[]; // per variant
  return: readonly number[]; // per variant
  correct: number;
  tryAgain: number;
  snap: readonly number[]; // per count-scale degree 0-9, so every count is equally loud
}

export const LEVELS: Readonly<Record<SoundLandId, LandLevels>> = {
${rows.join("\n")}
};
`;
  writeFileSync(join(ROOT, "audio/sfx/levels.ts"), text);
}

const stings = makeStings();
const levels = makeLevels();
writeStings(stings);
writeLevels(levels);
console.log(`make-stings: ${Object.keys(stings).length} stings, ${SOUND_LANDS.length} lands of levels written.`);
