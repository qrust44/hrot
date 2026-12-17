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
        b = oval(cx, base - u(4), 3.4, 3.9)                                           # dark green body, moonlit on the right
        for (x, y) in b: put(x, y, (34, 50, 54))
        for rx in (-u(2.2), -u(.8), u(.7), u(2.1)):                                    # ribs
            for y in range(base - u(8), base):
                if (cx + rx, y) in b: put(cx + rx, y, (50, 74, 74))
        for (x, y) in b:                                                               # rim light where the moon catches it
            if (x + 1, y) not in b or ((x + 1, y - 1) not in b and x > cx): put(x, y, (96, 124, 120))
        for fx2, fy2 in ((0, -8.4), (-2.1, -7.4), (2.1, -7.6)):                          # a crown of bright pink flowers, scaled with the art
            x0, y0 = cx + round(fx2 * ck), base + round(fy2 * ck); r = max(1.2, ck * .95)
            for ddy in range(-round(r) - 1, round(r) + 2):
                for ddx in range(-round(r) - 1, round(r) + 2):
                    d = math.hypot(ddx, ddy * 1.15)
                    if d <= r + .3: put(x0 + ddx, y0 + ddy, (255, 92, 168) if d > r * .45 else (255, 226, 120))
                    elif d <= r + 1.1 and ddy > 0: put(x0 + ddx, y0 + ddy, (196, 52, 120))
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
    # the van, on the near dune, left of the middle: drawn pixel by pixel at 1x and scaled up whole,
    # an old camper with a two-tone body, a stripe, a solar panel, a ladder, a lit window and an open door
    sc = max(1, round(k)); VW, VH = 46, 20
    spr = {}
    def sr(x, y, w, h, c):
        for yy in range(y, y + h):
            for xx in range(x, x + w): spr[(xx, yy)] = c
    BODY, SHADE, LOW, STRIPE, STRIPE2 = (132, 120, 138), (104, 94, 112), (86, 54, 74), (204, 132, 84), (156, 92, 66)
    DARK, GLASS, GLINT, DOOR, DOORF = (26, 20, 30), (70, 92, 134), (150, 172, 214), (255, 214, 130), (64, 46, 54)
    sr(1, 3, 35, 13, BODY); sr(36, 6, 7, 10, BODY)                                   # the box and the cab
    for y in range(3, 6):                                                             # the sloping front above the cab
        sr(36, y, 1 + (y - 3) * 2, 1, BODY)
    sr(1, 12, 42, 4, LOW); sr(1, 10, 42, 1, STRIPE); sr(1, 11, 42, 1, STRIPE2)        # lower band and the stripe
    for y in range(4, 10):                                                            # the windscreen, with a glint
        for x in range(37, 42):
            if x - 36 <= (y - 3) * 2 + 1 and y >= 4: spr[(x, y)] = GLINT if x - y == 33 or x - y == 34 else GLASS
    sr(2, 2, 34, 1, (156, 142, 166))                                                  # moonlight along the roof
    for y in range(2, 6): spr[(36 + (y - 2) * 2, y)] = (156, 142, 166); spr[(37 + (y - 2) * 2, y)] = (156, 142, 166)
    sr(1, 3, 1, 9, (146, 134, 154))                                                   # and down the back
    sr(5, 0, 16, 1, (44, 44, 66)); sr(5, 1, 16, 1, PANEL)                             # the solar panel on its rails
    for x in range(6, 21, 2): spr[(x, 1)] = PANEL2
    spr[(6, 2)] = spr[(19, 2)] = (44, 44, 66)
    sr(3, 4, 10, 6, SHADE); sr(4, 5, 8, 4, WARM)                                      # the back window, lit, with curtains
    sr(4, 5, 1, 4, (196, 112, 70)); sr(11, 5, 1, 4, (196, 112, 70))
    sr(17, 4, 6, 11, DOORF); sr(18, 5, 4, 9, DOOR); sr(18, 13, 4, 1, (230, 170, 100))  # the open door, warm inside
    sr(16, 15, 8, 1, (60, 52, 62))                                                    # the step
    spr[(43, 13)] = spr[(43, 14)] = spr[(43, 15)] = (62, 60, 70)                       # bumper and headlight
    spr[(42, 11)] = spr[(42, 12)] = (240, 230, 190)
    sr(0, 2, 1, 14, (70, 64, 80))                                                     # the ladder at the back
    for y in range(4, 15, 3): spr[(1, y)] = (70, 64, 80)
    sr(2, 16, 41, 1, DARK)                                                            # the chassis
    for wx in (8, 34):                                                                # wheel arches, tyres, hubs
        for dy in range(-4, 5):
            for dx in range(-4, 5):
                d = dx * dx + dy * dy
                if d <= 16 and dy <= 0: spr[(wx + dx, 16 + dy)] = DARK
        for dy in range(-3, 4):
            for dx in range(-3, 4):
                d = dx * dx + dy * dy
                if d <= 10: spr[(wx + dx, 16 + dy)] = (14, 11, 18) if d > 2 else (120, 116, 128)
    vx = round(W * .3) - VW * sc // 2 + round(15 * k); vy = near[min(W - 1, vx + VW * sc // 2)] + sc
    warm_px = []
    for (x, y), c in spr.items():
        for yy in range(sc):
            for xx in range(sc):
                X, Y = vx + x * sc + xx, vy - (VH - y) * sc + yy
                put(X, Y, c)
                if c in (WARM, DOOR): warm_px.append((X, Y, c))
    vw = VW * sc; door = (vx + 20 * sc, vy)                                          # where the door light falls
    fx = vx + vw + round(20 * k); fy = near[min(W - 1, fx)]           # the campfire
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
        dx0, dy0 = door                                                  # a soft patch of light on the sand below the open door
        for y in range(dy0 - sc, min(H, dy0 + round(6 * k))):
            for x in range(dx0 - round(12 * k), dx0 + round(12 * k)):
                d = math.hypot((x - dx0) / (11 * k), (y - dy0 + sc) / (5 * k))
                if d < 1 and 0 <= x < W and (x, y) in land and dith(x, y, .5 * (1 - d)): px[x, y] = mix(px[x, y], (220, 160, 90), .4)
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
        lw = .85 + .15 * math.sin(t * 2)                                # the lit window and door glow a little brighter and dimmer
        for X, Y, c in warm_px:
            if 0 <= X < W and 0 <= Y < H: px[X, Y] = c if dith(X, Y, lw) else mix(c, (150, 90, 60), .35)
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
