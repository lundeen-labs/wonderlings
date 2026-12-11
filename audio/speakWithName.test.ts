// Speaking a line with the child's name: the words before it, then the name, then the words after it;
// the clean line when there is no name; and giving way when other speech starts while it plays.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const calls: string[] = []; // what was said, in order
let generation = 0; // the fake stop counter

vi.mock("./narration", () => ({
  speakText: vi.fn(async (text: string) => { calls.push(`line:${text}`); generation += 1; }), // a new line raises the counter, like the real one
  narrationDurationMs: vi.fn(() => 10), // every clip lasts 10 ms
  speechGenerationNow: vi.fn(() => generation), // read the fake counter
}));
vi.mock("./nameClip", () => ({
  speakName: vi.fn(async (name: string) => { calls.push(`name:${name}`); return "device-voice"; }), // the name is said
}));

import { speakTextWithName } from "./speakWithName";
import { nameLinePieces, WELCOME_BACK } from "../profile/nameLines";

beforeEach(() => { calls.length = 0; generation = 0; vi.useFakeTimers(); }); // a clean slate and a controllable clock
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

describe("nameLinePieces", () => {
  it("lists the words around the name and the line without it, never the name", () => {
    expect(nameLinePieces()).toEqual([
      { text: "Welcome back,", speaker: "narrator" }, // before the name, in the narrator's voice
      { text: "Welcome back!", speaker: "narrator" }, // the line for a child with no name
    ]);
  });
});
