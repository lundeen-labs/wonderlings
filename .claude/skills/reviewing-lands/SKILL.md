---
name: reviewing-lands
description: Reviews a finished Wonderlings land or map in the Godot game and gives a PASS or FAIL with evidence. Covers its moving map, animals, place cards, taps, screen sizes, calm mode, speed and size. Use when a land, map, land page or land animation is done and needs an independent check before it merges.
---

# Reviewing a finished land

You judge, you don't fix. You must not have helped build it. Test one exact commit in its own worktree, against the
branch it will merge into, and write both ids in the verdict. The land files named here came with
`claude/moving-lands-ye3pmu`, so a branch without that work doesn't have them.

## 1. Run what the author says passes

```bash
git worktree add /tmp/review-<land> <commit> && cd /tmp/review-<land> && bash scripts/cloud/setup.sh
npm run verify                                         # run it here, on committed files: some checks skip files git doesn't know
bash godot/tools/verify.sh /tmp/shots-<land>           # compile check, tests, then every place and land
```

If one fails that the author reported as passing, that is the first finding.

## 2. Look at every size

```bash
for size in 1280x800 1024x768 844x390 1920x1080; do bash godot/tools/play.sh --only <land> --size $size --out /tmp/shots-<land>-$size; done
```

`--only map` is the Jungle. `play.sh` without `--only` also takes the "All lands" page. In each picture:

- every animal, place card and button is whole and on the screen, and no card covers an animal, a button or another card
- each animal stands on ground, not on water, a railing or air, and its shadow falls there too (`NUDGE` in
  `godot/scripts/world/land_scene.gd` moves one)
- moving parts are there (sails, gears, water, flags), also in the land's small picture on "All lands"
- place names can be read on the phone size
- it is the land Tyler approved, `docs/previews/baseline/lands/<land>.webp`: same landmarks, no new characters. Gaps already
  known are in `docs/product/moving-lands.md`

## 3. Watch it move

`play.sh --only <land> --movie` films 10 seconds of the land. Look at small parts, enlarged: faults that the whole picture
hides show there. For each moving piece (every kind of star, flag, sail, animal), lay moments side by side:

```bash
ffmpeg -i play.mp4 -vf "select='not(mod(n,20))',crop=100:100:590:300,scale=200:-1,tile=8x1" -frames:v 1 piece.png
```

- no jump, no seam, no tear where a moving piece meets the painting
- the painting under a piece (`godot/assets/lands/<land>/plate.webp`) holds nothing of it: in Starlit Space the tips of
  stars stayed behind when the stars turned, and an earlier review missed it
- the movement can start again unseen: every period in the land's data divides `CLOCK_WRAP` (`land_motion.gd`)
- nothing large sways or rocks for long

## 4. Touch it like a child

```bash
bash godot/tools/play.sh --only <land> --tap --out /tmp/taps-<land>     # and once with --size 844x390
```

It touches every animal twice the way a finger does, then tries calm mode, and reports a missing hello, a hello that covers
an animal or a card, and anything that still moves. Look at its pictures for the rest. For every animal:

- it answers with its own words, and answers again on a second tap
- during the whole reply it stays the same animal: face, colours, size, body. Look at each picture of the movement
- its hello card covers no animal and no button
- Calm mode and Reduce motion hold the map and the animals still, and the hello still shows (`--tap` tries only calm mode)

Then the way out: arrows, "All lands", back. If `godot/scripts/game.gd` changed, open a save made before the change,
and the new save in the old version. For anything else a finger can do, extend `play_places.gd`; calling the handler
yourself hides what a finger meets.

## 5. Weigh it

- Frame time on both commits, taking turns, at least twice (`godot/tools/time_jungle.gd` times the Jungle; time a land
  the same way). Without a graphics card only the difference means something.
- Export size on both: `bash scripts/cloud/setup.sh --web`, then `"$GODOT" --headless --path godot --export-release Web <folder>/index.html`.
- Files that shouldn't be there: `git diff --stat <base>...<commit>`.

## 6. Verdict

```
PASS or FAIL: <land>, <commit> against <base commit>
Must fix: 1. what you see, where (file:line if known), which size, how to see it again
Should fix: ...
Minor, or already on the base: ...
What passed: the numbers, not "works"
Not checked: a real tablet, and anything else you couldn't do
```

FAIL if a check fails, an animal changes its looks, something covers what a child must see or touch, a save is lost, or
a picture looks wrong. One you can see is enough. On a second review, answer each earlier finding first, then look for new ones.
