# Best way to make and manage the animals’ sprites

Dec 27, 2026 · for Tyler

**Decision, December 26, 2026: Tyler chose “Keep painting pictures”.** The two-animal test of painted parts won’t be built. The recommendation below is the research as it stood before that choice.

**Recommendation: paint each animal once as separate parts, let the game move the parts, and paint full pictures only for what parts can’t do.** Every movement then gets a new position on each screen refresh, about 60 a second, and the animal can follow a finger at any moment. In a test on Beaker, his 12 parts took 0.09 MB to download and 2.4 MB of graphics memory. His first 10 movements as painted pictures take 10.8 MB and 405 MB.

See both side by side: [Beaker, made two ways](../../art/sprite-methods/page/index.html).

## What changes for the 67 animals

|  | Painted pictures for every movement (now) | Painted parts plus special poses (recommended) |
| --- | --- | --- |
| Sheets to paint | 1,475 | About 270, or about 400 with repaints |
| Download, all 67 animals | About 2.9 GB | About 7 to 40 MB |
| Graphics memory, one animal | 405 MB for 10 of Beaker’s movements | 2.4 MB in the test, 17 MB with one full 2048-pixel sheet |
| New positions a second | 30 | 60 on an ordinary screen |
| Following a finger | Picks from 9 painted looks | Head, eyes and arm follow it anywhere |
| A new movement later | One or more new sheets | Usually no painting |

The right-hand counts and sizes are my estimates from one animal. They assume four sheets each: the resting animal, its separate parts, its hands and mouths, and its special poses. Objects used in activities, such as coins or planks, are extra.

**What moves as parts:** breathing, blinking, looking, following a finger, talking, nodding, pointing, waving, clapping, hopping and the reaction to a tap.

**What stays painted:** eyes, mouths and hand shapes that swap in, turning around, side views, and moves that change the whole body, like Hazel rolling into a ball. Your bar of over 25 pictures per movement still applies to those.

**Art already made:** the resting sheets being painted now stay useful for eyes, lids, mouths and color. The finished movement sheets become guides and special poses. The small pictures in the game today stay until each animal is replaced. Sheets for taps and other whole movements are the ones to hold, because parts would replace them.

## The test on Beaker

The parts version stayed the same monkey throughout, because every movement uses the same paint. Fur color shifted by 1 step out of 255, against 3 to 6 steps between today’s painted pictures.

*Image: Beaker waving, being tapped and following a finger, as painted pictures and as painted parts*

- **Better:** any move can interrupt any other, he looks at the finger wherever it goes, and no picture is repeated. Today’s welcome repeats a picture 11 times out of 70.
- **Worse:** the hand keeps one shape. In the painted welcome it turns naturally.
- **Rough:** only one arm moves and its shoulder is patched, because I cut the parts out of finished pictures. Real parts need painting separately, including what hides behind them.
- **Not tested:** it ran as a web page and a clip, not in Godot and not on a tablet.

## Ways to create the movement

| Method | Smooth past 25 a movement | Same animal every time | Follows a finger mid-move | Price | Verdict |
| --- | --- | --- | --- | --- | --- |
| Painted parts moved by Godot’s own tools, plus painted poses | Yes, at screen speed | Yes, one set of paint | Yes | Free, plus the painting | **Use this** |
| The same, built in [Spine](https://en.esotericsoftware.com/spine-purchase) | Yes | Yes | Yes | $379 for one person | Fallback if Godot’s tools prove too clumsy |
| AI key pictures with in-between pictures added (now) | Mostly, at 30 a second. Fast moves can snap, as the arms do in Beaker’s first jump | Drifts, so every sheet needs checking | Only what was painted | The painting | Keep for special poses |
| Every picture painted by hand | Yes | Depends on the artist | Only what was painted | Highest, not priced | Too slow for 67 animals |
| [Rive](https://rive.app/pricing) | Yes | Yes | Yes | Free to $32 a seat a month | No: its only Godot add-on is an early Mac-only version |
| [Live2D](https://www.live2d.com/en/sdk/license/) or [DragonBones](https://godotengine.org/asset-library/asset/2851) | Yes | Yes | Yes | DragonBones is free | No: both reach Godot only through volunteer add-ons |
| 3D models turned into pictures | Yes | Yes | Only what was rendered | Mostly work time | No: you turned the 3D look down on December 6 and 7, and the pictures weigh as much as painted ones |
| AI video cut into pictures | Yes | Drifts, in my judgment | No | No price found | No: see-through edges and exact poses are hard to control |

Studios land on the same mix. [Ronimo](https://www.gamedeveloper.com/programming/finding-a-suitable-toolchain-for-animating-blightbound-s-2d-characters) went from up to 16 MB of sheets per character to 65 MB for every character and enemy in Blightbound. They kept drawn pictures where parts alone looked stiff. [Duolingo](https://blog.duolingo.com/world-character-visemes) moves its characters’ parts live so they can talk and react. [Bye Sweet Carole](https://unity.com/en/blog/bye-sweet-carole-animation-fluidity-player-inputs) shows the other side: fully drawn pictures look wonderful, but the team had to add bridging pictures to keep the controls responsive.

## Keeping your smoothness bar with painted pictures only

This works, but each land becomes a download of about 215 MB. That is five animals at about 43 MB each, as big as the whole [Khan Academy Kids app](https://apps.apple.com/us/app/khan-academy-kids/id1378467217) at 212.9 MB.

The stores allow it. [Google Play](https://support.google.com/googleplay/android-developer/answer/9859372) takes extra packs of up to 1.5 GB each, though families are warned above 200 MB on mobile data. The harder limits are memory and delay: Beaker’s tap sheet alone took 0.37 seconds to unpack on my server, so a tap would lag unless it was loaded ahead.

Shrinking the pictures in memory cuts Beaker’s 405 MB to about 101 MB, but the files on disk then grow to about the same size. Loading land by land is still worth doing with parts, where a land’s animals come to a few megabytes.

## Managing the sprites in Godot

1. **One folder per animal**, named by its ID, holding the parts sheet, the poses sheet and one settings file with joints and sizes.
2. **Sheets of 2048 pixels or less.** Every Android device surveyed handles 4096 and only 77% handle 8192. Two of Beaker’s sheets today are taller than 4096.
3. **Two sizes:** full for tablets and big screens, half for phones.
4. **Load the current land only,** and let its animals go when the child leaves. Godot can load each land as its own pack.
5. **One ledger,** the one the sprites work already keeps, with a version for every animal so nothing is painted twice.
6. **Shared movement recipes by body type:** two legs, four legs, wings, fins, and long bodies like snakes. A wave is written once and adjusted per animal.
7. **One animal player in Godot** that every activity calls with plain requests: greet, point here, look at the finger, cheer.
8. **Automatic checks before an animal is accepted:** color drift from the resting picture, jumps in size or foot position, repeated or snapping pictures, missing parts, sheet size and memory.

## Memory target for a mid-range tablet

Keep all the animals loaded for one land to about 100 MB of graphics memory. That is my own limit, not a published one. It fits six animals with one full 2048-pixel sheet each.

The reference device is Amazon’s [2026 Kids tablet](https://developer.amazon.com/docs/device-specs/device-specifications-amazon-kids-8-models), with 4 GB of memory and a 1340 by 800 screen. [Android](https://source.android.com/docs/core/perf/memory-limiter) can stop an app on a 4 GB device at 2,048 MB. The page doesn’t say whether graphics memory counts toward that.

## Risks

- **Joints can show gaps.** Each part needs its hidden edge painted. The test’s patched shoulder shows what happens without it.
- **Unusual bodies need their own setup.** Fish, birds, frogs and snakes won’t share Beaker’s.
- **Parts alone can look stiff.** Painted hands and special poses fix that, and leaving them out would break the quality bar.
- **Godot’s own tool may be slow to work with.** Its guide calls it fast on devices, while users on its [forum](https://forum.godotengine.org/t/state-of-skeleton2d-in-godot-bone-2d-rigging-cutout-animations/65393) call it cumbersome. The moves can also be written directly in the game, as the test does.
- **Time per animal is unknown.** The pilot would measure it.

## What the choice means

Every movement stays a set of painted pictures, so the size limits still need handling. These points from the research apply to painted pictures too:

- **Load land by land:** at today’s size a land of five animals is about 215 MB.
- **Keep sheets to 4096 pixels at most:** two of Beaker’s sheets are taller, and some Android devices can’t show those.
- **Load the tap sheet ahead of time,** so a tap answers without a wait.
- **Check each sheet before it’s accepted:** color drift, size or foot jumps, and repeated or snapping pictures.

## Sources

All opened December 26 and 27, 2026. Dates in brackets are when the page was written, where it says.

- Godot guides: [moving cut-out parts](https://docs.godotengine.org/en/stable/tutorials/animation/cutout_animation.html), which itself suggests drawn pictures for hands, feet and faces; [2D skeletons](https://docs.godotengine.org/en/stable/tutorials/animation/2d_skeletons.html); [picture memory](https://docs.godotengine.org/en/stable/tutorials/assets_pipeline/importing_images.html); [loading packs](https://docs.godotengine.org/en/stable/tutorials/export/exporting_pcks.html)
- Godot forum on its 2D skeleton (2024 to June 2026), linked under Risks
- [Spine prices](https://en.esotericsoftware.com/spine-purchase) and [its Godot support](https://en.esotericsoftware.com/spine-godot)
- [Rive prices](https://rive.app/pricing) and the [volunteer Godot add-on](https://github.com/kibble-cabal/godot-rive)
- [DragonBones add-on](https://godotengine.org/asset-library/asset/2851) (April 8, 2025) and [Live2D license](https://www.live2d.com/en/sdk/license/)
- Ronimo on Blightbound (March 11, 2021), Duolingo (November 10, 2022) and Bye Sweet Carole (October 9, 2025), linked above
- [Largest picture size devices accept](https://web3dsurvey.com/webgl2/parameters/MAX_TEXTURE_SIZE)
- [Google Play size limits](https://support.google.com/googleplay/android-developer/answer/9859372) and [Apple size limits](https://developer.apple.com/help/app-store-connect/reference/app-uploads/maximum-build-file-sizes/)
- Beaker’s numbers: measured from his sheets and the sprite ledger on December 27, 2026
