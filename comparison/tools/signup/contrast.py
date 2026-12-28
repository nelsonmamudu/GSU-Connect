import sys
import json
from PIL import Image

# usage: contrast.py <painted.png> <bands|modal>
#
# Contrast of white type over a painted element, measured off a screenshot of the element.
#
# Why this is python and not the page: the same PNG decoded through createImageBitmap +
# getImageData in Chromium reported a field luminance of 0.321 for a card whose pixels, read
# directly, top out at 0.241. Whatever the colour-management step in between is, the number has
# to come from the file the plate is made of, the same way row 87's contrast had to come from a
# screenshot rather than from a fresh element's computed style.
#
# bands  — the element's top and bottom quarters are the field (a colour card's words sit in the
#          middle), and the sample asks for chromatic pixels: a rounded card over a light page
#          paints its own corners white, and a max sweep finds a corner before it finds the
#          gradient.
# modal  — a small pill has no text-free strip, so its field is the most common luminance in it.

path, mode = sys.argv[1], sys.argv[2]
im = Image.open(path).convert('RGB')
if len(sys.argv) > 3 and sys.argv[3]:
    # usage: contrast.py <painted.png> <bands|modal> [x,y,w,h]
    # The crop is in the screenshot's own pixels. Measuring a crop of a page screenshot rather
    # than a screenshot of the element is deliberate: an element screenshot re-composites the
    # node outside the viewport, and it produced a light card's pixels for a tag drawn on a deep
    # indigo one.
    cx, cy, cw, ch = (int(float(v)) for v in sys.argv[3].split(','))
    cx = max(0, cx)
    cy = max(0, cy)
    cw = max(8, min(cw, im.width - cx))
    ch = max(8, min(ch, im.height - cy))
    im = im.crop((cx, cy, cx + cw, cy + ch))
W, H = im.size
px = im.load()


def lin(v):
    v = v / 255.0
    return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4


def lum(c):
    return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2])


pad = round(H * 0.08) if mode == 'bands' else min(4, H // 4)
q = H // 4

# A row that carries type is not a row of the field. Excluding bright pixels by COLOUR was the
# mistake — the anti-aliased edge of a white letter over dark green is a pale green, chromatic
# and bright, and it reads as the lightest point of a card that never gets that light. So the
# rows themselves are dropped: any row with a near-white pixel in it, plus the few rows around
# it, is the words and not the field.
near_white = []
for y in range(H):
    hit = False
    for x in range(W):
        if min(px[x, y]) > 205:
            hit = True
            break
    near_white.append(hit)


def texty(y):
    return any(near_white[j] for j in range(max(0, y - 3), min(H, y + 4)))


hist = {}
field = 0.0
type_ = 0.0
count = 0
for y in range(pad, H - pad):
    skip = texty(y)
    in_field = mode == 'modal' or y < q or y > H - q - 1
    for x in range(pad, W - pad):
        c = px[x, y]
        count += 1
        l = lum(c)
        if in_field:
            if mode == 'bands':
                # the field is the card WITHOUT its words, so rows carrying type are not field
                if not skip and max(c) - min(c) > 90 and l > field:
                    field = l
            else:
                if not skip:
                    bucket = round(l * 51) / 51
                    hist[bucket] = hist.get(bucket, 0) + 1
        elif l > type_:
            type_ = l

if mode == 'modal':
    field = max(hist, key=hist.get) if hist else 1.0
    type_ = 1.0

ratio = (type_ + 0.05) / (field + 0.05) if field < type_ else 1.0
print(json.dumps({'field': round(field, 4), 'type': round(type_, 4), 'ratio': round(ratio, 3), 'px': count}))
