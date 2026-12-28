# Making the game files smaller (measured 05:30 UTC Dec 27, on Beaker, Rhythm and Sage)
Today, picture quality 80: a movement is 1.1 to 2.3 MB, an animal's resting set about 3.3 MB, all 67 animals about 2.9 GB.
1. Movements: quality 70, edge data (alpha) quality 60, alpha cleaned (below 16 to 0, above 239 to 255): 1.67 to 1.17 MB (Beaker tap), 1.66 to 1.22 MB (Sage tap). Beaker at 80, 70, 60 and 50 side by side: no difference I could see at 560 px.
2. Talking: only the mouth patch over the resting picture: 0.73 to 0.10 MB (Beaker), 0.92 to 0.13 (Rhythm), 1.18 to 0.46 (Sage). Blink and looks the same way (eyes only, not measured).
3. Breathing: flow.py bends one picture, so Godot can bend the same picture itself with a shader: about 1.4 MB and 50 MB of memory less per animal. Not built or tried yet.
4. Together, estimate: about 1.8 GB for all 67, about 130 MB for a land of average size, if each land is its own download.
5. No sheet over 4096 px: welcome (5112) and idle (12220) must be split when the game files are written.
6. Memory: one movement is 45 to 75 MB open as plain pictures, about a quarter of that with tablet texture compression (ETC2/ASTC, not tried). Load only the animal on screen and the movements its activity uses.
Keep moves/ at quality 80 as the master. Apply this only in the export for the game.
