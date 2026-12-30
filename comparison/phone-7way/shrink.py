"""Print-size copies of the shots, so the PDF stays small enough to share."""
import os, sys, glob
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); out = os.environ.get('PDF_IMAGES', '/tmp/phone-small'); os.makedirs(out, exist_ok=True)
for f in glob.glob(out + '/*.jpg'): os.remove(f)
for f in sorted(glob.glob(here + '/shots/*.jpg')):
    i = Image.open(f).convert('RGB'); w = 560; i.resize((w, round(i.height * w / i.width)), Image.LANCZOS).save(os.path.join(out, os.path.basename(f)), quality=80, optimize=True)
print(len(os.listdir(out)), 'images')
