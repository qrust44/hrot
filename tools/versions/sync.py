#!/usr/bin/env python3
"""Keeps the project cards on projects.html in step with each project's own version.json,
and the numbers hrot.org writes about the projects (facts in version.json) on every page that shows them.

A number from a project is written as <span data-fact="panev.recipes">827</span>. data-round="10" rounds it
to the nearest ten ("about 530"), data-floor="100" rounds it down ("more than 700"). Each project's own check
makes sure its facts match its code, so they're always true.

The page reads version.json live when it opens; this keeps the numbers written in the HTML
(seen without JavaScript, in previews and by the checks) from going stale.
Run: python3 tools/versions/sync.py           -> rewrites projects.html if anything changed
     python3 tools/versions/sync.py --check   -> only reports, exit 1 when out of date
GitHub Actions runs it every few hours (.github/workflows/versions.yml).
"""
import json, re, sys, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PAGE = ROOT / "projects.html"
STATES = {"live", "in-store", "store-pending", "prep", "in-development", "pre-alpha"}
VER = re.compile(r"^\d+(\.\d+){1,3}$")
DAY = re.compile(r"^\d{4}-\d{2}-\d{2}$")
FACT_PAGES = ["web-development.html"]   # projects.html is always done


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "hrot-version-sync", "Cache-Control": "no-cache"})
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.load(r)


def main():
    check = "--check" in sys.argv
    html = PAGE.read_text(encoding="utf-8")
    out, changes, errors, facts = html, [], [], {}
    for m in re.finditer(r'<article class="pj" data-p="([a-z]+)" data-src="([^"]+)"[^>]*>.*?</article>', html, re.S):
        name, src, card = m.group(1), m.group(2), m.group(0)
        try:
            d = fetch(src)
        except Exception as e:  # a site that is down must not wipe the card
            errors.append(f"{name}: {src} unreachable ({e})")
            continue
        for k, n in (d.get("facts") or {}).items():
            if isinstance(n, int): facts[f"{name}.{k}"] = n
        v, st, up = str(d.get("version", "")), str(d.get("state", "")), str(d.get("updated", ""))
        if not (VER.match(v) and st in STATES and DAY.match(up)):
            errors.append(f"{name}: odd version.json {v!r} {st!r} {up!r}")
            continue
        new = re.sub(r'data-v="[^"]*"', f'data-v="{v}"', card, count=1)
        new = re.sub(r'data-state="[^"]*"', f'data-state="{st}"', new, count=1)
        new = re.sub(r'data-upd="[^"]*"', f'data-upd="{up}"', new, count=1)
        new = re.sub(r'(<dd class="pj-v">)[^<]*(</dd>)', rf"\g<1>{v}\g<2>", new, count=1)
        new = re.sub(r'(<dd class="pj-upd">)[^<]*(</dd>)', rf"\g<1>{up}\g<2>", new, count=1)
        if new != card:
            old = re.search(r'data-v="([^"]*)"', card).group(1)
            changes.append(f"{name}: {old} -> {v} ({st}, {up})")
            out = out.replace(card, new)
    pages = {PAGE: out}
    for f in FACT_PAGES:
        pages.setdefault(ROOT / f, (ROOT / f).read_text(encoding="utf-8"))
    for path, text in pages.items():
        def put(m):
            key, attrs, old = m.group(1), m.group(2), m.group(3)
            if key not in facts: return m.group(0)
            n = facts[key]; r = re.search(r'data-round="(\d+)"', attrs); fl = re.search(r'data-floor="(\d+)"', attrs)
            if r: n = round(n / int(r.group(1))) * int(r.group(1))
            if fl: n = n // int(fl.group(1)) * int(fl.group(1))
            new = f"{n:,}"
            if new != old: changes.append(f"{key} on {path.name}: {old} -> {new}")
            return f'<span data-fact="{key}"{attrs}>{new}</span>'
        pages[path] = re.sub(r'<span data-fact="([a-z]+\.[a-z]+)"([^>]*)>([^<]*)</span>', put, text)
    out = pages.pop(PAGE)
    for e in errors:
        print("!", e)
    for c in changes:
        print(c)
    if not changes:
        print("Projects: every card matches its version.json.")
    elif not check:
        PAGE.write_text(out, encoding="utf-8")
        for path, text in pages.items(): path.write_text(text, encoding="utf-8")
    sys.exit(1 if (check and changes) else 0)


if __name__ == "__main__":
    main()
