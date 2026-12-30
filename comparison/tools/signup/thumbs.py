"""Design thumbnails for comparison/design-vs-app/build.py.

    python3 comparison/tools/signup/thumbs.py [--design-dir DIR] [--out DIR] [--width 200] [ids...]

Reads the 780x1688 design PNGs (one per design id, `<design-id>.png`) and writes
`<out>/<design-id>.jpg`, 200 px wide by default. build.py reads exactly those
files from /tmp/cmp/thumbs and now refuses to build without them, so this is the
step that closes the loop between "design frames captured" and "design panel on
the page".

Default design dir is the ten frames committed under
comparison/design-vs-app/signup/design; point --design-dir at the renderer's
output (/tmp/ck/sg/design) once design2.mjs has produced a full set.
"""
import argparse
import os
import re
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))  # toolkit → tools → comparison → repo
DEFAULT_DESIGN = os.path.join(REPO, 'comparison', 'design-vs-app', 'signup', 'design')
DEFAULT_OUT = '/tmp/cmp/thumbs'


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--design-dir', default=DEFAULT_DESIGN)
    ap.add_argument('--out', default=DEFAULT_OUT)
    ap.add_argument('--width', type=int, default=200)
    ap.add_argument('--quality', type=int, default=82)
    ap.add_argument('ids', nargs='*', help='design ids (default: every PNG in --design-dir)')
    args = ap.parse_args()

    if not os.path.isdir(args.design_dir):
        sys.exit(f'✗ no design frames at {args.design_dir}')

    if args.ids:
        pngs = [os.path.join(args.design_dir, f'{i}.png') for i in args.ids]
        missing = [p for p in pngs if not os.path.exists(p)]
        if missing:
            sys.exit('✗ missing design frames:\n  ' + '\n  '.join(missing))
    else:
        pngs = sorted(
            os.path.join(args.design_dir, n)
            for n in os.listdir(args.design_dir)
            if n.endswith('.png')
        )

    if not pngs:
        sys.exit(f'✗ no .png design frames in {args.design_dir}')

    os.makedirs(args.out, exist_ok=True)
    for src in pngs:
        # The committed frames are named <row>-<design-id>.png (15-applock-offer);
        # build.py looks them up by atlas id (applock-offer), so the row prefix goes.
        rid = re.sub(r'^\d+-', '', os.path.splitext(os.path.basename(src))[0])
        im = Image.open(src).convert('RGB')
        height = max(1, round(im.height * args.width / im.width))
        thumb = im.resize((args.width, height), Image.LANCZOS)
        dest = os.path.join(args.out, f'{rid}.jpg')
        thumb.save(dest, 'JPEG', quality=args.quality, optimize=True)
        print(f'{rid}: {im.width}x{im.height} → {thumb.width}x{thumb.height}  {dest}')
    print(f'\n{len(pngs)} thumbs in {args.out}')


if __name__ == '__main__':
    main()
