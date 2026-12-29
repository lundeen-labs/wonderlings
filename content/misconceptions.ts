/**
 * Tag → child-friendly correction. On a wrong answer the engine diagnoses a
 * misconception id (`player/diagnose`), looks it up here, and speaks/shows the
 * correction — naming the misconception, never just "wrong" (spec §4.3, §8).
 * Copy uses process praise (Dweck): it talks about the strategy, never ability.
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

const c = (
  tag: string,
  speech: string,
  caption: string,
  icon: string,
  cpaHint: "drop-to-concrete" | "stay",
): Correction => ({ tag, speech, caption, icon, cpaHint });

const ENTRIES: readonly Correction[] = [
  // ---- ten_frame_build ----
  c("tenframe.off-by-one", "So close! Let's count them one more time, together.", "So close — let's count them again.", "🔢", "stay"),
  c("tenframe.frame-confusion", "Check how many tens you filled. Ten full spaces make one ten.", "Count the full tens — ten spaces make one ten.", "🔟", "drop-to-concrete"),

  // ---- make_ten ----
  c("maketen.filled-to-ten-total", "We want how many MORE to reach ten, not ten itself. Let's see the empty spaces.", "How many MORE to reach ten? Look at the empty spaces.", "➕", "drop-to-concrete"),
  c("maketen.repeated-addend", "That's the number we started with. How many spaces are left to fill the ten?", "That's the start number — count the spaces still empty.", "🪟", "stay"),
  c("maketen.off-by-one", "Almost! Count the empty spaces one more time.", "Almost — recount the empty spaces.", "🔢", "stay"),

  // ---- compare_quantity ----
  c("compare.chose-fewer", "Look again — which bunch has MORE? More means a bigger bunch.", "Which bunch has MORE? Find the bigger bunch.", "⚖️", "drop-to-concrete"),
  c("compare.false-equal", "These bunches are different sizes. Line them up and see which is longer.", "Different sizes — line them up to compare.", "📏", "stay"),
  c("compare.missed-equal", "Count both again — they might be exactly the same.", "Count both — they may be the same.", "🟰", "stay"),

  // ---- number_line_jump ----
  c("numberline.didnt-move", "Let's take the jumps along the line. Hop one number at a time.", "Take the jumps — hop one number at a time.", "🦘", "stay"),
  c("numberline.off-by-one", "Almost there! Count your hops again, one at a time.", "Almost — recount your hops.", "🔢", "stay"),
  c("numberline.added-not-subtracted", "This one hops BACK. Taking away means jumping to the left.", "Taking away — hop to the LEFT.", "⬅️", "drop-to-concrete"),
  c("numberline.wrong-direction", "Check which way to hop — adding goes right, taking away goes left.", "Which way? Adding goes right, taking away goes left.", "↔️", "stay"),

  // ---- base_ten_compose ----
  c("baseten.tens-ones-swapped", "The tens and ones got swapped. The tens go first — they're the long sticks.", "Tens and ones swapped — tens (the long sticks) go first.", "🔀", "drop-to-concrete"),
  c("baseten.miscounted-ones", "The tens are right! Count the singles one more time.", "Tens are right — recount the singles.", "🟦", "stay"),
  c("baseten.miscounted-tens", "Count the long sticks again — each one is a group of ten.", "Recount the long sticks — each one is ten.", "🟩", "stay"),

  // ---- fact_recall ----
  c("fact.count-on-error", "So close! Count on carefully from the bigger number.", "So close — count on from the bigger number.", "🔢", "stay"),
  c("fact.returned-addend", "That's one of the numbers. We need to put BOTH groups together.", "Put BOTH groups together to add.", "➕", "stay"),
  c("fact.added-not-subtracted", "This one takes away. Start with the big number and count back.", "Take away — start big and count back.", "➖", "stay"),
  c("fact.off-by-one", "Almost! Count back one more time to check.", "Almost — count back once more.", "🔢", "stay"),
  c("fact.added-not-multiplied", "Times means equal groups, not adding the two numbers once. Count each group.", "Times makes equal groups — add the group again and again.", "✖️", "drop-to-concrete"),
  c("fact.off-by-one-group", "So close! Check how many equal groups you counted — you were off by one group.", "Off by one group — recount the equal groups.", "🧮", "stay"),
  c("fact.multiplied-not-divided", "Dividing shares the big number into equal groups, so the answer is smaller.", "Divide shares fairly — the answer is smaller.", "➗", "drop-to-concrete"),

  // ---- balance_equation ----
  c("equality.operator-on-equals", "The equals sign means BOTH sides match. Make both sides level, don't just add it up.", "Equals means both sides match — make them level.", "⚖️", "drop-to-concrete"),
  c("equality.off-by-one", "Almost balanced! Add or take one to make both sides the same.", "Almost balanced — both sides must match.", "🟰", "stay"),
  c("equality.false-judgment", "Check the value of both sides separately. They are only true if both sides match.", "Work out each side — are they really the same?", "⚖️", "drop-to-concrete"),

  // ---- number_path ----
  c("pearlpath.didnt-move", "Let's move along the pearls. Go one pearl at a time and count as you go.", "Move along the pearls — count each one.", "🦪", "stay"),
  c("pearlpath.wrong-direction", "Check which way to go. Counting on goes to bigger numbers. Counting back goes to smaller numbers.", "Which way? On is bigger, back is smaller.", "↔️", "drop-to-concrete"),
  c("pearlpath.one-not-ten", "That moved one pearl. Ten more is a whole string of ten, the pearl right below. Ten less is right above.", "Ten is a whole string — go straight down or up.", "📿", "drop-to-concrete"),
  c("pearlpath.off-by-one", "So close! Count the pearls again, one at a time.", "So close — count the pearls again.", "🔢", "stay"),
  c("pearlpath.wrong-string", "The last digit is right! Check the string of ten. When you pass the end of a string, go on to the next one.", "Right pearl, wrong string — check the tens.", "📿", "stay"),

  // ---- bar_model ----
  c("barmodel.one-part-only", "That is one school. The big room holds BOTH schools together. Count them all.", "The whole holds BOTH parts — count them all.", "🐟", "drop-to-concrete"),
  c("barmodel.added-the-numbers", "A part is smaller than the whole. Look at the whole, then find the part that is missing.", "A part is smaller than the whole — find the missing part.", "🧩", "drop-to-concrete"),
  c("barmodel.gave-the-whole", "That is the whole school. We need just the missing part of it.", "That's the whole — find just the missing part.", "🧩", "stay"),
  c("barmodel.off-by-one", "So close! Count the fish one more time, one at a time.", "So close — count the fish again.", "🔢", "stay"),

  // ---- add_three ----
  c("addthree.missed-a-school", "There are three schools. Two are added, now add the third one too.", "Three schools — add the third one too.", "🐠", "stay"),
  c("addthree.off-by-one", "Almost! Make a ten first, then count on the rest.", "Almost — make a ten, then count on.", "🔟", "stay"),

  // ---- pattern_strip ----
  c("pattern.no-growth", "This pattern grows! Each new group has one more than the group before it.", "It grows: one more each time.", "📈", "drop-to-concrete"),
  c("pattern.incomplete", "There is still an empty spot. Say the pattern out loud and fill every spot.", "Fill every empty spot.", "🪺", "stay"),
  c("pattern.one-kind", "A pattern changes as it goes. Point to each piece and say its name, then look for what comes after it.", "A pattern changes: say each piece's name.", "🔁", "drop-to-concrete"),
  c("pattern.out-of-order", "You picked the right pieces! Now check their order. Which one comes first in the part that repeats?", "Right pieces! Now check the order.", "🔀", "stay"),

  // ---- sort_bins ----
  c("sort.left-out", "Some pieces still need a home. Move each one, one at a time.", "Some pieces still need a home.", "🧺", "stay"),
  c("sort.wrong-bin", "Look at each basket's picture and word. Does every piece match its basket?", "Check each piece matches its basket's picture.", "🏷️", "drop-to-concrete"),
  c("sort.miscounted", "Every piece is in the right place! Now count again, touching each one once.", "Count again, touching each one once.", "🔢", "stay"),

  // ---- number_bond ----
  c("bond.gave-whole", "That is the whole, the top one. A part is smaller. How many are left for the empty part?", "That is the whole. Find the part that is left.", "🧩", "drop-to-concrete"),
  c("bond.added-parts", "That is too many. The two parts together make the whole. Take the part you see away from the whole.", "Two parts make the whole. A part is less than the whole.", "➖", "drop-to-concrete"),
  c("bond.returned-part", "That is just one part. The whole has both parts in it. Put both parts together.", "The whole holds both parts. Put them together.", "➕", "stay"),
  c("bond.off-by-one", "So close! Count them one more time, slowly.", "So close — count them again.", "🔢", "stay"),

  // ---- quick_look ----
  c("quicklook.one-group", "You saw one group. Look again. There is another group too. Put the groups together.", "You saw one group. Find the other group too.", "👀", "stay"),
  c("quicklook.off-by-one", "So close! Look at the groups again, then count on.", "So close — look at the groups again.", "🔢", "stay"),

  // ---- clock_time ----
  c("clock.off-by-minutes", "So close! Count the minutes by fives, then ones.", "Almost — recount the minutes.", "⏰", "stay"),
  c("clock.elapsed-error", "Count forward from the start time to the end time in easy jumps.", "Jump from start time to end time.", "🕒", "drop-to-concrete"),
  c("clock.swapped-hands", "The short hand shows the hour. The long hand shows the minutes.", "Short hand = hour. Long hand = minutes.", "🔄", "drop-to-concrete"),
  c("clock.wrong-hour", "Look at the short hour hand first. Which number did it just pass?", "Check the short hour hand first.", "🕐", "stay"),
  c("clock.wrong-minute", "Skip count by fives around the clock to read the long minute hand.", "Count by fives for the long hand.", "⏱️", "stay"),

  // ---- shape_forge ----
  c("shape.wrong-count", "Trace around the shape and count each side or corner once.", "Trace and count each side or corner.", "🔷", "stay"),
  c("shape.wrong-category", "Check the shape's sides, corners, and flat or solid form.", "Match by sides, corners, and form.", "🔺", "drop-to-concrete"),

  // ---- array_grid ----
  c("array.area-for-perimeter", "Perimeter goes all the way around the outside edge, not the squares inside.", "Perimeter is the outside edge.", "📐", "drop-to-concrete"),
  c("array.perimeter-for-area", "Area counts every square covering the inside, not the edge.", "Area counts all squares inside.", "▦", "drop-to-concrete"),
  c("array.added-dimensions", "We need rows times columns — count every full row, not just one row plus one column.", "Multiply rows by columns.", "✖️", "drop-to-concrete"),
  c("array.miscounted", "Count one row at a time and skip count down the grid.", "Recount row by row.", "🔢", "stay"),

  // ---- fraction_bar ----
  c("fraction.wrong-comparison", "Line up both fraction bars from zero and look at which shaded part reaches farther.", "Compare the length of both bars.", "📊", "drop-to-concrete"),
  c("fraction.wrong-denominator", "The bottom number tells how many equal parts make one whole.", "Bottom = equal parts in one whole.", "½", "drop-to-concrete"),
  c("fraction.wrong-numerator", "The top number counts how many equal parts are shaded.", "Top = shaded equal parts.", "🧱", "stay"),

  // ---- coin_tray ----
  c("coin.off-by-small", "So close! Check the small coins — nickels are five cents and pennies are one cent.", "Almost — recount nickels and pennies.", "🪙", "stay"),
  c("coin.overpaid", "That is too much money. Take away a coin and recount from the biggest coin.", "Too much — remove a coin.", "💰", "stay"),
  c("coin.underpaid", "We need a little more. Start with the biggest coins first and count on.", "Need more — add biggest coins first.", "💵", "stay"),

  // ---- coordinate_grid ----
  c("coord.swapped-xy", "Walk across the bottom axis first, then climb straight up.", "Across first (x), then up (y).", "↗️", "drop-to-concrete"),
  c("coord.off-point", "Follow the first number across and the second number up until the lines meet.", "Follow x across and y up.", "📍", "stay"),

  // ---- reading ----
  c("reading.not-rhyme", "Say both words aloud and listen to their ending sounds. Rhymes end the same way.", "Listen for the same ending sound.", "🎵", "drop-to-concrete"),
  c("reading.wrong-match", "Look closely at the cue and say each choice aloud before choosing.", "Say each choice and match carefully.", "🔤", "stay"),
  c("syllable.off-by-one", "So close! Say the word slowly and tap the drum once for each beat.", "Tap slowly — one beat per part.", "🥁", "stay"),
  c("syllable.wrong-count", "Put your hand under your chin and say the word. Count each time it drops.", "Count every beat in the word.", "👏", "drop-to-concrete"),
  c("syllable.wrong-split", "Break the word between beats so each part has a vowel sound.", "Split cleanly between beats.", "✂️", "stay"),
  c("sound.left-out", "Some words still need a pool. Say each word and place every one.", "Place every word into a pool.", "🧺", "stay"),
  c("sound.wrong-bin", "Stretch out the word and listen closely for the target sound.", "Listen for the matching sound.", "👂", "drop-to-concrete"),
  c("phoneme.off-by-one", "Almost! Slide your finger slowly through the word and tap once per sound.", "Stretch the word — one box per sound.", "🔊", "stay"),
  c("phoneme.wrong-count", "Count sounds, not just letters. Some letter pairs make one single sound.", "Count sounds, not letters.", "📦", "drop-to-concrete"),
  c("phoneme.wrong-sound", "Say each sound in order from start to finish and check each box.", "Check each sound in order.", "🔎", "stay"),
  c("word.wrong-length", "Check how many sounds are in the target word and use one tile per sound.", "Check the number of tiles.", "🧩", "stay"),
  c("word.wrong-letter", "Read your built word out loud, sound by sound, and swap the letter that differs.", "Sound it out and swap one tile.", "🔤", "stay"),
  c("sentence.wrong-order", "Read your sentence out loud. Who is it about, and what happens next?", "Read aloud to check the order.", "📖", "stay"),
  c("sentence.wrong-choice", "Check the passage clue again and pick the choice that matches the words.", "Re-read the clue in the passage.", "💡", "stay"),

  // ---- science ----
  c("science.wrong-variable", "Test one change at a time and watch what happens in the lab.", "Try changing one thing and observe.", "🔬", "drop-to-concrete"),
  c("science.wrong-explanation", "Use what you just observed to choose the explanation that matches the evidence.", "Match your answer to what you saw.", "📝", "stay"),
  c("science.left-out", "Every card needs a group. Look at each clue and sort all the cards.", "Sort every card into a group.", "🧺", "stay"),
  c("science.wrong-bin", "Check the clue on each card and match it to the group with the same trait.", "Check each card's trait.", "🏷️", "drop-to-concrete"),
];

export const CORRECTIONS: Record<string, Correction> = Object.fromEntries(ENTRIES.map((e) => [e.tag, e]));

/** Look up a correction; tolerant of an undefined tag (generic-feedback path). */
export function correctionFor(tag: string | undefined): Correction | undefined {
  if (tag === undefined) return undefined;
  return CORRECTIONS[tag];
}
