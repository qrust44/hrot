#!/usr/bin/env python3
"""Checks hrot.org before it goes live. Run from the repository root:  python3 tools/check/check.py
GitHub Actions runs it on every push (.github/workflows/check.yml); a failure means something is broken.

What it checks:
  - every link, picture and script inside the site points to a file that exists (and to an id that exists, for #anchors)
  - sw.js (offline copy) and download.js (Download this site) only list files that exist,
    and the download has every public file
  - sitemap.xml lists every page, and only pages that exist
  - feed.xml and the month headings match the changelog (tools/feed/make.py was run)
  - sky-data.js (the site map) lists every page (tools/sky/make.py was run)
  - SITE_VER in symbol.js is the date of the newest changelog entry
  - the only Bitcoin address anywhere is the one in CLAUDE.md
  - anything marked CZ is in Czech (tools/check/czech.py)
With --external it also tries every outside link (slow). Links that fail twice, a few minutes apart, make it fail."""
import glob, html, os, re, subprocess, sys, urllib.parse, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
problems = []
def bad(msg): problems.append(msg)

tracked = set(subprocess.run(["git", "ls-files"], capture_output=True, text=True).stdout.split())
pages = sorted(f for f in glob.glob("*.html")) + sorted(glob.glob("hraz/**/*.html", recursive=True))

def clean(s):
    # code shown as text (snippets to copy) isn't a real link
    s = re.sub(r"<(pre|code|textarea|script)\b.*?</\1>", "", s, flags=re.S | re.I)
    return re.sub(r"<!--.*?-->", "", s, flags=re.S)

ids = {}
def ids_of(p):
    if p not in ids:
        try: s = open(p, encoding="utf8").read()
        except OSError: s = ""
        ids[p] = set(re.findall(r'\b(?:id|name)="([^"]+)"', s))
    return ids[p]

# anchors made by scripts, not written in the page
DYNAMIC = re.compile(r"^(top|main|content|t-.*|tool-.*|q-.*)$")

external = set()
for f in pages:
    s = clean(open(f, encoding="utf8").read())
    for attr, u in re.findall(r'\b(href|src|poster|data-full)="([^"]*)"', s):
        u = html.unescape(u).strip()
        if not u or u.startswith(("mailto:", "tel:", "data:", "javascript:", "${", "blob:")): continue
        if re.match(r"^https?://", u) or u.startswith("//"):
            external.add(u); continue
        path, _, frag = u.partition("#")
        path = path.split("?")[0]
        if path.startswith("/"): target = path.lstrip("/") or "index.html"
        elif path: target = os.path.normpath(os.path.join(os.path.dirname(f), path))
        else: target = f
        if target.endswith("/") or os.path.isdir(target): target = os.path.join(target, "index.html")
        if not os.path.exists(target):
            bad(f"{f}: {attr}=\"{u}\" points to a file that doesn't exist"); continue
        if frag and target.endswith(".html") and not DYNAMIC.match(frag) and frag not in ids_of(target):
            bad(f"{f}: link \"{u}\" goes to #{frag}, but {target} has no such id")

# share previews: every page's og:image is a picture that exists; pages with a section have their own (tools/og/make-pages.js)
for f in glob.glob("*.html"):
    s = open(f, encoding="utf8").read()
    m = re.search(r'og:image" content="https://hrot\.org/([^"?]+)', s)
    if not m: continue
    if not os.path.exists(m.group(1)): bad(f"{f}: share picture {m.group(1)} doesn't exist (node tools/og/make-pages.js {f})")
    elif re.search(r'data-sec="(da|web|btc|res|lab|site|con)"', s) and m.group(1) == "og.jpg" and f != "text-template.html":
        bad(f"{f} has no share picture of its own: run node tools/og/make-pages.js {f}")

# sw.js
sw = open("sw.js", encoding="utf8").read()
for x in re.findall(r'"([^"]+\.(?:html|js|css|png|svg|woff2|webmanifest|ico|json|jpg|jpeg|webp|gif|txt|xml))"', sw):
    if not os.path.exists(x.lstrip("./")): bad(f"sw.js lists {x}, which doesn't exist")

# download.js
dl = open("download.js", encoding="utf8").read()
files = re.findall(r'"([^"]+)"', re.search(r"FILES\s*=\s*\[(.*?)\]", dl, re.S).group(1))
for x in files:
    if not os.path.exists(x): bad(f"download.js lists {x}, which doesn't exist")
private = ("tools/", ".github/", ".", "CLAUDE", "README", "hraz/")
for t in sorted(tracked):
    if t.startswith(private) or t in ("CNAME", "sw.js") or "/" not in t and t.endswith(".md"): continue
    if t not in files: bad(f"{t} is on the site but not in download.js (Download this site would miss it)")

# sitemap
sm = re.findall(r"<loc>https://hrot\.org/([^<]*)</loc>", open("sitemap.xml", encoding="utf8").read())
for x in sm:
    if x and not os.path.exists(x): bad(f"sitemap.xml lists {x}, which doesn't exist")
for f in glob.glob("*.html"):
    s = open(f, encoding="utf8").read()
    if f == "404.html" or 'name="robots" content="noindex' in s or 'http-equiv="refresh"' in s: continue
    if f not in sm and not (f == "index.html" and "" in sm): bad(f"{f} isn't in sitemap.xml")

# changelog and feed
before = {p: open(p, encoding="utf8").read() for p in ("changelog.html", "feed.xml")}
subprocess.run([sys.executable, "tools/feed/make.py"], capture_output=True)
for p, old in before.items():
    if open(p, encoding="utf8").read() != old:
        bad(f"{p} is out of date: run python3 tools/feed/make.py")
        open(p, "w", encoding="utf8").write(old)

# the site map's stars (sky.html) know every page
olds = {f: (open(f, encoding="utf8").read() if os.path.exists(f) else "") for f in ("sky-data.js", "home-sky-data.js")}
subprocess.run([sys.executable, "tools/sky/make.py"], capture_output=True)
for f, old in olds.items():
    if open(f, encoding="utf8").read() != old:
        bad(f"{f} is out of date: run python3 tools/sky/make.py"); open(f, "w", encoding="utf8").write(old)

# SITE_VER = newest changelog date
newest = max(re.findall(r'<time datetime="(\d{4}-\d\d-\d\d)', before["changelog.html"]))
ver = re.search(r'SITE_VER = "([^"]+)"', open("symbol.js", encoding="utf8").read()).group(1)
if ver != newest.replace("-", "."): bad(f"SITE_VER in symbol.js is {ver}, but the newest changelog entry is from {newest}")

# Bitcoin address
allowed = re.search(r"`(bc1[a-z0-9]+)`", open("CLAUDE.md", encoding="utf8").read()).group(1)
for t in tracked:
    if t.startswith("vendor/") or not re.search(r"\.(html|js|css|json|md|txt|xml|webmanifest)$", t): continue
    try: s = open(t, encoding="utf8").read()
    except (OSError, UnicodeDecodeError): continue
    for a in set(re.findall(r"\b(bc1[ac-hj-np-z02-9]{25,87})\b", s)):
        if a != allowed: bad(f"{t}: a Bitcoin address other than the one in CLAUDE.md")

# anything marked CZ is in Czech
sys.path.insert(0, os.path.join("tools", "check")); import czech
for p_ in czech.run(): bad(p_)

# outside links (only with --external): a link is dead only if it fails again after a pause, so a site that hiccups once is not reported
if "--external" in sys.argv:
    def probe(u):
        u2 = "https:" + u if u.startswith("//") else u
        u2 = urllib.parse.quote(u2, safe=":/?#[]@!$&'()*+,;=%~")   # addresses with spaces or diacritics
        for method in ("HEAD", "GET"):
            try:
                req = urllib.request.Request(u2, method=method, headers={"User-Agent": "Mozilla/5.0 (link check)"})
                with urllib.request.urlopen(req, timeout=20) as r: return None
            except urllib.error.HTTPError as e:
                if method == "GET" and e.code in (404, 410): return f"{e.code} {u}"
                if method == "GET": return None   # 403/429/5xx: the site blocks robots or hiccups; not a dead link
            except Exception as e:
                if method == "GET": return f"no answer ({type(e).__name__}) {u}"
        return None
    with ThreadPoolExecutor(12) as ex:
        dead = [r for r in ex.map(probe, sorted(external)) if r]
    if dead:
        import time; time.sleep(int(os.environ.get("RECHECK_AFTER", "180")))
        with ThreadPoolExecutor(12) as ex:
            dead = [r for r in ex.map(probe, [d.rsplit(" ", 1)[1] for d in dead]) if r]
    print(f"Outside links: {len(external)} checked, {len(dead)} look dead")
    for d in dead: print("  ", d)
    for d in dead: problems.append("dead outside link: " + d)

if problems:
    print(f"{len(problems)} problem(s):")
    for p in problems: print(" -", p)
    sys.exit(1)
print(f"All good: {len(pages)} pages, {len(files)} files in the download, {len(sm)} in the sitemap.")
