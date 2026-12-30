"""Re-cut the side-by-side site's GSU Connect tiles for every screen re-shot after the font fix.

Input: /tmp/ck/gplan.json - site tile id -> the repo file its light and dark tiles were
made from. The render recipe is the one that reproduces the committed blobs byte for byte:
LANCZOS to 780x1690 for `<theme>/l/g`, 400x866 for `<theme>/s/g`, WEBP quality 82 method 6.

A source counts as changed when it differs from its copy at the font-fix commit (8d6d7fb),
so the launch tiles that already landed in site 61b2aa5 are skipped. Every candidate tile
is also compared against the blob the site already carries and skipped when equal, which is
what keeps the patch to the screens that really moved. `site/pictures.sha256` is edited in
place on the lines whose second field is the path written - the file is not path-sorted, so
regenerating it would reshuffle 11k unrelated lines.

Usage: python3 comparison/tools/site/recut_tiles.py --plan /tmp/ck/gplan.json --site /tmp/sbs7 [--write] [--base 8d6d7fb]

`--plan` is the id -> source map written by the PDF row audit: each paired Door Book row's
site tile id with the repo file its light and dark tiles came from (built while preparing the
side-by-side site; see comparison/design-vs-app/recapture-2026-12-28.md for the shape).
"""
import hashlib
import json
import os
import subprocess
import sys
from collections import Counter

from PIL import Image

ROOT = '/home/user/GSU-Connect'
BIG, SMALL = (780, 1690), (400, 866)


def sha(path):
    return hashlib.sha256(open(path, 'rb').read()).digest()


def main(write, site, base, plan_path):
    plan = json.load(open(plan_path))
    manifest = os.path.join(site, 'site/pictures.sha256')
    lines = open(manifest).read().splitlines()
    index = {}
    for i, ln in enumerate(lines):
        parts = ln.split()
        if len(parts) == 2:
            index.setdefault(parts[1], i)
    changed_src, written, identical, missing_line, no_src = set(), [], [], [], []

    def source_changed(rel):
        r = subprocess.run(['git', '-C', ROOT, 'show', '%s:%s' % (base, rel)], capture_output=True)
        if r.returncode:
            return True                      # the file is new since the base commit
        return hashlib.sha256(r.stdout).digest() != sha(os.path.join(ROOT, rel))

    for tid, v in sorted(plan.items()):
        if v['kind'] != 'path':
            continue
        for theme, key in (('l', 'L'), ('d', 'D'), ('ls', 'L'), ('ds', 'D')):
            src = v[key]
            if not src or not os.path.exists(src):
                if theme in ('l', 'd'):
                    no_src.append((tid, key))
                continue
            rel = os.path.relpath(src, ROOT)
            if not source_changed(rel):
                continue
            changed_src.add(rel)
            folder = ('d/' if theme in ('d', 'ds') else '') + ('l/' if theme in ('l', 'd') else 's/') + 'g/'
            target = 'site/i/%s%s.webp' % (folder, tid)
            size = BIG if theme in ('l', 'd') else SMALL
            dst = os.path.join(site, target)
            with Image.open(src) as im:
                im.convert('RGB').resize(size, Image.LANCZOS).save('/tmp/ck/tile.webp', 'WEBP', quality=82, method=6)
            new = open('/tmp/ck/tile.webp', 'rb').read()
            old = open(dst, 'rb').read() if os.path.exists(dst) else None
            if old == new:
                identical.append(target)
                continue
            if target not in index:
                missing_line.append(target)
            if write:
                if old is None:
                    os.makedirs(os.path.dirname(dst), exist_ok=True)
                open(dst, 'wb').write(new)
                digest = hashlib.sha256(new).hexdigest()
                if target in index:
                    i = index[target]
                    lines[i] = '%s  %s' % (digest, lines[i].split()[1])
            written.append(target)
    ids = sorted({t.split('/')[-1][:-5] for t in written})
    print('sources changed since %s: %d capture files' % (base, len(changed_src)))
    print('tiles written: %d  (of %d candidates; %d already identical on the site)' % (len(written), len(written) + len(identical), len(identical)))
    print('distinct ids re-cut: %d' % len(ids))
    print('written lines missing from the manifest:', missing_line[:6], len(missing_line))
    print('paired rows with no source at all:', no_src[:4], len(no_src))
    if write:
        open(manifest, 'w').write('\n'.join(lines) + '\n')
        print('manifest lines: %d (rewrote %d hashes)' % (len(lines), len(written)))
        json.dump({'ids': ids, 'files': sorted(written)}, open('/tmp/ck/tile_write.json', 'w'))
    else:
        json.dump({'ids': ids, 'files': sorted(written)}, open('/tmp/ck/tile_dry.json', 'w'))


if __name__ == '__main__':
    a = sys.argv
    if '--plan' not in a:
        raise SystemExit(__doc__)
    main('--write' in a, a[a.index('--site') + 1] if '--site' in a else '/tmp/sbs7',
         a[a.index('--base') + 1] if '--base' in a else '8d6d7fb', a[a.index('--plan') + 1])
