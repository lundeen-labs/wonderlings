import { describe, it, expect } from "vitest";
import type { Activity } from "../core/types";
import {
  burst,
  createEmitter,
  stepEmitter,
  LAND_PUFF,
  CELEBRATION,
  MAX_PARTICLES,
  CONFETTI,
  BIG_CELEBRATION,
} from "./particles";
import { pieceLabel, praiseFor, skinFor, storyFor } from "./story";
import { CONTENT } from "../content/index";
import { boardThemeFor } from "./guides";
import { PALETTE } from "./palette";

const base = { id: "x", skills: [], cpa: "concrete" as const, promptAudio: "a" };

describe("particles", () => {
  it("bursts the requested count at the origin and is deterministic for a seed", () => {
    const a = createEmitter(3);
    const b = createEmitter(3);
    burst(a, 10, 20, LAND_PUFF);
    burst(b, 10, 20, LAND_PUFF);
    expect(a.particles).toHaveLength(LAND_PUFF.count);
    expect(a.particles).toEqual(b.particles);
    for (const p of a.particles) expect(p).toMatchObject({ x: 10, y: 20 });
  });

  it("particles move, fall under gravity, fade out and are culled when their life ends", () => {
    const e = createEmitter(1);
    burst(e, 0, 0, { ...LAND_PUFF, count: 1, angle: 0, spread: 0, speed: [100, 100], life: [100, 100] });
    stepEmitter(e, 20);
    const p = e.particles[0];
    expect(p.x).toBeGreaterThan(0);
    expect(p.vy).toBeGreaterThan(0); // gravity pulls down
    expect(p.life).toBe(80);
    expect(stepEmitter(e, 100)).toBe(0);
    expect(e.particles).toHaveLength(0);
  });

  it("never exceeds the particle cap, however many bursts land at once", () => {
    const e = createEmitter(9);
    for (let i = 0; i < 10; i++) burst(e, 0, 0, CELEBRATION);
    expect(e.particles.length).toBe(MAX_PARTICLES);
  });

  it("confetti uses only jungle palette colours (no red/green meaning)", () => {
    const palette = new Set<string>(Object.values(PALETTE));
    expect(CONFETTI.every((c) => palette.has(c))).toBe(true);
    expect(CONFETTI).not.toContain("#FF0000");
    expect(CONFETTI).not.toContain("#00FF00");
  });

  it("confetti mixes paper strips, stars and dots, and every particle carries a spin", () => {
    const e = createEmitter(5);
    burst(e, 0, 0, CELEBRATION);
    const shapes = new Set(e.particles.map((p) => p.shape));
    expect(shapes).toEqual(new Set(["strip", "star", "dot"]));
    for (const p of e.particles) expect(Number.isFinite(p.spin)).toBe(true);
  });

  it("a landing throws sparkles, and the mastered-skill burst is bigger than the everyday one", () => {
    const e = createEmitter(2);
    burst(e, 0, 0, LAND_PUFF);
    expect(e.particles.every((p) => p.shape === "sparkle")).toBe(true);
    expect(BIG_CELEBRATION.count).toBeGreaterThan(CELEBRATION.count);
  });
});

describe("story framing + process praise", () => {
  const tf: Activity = { ...base, type: "ten_frame_build", target: 7, frames: 1 };
  const one: Activity = { ...base, type: "ten_frame_build", target: 1, frames: 1 };
  const mt: Activity = { ...base, type: "make_ten", addend: 4 };
  const nl: Activity = { ...base, type: "number_line_jump", start: 2, target: 6 };
  const bt: Activity = { ...base, type: "base_ten_compose", value: 34 };
  const bal: Activity = { ...base, type: "balance_equation", left: { op: "+", left: 3, right: 4 }, right: 7, missing: "right" };
  const fr: Activity = { ...base, type: "fact_recall", fact: [8, "-", 3] };
  const cq: Activity = { ...base, type: "compare_quantity", a: 3, b: 5 };

  const teen: Activity = { ...base, type: "ten_frame_build", target: 14, frames: 2 };

  it("frames every activity kind as a favour in its guide's voice, carrying the exact numbers", () => {
    // Beaker the Monkey, Banana Grove: excited
    expect(storyFor(tf).ask).toBe("Ooh, bananas! Put 7 bananas in my basket!");
    expect(storyFor(one).ask).toBe("Ooh, bananas! Put 1 banana in my basket!");
    expect(storyFor(nl).ask).toBe("Ooh! I'm on vine 2. Swing 4 more! Where do I land?");
    const leap: Activity = { ...nl, start: 7, target: 13, step: 6, skills: ["fluency.add_within_20"] };
    expect(storyFor(leap).ask).toBe("Leap frog! I'm on lily pad 7. Leap 6 more! Where do I land?");
    const bed: Activity = { ...nl, start: 5, target: 4, step: -1 };
    expect(storyFor(bed).ask).toBe("5 little monkeys jumping on the bed! 1 fell off and bumped his head. Hop me back: how many are still jumping?");
    expect(storyFor(cq).ask).toContain("Which bunch has more");
    // Rhythm the Frog, Lily Pond: rhythmic
    expect(storyFor(mt).ask).toBe("Plip, plop! 4 coconuts are on my raft. Add more to fill it up to 10!");
    expect(storyFor(fr).ask).toBe("Ribbit, ribbit! What is 8 minus 3?");
    // Atlas the Gorilla, Tower Cliffs: supportive
    expect(storyFor(bt).ask).toBe("Let's build 34 together. Bamboo sticks are tens and nuts are ones.");
    expect(storyFor(teen).ask).toBe("Let's fill my crates with 14 nuts together. Ten nuts fill one crate.");
    // Pixel the Chameleon, Seesaw River: clever
    expect(storyFor(bal).ask).toBe("A puzzle for us! Put stones on the empty side until the seesaw is level.");
  });

  it("praises the process with the real numbers, opening with the guide's cheer on a first try", () => {
    expect(praiseFor(tf, true)).toBe("Wow! You put in 7 bananas, one at a time!");
    expect(praiseFor(teen, true)).toBe("Steady work! You filled the crates with 14 nuts, one at a time!");
    expect(praiseFor(mt, true)).toBe("Hop, hop, hooray! 4 and 6 make 10!");
    expect(praiseFor(bt, true)).toBe("Steady work! 3 tens and 4 ones make 34!");
    expect(praiseFor(bal, true)).toBe("Nice thinking! Both sides are 7. The seesaw is level!");
    expect(praiseFor(fr, true)).toBe("Hop, hop, hooray! 8 - 3 = 5!");
    expect(praiseFor(nl, false)).toBe("You kept trying! You swung me to 6, one vine at a time!");
    expect(praiseFor({ ...nl, start: 5, target: 4, step: -1 }, false)).toBe("You kept trying! 5 take away 1 leaves 4 monkeys on the bed!");
    for (const a of [tf, teen, mt, nl, bt, bal, fr, cq]) {
      for (const firstTry of [true, false]) {
        expect(praiseFor(a, firstTry)).not.toMatch(/smart|clever|genius|natural|brilliant|talented/i);
      }
    }
  });

  it("tells one more and one less as counting, on the vines, never as a take-away story", () => {
    const more: Activity = { ...base, type: "number_line_jump", start: 3, target: 4, step: 1, skills: ["number_sense.one_more_less"] };
    const less: Activity = { ...more, start: 6, target: 5, step: -1 };
    expect(storyFor(more).ask).toBe("Ooh! I'm on vine 3. Swing me to one more!");
    expect(storyFor(less).ask).toBe("Ooh! I'm on vine 6. Swing me to one less!");
    expect(storyFor(less, "pictorial").ask).toBe("Start at 6. Move the marker to one less!");
    expect(praiseFor(more, true)).toBe("Wow! One more than 3 is 4!");
    expect(praiseFor(less, false, "pictorial")).toBe("You kept trying! One less than 6 is 5!");
    expect(boardThemeFor(less)).toBe("vines"); // not the bed: monkeys falling off are taking from
    // Every Banana Grove counting item, at every tier: no take-from story (Hammock Hollow's idea).
    const counting = CONTENT.filter((item) => item.skills.some((s) => s.startsWith("number_sense.")));
    expect(counting.length).toBeGreaterThan(0);
    for (const item of counting) {
      for (const level of ["concrete", "pictorial", "abstract"] as const) {
        for (const line of [storyFor(item, level).ask, praiseFor(item, true, level), praiseFor(item, false, level)]) {
          expect(line, item.id).not.toMatch(/take away|fell off|taking/i);
        }
      }
    }
  });

  it("skins each scene kind as its jungle prop", () => {
    expect(skinFor(tf, "counter")).toBe("banana");
    expect(skinFor(teen, "counter")).toBe("nut");
    expect(skinFor(mt, "counter")).toBe("coconut");
    expect(skinFor(bt, "rod")).toBe("bamboo");
    expect(skinFor(bt, "unit")).toBe("nut");
    expect(skinFor(nl, "marker")).toBe("beaker");
    expect(skinFor({ ...nl, start: 7, target: 13, skills: ["fluency.add_within_20"] }, "marker")).toBe("frog");
    expect(skinFor(bal, "weight")).toBe("stone");
  });

  it("names every piece in its story's words, keeping what tells pieces apart", () => {
    expect(pieceLabel("counter 3", "counter", "banana")).toBe("banana 3");
    expect(pieceLabel("counter 3", "counter", "dot")).toBe("dot 3");
    expect(pieceLabel("ten rod 2", "rod", "bamboo")).toBe("bamboo stick of ten 2");
    expect(pieceLabel("ten rod (ten ones joined)", "rod", "bamboo")).toBe("bamboo stick of ten (ten nuts joined)");
    expect(pieceLabel("one cube 4 from a ten", "unit", "nut")).toBe("nut 4 from a bundle");
    expect(pieceLabel("marker", "marker", "frog")).toBe("Rhythm the frog");
    expect(pieceLabel("weight 5", "weight", "stone")).toBe("stone 5");
    // a label the builders did not word generically is left alone
    expect(pieceLabel("stone on the right 1", "weight", "stone")).toBe("stone on the right 1");
  });

  it("skins each scene kind as its plain mark at the pictorial tier", () => {
    expect(skinFor(tf, "counter", "pictorial")).toBe("dot");
    expect(skinFor(bal, "weight", "pictorial")).toBe("dot");
    expect(skinFor(bt, "rod", "pictorial")).toBe("stick");
    expect(skinFor(bt, "unit", "pictorial")).toBe("square");
    expect(skinFor(nl, "marker", "pictorial")).toBe("pin");
  });

  it("the ask follows the tier: story pieces, then plain marks, then the box in the sentence", () => {
    expect(storyFor(tf, "concrete").ask).toBe("Ooh, bananas! Put 7 bananas in my basket!");
    expect(storyFor(tf, "pictorial").ask).toBe("Let's draw it! Put 7 dots in the ten-frame.");
    expect(storyFor(one, "pictorial").ask).toContain("Put 1 dot in");
    expect(storyFor(mt, "pictorial").ask).toContain("4 dots are in the ten-frame");
    expect(storyFor(nl, "pictorial").ask).toContain("number line");
    expect(storyFor(bt, "pictorial").ask).toContain("sticks of ten");
    expect(storyFor(bal, "pictorial").ask).toContain("dots on the empty side");
    for (const a of [tf, mt, nl, bt, bal]) {
      expect(storyFor(a, "abstract").ask).toBe("Can you help me? What number goes in the box?");
    }
    // one presentation only: fact recall and compare ignore the tier
    expect(storyFor(fr, "abstract")).toEqual(storyFor(fr));
    expect(storyFor(cq, "pictorial")).toEqual(storyFor(cq));
  });

  it("praise follows the tier with the real numbers: marks when pictorial, the finished sentence when abstract", () => {
    expect(praiseFor(tf, true, "pictorial")).toBe("Wow! You put in 7 dots, one at a time!");
    expect(praiseFor(nl, false, "pictorial")).toBe("You kept trying! You hopped the marker to 6!");
    expect(praiseFor(mt, true, "pictorial")).toBe("Hop, hop, hooray! 4 and 6 make 10!");
    expect(praiseFor(tf, true, "abstract")).toBe("Wow! You found the missing number: 5 + 2 = 7!");
    expect(praiseFor(mt, true, "abstract")).toBe("Hop, hop, hooray! You found the missing number: 4 + 6 = 10!");
    expect(praiseFor(nl, true, "abstract")).toBe("Wow! You found the missing number: 2 + 4 = 6!");
    expect(praiseFor(bt, false, "abstract")).toBe("You kept trying! You found the missing number: 30 + 4 = 34!");
    expect(praiseFor(bal, true, "abstract")).toBe("Nice thinking! You found the missing number: 3 + 4 = 7!");
    expect(praiseFor(fr, true, "abstract")).toBe(praiseFor(fr, true));
    for (const level of ["pictorial", "abstract"] as const) {
      for (const a of [tf, mt, nl, bt, bal]) {
        expect(praiseFor(a, true, level)).not.toMatch(/smart|clever|genius|natural/i);
      }
    }
  });
});
