"""Land kit: turns one painted land map into moving layers (Wonderlings).
For each land: a colour ID map (which pixels are water, falls, plants, sky ...) + a clean plate -> small data textures
that one shader animates. Same data drives the review page (WebGL2) and Godot 4.
Textures (all 8-bit RGB, no alpha so no importer changes them):
  plate  1664x928  the painting, with the moving pieces taken out
  mask   1664x928  R water surface, G falling water, B distance to the bank (0..32 px)
  wave1   832x464  complex flow wave 1 (R real, G imaginary), B wave 2 real
  wave2   832x464  R wave 2 imaginary, G glow mask, B clip mask (sky or water, for pieces)
  sway    832x464  RG sway vector (+-SWAY px, 128 = still), B phase
The flow wave is an oriented line integral (motion without movement): showing Re(C * exp(i w t)) makes streaks run along
the drawn water course for ever, with no cross-fade and no seam."""
import numpy as np, json, os
from PIL import Image, ImageDraw
from scipy import ndimage as nd
import cv2
W, H = 1664, 928
SWAY = 14.0
UP = '/home/user/up'

def load(p, size=(W, H)):
    im = Image.open(p).convert('RGB')
    if im.size != size: im = im.resize(size, Image.LANCZOS)
    return np.asarray(im).astype(np.float32) / 255

def ids(p):
    """Soft class masks from a flat colour ID map."""
    a = load(p); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx, mn = a.max(-1), a.min(-1)
    sat = mx - mn
    d = {}
    def near(c):
        c = np.array(c, np.float32); return np.clip(1.25 - np.linalg.norm(a - c, axis=-1) * 1.5, 0, 1)
    for k, c in dict(blue=(0,0,1), red=(1,0,0), green=(0,1,0), white=(1,1,1), yellow=(1,1,0), magenta=(1,0,1), cyan=(0,1,1), black=(0,0,0)).items(): d[k] = near(c)
    return d

def half(a): return cv2.resize(a.astype(np.float32), (W // 2, H // 2), interpolation=cv2.INTER_AREA)
def full(a): return cv2.resize(a.astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)

def direction(strokes, radials=()):
    """Direction field (half-res) from hand-drawn strokes [(pts, radius)] and radial sources [(x,y,r)]."""
    h, w = H // 2, W // 2
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); X, Y = xx * 2, yy * 2
    num = np.zeros((h, w, 2), np.float32); den = np.full((h, w), 1e-9, np.float32)
    for pts, rad in strokes:
        pts = [np.array(p, np.float32) for p in pts]
        for a, b in zip(pts[:-1], pts[1:]):
            d = b - a; L = float(np.hypot(*d)) + 1e-6; u = d / L
            s = np.clip((X - a[0]) * u[0] + (Y - a[1]) * u[1], 0, L)
            dist = np.hypot(X - a[0] - s * u[0], Y - a[1] - s * u[1])
            k = np.exp(-(dist / rad) ** 2) + 1e-4 / (1 + (dist / rad) ** 4)
            num += k[..., None] * u; den += k
    for x, y, r in radials:
        dx, dy = X - x, (Y - y) * 1.6; q = np.hypot(dx, dy) + 1e-3; k = 3 * np.exp(-(q / r) ** 4)
        num += k[..., None] * np.stack([dx / q, dy / q], -1); den += k
    v = num / den[..., None]; v = cv2.GaussianBlur(v, (0, 0), 3)
    return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-6)

def wave(D, lam, width, seed, reach=1.4):
    """Complex oriented wave along field D. lam: wavelength map or number (full px); width: streak half-width (half-res px)."""
    h, w = D.shape[:2]; rng = np.random.default_rng(seed)
    n = nd.gaussian_filter(rng.standard_normal((h, w)), width).astype(np.float32); n /= n.std()
    lam = np.broadcast_to(np.asarray(lam, np.float32) / 2, (h, w)).astype(np.float32)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    Lmax = float(lam.max()) * reach; step = 1.0
    C = n.astype(np.complex64)
    for sgn in (1, -1):
        px, py = xx.copy(), yy.copy(); ph = np.zeros((h, w), np.float32); 
        for i in range(int(Lmax / step)):
            dx = cv2.remap(D[..., 0], px, py, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); dy = cv2.remap(D[..., 1], px, py, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            l = cv2.remap(lam, px, py, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            px += sgn * step * dx; py += sgn * step * dy; ph += step * 2 * np.pi / l
            win = np.clip(np.cos(np.clip(ph / (2 * np.pi * reach), 0, 1) * np.pi / 2), 0, 1) ** 2
            C += win * cv2.remap(n, px, py, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT) * np.exp(1j * sgn * ph)
    p = nd.gaussian_filter(np.abs(C) ** 2, 26); C = C / np.sqrt(p + 1e-6)
    m = np.abs(C); C = C / np.maximum(m, 1e-6) * np.tanh(m * .75)     # keeps |C| < 1
    return C

def sway(green, anchors=(), blobs=(), flags=(), rustle=None, steams=(), extra=None):
    """Displacement field, half-res. V in map px, P phase 0..1, Fm = 1 where the quick clock runs.
    anchors (x,y,r,deg): plants rock about (x,y). blobs (x,y,rx,ry,dx,dy[,fast]): floating things drift as one.
    flags (x0,y0,x1,y1,h,amp): cloth from pole (x0,y0) to tip (x1,y1), h thick; the wave runs to the tip.
    steams (x0,y0,x1,y1,w,amp): smoke column from its foot to its top. rustle (mask, px)."""
    h, w = H // 2, W // 2; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); X, Y = xx * 2, yy * 2
    V = np.zeros((h, w, 2), np.float32); rng = np.random.default_rng(3)
    n = nd.gaussian_filter(np.random.default_rng(5).standard_normal((h, w)), 11).astype(np.float32); n = np.clip(n / n.std() * .16 + .5, 0, 1); P = n.copy(); F = np.zeros((h, w), np.float32)
    g = half(green) if green is not None else np.zeros((h, w), np.float32)
    if rustle is not None: V[..., 0] = half(rustle[0]) * rustle[1]; V[..., 1] = V[..., 0] * .25
    if len(anchors):
        A = np.array([a[:4] for a in anchors], np.float32); q = np.stack([np.hypot(X - a[0], Y - a[1]) / a[2] for a in A]); i = q.argmin(0); near = q.min(0)
        ax, ay, r, dg = (A[i, k] for k in range(4)); rx, ry = X - ax, Y - ay; d = np.hypot(rx, ry) + 1e-3
        am = np.deg2rad(dg) * np.minimum(1, 1.2 * r / d) * np.clip(d / r, 0, 1) ** .3
        ph = rng.random(len(A)); ang = np.arctan2(ry, rx); PA = np.clip(ph[i] * .7 + .15 + .10 * np.sin(ang * 3 + ph[i] * 9), 0, .99).astype(np.float32)
        m = np.clip(g * 1.3, 0, 1) * np.clip((1.3 - near) * 5, 0, 1); 
        V = V * (1 - m[..., None]) + np.stack([-ry * am, rx * am], -1) * m[..., None]; P = np.where(m > .05, PA, P)
    V = cv2.GaussianBlur(V, (0, 0), 2.2); P = nd.gaussian_filter(P, 2)
    def put(m, vx, vy, ph, fast):
        nonlocal V, P, F
        V = V * (1 - m[..., None]) + np.stack([vx * m, vy * m], -1); on = m > .02; P = np.where(on, np.clip(ph, 0, .99), P); F = np.where(on, fast, F)
    for t in blobs:
        x, y, a, b, dx, dy = t[:6]; q = np.hypot((X - x) / a, (Y - y) / b); m = np.clip((1.45 - q) / .45, 0, 1); m = m * m * (3 - 2 * m); put(m, dx, dy, t[7] if len(t) > 7 else rng.random() * .9, float(t[6]) if len(t) > 6 else 0.)
    def strip(t, fast, along):
        x0, y0, x1, y1, th, amp = t[:6]; L = np.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / L, (y1 - y0) / L; s = ((X - x0) * ux + (Y - y0) * uy) / L; o = np.abs(-(X - x0) * uy + (Y - y0) * ux)
        m = np.clip((th * .5 + 9 - o) / 9, 0, 1) * np.clip(s * L / 5, 0, 1) * np.clip((1.18 - s) / .16, 0, 1); k = np.clip(s, 0, 1) ** .7 * amp; put(m, -uy * k, ux * k, np.clip(s, 0, 1) * along, fast)
    for t in flags: strip(t, 1., t[6] if len(t) > 6 else .85)
    for t in steams: strip(t, 1., t[6] if len(t) > 6 else .95)
    if extra is not None: put(*extra)
    # where two clocks or two phases meet, the motion rests, so nothing tears there
    J = ((nd.maximum_filter(P, 3) - nd.minimum_filter(P, 3)) > .10) | ((nd.maximum_filter(F, 3) - nd.minimum_filter(F, 3)) > .5)
    k = np.clip((nd.distance_transform_edt(~J) - 1.5) / 6, 0, 1); V *= (k * k * (3 - 2 * k))[..., None]
    q = np.hypot(V[..., 0], V[..., 1]); f = np.minimum(1, (SWAY - .2) / np.maximum(q, 1e-6)); V *= f[..., None]
    return V, P * .49 + F * .5

def calm(rgb, m, sigma=16, hi=None):
    """Local calm water: masked blur of the painting's own water colours, brightest lines left out."""
    lum = rgb.mean(-1); w = (m > .6).astype(np.float32)
    loc = nd.gaussian_filter(lum * w, 14) / (nd.gaussian_filter(w, 14) + 1e-4)
    w2 = w * (lum < loc + .06)
    out = np.stack([nd.gaussian_filter(rgb[..., c] * w2, sigma) / (nd.gaussian_filter(w2, sigma) + 1e-4) for c in range(3)], -1)
    return out

def feather(plate, base, m, grow=3, soft=1.5):
    a = nd.gaussian_filter(nd.binary_dilation(m > .25, iterations=grow).astype(np.float32), soft)[..., None]
    return base * (1 - a) + plate * a

def match(src, ref, m, ring=14):
    """Shift the repainted picture's colour to the painting's, measured in a ring just outside the mask."""
    r = nd.binary_dilation(m > .3, iterations=ring) & ~nd.binary_dilation(m > .1, iterations=4)
    if r.sum() < 200: return src
    k = nd.gaussian_filter(r.astype(np.float32), 30) + 1e-4
    d = np.stack([nd.gaussian_filter((ref[..., c] - src[..., c]) * r, 30) / k for c in range(3)], -1)
    return np.clip(src + d * np.clip(k * 8, 0, 1)[..., None], 0, 1)

def pushpull(rgb, hole):
    """Fill a hole from all round it, smooth, no smears."""
    w = 1 - np.clip(hole, 0, 1); lv = [(rgb * w[..., None], w)]
    while min(lv[-1][1].shape) > 4:
        c, a = lv[-1]; sz = ((a.shape[1] + 1) // 2, (a.shape[0] + 1) // 2); lv.append((cv2.resize(cv2.GaussianBlur(c, (0, 0), 1), sz, interpolation=cv2.INTER_AREA), cv2.resize(cv2.GaussianBlur(a, (0, 0), 1), sz, interpolation=cv2.INTER_AREA)))
    c, a = lv[-1]; f = c / np.maximum(a, 1e-4)[..., None]
    for c, a in lv[-2::-1]:
        u = cv2.resize(f, (a.shape[1], a.shape[0]), interpolation=cv2.INTER_LINEAR); k = np.clip(a, 0, 1)[..., None]; f = np.where(k > 1e-3, c / np.maximum(k, 1e-3), 0) * k + u * (1 - k)
    return f.astype(np.float32)

def poly(*ps):
    im = Image.new('L', (W, H)); d = ImageDraw.Draw(im)
    for p in ps: d.polygon([tuple(q) for q in p], fill=255)
    return np.asarray(im).astype(np.float32) / 255
def ell(*es):
    im = Image.new('L', (W, H)); d = ImageDraw.Draw(im)
    for x, y, a, b in es: d.ellipse([x - a, y - b, x + a, y + b], fill=255)
    return np.asarray(im).astype(np.float32) / 255
def hsvof(rgb): return cv2.cvtColor(rgb.astype(np.float32), cv2.COLOR_RGB2HSV)      # H 0..360, S, V 0..1
def tidy(m, n, r=2):
    o = nd.binary_opening(np.pad(m > .4, 24, mode='edge'), iterations=r)[24:-24, 24:-24]; lab, k = nd.label(o)
    if k == 0: return m * 0
    sz = nd.sum(o, lab, range(1, k + 1)); return m * nd.binary_dilation(np.isin(lab, np.where(sz > n)[0] + 1), iterations=r + 2)
def watermask(M, area, hue=(160, 235), sat=.30, val=.12, close=7, minus=None, n=300):
    q = hsvof(M); a = area > .5; w = a & (q[..., 0] > hue[0]) & (q[..., 0] < hue[1]) & (q[..., 1] > sat) & (q[..., 2] > val)
    w = nd.binary_closing(np.pad(w, 24, mode='edge'), iterations=close)[24:-24, 24:-24] & a                                  # takes the white lines and glints back in
    if minus is not None: w &= ~(minus > .5)
    w = tidy(w.astype(np.float32), n); return nd.gaussian_filter((w > .5).astype(np.float32), .9)
def grab(M, box, inner=None, it=5, pad=14):
    """Cut one object out of the painting: box around it, optional sure-inside polygon."""
    x0, y0, x1, y1 = box; X0, Y0, X1, Y1 = max(0, x0 - pad), max(0, y0 - pad), min(W, x1 + pad), min(H, y1 + pad); im = u8(M[Y0:Y1, X0:X1])[..., ::-1].copy(); m = np.full(im.shape[:2], cv2.GC_BGD, np.uint8)
    m[y0 - Y0:y1 - Y0, x0 - X0:x1 - X0] = cv2.GC_PR_FGD if inner is None else cv2.GC_PR_BGD
    if inner is not None: m[(inner[Y0:Y1, X0:X1] > .5)] = cv2.GC_PR_FGD
    cv2.setRNGSeed(1); cv2.grabCut(im, m, None, np.zeros((1, 65)), np.zeros((1, 65)), it, cv2.GC_INIT_WITH_MASK)
    a = ((m == 1) | (m == 3)); a = nd.binary_closing(a, iterations=1); lab, k = nd.label(a); 
    if k: sz = nd.sum(a, lab, range(1, k + 1)); a = np.isin(lab, np.where(sz > max(30, .08 * sz.max()))[0] + 1)
    out = np.zeros((H, W), np.float32); out[Y0:Y1, X0:X1] = nd.gaussian_filter(nd.binary_fill_holes(a).astype(np.float32), .8); return out
def despeck(M, area, k=9, thr=.05, up=True):
    """Take small bright specks (painted snow, rain, bubbles) out of a region."""
    m = np.stack([cv2.medianBlur(u8(M[..., c]), k) for c in range(3)], -1).astype(np.float32) / 255; d = (M - m).max(-1); s = nd.gaussian_filter(nd.binary_dilation(d > thr, iterations=1).astype(np.float32), .7) * area; return M * (1 - s[..., None]) + m * s[..., None]

def u8(a): return (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)
def save(land, plate, water, fall, C1, C2, V, P, glow=None, clip=None, out='/home/user/lm/out'):
    d = f'{out}/{land}'; os.makedirs(d, exist_ok=True); z = np.zeros((H // 2, W // 2), np.float32)
    wat = np.clip(water + fall, 0, 1)
    bank = np.clip(nd.distance_transform_edt(wat > .5) / 32, 0, 1)
    Image.fromarray(u8(plate)).save(f'{d}/plate.webp', quality=93, method=6)
    Image.fromarray(u8(np.stack([water, fall, bank], -1))).save(f'{d}/mask.png', optimize=True)
    near = (half(nd.maximum_filter(wat, 9)) > .02)
    c1 = np.where(near, C1, 0) if C1 is not None else z; c2 = np.where(near, C2, 0) if C2 is not None else z
    e = lambda x: np.real(x) * .5 + .5; f = lambda x: np.imag(x) * .5 + .5
    Image.fromarray(u8(np.stack([e(c1), f(c1), e(c2)], -1))).save(f'{d}/wave1.png', optimize=True)
    Image.fromarray(u8(np.stack([f(c2), half(glow) if glow is not None else z, half(clip) if clip is not None else z], -1))).save(f'{d}/wave2.png', optimize=True)
    s = np.stack([V[..., 0] / SWAY * .5 + 128 / 255, V[..., 1] / SWAY * .5 + 128 / 255, P], -1); 
    s[np.hypot(V[..., 0], V[..., 1]) < .05] = [128 / 255, 128 / 255, 0]
    Image.fromarray(u8(s)).save(f'{d}/sway.png', optimize=True)

# ---------- pieces: sprites moved by small oscillators; the page and Godot read the same numbers ----------
class Atlas:
    def __init__(s): s.im = {}; 
    def add(s, name, im): s.im[name] = im.convert('RGBA'); return name
    def pack(s, path, maxw=2048):
        it = sorted(s.im.items(), key=lambda k: -k[1].height); x = y = rowh = 0; pos = {}; wmax = 0
        for n, im in it:
            w, h = im.width + 4, im.height + 4
            if x + w > maxw: x = 0; y += rowh; rowh = 0
            pos[n] = [x + 2, y + 2, im.width, im.height]; x += w; rowh = max(rowh, h); wmax = max(wmax, x)
        A = Image.new('RGBA', (max(4, wmax), max(4, y + rowh)), (0, 0, 0, 0))
        for n, im in it: A.paste(im, tuple(pos[n][:2]))
        A.save(path, lossless=False, quality=92, alpha_quality=100, method=6, exact=True); return pos, A.size

def cut(rgb, alpha, box):
    x0, y0, x1, y1 = box; a = np.dstack([u8(rgb[y0:y1, x0:x1]), u8(alpha[y0:y1, x0:x1])]); return Image.fromarray(a, 'RGBA')

def osc(kind, amp, per, ph=0.): return [kind, round(float(amp), 4), round(float(per), 4), round(float(ph) % 1, 4)]
def piece(img, x, y, px=.5, py=.5, s=1., **k):
    """img name; x,y pivot place on the map; px,py pivot inside the picture; channels: dx dy rot sx sy a -> lists of osc;
    clip 0 none, 1 clip mask, 2 water; add 0..1; loop: which ambient loop it belongs to; flip."""
    d = dict(i=img, x=round(float(x), 2), y=round(float(y), 2), px=px, py=py, s=round(float(s), 4)); d.update({a: b for a, b in k.items() if b is not None}); return d
