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
from godot_land_pieces import DST, H, W, ellipse, lift, membrane, polygon
from godot_land_pieces import LANDS as PIECES
from PIL import Image
from scipy import ndimage as nd

FLOW_PX = 64.0  # the two flow channels hold -32..32 map px
PACE = 1.8  # seconds one slide takes; it has to divide the land's clock (5040 s)
LIGHT = 0.24  # how much the light on the water comes and goes
POND = 9.0  # still water slides this far instead: 10 px a second at the most, less near its banks
STRETCH = 0.5  # the slide may grow by this much for each px away from a bank; at 1 the ripples there smear


@dataclass
class Water:
    slide: float = 11.0  # how far running water slides each way, in map px: 2 x 11 px in PACE seconds is 12 px a second
    fall: float = 18.0  # and falling water
    green: float = 24.0  # greener than blue by this much is a plant, not water
    red: float = 10.0  # redder than blue by this much is ground, wood or a flower
    blue: float = 8.0  # and rock is the grey that is no bluer than this, unless it is as bright as foam
    foam: float = 165.0
    dry: list = field(default_factory=list)  # outlines that stay still, as painted
    lit: list = field(default_factory=list)  # outlines of water that the low sun paints gold: it flows from side to side
    pond: list = field(default_factory=list)  # outlines of still water in a land that also has a river
    calm: list = field(default_factory=list)  # outlines where water only breathes, and does not slide
    rain: bool = False  # painted streaks of rain hang in front of the water
    flakes: bool = False  # painted snowflakes hang over the water: real ones fall there, so these go
    wipe: tuple = ()  # x, y, radius: the last of a painted bubble that was lifted
    whole: bool = False  # nothing was cut out of this painting: all of it comes back


# The rainbow stands in front of the middle fall and the pool
RAINBOW = (
    (828, 560), (852, 505), (880, 471), (920, 425), (980, 381), (1033, 360), (1073, 353), (1090, 353), (1086, 442),
    (1027, 472), (993, 489), (957, 522), (922, 565), (907, 594), (845, 596),
)

# Rain rings with the drops still over them: they would be seen twice if they slid
RAIN_POND = ((440, 460), (520, 415), (740, 405), (760, 470), (840, 560), (790, 690), (520, 680), (440, 560))

# Between the banks, the pier and its posts
SUNLIT_LAKE = (
    (1170, 203), (1255, 199), (1275, 187), (1300, 180), (1400, 184), (1478, 198), (1440, 208), (1413, 219), (1440, 229),
    (1520, 240), (1518, 246), (1497, 245), (1494, 255), (1515, 262), (1500, 275), (1475, 287), (1446, 290), (1440, 270),
    (1414, 270), (1410, 296), (1368, 286), (1366, 252), (1340, 248), (1338, 266), (1318, 274), (1300, 270), (1291, 280),
    (1262, 291), (1240, 292), (1180, 305),
)
LILY_POND = ((100, 0), (800, 0), (800, 420), (100, 420))


def ring(x, y, r):
    return tuple((x + r * np.cos(a), y + r * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 24, endpoint=False))


# The small creatures of the reef, whose feelers are as pale as foam, and its painted bubbles
SWIMMERS = [
    ring(810, 698, 66), ring(1142, 502, 38), ring(1522, 172, 48), ring(560, 510, 19), ring(1006, 590, 18), ring(1192, 523, 20),
    ring(1203, 473, 14), ring(811, 763, 14), ring(570, 543, 9), ring(847, 780, 9),
]

LANDS = {
    **{name: Water() for name in ("space", "sky", "savanna")},
    "polar": Water(flakes=True),
    **{name: Water(slide=POND) for name in ("orchard", "desert")},
    "canopy": Water(whole=True),
    "jungle": Water(whole=True, pond=[LILY_POND]),
    "wetlands": Water(whole=True, rain=True, calm=[RAIN_POND], lit=[SUNLIT_LAKE]),
    "reef": Water(dry=SWIMMERS, wipe=((147, 98, 23), (792, 284, 11))),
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


def dots(paint):
    """Snowflakes over the water: small, pale and round, where a ripple is long."""
    light = paint.mean(-1)
    parts, _ = nd.label(light - nd.grey_opening(light, (13, 13)) > 24)
    out = np.zeros((H, W), bool)
    for n, at in enumerate(nd.find_objects(parts), 1):
        dot = parts[at] == n
        if max(dot.shape) <= 13 and max(dot.shape) <= 1.5 * min(dot.shape) + 1 and dot.mean() > 0.55:
            out[at] |= dot
    return nd.binary_dilation(out, iterations=2)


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

    if look.flakes:
        plate = membrane(plate, dots(plate) & old)
    for x, y, r in look.wipe:
        plate = membrane(plate, ellipse(x, y, r, r) > 0.5)

    dry = own_colour(plate, look)
    for outline in look.dry:
        dry |= polygon(outline) > 0.5
    if look.rain:
        dry |= streaks(plate)
    # a pool turns into the fall it runs over little by little
    share = nd.gaussian_filter(mask[..., 1], 7) / (nd.gaussian_filter(mask[..., :2].sum(-1), 7) + 1e-3)
    # further from what stands in a fall: its shadow would be drawn out with the water
    lit = np.logical_or.reduce([polygon(outline) > 0.5 for outline in look.lit] or [np.zeros((H, W), bool)])
    run[lit] = (-1.0, 0.0)
    dry &= ~lit
    if look.rain:
        dry |= lit & streaks(plate)
    wet = (old | lit) & ~nd.binary_dilation(dry, iterations=2) & ~(nd.binary_dilation(big_parts(dry, 60), iterations=6) & (share > 0.3))
    wet = big_parts(nd.binary_opening(wet), 60)
    soft = np.clip(nd.gaussian_filter(nd.binary_erosion(wet, border_value=1).astype(np.float32), 1.0) * 1.15, 0, 1) * wet
    out = np.dstack([soft * (1 - share), soft * share, np.zeros((H, W))]) * 255

    far = reach(wet, run, max(look.fall, look.slide / STRETCH))
    pace = np.full((H, W), look.slide, np.float32)
    for outline in look.pond:
        pace += (POND - pace) * nd.gaussian_filter(polygon(outline), 6)
    # falls may stretch as they speed up; still and running water may not
    size = np.minimum(far * (STRETCH + (1 - STRETCH) * share), pace * (1 - share) + look.fall * share)
    for outline in look.calm:
        size *= 1 - nd.gaussian_filter(polygon(outline), 6)
    v = run * size[..., None]
    wave1[..., 2] = np.round(half(v[..., 0]) / FLOW_PX * 255 + 128)
    wave2[..., 0] = np.round(half(v[..., 1]) / FLOW_PX * 255 + 128)

    data["u"]["flow"] = [PACE, 0.9, LIGHT, 0.12]
    for name, pixels in (("plate.webp", plate), ("mask.png", out), ("wave1.png", wave1), ("wave2.png", wave2)):
        save(folder / name, pixels)
    (folder / "land.json").write_text(json.dumps(data, separators=(",", ":")))
    print(land_id, f"{wet.mean():.1%} water, {(old & ~wet).mean():.1%} now dry")


if __name__ == "__main__":
    for one in sys.argv[1:] or LANDS:
        flow(one)
