"""The Self-custody chapter of bitcoin-monero.html -> blocks.json for the Word builder (../doc/build.js).
The same text as on the site; links to other pages of the site become full hrot.org links, and the steps of the
first list are repeated at the end as a checklist to tick off on paper."""
import json, re
from bs4 import BeautifulSoup, NavigableString, Tag
s = BeautifulSoup(open('../../bitcoin-monero.html', encoding='utf-8'), 'html.parser')
ws = lambda t: re.sub(r'\s+', ' ', t)
SITE = 'https://hrot.org/'

def url(h):
    if not h: return None
    if h.startswith('#'): return SITE + 'bitcoin-monero.html' + h
    if not re.match(r'^[a-z]+:', h): return SITE + h
    return h

def runs(el, b=0, i=0, href=None):
    out = []
    for c in el.children:
        if isinstance(c, NavigableString):
            if str(c): out.append({k: v for k, v in {'t': ws(str(c)), 'b': b, 'i': i, 'href': href}.items() if v})
        elif isinstance(c, Tag):
            out += runs(c, b or c.name in ('strong', 'b'), i or c.name in ('em', 'i'), url(c.get('href')) if c.name == 'a' else href)
    if out: out[0]['t'] = out[0]['t'].lstrip(); out[-1]['t'] = out[-1]['t'].rstrip()
    return [r for r in out if r['t']]

h2 = s.find('h2', id='custody')
B = [{'k': 'title', 't': 'Self-custody: how to keep your coins'},
     {'k': 'kicker', 't': 'A guide to print and keep next to your wallet · hrot.org/custody.html'}]
steps = []
first = True
for el in h2.find_next_siblings():
    if el.name == 'h2': break
    cls = el.get('class') or []
    if any(c in cls for c in ('own-page', 'tool-go', 'xa', 'mk-x', 'cu-note')) or el.name in ('figure', 'div') and 'mk-x' in cls: continue
    if el.name == 'figure': continue
    if el.name == 'h3': B.append({'k': 'h2', 't': ws(el.get_text()).strip()})
    elif el.name == 'p' and 'src' in cls: B.append({'k': 'legend', 'runs': runs(el)})
    elif el.name == 'p' and 'grp-note' in cls: B.append({'k': 'warn', 't': 'For the people after you', 'items': [runs(el)]})
    elif el.name == 'p': B.append({'k': 'p', 'runs': runs(el)})
    elif el.name in ('ul', 'ol'):
        items = [{'runs': runs(li), 'lvl': 0} for li in el.find_all('li', recursive=False)]
        B.append({'k': el.name, 'items': items})
        if first and el.name == 'ol':
            first = False
            steps = [ws(li.find('b').get_text()).strip().rstrip('.:') for li in el.find_all('li', recursive=False) if li.find('b')]
    elif el.name == 'dl':
        B.append({'k': 'ul', 'items': [{'runs': [{'t': ws(d.dt.get_text()).strip() + ': ', 'b': 1}] + runs(d.dd), 'lvl': 0} for d in el.find_all('div', recursive=False)]})
B.append({'k': 'h2', 't': 'Checklist'})
B.append({'k': 'ul', 'items': [{'runs': [{'t': t}], 'lvl': 0, 'box': True} for t in steps]})
B.append({'k': 'legend', 'runs': [{'t': 'The latest version, with every link: '}, {'t': 'hrot.org/custody.html', 'href': SITE + 'custody.html'}]})
json.dump(B, open('blocks.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
from collections import Counter; print(len(B), Counter(b['k'] for b in B), steps)
