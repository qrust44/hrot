"""Anything marked CZ is in Czech.

A CZ badge on its own (no EN badge next to it) means the thing it marks is Czech, so:
  - the thing (a card, a project, a link, a whole page) carries lang="cs", from itself or from a parent,
  - none of its text looks English.
Pages with <html lang="cs"> are checked whole, apart from the site's own menus, header and footer.
In the site map (tree.js) every line marked lang: "cs" has a Czech description.

"Looks English": a piece of text with at least 12 letters, no Czech letters (á, č, ř, ů…) and no short Czech words
(a, je, se, na, že…), or with more English little words (the, and, of…) than Czech ones. Names and code are fine
when they are short. Lists of sources (a section headed Zdroje, Seznam autorů, Literatura or Sources) are skipped:
titles stay in the language they came out in. To let a piece of English through on purpose (a quote, a book title), put lang="en" on it.
Used by check.py; run on its own with  python3 tools/check/czech.py"""
import glob, re
from html.parser import HTMLParser

CZ_CHARS = re.compile(r"[áčďéěíňóřšťúůýžÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]")
CZ_WORDS = set("a i je jsou se si na v ve do to ten ta že jak co pro s z ze k ke o po za jen už od při bez tak který která které "
               "mě mi ti tě tvůj tvoje svůj být byl bude není nebo ani ale než kde kdy proč".split())
EN_WORDS = set("the and of to is in it you your with for that this on are be by from an or as at what how its it's can will "
               "not no do does if when".split())
EN_SPELL = re.compile(r"th|w|q|ph|ck|ing$|tion|ee|oo|ea")
BIB = re.compile(r'<h2[^>]*>\s*(?:<[^>]+>[^<]*</[^>]+>)?\s*(Zdroje|Seznam autorů|Literatura|Sources)\b.*?(?=<h2|</main>)', re.S)
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}
SKIP = {"script", "style", "code", "pre", "svg", "noscript", "textarea", "template"}
CHROME = {"nav", "header", "footer"}


def english(t):
    words = re.findall(r"[^\W\d_]+", t.lower())
    letters = sum(len(w) for w in words)
    if letters < 12: return False
    cz = sum(w in CZ_WORDS for w in words); en = sum(w in EN_WORDS for w in words)
    if en > cz: return True
    # no Czech at all, and spelled like English (th, w, q, ph, ck, -ing, -tion, ee, oo, ea): Czech words never are
    return cz == 0 and not CZ_CHARS.search(t) and any(EN_SPELL.search(w) for w in words)


class Node:
    def __init__(s, tag, attrs, parent):
        s.tag, s.a, s.parent, s.kids = tag, dict(attrs), parent, []
    def cls(s): return (s.a.get("class") or "").split()
    def lang(s):
        n = s
        while n:
            if "lang" in n.a: return n.a["lang"] or ""
            n = n.parent
        return ""


class Tree(HTMLParser):
    def __init__(s):
        super().__init__(convert_charrefs=True); s.root = Node("#root", [], None); s.cur = s.root
    def handle_starttag(s, tag, attrs):
        n = Node(tag, attrs, s.cur); s.cur.kids.append(n)
        if tag not in VOID: s.cur = n
    def handle_startendtag(s, tag, attrs): s.cur.kids.append(Node(tag, attrs, s.cur))
    def handle_endtag(s, tag):
        n = s.cur
        while n is not s.root and n.tag != tag: n = n.parent
        if n is not s.root: s.cur = n.parent
    def handle_data(s, d):
        if d.strip(): s.cur.kids.append(d)


def walk(n):
    yield n
    for k in n.kids:
        if isinstance(k, Node): yield from walk(k)


def texts(n, skip_chrome=False):
    """the text of n, piece by piece: each element's own words, grouped up to the next element that starts a new line"""
    out = []
    def go(n, buf):
        if n.tag in SKIP or n.a.get("lang", "cs").startswith("en") or "lang-badge" in n.cls() or n.a.get("aria-hidden") == "true": return
        if skip_chrome and (n.tag in CHROME or "qt" in n.cls()): return
        inline = n.tag in {"a", "b", "i", "em", "strong", "span", "small", "abbr", "kbd", "mark", "sup", "sub", "time", "q", "s", "u"}
        own = buf if inline and buf is not None else []
        for k in n.kids:
            if isinstance(k, str): own.append(k)
            else: go(k, own)
        if own is not buf:
            t = re.sub(r"\s+", " ", " ".join(own)).strip()
            if t: out.append(t)
    go(n, None)
    return out


ITEM = ("article", "li", "figure", "details", "section")
ITEM_CLS = ("tcard", "thesis-card", "proj", "card", "mk-kicker")


def item_of(badge, page_cs):
    n = badge.parent
    while n and n.tag != "#root":
        if n.tag in ITEM or n.tag == "a" or any(c in n.cls() for c in ITEM_CLS): return n
        n = n.parent
    return badge.parent


def check_page(f, src):
    problems = []
    src = BIB.sub("", src)          # lists of sources: titles stay in the language they were published in
    t = Tree(); t.feed(src); root = t.root
    html_el = next((n for n in walk(root) if n.tag == "html"), None)
    page_cs = bool(html_el and html_el.a.get("lang", "").startswith("cs"))
    seen = set()
    if page_cs:
        main = next((n for n in walk(root) if n.tag == "main"), root)
        for s in texts(main, skip_chrome=True):
            if english(s) and s not in seen: seen.add(s); problems.append(f'{f}: the page is Czech, but this is in English: "{s[:90]}"')
    for b in walk(root):
        if "lang-badge" not in b.cls() or b.a.get("data-l") != "cs": continue
        if b.parent and any(isinstance(k, Node) and "lang-badge" in k.cls() and k.a.get("data-l") == "en" for k in walk(b.parent)): continue
        it = item_of(b, page_cs)
        if it.tag == "button" or (it.parent and it.parent.a.get("role") == "group" and it.tag == "button"): continue
        if "mk-kicker" in it.cls():
            continue        # a page's own CZ badge: the whole page is checked above, through <html lang="cs">
        if not it.lang().startswith("cs"):
            problems.append(f'{f}: something marked CZ has no lang="cs": "{" ".join(texts(it))[:70]}"')
        parts = texts(it) + [x for k in it.kids if isinstance(k, Node) for x in [" ".join(texts(k))] if x]   # and each part of a card on its own
        for s in parts:
            if english(s) and s not in seen: seen.add(s); problems.append(f'{f}: marked CZ, but this is in English: "{s[:90]}"')
    return problems


def check_tree(src):
    problems = []
    for label, desc in re.findall(r'X\(T\("([^"]+)", "[^"]*", "[^"]*", "([^"]*)"\)[^)]*\{[^}]*lang: "cs"', src):
        if english(desc): problems.append(f'tree.js: "{label}" is marked CZ, but its description is in English: "{desc}"')
    return problems


def run():
    problems = []
    for f in sorted(glob.glob("*.html")):
        problems += check_page(f, open(f, encoding="utf8").read())
    problems += check_tree(open("tree.js", encoding="utf8").read())
    return problems


if __name__ == "__main__":
    import os, sys
    os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
    p = run()
    for x in p: print(" -", x)
    print(f"{len(p)} problem(s)" if p else "Anything marked CZ is in Czech.")
    sys.exit(1 if p else 0)
