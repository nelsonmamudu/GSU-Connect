import sys
from PIL import Image

# usage: crop.py <in.png> <x,y,w,h> <out.png> — the harness's debug view of a contrast sample.
im = Image.open(sys.argv[1]).convert('RGB')
x, y, w, h = (int(float(v)) for v in sys.argv[2].split(','))
im.crop((max(0, x), max(0, y), min(im.width, x + w), min(im.height, y + h))).save(sys.argv[3])
print(sys.argv[3], 'saved')
