#!/usr/bin/env python3
"""Reads topics.txt and rows.txt and writes data.json for the website. Stops if any screen is missing or repeated."""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); UP = os.path.dirname(HERE)
CODE = {'WhatsApp': 'W', 'Telegram': 'T', 'Threads': 'H', 'Instagram': 'I', 'X': 'X', 'Facebook': 'F'}
TOTAL = {'W': 603, 'T': 302, 'H': 345, 'I': 1243, 'X': 972, 'F': 564}

groups, app = {}, None
for s in 'abc':
    for line in open(f'{UP}/all-screens/sections-{s}.txt', encoding='utf-8'):
        line = line.strip()
        if line.startswith('# '): app = CODE[line[2:]]; groups[app] = []
        elif line: n, t = line.split('|', 1); groups[app].append([int(n), t])
G = {}
for a, gs in groups.items():
    for k, (n, t) in enumerate(gs):
        G[(a, n)] = dict(t=t, s=[str(i) for i in range(n, gs[k + 1][0] if k + 1 < len(gs) else TOTAL[a] + 1)], g='N')
for line in open(f'{UP}/all-screens/tags.txt', encoding='utf-8'):
    if line.strip() and not line.startswith(';'):
        a, tag, *ns = line.split()
        for n in ns: G[(CODE[a], int(n))]['g'] = tag
G[('I', 'v1')] = dict(t='From the Instagram video in the folders', s=[f'v{i}' for i in range(1, 7)], g='P')

items = json.load(open(f'{UP}/manifest.json', encoding='utf-8'))['items']
ids = [i['id'] for i in items]; info = {i['id']: i for i in items}
def run(tok):
    if ':' not in tok: assert tok in info, tok; return [tok]
    a, b = tok.split(':'); return ids[ids.index(a):ids.index(b) + 1]

chapters, used, gused = [], [], []
for line in open(f'{HERE}/topics.txt', encoding='utf-8'):
    line = line.strip()
    if not line or line.startswith(';'): continue
    if line.startswith('# '): chapters.append(dict(t=line[2:], topics=[])); continue
    title, refs, mine = [x.strip() for x in line.split('|')]
    cols = {}
    for r in ([] if refs == '-' else refs.split()):
        key = (r[0], r[1:] if r[1] == 'v' else int(r[1:])); assert key in G, (title, r)
        used.append(key); cols.setdefault(r[0], []).append(G[key])
    g = [] if mine == '-' else [x for t in mine.split() for x in run(t)]
    assert len(g) == len(set(g)), title
    gused += g
    chapters[-1]['topics'].append(dict(t=title, r=cols, g=g, d=[]))
dup = {k for k in used if used.count(k) > 1}
assert not dup, ('used twice', dup)
assert not set(G) - set(used), ('not placed', sorted((k[0], str(k[1]), G[k]['t']) for k in set(G) - set(used)))
assert not set(ids) - set(gused), ('GSU Connect screens not placed', sorted(set(ids) - set(gused)))
for a, n in TOTAL.items():
    got = sorted(int(s) for k in used if k[0] == a and k[1] != 'v1' for s in G[k]['s'])
    assert got == list(range(1, n + 1)), a

# Rows: screens that belong side by side, from rows.txt and ../pairs.txt.
topic = {t['t']: t for c in chapters for t in c['topics']}
assert len(topic) == sum(len(c['topics']) for c in chapters), 'two topics share a name'
by_title = {(i['id'][0], i['title']): i['id'] for i in items}
group_of = {(a, s): g for (a, _), g in G.items() for s in g['s']}
pairs = {}
for line in open(f'{UP}/pairs.txt', encoding='utf-8'):
    line = line.strip()
    if not line or line[0] in ';#': continue
    f = [x.strip() for x in line.split('|')]
    cell = {a: str(int(n)) for a, n in zip('WTHIXF', f[1:7]) if n != '-'}
    for k in cell.items(): assert k in group_of, (f[0], k)
    if f[7][0] == '!': pairs[f[0]] = dict(c=cell, n=f[8], x=f[7][1:])
    else: cell['G'] = by_title[(f[7][0], f[7][2:])]; pairs[f[0]] = dict(c=cell, n=f[8], x='')

plan, cur = {}, None
for line in open(f'{HERE}/rows.txt', encoding='utf-8'):
    line = line.strip()
    if not line or line[0] == ';': continue
    if line.startswith('# '): assert line[2:] in topic and line[2:] not in plan, line; cur = plan[line[2:]] = []; continue
    title, _, extra = [x.strip() for x in line.partition('|')]
    cur.append((title, [('G', t) if '-' in t else (t[0], t[1:]) for t in extra.split()]))
named = [t[1:] for rows in plan.values() for t, _ in rows if t[0] == '=']
assert sorted(named) == sorted(pairs), (set(pairs) ^ set(named), [n for n in named if named.count(n) > 1])

borrowed = 0
for name, t in topic.items():
    runs = {a: [g['s'] for g in gs] for a, gs in t['r'].items()}
    if t['g']: runs['G'] = [t['g']]
    own = {(a, s) for a, rs in runs.items() for r in rs for s in r}
    segs, at = [], {}   # at: screen -> the row it starts
    for title, extra in plan.get(name, []):
        p = pairs[title[1:]] if title[0] == '=' else dict(c={}, n='', x='')
        seg = dict(t=title.lstrip('='), n=p['n'], x=p['x'], c={}); k = len(segs); segs.append(seg)
        for a, s in p['c'].items():
            if (a, s) in own and (a, s) not in at: at[(a, s)] = k
            else: seg['c'][a] = [s]; borrowed += 1   # lives in another topic, shown here as well
        for a, s in extra:
            assert (a, s) in own, (name, title, a, s); assert (a, s) not in at, (name, title, a, s); at[(a, s)] = k
    first, more = dict(t='', n='', x='', c={}), dict(t='', n='', x='', c={})
    # The matched screen must lead its column, so chunks that start with one go in before the rest.
    late = []
    for a, rs in runs.items():
        for r in rs:
            cut = [i for i, s in enumerate(r) if (a, s) in at]
            if not cut: more['c'].setdefault(a, []).extend(r); continue
            if cut[0]: late.append((a, at[(a, r[cut[0]])] - 1, r[:cut[0]]))
            for i, j in zip(cut, cut[1:] + [len(r)]):
                seg = segs[at[(a, r[i])]]; lead = pairs.get(seg['t'], {}).get('c', {}).get(a) == r[i]
                col = seg['c'].setdefault(a, [])
                if lead: col[0:0] = r[i:j]
                else: col.extend(r[i:j])
    for a, k, chunk in late:
        if k < 0 and segs:   # comes before the first row: goes under the matched screen, so a topic opens on a real comparison
            col = segs[0]['c'].setdefault(a, [])
            if col and pairs.get(segs[0]['t'], {}).get('c', {}).get(a) == col[0]: col.extend(chunk)
            else: col[0:0] = chunk
            continue
        col = (segs[k] if k >= 0 else first)['c'].setdefault(a, [])
        col.extend(chunk)
    # A matched row with nothing for an app keeps an empty box there, even if other screens follow it.
    for seg in segs:
        p = pairs.get(seg['t'])
        if p:
            for a, col in seg['c'].items():
                if a not in p['c']: col.insert(0, None)
    if more['c'] and (segs or first['c']): more['t'] = 'More of this'
    t['w'] = [s for s in [first, *segs, more] if s['c']]
    for s in t['w']:
        if s['t'] == name: s['t'] = ''
        for k in ('t', 'n', 'x'):
            if not s[k]: del s[k]
    shown = [(a, s) for sg in t['w'] for a, col in sg['c'].items() for s in col if s]
    assert own <= set(shown), (name, own - set(shown))
    assert len(shown) == len(set(shown)), (name, [x for x in shown if shown.count(x) > 1])
    del t['d']

section = {}
for i in items: section[i['id']] = i['title']
out = dict(chapters=chapters, names=section)
json.dump(out, open(sys.argv[1] if len(sys.argv) > 1 else f'{HERE}/data.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(chapters), 'chapters,', sum(len(c['topics']) for c in chapters), 'topics,', sum(TOTAL.values()), 'reference screens,', len(set(gused)), 'GSU Connect screens,', sum(len(t['w']) for t in topic.values()), 'rows of topics,', borrowed, 'shown in a second place')
for c in chapters: print(f"  {c['t']}: {len(c['topics'])} topics, {sum(len(g['s']) for t in c['topics'] for gs in t['r'].values() for g in gs)} + {sum(len(t['g']) for t in c['topics'])}")
bad = [(t['t'], [g['t'] for gs in t['r'].values() for g in gs if g['g'] == 'Y']) for c in chapters for t in c['topics'] if not t['g'] and any(g['g'] in 'Y' for gs in t['r'].values() for g in gs)]
print('marked as in GSU Connect but no GSU Connect screen beside it:', bad)
