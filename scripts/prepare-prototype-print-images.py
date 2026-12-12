"""Lossy print copies, preserving every pixel dimension and the original captures.

Pillow is local; no images are uploaded. The PDF builder prefers these web/ copies.
"""
import json
import sys
from pathlib import Path
from PIL import Image

root = Path(sys.argv[1] if len(sys.argv) > 1 else 'qa-tour/prototype')
report = json.loads((root / 'manifest.json').read_text())
(root / 'web').mkdir(exist_ok=True)
original_bytes = print_bytes = 0
for entry in report['manifest']:
    source = next((root / (entry['file'] + ext) for ext in ['.jpg', '.png']
                   if (root / (entry['file'] + ext)).exists()))
    target = root / 'web' / (entry['file'] + '.jpg')
    if not target.exists() or target.stat().st_mtime < source.stat().st_mtime:
        with Image.open(source) as image:
            image.convert('RGB').save(target, 'JPEG', quality=80, optimize=True)
    original_bytes += source.stat().st_size
    print_bytes += target.stat().st_size
print(json.dumps({'images': len(report['manifest']), 'original_bytes': original_bytes,
                  'print_bytes': print_bytes, 'pixel_dimensions_preserved': True}, indent=2))
