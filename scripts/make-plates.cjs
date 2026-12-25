/* Draws the letters and the element badges that the plates over your enemies' heads are written with (src/world/plate.ts)
   on to one small sheet, and packs it into src/world/plateAtlas.ts: the 3D view has no letters of its own.
   Letters: black round them, half grey for their dark edge, white for their faces. Badges: as they are, in the bottom row.
   Run with: node scripts/make-plates.cjs   (needs Playwright's Chromium; the sheet's checked in, so only to change it). */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = path.join(__dirname, '..');
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p)).toString('base64');
const SIZE = 512;
const EM = 40;
const TILE = 64;
const EDGE = 6;
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789’\'.,-&!?';
/** (The same pictures as in src/ui/icons.ts.) */
const BADGES = { fire: 'fireball', frost: 'frostshard', storm: 'spark', earth: 'earthenfangs', wind: 'galecrescent', shadow: 'graspingdark', light: 'halo', arcane: 'arcaneorb' };

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: SIZE, height: SIZE } });
  await p.setContent(`<style>@font-face{font-family:Tale;src:url(data:font/ttf;base64,${read('assets', 'fonts', 'Sansita-Black.ttf')})}body{margin:0;background:#000}canvas{display:block}</style><canvas width="${SIZE}" height="${SIZE}"></canvas>`);
  const icons = Object.values(BADGES).map((n) => `data:image/png;base64,${read('assets', 'icons', `${n}.png`)}`);
  const glyphs = await p.evaluate(async ({ SIZE, EM, TILE, EDGE, LETTERS, icons }) => {
    await document.fonts.load(`${EM}px Tale`);
    const c = document.querySelector('canvas').getContext('2d');
    c.fillStyle = '#000';
    c.fillRect(0, 0, SIZE, SIZE);
    c.font = `${EM}px Tale`;
    c.textBaseline = 'alphabetic';
    c.lineJoin = 'round';
    c.lineWidth = EDGE * 2;
    const [up, down, pad] = [Math.ceil(EM * 0.8) + EDGE + 2, Math.ceil(EM * 0.26) + EDGE + 2, EDGE + 2];
    const tall = up + down;
    let [x, y] = [0, 0];
    const out = {};
    for (const l of LETTERS) {
      const wide = c.measureText(l).width;
      const w = Math.ceil(wide) + pad * 2;
      if (x + w > SIZE) [x, y] = [0, y + tall];
      if (y + tall > SIZE - TILE) throw new Error('too many letters for the sheet');
      c.strokeStyle = '#808080';
      c.strokeText(l, x + pad, y + up);
      c.fillStyle = '#fff';
      c.fillText(l, x + pad, y + up);
      out[l] = [x, y, w, Math.round(wide * 10) / 10];
      x += w;
    }
    for (const [i, src] of icons.entries()) {
      const im = new Image();
      im.src = src;
      await im.decode();
      c.imageSmoothingQuality = 'high';
      c.drawImage(im, i * TILE, SIZE - TILE, TILE, TILE);
    }
    return { out, tall, up, pad };
  }, { SIZE, EM, TILE, EDGE, LETTERS, icons });
  const png = await p.screenshot();
  await b.close();
  const jpg = await sharp(png).jpeg({ quality: 82, chromaSubsampling: '4:4:4' }).toBuffer();
  if (process.argv[2]) fs.writeFileSync(process.argv[2], jpg);
  fs.writeFileSync(path.join(ROOT, 'src', 'world', 'plateAtlas.ts'), `/* The letters and badges for the plates over your enemies' heads. Drawn by scripts/make-plates.cjs, not by hand.
   (The letters are Sansita, by Omnibus-Type, under the SIL Open Font License: see assets/fonts.) */
import type { Element } from '../engine/types';

export const SHEET = ${SIZE};
/** The size the letters are drawn at; how tall each one's box is, how far down it they stand, and the room at each side. */
export const EM = ${EM};
export const BOX = { tall: ${glyphs.tall}, up: ${glyphs.up}, pad: ${glyphs.pad} };
export const TILE = ${TILE};
export const BADGES: readonly Element[] = ${JSON.stringify(Object.keys(BADGES)).replace(/"/g, "'").replace(/,/g, ', ')};
/** Each letter's box: where it is, how wide, and how far on the next one starts. */
// prettier-ignore
export const GLYPHS: Record<string, readonly [x: number, y: number, w: number, on: number]> = ${JSON.stringify(glyphs.out)};
export const PLATE_JPEG = '${jpg.toString('base64')}';
`);
  console.log(LETTERS.length, 'letters,', Math.round(jpg.length / 1024), 'KB');
})();
