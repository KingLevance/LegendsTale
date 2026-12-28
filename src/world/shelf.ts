/* Unpacked pictures, kept on the phone. Unpacking a model's picture is the longest part of loading it, and it comes out the same
   every time: so it's done once, put on a shelf, and read straight off it from then on. (Four megabytes for most of them; about
   two hundred with everything there is.) It's kept where the phone's free to clear it out if it's short of room: then it's only
   unpacked again. Whatever goes wrong here, the game carries on as if there'd been nothing on the shelf.

   This is only how it's kept; what it's kept on is `phoneShelf` in models.ts, and nothing on the web. */
import type { Picture } from './jpeg';

export interface Shelf {
  /** What's on it: each one's name, and how many bytes. */
  list(): { name: string; size: number }[];
  read(name: string): Promise<Uint8Array>;
  /** Somewhere to put one, a piece at a time; it's not there under its own name till it's `done`. */
  start(name: string): { add(piece: Uint8Array): void; done(): void };
  remove(name: string): void;
  /** Bytes the phone has left (null if it won't say). */
  room(): number | null;
}

/** How much is put down in one go: too little to be noticed in the middle of a game. */
const PIECE = 512 * 1024;
/** Less than this left on the phone, and nothing more's put on it. */
const SPARE = 1e9;
export const PART = '.part';

/** (`pause`: till the next frame. They're asked for by the names `nameOf` gives them.) */
export class Pictures {
  private there = new Map<string, { file: string; width: number; height: number }>();
  private opened = false;
  private busy: Promise<void> = Promise.resolve();
  constructor(private shelf: Shelf, private pause: () => Promise<void>) {}

  private open() {
    if (this.opened) return;
    this.opened = true;
    for (const { name, size } of this.shelf.list()) {
      const m = /^(.+)\.(\d+)x(\d+)$/.exec(name);
      const [width, height] = m ? [Number(m[2]), Number(m[3])] : [0, 0];
      // (Half put down when the game was closed, or not the size it says: no use to anybody.)
      if (m && size === width * height * 4 && size) this.there.set(m[1], { file: name, width, height });
      else this.drop(name);
    }
  }
  private drop(file: string) {
    try {
      this.shelf.remove(file);
    } catch {
      // It'll be tried again next time.
    }
  }

  /** It, if it's there. */
  async take(key: string): Promise<Picture | null> {
    try {
      this.open();
      const it = this.there.get(key);
      if (!it) return null;
      const data = await this.shelf.read(it.file);
      // (Every dot has a full measure of alpha, or it isn't what was put there.)
      const n = it.width * it.height * 4;
      if (data.length === n && data[3] === 255 && data[n - 1] === 255 && data[(n >> 3) * 4 + 3] === 255) return { width: it.width, height: it.height, data };
      this.there.delete(key);
      this.drop(it.file);
    } catch {
      this.there.delete(key);
    }
    return null;
  }

  /** Put it there for next time, bit by bit, after whatever's being put there already. */
  keep(key: string, p: Picture): Promise<void> {
    return (this.busy = this.busy.then(async () => {
      try {
        this.open();
        if (this.there.has(key) || (this.shelf.room() ?? Infinity) < SPARE) return;
        // (Those of the same model as it used to be.)
        const model = key.slice(0, key.indexOf('.') + 1);
        const which = key.slice(key.lastIndexOf('.'));
        for (const [k, it] of this.there)
          if (k.startsWith(model) && k.endsWith(which)) {
            this.there.delete(k);
            this.drop(it.file);
          }
        const file = `${key}.${p.width}x${p.height}`;
        const to = this.shelf.start(file);
        for (let i = 0; i < p.data.length; i += PIECE) {
          await this.pause();
          // (A copy: a window onto part of a list isn't always taken for only that part, on the other side.)
          to.add(p.data.slice(i, i + PIECE));
        }
        to.done();
        this.there.set(key, { file, width: p.width, height: p.height });
      } catch {
        // No room, or it's not allowed: it's unpacked again next time.
      }
    }));
  }
}
/** What a picture's called: whose, which making of it, and which of its pictures. */
export const nameOf = (model: string, hash: string, which: number) => `${model}.${hash.slice(0, 12)}.${which}`;
