/* Pictures, unpacked in JavaScript (a phone's 3D view has no decoder of its own). jpeg-js did it before, and for anything
   out of the ordinary still does; but a phone runs JavaScript without a compiler, and there it took a second for each
   character's paint, all in one go: most of a battle's loading, and, when the great summons' pictures came in behind the
   game, a second's freeze for each. This makes the very same pixels (see jpeg.test.ts), two ways better. Most of a painted
   texture is plain colour or a plain fade, and a square of that is worked out once and laid down whole; and it can stop
   for breath between squares, so the game carries on meanwhile. The sums are jpeg-js's own (Apache 2.0), which has them
   from poppler. */
import { decode as jpegJs } from 'jpeg-js';

export interface Picture {
  width: number;
  height: number;
  /** Red, green, blue, and a full measure of alpha, from the top row down. */
  data: Uint8Array;
}

// prettier-ignore
const ZIGZAG = new Uint8Array([0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63]);

/** What a square of eight by eight came out as: one value (the first), one to a row (the first of each), or all sixty-four. */
const FLAT = 0;
const ROWS = 1;
const FULL = 2;

interface Channel {
  /** Squares across (and down) in each group: 1 or 2. */
  h: number;
  q: Int32Array;
  dc: Uint16Array;
  ac: Uint16Array;
  pred: number;
}

/** A code table spread out so that the next sixteen bits, whatever follows the code, look it up in one go: how long the
    code was (high byte), and what it stands for. */
function codes(lengths: Uint8Array, values: Uint8Array): Uint16Array {
  const t = new Uint16Array(65536);
  let at = 0;
  let k = 0;
  for (let len = 1; len <= 16; len++)
    for (let i = 0; i < lengths[len - 1]; i++) {
      const span = 1 << (16 - len);
      t.fill((len << 8) | values[k++], at, at + span);
      at += span;
    }
  return t;
}

/** Half the sums (along the rows), in place. */
function rows(p: Int32Array) {
  for (let r = 0; r < 64; r += 8) {
    const p0 = p[r];
    const p1 = p[r + 1];
    const p2 = p[r + 2];
    const p3 = p[r + 3];
    const p4 = p[r + 4];
    const p5 = p[r + 5];
    const p6 = p[r + 6];
    const p7 = p[r + 7];
    if (p1 === 0 && p2 === 0 && p3 === 0 && p4 === 0 && p5 === 0 && p6 === 0 && p7 === 0) {
      if (p0 !== 0) p[r] = p[r + 1] = p[r + 2] = p[r + 3] = p[r + 4] = p[r + 5] = p[r + 6] = p[r + 7] = (5793 * p0 + 512) >> 10;
      continue;
    }
    let v0 = (5793 * p0 + 128) >> 8;
    let v1 = (5793 * p4 + 128) >> 8;
    let v4 = (2896 * (p1 - p7) + 128) >> 8;
    let v7 = (2896 * (p1 + p7) + 128) >> 8;
    let v5 = p3 << 4;
    let v6 = p5 << 4;
    let t = (v0 - v1 + 1) >> 1;
    v0 = (v0 + v1 + 1) >> 1;
    v1 = t;
    let v3 = (p2 * 3784 + p6 * 1567 + 128) >> 8;
    let v2 = (p2 * 1567 - p6 * 3784 + 128) >> 8;
    t = (v4 - v6 + 1) >> 1;
    v4 = (v4 + v6 + 1) >> 1;
    v6 = t;
    t = (v7 + v5 + 1) >> 1;
    v5 = (v7 - v5 + 1) >> 1;
    v7 = t;
    t = (v0 - v3 + 1) >> 1;
    v0 = (v0 + v3 + 1) >> 1;
    v3 = t;
    t = (v1 - v2 + 1) >> 1;
    v1 = (v1 + v2 + 1) >> 1;
    v2 = t;
    t = (v4 * 2276 + v7 * 3406 + 2048) >> 12;
    v4 = (v4 * 3406 - v7 * 2276 + 2048) >> 12;
    v7 = t;
    t = (v5 * 799 + v6 * 4017 + 2048) >> 12;
    v5 = (v5 * 4017 - v6 * 799 + 2048) >> 12;
    v6 = t;
    p[r] = v0 + v7;
    p[r + 7] = v0 - v7;
    p[r + 1] = v1 + v6;
    p[r + 6] = v1 - v6;
    p[r + 2] = v2 + v5;
    p[r + 5] = v2 - v5;
    p[r + 3] = v3 + v4;
    p[r + 4] = v3 - v4;
  }
}

/** The other half (down the first `n` columns), and out as bytes. */
function columns(p: Int32Array, n: number, out: Uint8Array) {
  for (let c = 0; c < n; c++) {
    const p0 = p[c];
    const p1 = p[c + 8];
    const p2 = p[c + 16];
    const p3 = p[c + 24];
    const p4 = p[c + 32];
    const p5 = p[c + 40];
    const p6 = p[c + 48];
    const p7 = p[c + 56];
    if (p1 === 0 && p2 === 0 && p3 === 0 && p4 === 0 && p5 === 0 && p6 === 0 && p7 === 0) {
      const v = byte((5793 * p0 + 8192) >> 14);
      out[c] = out[c + 8] = out[c + 16] = out[c + 24] = out[c + 32] = out[c + 40] = out[c + 48] = out[c + 56] = v;
      continue;
    }
    let v0 = (5793 * p0 + 2048) >> 12;
    let v1 = (5793 * p4 + 2048) >> 12;
    let v4 = (2896 * (p1 - p7) + 2048) >> 12;
    let v7 = (2896 * (p1 + p7) + 2048) >> 12;
    let v5 = p3;
    let v6 = p5;
    let t = (v0 - v1 + 1) >> 1;
    v0 = (v0 + v1 + 1) >> 1;
    v1 = t;
    let v3 = (p2 * 3784 + p6 * 1567 + 2048) >> 12;
    let v2 = (p2 * 1567 - p6 * 3784 + 2048) >> 12;
    t = (v4 - v6 + 1) >> 1;
    v4 = (v4 + v6 + 1) >> 1;
    v6 = t;
    t = (v7 + v5 + 1) >> 1;
    v5 = (v7 - v5 + 1) >> 1;
    v7 = t;
    t = (v0 - v3 + 1) >> 1;
    v0 = (v0 + v3 + 1) >> 1;
    v3 = t;
    t = (v1 - v2 + 1) >> 1;
    v1 = (v1 + v2 + 1) >> 1;
    v2 = t;
    t = (v4 * 2276 + v7 * 3406 + 2048) >> 12;
    v4 = (v4 * 3406 - v7 * 2276 + 2048) >> 12;
    v7 = t;
    t = (v5 * 799 + v6 * 4017 + 2048) >> 12;
    v5 = (v5 * 4017 - v6 * 799 + 2048) >> 12;
    v6 = t;
    out[c] = byte(v0 + v7);
    out[c + 56] = byte(v0 - v7);
    out[c + 8] = byte(v1 + v6);
    out[c + 48] = byte(v1 - v6);
    out[c + 16] = byte(v2 + v5);
    out[c + 40] = byte(v2 - v5);
    out[c + 24] = byte(v3 + v4);
    out[c + 32] = byte(v3 - v4);
  }
}
function byte(v: number): number {
  const s = 128 + ((v + 8) >> 4);
  return s < 0 ? 0 : s > 255 ? 255 : s;
}

/** Unpack it a few squares at a time: `next()` until it's done. */
export function* unpack(d: Uint8Array): Generator<void, Picture, void> {
  const odd = (): Picture => {
    const r = jpegJs(d, { useTArray: true, formatAsRGBA: true, maxMemoryUsageInMB: 256 });
    return { width: r.width, height: r.height, data: r.data as Uint8Array };
  };
  // --- What's in it: the tables, the size, and how its channels (light, and two of colour if it has any) are laid out.
  const word = (o: number) => (d[o] << 8) | d[o + 1];
  const quant: Int32Array[] = [];
  const dcs: Uint16Array[] = [];
  const acs: Uint16Array[] = [];
  const ch: Channel[] = [];
  const ids: number[] = [];
  const qOf: number[] = [];
  let width = 0;
  let height = 0;
  let o = 2;
  for (;;) {
    if (d[o] !== 0xff || o > d.length - 4) return odd();
    const kind = d[o + 1];
    const end = o + 2 + word(o + 2);
    let i = o + 4;
    if (kind === 0xdb) {
      while (i < end) {
        const spec = d[i++];
        if (spec >> 4) return odd();
        const q = (quant[spec & 15] = new Int32Array(64));
        for (let k = 0; k < 64; k++) q[ZIGZAG[k]] = d[i++];
      }
    } else if (kind === 0xc4) {
      while (i < end) {
        const spec = d[i++];
        const lengths = d.subarray(i, i + 16);
        const n = lengths.reduce((a, b) => a + b, 0);
        (spec >> 4 ? acs : dcs)[spec & 15] = codes(lengths, d.subarray(i + 16, i + 16 + n));
        i += 16 + n;
      }
    } else if (kind === 0xc0) {
      height = word(i + 1);
      width = word(i + 3);
      const count = d[i + 5];
      if (d[i] !== 8 || (count !== 3 && count !== 1)) return odd();
      for (let n = 0; n < count; n++) {
        const [id, hv, q] = d.subarray(i + 6 + n * 3, i + 9 + n * 3);
        if (hv !== 0x11 && (n || hv !== 0x22 || count === 1)) return odd();
        ids.push(id);
        qOf.push(q);
        ch.push({ h: hv & 15, q: null!, dc: null!, ac: null!, pred: 0 });
      }
    } else if (kind === 0xda) {
      if (!ch.length || d[i] !== ch.length) return odd();
      for (let n = 0; n < ch.length; n++) {
        const c = ch[n];
        const t = d[i + 2 + n * 2];
        if (d[i + 1 + n * 2] !== ids[n]) return odd();
        c.q = quant[qOf[n]];
        c.dc = dcs[t >> 4];
        c.ac = acs[t & 15];
        if (!c.q || !c.dc || !c.ac) return odd();
      }
      o = end;
      break;
    } else if (kind === 0xdd || kind === 0xee || (kind > 0xc0 && kind < 0xd0)) return odd();
    o = end;
  }
  const big = ch[0].h;
  const side = big * 8;
  if (!width || !height || width % side || height % side) return odd();

  // --- The bits, `held` of them waiting in `bits`. (A byte of 255 is followed by a nought that means nothing.)
  let bits = 0;
  let held = 0;
  const fill = () => {
    while (held <= 16) {
      const b = d[o++];
      if (b === 255) o++;
      bits = (bits << 8) | b;
      held += 8;
    }
  };
  const p = new Int32Array(64);
  /** The next square of a channel, worked out into `out`. */
  const square = (c: Channel, out: Uint8Array): number => {
    const { q, ac } = c;
    if (held < 16) fill();
    let e = c.dc[(bits >>> (held - 16)) & 0xffff];
    held -= e >> 8;
    let s = e & 255;
    if (s) {
      if (held < 16) fill();
      held -= s;
      const v = (bits >>> held) & ((1 << s) - 1);
      c.pred += v >= 1 << (s - 1) ? v : v - (1 << s) + 1;
    }
    const first = c.pred * q[0];
    let k = 1;
    // (Every place in it that isn't nought, run together: whether it only varies downward shows in the low three bits.)
    let across = 0;
    let any = 0;
    while (k < 64) {
      if (held < 16) fill();
      e = ac[(bits >>> (held - 16)) & 0xffff];
      held -= e >> 8;
      s = e & 15;
      const skip = (e >> 4) & 15;
      if (s === 0) {
        if (skip < 15) break;
        k += 16;
        continue;
      }
      k += skip;
      const z = ZIGZAG[k];
      if (held < 16) fill();
      held -= s;
      const v = (bits >>> held) & ((1 << s) - 1);
      p[z] = (v >= 1 << (s - 1) ? v : v - (1 << s) + 1) * q[z];
      across |= z & 7;
      any = 1;
      k++;
    }
    if (!any) {
      out[0] = byte((5793 * ((5793 * first + 512) >> 10) + 8192) >> 14);
      return FLAT;
    }
    p[0] = first;
    if (across) {
      rows(p);
      columns(p, 8, out);
      p.fill(0);
      return FULL;
    }
    for (let r = 0; r < 64; r += 8) p[r] = (5793 * p[r] + 512) >> 10;
    columns(p, 1, out);
    p[0] = p[8] = p[16] = p[24] = p[32] = p[40] = p[48] = p[56] = 0;
    return ROWS;
  };

  // --- The picture: light and colour put together, a square at a time.
  const data = new Uint8Array(width * height * 4);
  const px = new Uint32Array(data.buffer);
  const light = Array.from({ length: big * big }, () => new Uint8Array(64));
  const lit = new Uint8Array(big * big);
  // (No colour in it: both stay at their middle, which is grey.)
  const cb = new Uint8Array(64).fill(128);
  const cr = new Uint8Array(64).fill(128);
  const mix = (y: number, b: number, r: number): number => {
    const R = y + 1.402 * (r - 128);
    const G = y - 0.3441363 * (b - 128) - 0.71413636 * (r - 128);
    const B = y + 1.772 * (b - 128);
    return (0xff000000 | ((B < 0 ? 0 : B > 255 ? 255 : B) << 16) | ((G < 0 ? 0 : G > 255 ? 255 : G) << 8) | (R < 0 ? 0 : R > 255 ? 255 : R)) >>> 0;
  };
  // Squares alike all the way along are laid down together: the colour of each of their eight rows, where they began.
  const run = new Uint32Array(8);
  let from = -1;
  const lay = (to: number, top: number) => {
    if (from >= 0) for (let y = 0; y < 8; y++) px.fill(run[y], (top + y) * width + from, (top + y) * width + to);
    from = -1;
  };
  let n = 0;
  for (let top = 0; top < height; top += side) {
    for (let left = 0; left < width; left += side) {
      let kind = 0;
      for (let i = 0; i < light.length; i++) kind = Math.max(kind, (lit[i] = square(ch[0], light[i])));
      const kb = ch[1] ? square(ch[1], cb) : FLAT;
      const kr = ch[2] ? square(ch[2], cr) : FLAT;
      if (big === 1 && kind !== FULL && kb !== FULL && kr !== FULL) {
        const y = light[0];
        let same = from >= 0;
        for (let r = 0; r < 8; r++) {
          const c = r && !kind && !kb && !kr ? run[0] : mix(y[kind ? r * 8 : 0], cb[kb ? r * 8 : 0], cr[kr ? r * 8 : 0]);
          if (same && run[r] !== c) {
            lay(left, top);
            same = false;
            // (Rows already gone by were the same in both.)
          }
          run[r] = c;
        }
        if (!same) from = left;
      } else {
        lay(left, top);
        const half = big - 1;
        // (The colour squares' sixty-four, where each stands for a row or the whole.)
        const bx = kb === FULL ? 7 : 0;
        const by = kb ? 7 : 0;
        const rx = kr === FULL ? 7 : 0;
        const ry = kr ? 7 : 0;
        for (let i = 0; i < light.length; i++) {
          const x0 = (i & half) * 8;
          const y0 = (i >> half) * half * 8;
          const L = light[i];
          const lx = lit[i] === FULL ? 7 : 0;
          const ly = lit[i] ? 7 : 0;
          for (let y = 0; y < 8; y++) {
            let at = (top + y0 + y) * width + left + x0;
            const cy = (y0 + y) >> half;
            const rowL = (y & ly) * 8;
            const rowB = (cy & by) * 8;
            const rowR = (cy & ry) * 8;
            if (!lx && !bx && !rx) {
              const c = mix(L[rowL], cb[rowB], cr[rowR]);
              px[at] = px[at + 1] = px[at + 2] = px[at + 3] = px[at + 4] = px[at + 5] = px[at + 6] = px[at + 7] = c;
              continue;
            }
            let wasL = -1;
            let wasB = -1;
            let wasR = -1;
            let c = 0;
            for (let x = 0; x < 8; x++) {
              const cx = (x0 + x) >> half;
              const l = L[rowL + (x & lx)];
              const b = cb[rowB + (cx & bx)];
              const r = cr[rowR + (cx & rx)];
              if (l !== wasL || b !== wasB || r !== wasR) c = mix((wasL = l), (wasB = b), (wasR = r));
              px[at++] = c;
            }
          }
        }
      }
      if (++n % 16 === 0) yield;
    }
    lay(width, top);
  }
  return { width, height, data };
}

/** Unpack it, all in one go. */
export function decodeJpeg(d: Uint8Array): Picture {
  const g = unpack(d);
  for (;;) {
    const r = g.next();
    if (r.done) return r.value;
  }
}
