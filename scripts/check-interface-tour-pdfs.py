"""Check the finished PDF against its manifest and print plan, without a server."""
import json
import sys
from pathlib import Path
import pymupdf
from PIL import Image

folder, pdf_path = Path(sys.argv[1]), Path(sys.argv[2])
report = json.loads((folder / 'manifest.json').read_text())
plan = json.loads((folder / 'pdf-build/book-summary.json').read_text())
book = pymupdf.open(pdf_path)
assert len(book) == plan['plannedPages'], (len(book), plan['plannedPages'])
assert plan['screenshots'] == len(report['manifest'])
assert not book.is_encrypted
ids = [e['file'] for e in report['manifest']]
assert len(ids) == len(set(ids)), 'Duplicate screenshot identifiers'
all_text = '\n'.join(page.get_text() for page in book)
missing = [name for name in ids if name not in all_text]
assert not missing, f'Screenshot identifiers missing/clipped in PDF captions: {missing[:20]}'
for entry in report['manifest']:
    image_path = next((folder / (entry['file'] + ext) for ext in ['.jpg', '.png']
                       if (folder / (entry['file'] + ext)).exists()), None)
    assert image_path, entry['file']
    with Image.open(image_path) as image:
        image.verify()
for chapter in plan['chapters']:
    assert chapter['chapter'] in book[chapter['page'] - 1].get_text(), chapter
empty = [i + 1 for i, page in enumerate(book) if not page.get_text().strip()]
assert not empty, f'Blank pages: {empty}'
print(json.dumps({'pdf': str(pdf_path), 'pages': len(book), 'screenshots': len(ids),
                  'panels': plan['panels'], 'chapters': len(plan['chapters']),
                  'all_caption_ids_present': True, 'source_images_verified': True,
                  'chapter_destinations_verified': True,
                  'bytes': pdf_path.stat().st_size}, indent=2))
