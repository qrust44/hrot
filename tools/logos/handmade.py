"""Three handmade peace, love, anarchy logos, loosely in the spirit of the stencil (made by hand, one technique you can
see), but each its own thing: a linocut print carved out of a block, an embroidered patch for a jacket, and chalk on a wall.
Pixel art on a 7 px grid like the others; each comes on black and see-through.
Run from the site's root folder: python3 tools/logos/handmade.py  (needs fontTools for the pixel fonts)"""
import io, numpy as np
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont

P = 7
BG = (11, 11, 11)
CY, PK, YE = (60, 215, 255), (255, 77, 109), (255, 210, 63)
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

logo = np.array(Image.open('tools/logos/symbols.png').convert('RGBA'))[::P, ::P]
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

def scale(m, k): return np.kron(m, np.ones((k, k), bool)) if k > 1 else m
def dil(m, k=1):
    o = m.copy()
    for _ in range(k):
        n = o.copy(); n[1:] |= o[:-1]; n[:-1] |= o[1:]; n[:, 1:] |= o[:, :-1]; n[:, :-1] |= o[:, 1:]; o = n
    return o
def ero(m, k=1): return ~dil(~m, k)
def at(m, x, y, H, W):
    o = np.zeros((H, W), bool); h, w = m.shape; o[y:y + h, x:x + w] = m; return o

def save(rgba, name, pad=4):
    a = rgba; ys, xs = np.nonzero(a[:, :, 3])
    a = a[max(0, ys.min() - pad):ys.max() + pad + 1, max(0, xs.min() - pad):xs.max() + pad + 1]
    big = np.kron(a, np.ones((P, P, 1), np.uint8))
    Image.fromarray(big, 'RGBA').save(OUT + name + '-transparent.png', optimize=True)
    dark = np.zeros_like(big); dark[:] = (*BG, 255); m = big[:, :, 3] > 0; dark[m] = big[m]
    Image.fromarray(dark[:, :, :3], 'RGB').save(OUT + name + '-dark.png', optimize=True)
    print(name, big.shape[1], 'x', big.shape[0])

SY = [PEACE, HEART, ANARCHY]

# 11 linocut: a block of cream ink, the symbols and words carved out of it, gouge marks left in the background,
# the block's edge chipped where the knife slipped
rng = np.random.default_rng(11)
S = [scale(m, 2) for m in SY]; word = text('PEACE  LOVE  ANARCHY', DEP)
SW = sum(m.shape[1] for m in S) + 2 * 12; SH = max(m.shape[0] for m in S)
W = max(SW, word.shape[1]) + 28; H = SH + word.shape[0] + 36
block = np.ones((H, W), bool)
for x in range(W):                                                   # chipped top and bottom edges
    if rng.random() < .22: block[:rng.integers(1, 3), x] = False
    if rng.random() < .22: block[H - rng.integers(1, 3):, x] = False
for y in range(H):
    if rng.random() < .22: block[y, :rng.integers(1, 3)] = False
    if rng.random() < .22: block[y, W - rng.integers(1, 3):] = False
carve = np.zeros((H, W), bool)
x = (W - SW) // 2
for m in S: carve |= at(m, x, 10 + (SH - m.shape[0]) // 2, H, W); x += m.shape[1] + 12
carve |= at(word, (W - word.shape[1]) // 2, 10 + SH + 10, H, W)
frame = np.zeros((H, W), bool); frame[4:H - 4, 4:W - 4] = True; frame &= ~ero(frame, 1)   # a carved line round the edge
keep = dil(carve, 5) | dil(frame, 2)
gouge = np.zeros((H, W), bool)
for _ in range(115):                                                 # short knife strokes, mostly level
    y, x0, L = rng.integers(6, H - 6), rng.integers(6, W - 6), rng.integers(3, 9)
    gouge[y, x0:min(x0 + L, W - 6)] = True
    if rng.random() < .3: gouge[y + 1, x0 + 1:min(x0 + L - 1, W - 6)] = True
gouge &= ~keep
ink = block & ~carve & ~frame & ~gouge
ink &= ~(rng.random((H, W)) < .025)                                  # where the ink didn't take
c = np.zeros((H, W, 4), np.uint8); c[ink] = (236, 226, 204, 255)
save(c, '11-linocut')

# 12 patch: embroidered, for a jacket. Satin-stitched symbols, a thick overlocked border, a woven ground
H, W = 62, 118
y, x = np.mgrid[0:H, 0:W]
r = 14; cx0, cx1, cy0, cy1 = r, W - 1 - r, r, H - 1 - r                # a rounded rectangle
qx = np.clip(x, cx0, cx1); qy = np.clip(y, cy0, cy1); dist = np.hypot(x - qx, y - qy)
shape = dist <= r; border = shape & (dist > r - 4)
c = np.zeros((H, W, 4), np.uint8)
ground = shape & ~border
c[ground] = (40, 46, 36, 255); c[ground & ((x + y) % 2 == 0)] = (46, 53, 41, 255)          # twill weave
c[border] = (226, 222, 210, 255); c[border & ((x + 2 * y) % 4 == 0)] = (170, 166, 154, 255)  # overlock stitches
stitch = [(CY, (38, 160, 196)), (PK, (196, 52, 82)), (YE, (204, 160, 34))]
xs = 18; row = [m for m in SY]; gap = (W - 36 - sum(m.shape[1] for m in row)) // 2
for m, (hi, lo) in zip(row, stitch):
    mm = at(m, xs, 10 + (27 - m.shape[0]) // 2, H, W)
    c[mm] = (*hi, 255); c[mm & ((x - y) % 3 == 0)] = (*lo, 255)                         # satin stitch, on the slant
    c[dil(mm, 1) & ~mm & ground] = (24, 28, 22, 255)                                    # where the thread sinks in
    xs += m.shape[1] + gap
t = text('PEACE LOVE ANARCHY'); tt = at(t, (W - t.shape[1]) // 2, 44, H, W)
c[tt] = (226, 222, 210, 255)
dash = np.zeros((H, W), bool); dash[52, 30:W - 30] = True; dash &= (x // 2) % 2 == 0         # a line of running stitch
c[dash] = (150, 146, 134, 255)
save(c, '12-patch')

# 13 chalk: drawn on a wall, the symbols only as outlines, everything a little crooked and dusty
rng = np.random.default_rng(13)
S = [scale(m, 2) for m in SY]; pale = [(170, 225, 245), (250, 175, 190), (250, 230, 160)]
word = scale(text('PEACE  LOVE  ANARCHY', DEP), 2)
SW = sum(m.shape[1] for m in S) + 2 * 16; SH = max(m.shape[0] for m in S)
W = max(SW, word.shape[1]) + 20; H = SH + word.shape[0] + 40
c = np.zeros((H, W, 4), np.uint8)
def chalk(m, col, keep=.78):
    o = m & (rng.random(m.shape) < keep)
    c[o] = (*col, 255)
    dust = dil(m, 1) & ~m & (rng.random(m.shape) < .05)
    c[dust] = (*col, 110)
x = (W - SW) // 2; tilt = [2, -1, 3]
for m, col, d in zip(S, pale, tilt):
    mp = np.pad(m, 2); line = mp & ~ero(mp, 1); line = (dil(line, 1) & mp)[2:-2, 2:-2]   # a two-cell chalk line
    chalk(at(line, x, 8 + d + (SH - m.shape[0]) // 2, H, W), col)
    x += m.shape[1] + 16
words = [scale(text(t_, DEP), 2) for t_ in ('PEACE', 'LOVE', 'ANARCHY')]   # each word a little higher, as by hand
ww = sum(m.shape[1] for m in words) + 2 * 14; wy = 8 + SH + 18; wx = (W - ww) // 2; xx = wx
for i, m in enumerate(words):
    chalk(at(m, xx, wy - 4 * i, H, W), (236, 236, 226), .72); xx += m.shape[1] + 14
u = np.zeros((H, W), bool)                                             # a quick underline, rising with the words
for i in range(ww + 4):
    yy = wy + words[0].shape[0] + 5 - round(i * 7 / ww)
    u[yy:yy + 2, wx - 2 + i] = True
chalk(u, (236, 236, 226), .62)
save(c, '13-chalk')
