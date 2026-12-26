"""Adds page numbers and bookmarks to the PDF from build-compare.mjs and saves it.

    python3 comparison/phone-7way/finish-compare.py <out.pdf>
"""
import json, os, sys
import pymupdf

parts = os.environ.get("CMP_PARTS", "/tmp/compare-parts")
doc = pymupdf.open(f"{parts}/compare.pdf")
for number, page in enumerate(doc, 1):
    if number > 1:
        page.insert_text((page.rect.width - 60, page.rect.height - 9), f"{number} / {len(doc)}", fontsize=8, color=(0.36, 0.42, 0.38))
doc.set_toc([[1, "Summary and contents", 1]] + [[1, title, page] for title, page in json.load(open(f"{parts}/sections.json"))])
doc.set_metadata({"title": "GSU Connect phone comparison", "author": "GSU Connect"})
doc.save(sys.argv[1], garbage=4, deflate=True)
print(len(doc), "pages", round(os.path.getsize(sys.argv[1]) / 1e6, 1), "MB")
