# What the Nano Banana sheet method can and can't do (animals thread, Dec 26 2026, 22:36 UTC)
Tested on 6 pictures: Sunny (idle, umbrella twice), Atlas (idle, chest thump), Beaker (idle). A small sample; estimates are marked.
Results: page "All 67 animals moving", first group. Raw sheets: animation-pilot/nb/raw, loops and game-ready 12 fps sheets with JSON: animation-pilot/nb/out, code: animation-pilot/nb/code.

## Works
- 25 frames of one animal in ONE 2K picture (5 x 5 grid). Each cell is about 410 px, and the game's current sprites are 264 px.
- Looks stay steady inside a sheet. Fur colour differs from the sheet's middle by 0.4 to 1.1 (median) and 1.7 at most for Sunny and Atlas (CIELAB; under about 2 is hard to see). Beaker had one group of frames at 7.5, where the goggles are down and the hair tuft shrinks. The current game frames measured about 19 to 20.
- The animal keeps its place on the ground (4 to 11 px of 320).
- Real transparency, small props held in the hand, clear faces and poses. Reference = one existing sprite on white.
- One sheet can hold several short reactions instead of one long action, for example 5 reactions x 5 frames: watch, point, nod, try again, giggle. NOT tested yet; it should be the first test.

## Doesn't work, or needs care
- Step order is loose: some asked-for steps come back repeated, merged or out of order. Frames were picked and timed by hand for each loop.
- A big prop over the head made the body shrink in both umbrella sheets, and the shaft crossed the face. Keep props small, or draw the prop separately and add it in code.
- Counts are unreliable (Atlas has 4 acorns in most frames, not 3). Anything a child counts must be placed by the game, not painted.
- Alternating arms (chest thumps) come out nearly the same in each frame. Fast repeats are better done with 2 good frames and code.
- Pointing at a spot the child tapped can't be painted for every position. Paint 3 to 5 directions and let the game pick the nearest (idea, untested).
- Left and right sheets of the same animal were made separately, so start and end poses differ a little between activities. Ask for the same first and last frame in every sheet.
- Mouth shapes for speech: not tried.
- Saving: the browser capture used here gives 1568 px of the 2048. The saved prompt in Drive is over the connector's 10 MB limit. A direct download would be better for final art.

## Proven Dec 26: big props as their own layer
Sunny's umbrella is now one layer (painted canopy, pole drawn in code) over the painted body, so it opens, sways and closes smoothly with the pole unbroken from hand to canopy. Script: animation-pilot/nb/code/sunny_umbrella.py. Faces from other frames of the same sheet can be swapped onto one body because the heads line up within a pixel or so (frames under the open umbrella sat 5 to 7 pixels lower and had to be shifted).
