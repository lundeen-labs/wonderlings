import type { Activity, HintStep, HintHighlight, TreetopPiece } from "../core/types";
import { addThreeHints, barModelHints } from "./gardenHints";
import { balanceJudgeHints, extendedBaseTenHints, extendedFactHints, extraHintsFor } from "./hintExtra";
import { countOf, expectedCounts, PIECE_WORDS, type PatternStrip, type SortBins } from "../core/treetops"; // Toucan Treetops' piece names and counts

// `HintHighlight` is canonical in core/types; re-exported here for the existing
// `ResolvedHint` consumers that import it from this module.
export type { HintHighlight };

/**
 * Graduated hint generation (design spec §8). Every activity yields a full
 * four-rung ladder computed *purely* from its type + numeric params — no random,
 * no state. The lifecycle (`player/lifecycle.ts` -> `ladderStep`) decides WHICH
 * rung a child is on (mapped from miss count, worked only at >= the threshold);
 * this module decides what each rung SAYS for a given item.
 *
 * Ladder contract (spec §8 — "never auto-solve the first miss"):
 *  - nudge:    re-voice the goal + encourage + point at the model. NO answer leak.
 *  - strategy: NAME the strategy, not the answer.
 *  - narrowed: a partial scaffold; may carry a `highlight`. Still not the literal
 *              final commit (unless trivially forced by the item).
 *  - worked:   a fully worked example (`workedExample.steps`) ending in "Now you
 *              try". The ONLY rung allowed to reveal the answer; the lifecycle
 *              gates it behind `WORKED_EXAMPLE_THRESHOLD` so a child always sees
 *              three lighter scaffolds first.
 *
 * Pre-reader requirement: every rung has non-empty `speech` (spoken) AND
 * `caption` (on-screen). `icon` is a glyph paired with text (color+icon, never
 * color alone — spec §11).
 */

export interface ResolvedHint {
  step: HintStep;
  /** Spoken aloud for pre-readers. */
  speech: string;
  /** On-screen text. */
  caption: string;
  /** Glyph paired with the caption (icon + color, never color alone). */
  icon: string;
  highlight?: HintHighlight;
  /** Present ONLY when step === "worked". */
  workedExample?: { steps: string[] };
}

/** Glyphs per rung — escalating from a gentle point to a fully worked example. */
const ICON: Record<HintStep, string> = {
  nudge: "👀",
  strategy: "💡",
  narrowed: "🎯",
  worked: "📝",
};

import { evalExpr, type Expr, type Op } from "../core/math";

function exprText(e: Expr): string { return typeof e === "number" ? String(e) : `${e.left} ${e.op} ${e.right}`; }
function opWord(op: Op): string { return op === "+" ? "plus" : "minus"; }
function counted(n: number, one: string, many: string): string { return `${n} ${n === 1 ? one : many}`; }
function isAre(n: number): string { return n === 1 ? "is" : "are"; }

/*
 * Board words. The same ladder is shown over the story board (bananas in a basket, nuts in crates,
 * coconuts on a raft, Rhythm on lily pads, bamboo sticks and nuts, river stones on a seesaw, banana
 * bunches) and over the pictorial board (dots, a marker, sticks and squares, a balance drawing), so
 * every rung uses words true of both: "spaces" for the ten-frame cells, "hop" for the number line,
 * "long sticks" and "singles" for tens and ones, "both sides" for the seesaw. Compare is only ever
 * played with the two banana bunches, so its rungs name "bunch A" and "bunch B" as the board does.
 */

/**
 * Build the four-rung ladder for an activity. Each `make*` helper returns the
 * full record; `hintsFor` dispatches on `activity.type` (total over the union —
 * a new variant forces a case here).
 */
export function hintsFor(activity: Activity): Record<HintStep, ResolvedHint> {
  switch (activity.type) {
    case "ten_frame_build":
      return tenFrameBuild(activity.target);
    case "make_ten":
      return makeTen(activity.addend);
    case "number_line_jump":
      return numberLineJump(activity.start, activity.target, activity.step ?? 1);
    case "base_ten_compose":
      return activity.mode === "hundreds" || activity.mode === "decimals"
        ? extendedBaseTenHints(activity)
        : baseTenCompose(activity.value);
    case "compare_quantity":
      return compareQuantity(activity.a, activity.b);
    case "fact_recall":
      return activity.fact[1] === "*" || activity.fact[1] === "/"
        ? extendedFactHints(activity.fact[0], activity.fact[1], activity.fact[2])
        : factRecall(activity.fact[0], activity.fact[1], activity.fact[2]);
    case "balance_equation":
      return activity.judge
        ? balanceJudgeHints(activity)
        : balanceEquation(activity.left, activity.right, activity.missing);
    case "number_path":
      return numberPath(activity.start, activity.target, activity.step);
    case "bar_model":
      return barModelHints(activity); // Coral Garden (content/gardenHints.ts)
    case "add_three":
      return addThreeHints(activity);
    case "pattern_strip":
      return patternStrip(activity);
    case "sort_bins":
      return sortBins(activity);
    case "number_bond":
      return numberBond(activity.whole, activity.parts, activity.missing);
    case "quick_look":
      return quickLook(activity.count, activity.groups);
    default:
      return extraHintsFor(activity);
  }
}

function rung(
  step: HintStep,
  speech: string,
  caption: string,
  extra?: { highlight?: HintHighlight; workedExample?: { steps: string[] } }
): ResolvedHint {
  const hint: ResolvedHint = { step, speech, caption, icon: ICON[step] };
  if (extra?.highlight) hint.highlight = extra.highlight;
  if (extra?.workedExample) hint.workedExample = extra.workedExample;
  return hint;
}

function range(from: number, to: number): number[] {
  const out: number[] = [];
  for (let i = from; i < to; i++) out.push(i);
  return out;
}

function tenFrameBuild(target: number): Record<HintStep, ResolvedHint> {
  return {
    nudge: rung(
      "nudge",
      "Let's fill the spaces. Look at how many you need.",
      "Look at the spaces and the number you need."
    ),
    strategy: rung(
      "strategy",
      "Put one in each space, filling from the top-left in order.",
      "One in each space, left to right, top row first."
    ),
    narrowed: rung(
      "narrowed",
      `You need ${target}. Fill ${counted(target, "space", "spaces")}.`,
      `Fill ${counted(target, "space", "spaces")} — the glowing ones show where.`,
      { highlight: { kind: "pulse-cells", cells: range(0, target) } }
    ),
    worked: rung(
      "worked",
      `Watch: I put one in each space and count one, two, all the way to ${target}. Now you try.`,
      `Filled ${counted(target, "space", "spaces")}, counting each one. Now you try!`,
      {
        workedExample: {
          steps: [
            "Start at the top-left space.",
            `Put one in and count: "one".`,
            `Keep putting them in and counting until you reach ${target}.`,
            `That makes ${target} in all.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}

function makeTen(addend: number): Record<HintStep, ResolvedHint> {
  const complement = 10 - addend;
  return {
    nudge: rung(
      "nudge",
      `${addend} ${isAre(addend)} already there. How many more fill it to ten?`,
      `There ${isAre(addend)} ${addend} already. Fill it all the way to ten.`
    ),
    strategy: rung(
      "strategy",
      "Fill it up to ten, then count the empty spaces you filled.",
      "Fill the empty spaces up to ten, then count how many you added."
    ),
    narrowed: rung(
      "narrowed",
      "Look at the glowing empty spaces. Count them: each one needs one more.",
      "Count the glowing empty spaces. Each needs one more.",
      { highlight: { kind: "pulse-cells", cells: range(addend, 10) } }
    ),
    worked: rung(
      "worked",
      `Watch: ${addend} ${isAre(addend)} filled, so I count the empty spaces — that's ${complement} more to make ten. Now you try.`,
      `${addend} plus ${complement} makes ten. Now you try!`,
      {
        workedExample: {
          steps: [
            `There ${isAre(addend)} already ${addend}.`,
            "Ten spaces hold ten.",
            `Count the empty spaces: there ${isAre(complement)} ${complement}.`,
            `So ${complement} more make${complement === 1 ? "s" : ""} ten.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}

function numberLineJump(start: number, target: number, step: number): Record<HintStep, ResolvedHint> {
  const forward = target >= start;
  const dir = forward ? "on" : "back";
  const distance = Math.abs(target - start);
  const jumps = step > 0 ? Math.round(distance / step) : distance;
  return {
    nudge: rung(
      "nudge",
      `We start at ${start}. Hop to the right spot on the number line.`,
      `Start at ${start}. Hop to the target.`
    ),
    strategy: rung(
      "strategy",
      `Start at ${start} and count ${dir}, one hop at a time.`,
      `Start at ${start} and count ${dir}, one hop at a time.`
    ),
    narrowed: rung(
      "narrowed",
      `Hop from ${start} toward ${target}. The glowing spots show the path.`,
      `Hop ${dir} from ${start} to ${target} — follow the glowing spots.`,
      {
        highlight: {
          kind: "pulse-ticks",
          from: Math.min(start, target),
          to: Math.max(start, target),
        },
      }
    ),
    worked: rung(
      "worked",
      `Watch: I start at ${start} and count ${dir} until I land on ${target}. Now you try.`,
      `Counted ${dir} from ${start} and landed on ${target}. Now you try!`,
      {
        workedExample: {
          steps: [
            `Put your finger on ${start}.`,
            `Count ${dir}: ${forward ? start + step : start - step}${step > 1 ? ` (a jump of ${step})` : ""}.`,
            `Keep going, ${jumps} hop${jumps === 1 ? "" : "s"} in all.`,
            `You land on ${target}.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}

function baseTenCompose(value: number): Record<HintStep, ResolvedHint> {
  const tens = Math.floor(value / 10);
  const ones = value % 10;
  return {
    nudge: rung(
      "nudge",
      `Build the number ${value} using tens and ones.`,
      `Make ${value} with tens and ones.`
    ),
    strategy: rung(
      "strategy",
      "Tens are the long sticks. Ones are the singles. Put in the long sticks first, then the singles.",
      "Long sticks are tens; singles are ones."
    ),
    narrowed: rung(
      "narrowed",
      `Look at ${value}. Its first digit tells how many long sticks. Its last digit tells how many singles.`,
      "First digit: long sticks. Last digit: singles.",
      { highlight: { kind: "pulse-snap", snapId: "place-value-mat" } }
    ),
    worked: rung(
      "worked",
      `Watch: ${value} is ${tens} ten${tens === 1 ? "" : "s"} and ${ones} one${ones === 1 ? "" : "s"}. I place ${counted(tens, "long stick", "long sticks")} and ${counted(ones, "single", "singles")}. Now you try.`,
      `${value} = ${tens} ten${tens === 1 ? "" : "s"} + ${ones} one${ones === 1 ? "" : "s"}. Now you try!`,
      {
        workedExample: {
          steps: [
            `The tens digit of ${value} is ${tens}, so place ${counted(tens, "long stick", "long sticks")}.`,
            `The ones digit is ${ones}, so place ${counted(ones, "single", "singles")}.`,
            `${tens} ten${tens === 1 ? "" : "s"} is ${tens * 10}, plus ${ones} more is ${value}.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}

function compareQuantity(a: number, b: number): Record<HintStep, ResolvedHint> {
  const winner = a > b ? "bunch A" : a < b ? "bunch B" : "neither — they're the same";
  return {
    nudge: rung(
      "nudge",
      "Look at both bunches. Which one has more?",
      "Which bunch has more? Or are they the same?"
    ),
    strategy: rung(
      "strategy",
      "Count both bunches, then see which number is bigger.",
      "Count each bunch, then compare the two numbers."
    ),
    narrowed: rung(
      "narrowed",
      "Count bunch A, then bunch B, and tap the one with more.",
      "Count one bunch, then the other — tap the bigger bunch (or 'Same').",
      { highlight: { kind: "pulse-snap", snapId: "compare-sides" } }
    ),
    worked: rung(
      "worked",
      `Watch: bunch A has ${a}, bunch B has ${b}. ${a === b ? "They're the same." : `${Math.max(a, b)} is more than ${Math.min(a, b)}, so ${winner} has more.`} Now you try.`,
      `${a} vs ${b}: ${a === b ? "same" : `${winner} has more`}. Now you try!`,
      {
        workedExample: {
          steps: [
            `Count bunch A: ${a}.`,
            `Count bunch B: ${b}.`,
            a === b
              ? `${a} equals ${b}, so they are the same.`
              : `${Math.max(a, b)} is bigger than ${Math.min(a, b)}.`,
            a === b ? "Tap 'Same'." : `Tap '${a > b ? "A" : "B"} has more'.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}

function factRecall(a: number, op: Op, b: number): Record<HintStep, ResolvedHint> {
  const result = op === "+" ? a + b : a - b;
  const bigger = Math.max(a, b);
  const smaller = Math.min(a, b);
  const word = opWord(op);
  // A zero operand has no counting to show ("count on 0 more: ."), so it gets its own example.
  const zero = op === "+" ? smaller === 0 : b === 0;
  const strategy =
    op === "+"
      ? "Start at the bigger number and count on."
      : "Start at the bigger number and count back.";
  const strategySpeech =
    op === "+"
      ? `Start at the bigger number, ${bigger}, and count on.`
      : `Start at ${a} and count back ${b}.`;
  return {
    nudge: rung(
      "nudge",
      `What is ${a} ${word} ${b}? Think it through — you've got this.`,
      `What is ${a} ${word} ${b}?`
    ),
    strategy: rung("strategy", strategySpeech, strategy),
    narrowed:
      op === "+"
        ? rung(
            "narrowed",
            `Start at ${bigger} and count on ${smaller} more.`,
            `Begin at ${bigger}, then count on ${smaller}.`
          )
        : rung(
            "narrowed",
            `Start at ${a} and take away ${b}, one at a time.`,
            `Begin at ${a}, count back ${b}.`
          ),
    worked: zero
      ? rung(
          "worked",
          `Watch: ${op === "+" ? "adding" : "taking away"} zero changes nothing, so ${a} ${word} ${b} is still ${result}. Now you try.`,
          `${a} ${op} ${b} = ${result}. Now you try!`,
          {
            workedExample: {
              steps: [
                `${op === "+" ? "Adding" : "Taking away"} zero changes nothing.`,
                `${op === "+" && a === 0 ? b : a} stays ${result}.`,
                `So ${a} ${word} ${b} is ${result}.`,
                "Now you try.",
              ],
            },
          }
        )
      : rung(
      "worked",
      `Watch: ${op === "+" ? `start at ${bigger} and count on ${smaller}` : `start at ${a} and count back ${b}`} — that gives ${result}. Now you try.`,
      `${a} ${op} ${b} = ${result}. Now you try!`,
      {
        workedExample:
          op === "+"
            ? {
                steps: [
                  `Find the bigger number: ${bigger}.`,
                  `Count on ${smaller} more: ${Array.from({ length: smaller }, (_, i) => bigger + i + 1).join(", ")}.`,
                  `You land on ${result}.`,
                  `So ${a} plus ${b} is ${result}.`,
                  "Now you try.",
                ],
              }
            : {
                steps: [
                  `Start at ${a}.`,
                  `Count back ${b}: ${Array.from({ length: b }, (_, i) => a - i - 1).join(", ")}.`,
                  `You land on ${result}.`,
                  `So ${a} minus ${b} is ${result}.`,
                  "Now you try.",
                ],
              },
      }
    ),
  };
}

function balanceEquation(
  left: Expr,
  right: Expr,
  missing: "left" | "right"
): Record<HintStep, ResolvedHint> {
  const known = missing === "left" ? right : left;
  const knownVal = evalExpr(known);
  const answer = evalExpr(missing === "left" ? left : right);
  const knownText = exprText(known);
  return {
    nudge: rung(
      "nudge",
      "Make both sides weigh the same.",
      "Make it level — both sides equal."
    ),
    strategy: rung(
      "strategy",
      "Find the side you can already count, then make the other side match it.",
      "Count the known side, then match the other side to it."
    ),
    narrowed: rung(
      "narrowed",
      `Count the side that shows ${knownText}. Then build the glowing empty side until it is the same.`,
      "Count the full side. Build the glowing side to match it.",
      { highlight: { kind: "pulse-snap", snapId: `balance-${missing}` } }
    ),
    worked: rung(
      "worked",
      `Watch: ${knownText} equals ${knownVal}, so the missing part must make the other side ${knownVal} too — that's ${answer}. Now you try.`,
      `Both sides equal ${knownVal}; the missing part is ${answer}. Now you try!`,
      {
        workedExample: {
          steps: [
            `Count the known side, ${knownText}: it equals ${knownVal}.`,
            "Level means both sides are equal.",
            `So the missing side must also equal ${knownVal}.`,
            `That makes the missing part ${answer}.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}

/**
 * Octopus Cave's pearl path (rows of ten). Counting on or back walks pearl by pearl along the path
 * (the end of a string goes on to the start of the next); ten more or ten less is one whole string,
 * the pearl straight below or above. "Pearl" and "string" are also true of the plain chart's cells
 * and rows on the pictorial tier, which keeps the same layout.
 */
function numberPath(start: number, target: number, step: 1 | 10): Record<HintStep, ResolvedHint> {
  const forward = target > start;
  const dir = forward ? "on" : "back";
  const distance = Math.abs(target - start);
  if (step === 10) {
    const where = forward ? "right below" : "right above";
    const way = forward ? "down" : "up";
    const more = forward ? "more" : "less";
    return {
      nudge: rung("nudge", `Find ${start} on the pearl path. Which pearl is ten ${more}?`, `Start at ${start}. Find ten ${more}.`),
      strategy: rung(
        "strategy",
        `Each string has ten pearls. Ten ${more} is one whole string ${way}: the pearl ${where}.`,
        `Ten ${more} is one string ${way}: ${where}.`
      ),
      narrowed: rung(
        "narrowed",
        `Start on the glowing pearl, ${start}. Go straight ${way} one string. The last digit stays the same.`,
        `From the glowing ${start}, go straight ${way}. The last digit stays.`,
        { highlight: { kind: "pulse-snap", snapId: `pearl-${start}` } }
      ),
      worked: rung(
        "worked",
        `Watch: from ${start}, one string ${way} is ${target}. The tens changed by one and the last digit stayed. Now you try.`,
        `${start} ${forward ? "+" : "−"} 10 = ${target}. Now you try!`,
        {
          workedExample: {
            steps: [
              `Find ${start}.`,
              `Ten ${more} is one whole string of ten.`,
              `Go straight ${way}: ${target}.`,
              `The last digit stays ${start % 10}.`,
              "Now you try.",
            ],
          },
        }
      ),
    };
  }
  const path = Array.from({ length: distance }, (_, i) => (forward ? start + i + 1 : start - i - 1));
  return {
    nudge: rung("nudge", `Start at ${start} on the pearl path. Count ${dir} ${distance}.`, `Start at ${start}. Count ${dir} ${distance}.`),
    strategy: rung(
      "strategy",
      `Count ${dir} one pearl at a time. At the end of a string, go ${forward ? "on to the next string" : "back to the string before"}.`,
      `Count ${dir} one at a time. At a string's end, go ${forward ? "to the next" : "to the one before"}.`
    ),
    narrowed: rung(
      "narrowed",
      `Go from ${start} along the glowing pearls, counting ${distance}.`,
      `From ${start}, count ${distance} glowing pearls.`,
      { highlight: { kind: "pulse-ticks", from: Math.min(start, target), to: Math.max(start, target) } }
    ),
    worked: rung(
      "worked",
      `Watch: I start at ${start} and count ${dir}: ${path.join(", ")}. I land on ${target}. Now you try.`,
      `Counted ${dir} from ${start}: ${path.join(", ")}. Now you try!`,
      {
        workedExample: {
          steps: [`Start at ${start}.`, `Count ${dir} ${distance}: ${path.join(", ")}.`, `You land on ${target}.`, "Now you try."],
        },
      }
    ),
  };
}

/** "feather, berry, feather": a run of pieces said aloud. */
function said(pieces: readonly TreetopPiece[]): string {
  return pieces.map((p) => PIECE_WORDS[p].one).join(", ");
}

/** "a feather", "an egg". */
function a(piece: TreetopPiece): string {
  return `${/^[aeiou]/.test(PIECE_WORDS[piece].one) ? "an" : "a"} ${PIECE_WORDS[piece].one}`;
}

/*
 * Toucan Treetops. The pattern rungs talk about "spots" (the nests on Palette's branch, the empty
 * marks on the drawing) and name the pieces, since saying a pattern out loud is the strategy itself.
 */
function patternStrip(p: PatternStrip): Record<HintStep, ResolvedHint> {
  const spots = counted(p.answer.length, "empty spot", "empty spots");
  const grower = PIECE_WORDS[p.unit[1]];
  const nudge =
    p.mode === "copy"
      ? rung("nudge", "Look at Palette's pattern. Make yours the same, piece by piece.", "Make yours the same, piece by piece.")
      : p.mode === "unit"
        ? rung("nudge", "Say the pattern out loud. Listen for the part that comes again and again.", "Say it out loud. What comes again?")
        : rung("nudge", `Say the pattern out loud. What comes next? Fill the ${spots}.`, `What comes next? Fill the ${spots}.`);
  const strategy =
    p.mode === "copy"
      ? rung("strategy", "Look at one piece at the top, then put the same piece in the spot under it.", "One at a time: the same piece under each one.")
      : p.mode === "grow"
        ? rung("strategy", `Count the ${grower.many} in each group. Each new group gets one more.`, `Each group has one more ${grower.one}.`)
        : rung("strategy", `Find the part that repeats. It has ${counted(p.unit.length, "piece", "pieces")}: ${said(p.unit)}.`, `The part that repeats: ${said(p.unit)}.`);
  return {
    nudge,
    strategy,
    narrowed: rung(
      "narrowed",
      `The first empty spot needs ${a(p.answer[0])}. Then keep saying the pattern.`,
      `Start with ${a(p.answer[0])} in the glowing spot.`,
      { highlight: { kind: "pulse-snap", snapId: "slot-0" } }
    ),
    worked: rung("worked", `Watch: ${said(p.answer)}. That fills the ${spots}. Now you try.`, `${said(p.answer)}. Now you try!`, {
      workedExample: {
        steps: [
          p.mode === "grow" ? `Each group has one more ${grower.one}.` : `The part that repeats is ${said(p.unit)}.`,
          `So the ${spots} hold: ${said(p.answer)}.`,
          "Now you try.",
        ],
      },
    }),
  };
}

function sortBins(s: SortBins): Record<HintStep, ResolvedHint> {
  const want = expectedCounts(s);
  if (s.mode === "match") {
    const n = s.bins.length;
    const item = PIECE_WORDS[s.bins[0]];
    return {
      nudge: rung("nudge", `Every chick wants one ${item.one}. Give each chick ${a(s.bins[0])}.`, `One ${item.one} for each chick.`),
      strategy: rung("strategy", `Give one ${item.one} to one chick, then to the next chick. Then count the chicks you fed.`, "One for each chick, then count them."),
      narrowed: rung("narrowed", `Start with the glowing chick. Give it one ${item.one}.`, `Give the glowing chick one ${item.one}.`, {
        highlight: { kind: "pulse-snap", snapId: "bin-0" },
      }),
      worked: rung("worked", `Watch: one ${item.one} for each chick. ${n} chicks get ${countOf(n, s.bins[0])}. Now you try.`, `${n} chicks, ${countOf(n, s.bins[0])}. Now you try!`, {
        workedExample: { steps: ["Give one to the first chick.", "Then one to the next chick, until every chick has one.", `Count them: ${n}.`, "Now you try."] },
      }),
    };
  }
  const many = s.bins.map((kind) => PIECE_WORDS[kind].many);
  const baskets = many.length < 3 ? many.join(" and ") : `${many.slice(0, -1).join(", ")} and ${many[many.length - 1]}`; // "mangoes, berries and flowers"
  const tally = s.bins.map((kind, i) => countOf(want[i], kind)).join(", ");
  return {
    nudge: rung("nudge", `Look at the pictures on the baskets: ${baskets}. Each piece goes in its own basket.`, `Each piece goes in its own basket: ${baskets}.`),
    strategy: rung("strategy", "Pick up one piece. Find the basket with its picture and put it there. Then count each basket.", "One piece at a time, then count each basket."),
    narrowed: rung("narrowed", `Start with the ${PIECE_WORDS[s.bins[0]].many}. Put every one in the glowing basket.`, `All the ${PIECE_WORDS[s.bins[0]].many} go in the glowing basket.`, {
      highlight: { kind: "pulse-snap", snapId: "bin-0" },
    }),
    worked: rung("worked", `Watch: ${tally}. Now you try.`, `${tally}. Now you try!`, {
      workedExample: { steps: [...s.bins.map((kind, i) => `The ${PIECE_WORDS[kind].many} basket holds ${want[i]}.`), "Now you try."] },
    }),
  };
}

/*
 * Number bond words: the board is drawn as Zen's hammock over two leaf nests (concrete) or three
 * circles joined by lines (pictorial), so every rung says "the top one" for the whole and "the two
 * below" for the parts, which is true of both.
 */
function numberBond(whole: number, parts: [number, number], missing: "whole" | "part"): Record<HintStep, ResolvedHint> {
  const [known, other] = parts;
  const highlight: HintHighlight = { kind: "pulse-snap", snapId: "bond-missing" };
  if (missing === "whole") {
    return {
      nudge: rung("nudge", "Two parts make a whole. The top one is the whole. How many go in it?", "Two parts make the whole. Fill the top one."),
      strategy: rung("strategy", "Put both parts together. Count all of them.", "Put both parts together, then count them all."),
      narrowed: rung(
        "narrowed",
        `Start at ${known} and count on ${other} more. Fill the glowing top one.`,
        `Start at ${known}, count on ${other}. Fill the glowing top one.`,
        { highlight },
      ),
      worked: rung(
        "worked",
        `Watch: ${known} and ${other} together. I count on from ${known}, ${other} more, and get ${whole}. Now you try.`,
        `${known} and ${other} make ${whole}. Now you try!`,
        {
          workedExample: {
            steps: [
              `One part is ${known}.`,
              `The other part is ${other}.`,
              other === 0 ? `Adding zero changes nothing: still ${known}.` : `Count on ${other} from ${known}: ${Array.from({ length: other }, (_, i) => known + i + 1).join(", ")}.`,
              `The whole is ${whole}.`,
              "Now you try.",
            ],
          },
        },
      ),
    };
  }
  return {
    nudge: rung("nudge", `The whole is ${whole}. One part is ${known}. How many make the other part?`, `The whole is ${whole}. Find the other part.`),
    strategy: rung("strategy", `Start at ${known} and count on until you reach ${whole}.`, `Count on from ${known} up to ${whole}.`),
    narrowed: rung(
      "narrowed",
      `Count on from ${known} to ${whole}, one at a time. Each count is one more in the glowing empty part.`,
      `From ${known} to ${whole}: put one in the glowing part for each count.`,
      { highlight },
    ),
    worked: rung(
      "worked",
      `Watch: I start at ${known} and count on to ${whole}. That is ${other} more, so the other part is ${other}. Now you try.`,
      `${known} and ${other} make ${whole}. Now you try!`,
      {
        workedExample: {
          steps: [
            `The whole is ${whole}. One part is ${known}.`,
            other === 0 ? `${known} is already ${whole}, so nothing more is needed.` : `Count on from ${known}: ${Array.from({ length: other }, (_, i) => known + i + 1).join(", ")}.`,
            `That is ${other} more.`,
            `So the other part is ${other}.`,
            "Now you try.",
          ],
        },
      },
    ),
  };
}

/*
 * Quick look words: the things are shown openly the whole time (never flashed or hidden); the hints
 * teach the child to see the groups ("3 and 2") instead of counting one by one.
 */
function quickLook(count: number, groups: number[]): Record<HintStep, ResolvedHint> {
  const highlight: HintHighlight = { kind: "pulse-snap", snapId: "quicklook-groups" };
  const several = groups.length > 1;
  const named = groups.join(" and ");
  return {
    nudge: rung("nudge", "Look at the picture. How many do you see? Tap that number.", "How many do you see? Tap that number."),
    strategy: rung(
      "strategy",
      several ? "See the groups. Find a small group you know right away, then the other group." : "Look at the shape they make. A shape you know tells you how many.",
      several ? "See the groups, then put them together." : "Look at the shape they make.",
    ),
    narrowed: several
      ? rung("narrowed", `I see a group of ${groups[0]}, and ${groups.length === 2 ? "a group" : "more groups"} beside it. The rings show the groups. Put them together.`, "The rings show the groups. Put them together.", { highlight })
      : rung("narrowed", "Touch each one as you count. The last number you say is how many.", "Touch each one and count. The last number is how many.", { highlight }),
    worked: rung(
      "worked",
      several ? `Watch: I see ${named}. ${named} make ${count}. So I tap ${count}. Now you try.` : `Watch: I count them, ${Array.from({ length: count }, (_, i) => i + 1).join(", ")}. That is ${count}. Now you try.`,
      several ? `${named} make ${count}. Now you try!` : `There are ${count}. Now you try!`,
      {
        workedExample: {
          steps: several
            ? [...groups.map((g, i) => `${i === 0 ? "One" : "Another"} group has ${g}.`), `${named} make ${count}.`, `Tap ${count}.`, "Now you try."]
            : [`Count them: ${Array.from({ length: count }, (_, i) => i + 1).join(", ")}.`, `There are ${count}.`, `Tap ${count}.`, "Now you try."],
        },
      },
    ),
  };
}
