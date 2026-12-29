"""Every avatar and every logo also as a wallpaper, so each look exists as a profile picture, a phone and a computer.
Avatars are 144 x 144 art pixels (7 px each). A phone is 144 x 320 of them at 10 px (1440 x 3200), a computer
256 x 144 at 15 px (3840 x 2160), so the avatar keeps its exact pixels and only its background grows:
the rows above and below (or the columns beside) are the avatar's own edge, mirrored outwards, fading in
little dithered steps into its main edge colour. Plain avatars (one colour behind the mark) also get a home
screen without the mark, like the other pairs. Logos sit on their own dark background.
Run from the site's root folder:  python3 tools/wallpapers/sets.py
  -> assets/lab/wallpapers/sets/<group>-<name>-{lock,home,phone}-1440x3200.png, -desktop-3840x2160.png, previews"""
import glob, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd

A = "assets/lab/"
OUT = A + "wallpapers/sets/"
os.makedirs(OUT, exist_ok=True)
P, N = 7, 144
PH = (144, 320, 10)          # phone: columns, rows, px per pixel
DK = (256, 144, 15)          # computer
LOCK_ROW = round(1250 / 2532 * 320)   # the middle of the mark: under the clock, like the other lock screens
B4 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16

star = np.asarray(Image.open(A + "avatars/cross/01-black-white.png").convert("L"))[P // 2::P, P // 2::P] > 128
cat = np.asarray(Image.open(A + "avatars/cat/04-transparent.png").convert("RGBA"))[P // 2::P, P // 2::P, 3] > 0

def art(f):
    return np.asarray(Image.open(f).convert("RGB"))[P // 2::P, P // 2::P].astype(np.uint8)

def bayer(h, w):
    return np.tile(B4, (h // 4 + 1, w // 4 + 1))[:h, :w]

def fill(a, hole):
    """paint over the mark with the nearest pixel around it, only to get a clean edge to grow from"""
    if not hole.any(): return a.copy()
    i = nd.distance_transform_edt(hole, return_distances=False, return_indices=True)
    return a[i[0], i[1]]

def grow(band, n, edge, fade):
    """n rows growing away from a band (band[0] touches the picture): mirrored back and forth, then fading
    into the edge colour in dithered steps"""
    B = band.shape[0]; out = np.zeros((n,) + band.shape[1:], np.uint8)
    for d in range(n):
        m = d % (2 * B); out[d] = band[m if m < B else 2 * B - 1 - m]
    t = np.clip((np.arange(n)[:, None] + 1) / fade, 0, 1) * np.ones((1, band.shape[1]))
    out[t > bayer(n, band.shape[1]) * .999] = edge
    return out

def edge_colour(px):
    v, c = np.unique(px.reshape(-1, 3), axis=0, return_counts=True); return v[c.argmax()]

PLAIN = {"05-viewfinder", "07-bitcoin", "09-sky", "17-sunset"}   # things near the edge (brackets, a coin, clouds) would repeat: only the colour grows
EB = 6                                              # how many edge rows are mirrored outwards

def tall(a, hole, cols, rows, top, plain_edge=False):
    """the avatar's background grown to cols x rows, the avatar's top row at `top` (phone) or its left column (computer)"""
    bg = fill(a, hole); out = np.zeros((rows, cols, 3), np.uint8); eb = EB
    src = bg.copy()
    if plain_edge:                                  # the edge row made one colour, so nothing touching it is drawn out
        src[:1] = edge_colour(bg[:3]); src[-1:] = edge_colour(bg[-3:]); src[:, :1] = edge_colour(bg[:, :3]); src[:, -1:] = edge_colour(bg[:, -3:]); eb = 1
    if cols == N:                                   # phone: grow up and down
        up, down = top, rows - top - N
        out[top:top + N] = bg
        out[:top] = grow(src[:eb], up, edge_colour(bg[:3]), max(24, up * .8))[::-1]
        out[top + N:] = grow(src[::-1][:eb], down, edge_colour(bg[-3:]), max(24, down * .8))
    else:                                           # computer: grow to both sides
        l = (cols - N) // 2; r = cols - N - l
        out[:, l:l + N] = bg
        out[:, :l] = grow(src[:, :eb].transpose(1, 0, 2), l, edge_colour(bg[:, :3]), max(20, l * .8)).transpose(1, 0, 2)[:, ::-1]
        out[:, l + N:] = grow(src[:, ::-1][:, :eb].transpose(1, 0, 2), r, edge_colour(bg[:, -3:]), max(20, r * .8)).transpose(1, 0, 2)
    return out

def flag(kind, cols, rows):
    """flags are drawn again at the new size instead of grown, so the stripes and the diagonal stay whole"""
    out = np.zeros((rows, cols, 3), np.uint8); yy, xx = np.mgrid[0:rows, 0:cols]
    if kind == "pride":
        Pc = [(228, 3, 3), (255, 140, 0), (255, 237, 0), (0, 128, 38), (0, 77, 255), (117, 7, 135)]
        for i, c in enumerate(Pc): out[i * rows // 6:(i + 1) * rows // 6] = c
    return out

def save(a, k, name, w=None):
    im = Image.fromarray(a)
    if len(np.unique(a.reshape(-1, 3), axis=0)) <= 256: im = im.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
    big = im.resize((a.shape[1] * k, a.shape[0] * k), Image.NEAREST); big.save(OUT + name + ".png", optimize=True)
    if a.shape[0] < a.shape[1]: return             # the computer ones are only downloaded, the page shows the phone
    pw = 360
    big.convert("RGB").resize((pw, round(pw * a.shape[0] / a.shape[1])), Image.BOX).save(OUT + name.rsplit("-", 1)[0] + "-preview.png", optimize=True)

def mark_of(group, a):
    """which pixels are the mark (the star, the cat, the brackets), and whether the rest is one plain colour"""
    if group == "cat": m = nd.binary_dilation(cat, iterations=1)
    else: m = nd.binary_dilation(star, iterations=2)
    bgc = edge_colour(np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]))
    plain = bool((np.all(a == bgc, axis=2) | m).all())
    if plain and group != "cat": m = ~np.all(a == bgc, axis=2)        # every pixel that is not the background
    if plain and group == "cat": m = cat | ~np.all(a == bgc, axis=2)
    return m, plain

made = []
for f in sorted(glob.glob(A + "avatars/cross/*.png") + glob.glob(A + "avatars/fav/*.png") + glob.glob(A + "avatars/cat/*.png")):
    group = f.split("/")[-2]; name = os.path.basename(f)[:-4]
    if name == "04-transparent": continue
    a = art(f); m, plain = mark_of(group, a); base = f"{group}-{name}"
    for fmt, (cols, rows, k) in (("phone", PH), ("desktop", DK)):
        top = LOCK_ROW - N // 2 if fmt == "phone" else 0
        if "pride" in name: bg = flag("pride", cols, rows)
        elif "ancap" in name:        # the yellow and black halves along the diagonal from corner to corner
            yy, xx = np.mgrid[0:rows, 0:cols]; bg = np.zeros((rows, cols, 3), np.uint8)
            bg[:] = a[-1, -1]; bg[xx * rows + yy * cols < rows * cols] = a[0, 0]
        else: bg = tall(a, m, cols, rows, top, name in PLAIN)
        lock = bg.copy()
        if fmt == "phone": oy, ox = top, 0
        else: oy, ox = 0, (cols - N) // 2
        if "pride" in name or "ancap" in name:
            lock[oy:oy + N, ox:ox + N][m] = a[m]
        else: lock[oy:oy + N, ox:ox + N] = a
        sz = f"{cols * k}x{rows * k}"
        if fmt == "phone" and plain:
            save(lock, k, f"{base}-lock-{sz}"); save(bg, k, f"{base}-home-{sz}")
        elif fmt == "phone": save(lock, k, f"{base}-phone-{sz}")
        else: save(lock, k, f"{base}-desktop-{sz}")
    made.append(base); print(base, "pair" if plain else "")

# logos: the logo on its own dark background, in the place of the mark; the home screen is the background alone
for f in sorted(glob.glob(A + "logos/*-dark.png"), key=lambda s: int(os.path.basename(s).split("-")[0])):
    name = os.path.basename(f)[:-9]; lg = Image.open(f.replace("-dark", "-transparent")).convert("RGBA")
    bgc = np.asarray(Image.open(f).convert("RGB"))[2, 2]
    for fmt, (W, H, cy, maxw, maxh) in (("phone", (1440, 3200, 1580, 1150, 1300)), ("desktop", (3840, 2160, 1080, 1700, 1100))):
        s = min(maxw / lg.width, maxh / lg.height)
        s = int(s) if s >= 1 else s           # whole steps keep the logo's pixels square
        im = lg.resize((round(lg.width * s), round(lg.height * s)), Image.NEAREST if s >= 1 else Image.LANCZOS)
        home = Image.new("RGB", (W, H), tuple(int(v) for v in bgc)); lock = home.copy()
        lock.paste(im, ((W - im.width) // 2, cy - im.height // 2), im)
        tag = f"logo-{name}"
        if fmt == "phone":
            for kk, pic in (("lock", lock), ("home", home)):
                pic.save(OUT + f"{tag}-{kk}-{W}x{H}.png", optimize=True); pic.resize((360, 800), Image.BOX).save(OUT + f"{tag}-{kk}-preview.png", optimize=True)
        else:
            lock.save(OUT + f"{tag}-desktop-{W}x{H}.png", optimize=True)
    print("logo", name)
