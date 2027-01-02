/* A picture as a PNG: the least that makes one (not packed down at all: it's only for the small ones taken on the phone). */
const CRC = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC[n] = c >>> 0;
}
/** The most there can be in one piece of it, by the format. */
const PIECE = 65535;

/** `rgba`: its rows from the foot of the picture up, as a graphics chip hands them over. */
export function png(rgba: Uint8Array, width: number, height: number): Uint8Array {
  const row = width * 4 + 1;
  const raw = row * height;
  const pieces = Math.ceil(raw / PIECE);
  const body = 2 + pieces * 5 + raw + 4;
  const out = new Uint8Array(8 + 25 + 12 + body + 12);
  const view = new DataView(out.buffer);
  let at = 0;
  const chunk = (name: string, size: number, fill: (from: number) => void) => {
    view.setUint32(at, size);
    for (let i = 0; i < 4; i++) out[at + 4 + i] = name.charCodeAt(i);
    fill(at + 8);
    let c = 0xffffffff;
    for (let i = at + 4, end = at + 8 + size; i < end; i++) c = CRC[(c ^ out[i]) & 255] ^ (c >>> 8);
    view.setUint32(at + 8 + size, (c ^ 0xffffffff) >>> 0);
    at += size + 12;
  };
  out.set([137, 80, 78, 71, 13, 10, 26, 10]);
  at = 8;
  chunk('IHDR', 13, (p) => {
    view.setUint32(p, width);
    view.setUint32(p + 4, height);
    out.set([8, 6, 0, 0, 0], p + 8);
  });
  chunk('IDAT', body, (p) => {
    // (Every row's as it is, with a 0 in front of it to say so; and the lot in pieces as long as they can be.)
    const lines = new Uint8Array(raw);
    for (let y = 0; y < height; y++) lines.set(rgba.subarray((height - 1 - y) * width * 4, (height - y) * width * 4), y * row + 1);
    out[p++] = 0x78;
    out[p++] = 1;
    for (let i = 0; i < raw; i += PIECE) {
      const n = Math.min(PIECE, raw - i);
      out[p++] = i + n >= raw ? 1 : 0;
      view.setUint16(p, n, true);
      view.setUint16(p + 2, ~n & 0xffff, true);
      out.set(lines.subarray(i, i + n), p + 4);
      p += 4 + n;
    }
    let [a, b] = [1, 0];
    for (let i = 0; i < raw; ) {
      for (const end = Math.min(raw, i + 3800); i < end; i++) b += a += lines[i];
      a %= 65521;
      b %= 65521;
    }
    view.setUint32(p, ((b << 16) | a) >>> 0);
  });
  chunk('IEND', 0, () => {});
  return out;
}
