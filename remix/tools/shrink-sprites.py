# render-sprites.mjs leaves 4x PNGs; this halves them twice (Lanczos) into the final webp sprites and deletes the PNGs
import glob, os
import numpy as np
from PIL import Image
def lift_emerald(im):   # the gem has to read as green at 17 px: push the green parts (hue 70-175) to a vivid emerald, leave the ore matrix dark
    a = np.asarray(im.convert('RGBA')).astype(np.float32) / 255; rgb = a[..., :3]; mx = rgb.max(-1); mn = rgb.min(-1); d = mx - mn + 1e-6
    h = np.where(mx == rgb[..., 0], ((rgb[..., 1] - rgb[..., 2]) / d) % 6, np.where(mx == rgb[..., 1], (rgb[..., 2] - rgb[..., 0]) / d + 2, (rgb[..., 0] - rgb[..., 1]) / d + 4)) * 60
    green = ((h > 70) & (h < 175) & (mx - mn > .06)).astype(np.float32)[..., None]
    boost = np.stack([rgb[..., 0] * .55, np.clip(rgb[..., 1] * 1.6 + .12, 0, 1), np.clip(rgb[..., 2] * .85 + .08, 0, 1)], -1)
    out = rgb * (1 - green) + boost * green; a[..., :3] = np.clip(out, 0, 1)
    return Image.fromarray((a * 255).astype(np.uint8), 'RGBA')
for f in glob.glob(os.path.join(os.path.dirname(__file__), '..', 'art', '*', '*.4x.png')):
    im = Image.open(f); im = im.resize((max(1, im.width // 4), max(1, im.height // 4)), Image.LANCZOS)
    if os.path.basename(f).startswith('gem'): im = lift_emerald(im)
    im.save(f.replace('.4x.png', '.webp'), quality=88); os.remove(f); print(os.path.basename(f), im.size)
