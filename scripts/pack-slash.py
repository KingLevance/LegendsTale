"""Packs the thrown slash (src/world/fxAtlas3.ts): a clean crescent from "Slash Effect Collection" by MetaShinryu, CC0
   (opengameart.org/content/slash-effect-collection), grey on black, laid the way it flies (up).
   Run: python3 -I scripts/pack-slash.py <Slash Effect Collection.zip>"""
import base64, io, sys, zipfile
from PIL import Image

T = 512
im = Image.open(io.BytesIO(zipfile.ZipFile(sys.argv[1]).read('Slash Effect Collection/Big/Slash symmetrical.png'))).convert('RGBA')
black = Image.new('RGBA', im.size, (0, 0, 0, 255))
black.alpha_composite(im)
moon = black.convert('L').rotate(90, expand=True).resize((480, 170), Image.LANCZOS)
tile = Image.new('L', (T, T), 0)
tile.paste(moon, (16, 171))
buf = io.BytesIO()
tile.save(buf, 'JPEG', quality=88, optimize=True, progressive=False)
out = f'''/* The thrown slash, packed by scripts/pack-slash.py (generated, not edited): a crescent from "Slash Effect Collection" by
   MetaShinryu (OpenGameArt, CC0). Grey on black, flying up the picture. One tile, {T}x{T}, baseline JPEG, base64. */
export const FX3_TILE = {{ slice: 0 }} as const;
export const FX3_ATLAS_JPEG =
  '{base64.b64encode(buf.getvalue()).decode('ascii')}';
'''
open('src/world/fxAtlas3.ts', 'w').write(out)
print(len(out) // 1024, 'KB')
