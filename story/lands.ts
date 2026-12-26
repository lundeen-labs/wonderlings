/**
 * The lands of the Wonderlings World, in story order (design and research: `docs/design/story-bible.md`
 * and `docs/product/world-design.md`). Fourteen lands: eight of math (1 to 8), three of reading
 * (9 to 11: Word Waterfall, Alphabet Orchard, Storybook Town) and three of science (12 to 14:
 * Discovery Grove, Tinker Canyon, Rainy Wetlands). Every id is also in `world/graph.ts` `WORLD_LANDS`.
 *
 * The Jungle is open: its four live places are the world map's regions, with the same ids and skills
 * (`rewards/catalog.ts`). Its five new areas (Jaguar Rocks, Toucan Treetops, Hammock Hollow, Butterfly
 * Meadow, Journey's one place, and Parrot Perch, Echo's one place, both 2026-12-10) are
 * `charted: true`: designed, shown as being painted, and counted toward nothing until they ship
 * (`livePlaces` below is how every reader skips them). The other thirteen lands are charted: each has
 * its places, guides, stages, props, vehicle and souvenir decided, and its skills in `skills.ts`; it
 * opens when its skills have activities and its paintings are drawn.
 *
 * Every guide's fact is a true, child-simple fact about the real animal, with the zoo, aquarium,
 * museum or National Geographic page that says it.
 *
 * Order (Tyler, 2026-10-17: aquatic, flying, desert, mountains): the Coral Reef follows the Jungle
 * because subtraction is the next Grade 1 core; the Sky Isles and the Desert teach the measurement
 * and shape strands; the Mountains carry base ten to 1000; the Savanna's herds and nests are equal
 * groups (multiplication); the Polar Ice's floes cut into equal parts are fractions; Starlit Space is
 * the finale, where every land's souvenir becomes a part of the Star Rocket.
 *
 * Copy follows the writing rules in the bible: short sentences, present tense, "you" and "we", one
 * math word at a time, no idioms, process praise only.
 */

import { REGIONS } from "../rewards/catalog";
import type { Guide, Land, Place } from "./types";
import { castInfo } from "../game/characters/roster"; // every animal's name
import { isDrawn } from "../game/characters/types"; // whether an animal's frames ship

const region = (id: string) => {
  const r = REGIONS.find((x) => x.id === id);
  if (!r) throw new Error(`story: unknown jungle region ${id}`);
  return r;
};

const jungle = (id: string, rest: Omit<Place, "id" | "name" | "skills">): Place => ({
  id,
  name: region(id).name,
  skills: region(id).skills,
  ...rest,
});

/** A guide as written here: its cast id and its words; the name and the sprite come from the roster. */
type GuideInput = Omit<Guide, "name" | "sprite">;

/**
 * A place's guide. Input: the guide's cast id, real animal, sound, catchphrase and sourced fact. Returns the
 * Guide with its full name from the roster ("Shelly the Hermit Crab") and its sprite when the animal is drawn.
 * Changes nothing.
 */
const guide = (g: GuideInput): Guide => ({ ...g, name: castInfo(g.cast).fullName, ...(isDrawn(g.cast) ? { sprite: g.cast } : {}) }); // name from the roster, sprite once drawn

/** A cast guide without the catchphrase, which changes with the place (each place's favour has its own). */
type CastGuide = Omit<GuideInput, "catchphrase">;

/**
 * One cast guide in one place: the animal's shared cast id, sound and sourced fact, plus this place's
 * catchphrase. Input: the guide's base and the catchphrase. Returns the guide's input. Changes nothing.
 */
const cast = (base: CastGuide, catchphrase: string): GuideInput => ({ ...base, catchphrase }); // the base with this place's catchphrase

// The jungle cast guides of the Jungle's five new areas, each with a fact checked against the page in factSource.
const ZEN_HANG: CastGuide = {
  cast: "zen", // Zen the Sloth
  animal: "Sloth", // the real animal
  sound: "Mmm, slowly.", // Zen's soft, slow sound
  fact: "A sloth hangs upside down to eat and to sleep.", // Smithsonian's National Zoo: hangs upside down sleeping and eating
  factSource: "https://nationalzoo.si.edu/animals/two-toed-sloth", // the page that says it
};
const PALETTE_BEAK: CastGuide = {
  cast: "palette", // Palette the Toucan
  animal: "Toucan", // the real animal
  sound: "Kraa!", // Palette's croaking call
  fact: "A toucan's big beak is light. It can sit on thin branches to reach fruit.", // San Diego Zoo: a light bill lets it perch on the thinnest branches
  factSource: "https://animals.sandiegozoo.org/animals/toucan", // the page that says it
};
const JOURNEY_WINGS: CastGuide = {
  cast: "journey", // Journey the Butterfly
  animal: "Butterfly", // the real animal
  sound: "Flutter, flutter!", // Journey's soft wingbeat
  fact: "A butterfly tastes with its feet.", // San Diego Zoo: butterflies have taste receptors on their feet
  factSource: "https://animals.sandiegozoo.org/animals/butterfly", // the page that says it
};
const ECHO_SQUAWK: CastGuide = {
  cast: "echo", // Echo the Parrot (a scarlet macaw)
  animal: "Parrot", // the real animal
  sound: "Squawk! Squawk!", // Echo's call, said twice like an echo
  fact: "A parrot climbs with its beak. It holds on like a third foot.", // Lincoln Children's Zoo, scarlet macaw: "Use beak as a third foot when climbing" (UNVERIFIED: seen only in a search snippet, the page was not opened; confirm before Parrot Perch opens)
  factSource: "https://www.lincolnzoo.org/animals/birds/macaw.html", // the page that is said to say it (not yet opened)
};
const SAGE_SPOTS: CastGuide = {
  cast: "sage", // Sage the Jaguar
  animal: "Jaguar", // the real animal
  sound: "Mrrr.", // Sage's soft growl
  fact: "Every jaguar has its own pattern of spots.", // San Diego Zoo: "Each jaguar's spot pattern is unique"
  factSource: "https://animals.sandiegozoo.org/animals/jaguar", // the page that says it
};

export const LANDS: readonly Land[] = [
  {
    id: "jungle",
    order: 1,
    name: "Wonderlings Jungle",
    status: "open",
    teaches: "Counting, comparing, making ten, adding within 20, tens and ones, and what the equals sign means.",
    vehicle: "On foot, along the sandy path.",
    souvenir: "the jungle compass",
    palette: "Leaf green, banana yellow, pond blue, warm sand.",
    ambient: "Water ripples and glints, leaves sway, sun rays and pollen drift.",
    sound: "Birdsong, a soft marimba, frogs at the pond.",
    arrival: "Welcome to the jungle! The Wonderlings are hiding here.",
    farewell: "You helped every friend in the jungle! The jungle compass shows the way to the sea.",
    places: [
      jungle("number_meadow", {
        topic: "Counting", // the topic card over the guide: MATH · Counting
        guide: guide({
          cast: "beaker", // Beaker the Monkey
          animal: "Monkey",
          sound: "Ooh!",
          catchphrase: "Wow, let's count!",
          fact: "Monkeys use their hands and feet to hold things. Some can hold on with their tails too.",
          factSource: "https://animals.sandiegozoo.org/animals/monkey",
        }),
        stage: "A round wooden platform in a ring of banana trees.",
        props: "Bananas in baskets, bunches to compare.",
        need: "Beaker's baskets are empty. Can you fill them?",
        thanks: "My baskets are full! You counted every banana, one at a time.",
      }),
      jungle("fact_forest", {
        topic: "Adding to 20", // the topic card over the guide: MATH · Adding to 20
        guide: guide({
          cast: "rhythm", // Rhythm the Frog
          animal: "Frog",
          sound: "Plip, plop!",
          catchphrase: "Hop, hop, hooray!",
          fact: "A frog starts life as a tadpole that swims with a tail.",
          factSource: "https://animals.sandiegozoo.org/animals/frog-and-toad", // San Diego Zoo: eggs hatch into tadpoles with gills and a tail
        }),
        stage: "A giant lily pad in the middle of the pond.",
        props: "Lily pads in rows of five, coconuts that make ten.",
        need: "Rhythm needs ten on every lily pad row. Let's make ten!",
        thanks: "Every row makes ten! You found the missing part each time.",
      }),
      jungle("place_valley", {
        topic: "Tens & Ones", // the topic card over the guide: MATH · Tens & Ones
        guide: guide({
          cast: "atlas", // Atlas the Gorilla
          animal: "Gorilla",
          sound: "Hmm-hmm.",
          catchphrase: "Let's build it together.",
          fact: "Gorillas build a new nest of leaves to sleep in every night.",
          factSource: "https://animals.sandiegozoo.org/animals/gorilla",
        }),
        stage: "A grassy ledge halfway up the sandstone cliffs.",
        props: "Bamboo bundles of ten, single nuts for ones.",
        need: "Atlas is building a tower. He needs tens and ones.",
        thanks: "The tower stands tall! You put the tens and the ones in their places.",
      }),
      jungle("balance_bay", {
        topic: "Equal Sides", // the topic card over the guide: MATH · Equal Sides
        guide: guide({
          cast: "pixel", // Pixel the Chameleon
          animal: "Chameleon",
          sound: "Blink, blink!",
          catchphrase: "A puzzle for us!",
          fact: "A chameleon moves each eye on its own. It looks two ways at once.",
          factSource: "https://animals.sandiegozoo.org/animals/chameleon",
        }),
        stage: "A mossy rock beside the log seesaw over the river.",
        props: "The log seesaw and river stones to balance it.",
        need: "The seesaw tips! Pixel needs both sides the same.",
        thanks: "The seesaw is balanced! You made both sides equal.",
      }),
      // The Jungle's five new areas (world-design §3 table 1, then Butterfly Meadow and Parrot Perch, 2026-12-10): designed, being painted, not playable yet.
      {
        id: "jaguar_rocks", // stable id (docs/curriculum/architecture.md)
        name: "Jaguar Rocks", // the area's name
        topic: "Quick Looks", // the topic card: MATH · Quick Looks
        charted: true, // designed, not playable yet: counts toward nothing
        guide: guide(cast(SAGE_SPOTS, "One quick look!")), // Sage, whose spots are the quick looks
        stage: "A flat, sunny rock on the jaguar's rocky hill.", // where Sage stands
        props: "Spot cards and dice dots, shown for a moment, to see at a glance.", // what the favours are made of
        skills: ["number_sense.subitize"], // quick looks
        need: "Sage shows his spots for a moment. How many did you see?", // what the place needs
        thanks: "You saw how many in one quick look!", // said when the area is helped
      },
      {
        id: "toucan_treetops", // stable id (docs/curriculum/architecture.md)
        name: "Toucan Treetops", // the area's name
        topic: "Patterns & Sorting", // the topic card: MATH · Patterns & Sorting
        charted: true, // designed, not playable yet: counts toward nothing
        guide: guide(cast(PALETTE_BEAK, "What comes next?")), // Palette, the artist of colours and patterns
        stage: "A painted perch high in the treetops.", // where Palette stands
        props: "Feather patterns to copy and extend; fruit to match and sort into baskets.", // what the favours are made of
        skills: ["number_sense.match", "patterns.repeat", "patterns.extend_create", "data.sort_classify"], // world-design §3; patterns.growing dropped 2026-12-25 (no K-3 standard of its own)
        need: "Palette paints patterns. Can you see what comes next?", // what the place needs
        thanks: "You found the part that repeats, every time!", // said when the area is helped
      },
      {
        id: "hammock_hollow", // stable id (docs/curriculum/architecture.md)
        name: "Hammock Hollow", // the area's name
        topic: "Adding & Taking Away", // the topic card: MATH · Adding & Taking Away
        charted: true, // designed, not playable yet: counts toward nothing
        guide: guide(cast(ZEN_HANG, "Slowly, one at a time.")), // Zen, who drops and gathers coconuts slowly
        stage: "A hammock between two trees in a quiet hollow.", // where Zen hangs
        props: "Coconuts that drop into the hammock and roll out; frogs that hop on and off a log.", // what the favours are made of
        skills: ["operations.join_separate_10", "operations.story_problems_10", "operations.number_bonds_10", "fluency.within_5"], // world-design §3
        need: "Coconuts drop in and roll out. How many does Zen have now?", // what the place needs
        thanks: "You counted what came in and what rolled out!", // said when the area is helped
      },
      {
        id: "butterfly_meadow", // stable id (docs/curriculum/land-alignment.md, Fixed 2026-12-10)
        name: "Butterfly Meadow", // the area's name
        topic: "Heavier & Lighter", // the topic card: MATH · Heavier & Lighter
        charted: true, // designed, not playable yet: counts toward nothing
        guide: guide(cast(JOURNEY_WINGS, "Which one is heavier?")), // Journey, so light she rests on a flower
        stage: "A big daisy in a sunny meadow of flowers.", // where Journey rests
        props: "A flower scale with two petal pans: pebbles, seeds and berries to hold and compare.", // what the favours are made of
        skills: ["measurement.compare_weight"], // K.MD.A.1-2, weight only; length is Kite Ridge's
        need: "Journey's flower scale tips! Which one is heavier?", // what the place needs
        thanks: "You found the heavier one and the lighter one, every time!", // said when the area is helped
      },
      {
        id: "parrot_perch", // stable id (docs/curriculum/land-alignment.md, Fixed 2026-12-10)
        name: "Parrot Perch", // the area's name
        topic: "Above & Below", // the topic card: MATH · Above & Below
        charted: true, // designed, not playable yet: counts toward nothing
        guide: guide(cast(ECHO_SQUAWK, "Where does it go? Where does it go?")), // Echo, who says each position word twice, like an echo
        stage: "A tall jungle tree with branches high and low, and a hollow log at its roots.", // where Echo perches
        props: "A hollow log, a nest and Echo's feathers and fruit to put above, below, beside, in front of or behind.", // what the favours are made of
        skills: ["geometry.position"], // K.G.A.1, position words only; shapes are the Oasis's
        need: "Echo says where things go. Can you put them there?", // what the place needs
        thanks: "Above, below, beside, in front, behind: you put each one in its place!", // said when the area is helped
      },
    ],
  },
  {
    id: "reef",
    order: 2,
    name: "Coral Reef",
    status: "charted",
    teaches: "Parts and whole, subtracting within 20, story problems, adding three numbers, counting to 120, tens more and less, adding and subtracting tens.",
    vehicle: "A little bubble boat, a submarine that dives below the waves.",
    souvenir: "a shiny shell porthole",
    palette: "Sky blue and mint water, lemon sun shafts, coral pink.",
    ambient: "Caustic light on the sand, rising bubbles, swaying kelp, drifting plankton.",
    sound: "Soft bubbles, muffled waves, a glass harp.",
    arrival: "Splash! We are under the sea. Who lives here?",
    farewell: "The reef is bright again! Look, the clouds are calling us up.",
    places: [
      {
        id: "shell_beach",
        name: "Shell Beach",
        topic: "Parts & Whole", // the topic card over the guide: MATH · Parts & Whole (take-from within 10 is Hammock Hollow's, 2026-12-25)
        guide: guide({
          cast: "shelly", // Shelly the Hermit Crab
          animal: "Hermit crab",
          sound: "Click, clack!",
          catchphrase: "Let's look in the pools!",
          fact: "A hermit crab lives in an empty shell. When it grows, it moves into a bigger one.",
          factSource: "https://www.montereybayaquarium.org/animals-the-ocean/animals-a-to-z/hermit-crab",
        }),
        stage: "A sand shelf beside a big open clam shell.",
        props: "Shells split between two tide pools: two parts make the whole.",
        skills: ["subtraction.part_whole"], // 1.OA.C.6, the relationship clause
        need: "Shelly's shells are in two pools. How many make the whole?",
        thanks: "You found both parts and the whole, every time!",
      },
      {
        id: "kelp_forest",
        name: "Kelp Forest",
        topic: "Subtracting to 20", // the topic card over the guide: MATH · Subtracting to 20
        guide: guide({
          cast: "otto", // Otto the Sea Otter
          animal: "Sea otter",
          sound: "Splish!",
          catchphrase: "Hold on, float together!",
          fact: "Sea otters sleep floating close together. Sometimes two of them hold paws.",
          factSource: "https://discovermagazine.com/planet-earth/sea-otters-hold-hands-while-sleeping-and-they-even-cuddle",
        }),
        stage: "A flat rock ring in the middle of the kelp.",
        props: "Otters floating in a raft; some swim off, how many stay.",
        skills: ["subtraction.missing_addend", "subtraction.within_20"],
        need: "Some otters swam away. Otto wants to know how many.",
        thanks: "You counted on to find the missing otters!",
      },
      {
        id: "coral_garden",
        name: "Coral Garden",
        topic: "Story Problems", // the topic card over the guide: MATH · Story Problems
        guide: guide({
          cast: "clementine", // Clementine the Clownfish
          animal: "Clownfish",
          sound: "Bloop!",
          catchphrase: "Swim with me!",
          fact: "A clownfish lives in a sea anemone, and the anemone keeps it safe.",
          factSource: "https://kids.nationalgeographic.com/animals/fish/facts/clown-anemonefish",
        }),
        stage: "A round brain-coral platform.",
        props: "Schools of fish joining and leaving; three groups to add.",
        skills: ["operations.story_problems_20", "operations.add_three", "operations.properties"],
        need: "The fish schools keep changing. Clementine needs help to count them.",
        thanks: "You told every fish story with the right numbers!",
      },
      {
        id: "octopus_cave",
        name: "Octopus Cave",
        topic: "Counting to 120 & Tens", // the topic card over the guide: MATH · Counting to 120 & Tens
        guide: guide({
          cast: "inky", // Inky the Octopus
          animal: "Octopus",
          sound: "Wiggle, wiggle!",
          catchphrase: "Eight arms, lots of counting!",
          fact: "An octopus has three hearts. Most of its nerve cells are in its eight arms.",
          factSource: "https://en.wikipedia.org/wiki/Octopus",
        }),
        stage: "A ledge at the mouth of the cave, lit by glowing pearls.",
        props: "A long path of pearls to 120, strings of ten pearls.",
        skills: ["number_sense.count_120", "place_value.ten_more_less", "base_ten.add_100", "base_ten.subtract_tens"], // 1.NBT.A.1, 1.NBT.C.5, 1.NBT.C.4 and 1.NBT.C.6
        need: "Inky's pearl path goes very far. Can you count it?",
        thanks: "You counted all the way to the end of the path!",
      },
    ],
  },
  {
    id: "sky",
    order: 3,
    name: "Sky Isles",
    status: "charted",
    teaches: "Comparing and measuring length, rulers, two units, estimating and adding lengths, telling time, picture and bar graphs, skip counting by 5s and 10s.",
    vehicle: "A striped hot-air balloon that floats up through the clouds.",
    souvenir: "a balloon sail",
    palette: "Sky blue, lemon, soft purple, cloud white.",
    ambient: "Clouds drift past, flags and kites flutter, petals float on the wind.",
    sound: "Wind chimes, gentle strings, a far-away bird call.",
    arrival: "Up, up, up! We are above the clouds.",
    farewell: "The sky friends wave goodbye. Down below, the sand is warm and gold.",
    places: [
      {
        id: "cloud_meadow",
        name: "Cloud Meadow",
        topic: "Graphs", // the topic card over the guide: MATH · Graphs
        guide: guide({
          cast: "bluebell", // Bluebell the Bluebird
          animal: "Bluebird",
          sound: "Tweet, tweet!",
          catchphrase: "Let's sort them out!",
          fact: "Bluebirds eat many insects. In winter they eat lots of berries too.",
          factSource: "https://www.audubon.org/field-guide/bird/eastern-bluebird",
        }),
        stage: "A fluffy cloud platform.",
        props: "Birds and cloud puffs sorted into picture graphs and bars.",
        skills: ["data.picture_graph", "data.bar_graph"],
        need: "The birds are all mixed up. Bluebell wants to sort them.",
        thanks: "Your graph shows which group has more!",
      },
      {
        id: "kite_ridge",
        name: "Kite Ridge",
        topic: "Measuring Length", // the topic card over the guide: MATH · Measuring Length
        guide: guide({
          cast: "albert", // Albert the Albatross
          animal: "Albatross",
          sound: "Whoosh!",
          catchphrase: "Let's measure it!",
          fact: "The wandering albatross has the widest wings of any bird, about 3 meters across.",
          factSource: "https://www.nationalgeographic.com/animals/article/birds-superlatives-animals-spd",
        }),
        stage: "A floating rock with a kite post.",
        props: "Kite tails and wings measured with feather units and a ruler.",
        skills: ["measurement.compare_length", "measurement.length_units", "measurement.ruler", "measurement.two_units", "measurement.estimate", "measurement.length_problems"], // all of length (2026-12-25): 1.MD.A.1-2, 2.MD.A.1-4, 2.MD.B.5-6
        need: "Albert's kite strings are tangled. Which one is longest?",
        thanks: "You measured end to end, with no gaps!",
      },
      {
        id: "balloon_port",
        name: "Balloon Port",
        topic: "Skip Counting", // the topic card over the guide: MATH · Skip Counting
        guide: guide({
          cast: "hummy", // Hummy the Hummingbird
          animal: "Hummingbird",
          sound: "Hmmmmm!",
          catchphrase: "Quick count, by fives!",
          fact: "A hummingbird can hover in one spot and even fly backwards.",
          factSource: "https://animals.sandiegozoo.org/animals/hummingbird",
        }),
        stage: "The deck of a balloon basket.",
        props: "Balloons tied in fives and tens.",
        skills: ["skip_count.fives_tens"], // 2.NBT.A.2, steps of 5 and 10 within 120; adding lengths is Kite Ridge's
        need: "The balloons are tied in bunches. Hummy counts by fives and tens.",
        thanks: "You skip counted every bundle of balloons!",
      },
      {
        id: "sundial_peak",
        name: "Sundial Peak",
        topic: "Telling Time", // the topic card over the guide: MATH · Telling Time
        guide: guide({
          cast: "gus", // Gus the Goose
          animal: "Bar-headed goose",
          sound: "Honk!",
          catchphrase: "Right on time!",
          fact: "Bar-headed geese fly over the highest mountains in the world.",
          factSource: "https://www.usgs.gov/publications/trans-himalayan-flights-bar-headed-geese-anser-indicus",
        }),
        stage: "The flat top of a sunny peak beside a big clock.",
        props: "The cloud clock and the sundial's shadow.",
        skills: ["time.hour_half", "time.five_minutes", "time.one_minute"], // 1.MD.B.3, 2.MD.C.7 and 3.MD.A.1 (to the minute)
        need: "The geese fly at the right time. Gus needs the clock read.",
        thanks: "You read the clock, hour hand first!",
      },
    ],
  },
  {
    id: "desert",
    order: 4,
    name: "Sunny Desert",
    status: "charted",
    teaches: "Flat and solid shapes, what makes a shape, building shapes, rows and columns, halves, quarters and thirds.",
    vehicle: "A camel caravan across the dunes.",
    souvenir: "a tiled star window",
    palette: "Warm orange, lemon sand, soft purple dusk, oasis teal.",
    ambient: "Heat shimmer on the horizon, sand drifting along the dunes, a slow sun glint.",
    sound: "A soft wind, a gentle flute, the hush of sand.",
    arrival: "So sunny! The desert is full of shapes.",
    farewell: "The desert sparkles with shapes. Far away, the mountains have snow.",
    places: [
      {
        id: "oasis",
        name: "Oasis",
        topic: "Shapes", // the topic card over the guide: MATH · Shapes
        guide: guide({
          cast: "cammie", // Cammie the Camel
          animal: "Camel",
          sound: "Hrrumph!",
          catchphrase: "Find the shape!",
          fact: "A camel's hump stores fat. The camel uses it for energy when food is hard to find.",
          factSource: "https://animals.sandiegozoo.org/animals/camel",
        }),
        stage: "A palm-root island in the oasis pool.",
        props: "Flat and solid shapes in the sand and the palms.",
        skills: ["geometry.shapes_2d", "geometry.shapes_3d"],
        need: "Cammie dropped her shapes in the sand. Can you name them?",
        thanks: "You named every shape, even turned around!",
      },
      {
        id: "cactus_garden",
        name: "Cactus Garden",
        topic: "Shape Sides & Corners", // the topic card over the guide: MATH · Shape Sides & Corners
        guide: guide({
          cast: "rosie", // Rosie the Roadrunner
          animal: "Roadrunner",
          sound: "Beep, beep!",
          catchphrase: "Count the sides!",
          fact: "A roadrunner can fly, but it would rather run on its long legs.",
          factSource: "https://www.audubon.org/field-guide/bird/greater-roadrunner",
        }),
        stage: "A flat stone beside a tall saguaro cactus.",
        props: "Shapes made of cactus arms: count the sides and corners.",
        skills: ["geometry.attributes", "geometry.quadrilaterals", "geometry.quadrilateral_kinds"], // 1.G.A.1, 2.G.A.1 and 3.G.A.1
        need: "Rosie's shape signs are mixed up. Which shape is which?",
        thanks: "You counted the sides and corners to be sure!",
      },
      {
        id: "dune_ridge",
        name: "Dune Ridge",
        topic: "Building Shapes", // the topic card over the guide: MATH · Building Shapes
        guide: guide({
          cast: "finn", // Finn the Fennec Fox
          animal: "Fennec fox",
          sound: "Yip!",
          catchphrase: "Let's fit them together!",
          fact: "A fennec fox has very big ears. They help it hear and stay cool.",
          factSource: "https://animals.sandiegozoo.org/animals/fennec-fox",
        }),
        stage: "The smooth crest of a sand dune.",
        props: "Shape tiles that fit together; a tiled floor in rows and columns.",
        skills: ["geometry.compose", "geometry.rows_columns"],
        need: "Finn is tiling his den floor. The tiles must fit.",
        thanks: "Every tile fits, row by row!",
      },
      {
        id: "sunset_tent",
        name: "Sunset Tent",
        topic: "Equal Shares", // the topic card over the guide: MATH · Equal Shares
        guide: guide({
          cast: "tilly", // Tilly the Tortoise
          animal: "Desert tortoise",
          sound: "Slow and steady.",
          catchphrase: "Fair shares for all!",
          fact: "A desert tortoise digs a burrow to hide from the hot sun.",
          factSource: "https://animals.sandiegozoo.org/node/116",
        }),
        stage: "A rug in front of a striped tent.",
        props: "Flatbread and fruit cut into equal shares.",
        skills: ["fractions.halves_quarters", "fractions.thirds"],
        need: "Tilly has one flatbread and friends to share it with.",
        thanks: "Every share is the same size. Fair for everyone!",
      },
    ],
  },
  {
    id: "mountains",
    order: 5,
    name: "Snowy Mountains",
    status: "charted",
    teaches: "Hundreds, tens and ones, counting to 1000, comparing big numbers, adding within 100 and 1000, subtracting within 100 and 1000, coins and money.",
    vehicle: "A little red mountain train that climbs the switchbacks.",
    souvenir: "a brass bell",
    palette: "Sky blue and mint snow, lemon sun, golden glow on the peaks.",
    ambient: "Snow falls softly, mist drifts, pine branches sway, a soft glitter on the snow.",
    sound: "Wind, far-off bells, a soft choir.",
    arrival: "Brrr! The mountains are tall. Let's climb!",
    farewell: "We reached the top! From here we can see the wide, warm grass.",
    places: [
      {
        id: "switchback_trail",
        name: "Switchback Trail",
        topic: "Hundreds", // the topic card over the guide: MATH · Hundreds
        guide: guide({
          cast: "gracie", // Gracie the Mountain Goat
          animal: "Mountain goat",
          sound: "Maa!",
          catchphrase: "One big step at a time!",
          fact: "Mountain goats have soft pads on their hooves that grip the rocks.",
          factSource: "https://www.nps.gov/noca/learn/nature/mountain-goats.htm",
        }),
        stage: "A wide ledge at a bend in the trail.",
        props: "Trail markers counting hundreds, tens and ones.",
        skills: ["place_value.hundreds", "place_value.expanded_form", "place_value.compare_three_digit", "place_value.mental_ten_hundred", "skip_count.hundreds"], // 2.NBT.A.1, A.3, A.4, B.8 and A.2 (hundreds)
        need: "The trail markers fell down. Gracie needs them in order.",
        thanks: "You put the hundreds, tens and ones in their places!",
      },
      {
        id: "pine_hollow",
        name: "Pine Hollow",
        topic: "Adding to 1000", // the topic card over the guide: MATH · Adding to 1000
        guide: guide({
          cast: "marty", // Marty the Marmot
          animal: "Marmot",
          sound: "Wheep!",
          catchphrase: "Stack them up!",
          fact: "Marmots sleep in their burrows through the whole winter.",
          factSource: "https://www.nps.gov/articles/000/romomarmot.htm",
        }),
        stage: "A log beside a little cabin in the pines.",
        props: "Logs in bundles of ten to add; ten loose logs make a new bundle.",
        skills: ["base_ten.add_100_regroup", "base_ten.add_several", "base_ten.add_1000"], // 2.NBT.B.5, B.6 and B.7 (adding); add_100 (1.NBT.C.4) is Octopus Cave's
        need: "Marty is stacking logs for winter. How many in all?",
        thanks: "You made a new ten when the ones were full!",
      },
      {
        id: "snow_lodge",
        name: "Snow Lodge",
        topic: "Subtracting to 1000", // the topic card over the guide: MATH · Subtracting to 1000
        guide: guide({
          cast: "luna", // Luna the Snow Leopard
          animal: "Snow leopard",
          sound: "Prrr.",
          catchphrase: "Let's work it out.",
          fact: "A snow leopard wraps its long, thick tail around itself to keep warm.",
          factSource: "https://animals.sandiegozoo.org/animals/snow-leopard",
        }),
        stage: "A snow bank by the lodge door.",
        props: "Snowballs in tens and hundreds; some roll away.",
        skills: ["base_ten.subtract_100", "base_ten.subtract_1000"], // 2.NBT.B.5 and B.7 (subtracting); subtract_1000 is the land's gateway
        need: "Luna's snowballs rolled away. How many are left?",
        thanks: "You took apart a ten when you needed more ones!",
      },
      {
        id: "summit_market",
        name: "Summit Market",
        topic: "Money", // the topic card over the guide: MATH · Money
        guide: guide({
          cast: "yuki", // Yuki the Yak
          animal: "Yak",
          sound: "Mmmrr.",
          catchphrase: "Count your coins!",
          fact: "A yak has a long, thick coat that keeps it warm in the snow.",
          factSource: "https://en.wikipedia.org/wiki/Domestic_yak",
        }),
        stage: "The plateau at the summit, beside a little market stall.",
        props: "Coins and notes to pay for warm cocoa and mittens.",
        skills: ["money.coins", "money.amounts", "operations.two_step"],
        need: "Yuki runs the summit market. Can you pay the right coins?",
        thanks: "You counted the coins, the biggest ones first!",
      },
    ],
  },
  {
    id: "savanna",
    order: 6,
    name: "Sunny Savanna",
    status: "charted",
    teaches: "Odd and even, arrays, equal groups, multiplication facts to 100, sharing and grouping (division).",
    vehicle: "A wobbly safari jeep along the dusty track.",
    souvenir: "a pair of jeep wheels",
    palette: "Golden grass, warm orange, sky blue, acacia green.",
    ambient: "Grass waves in the wind, heat shimmer far away, slow cloud shadows, dust in the sun.",
    sound: "Cicadas, a soft drum, a far-away rumble of hooves.",
    arrival: "Look at the herds! Everyone moves in groups here.",
    farewell: "The herds thank you! The air is getting colder. Snow and ice ahead!",
    places: [
      {
        id: "acacia_shade",
        name: "Acacia Shade",
        topic: "Odd, Even & Arrays", // the topic card over the guide: MATH · Odd, Even & Arrays
        guide: guide({
          cast: "mo", // Mo the Meerkat
          animal: "Meerkat",
          sound: "Peep!",
          catchphrase: "Rows and rows!",
          fact: "Meerkats take turns standing guard while the others look for food.",
          factSource: "https://animals.sandiegozoo.org/animals/meerkat",
        }),
        stage: "A root mound under a flat-topped acacia tree.",
        props: "Weaver-bird nests hanging in rows and columns.",
        skills: ["multiplication.odd_even", "multiplication.arrays"],
        need: "Mo is counting nests. There are rows and rows!",
        thanks: "You counted the rows and added them up!",
      },
      {
        id: "waterhole",
        name: "Waterhole",
        topic: "Equal Groups", // the topic card over the guide: MATH · Equal Groups
        guide: guide({
          cast: "gigi", // Gigi the Giraffe
          animal: "Giraffe",
          sound: "Hmm-mmm.",
          catchphrase: "Groups of the same!",
          fact: "A giraffe has seven bones in its long neck, the same as you.",
          factSource: "https://animals.sandiegozoo.org/animals/giraffe",
        }),
        stage: "A muddy rock at the water's edge.",
        props: "Zebras drinking in equal groups; groups of 2, 5 and 10.",
        skills: ["multiplication.equal_groups", "multiplication.facts_2_5_10"],
        need: "The animals drink in groups. Gigi counts the groups.",
        thanks: "You saw equal groups and counted them fast!",
      },
      {
        id: "termite_towers",
        name: "Termite Towers",
        topic: "Sharing & Grouping", // the topic card over the guide: MATH · Sharing & Grouping
        guide: guide({
          cast: "ziggy", // Ziggy the Zebra
          animal: "Zebra",
          sound: "Neigh!",
          catchphrase: "Share it out!",
          fact: "Every zebra has its own stripe pattern. No two are the same.",
          factSource: "https://animals.sandiegozoo.org/animals/zebra",
        }),
        stage: "The step at the foot of a tall termite mound.",
        props: "Seeds shared equally among friends; mound blocks in equal stacks.",
        skills: ["division.share_group", "division.missing_factor", "multiplication.story_problems"], // 3.OA.A.2, A.4, B.6 and A.3: division only; times facts are Baobab Bridge's
        need: "Ziggy has seeds to share. Everyone gets the same.",
        thanks: "You shared fairly, one each, again and again!",
      },
      {
        id: "baobab_bridge",
        name: "Baobab Bridge",
        topic: "Times Facts", // the topic card over the guide: MATH · Times Facts
        guide: guide({
          cast: "leo", // Leo the Lion Cub
          animal: "Lion",
          sound: "Rrroar!",
          catchphrase: "Break it into easy parts!",
          fact: "Lions live together in a family group called a pride.",
          factSource: "https://animals.sandiegozoo.org/animals/lion",
        }),
        stage: "A hollow in the trunk of a giant baobab tree.",
        props: "Bridge planks in arrays that split into easy facts.",
        skills: ["multiplication.facts_3_4_6", "multiplication.distributive", "multiplication.facts_7_8_9", "multiplication.fluency_100", "multiplication.tens", "operations.two_step_four_ops"], // 3.OA.C.7, B.5, 3.NBT.A.3 and 3.OA.D.8
        need: "Leo's bridge needs planks. Big facts are easier in parts.",
        thanks: "You split the big fact into easy facts!",
      },
    ],
  },
  {
    id: "polar",
    order: 7,
    name: "Polar Ice",
    status: "charted",
    teaches: "Area with tiles, area as rows times columns, perimeter, splitting shapes to find area, unit fractions, fractions on the number line, equivalent fractions.",
    vehicle: "A little icebreaker ship through the floating ice.",
    souvenir: "a pair of warm rocket fins",
    palette: "Soft purple, mint ice, sky blue, aurora teal and magenta.",
    ambient: "Slow aurora ribbons, falling snow, soft ice glints, breath puffs.",
    sound: "Creaking ice, soft synth pads, a far-away whale song.",
    arrival: "So cold and so bright! Look at the lights in the sky.",
    farewell: "The aurora glows for you! Up in the sky, the stars are waiting.",
    places: [
      {
        id: "igloo_village",
        name: "Igloo Village",
        topic: "Area & Perimeter", // the topic card over the guide: MATH · Area & Perimeter
        guide: guide({
          cast: "frost", // Frost the Arctic Fox
          animal: "Arctic fox",
          sound: "Yip, yip!",
          catchphrase: "Cover every square!",
          fact: "The arctic fox is white in winter. In summer its coat turns brown or gray.",
          factSource: "https://www.nationalgeographic.com/animals/mammals/facts/arctic-fox",
        }),
        stage: "An ice-block step at the door of an igloo.",
        props: "Igloo floors tiled with ice squares; a fence around the edge.",
        skills: ["area.tile", "area.multiply", "area.perimeter", "area.decompose"], // 3.MD.C.5-6, C.7.a-b, D.8 and C.7.c-d
        need: "Frost is building a new igloo floor. How many ice tiles?",
        thanks: "You covered every square, with no gaps!",
      },
      {
        id: "puffin_cliffs",
        name: "Puffin Cliffs",
        topic: "Unit Fractions", // the topic card over the guide: MATH · Unit Fractions
        guide: guide({
          cast: "poppy", // Poppy the Puffin
          animal: "Atlantic puffin",
          sound: "Purr-uh!",
          catchphrase: "One equal part!",
          fact: "A puffin can carry many small fish in its beak at once.",
          factSource: "https://www.audubon.org/field-guide/bird/atlantic-puffin",
        }),
        stage: "A grassy ledge on the sea cliffs.",
        props: "Fish bars cut into equal parts.",
        skills: ["fractions.unit", "fractions.build"], // 3.NF.A.1 and 3.G.A.2
        need: "Poppy cut the fish bar into parts. What part is one?",
        thanks: "You built the fraction from equal parts!",
      },
      {
        id: "aurora_pond",
        name: "Aurora Pond",
        topic: "Fractions on a Line", // the topic card over the guide: MATH · Fractions on a Line
        guide: guide({
          cast: "bo", // Bo the Polar Bear Cub
          animal: "Polar bear",
          sound: "Hruff!",
          catchphrase: "Hop along the floes!",
          fact: "A polar bear's fur looks white, but its skin is black.",
          factSource: "https://churchillpolarbears.org/2015/02/polar-bear-skin-is-black/",
        }),
        stage: "A wide ice floe in the middle of the pond.",
        props: "Ice floes spaced along a number line from 0 to 1.",
        skills: ["fractions.number_line", "fractions.compare"],
        need: "Bo wants to hop to one half. Where is it?",
        thanks: "You found each fraction on the line!",
      },
      {
        id: "whale_bay",
        name: "Whale Bay",
        topic: "Equal Fractions", // the topic card over the guide: MATH · Equal Fractions
        guide: guide({
          cast: "bella", // Bella the Beluga
          animal: "Beluga whale",
          sound: "Wheee-oo!",
          catchphrase: "Same size, new name!",
          fact: "Belugas sing so many sounds that sailors called them sea canaries.",
          factSource: "https://www.fisheries.noaa.gov/species/beluga-whale",
        }),
        stage: "The edge of the sea ice above the bay.",
        props: "Ice bars cut in halves, quarters and eighths that line up.",
        skills: ["fractions.equivalent", "fractions.whole_numbers"],
        need: "Bella's ice bars look different. Are they the same size?",
        thanks: "You showed two fractions can be the same size!",
      },
    ],
  },
  {
    id: "space",
    order: 8,
    name: "Starlit Space",
    status: "charted",
    teaches: "Rounding, elapsed time, line plots, scaled graphs, number patterns, and a review of every land.",
    vehicle: "The Star Rocket, built from a souvenir from every land.",
    souvenir: "the Star Map",
    palette: "Deep blue, soft purple, lemon stars, magenta nebula.",
    ambient: "Stars fade in and out slowly, nebula clouds drift, soft meteor streaks.",
    sound: "Calm pads and a music box.",
    arrival: "Blast off! The Wonderlings came from the stars. Let's take them home.",
    farewell: "Every Wonderling is home! The stars spell a thank you, just for you.",
    places: [
      {
        id: "moon_garden",
        name: "Moon Garden",
        topic: "Rounding", // the topic card over the guide: MATH · Rounding
        guide: guide({
          cast: "lumi", // Lumi the Luna Moth, who lives here
          animal: "Luna moth", // the real animal
          sound: "Flit, flit!", // its sound
          catchphrase: "Which is closer?", // this place's catchphrase
          fact: "A grown-up luna moth has tiny mouthparts and does not eat.", // checked against the page below
          factSource: "https://mdc.mo.gov/discover-nature/field-guide/luna-moth", // the page that says it
        }),
        stage: "The rim of a moon crater full of moon flowers.",
        props: "Craters along a number line; round to the nearest crater.",
        skills: ["base_ten.round"],
        need: "Lumi lands on the nearest crater. Which one is it?",
        thanks: "You rounded to the closest number!",
      },
      {
        id: "planet_parade",
        name: "Planet Parade",
        topic: "Elapsed Time", // the topic card over the guide: MATH · Elapsed Time
        guide: guide({
          cast: "orbit", // Orbit the Owl, who lives here
          animal: "Owl", // the real animal
          sound: "Hoo-hoo!", // its sound
          catchphrase: "How long did it take?", // this place's catchphrase
          fact: "An owl can turn its head most of the way around.", // checked against the page below
          factSource: "https://animals.sandiegozoo.org/animals/owl", // the page that says it
        }),
        stage: "The ring of a big friendly planet.",
        props: "Planets turning on a time line: start, end, how long.",
        skills: ["time.elapsed"],
        need: "The planets go round in a parade. Orbit times the trip.",
        thanks: "You counted on from the start time to the end!",
      },
      {
        id: "comet_slide",
        name: "Comet Slide",
        topic: "Line Plots", // the topic card over the guide: MATH · Line Plots
        guide: guide({
          cast: "nova", // Nova the Bat, who lives here
          animal: "Bat", // the real animal
          sound: "Eep, eep!", // its sound
          catchphrase: "Mark it on the line!", // this place's catchphrase
          fact: "Bats are the only mammals that can fly.", // checked against the page below
          factSource: "https://animals.sandiegozoo.org/animals/bat", // the page that says it
        }),
        stage: "The bright tail of a slow comet.",
        props: "Comet tails measured and marked on a line plot.",
        skills: ["data.line_plot_whole", "data.line_plot", "data.scaled_graph"], // 2.MD.D.9 (first rung), 3.MD.B.4 and 3.MD.B.3
        need: "Nova measured the comet tails. Let's mark them on a line.",
        thanks: "Your line plot shows every comet!",
      },
      {
        id: "star_bridge",
        name: "Star Bridge",
        topic: "Number Patterns", // the topic card over the guide: MATH · Number Patterns
        guide: guide({
          cast: "twinkle", // Twinkle the Firefly, who lives here
          animal: "Firefly", // the real animal
          sound: "Glow, glow!", // its sound
          catchphrase: "Find the rule!", // this place's catchphrase
          fact: "Each kind of firefly flashes its own pattern of light.", // checked against the page below
          factSource: "https://home.nps.gov/grsm/learn/nature/firefly-flash-patterns.htm", // the page that says it
        }),
        stage: "The deck of a bridge made of stars.",
        props: "Star patterns that follow a rule; one favour from every land.",
        skills: ["operations.patterns"],
        need: "The star bridge has gaps. Every friend's favour fills one.",
        thanks: "The bridge is finished! You helped in every land.",
      },
    ],
  },
  {
    id: "waterfall", // world-design §3 land 9
    order: 9, // first reading land
    name: "Word Waterfall", // the land's name
    status: "charted", // designed, being painted
    teaches: "Hearing the sounds in words: rhymes, word beats, first, last and middle sounds, blending, splitting and swapping sounds.", // phonological awareness, RF.K.2
    vehicle: "A leaf raft that floats down the river from the Jungle.", // the short trip there
    souvenir: "a rainbow streamer", // the keepsake for helping every area
    palette: "Waterfall white, river teal, moss green, rainbow mist.", // mood colours of the painting
    ambient: "Water pours and sprays, a rainbow shimmers in the mist, ferns drip.", // what the living painting moves
    sound: "Rushing water, echoing calls, a soft wooden flute.", // the land's sound bed
    arrival: "Listen! The waterfall sings. Every word here has sounds.", // said on first arrival
    farewell: "You heard every sound! Up the stream, letters grow on trees.", // said when every area is helped
    places: [
      {
        id: "rhyme_rocks", // stable id
        name: "Rhyme Rocks", // the area's name
        topic: "Rhymes", // the topic card: READING · Rhymes
        guide: guide({
          cast: "dash", // Dash the Dipper, who lives here
          animal: "American dipper", // the real animal
          sound: "Bob, bob!", // its sound
          catchphrase: "Say it back to me!", // this place's catchphrase
          fact: "A dipper is a small bird that walks underwater to find food.", // checked against the page below
          factSource: "https://www.nps.gov/articles/000/klmn_american-dipper.htm", // the page that says it
        }),
        stage: "A flat rock beside the falling water.", // where Dash stands
        props: "Picture stones in pairs that rhyme, like cat and hat, bee and tree.", // R01 rhyme_pair
        skills: ["reading.pa.rhyme"], // RF.K.2.a
        need: "Dash's rhyme stones are mixed up. Which ones rhyme?", // what the place needs
        thanks: "Every pair rhymes! You listened to the end of each word.", // said when the area is helped
      },
      {
        id: "drum_ledge", // stable id
        name: "Drum Ledge", // the area's name
        topic: "Word Beats", // the topic card: READING · Word Beats
        guide: guide({
          cast: "kip", // Kip the Kingfisher, who lives here
          animal: "Belted kingfisher", // the real animal
          sound: "Rattle-tat!", // its sound
          catchphrase: "Clap the beats with me!", // this place's catchphrase
          fact: "A kingfisher dives into the water to catch fish. Its call is a long rattle.", // checked against the page below
          factSource: "https://home.nps.gov/grca/learn/nature/belted-kingfisher.htm", // the page that says it
        }),
        stage: "A ledge of drum-shaped stones beside the spray.", // where Kip stands
        props: "Log drums to tap, one beat for each part of a word.", // R02 syllable_clap
        skills: ["reading.pa.syllable"], // RF.K.2.b
        need: "Kip wants a drum song. How many beats are in each word?", // what the place needs
        thanks: "You tapped every beat! Each part of the word got one tap.", // said when the area is helped
      },
      {
        id: "sound_pools", // stable id
        name: "Sound Pools", // the area's name
        topic: "First, Last & Middle Sounds", // the topic card: READING · First, Last & Middle Sounds
        guide: guide({
          cast: "paddle", // Paddle the Platypus, who lives here
          animal: "Platypus", // the real animal
          sound: "Paddle, paddle!", // its sound
          catchphrase: "Listen slowly, one sound at a time.", // this place's catchphrase
          fact: "A platypus shuts its eyes and ears under water. It finds food with its bill.", // checked against the page below
          factSource: "https://animals.sandiegozoo.org/animals/platypus", // the page that says it
        }),
        stage: "A smooth stone between three still pools.", // where Paddle rests
        props: "Three pools for the first, middle and last sound; picture pebbles to drop in.", // R04 sound_sort
        skills: ["reading.pa.initial", "reading.pa.final", "reading.pa.medial"], // RF.K.2.d and RF.1.2.c
        need: "Paddle's pebbles need a pool. Where do you hear the sound?", // what the place needs
        thanks: "Every pebble is in its pool! You listened for each sound.", // said when the area is helped
      },
      {
        id: "box_bridge", // stable id
        name: "Box Bridge", // the area's name
        topic: "Sounds in a Word", // the topic card: READING · Sounds in a Word
        guide: guide({
          cast: "sal", // Sal the Salmon, who lives here
          animal: "Salmon", // the real animal
          sound: "Swish!", // its sound
          catchphrase: "One sound in each box!", // this place's catchphrase
          fact: "Salmon leap up waterfalls to swim back to where they were born.", // checked against the page below
          factSource: "https://www.nps.gov/places/000/salmon-cascades.htm", // the page that says it
        }),
        stage: "The end of a rope bridge across the river.", // where Sal stands
        props: "Bridge planks as sound boxes, one counter pushed in for each sound.", // R05 sound_boxes
        skills: ["reading.pa.segment"], // RF.1.2.d only (RF.K.2.d is Sound Pools')
        need: "The bridge needs planks. Each sound in a word fills one.", // what the place needs
        thanks: "The bridge is whole! You pushed one counter for every sound.", // said when the area is helped
      },
      {
        id: "slide_rapids", // stable id
        name: "Slide Rapids", // the area's name
        topic: "Blending Sounds", // the topic card: READING · Blending Sounds
        guide: guide({
          cast: "ripple", // Ripple the River Otter, who lives here
          animal: "River otter", // the real animal
          sound: "Wheee!", // its sound
          catchphrase: "Slide the sounds together!", // this place's catchphrase
          fact: "River otters like to slide down snowy banks.", // checked against the page below
          factSource: "https://www.fws.gov/media/otter-slide-snow-two-rivers-refuge", // the page that says it
        }),
        stage: "A wet rock at the top of a smooth water slide.", // where Ripple stands
        props: "A first-sound raft and an end-sound raft that slide together into one word.", // R03 onset_rime_slide
        skills: ["reading.pa.blend", "reading.pa.blend_phonemes"], // RF.K.2.c and RF.1.2.b
        need: "Ripple's rafts are apart. Slide the sounds together to make a word.", // what the place needs
        thanks: "Splash! You joined the sounds and said the whole word.", // said when the area is helped
      },
      {
        id: "swap_spring", // stable id
        name: "Swap Spring", // the area's name
        topic: "Swapping Sounds", // the topic card: READING · Swapping Sounds
        guide: guide({
          cast: "nell", // Nell the Newt, who lives here
          animal: "Newt", // the real animal
          sound: "Blip!", // its sound
          catchphrase: "Change one sound, make a new word!", // this place's catchphrase
          fact: "A newt can grow back a lost leg.", // checked against the page below
          factSource: "https://www.nationalgeographic.com/science/article/newt-healing-factors-unaffected-by-age-and-injury", // the page that says it
        }),
        stage: "A mossy stone in a bubbling spring.", // where Nell sits
        props: "Sound bubbles: pop one sound out of a word and a new one in.", // R06 sound_swap
        skills: ["reading.pa.substitute"], // RF.K.2.e
        need: "Nell loves to change. Can you change one sound in a word?", // what the place needs
        thanks: "Hat turned into hot! You swapped one sound to make a new word.", // said when the area is helped
      },
    ],
  },
  {
    id: "orchard", // world-design §3 land 10
    order: 10, // second reading land
    name: "Alphabet Orchard", // the land's name
    status: "charted", // designed, being painted
    teaches: "Letters and their sounds, building words from letter tiles, word chains, long and short vowels, and two letters that make one sound.", // print and phonics, RF.K.1, RF.K.3, RF.1.2, RF.1.3
    vehicle: "A pony cart along the orchard lane.", // the short trip there
    souvenir: "an apple-wood steering wheel", // the keepsake for helping every area
    palette: "Apple red, leaf green, blossom pink, warm wood.", // mood colours of the painting
    ambient: "Blossoms fall, fruit sways on the branches, bees drift past.", // what the living painting moves
    sound: "Buzzing bees, wooden cart wheels, a bright ukulele.", // the land's sound bed
    arrival: "Look at the trees! Letters grow here like fruit.", // said on first arrival
    farewell: "Every letter tree is picked! The lane leads into a little town.", // said when every area is helped
    places: [
      {
        id: "letter_garden", // stable id
        name: "Letter Garden", // the area's name
        topic: "Letters", // the topic card: READING · Letters
        guide: guide({
          cast: "bea", // Bea the Honeybee, who lives here
          animal: "Honeybee", // the real animal
          sound: "Buzz, buzz!", // its sound
          catchphrase: "Trace it with me!", // this place's catchphrase
          fact: "A honeybee dances to show other bees where flowers are.", // checked against the page below
          factSource: "https://www.nationalgeographic.com/science/article/bee-ware-bees-use-warning-buzz-to-refute-the-waggle-dance", // the page that says it
        }),
        stage: "A painted bench under the biggest letter tree.", // where Bea perches
        props: "Letter fruit, big and small, and a picture basket for each letter's sound.", // R07 letter_match
        skills: ["reading.print.letters", "reading.phon.letter_sound"], // RF.K.1.d and RF.K.3.a
        need: "Bea's letter fruit fell down. Which basket does each one go in?", // what the place needs
        thanks: "Every letter is in its basket! You matched each letter to its sound.", // said when the area is helped
      },
      {
        id: "tile_workshop", // stable id
        name: "Tile Workshop", // the area's name
        topic: "Building Words", // the topic card: READING · Building Words
        guide: guide({
          cast: "nutmeg", // Nutmeg the Squirrel, who lives here
          animal: "Squirrel", // the real animal
          sound: "Chitter-chatter!", // its sound
          catchphrase: "Let's build a word!", // this place's catchphrase
          fact: "A squirrel builds a round nest of leaves in a tall tree.", // checked against the page below
          factSource: "https://www.nps.gov/articles/000/douglas-s-squirrel.htm", // the page that says it
        }),
        stage: "A workbench in an old apple barn.", // where Nutmeg works
        props: "Wooden letter tiles to slide into three word slots under a picture.", // R08 tile_build
        skills: ["reading.phon.cvc_build"], // RF.K.3.a-b and RF.1.3.b
        need: "Nutmeg has a picture and empty slots. Can you build its word?", // what the place needs
        thanks: "You built the word, one sound and one tile at a time!", // said when the area is helped
      },
      {
        id: "word_ladder", // stable id
        name: "Word Ladder", // the area's name
        topic: "Word Chains", // the topic card: READING · Word Chains
        guide: guide({
          cast: "inchy", // Inchy the Inchworm, who lives here
          animal: "Inchworm", // the real animal
          sound: "Inch, inch!", // its sound
          catchphrase: "One step, one new word.", // this place's catchphrase
          fact: "An inchworm pulls its back end up, then stretches out.", // checked against the page below
          factSource: "https://mdc.mo.gov/discover-nature/field-guide/chickweed-geometer", // the page that says it
        }),
        stage: "A strong ladder leaning on an apple tree.", // where Inchy stands
        props: "Ladder rungs where each step changes one letter: cat, cot, dot.", // R09 word_chain
        skills: ["reading.phon.word_chain"], // RF.K.3.d
        need: "Inchy climbs a word ladder. Each step changes one letter.", // what the place needs
        thanks: "You reached the top! Each new word changed just one letter.", // said when the area is helped
      },
      {
        id: "vowel_switch", // stable id
        name: "Vowel Switch", // the area's name
        topic: "Long & Short Vowels", // the topic card: READING · Long & Short Vowels
        guide: guide({
          cast: "hazel", // Hazel the Hedgehog, who lives here
          animal: "Hedgehog", // the real animal
          sound: "Snuffle, snuffle!", // its sound
          catchphrase: "Listen to the middle sound!", // this place's catchphrase
          fact: "A hedgehog rolls up into a prickly ball to stay safe.", // checked against the page below
          factSource: "https://animals.sandiegozoo.org/animals/hedgehog", // the page that says it
        }),
        stage: "A stone switch beside the orchard pond.", // where Hazel sits
        props: "Word signs with a switch: add an e, and cap turns into cape.", // R10 vowel_switch
        skills: ["reading.phon.vowels", "reading.phon.vowel_teams"], // the long-vowel half of RF.K.3.b, RF.1.2.a, RF.1.3.c and RF.2.3.a; vowel teams: RF.1.3.c, RF.2.3.b and RF.2.3.e
        need: "Hazel's word signs keep changing. Is the vowel long or short?", // what the place needs
        thanks: "You heard the vowel change, short and then long!", // said when the area is helped
      },
      {
        id: "digraph_docks", // stable id
        name: "Digraph Docks", // the area's name
        topic: "Two Letters, One Sound", // the topic card: READING · Two Letters, One Sound
        guide: guide({
          cast: "dabble", // Dabble the Duck, who lives here
          animal: "Duck", // the real animal
          sound: "Quack, quack!", // its sound
          catchphrase: "Two letters, one sound!", // this place's catchphrase
          fact: "A duck has oily feathers that keep it dry in the water.", // checked against the page below
          factSource: "https://kids.nationalgeographic.com/animals/birds/facts/mallard-duck", // the page that says it
        }),
        stage: "A wooden dock on the orchard pond.", // where Dabble sits
        props: "Letter magnets that stick in pairs: sh, ch, th and wh.", // R11 digraph_magnet
        skills: ["reading.phon.digraphs"], // RF.1.3.a
        need: "Dabble's boats need names. Some letters stick together in pairs.", // what the place needs
        thanks: "You found the pairs! Two letters can make one sound.", // said when the area is helped
      },
    ],
  },
  {
    id: "town", // world-design §3 land 11
    order: 11, // third reading land
    name: "Storybook Town", // the land's name
    status: "charted", // designed, being painted
    teaches: "Sight words, reading and matching words, big words in parts, reading sentences, and reading again until it sounds smooth.", // words and text, RF.K.3.c, RF.1.3, RF.K.4, RF.1.4
    vehicle: "A little town tram that rings its bell.", // the short trip there
    souvenir: "a library lantern", // the keepsake for helping every area
    palette: "Brick red, sky blue, lamplight yellow, ink purple.", // mood colours of the painting
    ambient: "Lamps glow, flags flutter, pages turn in the breeze.", // what the living painting moves
    sound: "A tram bell, a soft piano, the hush of a library.", // the land's sound bed
    arrival: "Welcome to Storybook Town! Every sign here has words.", // said on first arrival
    farewell: "The whole town reads with you! Next, we explore living things.", // said when every area is helped
    places: [
      {
        id: "sight_word_stones", // stable id
        name: "Sight Word Stones", // the area's name
        topic: "Sight Words", // the topic card: READING · Sight Words
        guide: guide({
          cast: "penny", // Penny the Pigeon, who lives here
          animal: "Pigeon", // the real animal
          sound: "Coo, coo!", // its sound
          catchphrase: "Look, say, and remember.", // this place's catchphrase
          fact: "Pigeons are very good at finding their way home.", // checked against the page below
          factSource: "https://www.audubon.org/magazine/how-do-pigeons-find-their-way-home", // the page that says it
        }),
        stage: "A sunny step on the stone path into town.", // where Penny rests
        props: "Path stones, each with a word to know at a look: the, is, said.", // R12 sight_word
        skills: ["reading.words.sight"], // RF.K.3.c, RF.1.3.g and RF.2.3.f
        need: "Penny walks on the word stones. Can you read each one?", // what the place needs
        thanks: "You read every stone! You know those words at a look.", // said when the area is helped
      },
      {
        id: "picture_match_market", // stable id
        name: "Picture Match Market", // the area's name
        topic: "Read & Match", // the topic card: READING · Read & Match
        guide: guide({
          cast: "roxie", // Roxie the Raccoon, who lives here
          animal: "Raccoon", // the real animal
          sound: "Chirr, chirr!", // its sound
          catchphrase: "Read it, then find it!", // this place's catchphrase
          fact: "A raccoon feels for food with its front paws.", // checked against the page below
          factSource: "https://www.nps.gov/media/video/view.htm?id=6BBD3D7B-1FA0-4D95-8729-10CE2BC72B27", // the page that says it
        }),
        stage: "A striped stall in the market square.", // where Roxie perches
        props: "Word labels to read and match to pictures of fruit and toys.", // R14 decode_match
        skills: ["reading.words.decode"], // RF.1.3.b
        need: "Roxie's labels came off. Read each word and find its picture.", // what the place needs
        thanks: "Every label is back! You sounded out each word.", // said when the area is helped
      },
      {
        id: "syllable_mill", // stable id
        name: "Syllable Mill", // the area's name
        topic: "Big Words", // the topic card: READING · Big Words
        guide: guide({
          cast: "millie", // Millie the Dormouse, who lives here
          animal: "Dormouse", // the real animal
          sound: "Squeak!", // its sound
          catchphrase: "Big words, small parts!", // this place's catchphrase
          fact: "A dormouse uses its whiskers to feel its way in the dark.", // checked against the page below
          factSource: "https://www.snexplores.org/article/whisker", // the page that says it
        }),
        stage: "The door of a turning windmill.", // where Millie stands
        props: "Big word sacks that split into parts: pump and kin, rab and bit.", // R13 syllable_split
        skills: ["reading.words.multisyllable"], // RF.1.3.d-f and RF.2.3.c-d
        need: "Millie carries big word sacks. Split each word into parts to read it.", // what the place needs
        thanks: "You read the big words, one part at a time!", // said when the area is helped
      },
      {
        id: "act_it_out_stage", // stable id
        name: "Act-It-Out Stage", // the area's name
        topic: "Sentences", // the topic card: READING · Sentences
        guide: guide({
          cast: "ollie", // Ollie the Opossum, who lives here
          animal: "Opossum", // the real animal
          sound: "Ta-da!", // its sound
          catchphrase: "Read it, then act it!", // this place's catchphrase
          fact: "A scared opossum can fall over and lie very still.", // checked against the page below
          factSource: "https://animals.sandiegozoo.org/animals/opossum", // the page that says it
        }),
        stage: "The front of the little town theatre.", // where Ollie stands
        props: "Sentence cards to read and then act out: The cat naps.", // R15 act_it_out
        skills: ["reading.text.sentences"], // RF.K.4 and RF.1.4.a
        need: "Ollie's play needs actors. Read each sentence and act it out.", // what the place needs
        thanks: "Bravo! You read each sentence and showed what it says.", // said when the area is helped
      },
      {
        id: "echo_library", // stable id
        name: "Echo Library", // the area's name
        topic: "Read It Again", // the topic card: READING · Read It Again
        guide: guide({
          cast: "mimi", // Mimi the Mockingbird, who lives here
          animal: "Mockingbird", // the real animal
          sound: "Tweedle-dee!", // its sound
          catchphrase: "Read it again, with me!", // this place's catchphrase
          fact: "A mockingbird can copy the songs of many other birds.", // checked against the page below
          factSource: "https://nationalzoo.si.edu/animals/northern-mockingbird", // the page that says it
        }),
        stage: "A cosy reading nook in the library.", // where Mimi perches
        props: "Short stories to hear, then read again, smooth and clear.", // R16 echo_read
        skills: ["reading.text.fluency"], // RF.1.4.b-c and RF.2.4.b
        need: "Mimi reads a page aloud. Can you read it back to her?", // what the place needs
        thanks: "You read it again, smooth and clear!", // said when the area is helped
      },
    ],
  },
  {
    id: "grove", // world-design §3 land 12
    order: 12, // first science land
    name: "Discovery Grove", // the land's name
    status: "charted", // designed, being painted
    teaches: "What plants and animals need, homes for animals and how animals change them, how many kinds live in a place, how plants grow and spread, body parts that help, and how babies are like their parents.", // life science, K-LS1-1 to 2-LS4-1
    vehicle: "A dandelion glider, floating down the flower path.", // the short trip there
    souvenir: "a pair of petal wings", // the keepsake for helping every area
    palette: "Blossom pink, leaf green, sunny yellow, sky blue.", // mood colours of the painting
    ambient: "Petals drift, leaves sway, butterflies flutter, dew sparkles.", // what the living painting moves
    sound: "Bird calls, buzzing bees, a soft harp.", // the land's sound bed
    arrival: "Smell the flowers! Everything here is alive and growing.", // said on first arrival
    farewell: "The grove is in full bloom! A trail leads into red rock.", // said when every area is helped
    places: [
      {
        id: "needs_garden", // stable id
        name: "Needs Garden", // the area's name
        topic: "What Living Things Need", // the topic card: SCIENCE · What Living Things Need
        guide: guide({
          cast: "dottie", // Dottie the Ladybug, who lives here
          animal: "Ladybug", // the real animal
          sound: "Tip, tap!", // its sound
          catchphrase: "What does it need to grow?", // this place's catchphrase
          fact: "A ladybug eats tiny bugs called aphids that hurt plants.", // checked against the page below
          factSource: "https://www.nationalgeographic.com/animals/invertebrates/facts/ladybugs", // the page that says it
        }),
        stage: "A big flower that opens like a stage.", // where Dottie lands
        props: "Water, sunlight, food and shelter cards to give to plants and animals.", // S12 needs_provider
        skills: ["science.life.needs"], // K-LS1-1 and K-ESS3-1
        need: "The garden looks tired. Give each living thing what it needs.", // what the place needs
        thanks: "Everything is growing! You gave each one water, food or light.", // said when the area is helped
      },
      {
        id: "habitat_hills", // stable id
        name: "Habitat Hills", // the area's name
        topic: "Homes for Animals", // the topic card: SCIENCE · Homes for Animals
        guide: guide({
          cast: "clover", // Clover the Rabbit, who lives here
          animal: "Rabbit", // the real animal
          sound: "Thump, thump!", // its sound
          catchphrase: "Who lives here?", // this place's catchphrase
          fact: "Some wild rabbits live together in tunnels under the ground.", // checked against the page below
          factSource: "https://www.nwf.org/Magazines/National-Wildlife/2013/North-American-Rabbits-Slideshow", // the page that says it
        }),
        stage: "A sunny rock on top of a grassy hill.", // where Clover sits
        props: "Animal cards to move to a pond, a forest or a desert home, then count the kinds; a beaver dam that changes a stream.", // S13 habitat_sort
        skills: ["science.life.habitats", "science.life.change_home", "science.life.diversity"], // K-ESS3-1, K-ESS2-2 and 2-LS4-1
        need: "The animals are lost. Help each one find its home.", // what the place needs
        thanks: "Every animal is home! You matched each one to its place.", // said when the area is helped
      },
      {
        id: "seed_trail", // stable id
        name: "Seed Trail", // the area's name
        topic: "How Plants Grow", // the topic card: SCIENCE · How Plants Grow
        guide: guide({
          cast: "chip", // Chip the Chipmunk, who lives here
          animal: "Chipmunk", // the real animal
          sound: "Chip, chip!", // its sound
          catchphrase: "Let's test it!", // this place's catchphrase
          fact: "A chipmunk carries seeds in pouches in its cheeks.", // checked against the page below
          factSource: "https://kids.nationalgeographic.com/animals/mammals/facts/chipmunk", // the page that says it
        }),
        stage: "A potting bench at the start of the trail.", // where Chip works
        props: "Seed pots with and without water or light; bees and birds that carry seeds and pollen.", // S14 fair_plant_test, S15 seed_pollen_carrier
        skills: ["science.life.plant_growth", "science.life.seeds_pollen"], // 2-LS2-1 and 2-LS2-2
        need: "Chip's seeds are not sprouting. Let's test what plants need.", // what the place needs
        thanks: "The seeds sprout! You tested one change at a time.", // said when the area is helped
      },
      {
        id: "family_nest", // stable id
        name: "Family Nest", // the area's name
        topic: "Parents & Babies", // the topic card: SCIENCE · Parents & Babies
        guide: guide({
          cast: "rory", // Rory the Robin, who lives here
          animal: "Robin", // the real animal
          sound: "Cheer-up!", // its sound
          catchphrase: "Let's find the families.", // this place's catchphrase
          fact: "Mother and father robins both feed their baby birds.", // checked against the page below
          factSource: "https://nationalzoo.si.edu/animals/american-robin", // the page that says it
        }),
        stage: "A wide branch beside a big nest.", // where Rory sits
        props: "Baby and grown-up animal cards to match by how they look and act, and the body parts that help them.", // S16 parent_young_match
        skills: ["science.life.parents_young", "science.life.body_parts"], // 1-LS3-1 and 1-LS1-2; body parts: 1-LS1-1
        need: "The babies are looking for their parents. Can you match them?", // what the place needs
        thanks: "Every baby found its family! You looked for how they are alike.", // said when the area is helped
      },
    ],
  },
  {
    id: "canyon", // world-design §3 land 13
    order: 13, // second science land
    name: "Tinker Canyon", // the land's name
    status: "charted", // designed, being painted
    teaches: "Pushes and pulls, ramps, sunlight and heat, light and shadow, sound and signals, and what things are made of.", // physical science, K-PS2-1 to 2-PS1-4
    vehicle: "A mine cart that rolls down into the canyon.", // the short trip there
    souvenir: "a set of copper gears", // the keepsake for helping every area
    palette: "Red rock, sandy orange, sky blue, copper.", // mood colours of the painting
    ambient: "Dust drifts in sunbeams, gears turn, a lantern glows in a cave.", // what the living painting moves
    sound: "Clinks and clanks, a canyon echo, a bouncy banjo.", // the land's sound bed
    arrival: "Welcome to Tinker Canyon! Here we test how things work.", // said on first arrival
    farewell: "Every workshop hums! Far away, rain clouds gather over the wetlands.", // said when every area is helped
    places: [
      {
        id: "push_park", // stable id
        name: "Push Park", // the area's name
        topic: "Pushes & Pulls", // the topic card: SCIENCE · Pushes & Pulls
        guide: guide({
          cast: "bruno", // Bruno the Bighorn, who lives here
          animal: "Bighorn sheep", // the real animal
          sound: "Baa-bump!", // its sound
          catchphrase: "Push it, or pull it?", // this place's catchphrase
          fact: "Bighorn rams bump their horns together to see who is stronger.", // checked against the page below
          factSource: "https://www.nps.gov/thro/learn/nature/bighorn-sheep.htm", // the page that says it
        }),
        stage: "A flat rock at the bottom of a ramp.", // where Bruno stands
        props: "Carts, balls and a ramp to push, pull and roll toward a flag.", // S1 push_pull, S2 ramp_target
        skills: ["science.phys.push_pull", "science.phys.ramps"], // K-PS2-1 and K-PS2-2
        need: "Bruno wants to move the carts. Push or pull to reach the flag.", // what the place needs
        thanks: "You moved every cart! A bigger push made it go farther.", // said when the area is helped
      },
      {
        id: "warm_ledge", // stable id
        name: "Warm Ledge", // the area's name
        topic: "Sun & Heat", // the topic card: SCIENCE · Sun & Heat
        guide: guide({
          cast: "sunny", // Sunny the Lizard, who lives here
          animal: "Lizard", // the real animal
          sound: "Ahh, sunshine!", // its sound
          catchphrase: "Feel the sun, slowly.", // this place's catchphrase
          fact: "A lizard lies in the sun to warm up its body.", // checked against the page below
          factSource: "https://home.nps.gov/zion/learn/nature/reptiles.htm", // the page that says it
        }),
        stage: "A shady rock beside a sunny ledge.", // where Sunny hangs
        props: "Rocks in sun and shade, and a canopy to make shade.", // S3 sun_shade
        skills: ["science.phys.sun_warmth"], // K-PS3-1 and K-PS3-2; heating and cooling (2-PS1-4) is Materials Market's
        need: "Sunny is too hot in the sun. Can you make some shade?", // what the place needs
        thanks: "You made cool shade! The sun warms what it shines on.", // said when the area is helped
      },
      {
        id: "glow_cave", // stable id
        name: "Glow Cave", // the area's name
        topic: "Light", // the topic card: SCIENCE · Light
        guide: guide({
          cast: "ringo", // Ringo the Ringtail, who lives here
          animal: "Ringtail", // the real animal
          sound: "Peep, peep!", // its sound
          catchphrase: "Let the light shine in!", // this place's catchphrase
          fact: "A ringtail has big eyes that help it see at night.", // checked against the page below
          factSource: "https://www.nps.gov/tont/learn/nature/predators.htm", // the page that says it
        }),
        stage: "A rock at the mouth of a dark cave.", // where Ringo sits
        props: "A lantern, and glass, paper and wood to put in the light's path.", // S5 light_dark_see, S6 light_materials
        skills: ["science.phys.light", "science.phys.light_materials"], // 1-PS4-2 and 1-PS4-3
        need: "The cave is dark. Ringo needs light to see.", // what the place needs
        thanks: "You lit the cave! Some things let light through, and some block it.", // said when the area is helped
      },
      {
        id: "drum_hollow", // stable id
        name: "Drum Hollow", // the area's name
        topic: "Sound & Signals", // the topic card: SCIENCE · Sound & Signals
        guide: guide({
          cast: "tucker", // Tucker the Woodpecker, who lives here
          animal: "Woodpecker", // the real animal
          sound: "Rat-a-tat!", // its sound
          catchphrase: "Feel the drum shake!", // this place's catchphrase
          fact: "A woodpecker drums on wood to talk to other woodpeckers.", // checked against the page below
          factSource: "https://www.audubon.org/magazine/ask-kenn-can-i-identify-woodpeckers-their-drumming", // the page that says it
        }),
        stage: "A hollow log drum in the canyon wall.", // where Tucker sits
        props: "Drums and strings that shake to make sound; a lantern to send signals.", // S4 sound_vibration, S7 signal_pattern
        skills: ["science.phys.sound", "science.phys.signals"], // 1-PS4-1 and 1-PS4-4
        need: "Tucker wants to send a message across the canyon. Use sound or light!", // what the place needs
        thanks: "Your signal reached across! Sound comes from things that shake.", // said when the area is helped
      },
      {
        id: "materials_market", // stable id
        name: "Materials Market", // the area's name
        topic: "Materials", // the topic card: SCIENCE · Materials
        guide: guide({
          cast: "patch", // Patch the Pack Rat, who lives here
          animal: "Pack rat", // the real animal
          sound: "Ooh, shiny!", // its sound
          catchphrase: "What is it made of?", // this place's catchphrase
          fact: "A pack rat collects sticks and many other things for its nest.", // checked against the page below
          factSource: "https://www.nps.gov/orpi/learn/nature/packrat.htm", // the page that says it
        }),
        stage: "A crate stall in the canyon market.", // where Patch works
        props: "Wood, metal, cloth and plastic to sort, test and build with; butter, chocolate and clay to warm and cool.", // S8 material_sort, S9 material_test_pick, S10 rebuild_pieces, S11 heat_change
        skills: ["science.matter.properties", "science.matter.choose", "science.matter.rebuild", "science.matter.heat_change"], // 2-PS1-1, 2-PS1-2, 2-PS1-3 and 2-PS1-4
        need: "Patch's stall is mixed up. Sort things by what they are made of.", // what the place needs
        thanks: "You sorted and tested every piece! Now we can build with them.", // said when the area is helped
      },
    ],
  },
  {
    id: "wetlands", // world-design §3 land 14
    order: 14, // third science land
    name: "Rainy Wetlands", // the land's name
    status: "charted", // designed, being painted
    teaches: "Weather and getting ready for it, patterns of the sun, moon and seasons, maps of land and water, how wind and water change the land, and how we take care of the earth.", // earth and space science, K-ESS2-1 to 2-ESS2-3, and K-ESS3-3
    vehicle: "A lily-pad canoe that paddles through the reeds.", // the short trip there
    souvenir: "a weather vane", // the keepsake for helping every area
    palette: "Reed green, rain grey, pond blue, sunset gold.", // mood colours of the painting
    ambient: "Rain ripples on the ponds, reeds sway, clouds drift, a rainbow fades in.", // what the living painting moves
    sound: "Raindrops, frogs at dusk, a soft rain stick.", // the land's sound bed
    arrival: "Pitter, patter! Rain falls on the wetlands. Let's watch the sky.", // said on first arrival
    farewell: "The sky is clear and bright! You watched it carefully every day.", // said when every area is helped
    places: [
      {
        id: "weather_tower", // stable id
        name: "Weather Tower", // the area's name
        topic: "Weather", // the topic card: SCIENCE · Weather
        guide: guide({
          cast: "hattie", // Hattie the Heron, who lives here
          animal: "Great blue heron", // the real animal
          sound: "Frahnk!", // its sound
          catchphrase: "Rain or shine, let's count!", // this place's catchphrase
          fact: "A heron stands very still in the water to catch fish.", // checked against the page below
          factSource: "https://www.audubon.org/field-guide/bird/great-blue-heron", // the page that says it
        }),
        stage: "The top step of a wooden weather tower.", // where Hattie sits
        props: "Weather pictures to tally: sunny, cloudy, rainy, windy and snowy days.", // S17 weather_tally
        skills: ["science.earth.weather"], // K-ESS2-1 and K-ESS3-2
        need: "Hattie keeps a weather chart. Count the sunny and rainy days.", // what the place needs
        thanks: "Your tally shows the weather! You counted every day.", // said when the area is helped
      },
      {
        id: "sun_moon_hill", // stable id
        name: "Sun & Moon Hill", // the area's name
        topic: "Sun, Moon & Seasons", // the topic card: SCIENCE · Sun, Moon & Seasons
        guide: guide({
          cast: "moss", // Moss the Turtle, who lives here
          animal: "Painted turtle", // the real animal
          sound: "Plunk!", // its sound
          catchphrase: "Watch the sky, slowly.", // this place's catchphrase
          fact: "In winter, a painted turtle buries itself deep in the mud.", // checked against the page below
          factSource: "https://www.nps.gov/bica/learn/nature/painted-turtle.htm", // the page that says it
        }),
        stage: "A flat log at the top of the hill.", // where Moss hangs
        props: "The sun, the moon and the stars to place in day and night skies; daylight in each season.", // S18 sky_cycle
        skills: ["science.space.sky_patterns"], // 1-ESS1-1 and 1-ESS1-2
        need: "Moss watches the sky. Where will the sun be next?", // what the place needs
        thanks: "You found the sky's pattern! It comes again and again.", // said when the area is helped
      },
      {
        id: "water_map_bay", // stable id
        name: "Water Map Bay", // the area's name
        topic: "Land & Water", // the topic card: SCIENCE · Land & Water
        guide: guide({
          cast: "zip", // Zip the Dragonfly, who lives here
          animal: "Dragonfly", // the real animal
          sound: "Zzzip!", // its sound
          catchphrase: "Where is the water?", // this place's catchphrase
          fact: "A dragonfly can fly up, down, forward and even backward.", // checked against the page below
          factSource: "https://blog.nwf.org/2013/08/why-dragonflies-would-make-brilliant-spies/", // the page that says it
        }),
        stage: "A post at the end of a boardwalk over the bay.", // where Zip perches
        props: "Map pieces of land, ponds, rivers and sea to place.", // S19 land_water_map
        skills: ["science.earth.water_maps"], // 2-ESS2-2 and 2-ESS2-3
        need: "Zip flies over the bay. Help him make a map of land and water.", // what the place needs
        thanks: "Your map shows every pond and river!", // said when the area is helped
      },
      {
        id: "washaway_banks", // stable id
        name: "Washaway Banks", // the area's name
        topic: "Wind & Water Change Land", // the topic card: SCIENCE · Wind & Water Change Land
        guide: guide({
          cast: "benny", // Benny the Beaver, who lives here
          animal: "Beaver", // the real animal
          sound: "Slap, slap!", // its sound
          catchphrase: "Let's build it strong.", // this place's catchphrase
          fact: "A beaver builds a dam with sticks and mud.", // checked against the page below
          factSource: "https://nationalzoo.si.edu/animals/beaver", // the page that says it
        }),
        stage: "A muddy bank beside the river.", // where Benny stands
        props: "Sand, rocks, plants and walls to stop wind and water carrying the land away.", // S20 erosion_defense
        skills: ["science.earth.erosion"], // 2-ESS2-1 and 2-ESS1-1 (K-ESS2-2 is Habitat Hills')
        need: "The river washes the bank away. Benny needs it to stay.", // what the place needs
        thanks: "The bank holds! Your rocks and plants keep the land in place.", // said when the area is helped
      },
      {
        id: "cleanup_creek", // stable id
        name: "Clean-Up Creek", // the area's name
        topic: "Taking Care of the Earth", // the topic card: SCIENCE · Taking Care of the Earth
        guide: guide({
          cast: "newton", // Newton the Elephant, who lives here (his one place: no animal travels with the child)
          animal: "Asian elephant", // the real animal
          sound: "Pfoo-woo!", // his trumpet
          catchphrase: "Use it again!", // this place's catchphrase: reuse
          fact: "An elephant sucks water into its trunk, then squirts it into its mouth.", // Smithsonian's National Zoo: an elephant drinks by sucking water into its trunk and squirting it into its mouth
          factSource: "https://nationalzoo.si.edu/animals/asian-elephant", // the page that says it
        }),
        stage: "A wooden deck at the edge of the creek.", // where Newton stands (the empty deck on the wetlands painting)
        props: "Litter to sort into trash, recycling and reuse bins; a dripping tap to turn off.", // reduce, reuse, recycle, save water
        skills: ["science.earth.care"], // K-ESS3-3
        need: "Trash floats in the creek. Help Newton sort it!", // what the place needs
        thanks: "The creek is clean! You sorted and saved water.", // said when the area is helped
      },
    ],
  },
];

/**
 * The places of a land that count today: every place except a charted area of an open land.
 * Input: a land. Returns its places in story order without the `charted` ones. Changes nothing.
 * Every reader that counts, stamps, narrates or opens places goes through this, so a charted area
 * counts toward nothing until it ships.
 */
export function livePlaces(land: Land): Place[] {
  return land.places.filter((p) => !p.charted); // drop the designed-but-not-playable areas
}

export function landById(id: string): Land | undefined {
  return LANDS.find((l) => l.id === id);
}
