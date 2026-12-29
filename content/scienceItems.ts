/**
 * Curated K–5 Science inquiry content packs for Discovery Grove (K–3),
 * Tinker Canyon (Grade 1–4), and Rainy Wetlands (Grade 2–5). Strict
 * 1-animal = 1-activity-type invariant (`item.place === place.id && item.type === place.activityType`).
 */

import type { Activity, CpaLevel, GradeLevel, ScienceSimKind, ScienceSortDomain } from "../core/types";
import { PRODUCIBLE_TAGS } from "../player/diagnose";

const tier = (i: number, n: number): CpaLevel => (i < n / 3 ? "concrete" : i < (2 * n) / 3 ? "bridge" : "pictorial");

type LabTuple = [string, string, string, string, string]; // [ctrl, goodOpt, effect, fact, wrongOpt]
type SortTuple = [string, string[], [string, string, string][]]; // [skill, bins, cards]

function rotate<T>(arr: readonly T[], shift: number): T[] {
  const n = arr.length;
  const k = ((shift % n) + n) % n;
  return [...arr.slice(k), ...arr.slice(0, k)];
}

function makeLabs(prefix: string, place: string, grade: GradeLevel, skillOf: (i: number) => string, simOf: (i: number) => ScienceSimKind, qOf: (i: number) => string, wrongExplainOf: (i: number) => string, rows: LabTuple[]): Activity[] {
  return rows.map(([ctrl, good, effect, fact, bad], i) => {
    // Rotate winning option and explanation across indices 0, 1, 2 so button position varies.
    const opts = rotate(
      [
        { id: "opt0", label: good, effect },
        { id: "opt1", label: bad, effect: "Does not solve the goal" },
        { id: "opt2", label: "Wait and change nothing", effect: "Result stays unchanged" },
      ],
      i % 3,
    );
    const explains = rotate(
      [
        { id: "e0", label: fact },
        { id: "e1", label: wrongExplainOf(i) },
        { id: "e2", label: "Nothing observable changed during this test." },
      ],
      (i + 1) % 3,
    );
    return {
      id: `${prefix}:${i}`,
      type: "science_lab",
      sim: simOf(i),
      controlLabel: ctrl,
      predictQuestion: qOf(i),
      options: opts,
      targetOptionId: "opt0",
      observeFact: fact,
      explainOptions: explains,
      explainAnswerId: "e0",
      skills: [skillOf(i)],
      cpa: tier(i, rows.length),
      place,
      grade,
      promptAudio: `${prefix.replace(/:/g, ".")}.${i}`,
      misconceptionTags: PRODUCIBLE_TAGS.science_lab,
    };
  });
}

function makeSorts(prefix: string, place: string, grade: GradeLevel, domainOf: (i: number) => ScienceSortDomain, rows: SortTuple[]): Activity[] {
  return rows.map(([skill, bins, cards], i) => ({
    id: `${prefix}:${i}`,
    type: "science_sort",
    domain: domainOf(i),
    bins,
    items: cards.map(([label, bin, testNote], j) => ({ id: `${prefix}-${i}-${j}`, label, bin, testNote })),
    skills: [skill],
    cpa: tier(i, rows.length),
    place,
    grade,
    promptAudio: `${prefix.replace(/:/g, ".")}.${i}`,
    misconceptionTags: PRODUCIBLE_TAGS.science_sort,
  }));
}

export function discoveryGroveItems(): Activity[] {
  const needs = makeLabs("grove:needs", "needs_garden", "K", () => "science.life.needs", () => "plant_needs", () => "What helps this living thing thrive?", () => "Living things need nothing to grow.", [
    ["Dry fern", "Give water", "Leaves perk up", "Plants need water to stay alive.", "Put in a dry box"],
    ["Sprout in shade", "Add sunlight", "Turns bright green", "Plants need light to make food.", "Cover with cloth"],
    ["Hungry ladybug", "Offer aphids", "Gains energy", "Animals need food for energy.", "Give only pebbles"],
    ["Rainy robin", "Provide a nest", "Stays dry", "Animals need shelter to stay safe.", "Leave in storm"],
    ["Drooping sunflower", "Water the soil", "Stem stands tall", "Water carries nutrients up stems.", "Blow cold air"],
    ["Sleepy puppy", "Fresh air", "Breathes easily", "Animals need air to breathe.", "Seal inside jar"],
    ["Bean seedling", "Sunny sill", "Leaves open wide", "Sunlight drives leaf growth.", "Store in dark closet"],
    ["Thirsty turtle", "Clean pond water", "Stays hydrated", "All animals need clean water.", "Dry sand only"],
    ["Warm moss frog", "Damp leaf shade", "Skin stays moist", "Frogs need damp shelter.", "Hot dry rock"],
    ["Black bear", "Wild berries", "Builds energy", "Food fuels animal bodies.", "Empty bucket"],
    ["Pond goldfish", "Oxygen bubbles", "Swims briskly", "Fish breathe oxygen in water.", "Remove bubbles"],
    ["Tomato vine", "Bright afternoon sun", "Fruit ripens red", "Sunlight helps plants grow fruit.", "Shade all day"],
  ]);

  const habitats = makeSorts("grove:hab", "habitat_hills", "1", () => "habitats", [
    ["science.life.habitats", ["Pond", "Desert"], [["Frog", "Pond", "Wet skin"], ["Camel", "Desert", "Stores fat"]]],
    ["science.life.habitats", ["Forest", "Ocean"], [["Owl", "Forest", "Tree hollow"], ["Whale", "Ocean", "Deep water"]]],
    ["science.life.habitats", ["Arctic", "Desert"], [["Polar bear", "Arctic", "Thick fur"], ["Tortoise", "Desert", "Cool burrow"]]],
    ["science.life.habitats", ["Pond", "Forest"], [["Duck", "Pond", "Webbed feet"], ["Squirrel", "Forest", "Nut trees"]]],
    ["science.life.habitats", ["Ocean", "Arctic"], [["Clownfish", "Ocean", "Coral reef"], ["Arctic fox", "Arctic", "White coat"]]],
    ["science.life.habitats", ["Savanna", "Ocean"], [["Giraffe", "Savanna", "Acacia trees"], ["Beluga", "Ocean", "Icy bay"]]],
    ["science.life.diversity", ["Water", "Land"], [["Salmon", "Water", "Uses gills"], ["Lizard", "Land", "Warm rock"]]],
    ["science.life.diversity", ["Water", "Land"], [["Octopus", "Water", "Eight arms"], ["Rabbit", "Land", "Grass burrow"]]],
    ["science.life.diversity", ["Trees", "Ground"], [["Toucan", "Trees", "High perch"], ["Hedgehog", "Ground", "Leaf litter"]]],
    ["science.life.diversity", ["Night", "Day"], [["Bat", "Night", "Dusk flyer"], ["Honeybee", "Day", "Sunny blooms"]]],
    ["science.life.diversity", ["Plant", "Animal"], [["Cactus", "Plant", "Makes food"], ["Robin", "Animal", "Eats worms"]]],
    ["science.life.diversity", ["Wetland", "Desert"], [["Heron", "Wetland", "Wades water"], ["Roadrunner", "Desert", "Runs fast"]]],
  ]);

  const seeds = makeLabs("grove:seed", "seed_trail", "2", (i) => (i < 6 ? "science.life.plant_growth" : "science.life.seeds_pollen"), () => "fair_plant_test", () => "Which test answers the question fairly?", () => "Changing every variable at once proves cause.", [
    ["Water check", "Water pot A only", "Pot A sprouts", "Water is needed for seeds to sprout.", "Change light and water together"],
    ["Light check", "Sun on pot A only", "Pot A grows green", "Sunlight helps leaves stay healthy.", "Change soil and pot size too"],
    ["Soil check", "Rich soil in pot A", "Roots hold firm", "Soil stores water and minerals.", "Add sand and hide in dark"],
    ["Space check", "Wide spacing in pot A", "Leaves spread out", "Space helps plants reach light.", "Water only one randomly"],
    ["Air check", "Leave pot A open", "Sprout breathes", "Plants take in air to grow.", "Freeze pot B at same time"],
    ["Warmth check", "Warm shelf for pot A", "Sprouts sooner", "Warm soil wakes sleepy seeds.", "Switch seed types too"],
    ["Bee pollen", "Bee visits flower", "Pollen sticks", "Bees move pollen between blooms.", "Keep bees away from all blooms"],
    ["Burr hook", "Fur brushes burr", "Rides farther", "Hooks let seeds travel on fur.", "Drop seed straight down"],
    ["Berry fruit", "Bird eats berry", "Drops seed far", "Animals disperse seeds from fruit.", "Hide fruit under rocks"],
    ["Acorn stash", "Chipmunk buries acorn", "New oak grows", "Buried acorns can sprout trees.", "Leave acorns on concrete"],
    ["Maple wing", "Breeze blows seed", "Spins far away", "Winged seeds glide on wind.", "Block all air movement"],
    ["River coconut", "Stream floats nut", "Lands on shore", "Water carries floating seeds.", "Sink seed in mud"],
  ]);

  const traits = makeSorts("grove:traits", "family_nest", "3", () => "traits", [
    ["science.life.parents_young", ["Bird", "Mammal"], [["Robin chick", "Bird", "Feathers"], ["Bear cub", "Mammal", "Fur"]]],
    ["science.life.parents_young", ["Striped", "Spotted"], [["Zebra foal", "Striped", "Parent stripes"], ["Jaguar cub", "Spotted", "Parent spots"]]],
    ["science.life.parents_young", ["Water baby", "Land baby"], [["Tadpole", "Water baby", "Tail swims"], ["Rabbit kit", "Land baby", "Hops"]]],
    ["science.life.parents_young", ["Feathers", "Scales"], [["Duckling", "Feathers", "Waterproof"], ["Lizard hatchling", "Scales", "Dry armor"]]],
    ["science.life.parents_young", ["Shell", "No shell"], [["Baby turtle", "Shell", "Hard dome"], ["Otter pup", "No shell", "Thick fur"]]],
    ["science.life.parents_young", ["Hooves", "Paws"], [["Goat kid", "Hooves", "Grips cliff"], ["Fox kit", "Paws", "Soft pads"]]],
    ["science.life.parents_young", ["Wings", "Fins"], [["Eaglet", "Wings", "Soars"], ["Whale calf", "Fins", "Steers"]]],
    ["science.life.parents_young", ["Same shape", "Changes form"], [["Kitten", "Same shape", "Mini cat"], ["Caterpillar", "Changes form", "Becomes moth"]]],
    ["science.life.parents_young", ["Parent feeds", "Self feeds"], [["Baby robin", "Parent feeds", "In nest"], ["Sea turtle", "Self feeds", "Swims solo"]]],
    ["science.life.parents_young", ["Long neck", "Big ears"], [["Giraffe calf", "Long neck", "High leaves"], ["Fennec pup", "Big ears", "Cools body"]]],
    ["science.life.parents_young", ["Inherited", "Learned"], [["Eye color", "Inherited", "From parents"], ["Foraging path", "Learned", "By practice"]]],
    ["science.life.parents_young", ["Plant eater", "Meat eater"], [["Fawn", "Plant eater", "Grazes grass"], ["Lion cub", "Meat eater", "Hunts prey"]]],
  ]);

  return [...needs, ...habitats, ...seeds, ...traits];
}

export function tinkerCanyonItems(): Activity[] {
  const push = makeLabs("canyon:push", "push_park", "1", (i) => (i < 6 ? "science.phys.push_pull" : "science.phys.ramps"), (i) => (i < 6 ? "push_pull" : "ramp_target"), (i) => (i < 6 ? "What move gets the cart to the flag?" : "How does the ramp change motion?"), () => "Objects speed up without any force.", [
    ["Heavy mine cart", "Give a strong push", "Rolls far forward", "Stronger pushes move heavy loads farther.", "Light tap"],
    ["Wagon behind post", "Pull the handle", "Moves closer to you", "A pull draws an object toward you.", "Push away"],
    ["Rolling marble", "Push straight ahead", "Follows straight path", "Force direction guides motion direction.", "Do not touch"],
    ["Stopping toy car", "Block gently with hand", "Slows to a stop", "A push against motion stops a car.", "Cheer louder"],
    ["Light pebble", "Gentle flick", "Slides to marker", "Light objects need less force to move.", "Heavy slam"],
    ["Tug of rope", "Pull with both hands", "Rope shifts your way", "Bigger pull beats smaller pull.", "Let go"],
    ["Low wood ramp", "Raise the top end", "Ball rolls farther", "Steeper ramps give more rolling speed.", "Flatten ramp"],
    ["Grass vs smooth board", "Choose smooth board", "Less friction, faster roll", "Smooth surfaces slow balls less.", "Rough gravel"],
    ["Short target flag", "Lower ramp slightly", "Stops right at flag", "Gentler slope keeps roll shorter.", "Max height"],
    ["Twin balls race", "Start both at top", "Release together fairly", "Equal start height keeps ramp test fair.", "Push only one"],
    ["Foam bumper", "Place bumper at end", "Catches ball safely", "Bumpers push back to stop rolling balls.", "Remove bumper"],
    ["Curved chute", "Guide chute toward cup", "Ball curves into cup", "Barriers can redirect rolling objects.", "Aim away"],
  ]);

  const warm = makeLabs("canyon:warm", "warm_ledge", "2", (i) => (i < 6 ? "science.phys.sun_warmth" : "science.matter.heat_change"), (i) => (i < 6 ? "sun_shade" : "heat_change"), (i) => (i < 6 ? "How does sunlight change temperature?" : "What changes this material?"), () => "Sunlight always makes things freeze.", [
    ["Hot lizard rock", "Add leafy umbrella", "Rock cools down", "Shade blocks sunlight and lowers heat.", "Paint black in sun"],
    ["Two cups of water", "Place one in shade", "Shaded cup stays cool", "Direct sunlight warms water faster.", "Move both to sun"],
    ["Morning sand", "Leave in noon sun", "Sand feels hot", "Sunlight adds heat energy to sand.", "Ignore sun"],
    ["Cool snow bank", "Shine warm sun", "Starts to melt", "Sun warmth melts solid snow.", "Wrap in foil"],
    ["Bright porch", "Hang awning cloth", "Floor stays cooler", "Covers block solar radiation.", "Clear sky"],
    ["Dark vs white stone", "Pick white stone", "Warms more slowly", "Light colors reflect more sunlight.", "Dark black slate"],
    ["Ice pop in sun", "Put inside freezer", "Freezes solid again", "Cooling turns liquid juice into solid ice.", "Warm on stove"],
    ["Butter cube", "Set on warm pan", "Melts into liquid", "Heating melts solid butter into liquid.", "Pack in snow"],
    ["Melted wax", "Let cool on table", "Hardens to solid", "Cooling lets wax harden again.", "Keep over flame"],
    ["Wet puddle", "Warm sunny wind", "Evaporates to air", "Heat turns liquid water into vapor.", "Freeze solid"],
    ["Baked clay pot", "Heat in hot kiln", "Stays permanently hard", "Some heat changes cannot be undone.", "Dip in cold cup"],
    ["Raw toast bread", "Warm in toaster", "Turns crisp and brown", "Toasting makes an irreversible heat change.", "Fan with cool air"],
  ]);

  const glow = makeLabs("canyon:glow", "glow_cave", "3", (i) => (i < 6 ? "science.phys.light" : "science.phys.light_materials"), () => "light_beam", () => "How does light behave here?", () => "Eyes see equally well with zero light.", [
    ["Pitch dark cave", "Switch on lantern", "Walls appear", "Light must bounce off objects for eyes to see.", "Close eyes"],
    ["Hidden map", "Aim flashlight beam", "Words glow clearly", "Direct light reveals surface details.", "Turn light off"],
    ["Shadow puppet", "Hold hand before lamp", "Shadow forms behind", "Opaque objects block light to make shadows.", "Remove hand"],
    ["Short vs long shadow", "Move toy closer to lamp", "Shadow grows larger", "Blocking light near the source widens shadow.", "Turn off lamp"],
    ["Mirror corner", "Angle shiny mirror", "Bounces light around bend", "Smooth mirrors reflect light rays.", "Use dark cloth"],
    ["Moonlit trail", "Spot bright glow", "Sunlight reflects off moon", "The moon shines by reflecting sunlight.", "Moon makes fire"],
    ["Windowpane", "Pick clear glass", "Beam shines straight through", "Transparent glass lets nearly all light pass.", "Thick brick"],
    ["Lantern shade", "Pick frosted paper", "Soft glow passes", "Translucent paper lets some light through.", "Solid iron plate"],
    ["Sun blocker", "Pick wood plank", "Stops beam fully", "Opaque wood blocks light completely.", "Clear plastic"],
    ["Sunglasses lens", "Pick tinted lens", "Cuts glare gently", "Tinted lenses filter part of bright light.", "Solid metal"],
    ["Fish tank wall", "Use clear acrylic", "See fish swimming", "Transparent walls let you see inside.", "Cardboard wall"],
    ["Cozy sleep blind", "Pick thick curtain", "Keeps room dark", "Opaque fabric blocks morning sunbeams.", "Sheer lace"],
  ]);

  const drum = makeLabs("canyon:drum", "drum_hollow", "3", (i) => (i < 6 ? "science.phys.sound" : "science.phys.signals"), () => "sound_signal", (i) => (i < 6 ? "What creates this sound?" : "How can Tucker send a message far?"), () => "Sound occurs with zero vibration.", [
    ["Hollow log drum", "Strike taut top", "Drum vibrates & booms", "Vibrating objects create sound waves.", "Stare silently"],
    ["Rubber band harp", "Pluck stretched band", "Band shakes & hums", "Plucked bands vibrate to make pitch.", "Cut band"],
    ["Quiet ringing bell", "Hold bell gently", "Vibration stops sound", "Stopping vibration silences sound.", "Hit harder"],
    ["Tuning fork", "Dip vibrating tip in water", "Water splashes rings", "Vibrations carry real motion energy.", "Keep dry"],
    ["High vs low string", "Tighten string slightly", "Sound pitch goes higher", "Tighter strings vibrate faster for higher pitch.", "Loosen fully"],
    ["Cup phone", "Pull string taut", "Voice travels along string", "Vibrations travel through tight solids.", "Leave slack"],
    ["Across canyon", "Flash bright lantern code", "Friend sees pattern", "Light patterns send silent long-range signals.", "Whisper softly"],
    ["Foggy ridge", "Beat steady drum code", "Echo carries message", "Sound codes work when vision is blocked.", "Wave tiny leaf"],
    ["SOS flashes", "Three short blinks", "Repeats clear code", "Shared patterns make messages understandable.", "Random flicker"],
    ["Bike bell", "Ring twice for pass", "Rider hears alert", "Loud distinct sounds warn nearby friends.", "Blink silently"],
    ["Emergency whistle", "Blow long steady note", "Echoes across rocks", "High whistle tones carry far outdoors.", "Tap soft sand"],
    ["Crosswalk beacon", "Beep + flashing arrow", "Everyone gets signal", "Combining light and sound aids accessibility.", "Dim bulb"],
  ]);

  const mats = makeSorts("canyon:mat", "materials_market", "4", (i) => (i < 6 ? "materials" : "matter_states"), [
    ["science.matter.properties", ["Metal", "Wood"], [["Copper gear", "Metal", "Hard & shiny"], ["Pine beam", "Wood", "Light & firm"]]],
    ["science.matter.properties", ["Flexible", "Rigid"], [["Rubber hose", "Flexible", "Bends easily"], ["Steel rod", "Rigid", "Holds shape"]]],
    ["science.matter.properties", ["Waterproof", "Absorbent"], [["Plastic tarp", "Waterproof", "Sheds rain"], ["Cotton sponge", "Absorbent", "Soaks water"]]],
    ["science.matter.properties", ["Magnetic", "Non-magnetic"], [["Iron nail", "Magnetic", "Sticks to magnet"], ["Glass bead", "Non-magnetic", "No pull"]]],
    ["science.matter.choose", ["Good roof", "Poor roof"], [["Slate tile", "Good roof", "Blocks rain"], ["Paper towel", "Poor roof", "Tears wet"]]],
    ["science.matter.choose", ["Insulator", "Conductor"], [["Wool mitten", "Insulator", "Holds warmth"], ["Copper wire", "Conductor", "Moves heat fast"]]],
    ["science.matter.choose", ["Solid", "Liquid"], [["Ice cube", "Solid", "Fixed shape"], ["Juice", "Liquid", "Pours freely"]]],
    ["science.matter.choose", ["Liquid", "Gas"], [["Honey", "Liquid", "Flows slowly"], ["Steam", "Gas", "Spreads out"]]],
    ["science.matter.rebuild", ["Same pieces", "New shape"], [["Block tower", "Same pieces", "Counts stay equal"], ["Block bridge", "New shape", "Reused bricks"]]],
    ["science.matter.rebuild", ["Reversible", "Irreversible"], [["Melted ice", "Reversible", "Refreezes"], ["Burned wood", "Irreversible", "Turns to ash"]]],
    ["science.matter.rebuild", ["Solid", "Gas"], [["Rock pebble", "Solid", "Hard mass"], ["Air in balloon", "Gas", "Fills space"]]],
    ["science.matter.rebuild", ["Strong frame", "Soft cushion"], [["Aluminum bar", "Strong frame", "Holds weight"], ["Foam pad", "Soft cushion", "Absorbs bumps"]]],
  ]);

  return [...push, ...warm, ...glow, ...drum, ...mats];
}

export function rainyWetlandsItems(): Activity[] {
  const weather = makeLabs("wet:wx", "weather_tower", "2", () => "science.earth.weather", () => "weather_forecast", () => "What weather tool or plan fits best?", () => "Weather happens with no observable signs.", [
    ["Dark thunderclouds", "Pack rain coat & move inside", "Stays dry & safe", "Dark tall clouds signal coming rain or storms.", "Hang laundry out"],
    ["Windy gusty day", "Tie kite post tightly", "Kite stays anchored", "Strong winds push loose gear over.", "Leave tarp loose"],
    ["Frosty morning", "Wear warm coat & gloves", "Body holds heat", "Low temperatures require insulation.", "Wear swim trunks"],
    ["Rain gauge reading", "Read height in mm", "Logs daily rainfall", "Rain gauges measure exact liquid fallen.", "Guess by smell"],
    ["Wind vane spinning", "Check arrow tip", "Shows wind direction", "Wind vanes point into incoming wind.", "Submerge underwater"],
    ["Hot humid noon", "Drink water & seek shade", "Avoids overheating", "Hydration and shade protect in heat waves.", "Run in full sun"],
    ["Cloudy streak chart", "Count cloud icons", "Finds weekly pattern", "Tally charts reveal weather trends.", "Erase past days"],
    ["Bright clearing sky", "Hang wet coat to dry", "Air dries fabric", "Dry air and sun speed evaporation.", "Seal in damp bag"],
    ["Foggy dawn pond", "Move slowly with light", "Sees reeds clearly", "Fog lowers visibility near cool water.", "Sprint blind"],
    ["Winter sleet watch", "Check thermometer", "Sees freezing 0°C", "Thermometers track freezing conditions.", "Tap glass"],
    ["Sunny picnic plan", "Bring hat & sunscreen", "Blocks UV rays", "Clear skies send strong sunlight.", "Pack snow boots"],
    ["Seasonal log", "Compare spring vs winter", "Notes warmer trend", "Year-long data shows repeating seasons.", "Check one hour only"],
  ]);

  const sky = makeLabs("wet:sky", "sun_moon_hill", "3", () => "science.space.sky_patterns", () => "sky_cycle", () => "Which sky pattern repeats reliably?", () => "The sun and moon jump randomly each day.", [
    ["Sunrise side", "Look toward east", "Sun climbs up", "Earth spins so the sun rises in the east.", "Look straight north"],
    ["Noon shadow", "Notice shortest shadow", "Sun sits highest", "High midday sun creates shortest shadows.", "Longest shadow"],
    ["Sunset side", "Look toward west", "Sky glows orange", "The sun appears to set in the west.", "Sets straight east"],
    ["Day to night", "Earth completes spin", "Night faces stars", "One full rotation takes about 24 hours.", "Sun switches off"],
    ["Summer daylight", "Compare long evenings", "More daylight hours", "Summer days stay lit longer than winter.", "Darker than winter"],
    ["Winter daylight", "Notice early dusk", "Fewer daylight hours", "Tilted axis gives shorter winter days.", "Always 12 hours"],
    ["Moon phases", "Track week by week", "Repeats full cycle", "The moon cycles predictably every ~29 days.", "Never changes"],
    ["Daytime moon", "Glance at pale sky", "Moon visible by day", "Sunlight reflects off the moon during daytime too.", "Impossible by day"],
    ["Star patterns", "View clear winter sky", "Same constellations", "Constellations shift gently with seasons.", "New stars nightly"],
    ["Spring blooms", "Warming longer days", "Buds open on trees", "Longer sunlight wakes seasonal growth.", "Freezes solid"],
    ["Autumn leaves", "Shortening cool days", "Leaves change color", "Less light cues deciduous trees to rest.", "Grows faster"],
    ["Sundial gnomon", "Mark hourly shadow", "Traces smooth arc", "Shadow angle moves steadily with Earth's spin.", "Stays frozen"],
  ]);

  const maps = makeSorts("wet:map", "water_map_bay", "4", (i) => (i < 6 ? "landforms" : "water_cycle"), [
    ["science.earth.water_maps", ["Land", "Water"], [["Canyon", "Land", "Carved rock"], ["River", "Water", "Flowing stream"]]],
    ["science.earth.water_maps", ["Freshwater", "Saltwater"], [["Pond", "Freshwater", "Low salt"], ["Ocean", "Saltwater", "Salty sea"]]],
    ["science.earth.water_maps", ["Solid water", "Liquid water"], [["Glacier", "Solid water", "Frozen ice"], ["Lake", "Liquid water", "Open basin"]]],
    ["science.earth.water_maps", ["Mountain", "Valley"], [["Peak", "Mountain", "High elevation"], ["Basin", "Valley", "Low dip"]]],
    ["science.earth.water_maps", ["Island", "Peninsula"], [["Atoll", "Island", "Water all sides"], ["Cape", "Peninsula", "Three sides water"]]],
    ["science.earth.water_maps", ["Delta", "Dune"], [["River mouth", "Delta", "Wet silt fan"], ["Sand ridge", "Dune", "Wind-shaped sand"]]],
    ["science.earth.water_maps", ["Evaporate", "Precipitate"], [["Steam rising", "Evaporate", "Liquid to gas"], ["Falling rain", "Precipitate", "Drops fall"]]],
    ["science.earth.water_maps", ["Condense", "Collect"], [["Cloud forming", "Condense", "Gas to drops"], ["Pond pooling", "Collect", "Stores water"]]],
    ["science.earth.water_maps", ["Runoff", "Groundwater"], [["Hill stream", "Runoff", "Flows on top"], ["Well aquifer", "Groundwater", "Deep in rock"]]],
    ["science.earth.water_maps", ["Map key", "Compass rose"], [["Blue line = river", "Map key", "Explains symbols"], ["N-E-S-W star", "Compass rose", "Shows direction"]]],
    ["science.earth.water_maps", ["Wetland", "Desert"], [["Marsh reeds", "Wetland", "Soaked soil"], ["Dry wash", "Desert", "Rare rain"]]],
    ["science.earth.water_maps", ["Natural", "Built"], [["Waterfall", "Natural", "Shaped by Earth"], ["Canal lock", "Built", "Engineered"]]],
  ]);

  const erosion = makeLabs("wet:ero", "washaway_banks", "5", () => "science.earth.erosion", () => "erosion_defense", () => "What best protects the land from erosion?", () => "Removing all plants makes soil stay put.", [
    ["Soft river bank", "Plant deep grass roots", "Roots grip soil", "Plant roots anchor soil against rushing water.", "Pull all grass"],
    ["Steep hillside", "Stack stone terraces", "Slows downhill flow", "Terraces break speed so water stops carving.", "Smooth mud chute"],
    ["Windy dune", "Add snow fence & dune grass", "Traps blowing sand", "Windbreaks slow air so sand stays piled.", "Clear all shrubs"],
    ["Flash flood gully", "Line channel with riprap rocks", "Absorbs wave energy", "Heavy rocks shield soft dirt beneath.", "Add loose flour"],
    ["Coastal cliff", "Build natural wetland marsh", "Cushions storm surge", "Wetlands soak up wave force before cliffs.", "Drain marsh dry"],
    ["Farm field wind", "Plant row of windbreak trees", "Blocks strong gusts", "Tree lines cut wind erosion across topsoil.", "Leave bare dust"],
    ["Trail washout", "Cut gentle water bars", "Guides rain off path", "Drainage bars stop ruts from deepening.", "Funnel rain down center"],
    ["Beaver pond dam", "Sticks & mud slow creek", "Silt settles gently", "Slower water drops sediment instead of carving.", "Blast dam open"],
    ["Gravel driveway", "Pack varied stone layers", "Resists tire ruts", "Interlocking gravel resists rain washout.", "Dump loose powder"],
    ["Canyon carving", "Watch slow river time", "Deepens over millennia", "Moving water slowly shapes huge valleys.", "Instant overnight split"],
    ["Ice wedging", "Water freezes inside crack", "Expands & splits rock", "Freezing water pushes rock edges apart.", "Warm dry sand"],
    ["Beach nourishment", "Restore sand & sea oats", "Stabilizes shoreline", "Wide dunes absorb waves before homes.", "Remove dunes"],
  ]);

  return [...weather, ...sky, ...maps, ...erosion];
}

export function scienceItems(): Activity[] {
  return [...discoveryGroveItems(), ...tinkerCanyonItems(), ...rainyWetlandsItems()];
}
