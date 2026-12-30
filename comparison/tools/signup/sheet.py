import sys
from PIL import Image, ImageDraw, ImageFont

# usage: sheet.py <design-light.png> <design-dark.png> <375.png> <375-dark.png>
#                 <320.png> <320-dark.png> <out.png>
# Panels, in order: design, design dark, 375, 375 dark, 320, 320 dark.
design, design_dark, l375, d375, l320, d320, out = sys.argv[1:8]
PANEL_H = 720
GAP = 10
LABEL = 34
def _label_font():
    import os
    for path in (os.environ.get('SHEET_FONT'), '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
                 '/tmp/fonts/fonts/Open_Sans/OpenSans-Bold.ttf'):
        if path and os.path.exists(path):
            return ImageFont.truetype(path, 24)
    return ImageFont.load_default()


FONT = _label_font()

def load(path, crop=None):
    im = Image.open(path).convert('RGB')
    if crop:
        im = im.crop(crop)
    w, h = im.size
    nw = round(w * PANEL_H / h)
    return im.resize((nw, PANEL_H), Image.LANCZOS)

panels = [
    ('design', load(design, (20, 20, 800, 1708))),
    ('design dark', load(design_dark, (20, 20, 800, 1708))),
    ('375', load(l375)),
    ('375 dark', load(d375)),
    ('320', load(l320)),
    ('320 dark', load(d320)),
]
W = sum(p.size[0] for _, p in panels) + GAP * (len(panels) - 1)
canvas = Image.new('RGB', (W, PANEL_H + LABEL), '#f2f4f3')
draw = ImageDraw.Draw(canvas)
x = 0
for label, im in panels:
    canvas.paste(im, (x, LABEL))
    draw.text((x + 6, 5), label, fill='#111', font=FONT)
    x += im.size[0] + GAP
canvas.save(out)
print(out, canvas.size)
