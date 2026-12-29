"""Writes the wallpapers made by sets.py into lab.html, in the same groups and order as the avatars, so the
wallpaper of an avatar is found where the avatar is. Also the avatars and logos made from the wallpapers
(premade.js squares). Everything between the <!-- sets:… --> marks is replaced, so it can run again.
Run from the site's root folder:  python3 tools/wallpapers/sets_html.py"""
import html, os, re

L = "lab.html"
s = open(L, encoding="utf8").read()
W = "assets/lab/wallpapers/sets/"
e = lambda t: html.escape(t, quote=True)

def zoom(full, prev, alt, w=360, h=800):
    return (f'<button type="button" class="frame-zoom bn-img" data-full="{full}" data-alt="{e(alt)}" aria-label="Enlarge: {e(alt)}">'
            f'<img src="{prev}" alt="" width="{w}" height="{h}" loading="lazy" decoding="async"></button>')

def figure(base, label, avatar=None):
    """one wallpaper: the phone picture (a lock and home pair when the avatar is plain), the computer one, the avatar"""
    pair = os.path.exists(f"{W}{base}-lock-1440x3200.png")
    if pair:
        imgs = zoom(f"{W}{base}-lock-1440x3200.png", f"{W}{base}-lock-preview.png", f"Wallpaper: {label}, lock screen") + \
               zoom(f"{W}{base}-home-1440x3200.png", f"{W}{base}-home-preview.png", f"Wallpaper: {label}, home screen")
        links = (f'<a href="{W}{base}-lock-1440x3200.png" download="hrot-wallpaper-{base}-lock.png">Lock</a>'
                 f'<a href="{W}{base}-home-1440x3200.png" download="hrot-wallpaper-{base}-home.png">Home</a>')
    else:
        imgs = zoom(f"{W}{base}-phone-1440x3200.png", f"{W}{base}-phone-preview.png", f"Wallpaper: {label}, phone")
        links = f'<a href="{W}{base}-phone-1440x3200.png" download="hrot-wallpaper-{base}-phone.png">Phone</a>'
    links += f'<a href="{W}{base}-desktop-3840x2160.png" download="hrot-wallpaper-{base}-desktop.png">Computer</a>'
    if avatar: links += f'<a class="wp-av" href="{avatar}" download="hrot-{base}-avatar.png">Avatar</a>'
    return (f'          <figure class="bn wp">\n            <div class="wp-imgs{"" if pair else " one"}">{imgs}</div>\n'
            f'            <figcaption><span class="bn-n">{e(label)}</span>{links}</figcaption>\n          </figure>\n')

# the avatar groups, as the page has them
groups = []
for gid, title, body in re.findall(r'<div class="col-p" id="(av-[a-z]+)" data-col="([^"]+)">(.*?)\n      </div>', s, re.S):
    if gid == "av-walls": continue
    items = re.findall(r'<a class="av" href="(assets/lab/avatars/([a-z]+)/([^"]+)\.png)"[^>]*title="Download \(([^)]*)\)"', body)
    items = [i for i in items if os.path.exists(f"{W}{i[1]}-{i[2]}-desktop-3840x2160.png")]   # the see-through cat has no wallpaper
    sub = re.search(rf'aria-controls="{gid}">.*?<span class="col-s">([^<]*)</span>', s).group(1)
    groups.append((gid, html.unescape(html.unescape(title)), sub, items))

tiles, panels, total = [], [], 0
for gid, title, sub, items in groups:
    wid = "wp-" + gid[3:]; first = items[0]; base0 = f"{first[1]}-{first[2]}"
    prev = f"{W}{base0}-lock-preview.png" if os.path.exists(f"{W}{base0}-lock-preview.png") else f"{W}{base0}-phone-preview.png"
    tiles.append(f'        <button type="button" class="col-t col-tall" aria-expanded="false" aria-controls="{wid}"><img src="{prev}" alt="" loading="lazy" decoding="async">'
                 f'<span class="col-tx"><b>{e(title)}</b><span class="col-s">{e(sub)}</span></span><span class="col-n">{len(items)}</span></button>\n')
    body = "".join(figure(f"{grp}-{name}", label, href) for href, grp, name, label in items)
    panels.append(f'      <div class="col-p" id="{wid}" data-col="{e(title)}">\n        <div class="bns wps wps-sm">\n{body}        </div>\n      </div>\n')
    total += len(items)
logos = sorted({m.group(1) for f in os.listdir(W) if (m := re.match(r"logo-([0-9]+-[a-z]+)-", f))}, key=lambda x: int(x.split("-")[0]))
tiles.append(f'        <button type="button" class="col-t col-tall" aria-expanded="false" aria-controls="wp-logos"><img src="{W}logo-2-stack-lock-preview.png" alt="" loading="lazy" decoding="async">'
             f'<span class="col-tx"><b>Logos</b><span class="col-s">peace, love, anarchy in twelve styles</span></span><span class="col-n">{len(logos)}</span></button>\n')
body = "".join(figure(f"logo-{n}", n.split("-", 1)[1]) for n in logos)
panels.append(f'      <div class="col-p" id="wp-logos" data-col="Logos">\n        <div class="bns wps wps-sm">\n{body}        </div>\n      </div>\n')
total += len(logos)

def put(mark, text):
    global s
    a, b = f"<!-- sets:{mark} -->", f"<!-- /sets:{mark} -->"
    if a in s: s = re.sub(re.escape(a) + ".*?" + re.escape(b), a + "\n" + text + "      " + b, s, flags=re.S)
    else: raise SystemExit(f"lab.html has no {a}")

put("wp-tiles", "".join(tiles)); put("wp-panels", "".join(panels))

# the avatars and logos made from the wallpapers
WALLS = [("blueprint", "blueprint"), ("pride", "pride"), ("space", "space"), ("topo", "topo"), ("sunset", "sunset"), ("waves", "waves"), ("dusk", "dusk"), ("desert", "desert · night")]
av = "".join(f'          <a class="av" href="assets/lab/avatars/walls/{n}.png" download="hrot-walls-{n}.png" title="Download ({e(t)})"><img src="assets/lab/avatars/walls/{n}.png" alt="" loading="lazy" decoding="async"></a>\n' for n, t in WALLS)
put("av-tile", f'        <button type="button" class="col-t" aria-expanded="false" aria-controls="av-walls"><img src="assets/lab/avatars/walls/sunset.png" alt="" loading="lazy" decoding="async"><span class="col-tx"><b>From the wallpapers</b><span class="col-s">blueprint, sunset, desert…</span></span><span class="col-n">{len(WALLS)}</span></button>\n')
put("av-panel", f'      <div class="col-p" id="av-walls" data-col="From the wallpapers">\n        <div class="avs">\n{av}        </div>\n      </div>\n')
lg = "".join(f'          <figure class="lg">\n            <button type="button" class="frame-zoom lg-img" data-full="assets/lab/logos/walls/{n}.png" data-alt="Logo on the {e(t)} wallpaper" aria-label="Enlarge the logo on {e(t)}"><img src="assets/lab/logos/walls/{n}.png" alt="" loading="lazy" decoding="async"></button>\n'
             f'            <figcaption><span class="bn-n">{e(t)}</span><a href="assets/lab/logos/walls/{n}.png" download="hrot-logo-walls-{n}.png">1440 × 1440</a></figcaption>\n          </figure>\n' for n, t in WALLS)
put("lg-tile", f'        <button type="button" class="col-t col-w" aria-expanded="false" aria-controls="lg-walls"><img src="assets/lab/logos/walls/sunset.png" alt="" loading="lazy" decoding="async"><span class="col-tx"><b>On the wallpapers</b><span class="col-s">the symbols on each background, square</span></span><span class="col-n">{len(WALLS)}</span></button>\n')
put("lg-panel", f'      <div class="col-p" id="lg-walls" data-col="On the wallpapers">\n        <div class="bns lgs">\n{lg}        </div>\n      </div>\n')

# banners, in the same sets as the avatars (tools/wallpapers/banners.py); an avatar with a hand-made banner keeps it
B, BS = "assets/lab/banners/", "assets/lab/banners/sets/"
def banner(base, label, path, avatar=None):
    x, yt = f"{path}{base}-x-1500x500.png", f"{path}{base}-youtube-2560x1440.png"
    av = f'<a class="wp-av" href="{avatar}" download="hrot-{base}-avatar.png">Avatar</a>' if avatar else ""
    return (f'          <figure class="bn">\n            <button type="button" class="frame-zoom bn-img" data-full="{yt}" data-alt="{e("Banner: " + label)}" aria-label="{e("Enlarge the " + label + " banner")}">'
            f'<img src="{x}" alt="" width="1500" height="500" loading="lazy" decoding="async"></button>\n'
            f'            <figcaption><span class="bn-n">{e(label)}</span><a href="{x}" download="hrot-banner-{base}-x-nostr.png">X · Nostr</a><a href="{yt}" download="hrot-banner-{base}-youtube.png">YouTube</a>{av}</figcaption>\n          </figure>\n')
btiles, bpanels, btotal = [], [], 0
for gid, title, sub, items in groups:
    bid = "bna-" + gid[3:]; figs = []
    for href, grp, name, label in items:
        base = f"{grp}-{name}"
        if os.path.exists(f"{B}{base}-x-1500x500.png"): figs.append((base, label, B, href))
        elif os.path.exists(f"{BS}{base}-x-1500x500.png"): figs.append((base, label, BS, href))
    if not figs: continue
    b0 = figs[0]
    btiles.append(f'        <button type="button" class="col-t col-w" aria-expanded="false" aria-controls="{bid}"><img src="{b0[2]}{b0[0]}-x-1500x500.png" alt="" loading="lazy" decoding="async">'
                  f'<span class="col-tx"><b>{e(title)}</b><span class="col-s">{e(sub)}</span></span><span class="col-n">{len(figs)}</span></button>\n')
    bpanels.append(f'      <div class="col-p" id="{bid}" data-col="{e(title)}">\n        <div class="bns">\n' + "".join(banner(*f) for f in figs) + '        </div>\n      </div>\n')
    btotal += len(figs)
blogos = [n for n in logos if os.path.exists(f"{BS}logo-{n}-x-1500x500.png")]
btiles.append(f'        <button type="button" class="col-t col-w" aria-expanded="false" aria-controls="bna-logos"><img src="{BS}logo-12-patch-x-1500x500.png" alt="" loading="lazy" decoding="async">'
              f'<span class="col-tx"><b>Logos</b><span class="col-s">peace, love, anarchy in twelve styles</span></span><span class="col-n">{len(blogos)}</span></button>\n')
bpanels.append('      <div class="col-p" id="bna-logos" data-col="Logos">\n        <div class="bns">\n' + "".join(banner(f"logo-{n}", n.split("-", 1)[1], BS) for n in blogos) + '        </div>\n      </div>\n')
put("bn-tiles", "".join(btiles)); put("bn-panels", "".join(bpanels))
put("bn-legacy-add", "".join(banner(f"wall-{n}", n, BS, f"assets/lab/avatars/walls/{n}.png") for n in ("pride", "dusk")))
open(L, "w", encoding="utf8").write(s)
print("wallpapers from avatars and logos:", total, "· banners:", btotal + len(blogos) + 2)
