"""Rebuild a comparison sheet without touching its design panels.

The book's paired rows show a 6-panel sheet (design, design dark, 375, 375 dark, 320,
320 dark) built by comparison/tools/signup/sheet.py. Only the four app panels may change
when a row is re-captured, so this splices: it reads the committed sheet, lifts the two
design panels out of it pixel for pixel, and re-composes them next to the new captures
using sheet.py's own geometry (PANEL_H 720, GAP 10, LABEL 34, DejaVu Sans Bold 24 labels).

Feeding it the OLD captures must reproduce the committed sheet exactly - that is the
self-test, and it is what makes it safe to use on the rows whose sheet cannot be
re-derived from the plates that are committed today.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

PANEL_H, GAP, LABEL = 720, 10, 34
BG = (242, 244, 243)
def _label_font():
    for path in (os.environ.get('SHEET_FONT'), '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
                 '/tmp/fonts/fonts/Open_Sans/OpenSans-Bold.ttf'):
        if path and os.path.exists(path):
            return ImageFont.truetype(path, 24)
    return ImageFont.load_default()


FONT = _label_font()
LABELS = ['design', 'design dark', '375', '375 dark', '320', '320 dark']


def panel_boxes(im):
    """Runs of columns that hold panel pixels, i.e. are not pure canvas background."""
    a = np.asarray(im.convert('RGB'), dtype=np.int16)[LABEL:]
    gap = np.all(a == np.array(BG, dtype=np.int16), axis=(0, 2))
    runs, x = [], None
    for i, g in enumerate(gap):
        if not g and x is None:
            x = i
        elif g and x is not None:
            runs.append((x, i))
            x = None
    if x is not None:
        runs.append((x, len(gap)))
    return [(a0, a1 - 1) for a0, a1 in runs]


def scaled(path):
    im = Image.open(path).convert('RGB')
    w, h = im.size
    return im.resize((round(w * PANEL_H / h), PANEL_H), Image.LANCZOS)


def splice(sheet, app_paths, out):
    base = Image.open(sheet).convert('RGB')
    boxes = panel_boxes(base)
    if len(boxes) < 2 + len(app_paths):
        raise SystemExit('unexpected panel layout in %s: %d boxes' % (sheet, len(boxes)))
    keep = [base.crop((a, LABEL, b + 1, LABEL + PANEL_H)) for a, b in boxes[:2]]
    panels = keep + [scaled(p) for p in app_paths]
    W = sum(p.size[0] for p in panels) + GAP * (len(panels) - 1)
    canvas = Image.new('RGB', (W, PANEL_H + LABEL), '#f2f4f3')
    draw = ImageDraw.Draw(canvas)
    x = 0
    for label, im in zip(LABELS, panels):
        canvas.paste(im, (x, LABEL))
        draw.text((x + 6, 5), label, fill='#111', font=FONT)
        x += im.size[0] + GAP
    canvas.save(out)
    return canvas.size


if __name__ == '__main__':
    import glob
    import os
    import subprocess
    import tempfile

    if sys.argv[1:] and sys.argv[1] == 'selftest':
        # Every sheet must reproduce byte-for-byte from its own committed inputs.
        base = sys.argv[2] if len(sys.argv) > 2 else '8d6d7fb'
        root = subprocess.run(['git', 'rev-parse', '--show-toplevel'],
                              capture_output=True, text=True).stdout.strip()
        n = exact = 0
        for sp in sorted(glob.glob(os.path.join(root, 'comparison/design-vs-app/*/app/*-sheet.png'))):
            ch, base_name = sp.split('/')[-3], os.path.basename(sp)[:-len('-sheet.png')]
            tmp = os.path.join(tempfile.gettempdir(), 'splice-selftest')
            os.makedirs(tmp, exist_ok=True)
            want = {'sheet': '%s-sheet.png' % base_name}
            want.update({'l375': '%s-375.png' % base_name, 'd375': '%s-375-dark.png' % base_name,
                         'l320': '%s-320.png' % base_name, 'd320': '%s-320-dark.png' % base_name})
            rel = {k: 'comparison/design-vs-app/%s/app/%s' % (ch, v) for k, v in want.items()}
            ok = True
            for k, r in rel.items():
                got = subprocess.run(['git', 'show', '%s:%s' % (base, r)], capture_output=True, cwd=root)
                if got.returncode:
                    ok = False
                    break
                open(os.path.join(tmp, k + '.png'), 'wb').write(got.stdout)
            if not ok:
                print('  skip (no quad at %s): %s' % (base, os.path.relpath(sp, root)))
                continue
            n += 1
            out = os.path.join(tmp, 'rebuilt.png')
            splice(os.path.join(tmp, 'sheet.png'), [os.path.join(tmp, k + '.png') for k in ('l375', 'd375', 'l320', 'd320')], out)
            if open(out, 'rb').read() == open(os.path.join(tmp, 'sheet.png'), 'rb').read():
                exact += 1
            else:
                print('  differs:', os.path.relpath(sp, root))
        print('self-test against %s: %d sheets with a full quad, %d reproduce byte-for-byte' % (base, n, exact))
        raise SystemExit(0 if exact == n else 1)
    if len(sys.argv) != 7:
        raise SystemExit(__doc__)
    print(splice(sys.argv[1], sys.argv[2:6], sys.argv[6]))
