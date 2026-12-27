# The Wonderlings World: math, science and reading

**Status:** design, 2026-11-01. **Replaces:** the single four-place jungle map as the top level of the app.
**Grounded in:** `story/lands.ts` (8 lands, Jungle open, 7 charted), `story/types.ts` (Land and Place), `worldmap/WorldMapView.tsx` and `worldmap/journey.ts` (the painted journey map, `STATION_LOOK` subject and topic cards), `game/guides.ts` (`JUNGLE_REGIONS`, `guideFor`), `rewards/catalog.ts` (`REGIONS`), Tyler's 10-animal spec in `_ideas/BrainBuddies` (glossy 2.5D chibi style, like Lucas & Friends), `docs/product/expansion-plan.md`, and the curriculum task list in Zoho.

Tyler, 2026-11-01: *"I not only want 4, but I want the different environments ... they're like arrows to go to different areas. I want there to be a map that displays how many areas there are ... an actual world ... a math science reading world, not just math science reading jungle."*

---

## 1. The idea

The jungle becomes **one land in a world of 14 lands**. Here is how it fits together:

- **Land.** A land is a biome, such as a reef, a desert, a waterfall canyon or a town. Each land is home to one subject and one part of it. For example, Word Waterfall is *Reading: the sounds you hear*.
- **Host.** Each land has one **host** animal, who stands at its signposts.
- **Areas.** Each land holds between 1 and 9 **areas**. An area is one skill cluster with its own guide.
- **World map.** The **World map** shows every land, its subject, and how many areas it has. It also shows how far the child has got in each land.
- **Signpost arrows.** At the edges of each land, **signpost arrows** lead to the lands next door.

| | Lands | Areas | Areas in the K-2 release (v1) | Areas waiting for Grade 3 |
|---|---|---|---|---|
| **Math** | 8 | 37 | 26 (6 lands) | 11 (Savanna 3, Polar Ice 4, Starlit Space 4) |
| **Reading** | 3 | 16 | 16 | 0 |
| **Science** | 3 | 14 | 14 | 0 |
| **World** | **14** | **67** | **56 in 12 lands (84% of areas)** | **11** |

Split of the 56 K-2 areas by subject: math 46%, reading 29%, science 25%. (Clean-Up Creek, Rainy Wetlands' fifth area, Butterfly Meadow, the Jungle's eighth, and Parrot Perch, the Jungle's ninth, were added on 2026-12-10.)

**Words.** The code keeps its names, so saved progress and the Godot build still work.

| Child sees | Code name | What it is |
|---|---|---|
| the World | `WORLD` (new, `world/graph.ts`) | the 14 lands and the paths between them |
| a land | `Land` (`story/types.ts`) | an environment (biome) with one subject, one host and its areas |
| a place | `Place` | an area: one skill cluster, one guide on a stage, a topic card |
| a signpost | `Land.neighbours[]` (new) | an arrow at a land's edge leading to a neighbour |

---

## 2. Geography

The world is one painted continent. **Math** fills the west and north, **Reading** the east and **Science** the south. The Wonderlings Jungle sits in the middle, and it is still where the child starts. Starlit Space floats above the map; the child reaches it by rocket from Sky Isles.

```
                                        ( Starlit Space )            <- up from Sky Isles
                                                |
 col 1              col 2               col 3               col 4               col 5
 [Polar Ice] ---- [Snowy Mountains] -- [Sky Isles] ------ [Alphabet Orchard] -- [Storybook Town]
                        |                   |                   |                 /
 [Sunny Savanna] - [Coral Reef] ------ [WONDERLINGS JUNGLE] - [Word Waterfall] ---/
       |                |                   |                   |
 [Sunny Desert] -- [Rainy Wetlands] -- [Discovery Grove] -- [Tinker Canyon]

 Math: Jungle, Reef, Sky Isles, Desert, Mountains, Savanna, Polar Ice, Space
 Reading: Word Waterfall, Alphabet Orchard, Storybook Town
 Science: Discovery Grove, Tinker Canyon, Rainy Wetlands
```

From the Jungle, one arrow leads to each subject. North (Sky Isles) and west (Coral Reef) lead to more math. East leads to Reading (Word Waterfall). South leads to Science (Discovery Grove).

### The 19 paths (one table; every arrow comes from it)

| # | From | Arrow | To | What the path is |
|---|---|---|---|---|
| 1 | Polar Ice | east | Snowy Mountains | an icy pass |
| 2 | Snowy Mountains | east | Sky Isles | a cloud bridge off the peaks |
| 3 | Sky Isles | east | Alphabet Orchard | a balloon landing in the orchard |
| 4 | Alphabet Orchard | east | Storybook Town | the orchard lane into town |
| 5 | Sunny Savanna | east | Coral Reef | the dusty track down to the beach |
| 6 | Coral Reef | east | Wonderlings Jungle | the beach path into the trees |
| 7 | Wonderlings Jungle | east | Word Waterfall | the river under the canopy |
| 8 | Sunny Desert | east | Rainy Wetlands | a dry wash that turns into a marsh |
| 9 | Rainy Wetlands | east | Discovery Grove | a boardwalk over the reeds |
| 10 | Discovery Grove | east | Tinker Canyon | a trail into red rock |
| 11 | Snowy Mountains | south | Coral Reef | a mountain stream down to the sea |
| 12 | Coral Reef | south | Rainy Wetlands | the tidal marsh |
| 13 | Sky Isles | south | Wonderlings Jungle | the balloon's rope ladder |
| 14 | Wonderlings Jungle | south | Discovery Grove | the flower path |
| 15 | Alphabet Orchard | south | Word Waterfall | the stream from the orchard pond |
| 16 | Word Waterfall | south | Tinker Canyon | the river into the canyon |
| 17 | Sunny Savanna | south | Sunny Desert | the dry lands |
| 18 | Storybook Town | south-west | Word Waterfall | the river road |
| 19 | Sky Isles | up | Starlit Space | the Star Rocket pad |

Every path works both ways. A path shows as an arrow at **both** ends, so the 19 paths make **38 arrows**:

| Land | Number of arrows | | Land | Number of arrows |
|---|---|---|---|---|
| Wonderlings Jungle | 4 | | Word Waterfall | 4 |
| Coral Reef | 4 | | Alphabet Orchard | 3 |
| Sky Isles | 4 | | Storybook Town | 2 |
| Snowy Mountains | 3 | | Discovery Grove | 3 |
| Sunny Savanna | 2 | | Tinker Canyon | 2 |
| Sunny Desert | 2 | | Rainy Wetlands | 3 |
| Polar Ice | 1 | | Starlit Space | 1 |

---

## 3. Every land and area

Each area shows a topic card over its guide's head, such as "MATH · Counting". The Wave 0 tasks move the subject and topic into `Place`.

### Math (8 lands, 37 areas)

**1. Wonderlings Jungle.** Host: **Beaker the Monkey**. Math: numbers to 20, adding and taking away, patterns. Trip: on foot. 9 areas.

| Area | Guide | Topic card | Skills | Wave |
|---|---|---|---|---|
| Banana Grove (`number_meadow`) | Beaker the Monkey | MATH · Counting | count, cardinality, compare, count_sequence, numerals_20, one_more_less, compare_numerals | live |
| Lily Pond (`fact_forest`) | Rhythm the Frog | MATH · Adding to 20 | make_ten, add_within_20, count_on, doubles_near, within_10 | live |
| Tower Cliffs (`place_valley`) | Atlas the Gorilla | MATH · Tens & Ones | teen, two_digit, compare_two_digit | live |
| Seesaw River (`balance_bay`) | Pixel the Chameleon | MATH · Equal Sides | equality.relation, unknown_position | live |
| Jaguar Rocks | Sage the Jaguar | MATH · Quick Looks | number_sense.subitize | 1 |
| Toucan Treetops | Palette the Toucan | MATH · Patterns & Sorting | match, patterns.repeat, extend_create, data.sort_classify (patterns.growing dropped, Fixed 2026-12-25) | 1 |
| Hammock Hollow | Zen the Sloth | MATH · Adding & Taking Away | join_separate_10, story_problems_10, number_bonds_10, within_5 | 1b |
| Butterfly Meadow (`butterfly_meadow`, 2026-12-10) | Journey the Butterfly | MATH · Heavier & Lighter | measurement.compare_weight (K.MD.A.1-2, weight) | charted |
| Parrot Perch (`parrot_perch`, 2026-12-10) | Echo the Parrot | MATH · Above & Below | geometry.position (K.G.A.1; ELOF P-MATH 10) | charted |

**2. Coral Reef.** Host: **Shelly the Hermit Crab**. Math: parts and whole, subtracting within 20, story problems, counting to 120 and tens. Trip: a little bubble boat. 4 areas.

| Area | Guide | Topic card |
|---|---|---|
| Shell Beach | Shelly the Hermit Crab | MATH · Parts & Whole |
| Kelp Forest | Otto the Sea Otter | MATH · Subtracting to 20 |
| Coral Garden | Clementine the Clownfish | MATH · Story Problems |
| Octopus Cave | Inky the Octopus | MATH · Counting to 120 & Tens |

**3. Sky Isles.** Host: **Bluebell the Bluebird**. Math: measuring and adding lengths (all of length at Kite Ridge), time, graphs, skip counting by 5s and 10s. Trip: hot-air balloon. 4 areas.

| Area | Guide | Topic card |
|---|---|---|
| Cloud Meadow | Bluebell the Bluebird | MATH · Graphs |
| Kite Ridge | Albert the Albatross | MATH · Measuring Length |
| Balloon Port | Hummy the Hummingbird | MATH · Skip Counting |
| Sundial Peak | Gus the Goose | MATH · Telling Time |

**4. Sunny Desert.** Host: **Cammie the Camel**. Math: shapes and equal shares. Trip: camel caravan. 4 areas.

| Area | Guide | Topic card |
|---|---|---|
| Oasis | Cammie the Camel | MATH · Shapes |
| Cactus Garden | Rosie the Roadrunner | MATH · Shape Sides & Corners |
| Dune Ridge | Finn the Fennec Fox | MATH · Building Shapes |
| Sunset Tent | Tilly the Tortoise | MATH · Equal Shares |

**5. Snowy Mountains.** Host: **Gracie the Mountain Goat**. Math: hundreds, counting to 1,000, adding and subtracting to 100 and 1,000, money (adding within 100 by tens and ones is Octopus Cave's, Fixed 2026-12-25). Trip: mountain train. 4 areas.

| Area | Guide | Topic card |
|---|---|---|
| Switchback Trail | Gracie the Mountain Goat | MATH · Hundreds |
| Pine Hollow | Marty the Marmot | MATH · Adding to 1000 |
| Snow Lodge | Luna the Snow Leopard | MATH · Subtracting to 1000 |
| Summit Market | Yuki the Yak | MATH · Money |

**6. Sunny Savanna.** Host: **Mo the Meerkat**. Math: odd and even, arrays, then Grade 3 multiplying and dividing. Trip: safari jeep. 4 areas, 1 of them K-2. Termite Towers is division only; every times-facts skill (`facts_3_4_6` included) is Baobab Bridge's (Fixed 2026-12-25).

| Area | Guide | Topic card | Band |
|---|---|---|---|
| Acacia Shade | Mo the Meerkat | MATH · Odd, Even & Arrays | Grade 2 |
| Waterhole | Gigi the Giraffe | MATH · Equal Groups | Grade 3 |
| Termite Towers | Ziggy the Zebra | MATH · Sharing & Grouping | Grade 3 |
| Baobab Bridge | Leo the Lion Cub | MATH · Times Facts | Grade 3 |

**7. Polar Ice** (Grade 3). Host: **Frost the Arctic Fox**. Math: area, perimeter, fractions. Trip: icebreaker. 4 areas: Igloo Village (Frost, *Area & Perimeter*), Puffin Cliffs (Poppy, *Unit Fractions*), Aurora Pond (Bo, *Fractions on a Line*), Whale Bay (Bella, *Equal Fractions*).

**8. Starlit Space** (Grade 3 and review). Host: **Lumi the Luna Moth**. Trip: Star Rocket. 4 areas: Moon Garden (Lumi, *Rounding*), Planet Parade (Orbit the Owl, *Elapsed Time*), Comet Slide (Nova the Bat, *Line Plots*: whole-unit line plots, 2.MD.D.9, are its first rung, Fixed 2026-12-25), Star Bridge (Twinkle the Firefly, *Number Patterns*).

### Reading (3 lands, 16 areas)

The reading lands follow the order of the Common Core Foundational Skills. *Sounds you hear* comes first, then *letters and sounds*, then *words and stories*.

**9. Word Waterfall.** Host: **Dash the Dipper**. A waterfall canyon pouring off the Sky Isles. Reading: the sounds you hear (phonological awareness). Trip: a leaf raft down the river. 6 areas.

| Area | Guide | Topic card | Skill | Kind | Standard | Wave |
|---|---|---|---|---|---|---|
| Rhyme Rocks | Dash the Dipper | READING · Rhymes | reading.pa.rhyme | R01 rhyme_pair | RF.K.2.a | B |
| Drum Ledge | Kip the Kingfisher | READING · Word Beats | reading.pa.syllable | R02 syllable_clap | RF.K.2.b | B |
| Sound Pools | Paddle the Platypus | READING · First, Last & Middle Sounds | reading.pa.initial / final / medial | R04 sound_sort | RF.K.2.d, RF.1.2.c | B |
| Box Bridge | Sal the Salmon | READING · Sounds in a Word | reading.pa.segment (grade 1) | R05 sound_boxes | RF.1.2.d | B |
| Slide Rapids | Ripple the River Otter | READING · Blending Sounds | reading.pa.blend, reading.pa.blend_phonemes (new) | R03 onset_rime_slide | RF.K.2.c, RF.1.2.b | D1 |
| Swap Spring | Nell the Newt | READING · Swapping Sounds | reading.pa.substitute (new) | R06 sound_swap | RF.K.2.e | D1 |

**10. Alphabet Orchard.** Host: **Bea the Honeybee**. An orchard where letters grow like fruit. Reading: letters and their sounds (print and phonics). Trip: a pony cart. 5 areas.

| Area | Guide | Topic card | Skill | Kind | Standard | Wave |
|---|---|---|---|---|---|---|
| Letter Garden | Bea the Honeybee | READING · Letters | reading.print.letters, reading.phon.letter_sound | R07 letter_match | RF.K.1.d, RF.K.3.a | B |
| Tile Workshop | Nutmeg the Squirrel | READING · Building Words | reading.phon.cvc_build | R08 tile_build | RF.K.3.a-b, RF.1.3.b | B |
| Word Ladder | Inchy the Inchworm | READING · Word Chains | reading.phon.word_chain (new) | R09 word_chain | RF.K.3.d | D1 |
| Vowel Switch | Hazel the Hedgehog | READING · Long & Short Vowels | reading.phon.vowels, reading.phon.vowel_teams (new) | R10 vowel_switch | RF.1.2.a, RF.1.3.c, RF.2.3.a, RF.2.3.b, RF.2.3.e | D1 |
| Digraph Docks | Dabble the Duck | READING · Two Letters, One Sound | reading.phon.digraphs (new) | R11 digraph_magnet | RF.1.3.a | D1 |

**11. Storybook Town.** Host: **Penny the Pigeon**. A little town of libraries and a theatre. Reading: words, sentences and stories. Trip: a town tram. 5 areas.

| Area | Guide | Topic card | Skill | Kind | Standard | Wave |
|---|---|---|---|---|---|---|
| Sight Word Stones | Penny the Pigeon | READING · Sight Words | reading.words.sight (new) | R12 sight_word | RF.K.3.c, RF.1.3.g, RF.2.3.f | D1 |
| Picture Match Market | Roxie the Raccoon | READING · Read & Match | reading.words.decode (new) | R14 decode_match | RF.1.3.b | D1 |
| Syllable Mill | Millie the Dormouse | READING · Big Words | reading.words.multisyllable (new) | R13 syllable_split | RF.1.3.d-f, RF.2.3.c-d | D1 |
| Act-It-Out Stage | Ollie the Opossum | READING · Sentences | reading.text.sentences (new) | R15 act_it_out | RF.K.4, RF.1.4.a | D1 |
| Echo Library | Mimi the Mockingbird | READING · Read It Again | reading.text.fluency (new) | R16 echo_read | RF.1.4.b-c, RF.2.4.b | D1 |

### Science (3 lands, 14 areas)

**12. Discovery Grove.** Host: **Dottie the Ladybug**. A flowering grove. Science: living things. Trip: a dandelion glider. 4 areas.

| Area | Guide | Topic card | Kinds | Standards | Wave |
|---|---|---|---|---|---|
| Needs Garden | Dottie the Ladybug | SCIENCE · What Living Things Need | S12 needs_provider | K-LS1-1, K-ESS3-1 | C |
| Habitat Hills | Clover the Rabbit | SCIENCE · Homes for Animals | S13 habitat_sort (counting kinds in D2) | K-ESS3-1, 2-LS4-1, K-ESS2-2 (`science.life.change_home`, Fixed 2026-12-25) | C / D2 |
| Seed Trail | Chip the Chipmunk | SCIENCE · How Plants Grow | S14 fair_plant_test, S15 seed_pollen_carrier | 2-LS2-1, 2-LS2-2 | D2 |
| Family Nest | Rory the Robin | SCIENCE · Parents & Babies | S16 parent_young_match | 1-LS3-1, 1-LS1-2, 1-LS1-1 (`science.life.body_parts`, Fixed 2026-12-25) | D2 |

**13. Tinker Canyon.** Host: **Bruno the Bighorn**. A red-rock canyon full of workshops. Science: forces, light, sound, heat and materials. Trip: a mine cart. 5 areas.

| Area | Guide | Topic card | Kinds | Standards | Wave |
|---|---|---|---|---|---|
| Push Park | Bruno the Bighorn | SCIENCE · Pushes & Pulls | S1 push_pull, S2 ramp_target | K-PS2-1, K-PS2-2 | C / D2 |
| Warm Ledge | Sunny the Lizard | SCIENCE · Sun & Heat | S3 sun_shade | K-PS3-1, K-PS3-2 | C |
| Glow Cave | Ringo the Ringtail | SCIENCE · Light | S5 light_dark_see, S6 light_materials | 1-PS4-2, 1-PS4-3 | C / D2 |
| Drum Hollow | Tucker the Woodpecker | SCIENCE · Sound & Signals | S4 sound_vibration, S7 signal_pattern | 1-PS4-1, 1-PS4-4 | D2 |
| Materials Market | Patch the Pack Rat | SCIENCE · Materials | S8 material_sort, S9 material_test_pick, S10 rebuild_pieces, S11 heat_change (moved from Warm Ledge, Fixed 2026-12-25) | 2-PS1-1, 2-PS1-2, 2-PS1-3, 2-PS1-4 | C / D2 |

**14. Rainy Wetlands.** Host: **Hattie the Heron**. Reed beds, ponds and big skies. Science: weather, the sky, land and water, and taking care of the earth. Trip: a lily-pad canoe. 5 areas.

| Area | Guide | Topic card | Kinds | Standards | Wave |
|---|---|---|---|---|---|
| Weather Tower | Hattie the Heron | SCIENCE · Weather | S17 weather_tally | K-ESS2-1, K-ESS3-2 | D2 |
| Sun & Moon Hill | Moss the Turtle | SCIENCE · Sun, Moon & Seasons | S18 sky_cycle | 1-ESS1-1, 1-ESS1-2 | D2 |
| Water Map Bay | Zip the Dragonfly | SCIENCE · Land & Water | S19 land_water_map | 2-ESS2-2, 2-ESS2-3 | D2 |
| Washaway Banks | Benny the Beaver | SCIENCE · Wind & Water Change Land | S20 erosion_defense | 2-ESS2-1, 2-ESS1-1 | D2 |
| Clean-Up Creek (`cleanup_creek`) | Newton the Elephant | SCIENCE · Taking Care of the Earth | (new kind, e.g. litter sort / reuse-recycle, turn off the dripping tap) | K-ESS3-3 | D2 |

Proposed science skill ids, one or more per area: `science.life.needs`, `.habitats`, `.change_home`, `.diversity`, `.plant_growth`, `.seeds_pollen`, `.parents_young`, `.body_parts`; `science.phys.push_pull`, `.ramps`, `.sun_warmth`, `.light`, `.light_materials`, `.sound`, `.signals`; `science.matter.properties`, `.choose`, `.rebuild`, `.heat_change`; `science.earth.weather`, `.water_maps`, `.erosion`, `.care`; `science.space.sky_patterns`. That is 24 ids (`.change_home` and `.body_parts` added Fixed 2026-12-25), replacing the earlier "about 8".

---

## 4. Moving around

### The World map (overview)

The World map is the top screen, one tap from anywhere.

- **The picture.** One painted continent (landscape and portrait layouts, like `journey.ts`). Each land is a small painted scene with its host's face on a sign. The paths are dotted trails, drawn from the same 19-path table as the arrows.
- **Subject on every land.** Each land shows a subject badge with an **icon, a word and a colour**: Math in blue `#0072B2` with number blocks, Reading in orange `#E69F00` with an open book, and Science in bluish-green `#009E73` with a magnifying glass. The meaning never rests on colour alone.
- **How many areas.** Each land shows **one dot per area**, so the child can count them without reading a numeral. The Wave 0 rule keeps numerals off the map. A dot's **shape** shows progress:
  - ring: not started
  - half-filled ring: started
  - star: every skill in the area mastered
- **Spoken counts.** The screen reader speaks the counts in words, for example "Coral Reef. Math. Four places, one helped. Host: Shelly the Hermit Crab."
- **Living scenery.** As areas are helped, a land's painting blooms on the World map, so progress shows at world scale too.
- **You are here.** The land the child is in wears a thick orange ring. No animal moves with the child (2026-12-10).
- **Suggested next.** The land holding the suggested area has a soft glow. With reduced motion it is a still ring. The narrator says "Let's visit Word Waterfall!"
- **World key (for grown-ups).** A button behind the parental gate opens a table with the numbers: 3 subjects, 14 lands, 67 areas, and how many are open now. It shows each subject and each land with the share of skills mastered as a percentage. This is where "how many areas there are" appears as a number.
- **Starlit Space** is the starry band above the map. The Star Rocket flies there from Sky Isles. Souvenirs from the lands decorate the rocket, but they never gate the trip, because the world stays open.

### A land's own map

A land's map works like today's jungle map. It has a painted scene, the trail, and each area's guide on a stage under its topic card. Two new things are added:

- **Signpost arrows at the edges.** Each arrow is a wooden sign shaped as an arrow pointing off the map. It carries the neighbour's subject icon and its host's face, with a 56 px or larger tap target. The **host stands at the signposts** and waves. When two arrows share one edge, they stack.
- **The World button.** A globe button in a corner, always present, opens the World map.

**Built (2026-11-02): all 13 lands are painted.** Each land's map is one painting made on the local engine
(`docs/product/land-art-pipeline.md`), with every area's stage measured on it (`world/land-maps.json`). Held sideways,
the land's page is that painting, moving like the Jungle's (water ripples, leaves sway, sun rays drift), with each
area's guide on its stage and the topic card over its head; the whole place is the button. Held upright, the painting
is the page's backdrop behind the area cards. The path between places is painted, not walked.

### How the child moves

1. **Tap a land on the World map.** That land's vehicle carries the child there. The trip lasts under 2 seconds and a tap skips it. With reduced motion or calm mode, it is a 300 ms crossfade. The child arrives on that land's map.
2. **Tap an area.** The area's activities begin. (No animal walks the trail; the Jungle's host is Beaker, whose face sits beside the title, and Newton lives at Clean-Up Creek in Rainy Wetlands.)
3. **Tap a signpost arrow.** The host names the neighbour and its subject ("This way to Word Waterfall, for reading!"). Then the trip plays, and the child arrives at the **opposite edge** of the neighbour. Leaving the Jungle east means arriving at Word Waterfall's west edge.
4. **Tap the globe.** The World map opens.

From anywhere, any area is at most three taps away: the globe, then the land, then the area.

**Footprints.** When the suggested area is in another land, the signpost that leads toward it shows footprints. The way to it is visible, but never forced.

**Hidden until shipped (the Wave 0 rule).**
- A land appears only on the day its first area ships, and an area appears only when it ships.
- An arrow to a hidden land is not drawn at all. There is no padlock, and no greyed-out sign.
- If a shipped land has no shipped neighbour yet, the World map is still its way in. A test keeps the shipped lands linked to the Jungle whenever possible.

**Keyboard, switch access and screen reader.**
- Focus order on a land's map: the stations along the trail, then the arrows clockwise from north, then the globe.
- Each arrow's label reads like this: "Go east to Word Waterfall. Reading. Six places."
- Each station keeps its spoken subject and topic.

---

## 5. Hosts and characters

**The rule (Tyler, 2026-11-02).** *"Each environment should have its own animals that are for that environment. Every individual animal will also have its own voice and tone."* The spec animals live in the Jungle, except Newton the Elephant, who has guided Clean-Up Creek in Rainy Wetlands since 2026-12-10. Every other land is guided only by animals that live there: 57 natives, four to six per land, each guiding one area (`NATIVES` in `game/characters/roster.ts`, cast ids in `game/characters/types.ts`). A land's host is the guide of its first area. There is no world guide (2026-12-10): the narrator speaks the World-map and story lines, and each place's own animal gives that place's hints. Newton the Elephant guides one place, Clean-Up Creek in Rainy Wetlands. Zen and Journey have one place each too (2026-12-10): Zen guides Hammock Hollow, Journey guides Butterfly Meadow and Echo guides Parrot Perch (position words); none of them calms or celebrates in other places (the animal of the place being played does).

| Land | Host | Its animals |
|---|---|---|
| Wonderlings Jungle | **Beaker the Monkey** | The 9 jungle spec animals, one place each (Newton now lives in Rainy Wetlands) |
| Coral Reef | **Shelly the Hermit Crab** | Shelly the Hermit Crab, Otto the Sea Otter, Clementine the Clownfish, Inky the Octopus |
| Sky Isles | **Bluebell the Bluebird** | Bluebell the Bluebird, Albert the Albatross, Hummy the Hummingbird, Gus the Goose |
| Sunny Desert | **Cammie the Camel** | Cammie the Camel, Rosie the Roadrunner, Finn the Fennec Fox, Tilly the Tortoise |
| Snowy Mountains | **Gracie the Mountain Goat** | Gracie the Mountain Goat, Marty the Marmot, Luna the Snow Leopard, Yuki the Yak |
| Sunny Savanna | **Mo the Meerkat** | Mo the Meerkat, Gigi the Giraffe, Ziggy the Zebra, Leo the Lion Cub |
| Polar Ice | **Frost the Arctic Fox** | Frost the Arctic Fox, Poppy the Puffin, Bo the Polar Bear Cub, Bella the Beluga |
| Starlit Space | **Lumi the Luna Moth** | Lumi the Luna Moth, Orbit the Owl, Nova the Bat, Twinkle the Firefly |
| Word Waterfall | **Dash the Dipper** | Dash the Dipper, Kip the Kingfisher, Paddle the Platypus, Sal the Salmon, Ripple the River Otter, Nell the Newt |
| Alphabet Orchard | **Bea the Honeybee** | Bea the Honeybee, Nutmeg the Squirrel, Inchy the Inchworm, Hazel the Hedgehog, Dabble the Duck |
| Storybook Town | **Penny the Pigeon** | Penny the Pigeon, Roxie the Raccoon, Millie the Dormouse, Ollie the Opossum, Mimi the Mockingbird |
| Discovery Grove | **Dottie the Ladybug** | Dottie the Ladybug, Clover the Rabbit, Chip the Chipmunk, Rory the Robin |
| Tinker Canyon | **Bruno the Bighorn** | Bruno the Bighorn, Sunny the Lizard, Ringo the Ringtail, Tucker the Woodpecker, Patch the Pack Rat |
| Rainy Wetlands | **Hattie the Heron** | Hattie the Heron, Moss the Turtle, Zip the Dragonfly, Benny the Beaver, Newton the Elephant |

**Voices.** Every animal is cloned from its own LibriTTS-R reader (no two share one), nearest its target pitch, with its own energy and pace (`scripts/narration/voices.json`, `pick_voices.py`). Every guide says a hello on its land page (`guideHello` in `world/state.ts`), and every host speaks its land's lines.

**Art.** Each native is drawn exactly like the jungle cast (`NATIVES` in `scripts/sprites/cast.py`: look, body plan, habit and moves), and each land gets the Jungle's set of paintings: an adventure map (`generate.py land <id>`) and a scene per place (`generate.py scene <place>`), built from the same `story/lands.ts` text. Until an animal's frames ship, it shows its name-tag face.

---

## 6. How the four existing math places map in

| Today (`REGIONS` id) | Name | Guide | In the World |
|---|---|---|---|
| `number_meadow` | Banana Grove | Beaker | Wonderlings Jungle, area 1 (MATH · Counting) |
| `fact_forest` | Lily Pond | Rhythm | Wonderlings Jungle, area 2 (MATH · Adding to 20) |
| `place_valley` | Tower Cliffs | Atlas | Wonderlings Jungle, area 3 (MATH · Tens & Ones) |
| `balance_bay` | Seesaw River | Pixel | Wonderlings Jungle, area 4 (MATH · Equal Sides) |

- **The ids do not change**, so saved progress, `attempts` and the Godot build all still match.
- The Jungle grows from 4 areas to 9: Jaguar Rocks, Toucan Treetops, Hammock Hollow, Butterfly Meadow and Parrot Perch (both 2026-12-10) join, each needing a stage and a trail stop on the jungle painting.
- `REGIONS` becomes a view derived from `story/lands.ts`.
- `JUNGLE_REGIONS`, `regionOf` and `guideFor` in `game/guides.ts` change in the same way. They will look up the area for any skill in any land, not only the four Jungle ids.
- `STATION_LOOK` moves into `Place`, as Wave 0 plans.

---

## 7. Where this design differs from the curriculum plan, and the fix for each

1. **"Each land gets a mix of math, reading and science places"** (Wave D3, 7 tasks) and **"each land a subject home"** (this design) disagree.
   - **The fix:** each land holds one subject, so the World map reads by subject at a glance. The 7 Wave D3 tasks are re-scoped to "link this land to its reading and science neighbours by signpost". No work is lost.
2. **Word Waterfall and Discovery Grove were single areas** holding 6 kinds each.
   - **The fix:** they become lands. Wave B ships Word Waterfall (4 areas) and Alphabet Orchard (2 areas). Wave C ships Discovery Grove (2 areas) and Tinker Canyon (4 areas), because push, sun, light and materials are physical science.
3. **Invariant 1 (every place has 3 or more kinds)** would block one-kind areas such as Box Bridge.
   - **The fix:** apply it per area, counted by `type:variant`. An area opens only when it has 3 or more kinds or variants. For example, sound_sort has first, last and middle.
4. **Numerals are banned on the map**, but Tyler wants the map to show how many areas there are.
   - **The fix:** children see one dot per area and hear the counts spoken. Grown-ups get the numbers in the World key.
5. **The Star Rocket was built from every land's souvenir**, which is a gate.
   - **The fix:** souvenirs decorate the rocket and never gate the trip.
6. **Skill nodes are planned only for the Wave B reading skills and "about 8" science skills.**
   - **The fix:** add the 10 Wave D1 reading ids and the 21 science ids named above, so every area keys on its own cluster.
7. **The public name was undecided.** "Mathlings" no longer covered reading and science.
   - **The fix:** the World map title lives in one constant, so the open task "Decide public product name" changes one line. **Decided 2026-12-26:** the name is now Wonderlings (`docs/product/rename-wonderlings.md`).

---

## 8. Build order

| World step | Ships with | Lands visible after it | Areas visible after it |
|---|---|---|---|
| W1: world shell (graph, World map, arrows, trips, World key) | Wave B (the first land after the Jungle) | Jungle, Word Waterfall, Alphabet Orchard | 7 + 4 + 2 |
| W2: science lands | Wave C | + Discovery Grove, Tinker Canyon | + 2 + 4 |
| W3: the rest of reading and science | Waves D1 and D2 | + Storybook Town, Rainy Wetlands | fills to 16 reading and 14 science |
| W4: math lands | Math waves 2 to 4 | + Coral Reef, Sky Isles, Snowy Mountains, Sunny Desert, Sunny Savanna | 24 math |
| W5: Grade 3 | after v1 | + Polar Ice, Starlit Space | + 11 |

The world shell must land **no later than the first land after the Jungle**. Before that, a World map of one land shows nothing.

The world-build tasks are listed in the plan, in the same format as the curriculum tasks.
