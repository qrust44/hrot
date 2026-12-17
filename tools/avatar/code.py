"""The Hrot star for tech and coding profiles: the white-on-black avatar (cross/01) with its long stem
framed by a pair of angle brackets, so it reads as < | >, a bit of code. Big simple shapes, so it still
reads when a site shows it tiny, and everything sits inside the circle most sites crop avatars to.
Same 7 px grid as the original, 1008 x 1008. Run from the site's root folder."""
import numpy as np
from PIL import Image

src = np.asarray(Image.open("assets/lab/avatars/cross/01-black-white.png").convert("L"))
P = 7; N = src.shape[0] // P                                  # 144 x 144 art pixels
star = src[P // 2::P, P // 2::P] > 128

def chevron(cx, cy, w, h, t, left):
    """an angle bracket < (or >) with its point at (cx, cy), w wide, h tall, t thick"""
    m = np.zeros((N, N), bool); yy, xx = np.mgrid[0:N, 0:N]
    for sy in (-1, 1):
        x0, y0, x1, y1 = cx, cy, cx + (w if left else -w), cy + sy * h / 2
        dx, dy = x1 - x0, y1 - y0; L2 = dx * dx + dy * dy
        u = np.clip(((xx - x0) * dx + (yy - y0) * dy) / L2, 0, 1)
        m |= np.hypot(xx - (x0 + u * dx), yy - (y0 + u * dy)) <= t / 2
    return m

cy, h, w, t, gap = 104, 34, 17, 6, 13                         # around the stem, below the rays
stem = int(round(np.nonzero(star[cy])[0].mean()))
brackets = chevron(stem - gap - w, cy, w, h, t, True) | chevron(stem + gap + w, cy, w, h, t, False)

THEMES = {"dark": ((13, 17, 23), (240, 246, 252), (63, 185, 80)), "light": ((255, 255, 255), (31, 35, 40), (26, 127, 55))}
for i, (name, (bg, ink, code)) in enumerate(THEMES.items()):
    img = np.zeros((N, N, 3), np.uint8); img[:] = bg
    img[brackets] = code; img[star] = ink
    Image.fromarray(img).resize((N * P, N * P), Image.NEAREST).save(f"assets/lab/avatars/cross/{20 + i}-code-{name}.png", optimize=True)
    print("ok", name)
