"""
Measure per-frame body scale compensation across all 67 animals so animated poses
neither shrink nor enlarge relative to each animal's `idle_01.webp` baseline.

Outputs compact JSON `{ "<animal>": { "<frame_stem>": <scale> } }` with entries
only where `abs(comp - 1.0) >= 0.04` to `public/sprites/frame-scales.json` and
mirrors it byte-for-byte to `godot/assets/sprites/frame-scales.json`.
"""

import json
import math
from pathlib import Path
from PIL import Image

REPO = Path(__file__).resolve().parents[2]
SPRITES = REPO / "public" / "sprites"
SKIP_DIRS = {"jungle", "lands", "pieces"}
OUT_WEB = SPRITES / "frame-scales.json"
OUT_GODOT = REPO / "godot" / "assets" / "sprites" / "frame-scales.json"

MIN_SCALE = 0.78
MAX_SCALE = 1.38
EPSILON = 0.04


def measure_frame(path: Path) -> tuple[int, int]:
    im = Image.open(path).convert("RGBA")
    alpha = im.getchannel("A")
    # Count opaque body pixels (> 32 alpha) using histogram (fast in Pillow, zero deprecation warning)
    hist = alpha.histogram()
    area = sum(hist[33:])
    bb = im.getbbox()
    bh = (bb[3] - bb[1]) if bb else 1
    return area, max(1, bh)


def main() -> None:
    table: dict[str, dict[str, float]] = {}
    animal_count = 0
    entry_count = 0

    for d in sorted(SPRITES.iterdir()):
        if not d.is_dir() or d.name in SKIP_DIRS:
            continue
        idle = d / "idle_01.webp"
        if not idle.exists():
            continue
        animal_count += 1
        a0, h0 = measure_frame(idle)
        if a0 <= 0 or h0 <= 0:
            continue
        per_animal: dict[str, float] = {}
        for f in sorted(d.glob("*.webp")):
            if f.name == "idle_01.webp":
                continue
            a, bh = measure_frame(f)
            if a <= 0:
                continue
            area_ratio = math.sqrt(a / a0)
            height_ratio = bh / h0
            # Blend opaque body silhouette area (55%) and bounding-box height (45%)
            ratio = 0.55 * area_ratio + 0.45 * height_ratio
            comp = max(MIN_SCALE, min(MAX_SCALE, 1.0 / max(0.25, ratio)))
            if abs(comp - 1.0) >= EPSILON:
                per_animal[f.stem] = round(comp, 2)
        if per_animal:
            table[d.name] = per_animal
            entry_count += len(per_animal)

    payload = json.dumps(table, separators=(",", ":"), sort_keys=True) + "\n"
    OUT_WEB.write_text(payload, encoding="utf-8")
    if OUT_GODOT.parent.exists():
        OUT_GODOT.write_text(payload, encoding="utf-8")
    print(f"animals={animal_count} compensated_animals={len(table)} entries={entry_count} bytes={len(payload)}")


if __name__ == "__main__":
    main()
