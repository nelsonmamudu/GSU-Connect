"""Merge the chapter PDFs, add page numbers, working cross-links and bookmarks."""
import json, os, sys
import pymupdf as fitz
P = os.environ.get('PDF_PARTS', '/tmp/phone-parts'); out = sys.argv[1] if len(sys.argv) > 1 else 'GSU-Connect-Phone-Screens.pdf'
meta = json.load(open(f'{P}/meta.json')); d = fitz.open(f'{P}/0.pdf'); assert len(d) == 2, len(d); toc = [[1, 'About this document', 1], [1, 'Faults found in the app', 2]]
for c in meta:
    s = fitz.open(f"{P}/{c['k']}.pdf"); assert len(s) == c['pages'], (c['k'], len(s), c['pages']); assert len(d) + 1 == c['start']
    toc.append([1, f"{c['k']} · {c['title']}", c['start']]); d.insert_pdf(s, links=False)
for i, p in enumerate(d):
    p.insert_text((p.rect.width - 60, p.rect.height - 10), f'{i + 1} / {len(d)}', fontsize=8, color=(.36, .42, .38))
L = json.load(open(f'{P}/links.json')); base = {'0': 0, **{c['k']: c['start'] - 1 for c in meta}}; K = .75
cards = {i: (base[k] + r['page'], r) for k, v in L.items() for i, r in v['cards'].items()}; made = 0
for k, v in L.items():
    for a in v['links']:
        if a['to'] not in cards: print('no target', a['to']); continue
        pg, r = cards[a['to']]; box = fitz.Rect(a['x'] * K, a['y'] * K, (a['x'] + a['w']) * K, (a['y'] + a['h']) * K)
        d[base[k] + a['page']].insert_link({'kind': fitz.LINK_GOTO, 'from': box, 'page': pg, 'to': fitz.Point(r['x'] * K, r['y'] * K)}); made += 1
print(made, 'links'); d.set_toc(toc); d.set_metadata({'title': 'GSU Connect on a phone', 'subject': 'Every phone screen, state and tap'}); d.save(out, garbage=4, deflate=True); print(out, len(d), 'pages', round(os.path.getsize(out) / 1e6, 1), 'MB')
