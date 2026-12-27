"""Animated WebP previews of every animation, for docs/product/chibi-animation-spec.md (npm run docs:chibi).

Animals: each packed sequence becomes docs/product/previews/<animal>/<name>.webp, timed like the app plays it:
  idle.webp       the idle routine (routine_NN), over the spec's idle_routine length_s
  signature.webp  the signature action (signature_NN), over the spec's signature_action length_s
  breathing.webp  the breathing idle (idle_NN), 2 s a loop (IDLE_LOOP_MS)
  talk.webp       the six lip-sync mouths in turn
  blink.webp      the resting frame, then the blink
  <state>.webp    every other state over its STATE_DURATION_MS (game/characters/types.ts)

Lands: each ambient loop in chibi-spec.json becomes docs/product/previews/land-<land>/<loop>.webp. The honest, cheap
approach: the app animates a land today with one shader (game/environment/LivingPainting.tsx: water ripples and
glints where the motion mask is red, leaves sway where it is green, sun rays and pollen over everything). This file runs
that same shader on the packed map and mask (public/sprites/lands/<land>/, the Jungle's journey map), at the painting's
own pixel size so the motion is as large as in the app, and crops each loop to where it lives: a water loop to the
wettest part of the mask, a sway loop to the leafiest, a drift or light loop to the middle. A loop the shader does not
draw yet (cloud drift, turning gears, an aurora) is shown as the whole map with today's motion, and previews/index.json
records which method each preview used, so nobody mistakes it for the finished loop.

Usage:
  python scripts/sprites/preview.py animals                  # every animal folder in public/sprites
  python scripts/sprites/preview.py animals beaker rhythm --src E:/tmp/sprites-chibi/_packed
  python scripts/sprites/preview.py lands                    # every packed land map
  python scripts/sprites/preview.py lands reef --src public/sprites
then `npm run docs:chibi` puts them in the spec.
"""

import argparse
import json
import math
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
import chibi  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
SPRITES = ROOT / "public" / "sprites"
DOCS = ROOT / "docs" / "product" / "previews"
ANIMAL_PX = 200  # preview size (the packed frames are 264 px)
LAND_W, LAND_H = 400, 225  # the crop a land loop is shown in, in painting pixels
LAND_FPS = 8
LAND_SECONDS = 2.5
STILL_T = 14.0  # LivingPainting's pleasant starting phase


def _ts_numbers(path: Path, name: str) -> dict[str, int]:
    """`name: Record<...> = { welcome: 2000, ... }` from a TypeScript file, as a dict."""
    text = path.read_text(encoding="utf-8")
    block = text[text.index(name):]
    block = block[block.index("{") + 1:block.index("}")]
    return {k: int(v) for k, v in re.findall(r"(\w+):\s*(\d+)", block)}


STATE_MS = _ts_numbers(ROOT / "game" / "characters" / "types.ts", "STATE_DURATION_MS")  # welcome: 2000, ...
IDLE_LOOP_MS = 2000
GESTURE_MS = 2000
BLINK_MS = 180
MOUTHS = ("A", "B", "C", "D", "E", "F")


# ---- Animals ---------------------------------------------------------------------------------------------------------

def _frames(folder: Path, seq: str) -> list[Path]:
    return sorted(folder.glob(f"{seq}_[0-9][0-9].webp"))


def save_animation(frames: list[Image.Image], durations: list[int], out: Path, quality: int = 80) -> Path:
    """An endlessly looping animated WebP."""
    out.parent.mkdir(parents=True, exist_ok=True)
    frames[0].save(out, "WEBP", save_all=True, append_images=frames[1:], duration=durations, loop=0, quality=quality,
                   method=6, minimize_size=True)
    return out


def _load(p: Path, px: int) -> Image.Image:
    return Image.open(p).convert("RGBA").resize((px, px), Image.LANCZOS)


def animal_previews(animal: str, src: Path = SPRITES, dest: Path = DOCS, px: int = ANIMAL_PX) -> list[Path]:
    """Every sequence packed in <src>/<animal>/ as a preview in <dest>/<animal>/. Returns the files written."""
    folder = src / animal
    spec = chibi.ANIMALS.get(animal)
    made = []
    plays = {"routine": ("idle", spec["idle_routine"]["length_s"] * 1000 if spec else 3000),
             "signature": ("signature", spec["signature_action"]["length_s"] * 1000 if spec else 4000),
             "idle": ("breathing", IDLE_LOOP_MS), "gesture": ("gesture", GESTURE_MS)}
    seqs = sorted({p.stem.rsplit("_", 1)[0] for p in folder.glob("*_[0-9][0-9].webp")})
    for seq in seqs:
        files = _frames(folder, seq)
        if seq == "blink":
            rest = _frames(folder, "idle")[:1]
            if not rest:
                continue
            made.append(save_animation([_load(rest[0], px), _load(files[0], px)], [1400, BLINK_MS], dest / animal / "blink.webp"))
            continue
        name, total = plays.get(seq, (seq, STATE_MS.get(seq, 2000)))
        each = max(40, round(total / len(files)))
        made.append(save_animation([_load(f, px) for f in files], [each] * len(files), dest / animal / f"{name}.webp"))
    mouths = [folder / f"mouth_{m}.webp" for m in MOUTHS]
    if all(m.exists() for m in mouths):
        made.append(save_animation([_load(m, px) for m in mouths], [120] * len(mouths), dest / animal / "talk.webp"))
    return made


# ---- Lands: LivingPainting's shader, in numpy ------------------------------------------------------------------------

def _smooth(e0: float, e1: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _hash(cx: np.ndarray, cy: np.ndarray) -> np.ndarray:
    v = np.sin(cx * 127.1 + cy * 311.7) * 43758.5453
    return v - np.floor(v)


def _motes(px: np.ndarray, py: np.ndarray, cell: float, speed: float, t: float) -> np.ndarray:
    qx, qy = px / cell, py / cell + t * speed
    qx = qx + np.sin(qy * 0.7 + t * 0.3) * 0.3
    cx, cy = np.floor(qx), np.floor(qy)
    fx, fy = qx - cx, qy - cy
    h = _hash(cx, cy)
    ox = _hash(cx + 3.1, cy + 3.1) * 0.6 + 0.2
    oy = _hash(cx + 7.7, cy + 7.7) * 0.6 + 0.2
    d = np.hypot(fx - ox, fy - oy)
    tw = 0.55 + 0.45 * np.sin(t * 2.3 + h * 50.0)
    return np.where(h < 0.8, 0.0, (_smooth(0.08, 0.0, d) + _smooth(0.3, 0.0, d) * 0.25) * tw)


def _sample(img: np.ndarray, x: np.ndarray, y: np.ndarray) -> np.ndarray:
    """Bilinear lookup of img (h, w, 3) at float pixel coordinates."""
    h, w = img.shape[:2]
    x = np.clip(x, 0, w - 1.001)
    y = np.clip(y, 0, h - 1.001)
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = (x - x0)[..., None], (y - y0)[..., None]
    a, b = img[y0, x0], img[y0, x0 + 1]
    c, d = img[y0 + 1, x0], img[y0 + 1, x0 + 1]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


def living_frame(paint: np.ndarray, mask: np.ndarray, box: tuple[int, int, int, int], t: float) -> np.ndarray:
    """One frame of LivingPainting's shader for the crop `box` (x0, y0, w, h) of a painting shown whole: paint (H, W, 3)
    0-1, mask (H, W, 2) 0-1 (red water, green leaves). Returns the crop's colours (h, w, 3) 0-1."""
    H, W = paint.shape[:2]
    x0, y0, w, h = box
    ys, xs = np.mgrid[y0:y0 + h, x0:x0 + w].astype(np.float64)
    u, v = (xs + 0.5) / W, (ys + 0.5) / H
    aspect = W / H
    p_x, p_y = u * aspect, v
    m_r, m_g = mask[y0:y0 + h, x0:x0 + w, 0], mask[y0:y0 + h, x0:x0 + w, 1]
    rx = np.sin(p_y * 70.0 + t * 1.6) + np.sin((p_x + p_y) * 41.0 - t * 1.1)
    ry = np.cos(p_x * 63.0 - t * 1.3) + np.sin(p_y * 37.0 + t * 0.9)
    off_x = rx * m_r * 0.0009
    off_y = ry * m_r * 0.0009 * aspect
    sway = np.sin(t * 1.1 + p_x * 7.0 + p_y * 3.0) * 0.65 + np.sin(t * 0.63 + p_x * 19.0) * 0.35
    off_x = off_x + sway * m_g * 0.0016
    col = _sample(paint, (u + off_x) * W - 0.5, (v + off_y) * H - 0.5)
    g = np.sin(p_x * 52.0 + t * 1.3) * np.sin(p_y * 71.0 - t * 1.0) + np.sin((p_x * 0.7 + p_y) * 39.0 + t * 0.8) * 0.6
    col = col + np.array([1.0, 1.0, 0.92]) * (_smooth(1.2, 1.55, g) * m_r * 0.32)[..., None]
    # Sun rays and pollen are in screen space: the crop is treated as the screen.
    sx, sy = (xs - x0) / h, (ys - y0) / h
    across = sx * 0.85 - sy * 0.53
    rays = (0.5 + 0.5 * np.sin(across * 9.0 + t * 0.12 + np.sin(across * 2.7 + t * 0.07) * 2.0)) ** 5
    reach = np.exp(-(sx * 0.53 + sy * 0.85) * 1.25)
    sun = np.array([1.0, 0.9, 0.62]) * (rays * reach * (0.13 + 0.03 * math.sin(t * 0.5)))[..., None]
    col = 1.0 - (1.0 - col) * (1.0 - sun)
    spx, spy = xs - x0, ys - y0
    mo = _motes(spx, spy, h * 0.075, 0.22, t) * 0.5 + _motes(spx + 37.0, spy + 37.0, h * 0.12, 0.14, t) * 0.38
    col = col + np.array([1.0, 0.95, 0.72]) * mo[..., None]
    return np.clip(col, 0.0, 1.0)


# Which part of the painting a loop lives in, by the words of its name and motion (first match wins).
KINDS = [
    ("whole", r"cloud|nebula|island bob|planet|balloon|windmill|gear|comet|aurora|rain\b|snowfall|falling snow"),
    ("water", r"ripple|river|pool|pond|water|current|surface|floe|lapping|caustic|spring|waterhole|rapids"),
    ("sway", r"sway|grass|kelp|reed|pine|palm|frond|vine|crown|flag|bunting|anemone|flower head|fern|sagebrush|tent|tassel|fruit|lollipop"),
    ("drift", r"drift|falling|petal|pollen|mote|dust|plankton|fluff|bubble|bug|bee|butterfl|dragonfl|sparkle|glitter|stardust|blossom|page|puff|steam|breath"),
    ("light", r"ray|glow|twinkle|glint|shimmer|light|lamp|sun|mist|breathing"),
]


def loop_kind(loop: dict) -> str:
    text = f"{loop['name']} {loop.get('motion', '')}".lower().replace("_", " ")
    for kind, pattern in KINDS:
        if re.search(pattern, loop["name"].lower().replace("_", " ")):
            return kind
    for kind, pattern in KINDS:
        if re.search(pattern, text):
            return kind
    return "whole"


def _overlap(a: tuple[int, int, int, int], b: tuple[int, int, int, int]) -> float:
    """The share of box a that box b covers."""
    w = max(0, min(a[0] + a[2], b[0] + b[2]) - max(a[0], b[0]))
    h = max(0, min(a[1] + a[3], b[1] + b[3]) - max(a[1], b[1]))
    return w * h / (a[2] * a[3])


def crop_box(mask: np.ndarray, kind: str, taken: list[tuple[int, int, int, int]] = (), w: int = LAND_W, h: int = LAND_H) -> tuple[int, int, int, int]:
    """The crop a loop is shown in: where the most water (red) or leaves (green) is for those kinds, else as near the
    middle as possible; a crop mostly covered by one an earlier loop took is passed over, so loops show different parts."""
    H, W = mask.shape[:2]
    w, h = min(w, W), min(h, H)
    step = 8
    ys, xs = np.mgrid[0:H - h + 1:step, 0:W - w + 1:step]
    if kind in ("water", "sway"):
        ch = mask[..., 0 if kind == "water" else 1]
        integral = np.pad(ch.cumsum(0).cumsum(1), ((1, 0), (1, 0)))  # sum over any window from an integral image
        score = integral[ys + h, xs + w] - integral[ys, xs + w] - integral[ys + h, xs] + integral[ys, xs]
    else:
        score = -np.hypot(xs + w / 2 - W / 2, ys + h / 2 - H / 2)
    for k in np.argsort(-score, axis=None):
        box = (int(xs.flat[k]), int(ys.flat[k]), w, h)
        if all(_overlap(box, t) < 0.35 for t in taken):
            return box
    return (W - w) // 2, (H - h) // 2, w, h


def land_sources(land: str, src: Path = SPRITES) -> tuple[Path, Path]:
    if land == "jungle":
        return src / "jungle" / "map_landscape_wide.webp", src / "jungle" / "mask_map_landscape.webp"
    return src / "lands" / land / "map.webp", src / "lands" / land / "mask_map.webp"


def land_previews(land: str, src: Path = SPRITES, dest: Path = DOCS, seconds: float = LAND_SECONDS, fps: int = LAND_FPS) -> list[dict]:
    """Every ambient loop of a land as a preview in <dest>/land-<land>/<loop>.webp. Returns index rows."""
    paint_p, mask_p = land_sources(land, src)
    if not paint_p.exists() or not mask_p.exists():
        return []
    pim = Image.open(paint_p).convert("RGB")
    paint = np.asarray(pim, dtype=np.float32) / 255.0
    mask = np.asarray(Image.open(mask_p).convert("RGB").resize(pim.size, Image.BILINEAR), dtype=np.float32)[..., :2] / 255.0
    rows = []
    taken: list[tuple[int, int, int, int]] = []
    n = max(2, round(seconds * fps))
    for loop in chibi.LANDS[land]["ambient_loops"]:
        kind = loop_kind(loop)
        if kind == "whole":  # the whole map, shown at preview width (motion shrinks with it)
            scale = LAND_W * 1.5 / pim.width
            small = pim.resize((round(pim.width * scale), round(pim.height * scale)), Image.LANCZOS)
            sp = np.asarray(small, dtype=np.float64) / 255.0
            sm = np.asarray(Image.open(mask_p).convert("RGB").resize(small.size, Image.BILINEAR), dtype=np.float64)[..., :2] / 255.0
            box, source, smask = (0, 0, small.width, small.height), sp, sm
        else:
            box, source, smask = crop_box(mask, kind, taken), paint, mask
            taken.append(box)
        frames = [Image.fromarray((living_frame(source, smask, box, STILL_T + i / fps) * 255).astype(np.uint8))
                  for i in range(n)]
        out = dest / f"land-{land}" / f"{chibi.loop_key(loop['name'])}.webp"
        save_animation(frames, [round(1000 / fps)] * n, out, quality=60)
        rows.append({"file": str(out.relative_to(dest)).replace("\\", "/"), "loop": loop["name"], "method": f"living-painting:{kind}",
                     "box": list(box), "source": paint_p.name})
    return rows


def write_index(dest: Path, rows: list[dict]) -> None:
    """previews/index.json: how each land preview was made (merged with what is there)."""
    p = dest / "index.json"
    old = json.loads(p.read_text(encoding="utf-8")) if p.exists() else {}
    old.update({r["file"]: {k: v for k, v in r.items() if k != "file"} for r in rows})
    dest.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(dict(sorted(old.items())), indent=1) + "\n", encoding="utf-8")


def main(argv: list[str] | None = None) -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("what", choices=["animals", "lands"])
    ap.add_argument("ids", nargs="*")
    ap.add_argument("--src", default=str(SPRITES), help="the packed sprites (public/sprites, or a review copy)")
    ap.add_argument("--dest", default=str(DOCS))
    a = ap.parse_args(argv)
    src, dest = Path(a.src), Path(a.dest)
    if a.what == "animals":
        ids = a.ids or sorted(d.name for d in src.iterdir() if d.is_dir() and d.name in chibi.ANIMALS)
        for animal in ids:
            made = animal_previews(animal, src, dest)
            print(f"{animal}: {len(made)} previews")
    else:
        rows = []
        for land in a.ids or list(chibi.LANDS):
            got = land_previews(land, src, dest)
            print(f"{land}: {len(got)} loop previews" if got else f"{land}: no packed map yet")
            rows += got
        write_index(dest, rows)


if __name__ == "__main__":
    main()
