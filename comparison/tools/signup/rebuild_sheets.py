"""Rebuild every book sheet whose app captures changed, and report what changed.

Usage: python3 comparison/tools/signup/rebuild_sheets.py [--write] [--base <ref>]

For each `<chapter>/app/<base>-sheet.png` the four app panels are `<base>-{375,375-dark,
320,320-dark}.png`. If any of those differ from the copy at the reference commit (HEAD by default), the sheet is
re-spliced (see splice.py: design panels carried pixel for pixel, app panels replaced).
Prints rebuilt / unchanged / no-quad counts per chapter, plus the bases whose quad no
longer matches any capture the batch tools write.
"""
import glob
import hashlib
import json
import os
import subprocess
import sys

from splice import splice  # noqa: E402  (same directory)

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
BOOK = 'comparison/design-vs-app'
SUF = ['-375.png', '-375-dark.png', '-320.png', '-320-dark.png']


def sha(b):
    return hashlib.sha256(b).digest()


def head_bytes(rel, ref):
    r = subprocess.run(['git', '-C', ROOT, 'show', '%s:%s' % (ref, rel)], capture_output=True)
    return r.stdout if r.returncode == 0 else None


def main(write, ref='HEAD'):
    report = {}
    for sp in sorted(glob.glob(os.path.join(ROOT, BOOK, '*', 'app', '*-sheet.png'))):
        ch = sp.split('/')[-3]
        base = os.path.basename(sp)[:-len('-sheet.png')]
        quad = [os.path.join(ROOT, BOOK, ch, 'app', base + s) for s in SUF]
        if not all(os.path.exists(p) for p in quad):
            report.setdefault(ch, {'rebuilt': [], 'unchanged': [], 'no_quad': []})
            report[ch].setdefault('no_quad', []).append(base)
            continue
        changed = []
        for p in quad:
            rel = os.path.relpath(p, ROOT)
            new = sha(open(p, 'rb').read())
            old = head_bytes(rel, ref)
            if old is None or sha(old) != new:
                changed.append(os.path.basename(p))
        report.setdefault(ch, {'rebuilt': [], 'unchanged': [], 'no_quad': []})
        if not changed:
            report[ch]['unchanged'].append(base)
            continue
        if write:
            splice(sp, quad, sp)
        report[ch]['rebuilt'].append(base)
    tot = {k: len(v['rebuilt']) for k, v in report.items()}
    for ch, v in sorted(report.items()):
        print('%-8s rebuilt %-3d unchanged %-3d no-quad %d' % (ch, len(v['rebuilt']), len(v['unchanged']), len(v['no_quad'])))
        if v['no_quad']:
            print('         no quad:', ', '.join(v['no_quad']))
    print('TOTAL rebuilt:', sum(tot.values()), '| write mode:', bool(write))
    json.dump(report, open('/tmp/ck/sheet_rebuild.json', 'w'))  # scratch


if __name__ == '__main__':
    a = sys.argv
    main('--write' in a, a[a.index('--base') + 1] if '--base' in a else 'HEAD')
