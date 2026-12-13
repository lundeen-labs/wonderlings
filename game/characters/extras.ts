/**
 * The extended sprite library: extra emotion, gesture and action sequences an animal may have shipped on top
 * of its core sequences (`SEQUENCE_FRAMES`). Each extra varies one core state (a welcome can be a big wave or a
 * bow; a first-try win a dance or a jump). The catalogue lives in `scripts/sprites/cast_extras.py`; packing
 * writes `public/sprites/<animal>/extras.json`, the list of extras that animal has in full, which this module
 * reads lazily, once per animal. An animal without the file (not painted yet) simply plays its core sequences.
 *
 * Variants rotate in a fixed order keyed on the state's pulse (every new entry of a state advances it), never
 * at random, so the same history always shows the same animation.
 */

import { useEffect, useState } from "react"; // the React hook that loads a manifest
import type { Sequence } from "./sprites"; // core sequence names (type only: no import cycle with sprites.ts)
import type { AnimalId } from "./types"; // animal ids

/** One shipped extra: its file-name stem, the core sequence it stands in for, and its frame count. */
export interface Extra {
  name: string; // file stem: frames are <name>_NN.webp
  of: Sequence; // the core sequence it varies
  frames: number; // how many frames it has
}

/** The sequence and frame count to play for a core state, after choosing among variants. */
export interface Pick {
  sequence: string; // a core sequence or an extra's name
  frames: number; // its frame count
}

/**
 * Keeps only well-formed rows of a manifest: a name, a core sequence `of` that exists, a positive whole frame
 * count, and a name that never shadows a core sequence. Input: the parsed JSON. Returns the valid extras in
 * file order; logs (does not throw) when a row is dropped, so a bad row never blanks the animal. `core` is the
 * core sequence table (`SEQUENCE_FRAMES`), passed in so this module never imports sprites.ts at runtime.
 */
export function parseManifest(raw: unknown, animal: string, core: Readonly<Record<string, number>>): Extra[] {
  if (!Array.isArray(raw)) {
    // not a list: the whole file is wrong
    console.error(`extras.json for ${animal} is not a list`); // say so loudly
    return []; // core sequences only
  }
  const out: Extra[] = []; // the valid rows
  for (const row of raw) {
    // each row
    const r = row as Partial<Extra>; // its fields, unchecked yet
    const ok =
      typeof r.name === "string" && // a name
      /^[a-z0-9_]+$/.test(r.name) && // safe in a file name
      !(r.name in core) && // never a core name
      typeof r.of === "string" && // a core state
      r.of in core && // that exists
      Number.isInteger(r.frames) && // a whole number of frames
      (r.frames as number) > 0; // at least one
    if (ok) out.push({ name: r.name as string, of: r.of as Sequence, frames: r.frames as number }); // keep it
    else console.error(`extras.json for ${animal}: dropped bad row ${JSON.stringify(row)}`); // report it
  }
  return out; // the usable extras
}

/**
 * The sequence to play for core state `state` on its `pulse`-th entry: the core sequence and every shipped
 * variant of it take turns in catalogue order. Input: the state, its core frame count, its pulse, the animal's
 * extras. Returns the
 * core sequence when the animal has no variant of this state.
 */
export function pickVariant(state: Sequence, coreFrames: number, pulse: number, extras: readonly Extra[]): Pick {
  const options: Pick[] = [{ sequence: state, frames: coreFrames }]; // the core sequence first
  for (const e of extras) if (e.of === state) options.push({ sequence: e.name, frames: e.frames }); // then its variants
  const i = ((Math.floor(pulse) % options.length) + options.length) % options.length; // a non-negative turn index
  return options[i]; // this turn's animation
}

/** The manifest URL for one animal. */
export function extrasUrl(animal: AnimalId): string {
  return `${import.meta.env.BASE_URL}sprites/${animal}/extras.json`; // beside the animal's frames
}

const cache = new Map<string, Promise<Extra[]>>(); // one load per animal per page

/**
 * Loads an animal's manifest once and caches the promise. A missing file (HTTP 404) means the animal has no
 * extras yet and resolves to []; any other failure is logged and also resolves to [], so the animal still
 * plays its core sequences.
 */
export function loadExtras(animal: AnimalId, core: Readonly<Record<string, number>>): Promise<Extra[]> {
  const hit = cache.get(animal); // already asked for
  if (hit) return hit; // reuse it
  const p = fetch(extrasUrl(animal)) // ask for the file
    .then(async (res) => {
      if (res.status === 404) return []; // not painted yet: core sequences only
      if (!res.ok) throw new Error(`HTTP ${res.status}`); // any other refusal is a real failure
      const ct = (res.headers?.get?.("content-type") ?? "").toLowerCase();
      if (ct.includes("text/html")) return []; // dev SPA HTML fallback for missing optional manifest
      return parseManifest(await res.json(), animal, core); // the valid rows
    })
    .catch((err: unknown) => {
      console.error(`could not load extras for ${animal}:`, err); // fail loudly in the console
      return [] as Extra[]; // and keep the animal playing
    });
  cache.set(animal, p); // remember it
  return p; // the pending list
}

/** Forgets every loaded manifest (tests reload between cases). */
export function clearExtrasCache(): void {
  cache.clear(); // drop every promise
}

/** React hook: the animal's shipped extras, [] until (or unless) its manifest arrives. */
export function useExtras(animal: AnimalId, core: Readonly<Record<string, number>>): readonly Extra[] {
  const [extras, setExtras] = useState<readonly Extra[]>([]); // none until loaded
  useEffect(() => {
    let live = true; // false once this animal is replaced or unmounted
    setExtras([]); // a new animal starts with none
    loadExtras(animal, core).then((e) => {
      if (live) setExtras(e); // only for the animal still shown
    });
    return () => {
      live = false; // ignore a late answer
    };
  }, [animal, core]);
  return extras; // the list
}

/** Every frame URL of an animal's extras, for preloading once its manifest is in. */
export function extraFrames(animal: AnimalId, extras: readonly Extra[], url: (a: AnimalId, seq: string, n: number) => string): string[] {
  const urls: string[] = []; // the list
  for (const e of extras) for (let n = 1; n <= e.frames; n++) urls.push(url(animal, e.name, n)); // every frame of every extra
  return urls; // all of them
}
