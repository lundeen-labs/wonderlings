/**
 * Graduated 4-rung hint ladders for the 14 newly added activity types (6 Math,
 * 6 Reading, 2 Science) plus extended Math modes (`*`/`/`, `judge: true`,
 * `hundreds`, `decimals`). Delegated from `content/hintLibrary.ts` to keep both
 * modules within SRP line ceilings.
 */

import type { Activity, HintHighlight, HintStep } from "../core/types";
import { isEquationBalanced } from "../core/balance";
import { applyOp, evalExpr } from "../core/math";
import type { ResolvedHint } from "./hintLibrary";

const ICON: Record<HintStep, string> = {
  nudge: "👀",
  strategy: "💡",
  narrowed: "🎯",
  worked: "📝",
};

function rung(
  step: HintStep,
  speech: string,
  caption: string,
  extra?: { highlight?: HintHighlight; workedExample?: { steps: string[] } },
): ResolvedHint {
  const hint: ResolvedHint = { step, speech, caption, icon: ICON[step] };
  if (extra?.highlight) hint.highlight = extra.highlight;
  if (extra?.workedExample) hint.workedExample = extra.workedExample;
  return hint;
}

function ladder(
  nudge: [string, string],
  strategy: [string, string],
  narrowed: [string, string, HintHighlight?],
  worked: [string, string, string[]],
): Record<HintStep, ResolvedHint> {
  return {
    nudge: rung("nudge", nudge[0], nudge[1]),
    strategy: rung("strategy", strategy[0], strategy[1]),
    narrowed: rung("narrowed", narrowed[0], narrowed[1], narrowed[2] ? { highlight: narrowed[2] } : undefined),
    worked: rung("worked", worked[0], worked[1], { workedExample: { steps: worked[2] } }),
  };
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function extendedFactHints(a: number, op: "*" | "/", b: number): Record<HintStep, ResolvedHint> {
  const ans = applyOp(a, op, b);
  if (op === "*") {
    return ladder(
      [`Think of ${a} equal groups of ${b}. How many in all?`, `${a} groups of ${b}`],
      [`Skip count by ${b}, ${a} times, or break it into easy groups.`, `Skip count by ${b} (${a} times).`],
      [`Count ${a} rows of ${b} together.`, `Combine ${a} rows of ${b}.`],
      [`Watch: ${a} times ${b} is ${ans}. Now you try.`, `${a} × ${b} = ${ans}. Now you try!`, [`Make ${a} equal groups of ${b}.`, `Skip count: ${Array.from({ length: a }, (_, i) => (i + 1) * b).join(", ")}.`, `Total: ${ans}.`, "Now you try."]],
    );
  }
  return ladder(
    [`Share ${a} into ${b} equal groups. How many in each?`, `Share ${a} into ${b} groups.`],
    [`Think: ${b} times what number equals ${a}?`, `Use the matching times fact.`],
    [`Count how many groups of ${b} fit inside ${a}.`, `How many ${b}s make ${a}?`],
    [`Watch: ${a} divided by ${b} is ${ans} because ${b} times ${ans} is ${a}. Now you try.`, `${a} ÷ ${b} = ${ans}. Now you try!`, [`Start with ${a} total.`, `Share into ${b} equal groups.`, `Each group has ${ans}.`, "Now you try."]],
  );
}

export function balanceJudgeHints(a: Extract<Activity, { type: "balance_equation" }>): Record<HintStep, ResolvedHint> {
  const lv = evalExpr(a.left);
  const rv = evalExpr(a.right);
  const same = isEquationBalanced(a.left, a.right);
  return ladder(
    ["Check both sides of the equals sign. Are they the same value?", "Compare both sides."],
    ["Work out the left side first, then work out the right side.", "Solve left side, then right side."],
    ["Look at the two totals side by side before tapping Same or Not the same.", "Compare the two totals."],
    [`Watch: left is ${lv}, right is ${rv}, so they are ${same ? "the same" : "not the same"}. Now you try.`, `${lv} ${same ? "=" : "≠"} ${rv}. Now you try!`, [`Left side = ${lv}.`, `Right side = ${rv}.`, same ? "Both match — tap Same." : "They differ — tap Not the same.", "Now you try."]],
  );
}

export function extendedBaseTenHints(a: Extract<Activity, { type: "base_ten_compose" }>): Record<HintStep, ResolvedHint> {
  if (a.mode === "hundreds") {
    const h = Math.floor(a.value / 100);
    const t = Math.floor((a.value % 100) / 10);
    const o = Math.round(a.value % 10);
    return ladder(
      [`Build ${a.value} with hundreds flats, tens sticks, and ones.`, `Build ${a.value}.`],
      ["Place the hundreds first, then the tens, then the ones.", "Hundreds, then tens, then ones."],
      [`Match each digit of ${a.value} to its column on the mat.`, "Match each digit to its place.", { kind: "pulse-snap", snapId: "place-value-mat" }],
      [`Watch: ${h} hundreds, ${t} tens, and ${o} ones make ${a.value}. Now you try.`, `${h}H + ${t}T + ${o}O = ${a.value}. Now you try!`, [`${h} hundreds = ${h * 100}.`, `${t} tens = ${t * 10}.`, `${o} ones = ${o}.`, `Total = ${a.value}.`, "Now you try."]],
    );
  }
  const ones = Math.floor(a.value);
  const frac = Math.round((a.value - ones) * 100);
  const tenths = Math.floor(frac / 10);
  const hundredths = frac % 10;
  return ladder(
    [`Build ${a.value} with ones, tenths, and hundredths.`, `Build ${a.value}.`],
    ["Whole ones go left of the decimal point; tenths and hundredths go right.", "Ones left; tenths & hundredths right."],
    ["Read each digit after the decimal point one place at a time.", "Match tenths then hundredths.", { kind: "pulse-snap", snapId: "place-value-mat" }],
    [`Watch: ${ones} ones, ${tenths} tenths, and ${hundredths} hundredths make ${a.value}. Now you try.`, `${a.value} built by place value. Now you try!`, [`Ones: ${ones}.`, `Tenths: ${tenths}.`, `Hundredths: ${hundredths}.`, "Now you try."]],
  );
}

export function extraHintsFor(
  activity: Exclude<
    Activity,
    | { type: "ten_frame_build" | "make_ten" | "number_line_jump" | "base_ten_compose" | "compare_quantity" | "fact_recall" | "balance_equation" | "number_path" | "bar_model" | "add_three" | "pattern_strip" | "sort_bins" | "number_bond" | "quick_look" }
  >,
): Record<HintStep, ResolvedHint> {
  switch (activity.type) {
    case "clock_time": {
      if (activity.mode === "elapsed") {
        const mins = activity.elapsedMinutes ?? 0;
        return ladder(
          [`Count how many minutes pass from ${activity.hour}:${pad2(activity.minute)} to ${activity.endHour ?? activity.hour}:${pad2(activity.endMinute ?? activity.minute)}.`, "How many minutes pass?"],
          ["Hop to the next full hour first, then add the leftover minutes.", "Jump to the next hour, then add more."],
          ["Count big 15-minute or 30-minute jumps along the clock.", "Count forward in easy minute jumps."],
          [`Watch: ${mins} minutes pass in all. Now you try.`, `${mins} min elapsed. Now you try!`, [`Start at ${activity.hour}:${pad2(activity.minute)}.`, `End at ${activity.endHour ?? activity.hour}:${pad2(activity.endMinute ?? activity.minute)}.`, `Total passed: ${mins} minutes.`, "Now you try."]],
        );
      }
      const shown = `${activity.hour}:${pad2(activity.minute)}`;
      return ladder(
        ["Look at both clock hands. Which hour and minute do they show?", "Check both clock hands."],
        ["Read the short hand for the hour first, then count by fives for the minute hand.", "Short hand = hour; long hand = minutes."],
        ["Follow the minute hand around the dial by fives from the 12.", "Count by fives from 12."],
        [`Watch: the time is ${shown}. Now you try.`, `The time is ${shown}. Now you try!`, [`Hour hand points to ${activity.hour}.`, `Minute hand shows ${pad2(activity.minute)}.`, `Time: ${shown}.`, "Now you try."]],
      );
    }
    case "shape_forge":
      return ladder(
        ["Look closely at the shape's sides, corners, and edges.", "Inspect the sides and corners."],
        ["Trace each edge slowly and count corners where two straight sides meet.", "Trace sides and count corners."],
        [activity.promptHint ?? "Compare the shape to the clue before picking your answer.", "Use the shape clue."],
        [`Watch: the answer is ${activity.target}. Now you try.`, `Answer: ${activity.target}. Now you try!`, ["Check flat vs solid and straight sides.", `That matches ${activity.target}.`, "Now you try."]],
      );
    case "array_grid": {
      const val =
        activity.mode === "perimeter"
          ? 2 * (activity.rows + activity.cols)
          : activity.mode === "volume"
            ? activity.rows * activity.cols * (activity.layers ?? 1)
            : activity.rows * activity.cols;
      return ladder(
        [activity.mode === "perimeter" ? "Trace all four outside edges of the grid." : `Look at the ${activity.rows} rows and ${activity.cols} columns.`, activity.mode === "perimeter" ? "Measure all outside edges." : "Count rows and columns."],
        [activity.mode === "perimeter" ? "Add top, bottom, left, and right sides together." : activity.mode === "volume" ? "Multiply length, width, and layers." : "Count one row, then multiply by the number of rows.", activity.mode === "perimeter" ? "Add all four sides." : "Multiply rows × columns."],
        ["Skip count along the shaded rows or edges one step at a time.", "Skip count the grid."],
        [`Watch: the ${activity.mode} is ${val}. Now you try.`, `${activity.mode} = ${val}. Now you try!`, [`Rows: ${activity.rows}, Cols: ${activity.cols}${activity.layers ? `, Layers: ${activity.layers}` : ""}.`, `Result: ${val}.`, "Now you try."]],
      );
    }
    case "fraction_bar": {
      const want =
        activity.mode === "compare"
          ? activity.numerator / activity.denominator > (activity.otherNumerator ?? 0) / (activity.otherDenominator ?? 1)
            ? `${activity.numerator}/${activity.denominator}`
            : activity.numerator / activity.denominator < (activity.otherNumerator ?? 0) / (activity.otherDenominator ?? 1)
              ? `${activity.otherNumerator}/${activity.otherDenominator}`
              : "equal"
          : `${activity.numerator}/${activity.denominator}`;
      return ladder(
        ["Look at the equal parts in the bar.", "Check the equal parts."],
        ["The bottom number counts all equal parts in one whole; the top counts shaded parts.", "Bottom = total parts; top = shaded."],
        [activity.mode === "compare" ? "Line up both bars from zero to see which reaches farther." : activity.mode === "add_unlike" ? "Split both bars into the same size slices before adding." : "Shade one equal piece at a time.", "Compare equal-size slices."],
        [`Watch: ${want}. Now you try.`, `${want}. Now you try!`, ["Count equal parts in the whole.", `Result matches ${want}.`, "Now you try."]],
      );
    }
    case "coin_tray":
      return ladder(
        [activity.mode === "change" ? "Find how much change is left over." : `Build ${activity.targetCents} cents with coins.`, `Target: ${activity.targetCents}¢.`],
        ["Start with the biggest coins first, then add smaller coins to reach the target.", "Biggest coins first."],
        ["Count quarters by 25, dimes by 10, nickels by 5, pennies by 1.", "25¢, 10¢, 5¢, 1¢."],
        [`Watch: the total needed is ${activity.targetCents} cents. Now you try.`, `${activity.targetCents}¢ total. Now you try!`, ["Start with largest coin that fits.", `Count up to ${activity.targetCents}¢.`, "Now you try."]],
      );
    case "coordinate_grid":
      return ladder(
        ["Find the point on the grid using both numbers in the pair.", "Use across and up."],
        ["Start at (0, 0). Walk across the bottom first, then climb straight up.", "Across first (x), then up (y)."],
        ["Follow the horizontal line right, then go straight up to the intersection.", "Trace x right, then y up."],
        [`Watch: the point is (${activity.targetX}, ${activity.targetY}). Now you try.`, `(${activity.targetX}, ${activity.targetY}). Now you try!`, [`Go across to ${activity.targetX}.`, `Go up to ${activity.targetY}.`, "Now you try."]],
      );
    case "rhyme_match":
      return ladder(
        [`Look closely at "${activity.cue}" and listen to each choice.`, `Match "${activity.cue}".`],
        [activity.mode === "rhyme" ? "Listen to the ending sound of each word — rhymes end the same." : "Say the cue and check each choice slowly.", activity.mode === "rhyme" ? "Listen to the ending sound." : "Check each choice."],
        ["Rule out the choices that clearly sound or look different.", "Narrow down the matching sound."],
        [`Watch: "${activity.answerId}" is the match. Now you try.`, `Match: ${activity.answerId}. Now you try!`, [`Cue: ${activity.cue}.`, `Best match: ${activity.answerId}.`, "Now you try."]],
      );
    case "syllable_drum":
      return ladder(
        [`Say "${activity.word}" slowly and feel the beats.`, `Clap "${activity.word}".`],
        ["Put your hand under your chin. Count each beat when it drops.", "Count each vowel beat."],
        ["Tap once for each word part in order.", "One tap per beat."],
        [`Watch: "${activity.word}" splits into ${activity.syllables.join(" · ")} (${activity.syllables.length} beats). Now you try.`, `${activity.syllables.join(" · ")}. Now you try!`, [`Say "${activity.word}".`, `Parts: ${activity.syllables.join(", ")}.`, "Now you try."]],
      );
    case "sound_sort":
      return ladder(
        [`Listen for the ${activity.mode} sound in each word.`, `Sort by ${activity.mode} sound.`],
        ["Say one word slowly and stretch out the target sound.", "Stretch the target sound."],
        [`Check the first pool label (${activity.bins[0]}) and find its matching words.`, `Start with "${activity.bins[0]}".`],
        [`Watch: every word goes in its matching sound pool. Now you try.`, "Match each word's sound. Now you try!", [`Pools: ${activity.bins.join(", ")}.`, ...activity.items.map((it) => `${it.word} → ${it.bin}`), "Now you try."]],
      );
    case "sound_boxes":
      return ladder(
        [`Say "${activity.word}" slowly from start to finish.`, `Tap sounds in "${activity.word}".`],
        ["Push one counter per sound you hear, not always one per letter.", "One box for each sound."],
        [`Listen for ${activity.phonemes.length} sounds as you stretch the word.`, "Stretch every sound slowly."],
        [`Watch: "${activity.word}" has ${activity.phonemes.join(" - ")}. Now you try.`, `${activity.phonemes.join(" · ")}. Now you try!`, [`Say "${activity.word}".`, `Sounds: ${activity.phonemes.join(", ")}.`, "Now you try."]],
      );
    case "word_build":
      return ladder(
        [activity.cue ?? "Build the target word with the letter tiles.", "Build the word."],
        ["Say the first sound, middle sound, and last sound, then place each tile.", "Match each sound to a tile."],
        [`Start with the first sound tile: "${activity.targetWord[0]}".`, `First tile: "${activity.targetWord[0]}".`],
        [`Watch: the word is "${activity.targetWord}". Now you try.`, `"${activity.targetWord}". Now you try!`, [`Say each sound of "${activity.targetWord}".`, `Place the tiles in order.`, "Now you try."]],
      );
    case "sentence_build":
      return ladder(
        [activity.question ?? "Put the words together so the sentence makes sense.", "Read the clue carefully."],
        ["Check who the sentence is about and what they do, then re-read aloud.", "Check subject, action, and clue."],
        [activity.mode === "build" ? `Start with "${activity.answerTokens[0] ?? ""}".` : "Re-read the passage line that answers the question.", "Use the starting clue."],
        [activity.mode === "build" ? `Watch: "${activity.answerTokens.join(" ")}". Now you try.` : `Watch: choose "${activity.answerId}". Now you try.`, activity.mode === "build" ? `${activity.answerTokens.join(" ")}` : `Choice: ${activity.answerId}`, [activity.mode === "build" ? activity.answerTokens.join(" ") : `Answer: ${activity.answerId}`, "Now you try."]],
      );
    case "science_lab":
      return ladder(
        [activity.predictQuestion, "Make a prediction, then test."],
        ["Change one thing at a time and watch what happens closely.", "Test one change and observe."],
        ["Pick the option that best matches the control goal, then explain what you saw.", "Compare each option's effect."],
        [`Watch: "${activity.targetOptionId}" worked because: ${activity.observeFact} Now you try.`, `Best test: ${activity.targetOptionId}. Now you try!`, [`Try "${activity.targetOptionId}".`, activity.observeFact, `Explanation: ${activity.explainAnswerId}.`, "Now you try."]],
      );
    case "science_sort":
      return ladder(
        [`Sort each card into its matching group: ${activity.bins.join(", ")}.`, "Sort every card."],
        ["Look at one trait at a time and check which group fits best.", "Match each card by its trait."],
        [`Start by placing the cards that belong in "${activity.bins[0]}".`, `Start with "${activity.bins[0]}".`],
        ["Watch: match each card to its science group. Now you try.", "All cards sorted. Now you try!", [...activity.items.map((it) => `${it.label} → ${it.bin}`), "Now you try."]],
      );
  }
}
