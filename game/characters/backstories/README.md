# Animal backstories

Every one of the 67 animals (the Jungle's 10 and the 57 natives of the other 13 lands) has a background story: `home`, `story`, `fact`, `tryAgain`, `loves`. The shape and the writing rules are in `../backstory.ts`.

| File | Lands | Animals |
|---|---|---|
| `groupA.ts` | Jungle, Coral Reef, Sky Isles, Sunny Desert | 22 |
| `groupB.ts` | Snowy Mountains, Sunny Savanna, Polar Ice, Starlit Space, Word Waterfall | 22 |
| `groupC.ts` | Alphabet Orchard, Storybook Town, Discovery Grove, Tinker Canyon, Rainy Wetlands | 23 |
| `index.ts` | joins them: `ALL_BACKSTORIES`, `BACKSTORIES[id]`, `backstoryOf(id)` | 67 |

`backstories.test.ts` checks every cast id has exactly one story, every sentence stays short, no line praises ability, and each story names its animal.

**Add an animal:** give it a cast id and roster card first, then one entry in the group file of its land; the test fails until it has one.

**Facts:** most come from the sourced `fact:` lines in `story/lands.ts`. Written from memory and worth checking against a zoo or Audubon page: Newton (elephant trunk), Echo (parrots copy sounds), Journey (butterflies taste with their feet), Cammie (camel eyelashes), Tilly (desert tortoises live 50+ years), Bruno (bighorn hooves), Tucker (woodpecker drumming), Penny (homing pigeons), Patch, Sunny, Rory, Millie. Sources weaker than the rule asks (Wikipedia or a magazine): Otto, Inky, Yuki.

**Not wired in yet:** nothing in the app reads these stories yet. They could appear on the sticker-book Friends cards or a guide's hello; that is still to be decided.

## Tried, Superseded & Do-Not-Duplicate

- **Legacy Blender Cast Spec (`scripts/blender/animals/specs.py`) (Superseded 2026-12-09)**: `backstories.test.ts` previously parsed Python text out of `scripts/blender/animals/specs.py`. Replaced by the tool-agnostic `../land-cast.json` mapping; do not reintroduce Blender script parsing into unit tests.

## Progress Log

### 2026-12-27
- Updated Atlas the Gorilla's backstory in `groupA.ts` from `"single nuts"` to `"young bamboo shoots"`.

### 2026-12-09
- Switched `backstories.test.ts` from parsing retired `scripts/blender/animals/specs.py` to reading `game/characters/land-cast.json` (verified 67/67 animals passing).
