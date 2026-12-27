#!/usr/bin/env python3
"""Makes the water of the Godot lands move with the painting's own pixels, instead of streaks drawn by code.

The first cut smoothed the painted water away and drew bright dashes, a white line along every bank and
cloud-shaped foam over it. That covered thin stems, put white outlines round reeds and looked stuck on.
Now the painting stays as it is, and `land.gdshader` slides it along the stream, two copies melting into
each other, so every ripple, splash and reflection is the painter's own. This writes, for each land:

- `plate.webp`: the painted water, falls and splashes back where the first cut had smoothed them;
- `mask.png`: R moving water, G falling water. Anything in the water with a colour of its own (a stem,
  a bud, a pad, a rock, a post) is dry, however thin;
- `wave1.png` B and `wave2.png` R: how far each spot may slide, across and down. It never reaches past
  the water it is in, so nothing dry is ever smeared.

Run it after `godot_land_layers.py`. It does a land once: `land.json` then has `flow`. Needs numpy, Pillow, scipy.

    python3 scripts/sprites/godot_land_water.py [land ...]
"""

import json
import sys
from dataclasses import dataclass, field

import numpy as np
from godot_land_layers import big_parts, half, painting, read, save
from godot_land_pieces import DST, H, W, ellipse, lift, polygon
from godot_land_pieces import LANDS as PIECES
from PIL import Image
from scipy import ndimage as nd

FLOW_PX = 64.0  # the two flow channels hold -32..32 map px


@dataclass
class Water:
    slide: float = 6.0  # how far still or slow water slides each way, in map px
    fall: float = 18.0  # and falling water
    green: float = 24.0  # greener than blue by this much is a plant, not water
    red: float = 10.0  # redder than blue by this much is ground, wood or a flower
    blue: float = 8.0  # and rock is the grey that is no bluer than this, unless it is as bright as foam
    foam: float = 165.0
    dry: list = field(default_factory=list)  # outlines that stay still, as painted
    calm: list = field(default_factory=list)  # outlines where water only breathes, and does not slide
    rain: bool = False  # painted streaks of rain hang in front of the water
    whole: bool = False  # nothing was cut out of this painting: all of it comes back


# The rainbow stands in front of the middle fall and the pool
RAINBOW = (
    (828, 560), (852, 505), (880, 471), (920, 425), (980, 381), (1033, 360), (1073, 353), (1090, 353), (1086, 442),
    (1027, 472), (993, 489), (957, 522), (922, 565), (907, 594), (845, 596),
)

# Rain rings with the drops still over them: they would be seen twice if they slid
RAIN_POND = ((440, 460), (520, 415), (740, 405), (760, 470), (840, 560), (790, 690), (520, 680), (440, 560))

def ring(x, y, r):
    return tuple((x + r * np.cos(a), y + r * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 24, endpoint=False))


# The small creatures of the reef, whose feelers are as pale as foam, and its painted bubbles
SWIMMERS = [
    ring(810, 698, 66), ring(1142, 502, 38), ring(1522, 172, 48), ring(560, 510, 19), ring(1006, 590, 18), ring(1192, 523, 20),
    ring(1203, 473, 14), ring(811, 763, 14), ring(570, 543, 9), ring(847, 780, 9),
]

LANDS = {
    **{name: Water() for name in ("space", "sky", "polar", "orchard", "savanna", "desert")},
    **{name: Water(whole=True) for name in ("jungle", "canopy")},
    "wetlands": Water(whole=True, rain=True, calm=[RAIN_POND]),
    "reef": Water(dry=SWIMMERS),
    "waterfall": Water(whole=True, dry=[RAINBOW]),
}


def streams(wave1, wave2):
    """Which way the water runs, from the two waves the first cut made: they travel against their phase."""
    a, b = wave1 / 127.5 - 1, wave2 / 127.5 - 1
    run = np.zeros((H // 2, W // 2, 2), np.float32)
    for c in (a[..., 0] + 1j * a[..., 1], a[..., 2] + 1j * b[..., 0]):
        for axis in (0, 1):
            run[..., 1 - axis] -= np.imag(np.conj(c) * np.gradient(c, axis=axis))
    return big(unit(even(unit(even(run, 4)), 14)))


def even(a, reach):
    return np.stack([nd.gaussian_filter(a[..., k], reach) for k in range(a.shape[-1])], -1)


def unit(v):
    return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-6)


def big(a):
    return np.stack([np.asarray(Image.fromarray(a[..., k].astype(np.float32)).resize((W, H), Image.BILINEAR)) for k in range(a.shape[-1])], -1)


def own_colour(paint, look):
    """What stands in the water: stems, buds, pads, wood and rock, by their colour."""
    r, g, b = (paint[..., k] for k in range(3))
    seen = (g - b > look.green) | (r - b > look.red) | ((b - r < look.blue) & (paint.max(-1) < look.foam))
    return big_parts(seen, 5)


def streaks(paint):
    """Rain: thin, pale and steep, all falling the same way."""
    light = paint.mean(-1)
    thin = light - nd.grey_opening(light, (1, 7))
    out = np.zeros((H, W), bool)
    for lean in (0.12, 0.2, 0.28, 0.36, 0.44):
        line = np.zeros((19, 19), bool)
        ys = np.arange(19)
        line[ys, np.round(9 - (ys - 9) * lean).astype(int)] = True
        out |= nd.binary_opening(nd.binary_dilation(thin > 9, np.ones((1, 2))), line)
    return out


def reach(wet, run, far):
    """How far each spot can slide both ways along the stream and still be in the water."""
    ys, xs = np.nonzero(wet)
    out = np.zeros((H, W), np.float32)
    v = run[ys, xs]
    alive = np.ones(len(ys), bool)
    got = np.zeros(len(ys), np.float32)
    for step in range(1, int(far) + 3):
        for way in (1, -1):
            y = np.round(ys + v[:, 1] * step * way).astype(int)
            x = np.round(xs + v[:, 0] * step * way).astype(int)
            inside = (y >= 0) & (y < H) & (x >= 0) & (x < W)
            alive &= ~inside | wet[y.clip(0, H - 1), x.clip(0, W - 1)]
        got[alive] = step
    out[ys, xs] = np.clip(got - 2, 0, far)
    low = nd.minimum_filter(out, 3)
    return np.minimum(low, nd.gaussian_filter(low, 3))


def taken_out(land_id, paint):
    """Where a moving piece was lifted: the painting must not come back there, or it would be seen twice."""
    gone = np.zeros((H, W), bool)
    if land_id not in PIECES:
        return gone
    for outline in PIECES[land_id].clear:
        gone |= nd.binary_dilation(polygon(outline) > 0.3, iterations=5)
    for cut in PIECES[land_id].cuts:
        gone |= nd.binary_dilation(lift(paint, cut) > 0.05, iterations=cut.grow + 3)
        if cut.glow:
            gone |= ellipse(cut.x, cut.y, cut.glow + 3, cut.glow + 3)
    return gone


def flow(land_id):
    look, folder = LANDS[land_id], DST / land_id
    data = json.loads((folder / "land.json").read_text())
    if "flow" in data["u"]:
        print(land_id, "already moves with its own paint")
        return
    paint, plate = painting(land_id), read(folder / "plate.webp")
    mask, wave1, wave2 = (read(folder / n) for n in ("mask.png", "wave1.png", "wave2.png"))
    run = streams(wave1, wave2)

    old = mask[..., :2].max(-1) > 20
    back = nd.binary_dilation(old, iterations=14)
    back = (back | look.whole) & ~taken_out(land_id, paint)
    k = nd.gaussian_filter(back.astype(np.float32), 2.0)[..., None]
    plate = plate * (1 - k) + paint * k

    dry = own_colour(plate, look)
    for outline in look.dry:
        dry |= polygon(outline) > 0.5
    if look.rain:
        dry |= streaks(plate)
    # a pool turns into the fall it runs over little by little
    share = nd.gaussian_filter(mask[..., 1], 7) / (nd.gaussian_filter(mask[..., :2].sum(-1), 7) + 1e-3)
    # further from what stands in a fall: its shadow would be drawn out with the water
    wet = old & ~nd.binary_dilation(dry, iterations=2) & ~(nd.binary_dilation(big_parts(dry, 60), iterations=6) & (share > 0.3))
    wet = big_parts(nd.binary_opening(wet), 60)
    soft = np.clip(nd.gaussian_filter(nd.binary_erosion(wet, border_value=1).astype(np.float32), 1.0) * 1.15, 0, 1) * wet
    out = np.dstack([soft * (1 - share), soft * share, np.zeros((H, W))]) * 255

    far = reach(wet, run, look.fall)
    size = np.minimum(far, look.slide * (1 - share) + look.fall * share)
    for outline in look.calm:
        size *= 1 - nd.gaussian_filter(polygon(outline), 6)
    v = run * size[..., None]
    wave1[..., 2] = np.round(half(v[..., 0]) / FLOW_PX * 255 + 128)
    wave2[..., 0] = np.round(half(v[..., 1]) / FLOW_PX * 255 + 128)

    data["u"]["flow"] = [3.5, 0.9, 0.07, 0.12]
    for name, pixels in (("plate.webp", plate), ("mask.png", out), ("wave1.png", wave1), ("wave2.png", wave2)):
        save(folder / name, pixels)
    (folder / "land.json").write_text(json.dumps(data, separators=(",", ":")))
    print(land_id, f"{wet.mean():.1%} water, {(old & ~wet).mean():.1%} now dry")


if __name__ == "__main__":
    for one in sys.argv[1:] or LANDS:
        flow(one)
