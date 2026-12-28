import sys
import json
from PIL import Image

# usage: contrast.py <painted.png> <bands|modal|tint>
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
# tint   — either direction: a chip whose SURFACE is the light thing and whose type is the dark
#          thing (a 'Get' pill painted brand-green on brand-soft, a gold badge on gold at 20%).
#          modal cannot be used for it, because modal hard-codes white type and would report the
#          soft surface against white — a ratio about a colour that is not on the screen.  Here the
#          field is the most common luminance and the type is the darkest one found inside the crop:
#          a page corner leaking past a rounded chip is brighter than both, so it cannot be
#          mistaken for the ink, which is the failure modal was written against.

path, mode = sys.argv[1], sys.argv[2]
im = Image.open(path).convert('RGB')
if len(sys.argv) > 3 and sys.argv[3]:
    # usage: contrast.py <painted.png> <bands|modal|tint> [x,y,w,h]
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
# Which runs of near-white are words, and which are the page showing through the card's
# rounded corners. A row was dropped for containing ANY near-white pixel, which dropped every
# row of a card whose corners sit on a light page: the sample came back with no field at all,
# field L stayed 0.000, and white type over L=0 is the arithmetic for white over BLACK — 21:1,
# a number about a card that was never measured. So a near-white run counts as type only when
# it is inside the card (not touching the inset edges) and short enough to be a letter stroke.
inset = round(W * 0.08)
near_white = []
for y in range(H):
    hit = False
    x = inset
    while x < W - inset:
        if min(px[x, y]) > 205:
            run_start = x
            while x < W - inset and min(px[x, y]) > 205:
                x += 1
            if x - run_start <= round((W - 2 * inset) * 0.35):
                hit = True
                break
        else:
            x += 1
    near_white.append(hit)


def texty(y):
    return any(near_white[j] for j in range(max(0, y - 3), min(H, y + 4)))


hist = {}
field = 0.0
neutral = 0.0
type_ = 0.0
dark = 1.0
bright = 0.0
count = 0
field_px = 0
for y in range(pad, H - pad):
    skip = texty(y)
    in_field = mode in ('modal', 'tint') or y < q or y > H - q - 1
    for x in range(pad, W - pad):
        c = px[x, y]
        count += 1
        l = lum(c)
        if in_field:
            if mode == 'bands':
                # the field is the card WITHOUT its words, so rows carrying type are not field
                if not skip:
                    field_px += 1
                    if l > neutral:
                        neutral = l
                    if max(c) - min(c) > 90 and l > field:
                        field = l
            else:
                if not skip:
                    bucket = round(l * 51) / 51
                    hist[bucket] = hist.get(bucket, 0) + 1
        elif l > type_:
            type_ = l
        if mode == 'tint':
            if l < dark:
                dark = l
            if l > bright:
                bright = l

if mode == 'modal':
    field = max(hist, key=hist.get) if hist else 1.0
    type_ = 1.0
    # For a pill the evidence is the size of the winning bucket, not the number of pixels read:
    # a pill is mostly its own surface, so if no luminance repeats there the sample is not a field.
    field_px = hist.get(field, 0)

if mode == 'tint':
    # The ink is on the far side of the field from the page: dark type on a light chip, light type
    # on a dark one.  Choosing the extreme AWAY from the field is also what protects the light case
    # from a white corner leaking past a pill's rounded ends, which is the error modal exists to
    # avoid - and it is what makes one mode answer for both themes, which the app insists on having.
    field = max(hist, key=hist.get) if hist else 1.0
    field_px = hist.get(field, 0)
    type_ = dark if field >= 0.5 else bright

# A near-achromatic card — the ink gradient is grey on grey — has no pixel whose max-min
# exceeds 90, so the chromatic sample comes back empty and field stays 0.000. Reporting
# white on L=0 as 21:1 would be a number with nothing behind it: it is the ratio against
# black, not against the card. So when the chromatic sample finds nothing, the lightest
# non-type pixel of any colour is used instead, and the answer says it did.
note = ''
if mode == 'bands' and field == 0.0 and neutral > 0.0:
    field = neutral
    note = 'achromatic fallback: no pixel cleared the chroma gate, so this is the lightest ' \
           'non-type pixel of any colour, not the lightest chromatic one'

if mode == 'tint':
    hi, lo = max(field, type_), min(field, type_)
    ratio = (hi + 0.05) / (lo + 0.05)
else:
    ratio = (type_ + 0.05) / (field + 0.05) if field < type_ else 1.0
out = {'field': round(field, 4), 'type': round(type_, 4), 'ratio': round(ratio, 3), 'px': count,
       'fp': field_px}
if note:
    out['note'] = note
print(json.dumps(out))
