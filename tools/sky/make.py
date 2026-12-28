#!/usr/bin/env python3
"""Writes sky-data.js for the site map (sky.html): every page as a star, every section as a constellation.
Run from anywhere after adding, removing or renaming a page:  python3 tools/sky/make.py   (check.py says when it's out of date)
Each page: name, title, section and whether it is in Czech. The lines of each constellation are drawn by sky.js."""
import glob, html, json, os, re
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
HUB = {"home": "index", "da": "digital-autonomy", "web": "web-development", "btc": "bitcoin-monero", "res": "research", "lab": "lab", "con": "contact", "site": "site"}
pages = {}
for f in sorted(glob.glob("*.html")):
    s = open(f, encoding="utf8").read()
    if f == "404.html" or 'name="robots" content="noindex' in s or 'http-equiv="refresh"' in s: continue
    sec = (re.search(r'<body[^>]*data-sec="([a-z]+)"', s) or [None, "site"])[1]
    t = html.unescape(re.search(r"<title>(.*?)</title>", s, re.S)[1]).strip()
    t = re.sub(r"\s*[—|-]\s*Hrot$", "", t) or "Home"
    pages[f[:-5]] = {"t": t, "s": sec, "cs": 1 if re.search(r'<html[^>]*lang="cs"', s) else 0}
out = "/* made by tools/sky/make.py: don't edit by hand */\nwindow.QR_SKY = " + json.dumps({"hub": HUB, "pages": pages}, ensure_ascii=False, separators=(",", ":")) + ";\n"
old = open("sky-data.js", encoding="utf8").read() if os.path.exists("sky-data.js") else ""
if old != out: open("sky-data.js", "w", encoding="utf8").write(out); print("sky-data.js written,", len(pages), "pages")
else: print("sky-data.js already up to date,", len(pages), "pages")
