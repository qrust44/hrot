"""Five more peace, love, anarchy logos, each unlike the first five and unlike the avatars and banners:
a round stamp with a ribbon, one mark made of all three (the A inside the peace ring, its bar a heart),
three keyboard keys, a spray-painted stencil, and a tall totem of the three symbols.
Pixel art on a 7 px grid like the others; each comes on black and see-through.
Run from the site's root folder: python3 tools/logos/more.py  (needs fontTools for the pixel fonts)"""
import io, numpy as np
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont

P = 7
BG = (11, 11, 11)
CY, PK, YE, WH = (60, 215, 255), (255, 77, 109), (255, 210, 63), (240, 240, 240)
OUT = 'assets/lab/logos/'

def font(name, size):
    f = TTFont('fonts/' + name + '.woff2'); f.flavor = None; b = io.BytesIO(); f.save(b); b.seek(0)
    return ImageFont.truetype(b, size)
TINY = font('tiny5-latin-400-normal', 8)        # 5 px capitals
DEP = font('departure-mono-400', 11)            # 8 px capitals

def text(s, f=TINY, gap=0):
    im = Image.new('L', (len(s) * 14 + 10, 24)); d = ImageDraw.Draw(im); d.fontmode = '1'
    x = 1
    for ch in s:
        d.text((x, 2), ch, font=f, fill=255); x += int(d.textlength(ch, font=f)) + gap
    a = np.array(im) > 0; ys, xs = np.nonzero(a)
    return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

# the three symbols, one cell per pixel, cut from the trio logo (the heart as on the lock screens)
logo = np.array(Image.open(OUT + '1-trio-transparent.png').convert('RGBA'))[::P, ::P]
def sym(c):
    m = np.all(logo[:, :, :3] == c, axis=2) & (logo[:, :, 3] > 0); ys, xs = np.nonzero(m)
    return m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
PEACE, ANARCHY = sym(CY), sym(YE)
HEART = np.array([[c == '#' for c in r] for r in """...######....######...
..########..########..
.#########..#########.
.####################.
######################
######################
######################
######################
######################
.####################.
.####################.
..##################..
...################...
....##############....
.....############.....
......##########......
.......########.......
........######........
.........####.........
..........##..........""".split('\n')])

def scale(m, k):   # nearest-neighbour, k whole cells per cell
    return np.kron(m, np.ones((k, k), bool)) if k > 1 else m
def shrink(m, h):  # to about h cells tall
    ys = np.linspace(0, m.shape[0] - 1, h).round().astype(int); xs = np.linspace(0, m.shape[1] - 1, round(m.shape[1] * h / m.shape[0])).round().astype(int)
    return m[np.ix_(ys, xs)]
def dil(m, k=1):
    o = m.copy()
    for _ in range(k):
        n = o.copy(); n[1:] |= o[:-1]; n[:-1] |= o[1:]; n[:, 1:] |= o[:, :-1]; n[:, :-1] |= o[:, 1:]; o = n
    return o
def ero(m, k=1): return ~dil(~m, k)

class Canvas:
    def __init__(s, w, h): s.c = np.zeros((h, w, 4), np.uint8)
    def put(s, m, x, y, col, a=255):
        h, w = m.shape; s.c[y:y + h, x:x + w][m] = (*col, a)
    def fill(s, m, col, a=255): s.c[m] = (*col, a)
    def save(s, name, pad=4):
        a = s.c; ys, xs = np.nonzero(a[:, :, 3])
        a = a[max(0, ys.min() - pad):ys.max() + pad + 1, max(0, xs.min() - pad):xs.max() + pad + 1]
        big = np.kron(a, np.ones((P, P, 1), np.uint8))
        Image.fromarray(big, 'RGBA').save(OUT + name + '-transparent.png', optimize=True)
        dark = np.zeros_like(big); dark[:] = (*BG, 255); m = big[:, :, 3] > 0; dark[m] = big[m]
        Image.fromarray(dark[:, :, :3], 'RGB').save(OUT + name + '-dark.png', optimize=True)
        print(name, big.shape[1], 'x', big.shape[0])

yy, xx = None, None
def disc(n, r, cx=None, cy=None):
    cx = (n - 1) / 2 if cx is None else cx; cy = cx if cy is None else cy
    y, x = np.mgrid[0:n, 0:n]; return np.hypot(x - cx, y - cy) <= r

# 6 stamp: a round seal with a heart, a small peace and anarchy, and a ribbon across
N = 101; t = text('PEACE LOVE ANARCHY', DEP); rw = t.shape[1] + 14
OX = max(5, (rw + 16 - N) // 2 + 2); c = Canvas(N + 2 * OX, N + 10)
ring = disc(N, 50.4) & ~disc(N, 47.4); inner = disc(N, 43.4) & ~disc(N, 42.4)
c.put(ring | inner, OX, 5, WH)
row = PEACE.shape[1] + HEART.shape[1] + ANARCHY.shape[1] + 8; x = OX + (N - row) // 2
for m, col in ((PEACE, CY), (HEART, PK), (ANARCHY, YE)):
    c.put(m, x, 5 + 22 + (27 - m.shape[0]) // 2, col); x += m.shape[1] + 4
rx = OX + (N - rw) // 2; ry = 5 + 58
H, W = c.c.shape[:2]; band = np.zeros((H, W), bool); band[ry:ry + 14, rx:rx + rw] = True
tails = np.zeros((H, W), bool)
tails[ry + 5:ry + 19, rx - 8:rx] = True; tails[ry + 5:ry + 19, rx + rw:rx + rw + 8] = True
for k in range(3):                                     # forked ends
    tails[ry + 10 + k - 1:ry + 14 - k + 1, rx - 8 + k] = False; tails[ry + 10 + k - 1:ry + 14 - k + 1, rx + rw + 7 - k] = False
c.fill(tails & ~band, (150, 150, 150)); c.fill(band, WH)
c.c[ry + 3:ry + 3 + t.shape[0], rx + 7:rx + 7 + t.shape[1]][t] = (*BG, 255)
c.save('6-stamp')

# 7 monogram: the anarchy A inside the peace ring, the A's bar a small heart
N = 71; c = Canvas(N + 6, N + 6); cx = cy = (N - 1) / 2
y, x = np.mgrid[0:N, 0:N]
ring = (np.hypot(x - cx, y - cy) <= 34.4) & (np.hypot(x - cx, y - cy) > 29.6)
def seg(x0, y0, x1, y1, t):
    dx, dy = x1 - x0, y1 - y0; L2 = dx * dx + dy * dy; u = np.clip(((x - x0) * dx + (y - y0) * dy) / L2, 0, 1)
    return np.hypot(x - (x0 + u * dx), y - (y0 + u * dy)) <= t / 2
A = seg(cx, 9, cx - 20, 58, 5.5) | seg(cx, 9, cx + 20, 58, 5.5)
hh = shrink(HEART, 13); hy, hx = 36, int(cx - hh.shape[1] / 2 + .5)
gap = np.zeros((N, N), bool); gap[hy - 1:hy + hh.shape[0] + 1, hx - 1:hx + hh.shape[1] + 1] = dil(np.pad(hh, 1), 1)[:hh.shape[0] + 2, :hh.shape[1] + 2]
c.put(ring, 3, 3, CY); c.put(A & ~gap, 3, 3, YE)
hm = np.zeros((N, N), bool); hm[hy:hy + hh.shape[0], hx:hx + hh.shape[1]] = hh; c.put(hm, 3, 3, PK)
c.save('7-monogram')

# 8 keys: three keyboard keys, the symbols on their tops
K, D = 30, 5                                           # key top size, side depth
c = Canvas(3 * (K + 8) + 8, K + D + 22)
for i, (m, col) in enumerate(((PEACE, CY), (HEART, PK), (ANARCHY, YE))):
    x0, y0 = 4 + i * (K + 8), 4
    body = np.zeros((K + D, K + 4), bool); body[1:-1, :] = True; body[:, 1:-1] = True
    top = np.zeros((K - 2, K - 2), bool); top[1:-1, :] = True; top[:, 1:-1] = True
    c.put(body, x0, y0, (58, 58, 62)); c.put(body[:K + 1], x0, y0, (92, 92, 98))
    c.put(top, x0 + 3, y0 + 1, (34, 34, 38))
    s = m; c.put(s, x0 + 2 + (K - s.shape[1]) // 2, y0 + 1 + (K - 2 - s.shape[0]) // 2, col)
t = text('PEACE  LOVE  ANARCHY'); c.put(t, (c.c.shape[1] - t.shape[1]) // 2, K + D + 12, (150, 150, 155))
c.save('8-keys')

# 9 stencil: sprayed through a cut-out, with the bridges a stencil needs and a little overspray
rng = np.random.default_rng(9)
word = scale(text('PEACE LOVE ANARCHY', TINY, 1), 2)
for x0 in range(5, word.shape[1], 10): word[:, x0] = False         # stencil bridges through the letters
sy = [scale(PEACE, 2), scale(HEART, 2), scale(ANARCHY, 2)]
for s_ in sy:                                                    # bridges across each symbol
    s_[s_.shape[0] // 2 - 1:s_.shape[0] // 2 + 1] = False; s_[:, s_.shape[1] // 2 - 1:s_.shape[1] // 2 + 1] = False
SW = sum(m.shape[1] for m in sy) + 2 * 14; SH = max(m.shape[0] for m in sy)
W = max(word.shape[1], SW) + 16
c = Canvas(W, SH + 12 + word.shape[0] + 14); col = (255, 106, 0)
x = (W - SW) // 2
for m in sy: c.put(m, x, 6 + (SH - m.shape[0]) // 2, col); x += m.shape[1] + 14
c.put(word, (W - word.shape[1]) // 2, 6 + SH + 10, col)
paint = c.c[:, :, 3] > 0; near = dil(paint, 3) & ~paint
c.c[near & (rng.random(paint.shape) < .07)] = (*col, 255)        # overspray
c.c[paint & (rng.random(paint.shape) < .04)] = (0, 0, 0, 0)       # worn spots
c.save('9-stencil')

# 10 totem: the three symbols big and stacked tall, joined by a thin line, their names small beside them
S = [scale(m, 2) for m in (PEACE, HEART, ANARCHY)]; GAP = 12
SW = max(m.shape[1] for m in S); c = Canvas(SW + 70, sum(m.shape[0] for m in S) + 2 * GAP + 8); y0 = 4
for i, (m, col, name) in enumerate(zip(S, (CY, PK, YE), ('PEACE', 'LOVE', 'ANARCHY'))):
    x0 = 4 + (SW - m.shape[1]) // 2; c.put(m, x0, y0, col)
    t = text(name, DEP); c.put(t, 4 + SW + 10, y0 + (m.shape[0] - t.shape[0]) // 2, col)
    y0 += m.shape[0]
    if i < 2: c.put(np.ones((GAP - 4, 2), bool), 4 + SW // 2 - 1, y0 + 2, (80, 80, 80))
    y0 += GAP
c.save('10-totem')
