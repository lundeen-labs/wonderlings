# Sixth review of the moving lands: PASS (Dec 27 2026, about 14:20 UTC)
Commit **fa6b9bab** on claude/moving-lands-ye3pmu. Nothing merged, no code changed. Clip: sixth-review-first-version-and-now.mp4 (first version 5ecedb6 left, this one right: Jungle river, water under the bridge, the gears; 6 seconds). Sizes are painting pixels (1664 wide).

## A child or parent would notice in normal play
Nothing. Both faults of the fifth review are fixed.
1. **Water flows.** Median speed measured on the running game, in px a second: Word Waterfall 11, Jungle trail 11, Coral Reef 11, Rainy Wetlands 11, Polar Ice 11, Sunny Desert 10, Sunny Savanna 10, Alphabet Orchard 10, the treetops 10, Sky Isles 9. It was about 3 in 992841af and 8 to 14 in the first version. The falls are as before, about 32. The rain pond in the Wetlands holds still under its rings, by design. Starlit Space's galaxy was not tracked this way.
2. **Tinker Canyon moves.** All eight gears turn, once in 7 to 12 seconds, neighbours in opposite directions. Movement on screen is 82 percent of the first version (39 before). They keep the painting's metal colours, light and thickness, and the two groups stay behind the grass, dust and rock through a whole turn.

Movement against the first version: Discovery Grove 99%, Sky Isles 91, treetops 88, Starlit Space 88, Polar Ice 86, Savanna 85, Jungle trail 82, Tinker Canyon 82, Storybook Town 82, Coral Reef 69, Alphabet Orchard 68, Rainy Wetlands 67, Snowy Mountains 64, Sunny Desert 63, Word Waterfall 58. The last ones are lower mostly because the drawn dashes, foam and drops are gone; none looks still. The quietest is Sunny Desert.

## Only seen zoomed in (later list, does not fail it)
- Tinker Canyon: gears that touch overlap instead of meshing tooth by tooth, as in the painting, and their tooth speeds differ. Seen close up they are a little plainer and cleaner than the painted ones. The single gear by the cave (640,475) is now whole and sharp where the painting lets its lower half fade into dust.
- Left from before: small stars doubled over the galaxy, the splash halfway down the left middle fall, two hello cards that touch their own place card by up to 10 px at 844x390.
- The gears test reads the land's numbers, not the game: it still passes if the game's code stops turning them. A check that the drawn gears change over time would close that.

## Checked
- **Faster water:** 11 moments in every water map against the painting and 992841af. Banks, stems, reeds, rocks, pads and posts stay whole; no smears, no pulsing. A search for plants and posts painted over by water found nothing real.
- **Small spots:** bubble rings, snow clumps, doubled snowflakes and the upright bands are fixed.
- **Untouched maps:** Discovery Grove, Snowy Mountains and Storybook Town match 992841af pixel for pixel at four moments. Only their small "All lands" pictures were made again.
- **Animals:** all 57 stand well; all 57 hellos open by a real touch at 1280x800 and 844x390, and none covers an animal or a button at four screen sizes.
- **New tests:** the water test fails with the old slides back and with the clock at half speed; the gears test fails with the gears stopped and with one turn a minute.
- **Checks:** Godot 68 of 68, web 1,549 of 1,549, standards, typecheck, Biome, Knip, build and bundle budget pass. Largest motion step 1.13 times the usual one; the clock restarts cleanly.
- **Not run:** Playwright (browser downloads are switched off here), a real tablet, tablet speed, save files (no save code changed).

## Merging
- **main (15450f1): clean.** No conflicts. On the merged copy web 1,629 of 1,629, Godot 68 of 68, standards, typecheck and lint pass. The merge commit needs [skip ci].
- **claude/wonderlings-integration (f85a667): four conflicts and one failing test.**
  - Conflicts: CLAUDE.md, godot/assets/lands/jungle/land.json (both sides renamed it to Wonderlings Jungle; take the lands' file), godot/test/README.md, scripts/sprites/README.md. The three text files need both sides kept.
  - With the lands' side taken for all four, Godot passes 93 of 94. test_every_animal_and_its_shadow_stand_on_solid_ground fails because that branch moved two places and added one:
    - slide_rapids moved to 1300,710: the otter now stands half on the slide's edge, seen in normal play. Move it back to 1300,575 or onto the rock or grass.
    - rhyme_rocks moved to 310,710: the bird still stands on the rock, near its front edge. Widen its row in godot/test/data/solid_ground.json, or move it back to 310,640.
    - cleanup_creek (Newton, Rainy Wetlands) is new and stands well on the grass: add its row to solid_ground.json.
  - The web tests were not run on that merged copy.

---

# Fifth review of the moving lands: FAIL, send back (Dec 27 2026, about 12:50 UTC)
Commit 992841af on claude/moving-lands-ye3pmu. Nothing merged, no code changed. Clip: fifth-review-movement-before-and-now.mp4 (first version on the left, this one on the right: Jungle river, water under the bridge, the gears; 6 seconds). "First version" is 5ecedb6, whose land files match the clips in land-motion/lands/ for all 14 lands; the treetops map was redone after those clips. Sizes are painting pixels (1664 wide).

**The look now passes on every map.** All four must-fix faults of the fourth review and its smaller ones are fixed, and nothing looks stuck on. It fails on the other side: too much movement went out with them.

## A child or parent would notice this in normal play (fails it)
1. **Rivers, ponds and pools barely flow.** The painted water slides 12 px, then fades back, once every 3.5 seconds: about 3 px a second, or about half a millimetre a second on a 10-inch tablet. The first version's water ran at 8 to 14 px a second. The change in light is also down to between a fifth and a half. In every map with open water: Word Waterfall (pools, stream, slide), Jungle trail (pond and river), Rainy Wetlands, Polar Ice, Coral Reef, Sunny Desert's oasis, Alphabet Orchard's ponds, Sunny Savanna, Sky Isles' sea, the treetops pool. Tyler asked for water that actually flows. Cause: `slide` 6.0 in godot_land_water.py and `flow` 3.5 s. The method is right and keeps the painted look, so what is needed is more speed: about 10 to 15 px a second in rivers and streams, less in still ponds, checked again for smears at the banks.
   The waterfalls themselves are fine: about 36 px a second, faster than before, and still the painting's own water.
2. **Tinker Canyon is now thin.** Its eight gears turned; now they stand still. What is left: two butterflies, two lamps, drifting dust and specks, glints, a little swaying grass and heat shimmer. The movement on screen is down 61 percent, the most of any map, and the gears were what made this land its own. Turn the painted gears themselves (cut from the painting, dust and grass kept in front), or give the land another painted movement as strong.

## Only seen zoomed in (later list, does not fail it)
- Coral Reef: a faint ring where big painted bubbles were taken out (137,100) and a tiny leftover arc of one (about 792,284). The list says the painted bubbles stay whole; at least five large ones were taken out.
- Polar Ice and Starlit Space: painted snowflakes and small stars lying over water or the galaxy slide with it and show double (1540..1660, 740..900; about 790,410).
- Coral Reef and Sunny Savanna: faint upright bands in the open water (760..960, 260..400; 0..150, 300..380).
- Word Waterfall: the painted splash halfway down the left middle fall (630,440) slides in place and fades back.
- Polar Ice: a few painted snow clumps on trees and grass were taken out with the snowflakes (778,745; 1630,420; 185,815).
- At 844x390 two hello cards touch their own place card by up to 10 px (known).

## What still moves, map by map
The number is the change on screen per step against the first version.
| Map | Now | Still moving | Judgement |
|---|---|---|---|
| Discovery Grove | 99% | clouds, 3 butterflies, petals, leaves, plants, sun | lively |
| Sky Isles | 89% | balloon, kites, flags, petals, fall, slow sea | lively; clouds still, fine |
| Jungle treetops | 87% | leaves, orchids, fall, light, 2 butterflies, pollen | lively; pool slow |
| Storybook Town | 82% | mill, 2 books, flags, lamps, smoke | lively |
| Starlit Space | 80% | stars, comets, ring, glow, slow galaxy | lively |
| Sunny Savanna | 80% | grass, trees, dust, slow river | alive; river slow |
| Jungle trail | 69% | leaves, bamboo, 2 butterflies, pollen, slow water | alive; river too still |
| Polar Ice | 65% | aurora, ribbons, steam, snow, slow sea | alive; sea too still |
| Alphabet Orchard | 64% | 7 bees, petals, trees, slow ponds | alive; ponds slow |
| Coral Reef | 64% | kelp, bubbles, light on the floor, rays | alive; water slow |
| Snowy Mountains | 64% | snow, trees, chimney smoke, mist, glints | alive |
| Rainy Wetlands | 57% | rain, reeds, drops, slow water | alive; water too still |
| Sunny Desert | 56% | palms, flag, sand, dust, shimmer | quiet; oasis too still |
| Word Waterfall | 47% | falls, ferns, spray, mist, bubbles, 2 butterflies | falls good; pools too still |
| Tinker Canyon | 39% | see 2 | thin |

## Checks
- All 15 maps beside their paintings at full size at 7.4 s, then a search of 11 moments per map for anything that differs from the painting; every spot it flagged that I opened was a moving piece at work or is on the later list. Two searches of all or part of the maps for plants painted over by water and for leftover copies found nothing real.
- Every new piece seen: painted gears, foot of the falls, butterflies, bubbles, sparkles, spray dots, petals, bees, stars, the mill's roof and wall (also at 2560x1600). All look like the paintings.
- All 57 animals close up: they stand well. All 57 hellos open by a real touch at 1280x800 and 844x390, and none covers an animal or a button at four screen sizes.
- Godot 66 of 66, web 1,549 of 1,549, standards, typecheck, Biome, Knip, build and bundle budget pass. Largest motion step 1.24 times the usual one (Tinker Canyon, where little moves), 1.13 or less elsewhere; the clock restarts cleanly.
- Merges cleanly with main 15450f1 (the merge commit needs [skip ci]).
- Not run: Playwright (browser downloads are switched off here), a real tablet, tablet speed, save files (no save code changed).

---

# Fourth review of the moving lands: FAIL, send back (Dec 27 2026, about 11:35 UTC)
Commit c55076e2 on claude/moving-lands-ye3pmu. Nothing merged, no code changed. Pictures: fourth-review-gears-and-foam.jpg (1, 2) and fourth-review-reeds.jpg (3, 4). Places are painting pixels (1664 x 928); times are seconds on the land's clock.

**All 8 findings of the third review are fixed.** What is left is of another kind: moving parts that look stuck on, or water drawn over plants. All four were in 34d8037d already, so my earlier reviews missed them.

## Must fix before merging
1. **Tinker Canyon: the gears look pasted on.** The painting has metal gears with worn, lit edges, sunk in dust and grass. The game shows flat drawn gears with a dark outline and a hard offset side. The lower ones float in front of the dust, the upper pair hangs above the grass, and a blurred ring shows round each group. At 990..1210, 215..620 and the single gear at 600..690, 430..520, at every moment. Turn gears that carry the painting's own look (cut from it, or painted to match), with dust and grass in front of their feet.
2. **Word Waterfall: a small cloud sits on the rainbow.** The thin middle fall runs down in front of the rainbow and ends in mid-air on a foam cloud with drop icons (930..985, 400..500, every moment). In the painting the fall fades behind the rainbow into mist. The foam at the feet of the other falls is the same cloud shape with outlined drops; soft spray like the painting's would sit better.
3. **Jungle pond: flowers lose their stems.** Water is drawn over the thin stems, so a red bud floats free and its neighbour shows a gap (185..255, 235..295); one orange bud too (650..720, 185..245); leaf tips are eaten. The small rock at 1410..1440, 570..585 shrinks to a soft blob. Cause (inferred): the water mask covers anything about 4 pixels wide or thinner.
4. **Rainy Wetlands: white outlines round the reeds.** The bank line in land.gdshader (the "breathing line at the bank") also draws itself round every cattail and blade, like a sticker edge, most at 1085..1165, 205..270, 1480..1560, 300..400 and 1340..1500, 380..430. Keep the line for real banks and leave plants out of it. Same line round the Jungle buds.

## Small, fix in the same pass
5. Storybook Town: the repainted mill now holds up at 2560x1600. Close up, the dome has a jagged seam where new tiles meet old (about 850..880, 220..260) and the shaded wall has no bricks.
6. Word Waterfall: the dark rock between the upper left falls ends in a square stub (about 95..155, 95..145).
7. Coral Reef: the tip of one small far-off plant fades out (766,747).
8. The old name is still in the Jungle map data (assets/lands/jungle/land.json, name "Mathlings Jungle"); the screen says Wonderlings Jungle.

## The four asks
1. **Every map beside its painting:** 13 lands and the Jungle's two maps, 15 in all (the 16 counted before took the Jungle twice) (11 moments each, more for clouds and the mill). Clean: Discovery Grove, Sky Isles, Snowy Mountains, Polar Ice, Alphabet Orchard, Sunny Desert, Sunny Savanna, Starlit Space, the canopy map. Clouds cross whole, the kelp bends in one piece, roofs and trees are sharp. The four faults above are in the other maps.
2. **Still alive?** Yes, both. Rainy Wetlands has rain, rings, water striders, swaying reeds and moving light; Alphabet Orchard has bees, falling blossom and two moving ponds. Neither looks lifeless with its clouds still.
3. **Old faults put back, one at a time:** the old star tips (949639c's Starlit Space), the torn kelp (34d8037d's Coral Reef) and Twinkle's old spot. test_land_art failed on each and passes on the clean commit.
4. **Checks:** Godot 65 of 65, web 1,549 of 1,549, standards, typecheck, Biome, Knip, build and bundle budget all pass. No web file changed since the third review. Merges cleanly with main 15450f1 (not a fast-forward; the merge commit needs [skip ci]).

Animals: all 57 looked at close up at 1920x1080; the 13 moved ones stand on solid ground, and Albert's wing and Sal are whole. All 57 hellos checked at four screen sizes: none covers an animal or a button; at 844x390 two touch their own place card by up to 10 layout px (ten before). The tap run finished at 1280x800 and 844x390.
Motion measured again on all 15 maps: the largest step is at most 1.12 times the usual one, and the clock restarts cleanly.
Not run: Playwright (browser downloads are switched off here), a real tablet, save files (no save code changed).

---

# Third review of the moving lands: FAIL, send back (Dec 27 2026, about 09:55 UTC)
Commit 34d8037d on claude/moving-lands-ye3pmu. Nothing merged, no code changed. Pictures: third-review-what-to-fix.jpg, in the same order. Places are painting pixels (1664 x 928); times are seconds on the land's clock.

Method: each of the 16 maps run alone at painting size at six moments or more, then with its moving pieces off, against the untouched painting (Jungle maps: running frames only); a search of every painting for a still copy of each lifted picture; all 57 animals close up; screens at 1920x1080, 1280x800, 1024x768 and 844x390, plus Storybook Town and Tinker Canyon at 2560x1600.

## Must fix before merging
1. **Discovery Grove: clouds have holes.** The clouds' clip mask (blue channel of wave2.png) still has gaps where the old clouds and leaves stood, so drifting clouds lose round bites. At 540..900, 0..200 (t 1.1 and 9.3) and 920..1280, 0..200 (t 16.5 and 17.4). Not new: the mask did not change in this commit.
2. **Rainy Wetlands: a still cloud beside its own moving copy, new in this commit.** godot_land_pieces.py `restore=(787,119,105,72)` put the painted cloud back at 752,104, while the same picture drifts by three times (match 0.993 of 1). At t 4.6 the two lie on top of each other. The commit before had a gray smudge there instead. The cloud picture also carries a patch of blue sky, plain to see over the sunset (t 107.5, about 1200,80).
3. **Sky Isles: clouds break up.** One fades out in ragged patches over the middle island's rock (680..1040, 660..820, t 38.6); a loose scrap hangs in the sky at about 165,240 (t 7.4). Probably the same cause as 1 (inferred from the mask).
4. **Snowy Mountains: blurred smudges.** This land was not redone. About 150 small filled spots, many on edges: the right cabin's roof and chimney (674,207), the tree beside it, the big tree on the left (114,532), the fence (1070,591). Easy to see at 1920x1080.
5. **Coral Reef: the kelp tears apart.** The sway map bends the blades further than their width, so pieces break off and float (860..1072, 600..848, worst at t 7 and 9). 8,508 pixels fold over themselves; the next worst land has 1,026 and shows nothing worse than slightly frayed flags.

## Should fix in the same pass
6. **Polar Ice:** the water mask covers the treed hillside at 900..1070, 170..280, so the trees dissolve into water.
7. **Sky Isles, the gull (albert):** the right wing is cut off in a straight line, in idle_01.webp itself (older art). Sal in Word Waterfall touches the left edge of the picture the same way.
8. **Starlit Space, the owl and the bat:** they stand just inside the front railing, and their shadows lie across it. A small NUDGE up, as Twinkle got, fixes it.

## The four questions
1. Leftovers, missing pieces, still copies: Starlit Space's stars, the bees, petals, gears and books are clean. Fails on 1, 2, 3.
2. Repainted spots: a person would hardly notice the soft hill behind the windmill, seen at 2560x1600. The smudges in 4 they would.
3. Footing, taps, covering: Twinkle, Frost, Zip, Gigi, Penny and Otto now stand right. All 57 answer a real touch at 1280x800 and 844x390. No hello card covers an animal or a button. On the phone 10 cards touch their own place card by up to 11 px in the layout, about 5 on the screen, as before.
4. The new tests: they fail when a piece has no picture, or when a NUDGE names a place that does not exist. They still pass with the old Starlit Space, star tips and all, and with Twinkle back on the rope. So no test guards against the faults this commit fixed.

## Checks
- Godot 59 of 59, web 1,549 of 1,549, standards, typecheck, Biome, Knip, build and bundle budget pass. Merged with today's main in a scratch copy: no conflicts, web 1,629 of 1,629, standards pass.
- main has moved to 15450f1, so this is no longer a fast-forward. The merge commit needs [skip ci].
- The nine changed lands: largest step at most 1.12 times the usual one, clean clock restart.
- Not run: Playwright (browser downloads are switched off here). No real tablet. Save files were not tried again (no save code changed).
- My second review passed 949639c with 1, 3, 4, 5, 6, 7 and 8 already in it. I had checked how smoothly the maps move, not close up what they show.

---

# Second review of the moving lands: PASS (Dec 27 2026, 03:35 UTC)
Tested commit **949639c** on claude/moving-lands-ye3pmu, against main 39bc31c and the first review's 5ecedb6. Nothing merged, no code changed.

## The first review's findings
| # | Finding | Result on 949639c |
|---|---|---|
| 1 | Standards check failed | **Closed.** `npm run standards` passes on a clean checkout |
| 2 | A tap changed the animal's looks | **Closed.** All 67 pictures compared open-eyed and closed-eyed, and nine moves looked at in the running game: same body, colors and parts throughout. Zip keeps his face, Leo his mane, Sal his shape |
| 3 | Hello card covered the speaker | **Closed.** All 57 tapped at four window sizes: no animal and no button is covered, and every card is on the screen |
| 4 | "Weather" card off the edge at 4:3 | **Closed.** Every card is inside at all four sizes |
| 5 | Cammie on the water, Hattie's shadow on a railing | **Closed.** Cammie stands on the grass, Hattie on the deck |
| 6 | Windmill and gears missing from two "All lands" pictures | **Closed.** Both are there |
| 7 | Tiny place labels on a phone | **Closed.** 1.5 times as big, about 11 px high, and none overlap |

8 (half-faded orchid) is in main's own painting. 9 (no size budget for the Godot game) is unchanged. Neither blocks the merge.

## New, all minor
- **a. Phone, after a real tap:** the tapped animal grows by 6%, so its hello card overlaps the edge of its own place card by up to 5 screen pixels in 10 of 57 places (one place by 1 to 2 px on a tablet). The words stay clear. `LandScene._place_hello` measures `covered_boxes`, which leaves out that growth (jungle_station.gd, `_on_highlight`). The new test calls `_on_place` directly, so it can't see this.
- **b. Fewer kinds of movement until the repaint:** the animals no longer wave or move their mouths. They hop, sway, nod, breathe and blink from one picture. This includes the Jungle's animals, which play painted moves on main today.
- **c. Motion comfort:** the README's log says rocking and bobbing were taken out in both engines because of motion sickness. The new sways and hops are short, start and end standing still, and stop in calm mode (checked), but try them on a real tablet.
- **d. Old text:** godot/test/README.md:9 still describes the removed mouth movements.
- **e.** Moss and Shelly don't blink. The author lists this.

## Checks run on 949639c
- Standards, typecheck, Biome, Knip, build and bundle budget pass. Vitest 1,549 of 1,549. GUT 57 of 57.
- The built web app is still byte for byte the same as main's.
- **Not run:** Playwright, because browser installs are switched off on this computer. No real tablet or phone was used.
- Real touches at 1280x800 and 844x390: Banana Grove opens, celebrates and records progress; both Jungle maps, arrows and "All lands" work; 57 of 57 hellos have the right words. A save made on main opens on the branch, and the other way round.
- Calm mode: animals and maps hold still and the hello still shows.
- The map shaders and motion files haven't changed since the first review, so its motion check (no jumps, no seams) still stands. It was not repeated.
- Frame time without a graphics card, two runs: trail 17.8 and 17.4 ms (main 18.3 and 16.9), treetops 14.5 and 14.6 ms (main 16.8 and 17.0).
- Web pack 50.8 MB (66.5 before, main 36.8). Whole Web build 90.8 MB against main's 76.7, so about 14 MB more to download.

## Merging
- main hasn't moved. 949639c sits directly on top of it, so it fast-forwards with no conflicts.
- The tip commit says [skip ci]. Push that commit itself. If a merge commit is made instead, it needs [skip ci] too.
- GitHub's run count is still 167, so the author's push started nothing.

---

# First review of the moving lands: FAIL, send back (Dec 27 2026, 01:10 UTC)
Branch claude/moving-lands-ye3pmu at 5ecedb6 against main 39bc31c. Nothing merged, no code changed.

## Must fix before merging
1. **The repo's own standards check fails.** godot/tools/README.md:8 doesn't list `time_jungle.gd.uid`. main passes; `npm run standards` on 5ecedb6 exits 1, though CLAUDE.md and the commit say it passes. Adding the name to that line fixes it (tried on a scratch copy, then undone). The pre-push hook and ci.yml both run it.
2. **A tap swaps the animal for a different-looking one.** godot/scripts/world/land_scene.gd:191 plays "welcome"; hover and focus also play greetings (jungle_station.gd, `_on_highlight`). Zip has no face in welcome_01. Leo loses his mane in welcome_03 to 06 and shrinks in 05. Sal becomes a different upright fish. Others change size or color more mildly. The pictures are byte copies of public/sprites, so this is older art, but the branch is what first shows it in the Godot game. Until the repaint lands: leave out the bad frames, or keep the idle pictures on a tap and do the greeting in code.
3. **The hello card covers the animal that is speaking.** land_scene.gd:103-104 pins it at the bottom middle, and `placement` (line 60) keeps room for the bar only. 1280x800: Leo's lower half, Frost's feet, the edge of Lumi. 844x390: Sal's lower half, the edges of Leo and Frost.

## Should fix in the same pass
4. **Rainy Wetlands, 4:3:** the "Weather" card runs 2 px off the left edge. `LandScene._layout` (land_scene.gd:163) never calls `keep_card_between`, which the Jungle uses. test_lands.gd:39 checks feet only, not cards.
5. **Cammie stands on top of the water** in Sunny Desert, with a shadow on it (stage 330,730 in world/land-maps.json; `NUDGE` at land_scene.gd:17 can move her onto the grass). Hattie's shadow in Rainy Wetlands falls across the tower railing.
6. **Two "All lands" pictures miss parts:** Storybook Town's windmill has no sails, Tinker Canyon has no gears (scripts/sprites/godot_land_thumbs.py:119 shrinks the bare plate).

## Minor, or already on main
7. On an 844x390 phone the place labels are about 7 px high (15 px at 0.49 scale, jungle_station.gd). Same on main's Jungle.
8. A half-faded pink orchid at the top of the treetops is in main's wide painting; the new fit shows more of it.
9. No size budget exists for the Godot game (scripts/check-bundle-budget.mjs covers the web app only).

## What passed
- GUT 53 of 53 (main 42 of 42). Vitest 1,549. Typecheck, Biome, Knip, build, bundle budget pass.
- Web app: the built site is byte for byte the same as main's, all 4,927 files. **Playwright was not run:** browser downloads are switched off on this computer. No file under e2e/ changed.
- All 14 lands and the treetops move. 48 frames at 1/12 s each: largest step at most 1.12 times the usual one, and the clock restart is no bigger than a normal step. No seams seen from the moving maps.
- 1280x800, 1024x768, 844x390, 1920x1080: every animal and button on screen, no label over another; only item 4 runs off.
- Real touches at 1280x800 and 844x390: all 57 animals answer with the right words, twice round; arrows, "All lands" and the Jungle card work; memory level (40 MB, textures 105 to 113 MB).
- A save made on main opens on the branch and the other way round. Banana Grove opens, celebrates a right answer and records progress, same as main. All four Jungle activities ran in the autoplay on both.
- Frame time without a graphics card, two runs: trail 13.2 and 15.9 ms on main, 16.6 and 15.9 here; treetops 12.7 and 13.5, then 14.1 and 14.1. No tablet was tested.
- Size: exported Web pack 36.8 to 66.5 MB, whole Web build 76.3 to 106.0 MB. Repo files +25.9 MB. No stray files: all 1,197 animal pictures match public/sprites.

## GitHub Actions
- ci.yml runs on every push to any branch, godot.yml on pushes that touch godot/. Both are active. GitHub skips them only when the LAST commit of the push says [skip ci]. 5ecedb6 does; the fix commit and any merge commit must too.
- No push has started a run since Nov 4 (167 runs in all), though main got pushes on Dec 25 without [skip ci]. Why is unknown (the setting can't be read from here), so keep the marker.
- Dependabot still runs in Actions every week, last on Dec 26 at 21:11 UTC, from .github/dependabot.yml on main. That goes against the no-Actions rule and is separate from this branch.
