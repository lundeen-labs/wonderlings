# Every moving or added piece in the 15 Godot land maps

Checked 2026-12-27 against the untouched paintings at full size, each at the start, middle and end of its run (`pieces/<map>.jpg`: painting on the left of each pair, game on the right). The four questions: is it in the painting's own style, is its edge clean, does it cover anything it should be behind, and is the painting behind it whole?

A piece passes only as a cut-out of a painting, the painting's own pixels, or soft light, mist or specks with no outline. What could not pass was taken out, and the painting is still there.

## Tinker Canyon

| Moves | How many | Style | Edge | In front of or behind | Behind it | Result |
|---|---|---|---|---|---|---|
| Leaves, grass, branches, kelp | | the painting's own pixels, bent | nothing tears (checked by a test) | as painted | as painted | passes |
| Flags, vines, smoke, cloth | | the painting's own pixels, bent | nothing tears (checked by a test) | as painted | as painted | passes |
| Breathing light | | the painting, a little brighter | no edge | as painted | as painted | passes |
| Heat shimmer | | the painting's own pixels, 2 to 3 px | no edge | far hills only | as painted | passes |
| Sparkle (`sparkle`) | 11 | the painted star of Starlit Space, light only | fades out | on open water, snow, leaves or metal | painting untouched | passes |
| Drifting dust (`dust0`) | 4 | soft speck or haze | no edge | loose in the air, in front | painting untouched | passes |
| Drifting dust (`dust1`) | 4 | soft speck or haze | no edge | loose in the air, in front | painting untouched | passes |
| Drifting dust (`dust2`) | 4 | soft speck or haze | no edge | loose in the air, in front | painting untouched | passes |
| Drifting speck (`mote`) | 30 | soft speck | no edge | loose in the air or water, in front | painting untouched | passes |
| Lamp glow (`lamp`) | 2 | soft light, less than half as strong as before | no edge | round the lamp | painting untouched | passes |
| Butterfly (`bfA`) | 1 | cut out of Discovery Grove | clean, its own dark outline | flies in front | painted in behind (Grove); untouched elsewhere | passes |
| Butterfly (`bfB`) | 1 | cut out of Discovery Grove | clean, its own dark outline | flies in front | painted in behind (Grove); untouched elsewhere | passes |
| ~~Eight turning gears, their hubs, shadows, dark discs and fog~~ | | drawn by code or wrong | | | flat and stuck on. The painted gears stand still, whole, with glints | taken out or changed |
| ~~A second flame drawn over the painted one~~ | | drawn by code or wrong | | | painting untouched | taken out or changed |

## Word Waterfall

| Moves | How many | Style | Edge | In front of or behind | Behind it | Result |
|---|---|---|---|---|---|---|
| Water | | the painting's own pixels, sliding along the stream | fades to still at every bank | stops short of stems, pads, rocks and posts | plate is the painting | passes |
| Spreading rings | | a faint swell of light in the painted water | no edge | only on water | plate is the painting | passes |
| Falling water | | the painting's own pixels, sliding down | fades to still at rock and rainbow | behind the rainbow, rocks and plants | plate is the painting | passes |
| Leaves, grass, branches, kelp | | the painting's own pixels, bent | nothing tears (checked by a test) | as painted | as painted | passes |
| Breathing light | | the painting, a little brighter | no edge | as painted | as painted | passes |
| Mist (`mist0`) | 16 | soft mist | no edge | at the foot of falls or between hills | painting untouched | passes |
| Mist (`mist1`) | 8 | soft mist | no edge | at the foot of falls or between hills | painting untouched | passes |
| Drop of spray or fluff (`speck`) | 106 | soft white dot, as the painted spray | fades out | loose in the air, in front | painting untouched | passes |
| Mist (`mist2`) | 2 | soft mist | no edge | at the foot of falls or between hills | painting untouched | passes |
| Bubble (`bubble`) | 9 | cut out of Coral Reef, light only | clean ring, as painted | rises in front | painted ones stay whole | passes |
| Sparkle (`sparkle`) | 23 | the painted star of Starlit Space, light only | fades out | on open water, snow, leaves or metal | painting untouched | passes |
| Blue butterfly (`blue`) | 1 | cut out of Discovery Grove | clean, its own dark outline | flies in front | painting untouched | passes |
| Orange butterfly (`orange`) | 1 | cut out of Discovery Grove | clean, its own dark outline | flies in front | painting untouched | passes |
| ~~54 foam clouds, one of them on the rainbow~~ | | drawn by code or wrong | | | the painted splashes are back | taken out or changed |
| ~~Drop icons~~ | | drawn by code or wrong | | | soft dots of spray now | taken out or changed |
| ~~Two dragonflies~~ | | drawn by code or wrong | | | two painted butterflies now | taken out or changed |
| ~~The middle fall over the rainbow~~ | | drawn by code or wrong | | | it fades behind it, as painted | taken out or changed |
| ~~The dark rock's square end~~ | | drawn by code or wrong | | | the painted rock is back | taken out or changed |

## Wonderlings Jungle, trail

| Moves | How many | Style | Edge | In front of or behind | Behind it | Result |
|---|---|---|---|---|---|---|
| Water | | the painting's own pixels, sliding along the stream | fades to still at every bank | stops short of stems, pads, rocks and posts | plate is the painting | passes |
| Spreading rings | | a faint swell of light in the painted water | no edge | only on water | plate is the painting | passes |
| Leaves, grass, branches, kelp | | the painting's own pixels, bent | nothing tears (checked by a test) | as painted | as painted | passes |
| Flags, vines, smoke, cloth | | the painting's own pixels, bent | nothing tears (checked by a test) | as painted | as painted | passes |
| Breathing light | | the painting, a little brighter | no edge | as painted | as painted | passes |
| Pollen (`pollen`) | 30 | soft speck | no edge | loose in the air, in front | painting untouched | passes |
| Blue butterfly (`blue`) | 1 | cut out of Discovery Grove | clean, its own dark outline | flies in front | painting untouched | passes |
| Orange butterfly (`orange`) | 1 | cut out of Discovery Grove | clean, its own dark outline | flies in front | painting untouched | passes |
| Sparkle (`sparkle`) | 16 | the painted star of Starlit Space, light only | fades out | on open water, snow, leaves or metal | painting untouched | passes |
| ~~Drawn dragonflies~~ | | drawn by code or wrong | | | painted butterflies now | taken out or changed |
| ~~Three ladybugs~~ | | drawn by code or wrong | | | painting untouched | taken out or changed |

## Wonderlings Jungle, treetops

| Moves | How many | Style | Edge | In front of or behind | Behind it | Result |
|---|---|---|---|---|---|---|
| Water | | the painting's own pixels, sliding along the stream | fades to still at every bank | stops short of stems, pads, rocks and posts | plate is the painting | passes |
| Spreading rings | | a faint swell of light in the painted water | no edge | only on water | plate is the painting | passes |
| Falling water | | the painting's own pixels, sliding down | fades to still at rock and rainbow | behind the rainbow, rocks and plants | plate is the painting | passes |
| Leaves, grass, branches, kelp | | the painting's own pixels, bent | nothing tears (checked by a test) | as painted | as painted | passes |
| Flags, vines, smoke, cloth | | the painting's own pixels, bent | nothing tears (checked by a test) | as painted | as painted | passes |
| Breathing light | | the painting, a little brighter | no edge | as painted | as painted | passes |
| Pollen (`pollen`) | 28 | soft speck | no edge | loose in the air, in front | painting untouched | passes |
| Mist (`mist0`) | 3 | soft mist | no edge | at the foot of falls or between hills | painting untouched | passes |
| Mist (`mist1`) | 3 | soft mist | no edge | at the foot of falls or between hills | painting untouched | passes |
| Mist (`mist2`) | 3 | soft mist | no edge | at the foot of falls or between hills | painting untouched | passes |
| Blue butterfly (`blue`) | 1 | cut out of Discovery Grove | clean, its own dark outline | flies in front | painting untouched | passes |
| Orange butterfly (`orange`) | 1 | cut out of Discovery Grove | clean, its own dark outline | flies in front | painting untouched | passes |
| Sparkle (`sparkle`) | 12 | the painted star of Starlit Space, light only | fades out | on open water, snow, leaves or metal | painting untouched | passes |
| ~~Drawn dragonflies~~ | | drawn by code or wrong | | | painted butterflies now | taken out or changed |

## Rainy Wetlands

| Moves | How many | Style | Edge | In front of or behind | Behind it | Result |
|---|---|---|---|---|---|---|
| Water | | the painting's own pixels, sliding along the stream | fades to still at every bank | stops short of stems, pads, rocks and posts | plate is the painting | passes |
| Spreading rings | | a faint swell of light in the painted water | no edge | only on water | plate is the painting | passes |
| Leaves, grass, branches, kelp | | the painting's own pixels, bent | nothing tears (checked by a test) | as painted | as painted | passes |
| Rain (`rain`) | 46 | thin streak, as the painted rain | fades out | falls in front | painting untouched | passes |
| Drop of spray or fluff (`speck`) | 46 | soft white dot, as the painted spray | fades out | loose in the air, in front | painting untouched | passes |
| Sparkle (`sparkle`) | 12 | the painted star of Starlit Space, light only | fades out | on open water, snow, leaves or metal | painting untouched | passes |
| ~~Four drawn water striders~~ | | drawn by code or wrong | | | painting untouched | taken out or changed |
| ~~The white line along the banks and round the reeds~~ | | drawn by code or wrong | | | painting untouched | taken out or changed |
| ~~Drop icons~~ | | drawn by code or wrong | | | painting untouched | taken out or changed |

## Storybook Town

| Moves | How many | Style | Edge | In front of or behind | Behind it | Result |
|---|---|---|---|---|---|---|
| Leaves, grass, branches, kelp | | the painting's own pixels, bent | nothing tears (checked by a test) | as painted | as painted | passes |
| Flags, vines, smoke, cloth | | the painting's own pixels, bent | nothing tears (checked by a test) | as painted | as painted | passes |
| Mill sail (`sail`) | 4 | cut out of this painting | blue rim taken off | in front of the mill, behind nothing | mill painted again: one tiled roof, bricks on the shaded wall, no seam | passes |
| Mill hub (`hub`) | 1 | cut out of this painting | clean | in front of the sails | as the sails | passes |
| Floating book (`book0`) | 1 | cut out of this painting | clean, its own outline | floats in front | grass, rope and cliff painted in | passes |
| Floating book (`book1`) | 1 | cut out of this painting | clean, its own outline | floats in front | grass, rope and cliff painted in | passes |
| Lamp glow (`lamp`) | 9 | soft light, less than half as strong as before | no edge | round the lamp | painting untouched | passes |
| ~~Flat page cards that flew across the town~~ | | drawn by code or wrong | | | painting untouched | taken out or changed |
| ~~A flat page turning on the library book~~ | | drawn by code or wrong | | | painting untouched | taken out or changed |
| ~~Smoke puffs in front of a brick wall~~ | | drawn by code or wrong | | | the painted smoke still sways | taken out or changed |

## Coral Reef

| Moves | How many | Style | Edge | In front of or behind | Behind it | Result |
|---|---|---|---|---|---|---|
| Water | | the painting's own pixels, sliding along the stream | fades to still at every bank | stops short of stems, pads, rocks and posts | plate is the painting | passes |
| Spreading rings | | a faint swell of light in the painted water | no edge | only on water | plate is the painting | passes |
| Leaves, grass, branches, kelp | | the painting's own pixels, bent | nothing tears (checked by a test) | as painted | as painted | passes |
| Breathing light | | the painting, a little brighter | no edge | as painted | as painted | passes |
| Net of light on the sea floor | | soft light, half as strong as before | no edge | on the floor | as painted | passes |
| Bubble (`bubble`) | 49 | cut out of Coral Reef, light only | clean ring, as painted | rises in front | painted ones stay whole | passes |
| Sparkle (`sparkle`) | 16 | the painted star of Starlit Space, light only | fades out | on open water, snow, leaves or metal | painting untouched | passes |
| Drifting speck (`mote`) | 34 | soft speck | no edge | loose in the air or water, in front | painting untouched | passes |
| ~~Drawn bubbles~~ | | drawn by code or wrong | | | a painted one now | taken out or changed |
| ~~The small plant whose tip faded out (766, 747) is as painted~~ | | drawn by code or wrong | | | painting untouched | taken out or changed |

## Sky Isles

| Moves | How many | Style | Edge | In front of or behind | Behind it | Result |
|---|---|---|---|---|---|---|
| Water | | the painting's own pixels, sliding along the stream | fades to still at every bank | stops short of stems, pads, rocks and posts | plate is the painting | passes |
| Falling water | | the painting's own pixels, sliding down | fades to still at rock and rainbow | behind the rainbow, rocks and plants | plate is the painting | passes |
| Leaves, grass, branches, kelp | | the painting's own pixels, bent | nothing tears (checked by a test) | as painted | as painted | passes |
| Flags, vines, smoke, cloth | | the painting's own pixels, bent | nothing tears (checked by a test) | as painted | as painted | passes |
| Drop of spray or fluff (`speck`) | 10 | soft white dot, as the painted spray | fades out | loose in the air, in front | painting untouched | passes |
| Petal (`petal1`) | 2 | cut out of this painting | rim coloured from inside, no old ground left | loose in the air, in front | painted in behind where it was lifted, no mark | passes |
| Petal (`petal2`) | 2 | cut out of this painting | rim coloured from inside, no old ground left | loose in the air, in front | painted in behind where it was lifted, no mark | passes |
| Petal (`petal3`) | 2 | cut out of this painting | rim coloured from inside, no old ground left | loose in the air, in front | painted in behind where it was lifted, no mark | passes |
| Petal (`petal4`) | 2 | cut out of this painting | rim coloured from inside, no old ground left | loose in the air, in front | painted in behind where it was lifted, no mark | passes |
| Petal (`petal6`) | 2 | cut out of this painting | rim coloured from inside, no old ground left | loose in the air, in front | painted in behind where it was lifted, no mark | passes |
| Petal (`petal7`) | 2 | cut out of this painting | rim coloured from inside, no old ground left | loose in the air, in front | painted in behind where it was lifted, no mark | passes |
| Petal (`petal8`) | 2 | cut out of this painting | rim coloured from inside, no old ground left | loose in the air, in front | painted in behind where it was lifted, no mark | passes |
| Petal (`petal9`) | 2 | cut out of this painting | rim coloured from inside, no old ground left | loose in the air, in front | painted in behind where it was lifted, no mark | passes |
| Petal (`petal10`) | 1 | cut out of this painting | rim coloured from inside, no old ground left | loose in the air, in front | painted in behind where it was lifted, no mark | passes |
| Petal (`petal12`) | 1 | cut out of this painting | rim coloured from inside, no old ground left | loose in the air, in front | painted in behind where it was lifted, no mark | passes |
| Petal (`petal13`) | 1 | cut out of this painting | rim coloured from inside, no old ground left | loose in the air, in front | painted in behind where it was lifted, no mark | passes |
| Petal (`petal14`) | 1 | cut out of this painting | rim coloured from inside, no old ground left | loose in the air, in front | painted in behind where it was lifted, no mark | passes |
| Petal (`petal15`) | 1 | cut out of this painting | rim coloured from inside, no old ground left | loose in the air, in front | painted in behind where it was lifted, no mark | passes |
| Petal (`petal16`) | 1 | cut out of this painting | rim coloured from inside, no old ground left | loose in the air, in front | painted in behind where it was lifted, no mark | passes |
| Petal (`petal17`) | 1 | cut out of this painting | rim coloured from inside, no old ground left | loose in the air, in front | painted in behind where it was lifted, no mark | passes |
| Petal (`petal19`) | 1 | cut out of this painting | rim coloured from inside, no old ground left | loose in the air, in front | painted in behind where it was lifted, no mark | passes |
| Petal (`petal20`) | 1 | cut out of this painting | rim coloured from inside, no old ground left | loose in the air, in front | painted in behind where it was lifted, no mark | passes |
| Petal (`petal22`) | 1 | cut out of this painting | rim coloured from inside, no old ground left | loose in the air, in front | painted in behind where it was lifted, no mark | passes |
| ~~White discs on the big cloud~~ | | drawn by code or wrong | | | small soft dots now | taken out or changed |
| ~~Six drifting copies of a cloud~~ | | drawn by code or wrong | | | they ran into the islands. The painted clouds stand still | taken out or changed |

## Starlit Space

| Moves | How many | Style | Edge | In front of or behind | Behind it | Result |
|---|---|---|---|---|---|---|
| Water | | the painting's own pixels, sliding along the stream | fades to still at every bank | stops short of stems, pads, rocks and posts | plate is the painting | passes |
| Leaves, grass, branches, kelp | | the painting's own pixels, bent | nothing tears (checked by a test) | as painted | as painted | passes |
| Flags, vines, smoke, cloth | | the painting's own pixels, bent | nothing tears (checked by a test) | as painted | as painted | passes |
| Breathing light | | the painting, a little brighter | no edge | as painted | as painted | passes |
| Glow behind a star or along the planet's ring (`halo`) | 21 | soft light | no edge | behind the stars; on the ring | painting untouched | passes |
| Star, turns and swells (`star0`) | 1 | cut out of this painting | smoothed; orange rim as painted | open sky; its glow is behind it now | night sky painted in, no mark | passes |
| Star, turns and swells (`star1`) | 1 | cut out of this painting | smoothed; orange rim as painted | open sky; its glow is behind it now | night sky painted in, no mark | passes |
| Star, turns and swells (`star2`) | 1 | cut out of this painting | smoothed; orange rim as painted | open sky; its glow is behind it now | night sky painted in, no mark | passes |
| Star, turns and swells (`star3`) | 1 | cut out of this painting | smoothed; orange rim as painted | open sky; its glow is behind it now | night sky painted in, no mark | passes |
| Star, turns and swells (`star4`) | 1 | cut out of this painting | smoothed; orange rim as painted | open sky; its glow is behind it now | night sky painted in, no mark | passes |
| Star, turns and swells (`star5`) | 1 | cut out of this painting | smoothed; orange rim as painted | open sky; its glow is behind it now | night sky painted in, no mark | passes |
| Star, turns and swells (`star6`) | 1 | cut out of this painting | smoothed; orange rim as painted | open sky; its glow is behind it now | night sky painted in, no mark | passes |
| Star, turns and swells (`star7`) | 1 | cut out of this painting | smoothed; orange rim as painted | open sky; its glow is behind it now | night sky painted in, no mark | passes |
| Star, turns and swells (`star12`) | 1 | cut out of this painting | smoothed; orange rim as painted | open sky; its glow is behind it now | night sky painted in, no mark | passes |
| Star, turns and swells (`star13`) | 1 | cut out of this painting | smoothed; orange rim as painted | open sky; its glow is behind it now | night sky painted in, no mark | passes |
| Star, turns and swells (`star14`) | 1 | cut out of this painting | smoothed; orange rim as painted | open sky; its glow is behind it now | night sky painted in, no mark | passes |
| Star, turns and swells (`star15`) | 1 | cut out of this painting | smoothed; orange rim as painted | open sky; its glow is behind it now | night sky painted in, no mark | passes |
| Star, turns and swells (`star16`) | 1 | cut out of this painting | smoothed; orange rim as painted | open sky; its glow is behind it now | night sky painted in, no mark | passes |
| Star, turns and swells (`star17`) | 1 | cut out of this painting | smoothed; orange rim as painted | open sky; its glow is behind it now | night sky painted in, no mark | passes |
| Sparkle (`sparkle`) | 36 | the painted star of Starlit Space, light only | fades out | on open water, snow, leaves or metal | painting untouched | passes |
| Nebula glow (`neb0`) | 6 | soft light | no edge | only open sky, clear of planet, decks and hills | painting untouched | passes |
| Nebula glow (`neb1`) | 6 | soft light | no edge | only open sky, clear of planet, decks and hills | painting untouched | passes |
| Nebula glow (`neb2`) | 4 | soft light | no edge | only open sky, clear of planet, decks and hills | painting untouched | passes |
| Comet spark (`spark`) | 16 | soft speck | fades out | in the comet's tail | painting untouched | passes |
| Drifting dust (`dust`) | 34 | soft speck or haze | no edge | loose in the air, in front | painting untouched | passes |
| ~~Flat blue star icons~~ | | drawn by code or wrong | | | the painted sparkle now | taken out or changed |

## Discovery Grove

| Moves | How many | Style | Edge | In front of or behind | Behind it | Result |
|---|---|---|---|---|---|---|
| Leaves, grass, branches, kelp | | the painting's own pixels, bent | nothing tears (checked by a test) | as painted | as painted | passes |
| Breathing light | | the painting, a little brighter | no edge | as painted | as painted | passes |
| Cloud (`clA`) | 2 | cut out of this painting | blue rim taken off | only open sky; melts into painted clouds, behind trees and hills | sky painted in | passes |
| Cloud (`clB`) | 2 | cut out of this painting | blue rim taken off | only open sky; melts into painted clouds, behind trees and hills | sky painted in | passes |
| Butterfly (`bfA`) | 1 | cut out of Discovery Grove | clean, its own dark outline | flies in front | painted in behind (Grove); untouched elsewhere | passes |
| Butterfly (`bfB`) | 1 | cut out of Discovery Grove | clean, its own dark outline | flies in front | painted in behind (Grove); untouched elsewhere | passes |
| Butterfly (`bfC`) | 1 | cut out of Discovery Grove | clean, its own dark outline | flies in front | painted in behind (Grove); untouched elsewhere | passes |
| Petal (`petal0`) | 5 | cut out of this painting | rim coloured from inside, no old ground left | loose in the air, in front | painted in behind where it was lifted, no mark | passes |
| Petal (`petal1`) | 5 | cut out of this painting | rim coloured from inside, no old ground left | loose in the air, in front | painted in behind where it was lifted, no mark | passes |
| Petal (`petal2`) | 5 | cut out of this painting | rim coloured from inside, no old ground left | loose in the air, in front | painted in behind where it was lifted, no mark | passes |
| Petal (`petal3`) | 5 | cut out of this painting | rim coloured from inside, no old ground left | loose in the air, in front | painted in behind where it was lifted, no mark | passes |
| Leaf (`leaf0`) | 1 | cut out of this painting | rim coloured from inside, no teal line left | loose in the air, in front | painted in behind, no mark | passes |
| Leaf (`leaf1`) | 1 | cut out of this painting | rim coloured from inside, no teal line left | loose in the air, in front | painted in behind, no mark | passes |
| Leaf (`leaf2`) | 1 | cut out of this painting | rim coloured from inside, no teal line left | loose in the air, in front | painted in behind, no mark | passes |
| Leaf (`leaf3`) | 1 | cut out of this painting | rim coloured from inside, no teal line left | loose in the air, in front | painted in behind, no mark | passes |
| Sparkle (`sparkle`) | 21 | the painted star of Starlit Space, light only | fades out | on open water, snow, leaves or metal | painting untouched | passes |
| ~~The leaf that fell with its dew drop sideways~~ | | drawn by code or wrong | | | it stays on its plant | taken out or changed |

## Alphabet Orchard

| Moves | How many | Style | Edge | In front of or behind | Behind it | Result |
|---|---|---|---|---|---|---|
| Water | | the painting's own pixels, sliding along the stream | fades to still at every bank | stops short of stems, pads, rocks and posts | plate is the painting | passes |
| Spreading rings | | a faint swell of light in the painted water | no edge | only on water | plate is the painting | passes |
| Leaves, grass, branches, kelp | | the painting's own pixels, bent | nothing tears (checked by a test) | as painted | as painted | passes |
| Bee (`bee0`) | 1 | cut out of this painting | clean | flies in front | grass painted in, no mark | passes |
| Bee (`bee1`) | 1 | cut out of this painting | clean | flies in front | grass painted in, no mark | passes |
| Bee (`bee2`) | 1 | cut out of this painting | clean | flies in front | grass painted in, no mark | passes |
| Bee (`bee3`) | 1 | cut out of this painting | clean | flies in front | grass painted in, no mark | passes |
| Bee (`bee4`) | 1 | cut out of this painting | clean | flies in front | grass painted in, no mark | passes |
| Bee (`bee5`) | 1 | cut out of this painting | clean | flies in front | grass painted in, no mark | passes |
| Bee (`bee6`) | 1 | cut out of this painting | clean | flies in front | grass painted in, no mark | passes |
| Petal (`petalA`) | 6 | cut out of this painting | rim coloured from inside, no old ground left | loose in the air, in front | painted in behind where it was lifted, no mark | passes |
| Petal (`petalB`) | 5 | cut out of this painting | rim coloured from inside, no old ground left | loose in the air, in front | painted in behind where it was lifted, no mark | passes |
| Petal (`petalC`) | 5 | cut out of this painting | rim coloured from inside, no old ground left | loose in the air, in front | painted in behind where it was lifted, no mark | passes |
| Sparkle (`sparkle`) | 12 | the painted star of Starlit Space, light only | fades out | on open water, snow, leaves or metal | painting untouched | passes |
| ~~Flat pink flower icons~~ | | drawn by code or wrong | | | painted petals now | taken out or changed |

## Snowy Mountains

| Moves | How many | Style | Edge | In front of or behind | Behind it | Result |
|---|---|---|---|---|---|---|
| Leaves, grass, branches, kelp | | the painting's own pixels, bent | nothing tears (checked by a test) | as painted | as painted | passes |
| Flags, vines, smoke, cloth | | the painting's own pixels, bent | nothing tears (checked by a test) | as painted | as painted | passes |
| Breathing light | | the painting, a little brighter | no edge | as painted | as painted | passes |
| Chimney smoke (`steam0`) | 4 | soft mist | no edge | rises from the two chimneys only | painting untouched | passes |
| Chimney smoke (`steam1`) | 2 | soft mist | no edge | rises from the two chimneys only | painting untouched | passes |
| Chimney smoke (`steam2`) | 2 | soft mist | no edge | rises from the two chimneys only | painting untouched | passes |
| Mist (`mist0`) | 6 | soft mist | no edge | at the foot of falls or between hills | painting untouched | passes |
| Mist (`mist1`) | 6 | soft mist | no edge | at the foot of falls or between hills | painting untouched | passes |
| Mist (`mist2`) | 6 | soft mist | no edge | at the foot of falls or between hills | painting untouched | passes |
| Falling snow (`snow`) | 34 | soft dot, as the painted flakes | fades out | loose in the air, in front | painted loose flakes taken out on smooth ground only | passes |
| Sparkle (`sparkle`) | 60 | the painted star of Starlit Space, light only | fades out | on open water, snow, leaves or metal | painting untouched | passes |
| ~~Snowflake icons~~ | | drawn by code or wrong | | | painting untouched | taken out or changed |
| ~~Steam over a parcel at the stall~~ | | drawn by code or wrong | | | painting untouched | taken out or changed |

## Polar Ice

| Moves | How many | Style | Edge | In front of or behind | Behind it | Result |
|---|---|---|---|---|---|---|
| Water | | the painting's own pixels, sliding along the stream | fades to still at every bank | stops short of stems, pads, rocks and posts | plate is the painting | passes |
| Spreading rings | | a faint swell of light in the painted water | no edge | only on water | plate is the painting | passes |
| Leaves, grass, branches, kelp | | the painting's own pixels, bent | nothing tears (checked by a test) | as painted | as painted | passes |
| Flags, vines, smoke, cloth | | the painting's own pixels, bent | nothing tears (checked by a test) | as painted | as painted | passes |
| Breathing light | | the painting, a little brighter | no edge | as painted | as painted | passes |
| Steam (`breath0`) | 12 | soft mist over the painted steam | no edge | from the painted vents | painting untouched | passes |
| Steam (`breath1`) | 6 | soft mist over the painted steam | no edge | from the painted vents | painting untouched | passes |
| Steam (`breath2`) | 6 | soft mist over the painted steam | no edge | from the painted vents | painting untouched | passes |
| Falling snow (`snow`) | 30 | soft dot, as the painted flakes | fades out | loose in the air, in front | painted loose flakes taken out on smooth ground only | passes |
| Sparkle (`sparkle`) | 18 | the painted star of Starlit Space, light only | fades out | on open water, snow, leaves or metal | painting untouched | passes |
| ~~Snowflake icons~~ | | drawn by code or wrong | | | painting untouched | taken out or changed |

## Sunny Savanna

| Moves | How many | Style | Edge | In front of or behind | Behind it | Result |
|---|---|---|---|---|---|---|
| Water | | the painting's own pixels, sliding along the stream | fades to still at every bank | stops short of stems, pads, rocks and posts | plate is the painting | passes |
| Spreading rings | | a faint swell of light in the painted water | no edge | only on water | plate is the painting | passes |
| Leaves, grass, branches, kelp | | the painting's own pixels, bent | nothing tears (checked by a test) | as painted | as painted | passes |
| Flags, vines, smoke, cloth | | the painting's own pixels, bent | nothing tears (checked by a test) | as painted | as painted | passes |
| Breathing light | | the painting, a little brighter | no edge | as painted | as painted | passes |
| Heat shimmer | | the painting's own pixels, 2 to 3 px | no edge | far hills only | as painted | passes |
| Cloud shadow | | the painting, a little darker | no edge | on the ground | as painted | passes |
| Drifting dust (`dust`) | 34 | soft speck or haze | no edge | loose in the air, in front | painting untouched | passes |
| Sparkle (`sparkle`) | 10 | the painted star of Starlit Space, light only | fades out | on open water, snow, leaves or metal | painting untouched | passes |

## Sunny Desert

| Moves | How many | Style | Edge | In front of or behind | Behind it | Result |
|---|---|---|---|---|---|---|
| Water | | the painting's own pixels, sliding along the stream | fades to still at every bank | stops short of stems, pads, rocks and posts | plate is the painting | passes |
| Spreading rings | | a faint swell of light in the painted water | no edge | only on water | plate is the painting | passes |
| Leaves, grass, branches, kelp | | the painting's own pixels, bent | nothing tears (checked by a test) | as painted | as painted | passes |
| Flags, vines, smoke, cloth | | the painting's own pixels, bent | nothing tears (checked by a test) | as painted | as painted | passes |
| Breathing light | | the painting, a little brighter | no edge | as painted | as painted | passes |
| Heat shimmer | | the painting's own pixels, 2 to 3 px | no edge | far hills only | as painted | passes |
| Drifting dust (`dust`) | 26 | soft speck or haze | no edge | loose in the air, in front | painting untouched | passes |
| Sun glow (`sunny`) | 1 | soft light, half as strong as before | no edge | round the sun | painting untouched | passes |
| Blown sand (`wisp0`) | 8 | soft haze | no edge now | low over the dunes | painting untouched | passes |
| Blown sand (`wisp1`) | 6 | soft haze | no edge now | low over the dunes | painting untouched | passes |
| Blown sand (`wisp2`) | 6 | soft haze | no edge now | low over the dunes | painting untouched | passes |
| Sparkle (`sparkle`) | 12 | the painted star of Starlit Space, light only | fades out | on open water, snow, leaves or metal | painting untouched | passes |
