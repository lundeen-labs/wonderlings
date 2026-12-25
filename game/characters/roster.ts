/**
 * The ten drawn BrainBuddies animals, copied from Tyler's BrainBuddies spec: the subject and personality
 * columns of the animal tables, the voice profile, the character description, and the "Core
 * Animation Theme" as each animal's signature movement. Each guides exactly one place and its role names
 * it; Newton's place is Clean-Up Creek in Rainy Wetlands, Echo's is Parrot Perch (no animal is a companion,
 * 2026-12-10).
 */

import type { CastId, JungleId, NativeId } from "./types"; // the drawn jungle animals, every animal, and the natives

export interface AnimalInfo {
  id: JungleId;
  name: string;
  species: string;
  fullName: string;
  /** Spec subject and character description. */
  role: string;
  personality: string;
  voice: string;
  /** Spec "Core Animation Theme": the way this animal moves. */
  signature: string;
}

export const ANIMALS: Record<JungleId, AnimalInfo> = {
  newton: {
    id: "newton",
    name: "Newton",
    species: "Elephant",
    fullName: "Newton the Elephant",
    role: "Science: caring earth keeper who guides Clean-Up Creek in Rainy Wetlands (taking care of the Earth), and nowhere else",
    personality: "Patient, caring helper",
    voice: "Deep, calm, methodical tone",
    signature: "Slow, thoughtful movements, trunk gestures",
  },
  beaker: {
    id: "beaker",
    name: "Beaker",
    species: "Monkey",
    fullName: "Beaker the Monkey",
    role: "Math: energetic explorer with goggles who guides Banana Grove (counting), and nowhere else",
    personality: "Energetic explorer",
    voice: "High-pitched, excited, rapid speech",
    signature: "Bouncing, swinging, discovery gestures",
  },
  rhythm: {
    id: "rhythm",
    name: "Rhythm",
    species: "Frog",
    fullName: "Rhythm the Frog",
    role: "Math: cheerful pond musician who guides Lily Pond (adding to 20), and nowhere else",
    personality: "Rhythmic guide",
    voice: "Cheerful, rhythmic, musical quality",
    signature: "Hopping, dancing, musical movements",
  },
  atlas: {
    id: "atlas",
    name: "Atlas",
    species: "Gorilla",
    fullName: "Atlas the Gorilla",
    role: "Math: gentle giant who stacks bamboo tens at Tower Cliffs (tens and ones), and nowhere else",
    personality: "Gentle giant",
    voice: "Deep, supportive, protective tone",
    signature: "Powerful but careful movements",
  },
  pixel: {
    id: "pixel",
    name: "Pixel",
    species: "Chameleon",
    fullName: "Pixel the Chameleon",
    role: "Math: adaptive puzzle master who guides Seesaw River (equal sides), and nowhere else",
    personality: "Adaptive helper",
    voice: "Clever, adaptable, helpful tone",
    signature: "Color-changing, shape-shifting",
  },
  palette: {
    id: "palette",
    name: "Palette",
    species: "Toucan",
    fullName: "Palette the Toucan",
    role: "Math: colorful artist with a paint-splattered beak who guides Toucan Treetops (patterns and sorting), and nowhere else",
    personality: "Artistic inspiration",
    voice: "Musical, varied pitch, artistic flair",
    signature: "Fluid, graceful motions, paint flourishes",
  },
  zen: {
    id: "zen",
    name: "Zen",
    species: "Sloth",
    fullName: "Zen the Sloth",
    role: "Math: calm, slow guide of Hammock Hollow (adding and taking away), and nowhere else",
    personality: "Calm presence",
    voice: "Soft, soothing, zen-like tone",
    signature: "Slow, meditative movements",
  },
  echo: {
    id: "echo",
    name: "Echo",
    species: "Parrot",
    fullName: "Echo the Parrot",
    role: "Math: chatty parrot who says each position word twice at Parrot Perch (above and below), and nowhere else",
    personality: "Social communicator",
    voice: "Talkative, social, encouraging",
    signature: "Wing gestures, mimicking actions",
  },
  sage: {
    id: "sage",
    name: "Sage",
    species: "Jaguar",
    fullName: "Sage the Jaguar",
    role: "Math: mysterious jaguar with reading glasses who guides Jaguar Rocks (quick looks), and nowhere else",
    personality: "Mysterious storyteller",
    voice: "Whispered, dramatic storytelling tone",
    signature: "Prowling, dramatic poses, book interactions",
  },
  journey: {
    id: "journey",
    name: "Journey",
    species: "Butterfly",
    fullName: "Journey the Butterfly",
    role: "Math: gentle guide of Butterfly Meadow (heavier and lighter), and nowhere else",
    personality: "Inspirational guide",
    voice: "Light, inspiring, transformative tone",
    signature: "Floating, transformative motions",
  },
};

/** A native animal's card: everything the jungle cast's card has, plus the land it lives in. */
export interface NativeInfo extends Omit<AnimalInfo, "id"> {
  id: NativeId; // the native's cast id
  /** The land the animal lives in and guides (a `story/lands.ts` land id). */
  land: string;
}

/**
 * One native's card from a compact row. Inputs: id, land, name, species, role, personality, voice (the tone
 * the narration render reads from `scripts/narration/voices.json` `profile`), signature movement. Returns
 * the card with its full name ("Shelly the Hermit Crab"). Changes nothing.
 */
const native = (id: NativeId, land: string, name: string, species: string, role: string, personality: string, voice: string, signature: string): NativeInfo => ({
  id, // the cast id
  land, // where it lives
  name, // its first name
  species, // the real animal
  fullName: `${name} the ${species}`, // the name the child hears
  role, // what it guides
  personality, // who it is
  voice, // how it sounds
  signature, // how it moves
});

/**
 * Every land's own animals (Tyler, 2026-11-02: "Each environment should have its own animals that are for
 * that environment. Every individual animal will also have its own voice and tone."). Each animal lives
 * where its real species lives, and each has a voice no other animal shares: its own human reference
 * reader, pitch, energy and pace (`scripts/narration/voices.json`).
 */
export const NATIVES: Record<NativeId, NativeInfo> = {
  shelly: native("shelly", "reef", "Shelly", "Hermit Crab", "Parts and whole at Shell Beach", "Busy beachcomber", "Quick, clicky, cheerful", "Scuttling sideways, peeking out of her shell"), // Coral Reef
  otto: native("otto", "reef", "Otto", "Sea Otter", "Subtracting in the Kelp Forest", "Easygoing floater", "Relaxed, playful, warm", "Floating on his back, paws together"),
  clementine: native("clementine", "reef", "Clementine", "Clownfish", "Story problems in the Coral Garden", "Bubbly friend", "Bubbly, bright, fast", "Darting in and out of her anemone"),
  inky: native("inky", "reef", "Inky", "Octopus", "Counting to 120 and tens in Octopus Cave", "Clever counter", "Curious, clever, wiggly", "Waving eight arms one after another"),
  bluebell: native("bluebell", "sky", "Bluebell", "Bluebird", "Graphs on Cloud Meadow", "Sweet singer", "Sweet, sing-song, light", "Hopping and fluttering between clouds"), // Sky Isles
  albert: native("albert", "sky", "Albert", "Albatross", "Measuring on Kite Ridge", "Grand traveller", "Deep, grand, unhurried", "Gliding on wide still wings"),
  hummy: native("hummy", "sky", "Hummy", "Hummingbird", "Skip counting at Balloon Port", "Tiny dynamo", "Tiny, zippy, very quick", "Hovering in place with blurred wings"),
  gus: native("gus", "sky", "Gus", "Goose", "Telling time on Sundial Peak", "Friendly leader", "Honking, loud, friendly", "Waddling, then flapping big wings"),
  cammie: native("cammie", "desert", "Cammie", "Camel", "Shapes at the Oasis", "Calm wanderer", "Slow, calm, drawling", "Swaying steps, long blinks"), // Sunny Desert
  rosie: native("rosie", "desert", "Rosie", "Roadrunner", "Sides and corners in the Cactus Garden", "Speedy explorer", "Fast, zippy, breathless", "Dashing off and skidding to a stop"),
  finn: native("finn", "desert", "Finn", "Fennec Fox", "Building shapes on Dune Ridge", "Gentle listener", "Soft-spoken, gentle", "Swivelling his big ears to listen"),
  tilly: native("tilly", "desert", "Tilly", "Tortoise", "Equal shares at the Sunset Tent", "Wise old friend", "Very slow, wise, kind", "Stretching her neck slowly out of her shell"),
  gracie: native("gracie", "mountains", "Gracie", "Mountain Goat", "Hundreds on Switchback Trail", "Brave climber", "Bright, brave, sure", "Leaping from ledge to ledge"), // Snowy Mountains
  marty: native("marty", "mountains", "Marty", "Marmot", "Adding to 1000 in Pine Hollow", "Chatty lookout", "Chatty, whistly, eager", "Standing up tall on a rock to whistle"),
  luna: native("luna", "mountains", "Luna", "Snow Leopard", "Subtracting at the Snow Lodge", "Quiet protector", "Quiet, gentle, purring", "Curling her long fluffy tail"),
  yuki: native("yuki", "mountains", "Yuki", "Yak", "Money at the Summit Market", "Warm trader", "Deep, warm, steady", "Shaking snow off her shaggy coat"),
  mo: native("mo", "savanna", "Mo", "Meerkat", "Odd, even and arrays at Acacia Shade", "Alert lookout", "Alert, quick, bright", "Popping up to stand and look around"), // Sunny Savanna
  gigi: native("gigi", "savanna", "Gigi", "Giraffe", "Equal groups at the Waterhole", "Dreamy gentle giant", "Gentle, dreamy, airy", "Stretching her long neck to the treetops"),
  ziggy: native("ziggy", "savanna", "Ziggy", "Zebra", "Sharing and grouping at Termite Towers", "Bouncy joker", "Bouncy, playful, giggly", "Kicking up his heels"),
  leo: native("leo", "savanna", "Leo", "Lion Cub", "Times facts on Baobab Bridge", "Proud little leader", "Proud, warm, a little roar", "Shaking his small mane, then a tiny roar"),
  frost: native("frost", "polar", "Frost", "Arctic Fox", "Area and perimeter at Igloo Village", "Crisp planner", "Crisp, clever, clear", "Pouncing nose-first into the snow"), // Polar Ice
  poppy: native("poppy", "polar", "Poppy", "Puffin", "Unit fractions on Puffin Cliffs", "Perky helper", "Perky, chirpy, cheerful", "Bobbing her bright beak"),
  bo: native("bo", "polar", "Bo", "Polar Bear Cub", "Fractions on a line at Aurora Pond", "Cuddly explorer", "Soft, deep, cuddly", "Sliding on his tummy across the ice"),
  bella: native("bella", "polar", "Bella", "Beluga", "Equal fractions at Whale Bay", "Singing whale", "Musical, sing-song, sweet", "Blowing bubble rings"),
  lumi: native("lumi", "space", "Lumi", "Luna Moth", "Rounding in the Moon Garden", "Dreamy moon dancer", "Whisper-soft, dreamy", "Drifting in slow moonlit circles"), // Starlit Space
  orbit: native("orbit", "space", "Orbit", "Owl", "Elapsed time at the Planet Parade", "Wise night watcher", "Low, wise, calm", "Turning his head slowly all the way round"),
  nova: native("nova", "space", "Nova", "Bat", "Line plots on Comet Slide", "Zippy night flyer", "Squeaky, excited, quick", "Swooping loops, then hanging upside down"),
  twinkle: native("twinkle", "space", "Twinkle", "Firefly", "Number patterns on the Star Bridge", "Sparkly pattern maker", "Sparkly, bright, twinkly", "Flashing her glow on and off in patterns"),
  dash: native("dash", "waterfall", "Dash", "Dipper", "Rhymes at Rhyme Rocks", "Bouncy echo", "Bouncy, bright, bobbing", "Bobbing up and down on a wet rock"), // Word Waterfall
  kip: native("kip", "waterfall", "Kip", "Kingfisher", "Word beats on Drum Ledge", "Sharp drummer", "Brisk, rattly, punchy", "Diving, then a rattling call"),
  paddle: native("paddle", "waterfall", "Paddle", "Platypus", "First, last and middle sounds at the Sound Pools", "Quirky listener", "Quirky, curious, careful", "Paddling with webbed feet, bill down"),
  sal: native("sal", "waterfall", "Sal", "Salmon", "Sounds in a word on Box Bridge", "Determined climber", "Determined, brave, steady", "Leaping up step by step"),
  ripple: native("ripple", "waterfall", "Ripple", "River Otter", "Blending sounds at Slide Rapids", "Giggly slider", "Giggly, playful, fast", "Sliding down the bank on her belly"),
  nell: native("nell", "waterfall", "Nell", "Newt", "Swapping sounds at Swap Spring", "Shy changer", "Small, shy, gentle", "Wriggling her tail, blinking slowly"),
  bea: native("bea", "orchard", "Bea", "Honeybee", "Letters in the Letter Garden", "Busy dancer", "Busy, buzzy, cheerful", "Waggle-dancing in figure eights"), // Alphabet Orchard
  nutmeg: native("nutmeg", "orchard", "Nutmeg", "Squirrel", "Building words in the Tile Workshop", "Quick builder", "Quick, chattery, eager", "Flicking her bushy tail, nut in paws"),
  inchy: native("inchy", "orchard", "Inchy", "Inchworm", "Word chains on the Word Ladder", "Careful stepper", "Slow, careful, thoughtful", "Bunching up, then stretching out"),
  hazel: native("hazel", "orchard", "Hazel", "Hedgehog", "Long and short vowels at the Vowel Switch", "Shy sweetheart", "Shy, sweet, soft", "Curling into a ball and uncurling"),
  dabble: native("dabble", "orchard", "Dabble", "Duck", "Letter pairs at the Digraph Docks", "Silly splasher", "Silly, cheerful, quacky", "Tipping tail-up to dabble"),
  penny: native("penny", "town", "Penny", "Pigeon", "Sight words on the Sight Word Stones", "Friendly neighbour", "Friendly, cooing, homey", "Bobbing her head as she walks"), // Storybook Town
  roxie: native("roxie", "town", "Roxie", "Raccoon", "Reading words at the Picture Match Market", "Clever finder", "Sly, clever, playful", "Feeling things with her front paws"),
  millie: native("millie", "town", "Millie", "Dormouse", "Big words at the Syllable Mill", "Tiny hard worker", "Tiny, squeaky, quick", "Twitching her whiskers"),
  ollie: native("ollie", "town", "Ollie", "Opossum", "Acting it out on the Act-It-Out Stage", "Dramatic actor", "Dramatic, theatrical, warm", "Taking a big bow, then playing asleep"),
  mimi: native("mimi", "town", "Mimi", "Mockingbird", "Reading again in the Echo Library", "Showy copycat", "Showy, sing-song, bright", "Puffing up and singing many songs"),
  dottie: native("dottie", "grove", "Dottie", "Ladybug", "What living things need in the Needs Garden", "Cheerful gardener", "Cheerful, gentle, warm", "Opening her spotted shell to fly"), // Discovery Grove
  clover: native("clover", "grove", "Clover", "Rabbit", "Habitats on Habitat Hills", "Quick home finder", "Soft, quick, friendly", "Thumping a back foot, ears up"),
  chip: native("chip", "grove", "Chip", "Chipmunk", "Plant tests on the Seed Trail", "Excited tester", "Fast, excited, chirpy", "Stuffing seeds into his cheeks"),
  rory: native("rory", "grove", "Rory", "Robin", "Families at the Family Nest", "Cheery parent", "Cheery, morning-bright", "Hopping and cocking his head to listen"),
  bruno: native("bruno", "canyon", "Bruno", "Bighorn", "Pushes and pulls in Push Park", "Bold strongman", "Bold, deep, booming", "Lowering his curly horns to push"), // Tinker Canyon
  sunny: native("sunny", "canyon", "Sunny", "Lizard", "Sun and shade on the Warm Ledge", "Laid-back sunbather", "Lazy, relaxed, drawling", "Doing push-ups on a warm rock"),
  ringo: native("ringo", "canyon", "Ringo", "Ringtail", "Light in the Glow Cave", "Shy night explorer", "Shy, hushed, curious", "Swishing his striped tail"),
  tucker: native("tucker", "canyon", "Tucker", "Woodpecker", "Sound and signals at Drum Hollow", "Rhythmic signaller", "Punchy, rhythmic, quick", "Drumming his beak on wood"),
  patch: native("patch", "canyon", "Patch", "Pack Rat", "Materials at the Materials Market", "Excited collector", "Excited, chattery, curious", "Holding up a shiny find"),
  hattie: native("hattie", "wetlands", "Hattie", "Heron", "Weather at the Weather Tower", "Poised watcher", "Poised, elegant, clear", "Standing on one leg, very still"), // Rainy Wetlands
  moss: native("moss", "wetlands", "Moss", "Turtle", "Sun and moon on Sun & Moon Hill", "Patient sky watcher", "Slow, patient, deep", "Pulling his head in and out of his shell"),
  zip: native("zip", "wetlands", "Zip", "Dragonfly", "Land and water at Water Map Bay", "Zippy mapper", "Zippy, buzzy, bright", "Darting forward, then backward"),
  benny: native("benny", "wetlands", "Benny", "Beaver", "Holding the land at Washaway Banks", "Hard-working builder", "Hearty, steady, proud", "Slapping his flat tail on the water"),
};

/**
 * Any cast member's card, jungle or native. Input: a cast id. Returns its name, species, personality,
 * voice and signature movement. Changes nothing.
 */
export function castInfo(id: CastId): AnimalInfo | NativeInfo {
  return (ANIMALS as Record<string, AnimalInfo>)[id] ?? NATIVES[id as NativeId]; // the jungle card, else the native card
}
