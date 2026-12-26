# The Wonderlings story bible

Decided 2026-10-18. The story backend that every land, place, guide, activity and reward hangs on,
and the research behind it. Code: `story/` (types, lands, skills, terms, progress, the story
moment card and the field journal). Data and copy live in `story/lands.ts` and `story/skills.ts`;
`story/story.test.ts` enforces this document's rules.

## 1. Introduction

**Problem.** Wonderlings had one land (the Jungle, 8 skills, about the first half of Grade 1). Tyler
wants aquatic, flying, desert and mountain adventures to come, joined into one progressive
storyline that teaches, rewards and is loved by both children and parents.

**Objectives.**
1. One story that explains why the child travels from land to land, with a finale.
2. A land order that follows how children actually learn math (K to Grade 3).
3. Child-facing words that a 4 to 8 year old can decode and that translate cleanly.
4. Story moments that react to mastery, never to time, and never punish.
5. A feature set from the research: what parents value, what children love, and what to refuse.
6. A backend where adding a land means adding data, its activities and its paintings, and nothing
   else.

## 2. The lore

**Long ago, the Wonderlings lived in the stars.** They are small creatures made of starlight, one for
every idea in math: counting, making ten, the equals sign, sharing fairly. At night they shone
together and made the Star Map, which helps every animal find its way.

**One night a big storm blew them out of the sky.** They fell into every land of the world: the
jungle, the coral reef, the sky isles, the desert, the snowy mountains, the savanna and the polar
ice. Lost and shy, they hid.

**A Wonderling comes out of hiding when someone truly understands its idea.** That is why the child
helps. In every land the animals who live there need help with something real: Beaker's baskets are
empty, Rhythm needs ten on every lily pad row, Atlas is building a tower. Each favour is a math
activity. When the child has mastered the idea a place needs (the engine is 95% sure), the friend
says thank you, the place's stamp goes in the child's journal, and that idea's Wonderling comes home.

**No companion travels with the child (2026-12-10).** Each place's own animal asks, reacts and
gives that place's hints (a consistent character per place; Calvert et al. 2019, n = 217 children
aged 3 to 6, a stronger bond with a math character predicted better learning). The narrator speaks
the prologue, the World map and the land moments. Newton the Elephant is one of the animals: he
guides Clean-Up Creek in Rainy Wetlands (Taking Care of the Earth, K-ESS3-3). The Jungle's host is
Beaker.

**Every land gives a souvenir.** The jungle compass, a shell porthole, a balloon sail, a tiled star
window, a brass bell, jeep wheels, rocket fins. In the last land the souvenirs become the **Star
Rocket**, and the child flies every Wonderling home. On the Star Bridge each friend from every land
fills one gap with one favour (an interleaved review of everything), and the stars spell a thank
you. Gentle throughout: no villain, no danger, no loss. The storm is the reason, not an enemy.

**Why this story.** It makes the math the plot (intrinsic integration: Habgood and Ainsworth 2011
found learning built into the core mechanic beat "sugar-coated" games, and children chose to play
the intrinsic version about 7 times longer), it makes mastery the key that moves the story (never
time), and it gives the child the helper's role (Dora's and Blue's Clues' participatory model).

## 3. Terminology

Frozen in `story/terms.ts`. Child words are short and concrete; code words are stable ids.

| Code | Child hears | Grown-up reads | Meaning |
|---|---|---|---|
| saga | Wonderlings | The Wonderlings story | The whole adventure |
| land | land | Land | A biome with its own painting, travel and souvenir |
| place | the place's name | Place | A stop on a land's path with a guide on a painted stage |
| adventure | adventure | Adventure | The story of helping one place |
| favour | help ("Can you help?") | Activity | One activity |
| guide | friend | Guide | The animal who lives in a place |
| wonderling | Wonderling | Wonderling | One per skill; comes home on mastery |
| stamp | stamp | Place stamp | A place whose skills are all mastered |
| souvenir | souvenir | Land souvenir | A land fully helped; a part of the Star Rocket |
| journal | journal | Field journal | Lands, stamps, souvenirs, animal facts |
| visit_back | visit | Review visit | A friend asks the child back when a skill is due for review |

Never shown to a child (`BANNED_CHILD_WORDS`, tested): realm, quest, chapter, level, mission, score,
points, streak, wrong, fail, smart, clever. "Realm" and "quest" are hard to decode at 5; "level" and
"score" imply rank; "smart" and "clever" are ability praise (Mueller and Dweck 1998).

## 4. The lands

Order follows Tyler's list (aquatic, flying, desert, mountains) and the skill graph: each land's
skills only need skills from earlier lands (tested).

```mermaid
flowchart LR
  J["1 Jungle<br/>count, make ten,<br/>tens and ones, equals"] --> R["2 Coral Reef<br/>subtraction, story problems,<br/>count to 120"]
  R --> S["3 Sky Isles<br/>length, time, graphs,<br/>skip counting"]
  S --> D["4 Sunny Desert<br/>shapes, halves,<br/>quarters, thirds"]
  D --> M["5 Snowy Mountains<br/>hundreds, add and subtract<br/>within 1000, money"]
  M --> V["6 Sunny Savanna<br/>equal groups,<br/>times and sharing"]
  V --> P["7 Polar Ice<br/>area, fractions on<br/>the number line"]
  P --> X["8 Starlit Space<br/>rounding, elapsed time,<br/>patterns, review of all"]
```

| # | Land | Status | Grade | Places (guide) | Travel | Souvenir |
|---|---|---|---|---|---|---|
| 1 | Wonderlings Jungle | open | K-1 | Banana Grove (Beaker, monkey), Lily Pond (Rhythm, frog), Tower Cliffs (Atlas, gorilla), Seesaw River (Pixel, chameleon) | on foot | the jungle compass |
| 2 | Coral Reef | charted | 1 | Shell Beach (Shelly, hermit crab), Kelp Forest (Otto, sea otter), Coral Garden (Clementine, clownfish), Octopus Cave (Inky, octopus) | bubble boat | shell porthole |
| 3 | Sky Isles | charted | 1-2 | Cloud Meadow (Bluebell, bluebird), Kite Ridge (Albert, albatross), Balloon Port (Hummy, hummingbird), Sundial Peak (Gus, goose) | hot-air balloon | balloon sail |
| 4 | Sunny Desert | charted | K-2 | Oasis (Cammie, camel), Cactus Garden (Rosie, roadrunner), Dune Ridge (Finn, fennec fox), Sunset Tent (Tilly, tortoise) | camel caravan | tiled star window |
| 5 | Snowy Mountains | charted | 1-2 | Switchback Trail (Gracie, mountain goat), Pine Hollow (Marty, marmot), Snow Lodge (Luna, snow leopard), Summit Market (Yuki, yak) | mountain train | brass bell |
| 6 | Sunny Savanna | charted | 2-3 | Acacia Shade (Mo, meerkat), Waterhole (Gigi, giraffe), Termite Towers (Ziggy, zebra), Baobab Bridge (Leo, lion cub) | safari jeep | jeep wheels |
| 7 | Polar Ice | charted | 3 | Igloo Village (Frost, arctic fox), Puffin Cliffs (Poppy, puffin), Aurora Pond (Bo, polar bear), Whale Bay (Bella, beluga) | icebreaker | rocket fins |
| 8 | Starlit Space | charted | 3 | Moon Garden (Lumi), Planet Parade, Comet Slide, Star Bridge (Twinkle); its own natives guide it (Journey's one place is Butterfly Meadow in the Jungle, 2026-12-10) | Star Rocket | the Star Map |

Each place in `lands.ts` carries its stage (the painted spot the guide stands on), the props that
embody its math (shells in tide-pool ten-frames, kite tails measured end to end, igloo floors tiled
in rows and columns), the need that starts its adventure and the thanks that ends it. Each land
carries its palette, ambient animation for the living-painting shader, soundscape, arrival and
farewell lines. Polar Ice is the Arctic only (puffins, polar bears, belugas): penguins live in the
south, so they are not mixed in.

**Why this order.**
- Coral Reef follows the Jungle because subtraction and the story-problem types are the Grade 1 core
  that every later add-and-subtract skill needs (Common Core 1.OA; `docs/research/curriculum.md`).
- Sky Isles and Sunny Desert carry the measurement and shape strands (side branches in the skill
  graph). The Sky's ruler is a number line, which fractions need later. The Desert's rows and
  columns feed arrays and area.
- Snowy Mountains comes after the Sky because money needs skip counting by 5s and 10s.
- Sunny Savanna (herds in groups, nests in rows) is the Grade 3 shift from adding to multiplying.
- Polar Ice is last before the finale: fractions need division and the number line (Siegler et al.
  2012).
- Starlit Space reviews every land (interleaving: Rohrer et al. 2020, 787 Grade 7 students,
  61% vs 38% on a test a month later; transfer to ages 4 to 8 is not yet shown).

The 59 skills of lands 2 to 8 are in `story/skills.ts` with grade band, prerequisites, gateway flag
and the manipulative each is first taught with (ten-frame, number line, base-ten blocks, bar model,
clock, coins, shape tiles, array grid, fraction bars).

## 5. How children progress

The rules the engine already follows, and the evidence for each.

| Rule | Wonderlings | Evidence |
|---|---|---|
| Gate on mastery, never time or coverage | A place opens when one of its skills has every prerequisite mastered at 95%; a land's finale waits on its gateways | Kulik, Kulik and Bangert-Drowns 1990: 108 controlled evaluations of mastery learning, positive effects, larger for weaker students |
| Practise at about 80% success | Items chosen for a predicted 75 to 85% success | Wilson et al. 2019, the "85% rule" (a model result; a tunable target for children) |
| Concrete, then pictures, then symbols | CPA tiers per skill, fading back to concrete after 2 misses | Fyfe, McNeil, Son and Goldstone 2014 |
| Space the review | Mastered skills decay (14-day half-life) and come back as a friend's visit | Cepeda et al. 2006: 317 experiments; the best gap grows with how long it must be remembered |
| Mix old and new | 1 review in every 5 items; the finale mixes every land | Rohrer et al. 2020 |
| A numbered path teaches number sense | The map is a path between numbered stops | Siegler and Ramani 2008-2009: a linear numbered board game, four 15 to 20 minute sessions, closed number-line and magnitude gaps for preschoolers; a coloured board did not |
| Short sessions | Every favour is 20 to 60 seconds, progress is saved after every answer | No independent study fixes minutes for ages 4 to 8; vendor guidance is 60 to 90 minutes a week (DreamBox, ST Math) and the AAP advises about 1 hour a day of quality content for ages 2 to 5, shared with an adult. Our default: 10 to 15 minute sessions, set by the family |

Pace, as an estimate, not a finding: about 1 new skill every 1 to 2 weeks at 60 to 90 minutes a
week, so a land of 8 to 10 skills takes 2 to 5 months. The silent warm-up seeds what a child
already knows, so an advanced child moves faster.

## 6. The interactive story

**Story moments** (`story/progress.ts`, shown by `story/StoryMoment.tsx` on the map, each once):

| Moment | When | Who speaks | The ask |
|---|---|---|---|
| prologue | first visit to the map | the narrator | "Tap Banana Grove to help!" (Let's go! walks straight in) |
| place_helped | every skill of a place mastered | the place's guide | thanks, a stamp, and "Rhythm needs you next, at Lily Pond." |
| land_helped | every place of a land helped | the narrator | the farewell, the souvenir, and the next land ("being painted for us now" until it opens) |
| arrive_land | a new land opens | the narrator | the land's arrival line |
| visit_back | a mastered skill is due for review (at most once a day) | the guide of its place | "I miss you! Come and play again?", never "you forgot" |

Every moment can be closed with "Later"; nothing is lost. The story never branches on failure: a
miss changes the hint, never the plot.

**Inside an adventure** (the activity screen, built by `game/story.ts`): the guide asks a favour in
their voice ("Ooh, bananas! Put 7 bananas in my basket!"), the child does the math, and the praise
names what they did ("You put in 7, one at a time"). Planned beats per adventure: arrive, the need,
3 concrete favours, a short non-math moment, pictorial then abstract favours, one stretch favour at
the top of the success band, the thanks.

## 7. Writing rules

Enforced in part by `story.test.ts` (sentence length, banned words, no decimals).

1. One idea per sentence, 4 to 10 words for pre-readers; never more than 14.
2. Ask, give the number, then stop: the pause is the interaction.
3. The same command word for the same action in every land: Put, Tap, Hop to, Count.
4. Active voice, present tense, "you", "we" and "let's".
5. One math word at a time, said while the thing it names is on screen: more, fewer, same,
   together, left, equal.
6. No idioms ("piece of cake", "monkey business"): they break for children learning English.
7. Each guide has one sound and one catchphrase ("Plip, plop!", "Hop, hop, hooray!").
8. Process praise only, naming what was done. Never "smart", "best", "good boy".
9. A miss is the guide's puzzle: "Hmm, let's count together." No red, no buzzer, no "wrong".
10. Every line can be spoken by the narrator, and every line carries a counted amount or a math
    word, or it is cut (seductive details lower learning: Sundararajan and Adesope, 58 studies).
11. Animal facts are true, sourced, in whole numbers and plain words (all 32 checked against zoo,
    aquarium, National Geographic, National Park Service, NOAA and Audubon pages; links in
    `lands.ts`).

## 8. Features: what parents love, what children love

Status: **built** is in the app now; **next** is designed and ordered.

| # | Feature | For | Status | Why (evidence) |
|---|---|---|---|---|
| 1 | Free, no ads, no upsell, no data leaves the device | Parent | built | Parents praise Khan Academy Kids for exactly this; Prodigy is criticised for its membership upsell |
| 2 | Story moments with call and response | Child | built | Participatory narrative (Blue's Clues, Dora); intrinsic integration |
| 3 | Field journal: stamps, souvenirs, true animal facts | Both | built | Progress shown without numbers; doubles as a record a parent can read (Octonauts' "creature report" model) |
| 4 | Learning path in the grown-up area: every land, what it teaches, how far the child is | Parent | built | Hirsh-Pasek et al. 2015, "meaningful" pillar; curriculum visibility |
| 5 | Review visits framed as a friend missing you | Child | built | Spacing evidence; no guilt, no streak |
| 6 | Collectible Wonderlings earned on mastery, deterministic | Child | built | Informational rewards; no variable ratio |
| 7 | Free play sandbox, play-together cards, calm mode, reduce motion, Play animations override | Both | built | Hirsh-Pasek "socially interactive"; accessibility |
| 8 | Parent weekly summary in plain words ("this week: counting to 20; next: making ten") | Parent | next | Built from the attempts log on the device |
| 9 | Goodnight ritual: the map dims, the narrator recalls one memory of the day; a parent-set daily limit ends after the current favour | Both | next | Natural stopping points; no autoplay |
| 10 | Travel scene per land (balloon rises, boat dives), 3 to 5 seconds, skippable | Child | next, with land 2 | A ritual for entering a land |
| 11 | Treehouse home base that fills with souvenirs and Wonderlings | Child | next | Collection without loss (Animal Crossing model) |
| 12 | Wonderlings that grow (egg, baby, big) as their skill is reviewed, and never shrink | Child | next | Pets that grow, with no decay or hunger |
| 13 | Process stamps ("tried a new way", "kept going after a miss") | Child | next | Process praise as an object |
| 14 | Several children on one device (an avatar and a first name) | Both | next | Siblings share tablets |
| 15 | Two-player "you and a grown-up" turns | Both | next | Co-play |
| 16 | "Show someone" keepsake picture saved to the device | Both | next | Family sharing without any network |
| 17 | Grown-up help card when a child is stuck on a skill, from the diagnosed misconception | Parent | next | Misconception diagnosis already exists |
| 18 | Spanish copy | Both | next | The writing rules keep sentences translatable |

**Reward rules.** Reward mastery and effort, never time or visits. Rewards are surprises after the
fact, shown as a record of what was learned; nothing is announced as payment for a task (Lepper,
Greene and Nisbett 1973; Deci, Koestner and Ryan 1999). Collections are finite per land and end in
a calm "you explored it all". Nothing decays, nothing is lost.

## 9. What we refuse

1. Streaks, daily-login bonuses, pets that get hungry or sad.
2. Loot boxes, spin wheels, random rarity.
3. Autoplay into the next favour or land, countdowns, push notifications.
4. Upsells or "ask a grown-up to buy", anywhere.
5. Leaderboards, comparison with other children, open text, voice or photo entry from the child.

**Compliance.** COPPA (2025 amendments in force; general compliance date 22 April 2026): Wonderlings
collects no personal information, so it stays clear of most duties; any network feature needs
counsel first. UK Children's Code: high-privacy defaults, no nudges, and the child is told grown-ups
can see progress (the journal says so). App store kids categories, if a native wrapper ships: no
third-party ads or analytics, a parental gate on every external link (the existing math gate).

## 10. Art direction for a new land

1. The same glossy chibi 2.5D style words (`WORLD_STYLE` in `scripts/sprites/cast.py`); nothing in
   another style laid over a scene.
2. A map painting and four place scenes, each with an empty painted stage for the guide; the math
   props are part of the place.
3. No lettering in paintings.
4. Colour for mood only; meaning is Okabe-Ito plus an icon and a word.
5. A motion mask per painting (water, leaves; stages cleared) for the living painting, and an
   outpainted wide map (`scripts/sprites/extend.py`).
6. Effects are slow and low-contrast, under 3 flashes a second (WCAG 2.3.1), with a still frame for
   reduced motion and calm mode.
7. Four guide sprites drawn and packed with the sprite pipeline, checked on contact sheets.

## 11. Opening a charted land

1. Move its skills from `story/skills.ts` into `mastery/dag.ts`, add their generators and hint
   coverage (`content/`), and their renderers where a new manipulative is needed.
2. Paint the map and the four scenes; make masks; draw and pack the four guides.
3. Add the land's places to the world map's regions and journey layouts.
4. Set the land's `status` to `open`. `story.test.ts`, the content invariants and the e2e suite must
   pass; the land's arrival moment then plays on its own.

## Sources

Habgood and Ainsworth 2011 (https://shura.shu.ac.uk/3556/); Clark, Tanner-Smith and Killingsworth
2016, Review of Educational Research 86(1); Wouters et al. 2013, Journal of Educational Psychology
105(2); Calvert et al. 2019, Child Development (summary:
https://college.georgetown.edu/news-story/study-finds-childrens-math-learning-improves-by-interacting-with-intelligent-characters/);
Hirsh-Pasek et al. 2015, Psychological Science in the Public Interest 16(1)
(https://www.psychologicalscience.org/publications/educational-apps.html); Siegler and Ramani 2008
(https://onpurposely.com/wp-content/uploads/2023/10/sieg-ram08.pdf); Ramani, Siegler and Hitti 2012
(https://education.umd.edu/sites/default/files/uploads/Ramani%20et%20al.%2C%202012%20%281%29.pdf);
Kulik, Kulik and Bangert-Drowns 1990, Review of Educational Research 60(2); Cepeda et al. 2006
(https://pubmed.ncbi.nlm.nih.gov/16719566/); Rohrer et al. 2020 (https://ies.ed.gov/ncee/wwc/Study/88770);
Fyfe et al. 2014 (https://www.doi.org/10.1007/S10648-014-9249-3); Mueller and Dweck 1998, Journal of
Personality and Social Psychology 75(1); Deci, Koestner and Ryan 1999, Psychological Bulletin 125;
COPPA 2025 amendments (https://www.whitecase.com/insight-alert/unpacking-ftcs-coppa-amendments-what-you-need-know);
UK Children's Code (https://ico.org.uk/media/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services-2-1.pdf);
WCAG 2.3.1 (https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html).
Effect sizes quoted from secondary summaries are marked as such in the research hand-backs; the
pace estimate in section 5 and the session default are design choices, not findings.
