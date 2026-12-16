"""The Hrot star for GitHub: the white-on-black avatar (cross/01) standing on a contribution graph
that lights up greener the nearer it is to the star. Same 7 px grid as the original, 1008 x 1008.
Run from the site's root folder; writes assets/lab/avatars/cross/20-github-dark.png and 21-github-light.png"""
import os, random
import numpy as np
from PIL import Image

src = np.asarray(Image.open("assets/lab/avatars/cross/01-black-white.png").convert("L"))
P = 7; N = src.shape[0] // P                               # 144 x 144 art pixels
star = src[P // 2::P, P // 2::P] > 128                      # the white star (the eye is a hole in it)
solid = star.copy()                                         # the star with the eye filled in, for the halo
ys, xs = np.nonzero(star)
for y in range(ys.min(), ys.max() + 1):
    r = np.flatnonzero(star[y])
    if len(r): solid[y, r.min():r.max() + 1] |= False
def grow(m, r):
    out = m.copy()
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            if dx * dx + dy * dy <= r * r: out |= np.roll(np.roll(m, dy, 0), dx, 1)
    return out
halo = grow(star, 5)
# distance to the star, roughly, for the glow
near = np.zeros((N, N)); m = star.copy()
for k in range(1, 40):
    m2 = grow(m, 1); near[(m2 & ~m)] = k; m = m2
near[~m] = 40

THEMES = {
    "dark":  dict(bg=(13, 17, 23), empty=(22, 27, 34), greens=[(14, 68, 41), (0, 109, 50), (38, 166, 65), (57, 211, 83)], star=(240, 246, 252)),
    "light": dict(bg=(255, 255, 255), empty=(235, 237, 240), greens=[(155, 233, 168), (64, 196, 99), (48, 161, 78), (33, 110, 57)], star=(31, 35, 40)),
}
CELL, GAP = 6, 1                                            # one square of the graph: 6 art px and a 1 px gap

for name, T in THEMES.items():
    rnd = random.Random(44)
    img = np.zeros((N, N, 3), np.uint8); img[:] = T["bg"]
    step = CELL + GAP; off = (N - (N // step) * step + GAP) // 2
    for cy in range(N // step):
        for cx in range(N // step):
            x0, y0 = off + cx * step, off + cy * step
            if halo[y0:y0 + CELL, x0:x0 + CELL].any(): continue          # leave room around the star
            d = near[y0 + CELL // 2, x0 + CELL // 2]
            busy = max(0.0, 1 - d / 34)                                # busier the nearer to the star
            v = rnd.random() * .65 + busy * .75
            lvl = -1 if v < .45 else 0 if v < .7 else 1 if v < .9 else 2 if v < 1.1 else 3
            col = T["empty"] if lvl < 0 else T["greens"][lvl]
            img[y0:y0 + CELL, x0:x0 + CELL] = col
            for qx, qy in [(x0, y0), (x0 + CELL - 1, y0), (x0, y0 + CELL - 1), (x0 + CELL - 1, y0 + CELL - 1)]:
                img[qy, qx] = T["bg"]                                    # rounded corners, as on GitHub
    img[star] = T["star"]
    big = Image.fromarray(img).resize((N * P, N * P), Image.NEAREST)
    big.save(f"assets/lab/avatars/cross/{ {'dark': '20', 'light': '21'}[name] }-github-{name}.png", optimize=True)
    print("ok", name)
