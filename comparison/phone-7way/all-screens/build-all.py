#!/usr/bin/env python3
"""Every reference screen of the six apps, one PDF per app. Usage: build-all.py [App ...]
Env REFS (default /tmp/refs), OUT (default ./dist next to this file), WIDTH, QUALITY."""
import glob, io, os, re, sys, warnings
from concurrent.futures import ProcessPoolExecutor
warnings.filterwarnings('ignore')
import pymupdf
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REFS = os.environ.get('REFS', '/tmp/refs')
OUT = os.environ.get('OUT', f'{HERE}/dist')
WIDTH, QUALITY = int(os.environ.get('WIDTH', 440)), int(os.environ.get('QUALITY', 62))
FONTS = os.environ.get('FONTS', '/tmp/browser-tools/node_modules/@expo-google-fonts/roboto')
REG, BOLD = f'{FONTS}/400Regular/Roboto_400Regular.ttf', f'{FONTS}/700Bold/Roboto_700Bold.ttf'
FOLDER = {'Threads': 'Thread'}
NAMES = {'Y': 'GSU Connect has this', 'P': 'GSU Connect has part of this',
         'O': 'Built in GSU Connect, switched off', 'N': 'Not in GSU Connect'}
rgb = lambda h: tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
COLOR = {'Y': rgb('0b7a4b'), 'P': rgb('b26a00'), 'O': rgb('5b5fc7'), 'N': rgb('c0392b'), 'S': rgb('8a929b')}
INK, GREY, LINE = rgb('111418'), rgb('5f6873'), rgb('d5dade')
W, H, M, COLS, GAP = 1000, 1230, 36, 6, 12
CW = (W - 2 * M - (COLS - 1) * GAP) / COLS
IH = CW * 2556 / 1180
fr, fb = pymupdf.Font(fontfile=REG), pymupdf.Font(fontfile=BOLD)


def load():
    apps, tags = {}, {}
    for f in 'abc':
        app = None
        for line in open(f'{HERE}/sections-{f}.txt'):
            line = line.strip()
            if line.startswith('# '):
                app = apps.setdefault(line[2:], [])
            elif line:
                n, t = line.split('|')
                app.append([int(n), t, 'N'])
    for line in open(f'{HERE}/tags.txt'):
        if line.strip() and line[0] != ';':
            a, k, *nums = line.split()
            for n in nums:
                assert (a, int(n)) not in tags, (a, n)
                tags[a, int(n)] = k
    for a, secs in apps.items():
        for s in secs:
            s[2] = tags.pop((a, s[0]), 'N')
    assert not tags, f'tags without a group: {tags}'
    return apps


def shrink(path):
    im = Image.open(path).convert('RGB')
    im = im.resize((WIDTH, round(im.height * WIDTH / im.width)), Image.LANCZOS)
    b = io.BytesIO()
    im.save(b, 'JPEG', quality=QUALITY, optimize=True, progressive=True)
    return b.getvalue(), im.height / im.width


def wrap(text, width, size, font=fb):
    lines, cur = [], ''
    for w in text.split():
        t = f'{cur} {w}'.strip()
        if font.text_length(t, size) <= width: cur = t
        else: lines.append(cur); cur = w
    return lines + [cur]


class Doc:
    def __init__(s): s.d = pymupdf.open(); s.p = None
    def page(s):
        s.p = s.d.new_page(width=W, height=H)
        s.p.insert_font('R', fontfile=REG); s.p.insert_font('B', fontfile=BOLD)
        return s.p
    def text(s, x, y, t, size, color=INK, bold=False, right=False):
        if right: x -= (fb if bold else fr).text_length(t, size)
        s.p.insert_text((x, y), t, fontname='B' if bold else 'R', fontsize=size, color=color)


def build(app, secs, pool):
    files = {int(re.search(r'(\d+)', os.path.basename(f))[1]): f
             for f in glob.glob(f'{REFS}/{FOLDER.get(app, app)}/screen_*') if f.lower().endswith(('png', 'jpg', 'jpeg', 'webp'))}
    nums = sorted(files)
    assert secs[0][0] <= nums[0]
    imgs = dict(zip(nums, pool.map(shrink, [files[n] for n in nums], chunksize=8)))
    starts = [s[0] for s in secs] + [10 ** 9]
    groups = [dict(title=t, tag=k, nums=[n for n in nums if a <= n < starts[i + 1]], id=i) for i, (a, t, k) in enumerate(secs)]
    assert all(g['nums'] for g in groups), [g['title'] for g in groups if not g['nums']]
    stills = sorted(glob.glob(f'{HERE}/stills/{app}/*.jpg'))
    if stills:
        keys = [f'Still {i + 1}' for i in range(len(stills))]
        imgs.update(zip(keys, map(shrink, stills)))
        groups.append(dict(title='Stills from the video in the folder', tag='S', nums=keys, id=len(groups), still=True))

    # Rows of cells. A short group may share the row its predecessor ends in.
    rows, row = [], []
    for g in groups:
        n, free = len(g['nums']), COLS - len(row)
        if row and not (n <= free and len(wrap(g['title'], n * CW + (n - 1) * GAP, 12.5)) <= 2):
            rows.append(row); row = []
        for i, k in enumerate(g['nums']):
            if len(row) == COLS: rows.append(row); row = []
            row.append((g, i, k))
    rows.append(row)
    pages, cur, y = [], [], 0
    top, bottom = 66, H - 40
    y = top
    for r in rows:
        head = 46 if any(i == 0 for _, i, _ in r) else 6
        need = head + 13 + IH + 10
        if y + need > bottom: pages.append(cur); cur, y = [], top
        cur.append((y, head, r)); y += need
    pages.append(cur)

    doc = Doc(); seen = []
    doc.page()
    for pi, pg in enumerate(pages):
        p = doc.page()
        doc.text(M, 40, app, 15, bold=True)
        g0, i0, _ = pg[0][2][0]
        if i0: doc.text(M + fb.text_length(app, 15) + 14, 40, f"{g0['title']}, continued", 11.5, GREY)
        doc.text(W - M, H - 20, f'{pi + 2} / {len(pages) + 1}', 9.5, GREY, right=True)
        doc.text(M, H - 20, f'Every {app} phone screen in the files', 9.5, GREY)
        for y, head, r in pg:
            for c, (g, i, k) in enumerate(r):
                x = M + c * (CW + GAP)
                if i == 0:
                    g['page'] = pi + 1
                    span = min(len(g['nums']), COLS - c)
                    wd = span * CW + (span - 1) * GAP
                    p.draw_line((x, y + 4), (x + wd, y + 4), color=COLOR[g['tag']], width=1.6)
                    ls = wrap(g['title'], wd, 12.5)
                    assert len(ls) <= 2, g['title']
                    if len(ls) == 1:
                        doc.text(x, y + 20, ls[0], 12.5, bold=True)
                        ty = y + 34
                    else:
                        doc.text(x, y + 17, ls[0], 11.5, bold=True); doc.text(x, y + 30, ls[1], 11.5, bold=True); ty = y + 42
                    if not g.get('still'):
                        lab = NAMES[g['tag']]
                        if g['tag'] == 'O': lab = ('Marketplace' if 'Marketplace' in g['title'] else 'Voice calls') + ' built, switched off'
                        doc.text(x, ty, lab, 9.5, COLOR[g['tag']])
                yy = y + head + 13
                doc.text(x, yy - 4, str(k), 9, GREY)
                data, ratio = imgs[k]
                h = min(CW * ratio, IH); w = h / ratio
                rect = pymupdf.Rect(x, yy, x + w, yy + h)
                p.insert_image(rect, stream=data)
                p.draw_rect(rect, color=LINE, width=.6)
                if k in files: seen.append(k)
    assert sorted(seen) == nums, 'a screen is missing or repeated'

    # Front page: totals, key, contents.
    p = doc.p = doc.d[0]
    doc.text(M, 74, f'{app}: every phone screen', 28, bold=True)
    doc.text(M, 100, f'All {len(nums):,} screens from the {app} phone folder, in their original order. Nothing is left out.', 13, GREY)
    doc.text(M, 119, 'The number above each screen is its number in the folder. The colour shows what GSU Connect has today.', 13, GREY)
    y = 150
    shown = [g for g in groups if not g.get('still')]
    x = M
    for k in 'YPON':
        gs = [g for g in shown if g['tag'] == k]
        if not gs: continue
        t = f"{NAMES[k]}: {len(gs)} group{'s' if len(gs) != 1 else ''}, {sum(len(g['nums']) for g in gs)} screens"
        if x + 16 + fr.text_length(t, 10.5) > W - M: x = M; y += 20
        p.draw_circle((x + 5, y - 4), 5, color=COLOR[k], fill=COLOR[k])
        doc.text(x + 16, y, t, 10.5); x += 16 + fr.text_length(t, 10.5) + 24
    y0 = y + 34
    ncol = 3 if len(groups) > 90 else 2
    rowsn = -(-len(groups) // ncol)
    cw = (W - 2 * M - (ncol - 1) * 26) / ncol
    step = min(22, (H - 40 - y0) / rowsn); fs = min(12, step * .62)
    for i, g in enumerate(groups):
        x, y = M + (i // rowsn) * (cw + 26), y0 + (i % rowsn) * step
        p.draw_circle((x + 4, y - 3.5), 3.6, color=COLOR[g['tag']], fill=COLOR[g['tag']])
        a, b = g['nums'][0], g['nums'][-1]
        rng = f"{a}\u2013{b}" if a != b and not g.get('still') else ('' if g.get('still') else f'{a}')
        doc.text(x + cw, y, rng, fs * .9, GREY, right=True)
        room = cw - 14 - fr.text_length(rng, fs * .9) - 6
        s = fs
        while fr.text_length(g['title'], s) > room: s -= .25
        assert s > 6.5, g['title']
        doc.text(x + 13, y, g['title'], s)
        p.insert_link({'kind': pymupdf.LINK_GOTO, 'from': pymupdf.Rect(x, y - step * .72, x + cw, y + step * .28), 'page': g['page'], 'to': pymupdf.Point(0, 0)})
    doc.d.set_toc([[1, 'Contents', 1]] + [[1, g['title'], g['page'] + 1] for g in groups])
    doc.d.set_metadata({'title': f'{app}: every phone screen', 'author': 'GSU Connect comparison'})
    os.makedirs(OUT, exist_ok=True)
    out = f'{OUT}/{app}-every-screen.pdf'
    doc.d.subset_fonts(); doc.d.save(out, garbage=4, deflate=True, deflate_images=False)
    cnt = {k: (sum(g['tag'] == k for g in shown), sum(len(g['nums']) for g in shown if g['tag'] == k)) for k in 'YPON'}
    print(f'{app}: {len(nums)} screens, {len(shown)} groups, {doc.d.page_count} pages, {os.path.getsize(out) / 1e6:.1f} MB', cnt, flush=True)


if __name__ == '__main__':
    apps = load()
    with ProcessPoolExecutor(2) as pool:
        for a in sys.argv[1:] or apps: build(a, apps[a], pool)
