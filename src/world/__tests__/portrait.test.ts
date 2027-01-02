import { describe, expect, it, jest } from '@jest/globals';
import { png } from '../png';
import { framed } from '../portrait';

type Bytes = Uint8Array & { indexOf(s: string): number; readUInt32BE(at: number): number; toString(as?: string): string; subarray(a: number, b: number): Bytes };
const { inflateSync } = jest.requireActual<{ inflateSync(b: Uint8Array): Uint8Array }>('zlib');
const { Buffer } = jest.requireActual<{ Buffer: { from(b: Uint8Array): Bytes } }>('buffer');

describe('a picture as a PNG', () => {
  it('can be read back, the right way up', () => {
    const [w, h] = [150, 130]; // (more than goes in one piece)
    const rgba = Uint8Array.from({ length: w * h * 4 }, (_, i) => (i * 7) & 255);
    const file = Buffer.from(png(rgba, w, h));
    expect(file.subarray(1, 4).toString()).toBe('PNG');
    const at = file.indexOf('IDAT');
    const rows = inflateSync(file.subarray(at + 4, at + 4 + file.readUInt32BE(at - 4)));
    expect(rows.length).toBe((w * 4 + 1) * h);
    expect([...rows.subarray(1, 9)]).toEqual([...rgba.subarray((h - 1) * w * 4, (h - 1) * w * 4 + 8)]);
  });
});

describe('how much of them is in it', () => {
  const N = 72;
  const REACH = 1.1;
  /** Somebody whose head's this far across and this high up, from the neck. */
  const head = (wide: number, tall: number, off = 0) => {
    const dots = new Uint8Array(N * N * 4);
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const [x, y] = [i, j].map((q) => ((q + 0.5) / N) * 2 * REACH - REACH);
        if (Math.abs(x - off) < wide && y + 0.24 < tall) dots[(j * N + i) * 4 + 3] = 255;
      }
    return dots;
  };
  it('takes in a tall hat, and all of it’s inside the ring', () => {
    const plain = framed(head(0.25, 0.5), N, REACH, true);
    const hat = framed(head(0.25, 0.9), N, REACH, true);
    expect(hat.r).toBeGreaterThan(plain.r);
    expect(Math.hypot(0.25, 0.9 - hat.y)).toBeLessThan(hat.r * 0.84);
  });
  it('has them in the middle', () => {
    expect(framed(head(0.25, 0.5, 0.1), N, REACH, true).x).toBeGreaterThan(0.06);
  });
  it('isn’t put off by a pair of wings', () => {
    expect(framed(head(1, 0.5), N, REACH, false).r).toBeLessThan(0.8);
  });
});
