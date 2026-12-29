import { describe, it, expect } from "vitest";
import type { Activity } from "../core/types";
import { hintsFor } from "./hintLibrary";

const STEPS = ["nudge", "strategy", "narrowed", "worked"] as const;

/** One representative activity of each of the union variants. */
const samples: Record<Activity["type"], Activity> = {
  pattern_strip: {
    id: "ps-1",
    skills: ["patterns.extend_create"],
    cpa: "concrete",
    promptAudio: "a",
    type: "pattern_strip",
    mode: "extend",
    unit: ["feather", "berry"],
    shown: ["feather", "berry", "feather", "berry"],
    answer: ["feather", "berry"],
  },
  sort_bins: {
    id: "sb-1",
    skills: ["data.sort_classify"],
    cpa: "concrete",
    promptAudio: "a",
    type: "sort_bins",
    mode: "sort",
    items: ["mango", "berry", "mango"],
    bins: ["mango", "berry"],
  },
  ten_frame_build: {
    id: "tf-1",
    skills: ["count-10"],
    cpa: "pictorial",
    promptAudio: "a",
    type: "ten_frame_build",
    target: 7,
    frames: 1,
  },
  number_line_jump: {
    id: "nl-1",
    skills: ["count-on"],
    cpa: "pictorial",
    promptAudio: "a",
    type: "number_line_jump",
    start: 3,
    target: 8,
  },
  number_path: {
    id: "np-1",
    skills: ["number_sense.count_120"],
    cpa: "concrete",
    promptAudio: "a",
    type: "number_path",
    start: 98,
    target: 102,
    step: 1,
  },
  make_ten: {
    id: "mt-1",
    skills: ["make-ten"],
    cpa: "pictorial",
    promptAudio: "a",
    type: "make_ten",
    addend: 6,
  },
  base_ten_compose: {
    id: "bt-1",
    skills: ["place-value"],
    cpa: "pictorial",
    promptAudio: "a",
    type: "base_ten_compose",
    value: 24,
  },
  balance_equation: {
    id: "bl-1",
    skills: ["equality"],
    cpa: "abstract",
    promptAudio: "a",
    type: "balance_equation",
    left: { left: 2, op: "+", right: 3 },
    right: 5,
    missing: "right",
  },
  compare_quantity: {
    id: "cq-1",
    skills: ["compare"],
    cpa: "pictorial",
    promptAudio: "a",
    type: "compare_quantity",
    a: 4,
    b: 7,
  },
  fact_recall: {
    id: "fr-1",
    skills: ["add-facts"],
    cpa: "abstract",
    promptAudio: "a",
    type: "fact_recall",
    fact: [5, "+", 3],
  },
  bar_model: {
    id: "bm-1",
    skills: ["story-problems"],
    cpa: "concrete",
    promptAudio: "a",
    type: "bar_model",
    parts: [5, 3],
    action: "join",
    unknown: "change",
  },
  add_three: {
    id: "a3-1",
    skills: ["add-three"],
    cpa: "concrete",
    promptAudio: "a",
    type: "add_three",
    addends: [7, 5, 3],
  },
  number_bond: {
    id: "nb-1",
    skills: ["number-bonds"],
    cpa: "concrete",
    promptAudio: "a",
    type: "number_bond",
    whole: 7,
    parts: [3, 4],
    missing: "part",
  },
  quick_look: {
    id: "ql-1",
    skills: ["subitize"],
    cpa: "concrete",
    promptAudio: "a",
    type: "quick_look",
    count: 5,
    arrangement: "dice",
    groups: [4, 1],
  },
  clock_time: {
    id: "ck-1",
    skills: ["time.hour_half"],
    cpa: "concrete",
    promptAudio: "a",
    type: "clock_time",
    hour: 3,
    minute: 30,
    mode: "read",
  },
  shape_forge: {
    id: "sf-1",
    skills: ["geometry.attributes"],
    cpa: "concrete",
    promptAudio: "a",
    type: "shape_forge",
    mode: "sides",
    shapes: ["triangle"],
    target: 3,
  },
  array_grid: {
    id: "ag-1",
    skills: ["multiplication.arrays"],
    cpa: "concrete",
    promptAudio: "a",
    type: "array_grid",
    rows: 3,
    cols: 4,
    mode: "array",
  },
  fraction_bar: {
    id: "fb-1",
    skills: ["fractions.unit"],
    cpa: "concrete",
    promptAudio: "a",
    type: "fraction_bar",
    mode: "build",
    numerator: 1,
    denominator: 4,
  },
  coin_tray: {
    id: "ct-1",
    skills: ["money.coins"],
    cpa: "concrete",
    promptAudio: "a",
    type: "coin_tray",
    targetCents: 35,
    mode: "make",
  },
  coordinate_grid: {
    id: "cg-1",
    skills: ["data.line_plot"],
    cpa: "bridge",
    promptAudio: "a",
    type: "coordinate_grid",
    mode: "plot",
    gridMax: 10,
    targetX: 2,
    targetY: 5,
  },
  rhyme_match: {
    id: "rm-1",
    skills: ["reading.pa.rhyme"],
    cpa: "concrete",
    promptAudio: "a",
    type: "rhyme_match",
    mode: "rhyme",
    cue: "cat",
    choices: [{ id: "hat", label: "hat" }, { id: "sun", label: "sun" }],
    answerId: "hat",
  },
  syllable_drum: {
    id: "sd-1",
    skills: ["reading.pa.syllable"],
    cpa: "concrete",
    promptAudio: "a",
    type: "syllable_drum",
    mode: "clap",
    word: "apple",
    syllables: ["ap", "ple"],
  },
  sound_sort: {
    id: "ss-1",
    skills: ["reading.pa.initial"],
    cpa: "concrete",
    promptAudio: "a",
    type: "sound_sort",
    mode: "initial",
    bins: ["/m/", "/s/"],
    items: [{ id: "1", word: "map", bin: "/m/" }, { id: "2", word: "sun", bin: "/s/" }],
  },
  sound_boxes: {
    id: "sbox-1",
    skills: ["reading.pa.segment"],
    cpa: "concrete",
    promptAudio: "a",
    type: "sound_boxes",
    word: "cat",
    phonemes: ["c", "a", "t"],
    boxCount: 3,
  },
  word_build: {
    id: "wb-1",
    skills: ["reading.phon.cvc_build"],
    cpa: "concrete",
    promptAudio: "a",
    type: "word_build",
    mode: "cvc",
    targetWord: "cat",
    tiles: ["c", "a", "t", "s"],
  },
  sentence_build: {
    id: "sb2-1",
    skills: ["reading.text.sentences"],
    cpa: "concrete",
    promptAudio: "a",
    type: "sentence_build",
    mode: "build",
    tokens: ["naps.", "The", "cat"],
    answerTokens: ["The", "cat", "naps."],
  },
  science_lab: {
    id: "sl-1",
    skills: ["science.life.needs"],
    cpa: "concrete",
    promptAudio: "a",
    type: "science_lab",
    sim: "plant_needs",
    controlLabel: "Water fern",
    options: [{ id: "a", label: "Water", effect: "Grows" }, { id: "b", label: "Dry", effect: "Wilts" }],
    targetOptionId: "a",
    predictQuestion: "What helps?",
    observeFact: "Plants need water.",
    explainOptions: [{ id: "e1", label: "Water helps" }, { id: "e2", label: "No water" }],
    explainAnswerId: "e1",
  },
  science_sort: {
    id: "scs-1",
    skills: ["science.life.habitats"],
    cpa: "concrete",
    promptAudio: "a",
    type: "science_sort",
    domain: "habitats",
    bins: ["Pond", "Desert"],
    items: [{ id: "1", label: "Frog", bin: "Pond" }, { id: "2", label: "Camel", bin: "Desert" }],
  },
};

describe("hintsFor", () => {
  for (const [type, activity] of Object.entries(samples) as [
    Activity["type"],
    Activity,
  ][]) {
    describe(type, () => {
      const hints = hintsFor(activity);

      it("returns all 4 ladder rungs", () => {
        for (const step of STEPS) {
          expect(hints[step]).toBeDefined();
          expect(hints[step].step).toBe(step);
        }
      });

      it("every rung has non-empty speech, caption, icon (pre-reader)", () => {
        for (const step of STEPS) {
          expect(hints[step].speech.length).toBeGreaterThan(0);
          expect(hints[step].caption.length).toBeGreaterThan(0);
          expect(hints[step].icon.length).toBeGreaterThan(0);
        }
      });

      it("only the worked rung carries a workedExample", () => {
        expect(hints.nudge.workedExample).toBeUndefined();
        expect(hints.strategy.workedExample).toBeUndefined();
        expect(hints.narrowed.workedExample).toBeUndefined();
        expect(hints.worked.workedExample).toBeDefined();
        expect(hints.worked.workedExample!.steps.length).toBeGreaterThan(0);
        for (const s of hints.worked.workedExample!.steps) {
          expect(s.length).toBeGreaterThan(0);
        }
      });
    });
  }

  it("nudge/strategy do not leak the bare numeric answer", () => {
    // ten_frame_build target 7 — early rungs must not just say "7".
    const hints = hintsFor(samples.ten_frame_build);
    expect(hints.nudge.caption.trim()).not.toBe("7");
    expect(hints.strategy.caption.trim()).not.toBe("7");
    // make_ten addend 6 -> answer is the complement 4; the strategy names the
    // method, not the answer.
    const mt = hintsFor(samples.make_ten);
    expect(mt.nudge.caption.trim()).not.toBe("4");
    expect(mt.strategy.caption.trim()).not.toBe("4");
  });

  it("narrowed may carry a highlight", () => {
    const tf = hintsFor(samples.ten_frame_build);
    expect(tf.narrowed.highlight).toBeDefined();
    expect(tf.narrowed.highlight!.kind).toBe("pulse-cells");
    const nl = hintsFor(samples.number_line_jump);
    expect(nl.narrowed.highlight).toBeDefined();
    expect(nl.narrowed.highlight!.kind).toBe("pulse-ticks");
  });
});

describe("the narrowed rung scaffolds without stating the answer", () => {
  it("make ten does not name how many more", async () => {
    const { CONTENT } = await import("./index");
    for (const a of CONTENT) {
      if (a.type !== "make_ten") continue;
      const h = hintsFor(a).narrowed;
      expect(`${h.speech} ${h.caption}`).not.toMatch(new RegExp(`\b${10 - a.addend}\b`));
    }
  });

  it("base ten does not spell out the sticks and singles", async () => {
    const { CONTENT } = await import("./index");
    for (const a of CONTENT) {
      if (a.type !== "base_ten_compose") continue;
      const h = hintsFor(a).narrowed;
      expect(`${h.speech} ${h.caption}`).not.toMatch(/\d+ long stick|\d+ single|\d+ tens? and/);
    }
  });

  it("an addition fact with a zero gets a worked example that has something to show", () => {
    const steps = hintsFor({ id: "f", skills: ["fluency.add_within_20"], cpa: "abstract", promptAudio: "a", type: "fact_recall", fact: [0, "+", 5] } as Activity).worked.workedExample!.steps;
    expect(steps.join(" ")).not.toMatch(/: \./);
    expect(steps.join(" ")).toContain("zero changes nothing");
  });
});
