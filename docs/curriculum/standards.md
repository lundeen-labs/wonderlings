# Standards wording (verified 2026-11-05)

Waves B and C require the exact wording of each standard their kinds teach, checked on the primary source and
cited before narration copy is written (expansion plan §6, Wave C acceptance 4).

- **NGSS:** downloaded as raw HTML from nextgenscience.org; the performance-expectation text was extracted by
  script, so it is verbatim.
- **Common Core:** read from thecorestandards.org through a page fetch. The wording matches the published
  standards, but it was not diffed against raw HTML.

## NGSS performance expectations (Wave C and D2)

URL base: `https://www.nextgenscience.org/pe/`, plus the slug in brackets.

| Code | Performance expectation | Clarification statement | Assessment boundary | Built into |
|---|---|---|---|---|
| K-LS1-1 (`k-ls1-1-molecules-organisms-structures-and-processes`) | Use observations to describe patterns of what plants and animals (including humans) need to survive. | Examples of patterns could include that animals need to take in food but plants do not; the different kinds of food needed by different types of animals; the requirement of plants to have light; and, that all living things need water. | none printed | `NEEDS` in `content/scienceTables.ts`: plants water and light, never food; animals food and water |
| K-ESS3-1 (`k-ess3-1-earth-and-human-activity`) | Use a model to represent the relationship between the needs of different plants and animals (including humans) and the places they live. | Examples of relationships could include that deer eat buds and leaves, therefore, they usually live in forested areas; and, grasses need sunlight so they often grow in meadows. Plants, animals, and their surroundings make up a system. | none printed | `HOME_OF` (deer in the forest), and shelter as a need |
| K-PS2-1 (`k-ps2-1-motion-and-stability-forces-and-interactions`) | Plan and conduct an investigation to compare the effects of different strengths or different directions of pushes and pulls on the motion of an object. | Examples of pushes or pulls could include a string attached to an object being pulled, a person pushing an object, a person stopping a rolling ball, and two objects colliding and pushing on each other. | Assessment is limited to different relative strengths or different directions, but not both at the same time. Assessment does not include non-contact pushes or pulls such as those produced by magnets. | `Strength` has three relative steps, never newtons; `oneVariableChanged` refuses a comparison that changes both |
| K-PS3-1 (`k-ps3-1-energy`) | Make observations to determine the effect of sunlight on Earth's surface. | Examples of Earth's surface could include sand, soil, rocks, and water. | Assessment of temperature is limited to relative measures such as warmer/cooler. | `cellWarmth` returns only "warmer" or "cooler" |
| K-PS3-2 (`k-ps3-2-energy`) | Use tools and materials provided to design and build a structure that will reduce the warming effect of sunlight on Earth's surface.* | Examples of structures could include umbrellas, canopies, and tents that minimize the warming effect of the sun. | none printed | the canopy and `picnicShaded` |
| 2-PS1-1 (`2-ps1-1-matter-and-its-interactions`) | Plan and conduct an investigation to describe and classify different kinds of materials by their observable properties. | Observations could include color, texture, hardness, and flexibility. Patterns could include the similar properties that different materials share. | none printed | `MATERIALS` and `PROPERTY_VALUES`: texture, hardness, flexibility |
| 1-PS4-2 (`1-ps4-2-waves-and-their-applications-technologies-information-transfer`) | Make observations to construct an evidence-based account that objects in darkness can be seen only when illuminated. | Examples of observations could include those made in a completely dark room, a pinhole box, and a video of a cave explorer with a flashlight. Illumination could be from an external light source or by an object giving off its own light. | none printed | `visibleObjects`: lit by the torch, or glowing |
| 2-LS4-1 (`2-ls4-1-biological-evolution-unity-and-diversity`) | Make observations of plants and animals to compare the diversity of life in different habitats. | Emphasis is on the diversity of living things in each of a variety of different habitats. | Assessment does not include specific animal and plant names in specific habitats. | Wave D2: count kinds per habitat, never quiz names |

Notes on the table:
- In K-PS3-2, the asterisk marks a performance expectation connected to engineering.
- The 2-PS1-1 sentence was reassembled from the page's highlighted fragments.

## Common Core Reading Foundational Skills (Wave B)

Sources: https://www.thecorestandards.org/ELA-Literacy/RF/K/ for the kindergarten codes and https://www.thecorestandards.org/ELA-Literacy/RF/1/ for the grade 1 codes.

| Code | Standard | Kinds |
|---|---|---|
| RF.K.1.d | Recognize and name all upper- and lowercase letters of the alphabet. | R07 Letter Garden |
| RF.K.2.a | Recognize and produce rhyming words. | R01 Rhyme Pairs |
| RF.K.2.b | Count, pronounce, blend, and segment syllables in spoken words. | R02 Syllable Claps |
| RF.K.2.d | Isolate and pronounce the initial, medial vowel, and final sounds (phonemes) in three-phoneme (consonant-vowel-consonant, or CVC) words. | R04 Sound Sort, R05 Sound Boxes |
| RF.K.3.a | Demonstrate basic knowledge of one-to-one letter-sound correspondences by producing the primary sound or many of the most frequent sounds for each consonant. | R07, R08 |
| RF.K.3.b | Associate the long and short sounds with the common spellings (graphemes) for the five major vowels. | R08 Tile Builder |
| RF.1.2.c | Isolate and pronounce initial, medial vowel, and final sounds (phonemes) in spoken single-syllable words. | R04 |
| RF.1.2.d | Segment spoken single-syllable words into their complete sequence of individual sounds (phonemes). | R05 |
| RF.1.3.b | Decode regularly spelled one-syllable words. | R08 |

**Still to check:** the published RF.K.2.d carries a footnote that is recalled as excluding CVC words ending in
/l/, /r/ or /x/. It was not seen in the fetch. The Wave B word bank leaves those words out of RF.K.2.d items
either way, which is the conservative reading.

## Dolch high-frequency words (Wave D1)

- **Licence:** unsettled. The list was published in 1936 (*The Elementary School Journal* 36(6)) and again in
  1948 (*Problems in Reading*). The "public domain" labels found online carry no legal source.
- **What we ship:** only our own bare word list, a set of common English words, with our own presentation. We
  never copy a publisher's cards, layout or pictures.
- **Before D1 ships:** check the 1948 book's copyright renewal record.
