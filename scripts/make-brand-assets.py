#!/usr/bin/env python3
"""Cut the GSU Connect tile out of the supplied logo sheet and write every
icon, splash and launcher the app ships.

The art is not redrawn: `assets/brand/gsu-connect-logo-sheet.png` is the
designer's sheet (six variants), and this script crops the light tile, the
dark-mode tile and the black-and-white tile from it, then scales them.

Run:  python3 scripts/make-brand-assets.py
Needs Pillow only.
"""
from __future__ import annotations

import glob
import os
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHEET = os.path.join(ROOT, 'assets', 'brand', 'gsu-connect-logo-sheet.png')

# Tile crops in the sheet, measured from the pixels of the page (each tile is
# a 300 px rounded square): (left, top, right, bottom).
LIGHT = (125, 65, 415, 355)
DARK = (125, 640, 415, 930)
MONO = (660, 1185, 950, 1475)
# The sheet's "Green splash" cell: the same mark drawn as a white tile, which
# is what the design puts on the launch wash (screens 1-5 sit on green).
WHITE = (660, 60, 960, 360)

RADIUS = 0.232  # a hair inside the sheet's own rounding, so no page shows
BRAND = '#0a7a4f'  # the light tile's mid green, for flat splash ground
LIGHT_BG = '#ffffff'  # the app canvas, so the splash and the first paint match
DARK_BG = '#000000'

# Android launcher densities: folder, legacy icon, adaptive layer (108 dp).
DENSITIES = [
    ('mipmap-ldpi', 36, 81),
    ('mipmap-mdpi', 48, 108),
    ('mipmap-hdpi', 72, 162),
    ('mipmap-xhdpi', 96, 216),
    ('mipmap-xxhdpi', 144, 324),
    ('mipmap-xxxhdpi', 192, 432),
]


def load_tile(box):
    sheet = Image.open(SHEET).convert('RGB')
    tile = sheet.crop(box)
    side = min(tile.size)
    return tile.crop((0, 0, side, side))


def rounded_mask(size, radius_ratio=RADIUS):
    big = 4  # draw the mask large and shrink it, so the corners stay smooth
    mask = Image.new('L', (size * big, size * big), 0)
    draw = ImageDraw.Draw(mask)
    r = int(size * big * radius_ratio)
    draw.rounded_rectangle((0, 0, size * big - 1, size * big - 1), radius=r, fill=255)
    return mask.resize((size, size), Image.LANCZOS)


def circle_mask(size):
    big = 4
    mask = Image.new('L', (size * big, size * big), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, size * big - 1, size * big - 1), fill=255)
    return mask.resize((size, size), Image.LANCZOS)


def rounded(tile, size):
    """The tile as the design draws it: rounded corners, transparent outside."""
    out = tile.resize((size, size), Image.LANCZOS).convert('RGBA')
    out.putalpha(rounded_mask(size))
    return out


def circle(tile, size):
    out = tile.resize((size, size), Image.LANCZOS).convert('RGBA')
    out.putalpha(circle_mask(size))
    return out


def square(tile, size):
    return tile.resize((size, size), Image.LANCZOS).convert('RGBA')


def bubble_alpha(tile):
    """The speech bubble (white field, cap and tassel) as a 0-255 alpha.

    The bubble is the only light object on the green tile. Anything that can be
    reached from the edge without crossing its white outline is outside; what
    is left - the white field and the cap sealed inside it - is the mark.
    """
    side = tile.size[0]
    px = tile.load()
    white = [[False] * side for _ in range(side)]
    for y in range(side):
        for x in range(side):
            r, g, b = px[x, y]
            white[y][x] = r > 222 and g > 230 and b > 224

    outside = [[False] * side for _ in range(side)]
    queue = []
    for x in range(side):
        for y in (0, side - 1):
            if not white[y][x]:
                outside[y][x] = True
                queue.append((x, y))
    for y in range(side):
        for x in (0, side - 1):
            if not white[y][x] and not outside[y][x]:
                outside[y][x] = True
                queue.append((x, y))
    while queue:
        x, y = queue.pop()
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < side and 0 <= ny < side and not outside[ny][nx] and not white[ny][nx]:
                outside[ny][nx] = True
                queue.append((nx, ny))

    alpha = Image.new('L', (side, side), 0)
    apx = alpha.load()
    for y in range(side):
        for x in range(side):
            if not outside[y][x]:
                apx[x, y] = 255
    # The page behind the tile's rounded corners is white too; keep the mark
    # off it. Nothing of the bubble comes near this inset.
    inner = Image.new('L', (side, side), 0)
    m = int(side * 0.05)
    ImageDraw.Draw(inner).rectangle((m, m, side - m - 1, side - m - 1), fill=255)
    alpha = ImageChops.multiply(alpha, inner)
    return alpha.filter(ImageFilter.GaussianBlur(0.8))


def gradient_by_corners(tile, hole):
    """The tile's own gradient with no bubble in it: a two-axis ramp through the
    four corners, sampled on green just inside the sheet's rounded corner."""
    side = tile.size[0]
    px = tile.load()
    m = int(side * 0.12)
    corners = [(m, m), (side - m - 1, m), (m, side - m - 1), (side - m - 1, side - m - 1)]
    colours = [px[x, y] for x, y in corners]
    out = Image.new('RGB', (side, side))
    opx = out.load()
    for y in range(side):
        fy = y / (side - 1)
        for x in range(side):
            fx = x / (side - 1)
            top = [colours[0][i] + (colours[1][i] - colours[0][i]) * fx for i in range(3)]
            bot = [colours[2][i] + (colours[3][i] - colours[2][i]) * fx for i in range(3)]
            opx[x, y] = tuple(int(top[i] + (bot[i] - top[i]) * fy) for i in range(3))
    return out


def bubble_mark(tile, alpha):
    """The bubble alone, on transparency — the adaptive foreground."""
    side = tile.size[0]
    out = tile.convert('RGBA').copy()
    out.putalpha(alpha)
    return out


def cap_alpha(tile, bubble):
    """The graduation cap, as a hole knocked out of the bubble for the themed icon."""
    side = tile.size[0]
    px = tile.load()
    bpx = bubble.load()
    cap = Image.new('L', (side, side), 0)
    cpx = cap.load()
    for y in range(side):
        for x in range(side):
            if bpx[x, y] < 128:
                continue
            r, g, b = px[x, y]
            # Anything inside the bubble that is not the white field: the dark
            # green cap and the gold tassel (and the soft shadow under it).
            if not (r > 200 and g > 210 and b > 205):
                cpx[x, y] = 255
    cap = cap.filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(0.6))
    return cap


def monochrome(tile, bubble):
    """A one-colour silhouette for Android's themed icons: the bubble, with the
    cap knocked out so the mark still reads when the launcher recolours it."""
    side = tile.size[0]
    cap = cap_alpha(tile, bubble)
    out = Image.new('RGBA', (side, side), (255, 255, 255, 0))
    white = Image.new('RGBA', (side, side), (255, 255, 255, 255))
    white.putalpha(bubble)
    out.alpha_composite(white)
    hole = Image.new('RGBA', (side, side), (255, 255, 255, 0))
    clear = Image.new('RGBA', (side, side), (0, 0, 0, 255))
    clear.putalpha(cap)
    # Cut the cap out by scaling its alpha down to zero.
    apx = out.load()
    cpx = cap.load()
    for y in range(side):
        for x in range(side):
            r, g, b, a = apx[x, y]
            k = cpx[x, y]
            if k:
                apx[x, y] = (r, g, b, max(0, a - k))
    return out


def splash(size, tile, ground):
    out = Image.new('RGB', (size, size), ground)
    mark = int(size * 0.30)
    art = rounded(tile, mark)
    out.paste(art, ((size - mark) // 2, (size - mark) // 2), art)
    return out


def write(img, path, **save):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path, **save)
    print('  ', os.path.relpath(path, ROOT), img.size)


def main():
    if not os.path.exists(SHEET):
        sys.exit(f'missing {SHEET}')
    light = load_tile(LIGHT)
    dark = load_tile(DARK)
    white = load_tile(WHITE)
    bw = load_tile(MONO)

    print('app tiles')
    write(rounded(light, 1024), os.path.join(ROOT, 'public', 'icon.png'))
    write(rounded(light, 256), os.path.join(ROOT, 'public', 'icon-tile.png'))
    write(rounded(dark, 256), os.path.join(ROOT, 'public', 'icon-tile-dark.png'))
    write(rounded(white, 256), os.path.join(ROOT, 'public', 'icon-tile-white.png'))
    write(square(light, 1024), os.path.join(ROOT, 'assets', 'icon.png'))
    write(square(light, 1024), os.path.join(ROOT, 'resources', 'icon.png'))

    print('splash')
    write(splash(2732, light, LIGHT_BG), os.path.join(ROOT, 'assets', 'splash.png'))
    write(splash(2732, light, LIGHT_BG), os.path.join(ROOT, 'resources', 'splash.png'))
    write(splash(2732, dark, DARK_BG), os.path.join(ROOT, 'resources', 'splash-dark.png'))
    write(splash(2732, dark, DARK_BG), os.path.join(ROOT, 'assets', 'splash-dark.png'))

    print('favicon')
    fav = rounded(light, 48)
    write(fav, os.path.join(ROOT, 'public', 'favicon.ico'), sizes=[(48, 48), (32, 32), (16, 16)])
    root_icon = rounded(light, 256)
    write(root_icon, os.path.join(ROOT, 'favicon.ico'),
          sizes=[(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)])
    write(rounded(light, 180), os.path.join(ROOT, 'public', 'apple-touch-icon.png'))
    write(rounded(light, 512), os.path.join(ROOT, 'public', 'landing', 'icon.png'))

    print('android launcher')
    alpha = bubble_alpha(light)
    field = gradient_by_corners(light, alpha)
    fg = bubble_mark(light, alpha)
    mono = monochrome(light, alpha)
    res = os.path.join(ROOT, 'android', 'app', 'src', 'main', 'res')
    for folder, legacy, adaptive in DENSITIES:
        write(rounded(light, legacy), os.path.join(res, folder, 'ic_launcher.png'), optimize=True)
        write(circle(light, legacy), os.path.join(res, folder, 'ic_launcher_round.png'), optimize=True)
        write(square(field, adaptive), os.path.join(res, folder, 'ic_launcher_background.png'), optimize=True)
        fg_big = fg.resize((int(adaptive * 0.74), int(adaptive * 0.74)), Image.LANCZOS)
        canvas = Image.new('RGBA', (adaptive, adaptive), (255, 255, 255, 0))
        off = (adaptive - fg_big.size[0]) // 2
        canvas.paste(fg_big, (off, off), fg_big)
        write(canvas, os.path.join(res, folder, 'ic_launcher_foreground.png'), optimize=True)
        mono_big = mono.resize((int(adaptive * 0.74), int(adaptive * 0.74)), Image.LANCZOS)
        mcanvas = Image.new('RGBA', (adaptive, adaptive), (255, 255, 255, 0))
        mcanvas.paste(mono_big, (off, off), mono_big)
        write(mcanvas, os.path.join(res, folder, 'ic_launcher_monochrome.png'), optimize=True)

    print('android splash (same sizes as the files already there)')
    for path in sorted(glob.glob(os.path.join(res, 'drawable*', 'splash.png'))):
        size = Image.open(path).size
        night = '-night' in path
        art = splash(max(size), dark if night else light, DARK_BG if night else LIGHT_BG)
        art = art.resize(size, Image.LANCZOS)
        write(art, path, optimize=True)


if __name__ == '__main__':
    main()
