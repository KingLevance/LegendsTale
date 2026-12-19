"""Packs the second sheet of effect textures (src/world/fxAtlas2.ts) from two free packs, checked out beside the project:
   - Kenney's Particle Pack (CC0): github.com/Calinou/kenney-particle-pack
   - Babylon.js Assets, particles/textures (CC BY 4.0): github.com/BabylonJS/Assets
   Everything is turned grey on black (light, or smoke), as the cards are drawn (see fxkit.ts).
   Run: python3 scripts/pack-fx.py <kenney dir> <babylon dir>"""
import base64, io, sys
from PIL import Image

kenney, babylon = sys.argv[1], sys.argv[2]

def grey(im):
    """Light where the picture is bright and solid."""
    im = im.convert('RGBA')
    black = Image.new('RGBA', im.size, (0, 0, 0, 255))
    black.alpha_composite(im)
    return black.convert('L')

def b64(im, q=84):
    buf = io.BytesIO()
    im.save(buf, 'JPEG', quality=q, optimize=True, progressive=False)
    return base64.b64encode(buf.getvalue()).decode('ascii')

# The tiles, in the order of FX2_TILE.
TILES = [
    ('compass', 'magic_03'), ('heptagram', 'magic_02'), ('ripples', 'light_01'), ('shock', 'light_03'),
    ('impact', 'scorch_01'), ('crackle', 'scorch_03'), ('debris', 'dirt_02'), ('arcs', 'spark_02'),
    ('column', 'spark_06'), ('lance', 'spark_07'), ('jet', 'muzzle_01'), ('spike', 'muzzle_04'),
    ('puffRing', 'smoke_09'), ('cross', 'star_08'), ('flare', 'star_09'), ('swirl', 'twirl_03'),
    ('ragged', 'fire_01'), ('wisp', 'flame_02'), ('lattice', 'window_04'), ('puff', 'smoke_07'),
]
T, COLS, ROWS = 256, 4, 5
atlas = Image.new('L', (COLS * T, ROWS * T), 0)
for i, (_, src) in enumerate(TILES):
    im = grey(Image.open(f'{kenney}/addons/kenney_particle_pack/{src}.png')).resize((T, T), Image.LANCZOS)
    atlas.paste(im, ((i % COLS) * T, (i // COLS) * T))

# A blast of flame, 16 frames (4 x 4 of 256).
blast = grey(Image.open(f'{babylon}/particles/textures/explosion/FlameBlastSpriteSheet.png'))
# A flame burning, round and round: every other frame of 64 (so 32: 8 x 4 of 128).
src = grey(Image.open(f'{babylon}/particles/textures/fire/Fire_SpriteSheet1_8x8.png'))
fire = Image.new('L', (8 * 128, 4 * 128), 0)
for n in range(32):
    f = n * 2
    tile = src.crop(((f % 8) * 128, (f // 8) * 128, (f % 8) * 128 + 128, (f // 8) * 128 + 128))
    fire.paste(tile, ((n % 8) * 128, (n // 8) * 128))

names = ',\n'.join(f'  {name}: {i}' for i, (name, _) in enumerate(TILES))
out = f'''/* More textures for effects, packed by scripts/pack-fx.py (generated, not edited):
   - twenty more of Kenney's Particle Pack (Kenney Vleugels, kenney.nl, CC0): magic circles, shock rings, impacts,
     lightning, jets of flame, smoke, flares; a 4x5 atlas of 256-pixel tiles;
   - a blast of flame and a flame burning, frame by frame, from the Babylon.js Assets (github.com/BabylonJS/Assets,
     CC BY 4.0).
   All grey on black: added as light (or laid over, as smoke) and tinted by the spell. */

/** Each texture's tile in the second atlas (row x 4 + column). */
export const FX2_TILE = {{
{names},
}} as const;

export type Fx2Tile = keyof typeof FX2_TILE;
export const FX2_COLS = {COLS};
export const FX2_ROWS = {ROWS};

/** The second atlas: a {COLS * T}x{ROWS * T} baseline JPEG, base64. */
export const FX2_ATLAS_JPEG =
  '{b64(atlas)}';

/** A blast of flame, flung out and thinning: 16 frames, 4 across and 4 down, 256 pixels each. */
export const FX_BLAST = {{ frames: 16, cols: 4, rows: 4, jpeg: '{b64(blast)}' }};

/** A flame burning (it comes round to where it began): 32 frames, 8 across and 4 down, 128 pixels each. */
export const FX_FIRE = {{ frames: 32, cols: 8, rows: 4, jpeg: '{b64(fire)}' }};
'''
open('src/world/fxAtlas2.ts', 'w').write(out)
atlas.save('/tmp/claude-0/s/610534255255/scratchpad/vfxsrc/atlas2.png')
print('atlas', atlas.size, 'blast', blast.size, 'fire', fire.size, 'file', len(out) // 1024, 'KB')
