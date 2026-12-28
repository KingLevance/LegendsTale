"""Gives each icon that isn't already so a 256-colour palette (a fifth of the size). Run after make-icons.cjs. Needs Pillow."""
import glob, os
from PIL import Image

for f in glob.glob(os.path.join(os.path.dirname(__file__), '..', 'assets', 'icons', '*.png')):
    if os.path.basename(f).startswith('pet_'):
        continue  # (Smoke and glow: they go blotchy.)
    im = Image.open(f)
    if im.mode != 'P':
        im.convert('RGBA').quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG).save(f, optimize=True)
