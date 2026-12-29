/**
 * Curated PK–5 Reading content packs (zero microphone) for Word Waterfall (PK–K),
 * Alphabet Orchard (K–2), and Storybook Town (Grade 1–5). Every item satisfies
 * strict 1-animal = 1-activity-type (`item.place === place.id && item.type === place.activityType`).
 */

import type { Activity, CpaLevel, GradeLevel } from "../core/types";
import { PRODUCIBLE_TAGS } from "../player/diagnose";

const tier = (i: number, n: number): CpaLevel => (i < n / 3 ? "concrete" : i < (2 * n) / 3 ? "pictorial" : "abstract");

function matchItem(
  id: string,
  place: string,
  grade: GradeLevel,
  skill: string,
  mode: "rhyme" | "letter" | "sight" | "decode",
  cue: string,
  options: [string, string, string],
  answer: string,
  cpa: CpaLevel,
): Activity {
  return {
    id,
    type: "rhyme_match",
    mode,
    cue,
    cueWord: cue,
    choices: options.map((label) => ({ id: label, label, word: label })),
    answerId: answer,
    skills: [skill],
    cpa,
    place,
    grade,
    promptAudio: `${id.replace(/:/g, ".")}`,
    misconceptionTags: PRODUCIBLE_TAGS.rhyme_match,
  };
}

function wordBuildItem(
  id: string,
  place: string,
  grade: GradeLevel,
  skill: string,
  mode: "blend" | "swap" | "cvc" | "chain" | "vowel",
  targetWord: string,
  tiles: string[],
  cpa: CpaLevel,
  startWord?: string,
  cue?: string,
): Activity {
  return {
    id,
    type: "word_build",
    mode,
    targetWord,
    tiles,
    ...(startWord ? { startWord } : {}),
    ...(cue ? { cue } : {}),
    skills: [skill],
    cpa,
    place,
    grade,
    promptAudio: `${id.replace(/:/g, ".")}`,
    misconceptionTags: PRODUCIBLE_TAGS.word_build,
  };
}

export function wordWaterfallItems(): Activity[] {
  const items: Activity[] = [];

  // 1. Rhyme Rocks (PK, dash, rhyme_match)
  const rhymes: [string, [string, string, string], string][] = [
    ["cat", ["hat", "sun", "cup"], "hat"], ["bee", ["tree", "dog", "bag"], "tree"],
    ["frog", ["log", "pan", "bed"], "log"], ["star", ["car", "lip", "top"], "car"],
    ["bug", ["rug", "hat", "fin"], "rug"], ["map", ["cap", "box", "ten"], "cap"],
    ["fox", ["box", "web", "jam"], "box"], ["hen", ["pen", "mop", "pig"], "pen"],
    ["fan", ["van", "pot", "bug"], "van"], ["bed", ["red", "sip", "cow"], "red"],
    ["pig", ["wig", "hat", "run"], "wig"], ["pot", ["cot", "nap", "fin"], "cot"],
    ["sun", ["run", "mat", "tip"], "run"], ["bell", ["shell", "dog", "cap"], "shell"],
  ];
  rhymes.forEach(([cue, opts, ans], i) =>
    items.push(matchItem(`water:rhyme:${i}`, "rhyme_rocks", "PK", "reading.pa.rhyme", "rhyme", cue, opts, ans, tier(i, rhymes.length))),
  );

  // 2. Drum Ledge (PK, kip, syllable_drum, mode: "clap")
  const claps: [string, string[]][] = [
    ["sun", ["sun"]], ["cat", ["cat"]], ["tree", ["tree"]], ["frog", ["frog"]],
    ["ap-ple", ["ap", "ple"]], ["rab-bit", ["rab", "bit"]], ["tur-tle", ["tur", "tle"]],
    ["riv-er", ["riv", "er"]], ["flow-er", ["flow", "er"]], ["ba-na-na", ["ba", "na", "na"]],
    ["oc-to-pus", ["oc", "to", "pus"]], ["el-e-phant", ["el", "e", "phant"]],
    ["but-ter-fly", ["but", "ter", "fly"]], ["wa-ter-mel-on", ["wa", "ter", "mel", "on"]],
  ];
  claps.forEach(([raw, syllables], i) => {
    const word = raw.replace(/-/g, "");
    items.push({ id: `water:clap:${i}`, type: "syllable_drum", mode: "clap", word, syllables, skills: ["reading.pa.syllable"], cpa: tier(i, claps.length), place: "drum_ledge", grade: "PK", promptAudio: `water.clap.${word}`, misconceptionTags: PRODUCIBLE_TAGS.syllable_drum });
  });

  // 3. Sound Pools (K, paddle, sound_sort)
  const sorts: ["initial" | "final" | "medial", string, string[], [string, string][]][] = [
    ["initial", "reading.pa.initial", ["/m/", "/s/"], [["map", "/m/"], ["mat", "/m/"], ["sun", "/s/"], ["sit", "/s/"]]],
    ["initial", "reading.pa.initial", ["/b/", "/p/"], [["bat", "/b/"], ["bed", "/b/"], ["pan", "/p/"], ["pig", "/p/"]]],
    ["initial", "reading.pa.initial", ["/t/", "/d/"], [["top", "/t/"], ["ten", "/t/"], ["dog", "/d/"], ["dip", "/d/"]]],
    ["initial", "reading.pa.initial", ["/f/", "/l/"], [["fan", "/f/"], ["fin", "/f/"], ["log", "/l/"], ["lip", "/l/"]]],
    ["initial", "reading.pa.initial", ["/r/", "/n/"], [["rug", "/r/"], ["red", "/r/"], ["net", "/n/"], ["nap", "/n/"]]],
    ["final", "reading.pa.final", ["/t/", "/n/"], [["hat", "/t/"], ["net", "/t/"], ["pan", "/n/"], ["sun", "/n/"]]],
    ["final", "reading.pa.final", ["/g/", "/p/"], [["dog", "/g/"], ["rug", "/g/"], ["cap", "/p/"], ["mop", "/p/"]]],
    ["final", "reading.pa.final", ["/d/", "/m/"], [["bed", "/d/"], ["lid", "/d/"], ["jam", "/m/"], ["ham", "/m/"]]],
    ["final", "reading.pa.final", ["/x/", "/b/"], [["fox", "/x/"], ["box", "/x/"], ["web", "/b/"], ["tub", "/b/"]]],
    ["medial", "reading.pa.medial", ["/a/", "/o/"], [["cat", "/a/"], ["map", "/a/"], ["hot", "/o/"], ["dog", "/o/"]]],
    ["medial", "reading.pa.medial", ["/i/", "/u/"], [["pig", "/i/"], ["fin", "/i/"], ["sun", "/u/"], ["bug", "/u/"]]],
    ["medial", "reading.pa.medial", ["/e/", "/a/"], [["bed", "/e/"], ["hen", "/e/"], ["fan", "/a/"], ["bag", "/a/"]]],
  ];
  sorts.forEach(([mode, skill, bins, pairs], i) => {
    items.push({ id: `water:sort:${i}`, type: "sound_sort", mode, bins, items: pairs.map(([word, bin], idx) => ({ id: `${i}-${idx}`, word, bin })), skills: [skill], cpa: tier(i, sorts.length), place: "sound_pools", grade: "K", promptAudio: `water.sort.${i}`, misconceptionTags: PRODUCIBLE_TAGS.sound_sort });
  });

  // 4. Box Bridge (K, sal, sound_boxes)
  const boxes: [string, string[]][] = [
    ["at", ["a", "t"]], ["in", ["i", "n"]], ["up", ["u", "p"]], ["cat", ["c", "a", "t"]],
    ["dog", ["d", "o", "g"]], ["sun", ["s", "u", "n"]], ["map", ["m", "a", "p"]], ["pen", ["p", "e", "n"]],
    ["pig", ["p", "i", "g"]], ["hop", ["h", "o", "p"]], ["ship", ["sh", "i", "p"]], ["chat", ["ch", "a", "t"]],
    ["frog", ["f", "r", "o", "g"]], ["lamp", ["l", "a", "m", "p"]],
  ];
  boxes.forEach(([word, phonemes], i) => {
    items.push({ id: `water:box:${i}`, type: "sound_boxes", word, phonemes, boxCount: phonemes.length, skills: ["reading.pa.segment"], cpa: tier(i, boxes.length), place: "box_bridge", grade: "K", promptAudio: `water.box.${word}`, misconceptionTags: PRODUCIBLE_TAGS.sound_boxes });
  });

  // 5. Slide Rapids (K, ripple, word_build, mode: "blend")
  const blends: [string, string[]][] = [
    ["cat", ["c", "at", "m", "op"]], ["hat", ["h", "at", "p", "in"]], ["mat", ["m", "at", "s", "un"]],
    ["log", ["l", "og", "d", "ip"]], ["dog", ["d", "og", "b", "at"]], ["pig", ["p", "ig", "t", "op"]],
    ["sun", ["s", "un", "r", "ed"]], ["run", ["r", "un", "f", "an"]], ["cup", ["c", "up", "h", "en"]],
    ["pen", ["p", "en", "n", "ut"]], ["fan", ["f", "an", "w", "ig"]], ["mop", ["m", "op", "j", "am"]],
    ["bed", ["b", "ed", "l", "og"]], ["web", ["w", "eb", "c", "up"]],
  ];
  blends.forEach(([target, tiles], i) =>
    items.push(wordBuildItem(`water:blend:${i}`, "slide_rapids", "K", "reading.pa.blend", "blend", target, tiles, tier(i, blends.length), undefined, "Slide the sounds together!")),
  );

  // 6. Swap Spring (K, nell, word_build, mode: "swap")
  const swaps: [string, string, string[]][] = [
    ["hat", "hot", ["h", "o", "t", "a"]], ["cat", "bat", ["b", "a", "t", "c"]],
    ["dog", "log", ["l", "o", "g", "d"]], ["pan", "pin", ["p", "i", "n", "a"]],
    ["sun", "fun", ["f", "u", "n", "s"]], ["bed", "red", ["r", "e", "d", "b"]],
    ["mop", "top", ["t", "o", "p", "m"]], ["pig", "dig", ["d", "i", "g", "p"]],
    ["bag", "bug", ["b", "u", "g", "a"]], ["pot", "pet", ["p", "e", "t", "o"]],
    ["lip", "lap", ["l", "a", "p", "i"]], ["fan", "fin", ["f", "i", "n", "a"]],
    ["map", "mat", ["m", "a", "t", "p"]], ["cup", "cut", ["c", "u", "t", "p"]],
  ];
  swaps.forEach(([start, target, tiles], i) =>
    items.push(wordBuildItem(`water:swap:${i}`, "swap_spring", "K", "reading.pa.substitute", "swap", target, tiles, tier(i, swaps.length), start, `Change ${start} into ${target}`)),
  );

  return items;
}

export function alphabetOrchardItems(): Activity[] {
  const items: Activity[] = [];

  // 1. Letter Garden (K, bea, rhyme_match, mode: "letter")
  const letters: [string, [string, string, string], string, string][] = [
    ["A", ["a", "e", "o"], "a", "reading.print.letters"], ["B", ["b", "d", "p"], "b", "reading.print.letters"],
    ["C", ["c", "g", "o"], "c", "reading.print.letters"], ["D", ["d", "b", "q"], "d", "reading.print.letters"],
    ["M", ["m", "w", "n"], "m", "reading.print.letters"], ["S", ["s", "z", "c"], "s", "reading.print.letters"],
    ["T", ["t", "f", "l"], "t", "reading.print.letters"], ["P", ["p", "q", "b"], "p", "reading.print.letters"],
    ["/m/", ["m", "t", "s"], "m", "reading.phon.letter_sound"], ["/s/", ["s", "b", "p"], "s", "reading.phon.letter_sound"],
    ["/t/", ["t", "m", "f"], "t", "reading.phon.letter_sound"], ["/f/", ["f", "d", "g"], "f", "reading.phon.letter_sound"],
    ["/b/", ["b", "n", "l"], "b", "reading.phon.letter_sound"], ["/k/", ["k", "r", "v"], "k", "reading.phon.letter_sound"],
    ["/p/", ["p", "h", "z"], "p", "reading.phon.letter_sound"], ["/g/", ["g", "t", "w"], "g", "reading.phon.letter_sound"],
  ];
  letters.forEach(([cue, opts, ans, skill], i) =>
    items.push(matchItem(`orchard:letter:${i}`, "letter_garden", "K", skill, "letter", cue, opts, ans, tier(i, letters.length))),
  );

  // 2. Tile Workshop (G1, nutmeg, word_build, mode: "cvc")
  const cvc = ["cat", "dog", "sun", "hat", "map", "bed", "pig", "fox", "cup", "log", "net", "bug", "jam", "van"];
  cvc.forEach((word, i) =>
    items.push(wordBuildItem(`orchard:cvc:${i}`, "tile_workshop", "1", "reading.phon.cvc_build", "cvc", word, [...word.split(""), "e"], tier(i, cvc.length), undefined, "Build the word with letter tiles.")),
  );

  // 3. Word Ladder (G1, inchy, word_build, mode: "chain")
  const chains: [string, string][] = [
    ["cat", "cot"], ["cot", "dot"], ["dot", "dog"], ["dog", "log"], ["log", "leg"],
    ["leg", "beg"], ["beg", "big"], ["big", "pig"], ["pig", "pin"], ["pin", "pan"],
    ["pan", "man"], ["man", "map"], ["map", "cap"], ["cap", "cup"],
  ];
  chains.forEach(([start, target], i) =>
    items.push(wordBuildItem(`orchard:chain:${i}`, "word_ladder", "1", "reading.phon.word_chain", "chain", target, [...new Set([...start.split(""), ...target.split("")])], tier(i, chains.length), start, `Change one letter from ${start}`)),
  );

  // 4. Vowel Switch (G2, hazel, word_build, mode: "vowel")
  const vowels: [string, string][] = [
    ["cap", "cape"], ["tap", "tape"], ["mat", "mate"], ["rat", "rate"], ["hop", "hope"],
    ["not", "note"], ["rod", "rode"], ["fin", "fine"], ["kit", "kite"], ["bit", "bite"],
    ["cub", "cube"], ["tub", "tube"], ["pet", "pete"], ["can", "cane"],
  ];
  vowels.forEach(([start, target], i) =>
    items.push(wordBuildItem(`orchard:vowel:${i}`, "vowel_switch", "2", "reading.phon.vowels", "vowel", target, [...target.split(""), "o"], tier(i, vowels.length), start, `Switch ${start} to a long vowel`)),
  );

  // 5. Digraph Docks (G2, dabble, sound_sort, mode: "digraph")
  const digraphSets: [string[], [string, string][]][] = [
    [["sh", "ch"], [["ship", "sh"], ["shell", "sh"], ["chin", "ch"], ["chat", "ch"]]],
    [["th", "wh"], [["thin", "th"], ["that", "th"], ["when", "wh"], ["whip", "wh"]]],
    [["sh", "th"], [["fish", "sh"], ["dish", "sh"], ["bath", "th"], ["math", "th"]]],
    [["ch", "wh"], [["chop", "ch"], ["rich", "ch"], ["what", "wh"], ["whiz", "wh"]]],
    [["sh", "ck"], [["shed", "sh"], ["shop", "sh"], ["duck", "ck"], ["sock", "ck"]]],
    [["ch", "ck"], [["chick", "ch"], ["bench", "ch"], ["rock", "ck"], ["pack", "ck"]]],
    [["th", "ph"], [["moth", "th"], ["path", "th"], ["phone", "ph"], ["graph", "ph"]]],
    [["sh", "ch"], [["brush", "sh"], ["flash", "sh"], ["chest", "ch"], ["lunch", "ch"]]],
    [["th", "wh"], [["think", "th"], ["three", "th"], ["wheel", "wh"], ["whale", "wh"]]],
    [["ch", "th"], [["chain", "ch"], ["cheek", "ch"], ["thumb", "th"], ["thick", "th"]]],
    [["sh", "wh"], [["shark", "sh"], ["sheep", "sh"], ["whisk", "wh"], ["wheat", "wh"]]],
    [["ck", "ph"], [["clock", "ck"], ["brick", "ck"], ["photo", "ph"], ["dolphin", "ph"]]],
    [["sh", "th"], [["wish", "sh"], ["wash", "sh"], ["tooth", "th"], ["both", "th"]]],
    [["ch", "ck"], [["match", "ch"], ["beach", "ch"], ["truck", "ck"], ["stick", "ck"]]],
  ];
  digraphSets.forEach(([bins, pairs], i) => {
    items.push({ id: `orchard:digraph:${i}`, type: "sound_sort", mode: "digraph", bins, items: pairs.map(([word, bin], idx) => ({ id: `${i}-${idx}`, word, bin })), skills: ["reading.phon.digraphs"], cpa: tier(i, digraphSets.length), place: "digraph_docks", grade: "2", promptAudio: `orchard.digraph.${i}`, misconceptionTags: PRODUCIBLE_TAGS.sound_sort });
  });

  return items;
}

export function storybookTownItems(): Activity[] {
  const items: Activity[] = [];

  // 1. Sight Word Stones (G1, penny, rhyme_match, mode: "sight")
  const sight: [string, [string, string, string], string][] = [
    ["the", ["the", "ten", "tap"], "the"], ["said", ["said", "sand", "sad"], "said"],
    ["was", ["was", "saw", "wag"], "was"], ["are", ["are", "arm", "ant"], "are"],
    ["you", ["you", "yes", "yet"], "you"], ["they", ["they", "then", "that"], "they"],
    ["have", ["have", "hat", "ham"], "have"], ["from", ["from", "frog", "for"], "from"],
    ["come", ["come", "cone", "cop"], "come"], ["some", ["some", "sum", "sun"], "some"],
    ["were", ["were", "wet", "web"], "were"], ["one", ["one", "own", "oat"], "one"],
    ["does", ["does", "dog", "dot"], "does"], ["what", ["what", "when", "with"], "what"],
  ];
  sight.forEach(([cue, opts, ans], i) =>
    items.push(matchItem(`town:sight:${i}`, "sight_word_stones", "1", "reading.words.sight", "sight", cue, opts, ans, tier(i, sight.length))),
  );

  // 2. Picture Match Market (G2, roxie, rhyme_match, mode: "decode")
  const decode: [string, [string, string, string], string][] = [
    ["apple", ["apple", "apron", "acorn"], "apple"], ["boat", ["boat", "boot", "bolt"], "boat"],
    ["cloud", ["cloud", "clown", "clap"], "cloud"], ["train", ["train", "trail", "trap"], "train"],
    ["bread", ["bread", "break", "brick"], "bread"], ["spoon", ["spoon", "spool", "spin"], "spoon"],
    ["whale", ["whale", "wheel", "while"], "whale"], ["grape", ["grape", "grade", "grass"], "grape"],
    ["smile", ["smile", "smell", "small"], "smile"], ["plant", ["plant", "plate", "plane"], "plant"],
    ["shark", ["shark", "sharp", "shade"], "shark"], ["chair", ["chair", "chain", "chalk"], "chair"],
    ["stone", ["stone", "store", "stove"], "stone"], ["bench", ["bench", "beach", "beech"], "bench"],
  ];
  decode.forEach(([cue, opts, ans], i) =>
    items.push(matchItem(`town:decode:${i}`, "picture_match_market", "2", "reading.words.decode", "decode", cue, opts, ans, tier(i, decode.length))),
  );

  // 3. Syllable Mill (G3, millie, syllable_drum, mode: "split")
  const splits: [string, string[], string[][]][] = [
    ["pumpkin", ["pump", "kin"], [["pump", "kin"], ["pu", "mpkin"]]],
    ["rabbit", ["rab", "bit"], [["rab", "bit"], ["ra", "bbit"]]],
    ["basket", ["bas", "ket"], [["bas", "ket"], ["ba", "sket"]]],
    ["garden", ["gar", "den"], [["gar", "den"], ["ga", "rden"]]],
    ["window", ["win", "dow"], [["win", "dow"], ["wi", "ndow"]]],
    ["napkin", ["nap", "kin"], [["nap", "kin"], ["na", "pkin"]]],
    ["sunset", ["sun", "set"], [["sun", "set"], ["su", "nset"]]],
    ["kitten", ["kit", "ten"], [["kit", "ten"], ["ki", "tten"]]],
    ["picnic", ["pic", "nic"], [["pic", "nic"], ["pi", "cnic"]]],
    ["wonder", ["won", "der"], [["won", "der"], ["wo", "nder"]]],
    ["market", ["mar", "ket"], [["mar", "ket"], ["ma", "rket"]]],
    ["planet", ["plan", "et"], [["plan", "et"], ["pla", "net"]]],
    ["rocket", ["rock", "et"], [["rock", "et"], ["ro", "cket"]]],
    ["lantern", ["lan", "tern"], [["lan", "tern"], ["la", "ntern"]]],
  ];
  splits.forEach(([word, syllables, choices], i) => {
    items.push({
      id: `town:split:${i}`,
      type: "syllable_drum",
      mode: "split",
      word,
      syllables,
      choices,
      skills: ["reading.words.multisyllable"],
      cpa: tier(i, splits.length),
      place: "syllable_mill",
      grade: "3",
      promptAudio: `town.split.${word}`,
      misconceptionTags: PRODUCIBLE_TAGS.syllable_drum,
    });
  });

  // 4. Act-It-Out Stage (G4, ollie, sentence_build)
  const sentences: string[][] = [
    ["The", "cat", "naps."], ["A", "frog", "hops", "high."], ["We", "read", "every", "day."],
    ["Birds", "sing", "in", "trees."], ["The", "moon", "glows", "bright."], ["Fish", "swim", "together."],
    ["Otters", "float", "on", "water."], ["Rain", "fills", "the", "pond."], ["Bees", "gather", "sweet", "nectar."],
    ["Wind", "moves", "soft", "clouds."], ["Seeds", "grow", "into", "plants."], ["Snow", "covers", "tall", "peaks."],
    ["Bats", "fly", "at", "night."], ["Friends", "share", "good", "books."],
  ];
  sentences.forEach((ans, i) => {
    const shuffled = [...ans.slice(1), ans[0]];
    items.push({
      id: `town:stage:${i}`,
      type: "sentence_build",
      mode: "build",
      question: "Put the words in order to make a clear sentence.",
      tokens: shuffled,
      answerTokens: ans,
      skills: ["reading.text.sentences"],
      cpa: tier(i, sentences.length),
      place: "act_it_out_stage",
      grade: "4",
      promptAudio: `town.stage.${i}`,
      misconceptionTags: PRODUCIBLE_TAGS.sentence_build,
    });
  });

  // 5. Echo Library (G5, mimi, sentence_build, mode: "comprehend")
  const stories: [string, string, [string, string, string], string][] = [
    ["Mimi heard a soft song and perched high on the oak branch.", "Where did Mimi perch?", ["oak branch", "river bank", "stone wall"], "oak branch"],
    ["After the morning rain, puddles shimmered along the library path.", "What appeared after the rain?", ["puddles", "snowbanks", "leaves"], "puddles"],
    ["Benny stacked mud and sticks to slow the rushing stream.", "What did Benny build with?", ["mud and sticks", "shells and sand", "leaves and moss"], "mud and sticks"],
    ["The lanterns glowed warmly as the town gathered for story hour.", "Why did the town gather?", ["story hour", "rain storm", "boat race"], "story hour"],
    ["Lumi rested on a cool crater rim beneath the silver stars.", "Where did Lumi rest?", ["crater rim", "sunny beach", "pine log"], "crater rim"],
    ["Penny flew home swiftly before the dusk clouds turned purple.", "When did Penny fly home?", ["before dusk", "at noon", "after midnight"], "before dusk"],
    ["A tiny seed sprouted once sunlight warmed the damp soil.", "What helped the seed sprout?", ["sunlight and damp soil", "cold wind", "dry rocks"], "sunlight and damp soil"],
    ["Tilly dug a cool burrow to escape the bright desert afternoon.", "Why did Tilly dig a burrow?", ["escape the heat", "watch the rain", "hide acorns"], "escape the heat"],
    ["Atlas braided tall bamboo stalks into a sturdy counting tower.", "What did Atlas braid?", ["bamboo stalks", "cloud puffs", "pine cones"], "bamboo stalks"],
    ["Orbit timed the glowing planets as they circled the golden ring.", "What did Orbit time?", ["glowing planets", "falling leaves", "river boats"], "glowing planets"],
    ["The brave tram rang its brass bell at every cobblestone stop.", "What rang at each stop?", ["brass bell", "wind chime", "log drum"], "brass bell"],
    ["Hattie stood completely still until the minnow swam close.", "Why did Hattie stand still?", ["to catch the minnow", "to sleep", "to warm up"], "to catch the minnow"],
    ["Patch sorted copper gears and smooth pebbles into neat bins.", "How did Patch organize?", ["into neat bins", "under the rug", "up the tree"], "into neat bins"],
    ["Inky followed the glowing pearls straight down the cave wall.", "What lit the cave wall?", ["glowing pearls", "paper kites", "apple blossoms"], "glowing pearls"],
  ];
  stories.forEach(([passage, question, opts, ans], i) => {
    items.push({
      id: `town:echo:${i}`,
      type: "sentence_build",
      mode: "comprehend",
      passage,
      question,
      tokens: [],
      answerTokens: [ans],
      choices: opts.map((label) => ({ id: label, label })),
      answerId: ans,
      skills: ["reading.text.fluency"],
      cpa: tier(i, stories.length),
      place: "echo_library",
      grade: "5",
      promptAudio: `town.echo.${i}`,
      misconceptionTags: PRODUCIBLE_TAGS.sentence_build,
    });
  });

  return items;
}

export function readingItems(): Activity[] {
  return [...wordWaterfallItems(), ...alphabetOrchardItems(), ...storybookTownItems()];
}
