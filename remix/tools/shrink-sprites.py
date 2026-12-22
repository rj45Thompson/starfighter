# render-sprites.mjs leaves 4x PNGs; this halves them twice (Lanczos) into the final webp sprites and deletes the PNGs
import glob, os
from PIL import Image
for f in glob.glob(os.path.join(os.path.dirname(__file__), '..', 'art', '*', '*.4x.png')):
    im = Image.open(f); im = im.resize((max(1, im.width // 4), max(1, im.height // 4)), Image.LANCZOS)
    im.save(f.replace('.4x.png', '.webp'), quality=88); os.remove(f); print(os.path.basename(f), im.size)
