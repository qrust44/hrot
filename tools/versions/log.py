#!/usr/bin/env python3
"""Adds one changelog line for the versions that sync.py changed, and moves SITE_VER to today.
Run: python3 tools/versions/log.py sync.txt   (sync.txt = the output of sync.py)"""
import re, sys
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[2]
NAMES = {"sousto": "Sousto", "panev": "Panev", "hraz": "Hraz", "kujon": "Kujon", "unruled": "Unruled"}

lines = [l for l in Path(sys.argv[1]).read_text().splitlines() if "->" in l]
if not lines:
    sys.exit(0)
parts = []
for l in lines:
    m = re.match(r"(\w+): \S+ -> (\S+)", l)
    if m:
        parts.append(f"{NAMES.get(m.group(1), m.group(1).title())} {m.group(2)}")
now = datetime.now(ZoneInfo("Europe/Prague"))
iso, disp = now.strftime("%Y-%m-%dT%H:%M"), f"{now.day} {now.strftime('%b %Y · %H:%M')}"
text = ", ".join(parts[:-1]) + (" and " if len(parts) > 1 else "") + parts[-1]
entry = f'<li><span class="lg-k fix">Fix</span> <time datetime="{iso}">{disp}</time> <a href="projects.html">Projects</a> shows {text}.</li>\n'
cl = ROOT / "changelog.html"
s = cl.read_text(encoding="utf-8")
k = '<ul class="log">\n'
i = s.index(k) + len(k)
cl.write_text(s[:i] + entry + s[i:], encoding="utf-8")
sym = ROOT / "symbol.js"
sym.write_text(re.sub(r'SITE_VER = "[^"]*"', f'SITE_VER = "{now.strftime("%Y.%m.%d")}"', sym.read_text(encoding="utf-8"), count=1), encoding="utf-8")
print(entry.strip())
