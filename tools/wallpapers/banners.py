"""Every avatar and every logo also as a banner, the same way the Hrot banners already look: the mark and "Hrot"
side by side on the avatar's own background, grown wide (like the wallpapers, see sets.py).
X and Nostr 1500 x 500 (3 px per art pixel), YouTube 2560 x 1440 (3 px; the mark and the name inside the
1546 x 423 middle that YouTube shows on every screen). Avatars that already have a hand-made banner
(assets/lab/banners/fav-*) are left alone. Logos sit on their own dark background.
Run from the site's root folder:  python3 tools/wallpapers/banners.py   ->  assets/lab/banners/sets/"""
import glob, io, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont


A = "assets/lab/"
OUT = A + "banners/sets/"
os.makedirs(OUT, exist_ok=True)
P, N = 7, 144

# the helpers of the wallpapers, without running their whole build
src = open(os.path.join(os.path.dirname(__file__), "sets.py"), encoding="utf8").read()
helpers = src.split("made = []")[0].replace('os.makedirs(OUT, exist_ok=True)', '')
G = {"__name__": "sets_helpers"}; exec(helpers, G)
fill, grow, edge_colour, art, mark_of, PLAIN, EB = G["fill"], G["grow"], G["edge_colour"], G["art"], G["mark_of"], G["PLAIN"], G["EB"]

# Departure Mono, the site's pixel font, drawn without smoothing so every font pixel is one art pixel
f = TTFont("fonts/departure-mono-400.woff2"); f.flavor = None; buf = io.BytesIO(); f.save(buf)
FONT = buf.getvalue()

def word(text, px, colour):
    """the name as a bool mask at `px` art pixels per font pixel (Departure Mono is drawn on an 11 px grid)"""
    ft = ImageFont.truetype(io.BytesIO(FONT), 11)
    l, t, r, b = ft.getbbox(text)
    im = Image.new("1", (r - l + 2, b - t + 2), 0); d = ImageDraw.Draw(im); d.fontmode = "1"; d.text((1 - l, 1 - t), text, font=ft, fill=1)
    m = np.array(im)
    ys, xs = np.where(m); m = m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    return np.kron(m, np.ones((px, px), bool))

def wide(a, hole, cols, rows, top, left, plain_edge):
    """the avatar's background grown to cols x rows, the avatar at (top, left): first up and down, then to the sides.
    Everything fades within a short way into one colour (the avatar's most common edge colour), so nothing is drawn
    out into long streaks across the wide YouTube picture and the corners meet"""
    bg = fill(a, hole); src = bg.copy(); eb = EB
    ec = edge_colour(np.concatenate([bg[0], bg[-1], bg[:, 0], bg[:, -1]]))
    if plain_edge: src[:1] = src[-1:] = ec; src[:, :1] = src[:, -1:] = ec; eb = 1
    up, down = top, rows - top - N
    col = np.zeros((rows, N, 3), np.uint8); col[top:top + N] = bg
    if up > 0: col[:top] = grow(src[:eb], up, ec, min(36, max(10, up * .8)))[::-1]
    if down > 0: col[top + N:] = grow(src[::-1][:eb], down, ec, min(36, max(10, down * .8)))
    out = np.zeros((rows, cols, 3), np.uint8); out[:, left:left + N] = col
    l, r = left, cols - left - N
    cs = col.copy()
    if plain_edge: cs[:, :1] = cs[:, -1:] = ec
    if l > 0: out[:, :l] = grow(cs[:, :eb].transpose(1, 0, 2), l, ec, min(44, max(12, l * .8))).transpose(1, 0, 2)[:, ::-1]
    if r > 0: out[:, left + N:] = grow(cs[:, ::-1][:, :eb].transpose(1, 0, 2), r, ec, min(44, max(12, r * .8))).transpose(1, 0, 2)
    return out

def lum(c): c = np.asarray(c, float) / 255; c = np.where(c <= .03928, c / 12.92, ((c + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]
def contrast(a, b): x, y = sorted((lum(a), lum(b))); return (y + .05) / (x + .05)

def save(a, k, W, H, name):
    im = Image.fromarray(a)
    if len(np.unique(a.reshape(-1, 3), axis=0)) <= 256: im = im.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
    big = im.resize((a.shape[1] * k, a.shape[0] * k), Image.NEAREST)
    x0, y0 = (big.width - W) // 2, (big.height - H) // 2
    big.crop((x0, y0, x0 + W, y0 + H)).save(OUT + name + ".png", optimize=True)

FORMATS = (("x", 1500, 500, 3, 4), ("youtube", 2560, 1440, 3, 4))   # name, size, px per art pixel, px per font pixel; the star and the cat stay inside YouTube's 423 px tall middle
made = 0
for f in sorted(glob.glob(A + "avatars/cross/*.png") + glob.glob(A + "avatars/fav/*.png") + glob.glob(A + "avatars/cat/*.png")):
    group = f.split("/")[-2]; name = os.path.basename(f)[:-4]
    if name == "04-transparent" or os.path.exists(f"{A}banners/{group}-{name}-x-1500x500.png"): continue
    a = art(f); m, plain = mark_of(group, a)
    # the colour of the name: the mark's own colour (the star's), or for the cat a light or dark one that reads on its background
    bgc = edge_colour(np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]))
    if group == "cat": ink = np.array((242, 242, 242)) if lum(bgc) < .35 else np.array((17, 17, 17))
    else:
        core = G["star"] & ~np.all(a == bgc, axis=2)
        ink = edge_colour(a[core]) if core.any() else np.array((242, 242, 242))
    for fmt, W, H, k, fp in FORMATS:
        cols, rows = -(-W // k), -(-H // k)
        txt = word("Hrot", fp, None); gap = 18
        gw = N + gap + txt.shape[1]; left = (cols - gw) // 2; top = (rows - N) // 2
        if "pride" in name:
            bg = np.zeros((rows, cols, 3), np.uint8)
            for i, c in enumerate([(228, 3, 3), (255, 140, 0), (255, 237, 0), (0, 128, 38), (0, 77, 255), (117, 7, 135)]): bg[i * rows // 6:(i + 1) * rows // 6] = c
        elif "ancap" in name:
            yy, xx = np.mgrid[0:rows, 0:cols]; bg = np.zeros((rows, cols, 3), np.uint8); bg[:] = a[-1, -1]; bg[xx * rows + yy * cols < rows * cols] = a[0, 0]
        else: bg = wide(a, m, cols, rows, top, left, name in PLAIN)
        pic = bg.copy()
        if "pride" in name or "ancap" in name: pic[top:top + N, left:left + N][m] = a[m]
        else: pic[top:top + N, left:left + N] = a
        # the name, centred on the mark's middle; on a busy or low-contrast background it gets a dark plate, like the neon banner
        tx, ty = left + N + gap, top + N // 2 - txt.shape[0] // 2 - 4
        under = pic[ty - 6:ty + txt.shape[0] + 6, tx - 8:tx + txt.shape[1] + 8].reshape(-1, 3)
        busy = len(np.unique(under, axis=0)) > 3 or min(contrast(ink, c) for c in np.unique(under, axis=0)) < 3
        if busy:
            plate = np.array((11, 10, 16)); col = ink if contrast(ink, plate) >= 4.5 else np.array((242, 242, 242))
            pic[ty - 6:ty + txt.shape[0] + 6, tx - 8:tx + txt.shape[1] + 8] = plate
        else: col = ink
        pic[ty:ty + txt.shape[0], tx:tx + txt.shape[1]][txt] = col
        save(pic, k, W, H, f"{group}-{name}-{fmt}-{W}x{H}")
    made += 1; print(group, name)

# logos: centred on their own dark background, as large as the middle allows
for f in sorted(glob.glob(A + "logos/*-dark.png"), key=lambda s: int(os.path.basename(s).split("-")[0])):
    name = os.path.basename(f)[:-9]; lg = Image.open(f.replace("-dark", "-transparent")).convert("RGBA")
    bgc = tuple(int(v) for v in np.asarray(Image.open(f).convert("RGB"))[2, 2])
    for fmt, W, H, bw, bh in (("x", 1500, 500, 1150, 380), ("youtube", 2560, 1440, 1450, 380)):
        s = min(bw / lg.width, bh / lg.height); s = int(s) if s >= 1 else s
        im = lg.resize((round(lg.width * s), round(lg.height * s)), Image.NEAREST if s >= 1 else Image.LANCZOS)
        pic = Image.new("RGB", (W, H), bgc); pic.paste(im, ((W - im.width) // 2, (H - im.height) // 2), im)
        pic.save(OUT + f"logo-{name}-{fmt}-{W}x{H}.png", optimize=True)
    made += 1; print("logo", name)
print(made, "banners")
