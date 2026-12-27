/**
 * Background stories for the Wonderlings Jungle, the Coral Reef, the Sky Isles and the Sunny Desert
 * (22 animals). Rules: `../backstory.ts`.
 */

import type { Backstory } from "../backstory"; // the shape of one animal's story

export const GROUP_A: Backstory[] = [
  // Wonderlings Jungle
  {
    id: "newton",
    home: "Newton lives at Clean-Up Creek in the Rainy Wetlands, on a wooden deck at the edge of the creek.",
    story:
      "Newton wears his graduation cap because he still loves to learn. He walks slowly and thinks before he speaks. When a friend is stuck, he gives a small hint, then waits.",
    fact: "An elephant uses its trunk to smell, to drink and to say hello.",
    tryAgain:
      "Newton once mixed up his tens and ones every day. He counted with his trunk, slowly, until it felt easy.",
    loves: "The cool mud by the river at the end of a long day.",
  },
  {
    id: "beaker",
    home: "Beaker lives in Banana Grove in the Wonderlings Jungle, on a round platform ringed by banana trees.",
    story:
      "Beaker wears goggles and a lab coat to explore. Every banana is a little science test to him. He counts them, one at a time, so his tests are fair.",
    fact: "Monkeys hold things with their hands and feet. Some use their tails too.",
    tryAgain:
      "Beaker used to count so fast he skipped bananas. He learned to touch each one and say its number.",
    loves: "A full basket of bananas, each one counted.",
  },
  {
    id: "rhythm",
    home: "Rhythm lives at Lily Pond in the Wonderlings Jungle, on a giant lily pad in the pond.",
    story:
      "Rhythm makes jungle music with plips and plops. He hops in fives and tens to keep the beat. His songs help friends remember how to make ten.",
    fact: "A frog starts life as a tadpole that swims with a tail.",
    tryAgain:
      "Rhythm once lost the beat in every song. He clapped it slowly each morning until his feet knew it.",
    loves: "The lily pads lined up in rows of five.",
  },
  {
    id: "atlas",
    home: "Atlas lives at Tower Cliffs in the Wonderlings Jungle, on a grassy ledge halfway up the cliffs.",
    story:
      "Atlas is big and strong, but he moves with care. He builds towers from bamboo tens and single nuts. He likes to build them together with a friend.",
    fact: "Gorillas build a new nest of leaves to sleep in every night.",
    tryAgain:
      "Atlas's first towers tipped over. He tried again, putting tens on one side and ones on the other.",
    loves: "His soft leaf nest at the top of the ledge.",
  },
  {
    id: "pixel",
    home: "Pixel lives at Seesaw River in the Wonderlings Jungle, on a mossy rock beside the log seesaw.",
    story:
      "Pixel loves puzzles, and the seesaw is her favourite one. She watches both sides of it at the same time. She helps friends make the two sides equal.",
    fact: "A chameleon moves each eye on its own. It can look two ways at once.",
    tryAgain:
      "Pixel once guessed and the seesaw tipped. Now she checks both sides, stone by stone, before she says done.",
    loves: "The smooth river stones that balance the seesaw.",
  },
  {
    id: "palette",
    home: "Palette lives in Toucan Treetops, on a painted perch high in the trees.",
    story:
      "Palette is an artist with paint on her beak. She paints patterns of feathers, berries and leaves. Her favourite question is \"What comes next?\"",
    fact: "A toucan's big beak is light, so it can perch on thin branches.",
    tryAgain:
      "Palette's patterns got mixed up at first. She learned to find the part that repeats and say it out loud.",
    loves: "Her baskets of bright fruit, sorted by colour.",
  },
  {
    id: "zen",
    home: "Zen lives in Hammock Hollow, in a hammock between two quiet trees.",
    story:
      "Zen does everything slowly, and that helps him think. He watches coconuts drop in and roll out. He counts them one at a time, with a slow breath.",
    fact: "A sloth hangs upside down to eat and to sleep.",
    tryAgain:
      "Zen once rushed and lost count of his coconuts. He took a slow breath and started again.",
    loves: "Rocking gently in his hammock as the leaves sway.",
  },
  {
    id: "echo",
    home: "Echo lives in the Wonderlings Jungle and flies between the tall tree levels.",
    story:
      "Echo loves to talk with every friend in the jungle. She says words back so they are easy to remember. She cheers whenever someone tries again.",
    fact: "Parrots can copy sounds they hear, even words.",
    tryAgain:
      "Echo could not say \"thirteen\" at first. She said it again and again until it came out just right.",
    loves: "Chatting with friends on the very top branch.",
  },
  {
    id: "sage",
    home: "Sage lives at Jaguar Rocks, on a flat sunny rock on the rocky hill.",
    story:
      "Sage wears reading glasses and tells stories in a soft whisper. His spots sit in little groups. He shows them so friends can see how many in one quick look.",
    fact: "Every jaguar has its own pattern of spots.",
    tryAgain:
      "Sage once counted his spots one by one, very slowly. He practised seeing small groups until he just knew.",
    loves: "A warm rock in the sun and a good story.",
  },
  {
    id: "journey",
    home: "Journey lives in the Wonderlings Jungle and floats from flower to flower.",
    story:
      "Journey was once a caterpillar who could only crawl. She changed, little by little, into a butterfly. Now she reminds friends that everyone grows with practice.",
    fact: "A butterfly tastes with its feet.",
    tryAgain:
      "Journey's first flights were wobbly. She flapped a little more each day until she could float.",
    loves: "The sweet flowers along the sunny jungle path.",
  },

  // Coral Reef
  {
    id: "shelly",
    home: "Shelly lives at Shell Beach on the Coral Reef, beside a big open clam.",
    story:
      "Shelly scuttles along the tide pools every morning. The waves carry some of her shells away. She counts what is left, so she always knows.",
    fact: "A hermit crab lives in an empty shell. When it grows, it moves to a bigger one.",
    tryAgain:
      "Shelly used to count the shells that left, not the ones that stayed. She practised until she could tell them apart.",
    loves: "Trying on a shiny new shell that fits just right.",
  },
  {
    id: "otto",
    home: "Otto lives in the Kelp Forest, on a flat rock ring among the kelp.",
    story:
      "Otto floats on his back and keeps an eye on his raft of otters. When some swim off, he wants to know how many. He counts on to find the missing ones.",
    fact: "Sea otters sometimes hold paws while they sleep so they float together.",
    tryAgain:
      "Otto found counting on tricky at first. He counted on his paws each day until it felt easy.",
    loves: "Floating with his friends in the calm, green kelp.",
  },
  {
    id: "clementine",
    home: "Clementine lives in the Coral Garden, in an anemone by the brain coral.",
    story:
      "Clementine darts in and out of her anemone all day. She watches the fish schools join and swim away. She turns each change into a little story to count.",
    fact: "A clownfish lives in a sea anemone, and the anemone keeps it safe.",
    tryAgain:
      "Clementine once lost track when three schools swam in. She learned to add two schools first, then the third.",
    loves: "Her cosy anemone home that waves in the water.",
  },
  {
    id: "inky",
    home: "Inky lives in Octopus Cave, where glowing pearls light the ledge.",
    story:
      "Inky has a pearl path that goes all the way to 120. She strings her pearls in tens to keep them neat. She uses all eight arms to count along.",
    fact: "An octopus has three hearts and eight arms.",
    tryAgain:
      "Inky always got stuck after 100. She counted past it every day until the big numbers felt friendly.",
    loves: "Her long path of glowing pearls in the dark cave.",
  },

  // Sky Isles
  {
    id: "bluebell",
    home: "Bluebell lives on Cloud Meadow in the Sky Isles, on a fluffy cloud.",
    story:
      "Bluebell sings sweet songs as she hops between clouds. She sorts the birds into groups and makes graphs. Her graphs show which group has more.",
    fact: "Bluebirds eat many insects, and in winter they eat lots of berries too.",
    tryAgain:
      "Bluebell's first graph had gaps and mix-ups. She lined up each picture carefully and tried again.",
    loves: "Neat rows of cloud puffs, one for every bird.",
  },
  {
    id: "albert",
    home: "Albert lives on Kite Ridge, a floating rock with a tall kite post.",
    story:
      "Albert has travelled far on his wide, still wings. He loves to measure kite strings and wings. He lines things up end to end, with no gaps.",
    fact: "A wandering albatross has the widest wings of any bird.",
    tryAgain:
      "Albert once left gaps when he measured. He practised laying each feather right against the next.",
    loves: "Gliding over the clouds on a long, gentle wind.",
  },
  {
    id: "hummy",
    home: "Hummy lives at Balloon Port, on the deck of a balloon basket.",
    story:
      "Hummy is tiny and very quick. She ties the balloons in bundles of fives and tens. Then she skip counts them, zip, zip, zip!",
    fact: "A hummingbird can hover in one spot and even fly backwards.",
    tryAgain:
      "Hummy used to skip a bundle when she rushed. She learned to slow down and touch each bundle.",
    loves: "Bright balloons bobbing in tidy bundles of ten.",
  },
  {
    id: "gus",
    home: "Gus lives on Sundial Peak, beside the big cloud clock.",
    story:
      "Gus leads his flock and honks a friendly hello. The geese like to fly at just the right time. Gus reads the clock so no one is late.",
    fact: "Bar-headed geese fly over the highest mountains in the world.",
    tryAgain:
      "Gus once mixed up the two clock hands. He practised reading the hour hand first, every morning.",
    loves: "The long shadow of the sundial on a sunny day.",
  },

  // Sunny Desert
  {
    id: "cammie",
    home: "Cammie lives at the Oasis in the Sunny Desert, on a palm-root island.",
    story:
      "Cammie walks slowly and blinks her long lashes. She finds flat and solid shapes in the sand. She helps friends name each shape, even turned around.",
    fact: "Camels have long eyelashes that help keep sand out of their eyes.",
    tryAgain:
      "Cammie thought a turned square was a new shape. She counted its sides and saw it was still a square.",
    loves: "The cool, clear water of the oasis pool.",
  },
  {
    id: "rosie",
    home: "Rosie lives in the Cactus Garden, by a flat stone and a tall cactus.",
    story:
      "Rosie dashes all over the desert, then skids to a stop. She counts the sides and corners of every shape. That is how she knows which shape is which.",
    fact: "A roadrunner can fly, but it would rather run on its long legs.",
    tryAgain:
      "Rosie used to run past corners without counting. She learned to stop and touch each one.",
    loves: "Racing along the warm sand path at sunrise.",
  },
  {
    id: "finn",
    home: "Finn lives on Dune Ridge, on the smooth top of a sand dune.",
    story:
      "Finn is gentle and listens with his very big ears. He is tiling the floor of his den. He fits the shape tiles together, row by row.",
    fact: "A fennec fox has very big ears that help it hear and stay cool.",
    tryAgain:
      "Finn's first floor had gaps between the tiles. He turned each tile and tried again until they fit.",
    loves: "His cosy den with a neat tiled floor.",
  },
  {
    id: "tilly",
    home: "Tilly lives at the Sunset Tent, on a rug by a striped tent.",
    story:
      "Tilly is old and wise and very kind. She shares her flatbread with all her friends. She makes sure every share is the same size.",
    fact: "A desert tortoise can live for more than 50 years.",
    tryAgain:
      "Tilly once cut shares that were not fair. She folded the bread first, then cut slowly and carefully.",
    loves: "Sharing supper with friends as the sun goes down.",
  },
];
