#!/usr/bin/env python3
"""Writes sky-data.js for the site map (sky.html): every page as a star, every section as a constellation.
Run from anywhere after adding, removing or renaming a page:  python3 tools/sky/make.py   (check.py says when it's out of date)
Each page: name, title, section and whether it is in Czech. The lines of each constellation are drawn by sky.js.
It also writes home-sky-data.js for the home page sky (home-sky.js): each section as a tree read from its main page
(chapters = h2, parts = h3 / My stack groups / guide topics, pages where their card is), and the chapter pictures from nav.js."""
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

# ---- the home page sky: every section as a tree, read from its main page ----
hub = {k: v for k, v in HUB.items() if k != "home"}
def strip(s): return html.unescape(re.sub(r'<[^>]+>','',s)).strip()

def clean(t): return re.sub(r'^\d+\s*','',t).strip()
CARD=re.compile(r'<a class="[^"]*\btcard\b[^"]*"[^>]*href="([a-z0-9-]+)\.html|<p class="own-page"><a href="([a-z0-9-]+)\.html')
BTN=re.compile(r'<a class="[^"]*\btool-btn\b[^"]*"[^>]*href="([a-z0-9-]+)\.html')
TEXT=re.compile(r'href="([a-z0-9-]+)\.html(?:#[^"]*)?"')
def appname(x):
    x=re.sub(r'<svg.*?</svg>','',x,flags=re.S); x=re.sub(r'<span class="ico[^"]*"[^>]*>[^<]*</span>','',x); x=re.sub(r'<span class="tip-tag".*?</span>','',x,flags=re.S)
    return strip(x)
def groups(t, h):   # groups inside a chapter: My stack's app groups, Guides' topics, each with what is in it
    g=[]
    for m in re.finditer(r'<details class="sg" id="([^"]+)">\s*<summary><span class="sg-t">([^<]*)</span><span class="sg-d">([^<]*)',t):
        end=t.find('<details class="sg"',m.end()); body=t[m.end():end if end>0 else len(t)]
        apps=[{'t':appname(n),'d':html.unescape(c),'h':h+'#'+i,'k':[],'deep':1} for i,c,n in re.findall(r'<details id="(t-[^"]+)"[^>]*>\s*<summary><span class="cat">([^<]*)</span><span class="name">(.*?)</span><span class="(?:oss|plat)',body,re.S)]
        g.append((m.start(),{'t':html.unescape(m[2]),'d':html.unescape(m[3]),'h':h+'#'+m[1],'k':apps}))
    for m in re.finditer(r'<p class="g-grp" data-grp="([^"]+)">.*?<span>([^<]*)</span></p>\s*<details id="([^"]+)"',t,re.S):
        gs=[{'t':html.unescape(n),'h':h+'#'+i,'k':[],'deep':1} for i,n in re.findall(r'<details id="(g-[^"]+)" data-topic="'+m[1]+r'">\s*<summary><span class="gt-name">([^<]*)',t)]
        g.append((m.start(),{'t':html.unescape(m[2]),'h':h+'#'+m[3],'k':gs}))
    return [x[1] for x in sorted(g,key=lambda x:x[0])]
def desc(x, src):
    m=re.search(r'<a class="tcard" href="'+x+r'\.html"><span class="tc-t">[^<]*</span><span class="tc-d">([^<]*)',src)
    if m: return html.unescape(m[1])
    m=re.search(r'<meta name="description" content="([^"]*)"',open(x+'.html',encoding='utf8').read())
    return html.unescape(m[1]) if m else ''
out={}
for s,h in hub.items():
    src=open(h+'.html',encoding='utf8').read(); m=re.search(r'<main.*?</main>',src,re.S); src=m[0] if m else src
    src=re.sub(r'<(script|pre|code)\b.*?</\1>','',src,flags=re.S)
    parts=re.split(r'(<h2\b[^>]*>.*?</h2>)',src,flags=re.S); segs=[]; chs=[]
    ok=lambda x: x in pages and pages[x]['s']==s and x!=h
    for i in range(1,len(parts),2):
        hid=re.search(r'id="([^"]+)"',parts[i]); body=parts[i+1]
        if not hid: continue
        node={'t':clean(strip(parts[i])),'h':h+'#'+hid[1],'id':hid[1],'k':[]}; chs.append(node)
        sp=re.split(r'(<h3\b[^>]*>.*?</h3>)',body,flags=re.S)
        node['k']+=groups(sp[0],h)
        for a_ in re.findall(r'<article id="([a-z0-9-]+)"',body): node['k'].append({'t':a_.capitalize(),'h':h+'#'+a_,'k':[]})
        segs.append((node,sp[0]))
        for j in range(1,len(sp),2):
            sid=re.search(r'id="([^"]+)"',sp[j]); t=clean(strip(sp[j]))
            if sid and t and sid[1]!='sources': sub={'t':t,'h':h+'#'+sid[1],'k':[]}; node['k'].append(sub); segs.append((sub,sp[j+1]))
            else: segs.append((node,sp[j+1]))
    used=set()
    for rx in (CARD,BTN,TEXT):   # cards and "on its own page" links decide where a page belongs; a mention in the text only if nothing else does
        for nd,t in segs:
            for mm in rx.finditer(t):
                x=next(g for g in mm.groups() if g) if mm.groups() else mm[0]
                if ok(x) and x not in used: used.add(x); nd['k'].append({'t':pages[x]['t'],'h':x,'k':[],'d':desc(x,src)})
    for x in [n for n,v in pages.items() if v['s']==s and n!=h and n not in used]: chs.append({'t':pages[x]['t'],'h':x,'k':[],'d':desc(x,src)})
    out[s]={'t':pages[h]['t'],'h':h,'k':chs}
def merge(n):
    for c in list(n['k']):
        for g in list(c['k']):
            if '#' not in g['h'] and not g['k'] and (g['t'].lower()==c['t'].lower() or c['t'].lower().startswith(g['t'].lower()+':')):
                c['h']=g['h']; c['k'].remove(g); break
            if '#' not in g['h'] and 'own' in g: pass
    for c in n['k']: merge(c)
for v in out.values(): merge(v)

nav = open("nav.js", encoding="utf8").read()
spr = re.search(r"const SPR = (\{.*?\n  \});", nav, re.S)[1]; mp = re.search(r"const MAP = (\{.*?\n  \});", nav, re.S)[1]
out2 = "/* made by tools/sky/make.py: don't edit by hand */\nwindow.QR_HOME = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\nwindow.QR_SPR = " + spr + ";\nwindow.QR_MAP = " + mp + ";\n"
old2 = open("home-sky-data.js", encoding="utf8").read() if os.path.exists("home-sky-data.js") else ""
if old2 != out2: open("home-sky-data.js", "w", encoding="utf8").write(out2); print("home-sky-data.js written")
else: print("home-sky-data.js already up to date")
