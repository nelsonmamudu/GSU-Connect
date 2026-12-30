"""Character-level version of the page check.

pymupdf's span boxes include the trailing space at the end of a wrapped line,
which can reach a point or so past the text column although nothing is painted
there. This pass uses the raw dict's per-character boxes and skips whitespace,
so it measures ink.
"""
import sys
import pymupdf

MM = 72 / 25.4
SIDE, HEAD, FOOT = 12 * MM, 13 * MM, 17 * MM
TOL = 0.5
OVERLAP = 2.0


def page_items(page):
    images = [pymupdf.Rect(i['bbox']) for i in page.get_image_info()
              if i['bbox'][2] - i['bbox'][0] > 2 and i['bbox'][3] - i['bbox'][1] > 2]
    chars = []
    for block in page.get_text('rawdict')['blocks']:
        if block['type'] != 0:
            continue
        for line in block['lines']:
            for span in line['spans']:
                for ch in span['chars']:
                    if ch['c'].strip():
                        chars.append((pymupdf.Rect(ch['bbox']), ch['c'], span.get('text', '')))
    return images, chars


def is_furniture(r, box):
    return r.y1 <= HEAD + TOL or r.y0 >= box.y1 - FOOT - TOL


def check(path, tol=TOL):
    doc = pymupdf.open(path)
    failures = []
    for number, page in enumerate(doc, start=1):
        box = page.rect
        left, right = SIDE, box.x1 - SIDE
        top, bottom = HEAD, box.y1 - FOOT
        images, chars = page_items(page)
        outside, on_plate = [], []
        for r, ch, text in chars:
            if is_furniture(r, box):
                continue
            if r.x0 < left - tol or r.x1 > right + tol or r.y0 < top - tol or r.y1 > bottom + tol:
                outside.append((ch, text[:60], [round(v, 2) for v in r]))
                continue
            for img in images:
                hit = r & img
                if not hit.is_empty and hit.width >= OVERLAP and hit.height >= OVERLAP:
                    on_plate.append((ch, text[:60], [round(v, 2) for v in r], [round(v, 2) for v in img]))
                    break
        if outside or on_plate:
            failures.append((number, outside, on_plate))
    return doc.page_count, failures


if __name__ == '__main__':
    for path in sys.argv[1:]:
        pages, failures = check(path)
        outside = sum(1 for _, o, _ in failures if o)
        plate = sum(1 for _, _, p in failures if p)
        print(f'{path}: pages {pages}, failing {len(failures)} (outside {outside}, under-plate {plate})')
        for n, o, p in failures[:10]:
            print(f'   p{n}: outside {len(o)} under-plate {len(p)}', o[:2], p[:1])
