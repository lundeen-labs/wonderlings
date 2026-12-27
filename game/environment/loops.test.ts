// Tests for game/environment/loops.ts: a painting gets a loop only when both its files ship.
import { existsSync } from "node:fs"; // to check the shipped files
import { resolve } from "node:path"; // to build their paths
import { describe, expect, it } from "vitest"; // the test runner
import { LOOPED_PAINTINGS, loopFor } from "./loops"; // the registry under test

const PUBLIC = resolve(__dirname, "../../public/sprites/jungle"); // where paintings and loops live

describe("painting loops", () => {
  it("every listed painting ships both encodings beside it", () => { // no listed loop is missing
    for (const stem of LOOPED_PAINTINGS) { // each painting with a loop
      expect(existsSync(resolve(PUBLIC, `${stem}.webp`)), `${stem}.webp`).toBe(true); // the painting itself
      expect(existsSync(resolve(PUBLIC, `${stem}.loop.webm`)), `${stem}.loop.webm`).toBe(true); // AV1
      expect(existsSync(resolve(PUBLIC, `${stem}.loop.mp4`)), `${stem}.loop.mp4`).toBe(true); // H.264
    }
  });

  it("names the loop files beside a listed painting, whatever the base path", () => { // the URL mapping
    for (const stem of LOOPED_PAINTINGS) { // each painting with a loop
      expect(loopFor(`/app/sprites/jungle/${stem}.webp`)).toEqual({ webm: `/app/sprites/jungle/${stem}.loop.webm`, mp4: `/app/sprites/jungle/${stem}.loop.mp4` }); // beside it
    }
  });

  it("gives no loop to a painting that does not ship one", () => { // the still painting stays
    expect(loopFor("/sprites/jungle/not_a_painting.webp")).toBeNull(); // nothing listed under that name
  });
});
