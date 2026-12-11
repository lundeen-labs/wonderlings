/**
 * Tag → child-friendly correction. On a wrong answer the engine diagnoses a
 * misconception id (`player/diagnose`), looks it up here, and speaks/shows the
 * correction — naming the misconception ("you compared the wrong digit"), never
 * just "wrong" (spec §4.3, §8). Copy is **process praise** (Dweck): it talks
 * about the strategy/what to look at, never the child's ability.
 *
 * `cpaHint` tells the player whether to drop the child back to a more concrete
 * CPA level: the conceptual reversals (a swapped place value, "= means answer
 * goes here", choosing the smaller set, filling to ten instead of finding the
 * gap, adding when the jump goes back) need the concrete model again; ordinary
 * count slips (off-by-one) only need a nudge, so they `stay`.
 */
export interface Correction {
  tag: string;
  /** Spoken line for pre-readers (Howler narration layer). */
  speech: string;
  /** On-screen line — color is never the only signal; pairs with `icon`. */
  caption: string;
  /** A single glyph reinforcing the message (color + icon, never color alone). */
  icon: string;
  cpaHint: "drop-to-concrete" | "stay";
}

export const CORRECTIONS: Record<string, Correction> = {
  // ---- ten_frame_build ----
  "tenframe.off-by-one": {
    tag: "tenframe.off-by-one",
    speech: "So close! Let's count them one more time, together.",
    caption: "So close — let's count them again.",
    icon: "🔢",
    cpaHint: "stay",
  },
  "tenframe.frame-confusion": {
    tag: "tenframe.frame-confusion",
    speech: "Check how many tens you filled. Ten full spaces make one ten.",
    caption: "Count the full tens — ten spaces make one ten.",
    icon: "🔟",
    cpaHint: "drop-to-concrete",
  },

  // ---- make_ten ----
  "maketen.filled-to-ten-total": {
    tag: "maketen.filled-to-ten-total",
    speech: "We want how many MORE to reach ten, not ten itself. Let's see the empty spaces.",
    caption: "How many MORE to reach ten? Look at the empty spaces.",
    icon: "➕",
    cpaHint: "drop-to-concrete",
  },
  "maketen.repeated-addend": {
    tag: "maketen.repeated-addend",
    speech: "That's the number we started with. How many spaces are left to fill the ten?",
    caption: "That's the start number — count the spaces still empty.",
    icon: "🪟",
    cpaHint: "stay",
  },
  "maketen.off-by-one": {
    tag: "maketen.off-by-one",
    speech: "Almost! Count the empty spaces one more time.",
    caption: "Almost — recount the empty spaces.",
    icon: "🔢",
    cpaHint: "stay",
  },

  // ---- compare_quantity ----
  "compare.chose-fewer": {
    tag: "compare.chose-fewer",
    speech: "Look again — which bunch has MORE? More means a bigger bunch.",
    caption: "Which bunch has MORE? Find the bigger bunch.",
    icon: "⚖️",
    cpaHint: "drop-to-concrete",
  },
  "compare.false-equal": {
    tag: "compare.false-equal",
    speech: "These bunches are different sizes. Line them up and see which is longer.",
    caption: "Different sizes — line them up to compare.",
    icon: "📏",
    cpaHint: "stay",
  },
  "compare.missed-equal": {
    tag: "compare.missed-equal",
    speech: "Count both again — they might be exactly the same.",
    caption: "Count both — they may be the same.",
    icon: "🟰",
    cpaHint: "stay",
  },

  // ---- number_line_jump ----
  "numberline.didnt-move": {
    tag: "numberline.didnt-move",
    speech: "Let's take the jumps along the line. Hop one number at a time.",
    caption: "Take the jumps — hop one number at a time.",
    icon: "🦘",
    cpaHint: "stay",
  },
  "numberline.off-by-one": {
    tag: "numberline.off-by-one",
    speech: "Almost there! Count your hops again, one at a time.",
    caption: "Almost — recount your hops.",
    icon: "🔢",
    cpaHint: "stay",
  },
  "numberline.added-not-subtracted": {
    tag: "numberline.added-not-subtracted",
    speech: "This one hops BACK. Taking away means jumping to the left.",
    caption: "Taking away — hop to the LEFT.",
    icon: "⬅️",
    cpaHint: "drop-to-concrete",
  },
  "numberline.wrong-direction": {
    tag: "numberline.wrong-direction",
    speech: "Check which way to hop — adding goes right, taking away goes left.",
    caption: "Which way? Adding goes right, taking away goes left.",
    icon: "↔️",
    cpaHint: "stay",
  },

  // ---- base_ten_compose ----
  "baseten.tens-ones-swapped": {
    tag: "baseten.tens-ones-swapped",
    speech: "The tens and ones got swapped. The tens go first — they're the long sticks.",
    caption: "Tens and ones swapped — tens (the long sticks) go first.",
    icon: "🔀",
    cpaHint: "drop-to-concrete",
  },
  "baseten.miscounted-ones": {
    tag: "baseten.miscounted-ones",
    speech: "The tens are right! Count the singles one more time.",
    caption: "Tens are right — recount the singles.",
    icon: "🟦",
    cpaHint: "stay",
  },
  "baseten.miscounted-tens": {
    tag: "baseten.miscounted-tens",
    speech: "Count the long sticks again — each one is a group of ten.",
    caption: "Recount the long sticks — each one is ten.",
    icon: "🟩",
    cpaHint: "stay",
  },

  // ---- fact_recall ----
  "fact.count-on-error": {
    tag: "fact.count-on-error",
    speech: "So close! Count on carefully from the bigger number.",
    caption: "So close — count on from the bigger number.",
    icon: "🔢",
    cpaHint: "stay",
  },
  "fact.returned-addend": {
    tag: "fact.returned-addend",
    speech: "That's one of the numbers. We need to put BOTH groups together.",
    caption: "Put BOTH groups together to add.",
    icon: "➕",
    cpaHint: "stay",
  },
  "fact.added-not-subtracted": {
    tag: "fact.added-not-subtracted",
    speech: "This one takes away. Start with the big number and count back.",
    caption: "Take away — start big and count back.",
    icon: "➖",
    cpaHint: "stay",
  },
  "fact.off-by-one": {
    tag: "fact.off-by-one",
    speech: "Almost! Count back one more time to check.",
    caption: "Almost — count back once more.",
    icon: "🔢",
    cpaHint: "stay",
  },

  // ---- balance_equation ----
  "equality.operator-on-equals": {
    tag: "equality.operator-on-equals",
    speech: "The equals sign means BOTH sides match. Make both sides level, don't just add it up.",
    caption: "Equals means both sides match — make them level.",
    icon: "⚖️",
    cpaHint: "drop-to-concrete",
  },
  "equality.added-all": {
    tag: "equality.added-all",
    speech: "That adds up every number. The box and the stones beside it make one side. Make that side the same as the other side.",
    caption: "Box + its stones = the other side. Don't add every number.",
    icon: "⚖️",
    cpaHint: "drop-to-concrete",
  },
  "equality.missed-unequal": {
    tag: "equality.missed-unequal",
    speech: "Count each side again. If the two sides are not the same amount, the seesaw tips, so it is not true.",
    caption: "Count each side. Not the same? Then it tips: false.",
    icon: "🔢",
    cpaHint: "stay",
  },
  "equality.off-by-one": {
    tag: "equality.off-by-one",
    speech: "Almost balanced! Add or take one to make both sides the same.",
    caption: "Almost balanced — both sides must match.",
    icon: "🟰",
    cpaHint: "stay",
  },
};

/** Look up a correction; tolerant of an undefined tag (generic-feedback path). */
export function correctionFor(tag: string | undefined): Correction | undefined {
  if (tag === undefined) return undefined;
  return CORRECTIONS[tag];
}
