/* The pictures' own unpacker: the very same pixels jpeg-js makes of them. */
import { describe, expect, it } from '@jest/globals';
import { decode, encode } from 'jpeg-js';
import { FX_ATLAS_JPEG, FX_HIT } from '../fxAtlas';
import { FX_BLAST, FX_FIRE } from '../fxAtlas2';
import { decodeJpeg } from '../jpeg';

/** One of the effects' pictures, out of the text it's kept as. */
const kept = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
/** One made up: plain on the left, fading down the middle, and noise on the right. */
function madeUp(width: number, height: number): Uint8Array {
  const data = new Uint8Array(width * height * 4).fill(255);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (x < width / 3) data.set([200, 40, 90], i);
      else if (x < (width * 2) / 3) data.set([y * 3, 255 - y * 2, 128], i);
      else data.set([(x * 97 + y * 31) % 256, (x * 13 + y * 157) % 256, (x * y * 7) % 256], i);
    }
  return new Uint8Array(encode({ data, width, height }, 85).data);
}

describe('unpacking a picture', () => {
  it.each([
    ['the effects', kept(FX_ATLAS_JPEG)],
    ['a hit', kept(FX_HIT.jpeg)],
    ['a blast (with no colour in it)', kept(FX_BLAST.jpeg)],
    ['a fire', kept(FX_FIRE.jpeg)],
    ['one made up', madeUp(96, 64)],
    ['an odd size', madeUp(50, 35)],
  ])('%s', (_, jpeg) => {
    const ours = decodeJpeg(jpeg);
    const theirs = decode(jpeg, { useTArray: true, formatAsRGBA: true });
    expect([ours.width, ours.height]).toEqual([theirs.width, theirs.height]);
    // (Not `toEqual` on a million numbers: it takes a minute to say yes.)
    expect(ours.data.findIndex((v, i) => v !== theirs.data[i])).toBe(-1);
  });
});
