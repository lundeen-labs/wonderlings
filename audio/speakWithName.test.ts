// Speaking a line with the child's name: the words before it, then the name, then the words after it;
// the clean line when there is no name; and giving way when other speech starts while it plays.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const calls: string[] = []; // what was said, in order
let generation = 0; // the fake stop counter

const replays: (() => void)[] = []; // each piece's replay, as narration would keep it after a blocked start
const holds = { taken: 0, released: 0 }; // the whole line's duck
vi.mock("./sound", () => ({
  holdVoice: () => {
    holds.taken += 1;
    return () => {
      holds.released += 1;
    };
  },
}));
vi.mock("./narration", () => ({
  speakText: vi.fn(async (text: string, _speaker: string, opts?: { replay?: () => void }) => { calls.push(`line:${text}`); generation += 1; if (opts?.replay) replays.push(opts.replay); }), // a new line raises the counter, like the real one
  narrationDurationMs: vi.fn(() => 10), // every clip lasts 10 ms
  speechGenerationNow: vi.fn(() => generation), // read the fake counter
}));
vi.mock("./nameClip", () => ({
  speakName: vi.fn(async (name: string) => { calls.push(`name:${name}`); return "device-voice"; }), // the name is said
}));

import { speakTextWithName } from "./speakWithName";
import { nameLinePieces, WELCOME_BACK } from "../profile/nameLines";

beforeEach(() => { calls.length = 0; generation = 0; replays.length = 0; holds.taken = 0; holds.released = 0; vi.useFakeTimers(); }); // a clean slate and a controllable clock
afterEach(() => { vi.useRealTimers(); }); // put the real clock back

describe("speakTextWithName", () => {
  it("says the words before the name, then the name, and skips a lone '!'", async () => {
    const done = speakTextWithName(WELCOME_BACK.template, "Mia", undefined, WELCOME_BACK.speaker); // start the line
    await vi.runAllTimersAsync(); // let the clip's length pass
    await done; // the whole line is over
    expect(calls).toEqual(["line:Welcome back,", "name:Mia"]); // "!" has no words, so it is not spoken
  });

  it("says the clean line, one clip, when there is no name", async () => {
    await speakTextWithName(WELCOME_BACK.template, null, undefined, WELCOME_BACK.speaker); // no name
    expect(calls).toEqual(["line:Welcome back!"]); // the slot and its comma are gone
  });

  it("gives way when other speech starts before the name", async () => {
    const done = speakTextWithName(WELCOME_BACK.template, "Mia", undefined, WELCOME_BACK.speaker); // start the line
    await Promise.resolve(); // the first words have started
    generation += 1; // something else starts speaking (a tap on a station)
    await vi.runAllTimersAsync(); // the wait ends
    await done; // the line gives up
    expect(calls).toEqual(["line:Welcome back,"]); // the name was never said over the new speech
  });
});

describe("speakTextWithName and the music", () => {
  it("holds one duck from the first word to the last, so the music never rises between the pieces", async () => {
    const done = speakTextWithName(WELCOME_BACK.template, "Mia", undefined, "newton");
    expect(holds).toEqual({ taken: 1, released: 0 });
    await vi.runAllTimersAsync();
    await done;
    expect(holds).toEqual({ taken: 1, released: 1 });
  });

  it("gives every piece the whole line's replay, so a line blocked before the first tap is said again with the name", async () => {
    const done = speakTextWithName(WELCOME_BACK.template, "Mia", undefined, "newton");
    await vi.runAllTimersAsync();
    await done;
    calls.length = 0;
    replays[0]();
    await vi.runAllTimersAsync();
    expect(calls).toEqual(["line:Welcome back,", "name:Mia"]); // the whole greeting, name included
  });
});

describe("nameLinePieces", () => {
  it("lists the words around the name and the line without it, never the name", () => {
    expect(nameLinePieces()).toEqual([
      { text: "Welcome back,", speaker: "narrator" }, // before the name, in the narrator's voice
      { text: "Welcome back!", speaker: "narrator" }, // the line for a child with no name
    ]);
  });
});
