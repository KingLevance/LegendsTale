/* Unpacked pictures, kept for next time (see shelf.ts). */
import { describe, expect, it } from '@jest/globals';
import { nameOf, PART, Pictures, type Shelf } from '../shelf';

const picture = (w: number, h: number, c: number) => {
  const data = new Uint8Array(w * h * 4);
  for (let i = 0; i < data.length; i++) data[i] = i % 4 === 3 ? 255 : (i * c) % 251;
  return { width: w, height: h, data };
};
/** A phone's storage, only in memory. */
function disk(left = 5e9) {
  const files = new Map<string, Uint8Array>();
  let reads = 0;
  const shelf: Shelf = {
    list: () => [...files].map(([name, b]) => ({ name, size: b.length })),
    read: async (name) => (reads++, files.get(name)!.slice()),
    start(name) {
      const bits: number[][] = [];
      files.set(name + PART, new Uint8Array());
      return {
        add(piece) {
          bits.push([...piece]);
          files.set(name + PART, Uint8Array.from(bits.flat()));
        },
        done() {
          files.set(name, files.get(name + PART)!);
          files.delete(name + PART);
        },
      };
    },
    remove: (name) => void files.delete(name),
    room: () => left,
  };
  return { files, shelf, reads: () => reads };
}
const now = async () => {};

describe('the shelf of pictures', () => {
  it('has nothing the first time, and the very same picture the next', async () => {
    const d = disk();
    const p = picture(512, 256, 7);
    const key = nameOf('mYeti', 'abcdef0123456789', 0);
    const first = new Pictures(d.shelf, now);
    expect(await first.take(key)).toBeNull();
    await first.keep(key, p);
    // (The game's closed, and opened again.)
    const got = await new Pictures(d.shelf, now).take(key);
    expect([got?.width, got?.height]).toEqual([512, 256]);
    expect(got!.data.length === p.data.length && got!.data.every((v, i) => v === p.data[i])).toBe(true);
  });
  it('won’t take one that was only half put down, or was spoiled, for a whole one', async () => {
    const d = disk();
    const key = nameOf('mage', '0123456789abcdef', 0);
    const p = picture(64, 64, 3);
    let n = 0;
    // Closed in the middle of it.
    void new Pictures({ ...d.shelf, start: (name) => ({ ...d.shelf.start(name) }) }, () => (n++ ? new Promise(() => {}) : now())).keep(key, picture(512, 512, 5));
    await new Promise((go) => setTimeout(go, 5));
    expect([...d.files.keys()].every((k) => k.endsWith(PART))).toBe(true);
    const again = new Pictures(d.shelf, now);
    expect(await again.take(key)).toBeNull();
    expect(d.files.size).toBe(0);
    await again.keep(key, p);
    d.files.get(`${key}.64x64`)!.fill(0);
    expect(await new Pictures(d.shelf, now).take(key)).toBeNull();
    expect(d.files.size).toBe(0);
  });
  it('lets go of a model as it used to be, and only that', async () => {
    const d = disk();
    const s = new Pictures(d.shelf, now);
    const [old, other, fresh] = [nameOf('mage', '111111111111', 0), nameOf('skeletonMage', '222222222222', 0), nameOf('mage', '333333333333', 0)];
    await s.keep(old, picture(8, 8, 2));
    await s.keep(other, picture(8, 8, 3));
    await s.keep(fresh, picture(8, 8, 4));
    expect(await s.take(old)).toBeNull();
    expect((await s.take(other))?.data).toEqual(picture(8, 8, 3).data);
    expect((await s.take(fresh))?.data).toEqual(picture(8, 8, 4).data);
    expect(d.files.size).toBe(2);
  });
  it('puts nothing on a phone that’s nearly full, and never minds one that won’t have it', async () => {
    const d = disk(2e8);
    const key = nameOf('mage', 'abcabcabcabc', 0);
    await new Pictures(d.shelf, now).keep(key, picture(8, 8, 2));
    expect(d.files.size).toBe(0);
    const no = () => {
      throw new Error('not allowed');
    };
    const s = new Pictures({ list: no, read: no, start: no, remove: no, room: no }, now);
    await s.keep(key, picture(8, 8, 2));
    expect(await s.take(key)).toBeNull();
  });
});
