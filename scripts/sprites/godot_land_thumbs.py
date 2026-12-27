#!/usr/bin/env python3
"""Small pictures of the 14 lands for the Godot game's "All lands" page.

Shrinks each land's still painting (godot/assets/lands/<id>/plate.webp) to 384 x 214 and writes
thumb.webp beside it, so the page never loads 14 full-size paintings. Run it after a plate changes:

    python3 scripts/sprites/godot_land_thumbs.py
"""

from pathlib import Path

from PIL import Image

LANDS = Path(__file__).resolve().parents[2] / "godot" / "assets" / "lands"
SIZE = (384, 214)

for plate in sorted(LANDS.glob("*/plate.webp")):
    out = plate.with_name("thumb.webp")
    Image.open(plate).convert("RGB").resize(SIZE, Image.LANCZOS).save(out, "WEBP", quality=86, method=6)
    print(f"{plate.parent.name}: {out.stat().st_size} bytes")
