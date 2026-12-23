#!/usr/bin/env python3
"""Changelog -> month sections + feed.xml (Atom).

Run from the repository root after adding an entry to changelog.html:
    python3 tools/feed/make.py
It regroups every <li> of the changelog under one <h2> per month (newest first) and writes feed.xml
with the newest 60 entries. Times in the changelog are Prague time; the feed gets the right offset."""
import re, html, datetime
from zoneinfo import ZoneInfo

SITE = "https://hrot.org/"
P = "changelog.html"
s = open(P, encoding="utf8").read()

start = s.index('<p class="lead">What changed on this site, newest first.</p>')
start = s.index("\n      <h2 id=", start)  # everything above the first month (lead, feed link) stays
end = s.index('      <p class="credits-cipher"')
block = s[start:end]
items = re.findall(r"<li><span class=\"lg-k[^\"]*\">.*?</li>", block, re.S)
assert items, "no changelog entries found"

def when(li):
    return re.search(r'datetime="([^"]+)"', li).group(1)

items.sort(key=when, reverse=True)  # stable: entries with the same time keep their order
out, month = [], None
for li in items:
    m = when(li)[:7]
    if m != month:
        if month: out.append("      </ul>\n")
        month = m
        d = datetime.date(int(m[:4]), int(m[5:]), 1)
        out.append(f'\n      <h2 id="{d.strftime("%b").lower()}-{d.year}">{d.strftime("%B %Y")}</h2>\n      <ul class="log">\n')
    out.append(li.strip() + "\n")
out.append("      </ul>\n")
s = s[:start] + "".join(out) + s[end:]
open(P, "w", encoding="utf8").write(s)

# ---------- feed ----------
TZ = ZoneInfo("Europe/Prague")
def iso(dt):
    return datetime.datetime.fromisoformat(dt).replace(tzinfo=TZ).isoformat()
def absolute(h):
    return re.sub(r'(href|src)="(?!https?:|mailto:|#)([^"]*)"', lambda m: f'{m.group(1)}="{SITE}{m.group(2)}"', h)
def plain(h):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", h))).strip()

entries, seen = [], {}
for li in items[:60]:
    kind = re.search(r'<span class="lg-k ([^"]*)">', li).group(1)
    dt = when(li)
    body = re.sub(r"^<li><span class=\"lg-k[^\"]*\">[^<]*</span>\s*<time[^>]*>[^<]*</time>\s*", "", li.strip())
    body = re.sub(r"</li>$", "", body)
    body = re.sub(r'<span class="hunt-dot"[^>]*>(.*?)</span>', r"\1", body)
    text = plain(body)
    title = text if len(text) <= 110 else text[:107].rsplit(" ", 1)[0] + "…"
    n = seen.get(dt, 0); seen[dt] = n + 1
    link = re.search(r'href="([^"#][^"]*)"', body)
    url = (link.group(1) if link and link.group(1).startswith("http") else SITE + link.group(1)) if link else SITE + "changelog.html"
    entries.append(f"""  <entry>
    <title>{html.escape(title, quote=False)}</title>
    <id>tag:hrot.org,2026:changelog/{dt}/{n}</id>
    <link href="{html.escape(url)}"/>
    <updated>{iso(dt)}</updated>
    <category term="{kind}"/>
    <content type="html">{html.escape(absolute(body), quote=False)}</content>
  </entry>
""")

feed = f"""<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Hrot: what's new</title>
  <subtitle>What changed on hrot.org, newest first.</subtitle>
  <id>{SITE}</id>
  <link rel="alternate" type="text/html" href="{SITE}changelog.html"/>
  <link rel="self" type="application/atom+xml" href="{SITE}feed.xml"/>
  <updated>{iso(when(items[0]))}</updated>
  <author><name>Hrot</name><uri>{SITE}</uri></author>
  <icon>{SITE}assets/ui/hrot-star-192.png</icon>
{"".join(entries)}</feed>
"""
open("feed.xml", "w", encoding="utf8").write(feed)
print(f"changelog: {len(items)} entries; feed.xml: {len(entries)}")
