"""Small shared sprites drawn in code, in the maps' soft storybook shading (no outside art)."""
import numpy as np, math
from PIL import Image, ImageDraw, ImageFilter, ImageChops
S = 6
def _c(w, h): return Image.new('RGBA', (w * S, h * S), (0, 0, 0, 0))
def _d(im, w, h): return im.resize((w, h), Image.LANCZOS)
def _pm(a):  # numpy rgba float -> image, colour kept under soft alpha
    return Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA')
def grid(w, h): y, x = np.mgrid[0:h, 0:w].astype(np.float32) + .5; return x, y

def puff(w=96, seed=1, light=(1, 1, 1), shade=(.70, .88, .93), soft=2.2, top=1.0, flat=False):
    """A round marshmallow puff: a cluster of soft balls, shaded underneath."""
    r = np.random.default_rng(seed); h = int(w * .8); x, y = grid(w, h); A = np.zeros((h, w), np.float32); L = np.zeros((h, w), np.float32) 
    balls = [(w * .5, h * .52, h * .33)] + [(w * (.5 + .30 * math.cos(a) * r.uniform(.8, 1.05)), h * (.55 + .20 * math.sin(a)), h * r.uniform(.17, .25)) for a in np.linspace(0, 2 * math.pi, 7)[:-1] + r.uniform(0, 1)]
    for bx, by, br in balls:
        d = np.hypot(x - bx, y - by); a = np.clip((br - d) / soft + .5, 0, 1); z = np.sqrt(np.clip(1 - (d / br) ** 2, 0, 1))
        l = np.clip(.62 + .42 * (by - y) / br + .18 * z, 0, 1); L = L * (1 - a) + l * a; A = 1 - (1 - A) * (1 - a)
    if flat: A *= np.clip((h * .80 - y) / (h * .16), 0, 1)
    col = np.array(shade)[None, None] * (1 - L[..., None]) + np.array(light)[None, None] * L[..., None]
    return _pm(np.dstack([col, A * top]))

def mist(w=128, col=(1, 1, 1), a=.55, seed=2):
    r = np.random.default_rng(seed); x, y = grid(w, w); A = np.zeros((w, w), np.float32)
    for _ in range(9):
        bx, by, br = w * r.uniform(.32, .68), w * r.uniform(.36, .64), w * r.uniform(.12, .2); A = 1 - (1 - A) * (1 - .42 * np.exp(-((x - bx) ** 2 + (y - by) ** 2) / (br * br)))
    e = np.clip(1 - np.hypot(x - w / 2, y - w / 2) / (w / 2), 0, 1); A *= np.minimum(1, e * 2.4)
    return _pm(np.dstack([np.ones((w, w, 3)) * np.array(col), A * a]))

def drop(w=14, col=(.93, .99, 1), rim=(.45, .78, .86)):
    h = int(w * 1.35); im = _c(w, h); d = ImageDraw.Draw(im); W, H = im.size; c = lambda q: tuple(int(v * 255) for v in q) + (255,)
    def shape(k, f): r = W * .36 * k; cx, cy = W / 2, H * .64; d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=f); d.polygon([(cx - r * .93, cy - r * .36), (cx + r * .93, cy - r * .36), (cx, H * .06 + (1 - k) * H * .3)], fill=f)
    shape(1.0, c(rim)); shape(.74, c(col)); return _d(im, w, h)

def glint(w=40, col=(1, 1, 1), core=.10):
    x, y = grid(w, w); x = (x - w / 2) / (w / 2); y = (y - w / 2) / (w / 2)
    q = np.sqrt(np.abs(x)) + np.sqrt(np.abs(y)); A = np.clip((.98 - q) * 7, 0, 1); r = np.hypot(x, y)
    A = np.clip(A + np.exp(-(r / core) ** 2) + .35 * np.exp(-(r / .32) ** 2), 0, 1) * np.clip((1 - r) * 4, 0, 1)
    return _pm(np.dstack([np.ones((w, w, 3)) * np.array(col), A]))

def orb(w=32, col=(1, .92, .55), hard=.25):
    x, y = grid(w, w); r = np.hypot(x - w / 2, y - w / 2) / (w / 2); A = np.clip(np.exp(-(r / hard) ** 2) + .45 * np.exp(-(r / .5) ** 2), 0, 1) * np.clip((1 - r) * 3, 0, 1)
    return _pm(np.dstack([np.ones((w, w, 3)) * np.array(col), A]))

def bubble(w=30, tint=(.75, .95, 1), rim=(.93, 1, 1)):
    x, y = grid(w, w); x = (x - w / 2) / (w / 2); y = (y - w / 2) / (w / 2); r = np.hypot(x, y); aa = 2 / w * 1.2
    ring = np.exp(-((r - .82) / .085) ** 2); body = np.clip((.88 - r) / aa, 0, 1) * (.14 + .22 * np.clip(r, 0, 1) ** 3)
    hi = np.exp(-(((x + .36) / .20) ** 2 + ((y + .40) / .14) ** 2)); lo = .55 * np.exp(-(((x - .38) / .14) ** 2 + ((y - .42) / .10) ** 2))
    A = np.clip(ring * .85 + body + hi + lo, 0, 1); k = np.clip(ring + hi + lo, 0, 1)[..., None]
    return _pm(np.dstack([np.array(tint) * (1 - k) + np.array(rim) * k, A]))

def flake(w=34, col=(1, 1, 1)):
    im = _c(w, w); d = ImageDraw.Draw(im); C = w * S / 2; f = tuple(int(v * 255) for v in col) + (255,); lw = int(w * S * .095)
    for k in range(6):
        a = k * math.pi / 3; ux, uy = math.cos(a), math.sin(a); R = C * .82; d.line([C, C, C + ux * R, C + uy * R], fill=f, width=lw)
        d.ellipse([C + ux * R - lw * .7, C + uy * R - lw * .7, C + ux * R + lw * .7, C + uy * R + lw * .7], fill=f)
        for s in (1, -1):
            b = a + s * .85; m = R * .58; q = R * .30; d.line([C + ux * m, C + uy * m, C + ux * m + math.cos(b) * q, C + uy * m + math.sin(b) * q], fill=f, width=int(lw * .8))
    return _d(im, w, w)

def _blob(size, shapes, ink, lw):
    """shapes: list of (kind, pts/box, fill). Draws ink outline under all, then fills."""
    im = _c(*size); d = ImageDraw.Draw(im)
    for k, g, f in shapes:
        if k == 'e': x0, y0, x1, y1 = [v * S for v in g]; d.ellipse([x0 - lw * S, y0 - lw * S, x1 + lw * S, y1 + lw * S], fill=ink)
        else: p = [(x * S, y * S) for x, y in g]; d.polygon(p, fill=ink); d.line(p + [p[0], p[1]], fill=ink, width=int(2 * lw * S), joint='curve')
    for k, g, f in shapes:
        if k == 'e': d.ellipse([v * S for v in g], fill=f)
        else: d.polygon([(x * S, y * S) for x, y in g], fill=f)
    return im, d

def dragonfly(body=(38, 168, 170, 255), light=(120, 224, 214, 255), ink=(18, 66, 74, 255)):
    """returns body picture and one wing-pair picture (wings flap on their own)."""
    sh = [('e', (30 + i * 6, 17.5 + i * .1, 39 + i * 6, 24.5 - i * .1), body if i % 2 else light) for i in range(6, -1, -1)] + [('e', (17, 13, 35, 29), body), ('e', (6, 10, 24, 28), body)]
    im, d = _blob((80, 42), sh, ink, 1.3); e = lambda b, f: d.ellipse([v * S for v in b], fill=f)
    for bx in (6.5, 14.5): e((bx, 12, bx + 9, 23), (255, 255, 255, 255)); e((bx + 1.6, 14, bx + 7.2, 22), (24, 40, 52, 255)); e((bx + 2.6, 15, bx + 5, 17.6), (255, 255, 255, 255))
    d.arc([12 * S, 19 * S, 18 * S, 26 * S], 20, 160, fill=ink, width=int(1.1 * S))
    w = _c(56, 40); dw = ImageDraw.Draw(w)
    for ang, L in ((-62, 34), (-28, 30)):
        t = Image.new('RGBA', w.size, (0, 0, 0, 0)); td = ImageDraw.Draw(t); td.ellipse([10 * S, 33 * S, (10 + L) * S, 43 * S - 2 * S], fill=ink); td.ellipse([11.2 * S, 34.2 * S, (10 + L - 1.2) * S, 39.8 * S], fill=(222, 250, 250, 225)); t = t.rotate(-ang, center=(10 * S, 37 * S), resample=Image.BICUBIC); w = Image.alpha_composite(w, t)
    return _d(im, 80, 42), _d(w, 56, 40)
