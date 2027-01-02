/* Keeps the models that came with every number written out in full (32 bits each) as small as they can be without anything
   coming out differently:
     which way a corner faces   in three numbers of 127 at most: a thirtieth of a degree out, mostly, and a third at worst
     where it's painted         to a sixtieth of a pixel
     what moves it              in shares of 65535 that still come to the whole (or in full: see `crosses`)
   Where a corner IS is left in full. It was tried on a grid a sixteenth of a millimetre apart, which nobody could see; but
   which corners are in the one place is asked to within less than that (see `welded` in mellow.ts), and a few locks of hair
   came out a couple of centimetres longer, and every coat hung another way. Shares of 255 did the same to the coats.
   How a joint turns in a clip is left in full too: an arm's posed by turning a turn back and on again, over and over, and with
   them a few parts in a hundred thousand short a staff shrank in the hand by a tenth.
   Nothing else is touched: not a triangle, nor the order of them, nor a name, a joint, a clip's timing or a picture (they're
   copied across as they are). It's the ordinary way of doing it (KHR_mesh_quantization), so any tool can open them; and the
   game puts the numbers back in full as it loads them (src/world/widen.ts).
   Run it over anything new that's put in assets/models: what's been done already, and what's packed some other way, is left alone.
     node scripts/squeeze-models.mjs                    all of them
     node scripts/squeeze-models.mjs o_knight a_hero    only those
     node scripts/squeeze-models.mjs --check HEAD       ...and compare what's there now with what was there then */
import { Buffer } from 'node:buffer';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const AT = 'assets/models';
const FLOAT = 5126;
const BYTE = 5120;
const USHORT = 5123;
const KINDS = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const EACH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const QUANT = 'KHR_mesh_quantization';

export function open(bytes) {
  const b = Buffer.from(bytes);
  if (b.toString('latin1', 0, 4) !== 'glTF') throw new Error('not a .glb');
  const n = b.readUInt32LE(12);
  return { json: JSON.parse(b.toString('utf8', 20, 20 + n)), bin: b.subarray(28 + n, 28 + n + b.readUInt32LE(20 + n)) };
}

/** What an accessor holds, as its own kind of number, one after another. */
export function read({ json, bin }, i) {
  const a = json.accessors[i];
  if (a.sparse || a.bufferView === undefined) throw new Error('a sparse accessor');
  const v = json.bufferViews[a.bufferView];
  const Kind = KINDS[a.componentType];
  const n = EACH[a.type];
  const wide = Kind.BYTES_PER_ELEMENT;
  const step = v.byteStride ?? n * wide;
  const from = (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
  const out = new Uint8Array(a.count * n * wide);
  for (let k = 0; k < a.count; k++) out.set(bin.subarray(from + k * step, from + k * step + n * wide), k * n * wide);
  return new Kind(out.buffer);
}

/** One number in the kind it's kept as. */
const nearest = (x, most) => Math.round(Math.min(1, Math.max(-1, x)) * most);

/** Shares of 65535 that come to the whole: what rounding leaves over goes to whoever lost the most by it, and between two
    alike to the first of the joints, so that two corners in the one place still go to the one place. */
function shares(from, joints) {
  const to = new Uint16Array(from.length);
  for (let i = 0; i < from.length; i += 4) {
    const all = from[i] + from[i + 1] + from[i + 2] + from[i + 3];
    if (!(all > 0)) throw new Error('a corner that nothing moves');
    const due = [0, 1, 2, 3].map((k) => (from[i + k] / all) * 65535).map((x) => (Math.abs(x - Math.round(x)) < 0.01 ? Math.round(x) : x));
    for (let k = 0; k < 4; k++) to[i + k] = Math.floor(due[k]);
    const next = [0, 1, 2, 3].sort((p, q) => (due[q] % 1) - (due[p] % 1) || joints[i + p] - joints[i + q]);
    for (let left = 65535 - to[i] - to[i + 1] - to[i + 2] - to[i + 3], k = 0; left > 0; left--, k++) to[i + next[k]]++;
  }
  return to;
}

/** What each share of 65535 is when the game has it back (the same as `table` in src/world/widen.ts: change one, change both). */
const SHARE = new Float32Array(65536);
for (let n = 0; n < 65536; n++) SHARE[n] = n / 65535;
for (let k = 1; k < 1000; k++) for (let n = Math.ceil(k * 65.535 - 1.01); n <= k * 65.535 + 1.01; n++) SHARE[n] = k / 1000;
/** Whether any share would come back the other side of a tenth. What the game does with a corner goes by whether a bone has
    half of it, or three tenths: and some were given as a half all but a millionth, which isn't one. */
const crosses = (from, to) => from.some((x, i) => [1, 2, 3, 4, 5, 6, 7, 8, 9].some((t) => x < t / 10 !== SHARE[to[i]] < t / 10));

/** Which way a corner faces, in three numbers of 127 at most: not the nearest with a length of one, but whichever of any
    length points nearest to it, which is ten times as near. */
function facing(from) {
  const to = new Int8Array(from.length);
  for (let i = 0; i < from.length; i += 3) {
    const [x, y, z] = from.subarray(i, i + 3);
    const [long, far] = [Math.hypot(x, y, z), Math.max(Math.abs(x), Math.abs(y), Math.abs(z))];
    // (Some face nowhere at all, and are left to.)
    if (!long) continue;
    if (!(Math.abs(long - 1) < 0.02)) return null;
    let best = Infinity;
    for (let most = 127; most >= 64; most--) {
      const [a, b, c] = [x, y, z].map((v) => Math.round((v * most) / far));
      const n = Math.hypot(a, b, c);
      const out = (a / n - x / long) ** 2 + (b / n - y / long) ** 2 + (c / n - z / long) ** 2;
      if (out < best - 1e-12) {
        best = out;
        to.set([a, b, c], i);
      }
    }
  }
  return to;
}

/** A model with its numbers packed small, or why it was left as it was. */
export function squeeze(bytes) {
  const was = open(bytes);
  const { json } = was;
  const leave = (why) => ({ bytes: null, why });
  if ((json.extensionsUsed ?? []).includes(QUANT)) return leave('packed already');
  const parts = (json.meshes ?? []).flatMap((m) => m.primitives);
  const spots = new Set(parts.map((p) => p.attributes.POSITION));
  if ([...spots].some((i) => json.accessors[i]?.componentType !== FLOAT)) return leave('not all of it in full numbers');
  const made = new Map();
  const put = (i, kind, type, all) => made.set(i, { ...json.accessors[i], componentType: kind, type, all, normalized: true });
  for (const p of parts) {
    for (const [name, i] of Object.entries(p.attributes)) {
      const a = json.accessors[i];
      if (made.has(i) || a.componentType !== FLOAT) continue;
      const from = read(was, i);
      if (name === 'NORMAL') {
        const all = facing(from);
        if (!all) return leave('a corner that faces nowhere');
        put(i, BYTE, 'VEC3', all);
      } else if (/^TEXCOORD_/.test(name)) {
        // (Off the edge of the picture there's no number for it.)
        if (from.every((x) => x >= 0 && x <= 1)) put(i, USHORT, 'VEC2', Uint16Array.from(from, (x) => nearest(x, 65535)));
      } else if (name === 'WEIGHTS_0' && p.attributes.WEIGHTS_1 === undefined) {
        const all = shares(from, read(was, p.attributes.JOINTS_0));
        if (!crosses(from, all)) put(i, USHORT, 'VEC4', all);
      }
    }
  }
  if (!made.size) return leave('nothing in it to pack');

  json.asset.extras = { ...json.asset.extras, squeezed: true };
  json.extensionsUsed = [...(json.extensionsUsed ?? []), QUANT];
  json.extensionsRequired = [...(json.extensionsRequired ?? []), QUANT];

  // Everything in its own stretch of the file, in the order it was.
  const out = [];
  let size = 0;
  const views = [];
  const lay = (all, more) => {
    const pad = -size & 3;
    if (pad) out.push(Buffer.alloc(pad));
    views.push({ buffer: 0, byteOffset: size + pad, byteLength: all.byteLength, ...more });
    out.push(Buffer.from(all.buffer, all.byteOffset, all.byteLength));
    size += pad + all.byteLength;
    return views.length - 1;
  };
  const corners = new Set(parts.flatMap((p) => [...Object.values(p.attributes), ...(p.targets ?? []).flatMap((t) => Object.values(t))]));
  const lists = new Set(parts.map((p) => p.indices));
  json.accessors = json.accessors.map((a, i) => {
    const { all = read(was, i), ...now } = made.get(i) ?? a;
    const n = EACH[a.type];
    if (a.min && made.has(i)) {
      now.min = Array.from({ length: n }, () => Infinity);
      now.max = Array.from({ length: n }, () => -Infinity);
      for (let k = 0; k < all.length; k++) {
        now.min[k % n] = Math.min(now.min[k % n], all[k]);
        now.max[k % n] = Math.max(now.max[k % n], all[k]);
      }
    }
    delete now.byteOffset;
    // (A corner's numbers start on every fourth byte, or a graphics chip won't have them.)
    const wide = n * all.BYTES_PER_ELEMENT;
    const step = (wide + 3) & ~3;
    if (corners.has(i) && step !== wide) {
      const spaced = new Uint8Array(step * a.count);
      const from = new Uint8Array(all.buffer, all.byteOffset, all.byteLength);
      for (let k = 0; k < a.count; k++) spaced.set(from.subarray(k * wide, (k + 1) * wide), k * step);
      return { ...now, bufferView: lay(spaced, { byteStride: step, target: 34962 }) };
    }
    return { ...now, bufferView: lay(all, corners.has(i) ? { target: 34962 } : lists.has(i) ? { target: 34963 } : {}) };
  });
  for (const p of json.images ?? []) {
    if (p.bufferView === undefined) continue;
    const v = json.bufferViews[p.bufferView];
    p.bufferView = lay(was.bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength), {});
  }
  if (size & 3) out.push(Buffer.alloc(-size & 3));
  json.bufferViews = views;
  json.buffers = [{ byteLength: size + (-size & 3) }];
  const text = Buffer.from(JSON.stringify(json));
  const index = Buffer.concat([text, Buffer.alloc(-text.length & 3, ' ')]);
  const bin = Buffer.concat(out);
  const head = Buffer.alloc(20);
  head.write('glTF', 'latin1');
  head.writeUInt32LE(2, 4);
  head.writeUInt32LE(28 + index.length + bin.length, 8);
  head.writeUInt32LE(index.length, 12);
  head.write('JSON', 16, 'latin1');
  const mid = Buffer.alloc(8);
  mid.writeUInt32LE(bin.length, 0);
  mid.write('BIN\0', 4, 'latin1');
  return { bytes: Buffer.concat([head, index, mid, bin]), why: null };
}

/* ---- What it came to ---- */

/** Everything about a file but the sizes of its numbers: if it isn't the same after, something's been lost. */
function plan({ json }) {
  const { accessors, bufferViews, buffers, extensionsUsed, extensionsRequired, asset, images, ...rest } = json;
  return JSON.stringify({ ...rest, images: images?.map(({ bufferView, ...i }) => i), counts: accessors.map((a) => [a.count, a.type]) });
}
const whole = (all, a) => (a.normalized ? { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType] : 1);

/** The most anything's out by, a file against what it was. (Whatever isn't named here has to be the very same.) */
export function compare(before, after) {
  const [A, B] = [open(before), open(after)];
  if (plan(A) !== plan(B)) throw new Error('not the same model: a name, a joint, a clip or a count is different');
  const worst = { degrees: 0, uv: 0, weight: 0 };
  const role = new Map();
  for (const p of (A.json.meshes ?? []).flatMap((m) => m.primitives)) {
    for (const [k, i] of Object.entries(p.attributes)) role.set(i, k);
  }
  const angle = (a, b, i, n) => {
    let [d, p, q] = [0, 0, 0];
    for (let k = 0; k < n; k++) [d, p, q] = [d + (a[i + k] - b[i + k]) ** 2, p + a[i + k] ** 2, q + b[i + k] ** 2];
    // (By how far apart they are, not by their cosine, which can't tell anything this small.)
    return p && q ? ((2 * Math.asin(Math.min(1, Math.sqrt(Math.max(0, d - (Math.sqrt(p) - Math.sqrt(q)) ** 2) / Math.sqrt(p * q)) / 2)) * 180) / Math.PI) : 0;
  };
  for (const [i, a] of A.json.accessors.entries()) {
    const [x, y] = [read(A, i), Float64Array.from(read(B, i))];
    const [p, q, kind, n] = [whole(x, a), whole(y, B.json.accessors[i]), role.get(i), EACH[a.type]];
    for (let k = 0; k < y.length; k++) y[k] /= q;
    const was = Float64Array.from(x, (v) => v / p);
    const say = (as, v) => (worst[as] = Math.max(worst[as], v));
    if (kind === 'NORMAL') for (let k = 0; k < y.length; k += 3) say('degrees', angle(was, y, k, 3));
    else {
      if (kind === 'WEIGHTS_0' && B.json.accessors[i].componentType === USHORT && a.componentType === FLOAT && crosses(x, read(B, i))) throw new Error('a share the other side of a tenth');
      const as = /^TEXCOORD/.test(kind ?? '') ? 'uv' : kind === 'WEIGHTS_0' ? 'weight' : null;
      for (let k = 0; k < y.length; k++) {
        if (as) say(as, Math.abs(y[k] - was[k]));
        else if (y[k] !== was[k]) throw new Error(`accessor ${i} (${kind ?? n}) has changed`);
      }
    }
  }
  const picture = ({ json, bin }, i) => {
    const v = json.bufferViews[json.images[i].bufferView];
    return bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength);
  };
  for (const [i, p] of (A.json.images ?? []).entries()) if (p.bufferView !== undefined && !picture(A, i).equals(picture(B, i))) throw new Error('a picture has changed');
  return worst;
}
/** More than this and it isn't kept. (Degrees, shares of a picture, and shares of a corner.) */
const MOST = { degrees: 0.35, uv: 1e-5, weight: 3e-5 };
const wrong = (w) => Object.entries(MOST).filter(([k, most]) => w[k] > most);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const then = args[0] === '--check' ? args.splice(0, 2)[1] : null;
  const only = args.map((a) => basename(a, '.glb'));
  const files = readdirSync(AT).filter((f) => f.endsWith('.glb') && (!only.length || only.includes(basename(f, '.glb'))));
  const sum = { files: 0, was: 0, now: 0, zipWas: 0, zipNow: 0 };
  const worst = {};
  for (const f of files) {
    const now = readFileSync(`${AT}/${f}`);
    let [before, after] = [now, null];
    if (then) {
      before = execFileSync('git', ['show', `${then}:${AT}/${f}`], { maxBuffer: 1 << 28 });
      after = now;
    } else {
      const made = squeeze(now);
      if (!made.bytes) {
        if (only.length) console.log(`${f}: left alone (${made.why})`);
        continue;
      }
      after = made.bytes;
    }
    if (before.equals(after)) continue;
    const w = compare(before, after);
    const bad = wrong(w);
    if (bad.length) throw new Error(`${f}: out by too much (${bad.map(([k]) => `${k} ${w[k]}`).join(', ')})`);
    if (!then && squeeze(after).bytes) throw new Error(`${f}: would be packed again`);
    if (!then && after.length >= before.length) continue;
    if (!then) writeFileSync(`${AT}/${f}`, after);
    for (const k of Object.keys(w)) if (!(worst[k]?.[0] >= w[k])) worst[k] = [w[k], f];
    sum.files++;
    sum.was += before.length;
    sum.now += after.length;
    sum.zipWas += gzipSync(before).length;
    sum.zipNow += gzipSync(after).length;
    console.log(`${f}: ${Math.round(before.length / 1024)} -> ${Math.round(after.length / 1024)} KB`);
  }
  const mb = (n) => (n / 1e6).toFixed(1);
  console.log(`${sum.files} of ${files.length}: ${mb(sum.was)} -> ${mb(sum.now)} MB (zipped, ${mb(sum.zipWas)} -> ${mb(sum.zipNow)})`);
  for (const [k, [v, f]] of Object.entries(worst)) console.log(`  out by at most ${v.toPrecision(3)} ${k} (${f})`);
}
