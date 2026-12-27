/**
 * The three science lands of the Wonderlings World, lands 12 to 14 in story order: Discovery Grove (life
 * science), Tinker Canyon (physical science) and Rainy Wetlands (earth science). All three are charted:
 * their places, guides, stages, props and skills (`skills.ts`) are decided, and each opens when its
 * skills have activities and its paintings are drawn. `lands.ts` puts them at the end of `LANDS`; the
 * writing rules and the sourced-fact rule there hold here too.
 *
 * Kept in their own file so `lands.ts` stays under its line ceiling without packing lines. The sprite
 * scripts read this file after `lands.ts` (`scripts/sprites/cast.py` `_LANDS_TS`).
 */

import type { Land } from "./types";
import { guide } from "./castGuides"; // a place's guide: name and sprite from the roster

export const SCIENCE_LANDS: readonly Land[] = [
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
