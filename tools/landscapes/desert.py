"""A new place for the Lab's landscapes: a desert at night. Dunes under the Milky Way, a crescent moon,
a camper van with a solar panel and a lit window, a campfire with sparks, a few cacti, now and then a
shooting star. The same 1-bit Bayer dither and big pixels as the scenes on the site (4 px per pixel).
Writes the 1500 x 500 PNG and animated GIF (X, Mastodon, Nostr) and a 2560 x 1440 PNG (YouTube).
Run from the site's root folder: python3 tools/landscapes/desert.py"""
import math, random
from PIL import Image

OUT = "assets/lab/landscapes"
BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
dith = lambda x, y, v: v * 16 > BAYER[(y & 3) * 4 + (x & 3)]
mix = lambda a, b, t: tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))

SKY = [(6, 6, 16), (14, 12, 34), (30, 22, 58), (58, 36, 78), (96, 54, 90)]
DUNE_FAR, DUNE_MID, DUNE_NEAR = (52, 38, 66), (34, 24, 44), (18, 13, 24)
RIM = (150, 120, 150); MOON = (250, 240, 215); FIRE = [(255, 250, 220), (255, 214, 90), (250, 140, 40), (210, 70, 30)]
STAR = [(255, 255, 255), (200, 205, 230), (120, 120, 160)]
WARM = (255, 196, 90); PANEL = (70, 100, 170); PANEL2 = (110, 145, 210); VAN = (60, 50, 66); VAN_DARK = (40, 32, 46)

def scene(W, H, frames, seed=11):
    R = random.Random(seed)
    k = H / 125                                                        # everything is laid out for 375 x 125
    sky = [[None] * W for _ in range(H)]
    for y in range(H):
        f = min(len(SKY) - 1.001, (y / (H * .72)) ** 1.2 * (len(SKY) - 1)); i = int(f)
        for x in range(W): sky[y][x] = SKY[i + 1] if dith(x, y, f - i) else SKY[i]
    # the Milky Way: a soft band from low left to high right, dithered, with crowded faint stars
    band = lambda x, y: math.exp(-((y - (H * .78 - x * .55 * k * 125 / W * (W / 375) * .9)) / (H * .16)) ** 2)
    for y in range(H):
        for x in range(W):
            b = band(x, y) * (.9 + .25 * math.sin(x * .05 + y * .09) * math.sin(x * .013))
            if b > .05 and dith(x, y, b * .42): sky[y][x] = mix(sky[y][x], (120, 110, 170), .55)
    # the land: three rows of dunes, the far ones catching the moon on their crests
    def prof(base, parts):
        ph = [R.random() * 6.28 for _ in parts]
        return [round(base + sum(a * H * math.sin(x / W * f * 6.28 + p) for (a, f), p in zip(parts, ph))) for x in range(W)]
    far = prof(H * .66, [(.05, 1.3), (.025, 3.1), (.01, 7)])
    mid = prof(H * .76, [(.045, 1.7), (.02, 4.3)])
    near = prof(H * .88, [(.03, 1.1), (.015, 3.7)])
    land = {}
    for x in range(W):
        for y in range(far[x], H): land[(x, y)] = RIM if y == far[x] else (mix(DUNE_FAR, DUNE_MID, .5) if dith(x, y, (y - far[x]) / (H * .12)) else DUNE_FAR)
        for y in range(mid[x], H): land[(x, y)] = mix(RIM, DUNE_MID, .5) if y == mid[x] else (DUNE_NEAR if dith(x, y, (y - mid[x]) / (H * .2)) else DUNE_MID)
        for y in range(near[x], H): land[(x, y)] = DUNE_NEAR
    def put(x, y, c): 
        if 0 <= x < W and 0 <= y < H: land[(round(x), round(y))] = c
    def rect(x, y, w, h, c):
        for yy in range(round(y), round(y + h)):
            for xx in range(round(x), round(x + w)): put(xx, yy, c)
    # cacti on the middle dunes, each one different: saguaros with one, two or no arms, a barrel, a prickly pear
    C = DUNE_NEAR; ck = k * 1.6; u = lambda v: max(1, round(v * ck))
    def saguaro(cx, base, h, arms):
        tw = u(3); rect(cx, base - u(h), tw, u(h), C)                                  # the trunk, rounded on top
        rect(cx + u(1) - (u(1) - 1) // 2, base - u(h) - u(1), max(1, tw - 2 * u(1) + 1), u(1), C)
        for side, at, up in arms:                                                     # each arm: out from the trunk, then up
            ay = base - u(h * at); aw = u(3)
            ax = cx - aw if side < 0 else cx + tw
            rect(ax, ay - u(2), aw, u(2), C)                                          # the elbow, joined to the trunk
            rect(ax if side < 0 else ax + aw - u(2), ay - u(2) - u(up), u(2), u(up), C)
    EDGE = mix(DUNE_NEAR, RIM, .3)
    def blob(cells, edge=True):                                                       # fill a set of pixels, moonlit along the top left
        for (x, y) in cells:
            put(x, y, EDGE if edge and ((x - 1, y) not in cells or (x, y - 1) not in cells) else C)
    def oval(cx, cy, rw, rh):
        return {(cx + dx, cy + dy) for dy in range(-u(rh) - 1, u(rh) + 2) for dx in range(-u(rw) - 1, u(rw) + 2)
                if (dx / (rw * ck)) ** 2 + (dy / (rh * ck)) ** 2 <= 1}
    def barrel(cx, base):                                                             # round and ribbed, a flower on top
        b = oval(cx, base - u(4), 3.2, 4); blob(b)
        for rx in (-u(1.5), u(1.5)):
            for y in range(base - u(7), base - u(1)): 
                if (cx + rx, y) in b: put(cx + rx, y, EDGE)
        put(cx, base - u(8) - 1, (200, 90, 140)); put(cx - 1, base - u(8), (200, 90, 140)); put(cx + 1, base - u(8), (200, 90, 140))
    def ocotillo(cx, base):                                                           # thin whips fanning out of one root
        for a, h in ((-.55, 15), (-.3, 19), (-.1, 21), (.12, 18), (.35, 20), (.6, 14)):
            for t_ in range(u(h)):
                f = t_ / u(h); x = cx + round(math.sin(a) * t_ * (.55 + .4 * f) + math.sin(f * 6 + a * 9) * ck * .6)
                put(x, base - t_, C)
                if t_ % u(3) == 0 and f > .15: put(x + (1 if a > 0 else -1), base - t_, C)   # little leaves
    plants = [(.07, "saguaro", 20, [(-1, .45, 5), (1, .62, 4)]), (.2, "barrel", 0, []), (.58, "saguaro", 16, [(1, .5, 5)]),
              (.67, "ocotillo", 0, []), (.79, "saguaro", 13, []), (.92, "saguaro", 22, [(-1, .6, 4), (1, .4, 6)])]
    for fx_, kind, h, arms in plants:
        cx = round(W * fx_); base = mid[min(W - 1, cx)] + u(1)
        if kind == "saguaro": saguaro(cx, base, h, arms)
        elif kind == "barrel": barrel(cx, base)
        else: ocotillo(cx, base)
    # the van, on the near dune, left of the middle
    kv = k * 1.5
    vx = round(W * .3); vy = near[vx] - round(1 * kv); vw, vh = round(30 * kv), round(11 * kv)
    rect(vx, vy - vh, vw, vh, VAN); rect(vx, vy - round(3 * kv), vw, round(3 * kv), VAN_DARK)
    for x in range(vx + vw, vx + vw + round(3 * kv)):                   # a rounded nose
        rect(x, vy - vh + (x - vx - vw) * 2 + round(3 * kv), 1, vh - (x - vx - vw) * 2 - round(3 * kv), VAN)
    rect(vx, vy - vh, vw, max(1, round(k)), mix(VAN, RIM, .45)); rect(vx, vy - vh, max(1, round(k)), vh - round(3 * kv), mix(VAN, RIM, .25))   # moonlight on the roof and the back
    rect(vx + round(3 * kv), vy - vh - round(2 * kv), round(14 * kv), round(2 * kv), PANEL)                       # the solar panel
    for x in range(vx + round(3 * kv), vx + round(17 * kv), max(2, round(3 * kv))): rect(x, vy - vh - round(2 * kv), 1, 1, PANEL2)
    win = (vx + round(5 * kv), vy - vh + round(3 * kv), round(8 * kv), round(4 * kv))
    rect(*win, WARM); rect(vx + vw - round(6 * kv), vy - vh + round(3 * kv), round(5 * kv), round(4 * kv), mix(VAN, (120, 140, 180), .4))
    for wx in (vx + round(6 * kv), vx + vw - round(6 * kv)):             # wheels
        for dy in range(-round(2.5 * kv), round(2.5 * kv) + 1):
            for dx in range(-round(2.5 * kv), round(2.5 * kv) + 1):
                if dx * dx + dy * dy <= (2.5 * kv) ** 2: put(wx + dx, vy + dy - round(.5 * kv), (12, 10, 16) if dx * dx + dy * dy > (1.2 * kv) ** 2 else (90, 86, 96))
    fx = vx + vw + round(24 * k); fy = near[min(W - 1, fx)]           # the campfire
    rect(fx - round(4 * k), fy - round(1 * k), round(9 * k), max(1, round(1.5 * k)), (70, 44, 30))
    rect(fx - round(3 * k), fy - round(2 * k), round(7 * k), max(1, round(1 * k)), (90, 56, 36))
    moon = (round(W * .8), round(H * .22), max(5, round(7 * k)))
    stars = []
    for _ in range(int(W * H / 55)):
        x, y = R.randrange(W), R.randrange(H)
        if y < far[x] - 3 and math.hypot(x - moon[0], y - moon[1]) > moon[2] * 2: stars.append((x, y, R.random() * 6.28, R.random() < .12))
    for x, y in [(R.randrange(W), R.randrange(int(H * .8))) for _ in range(int(W * H / 30))]:
        if band(x, y) > .45 and y < far[min(W - 1, x)] - 3: stars.append((x, y, R.random() * 6.28, False))
    sparks = [(R.random(), R.random() * 6.28, .5 + R.random()) for _ in range(14)]
    out = []
    for n in range(frames):
        t = n / max(1, frames) * 6.28                                   # one loop
        img = Image.new("RGB", (W, H)); px = img.load()
        for y in range(H):
            for x in range(W): px[x, y] = sky[y][x]
        for x, y, p, big in stars:                                      # twinkling, each in its own time
            v = .5 + .5 * math.sin(t * (2 if big else 1) + p)
            if v < .18: continue
            px[x, y] = STAR[0] if v > .75 else STAR[1] if v > .45 else STAR[2]
            if big and v > .7:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    if 0 <= x + dx < W and 0 <= y + dy < H: px[x + dx, y + dy] = STAR[2]
        mx, my, mr = moon                                               # a crescent: a disc with a darker disc taken out
        for y in range(-mr - 3, mr + 4):
            for x in range(-mr - 3, mr + 4):
                d = math.hypot(x, y); cut = math.hypot(x + mr * .45, y - mr * .2)
                X, Y = mx + x, my + y
                if 0 <= X < W and 0 <= Y < H:
                    if d <= mr and cut > mr * .82: px[X, Y] = MOON
                    elif d <= mr + 3 and d > mr and dith(X, Y, .35 * (mr + 3 - d) / 3): px[X, Y] = mix(px[X, Y], MOON, .35)
        if frames > 1 and n / frames > .55:                             # a shooting star crosses once a loop
            s = (n / frames - .55) / .2
            if s < 1:
                for i in range(int(10 * k)):
                    X, Y = round(W * .2 + s * W * .35 - i), round(H * .08 + (s * W * .35 - i) * .3)
                    if 0 <= X < W and 0 <= Y < H and Y < far[X]: px[X, Y] = STAR[0] if i < 3 * k else STAR[1] if i < 6 * k else STAR[2]
        for (x, y), c in land.items(): px[x, y] = c
        flick = .75 + .25 * math.sin(t * 5) * math.sin(t * 3 + 1)      # the fire lights the sand around it
        gr = 18 * k * flick
        for y in range(round(fy - gr), round(fy + gr)):
            for x in range(round(fx - gr * 1.6), round(fx + gr * 1.6)):
                if 0 <= x < W and 0 <= y < H and (x, y) in land:
                    d = math.hypot((x - fx) / 1.6, (y - fy) * 1.4) / gr
                    if d < 1 and dith(x, y, (1 - d) * .7): px[x, y] = mix(px[x, y], (200, 110, 50), .45)
        fh = (7 + 2.5 * math.sin(t * 4) + 1.5 * math.sin(t * 7 + 2)) * k
        for y in range(round(fh)):
            w = (3.2 * k) * (1 - y / fh) ** .8 * (1 + .25 * math.sin(t * 6 + y))
            for x in range(-round(w), round(w) + 1):
                X, Y = fx + x + round(math.sin(t * 3 + y * .4) * y * .12), fy - round(2 * k) - y
                if 0 <= X < W and 0 <= Y < H:
                    e = abs(x) / max(1, w) * .6 + y / fh * .7
                    px[X, Y] = FIRE[min(3, int(e * 3.2))]
        for a, p, v in sparks:                                          # sparks drifting up and going out
            life = (a + t / 6.28 * v) % 1
            X, Y = round(fx + math.sin(p + life * 5) * 4 * k * life), round(fy - 6 * k - life * 34 * k)
            if life < .8 and 0 <= X < W and 0 <= Y < H: px[X, Y] = FIRE[1] if life < .4 else FIRE[2]
        lw = .85 + .15 * math.sin(t * 2)                                # the window glows a little brighter and dimmer
        for y in range(win[1], win[1] + win[3]):
            for x in range(win[0], win[0] + win[2]):
                px[x, y] = WARM if dith(x, y, lw) else mix(WARM, VAN, .4)
        out.append(img)
    return out

small = scene(375, 125, 32)
small[0].resize((1500, 500), Image.NEAREST).save(f"{OUT}/desert-night-1500x500.png", optimize=True)
big = [f.resize((1500, 500), Image.NEAREST) for f in small]
pal = big[0].quantize(colors=255, method=Image.Quantize.MEDIANCUT)
frames = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in big]
frames[0].save(f"{OUT}/desert-night-1500x500.gif", save_all=True, append_images=frames[1:], duration=110, loop=0, optimize=True, disposal=1)
scene(640, 360, 1)[0].resize((2560, 1440), Image.NEAREST).save(f"{OUT}/desert-night-2560x1440.png", optimize=True)
print("ok")
