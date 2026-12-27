#!/usr/bin/env python3
"""Adds one changelog line for the versions that sync.py changed, and moves SITE_VER to today.
Run: python3 tools/versions/log.py sync.txt   (sync.txt = the output of sync.py)"""
import re, sys
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[2]
NAMES = {"sousto": "Sousto", "panev": "Panev", "hraz": "Hraz", "kujon": "Kujon", "unruled": "Unruled", "tertius": "Tertius"}

lines = [l for l in Path(sys.argv[1]).read_text().splitlines() if "->" in l]
if not lines:
    sys.exit(0)
parts, facts = [], {}
for l in lines:
    m = re.match(r"(\w+): \S+ -> (\S+)", l)
    if m:
        parts.append(f"{NAMES.get(m.group(1), m.group(1).title())} {m.group(2)}")
    f = re.match(r"(\w+)\.(\w+) on \S+: \S+ -> (\S+)", l)        # a number from a project (facts in its version.json)
    if f:
        facts[(f.group(1), f.group(2))] = f.group(3)
def joined(xs): return ", ".join(xs[:-1]) + (" and " if len(xs) > 1 else "") + xs[-1]
now = datetime.now(ZoneInfo("Europe/Prague"))
iso, disp = now.strftime("%Y-%m-%dT%H:%M"), f"{now.day} {now.strftime('%b %Y · %H:%M')}"
bits = []
if parts: bits.append(f'<a href="projects.html">Projects</a> shows {joined(parts)}')
if facts: bits.append(("the numbers" if parts else '<a href="web-development.html">Development</a> has the numbers') + " from " + joined(sorted({NAMES.get(p, p.title()) for p, _ in facts})) + " as they are now: " + joined([f"{v} {k}" for (p, k), v in facts.items()]))
if not bits:
    sys.exit(0)
text = "; ".join(bits)
entry = f'<li><span class="lg-k fix">Fix</span> <time datetime="{iso}">{disp}</time> {text[0].upper() + text[1:] if text[0] != "<" else text}.</li>\n'
cl = ROOT / "changelog.html"
s = cl.read_text(encoding="utf-8")
k = '<ul class="log">\n'
i = s.index(k) + len(k)
cl.write_text(s[:i] + entry + s[i:], encoding="utf-8")
sym = ROOT / "symbol.js"
sym.write_text(re.sub(r'SITE_VER = "[^"]*"', f'SITE_VER = "{now.strftime("%Y.%m.%d")}"', sym.read_text(encoding="utf-8"), count=1), encoding="utf-8")
print(entry.strip())
