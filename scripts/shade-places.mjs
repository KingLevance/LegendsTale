/* How shaded each piece in assets/models/p_places.glb is, worked out once here so the phone never has to: rays are thrown
   from it, and what they hit is what keeps the sky off.
   - Its corners: how open the faces that meet there are to the sky (under eaves, in window frames, inside a crown of
     leaves), kept in the alpha of its colour. It's asked a little way in on each face and not at the corner itself: a
     wall's corners are often tucked away behind something, and the whole wall would go dark for it. (What's in a nation's colour has alphas under a half, and the rest over: see `painted` in
     src/world/scenery.ts.)
   - The ground round its foot: a small picture seen from above, `shade` on its node, of how much of the sky it hides
     from the ground there (see src/world/contact.ts).
   Run it again after pack-places.mjs has made the file (it takes ten minutes or so). It starts from scratch each time,
   except that `--corners` leaves the ground as it was.
     node scripts/shade-places.mjs */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { statSync } from 'node:fs';

const FILE = 'assets/models/p_places.glb';
/** Across the picture of the ground; the deepest there is in it; and rays thrown from each spot, and from each corner. */
const N = 20;
const DEEP = 63;
const FROM_GROUND = 160;
const FROM_CORNER = 96;

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(FILE);
const nodes = doc.getRoot().listNodes().filter((n) => n.getMesh());
const byName = new Map(nodes.map((n) => [n.getName(), n]));

/** Its triangles, where they are: nine numbers each. */
function solid(node) {
  const M = node.getWorldMatrix();
  const prim = node.getMesh().listPrimitives()[0];
  const P = prim.getAttribute('POSITION');
  const I = prim.getIndices();
  const out = new Float64Array(I.getCount() * 3);
  for (let k = 0; k < I.getCount(); k++) {
    const [x, y, z] = P.getElement(I.getScalar(k), []);
    for (let a = 0; a < 3; a++) out[k * 3 + a] = M[a] * x + M[4 + a] * y + M[8 + a] * z + M[12 + a];
  }
  return out;
}
/** How far along a ray the first thing it hits is (or `far`). */
function cast(T, ox, oy, oz, dx, dy, dz, far) {
  let best = far;
  for (let i = 0; i < T.length; i += 9) {
    const ax = T[i], ay = T[i + 1], az = T[i + 2];
    const e1x = T[i + 3] - ax, e1y = T[i + 4] - ay, e1z = T[i + 5] - az;
    const e2x = T[i + 6] - ax, e2y = T[i + 7] - ay, e2z = T[i + 8] - az;
    const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x;
    const det = e1x * px + e1y * py + e1z * pz;
    if (det > -1e-10 && det < 1e-10) continue;
    const inv = 1 / det;
    const tx = ox - ax, ty = oy - ay, tz = oz - az;
    const u = (tx * px + ty * py + tz * pz) * inv;
    if (u < 0 || u > 1) continue;
    const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x;
    const v = (dx * qx + dy * qy + dz * qz) * inv;
    if (v < 0 || u + v > 1) continue;
    const t = (e2x * qx + e2y * qy + e2z * qz) * inv;
    if (t > 1e-4 && t < best) best = t;
  }
  return best;
}
/** Evenly spread directions over the sky above (0, 1, 0), most of them where most of its light comes from. */
const sky = (n) => Array.from({ length: n }, (_, i) => {
  const r = Math.sqrt((i + 0.5) / n);
  const a = i * 2.399963;
  return [r * Math.cos(a), Math.sqrt(1 - r * r), r * Math.sin(a)];
});
const GROUND = sky(FROM_GROUND);
const CORNER = sky(FROM_CORNER);

/** Of the sky over a spot facing (nx, ny, nz), how much is hidden by what's near (all of it at a touch, none at `far`). */
function hidden(T, x, y, z, nx, ny, nz, rays, far) {
  // (Any two directions square to that one.)
  const [ux, uy, uz] = Math.abs(ny) < 0.9 ? [nz, 0, -nx] : [0, -nz, ny];
  const ul = Math.hypot(ux, uy, uz) || 1;
  const [ax, ay, az] = [ux / ul, uy / ul, uz / ul];
  const [bx, by, bz] = [ny * az - nz * ay, nz * ax - nx * az, nx * ay - ny * ax];
  let sum = 0;
  for (const [i, j, k] of rays) {
    const t = cast(T, x, y, z, ax * i + nx * j + bx * k, ay * i + ny * j + by * k, az * i + nz * j + bz * k, far);
    if (t < far) sum += 1 - (t / far) ** 2;
  }
  return sum / rays.length;
}

let cards = 0;
for (const node of nodes) {
  const name = node.getName();
  const leaf = name.endsWith('.leaf');
  const other = byName.get(leaf ? name.slice(0, -5) : `${name}.leaf`);
  const own = solid(node);
  const more = other ? solid(other) : new Float64Array(0);
  const T = new Float64Array(own.length + more.length);
  T.set(own);
  T.set(more, own.length);
  const lo = [1e9, 1e9, 1e9];
  const hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < T.length; i++) (lo[i % 3] = Math.min(lo[i % 3], T[i])), (hi[i % 3] = Math.max(hi[i % 3], T[i]));
  const size = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);

  // Its corners.
  const M = node.getWorldMatrix();
  const prim = node.getMesh().listPrimitives()[0];
  const P = prim.getAttribute('POSITION');
  const Nn = prim.getAttribute('NORMAL');
  const C = prim.getAttribute('COLOR_0');
  const reach = size * 0.3;
  let mean = 0;
  const I = prim.getIndices();
  const count = P.getCount();
  const place = (i) => {
    const [x, y, z] = P.getElement(i, []);
    return [0, 1, 2].map((a) => M[a] * x + M[4 + a] * y + M[8 + a] * z + M[12 + a]);
  };
  const facing = (i) => {
    const [a, b, c] = Nn.getElement(i, []);
    const n = [M[0] * a + M[4] * b + M[8] * c, M[1] * a + M[5] * b + M[9] * c, M[2] * a + M[6] * b + M[10] * c];
    const l = Math.hypot(...n) || 1;
    return n.map((v) => v / l);
  };
  const [open, weight] = [new Float64Array(count), new Float64Array(count)];
  const look = (at, n) => 1 - hidden(T, ...at.map((v, a) => v + n[a] * size * 0.004), ...n, CORNER, reach);
  for (let t = 0; t < I.getCount(); t += 3) {
    const who = [0, 1, 2].map((q) => I.getScalar(t + q));
    const at = who.map(place);
    const n = who.map(facing);
    const e = [1, 2].map((q) => at[q].map((v, a) => v - at[0][a]));
    const area = Math.hypot(e[0][1] * e[1][2] - e[0][2] * e[1][1], e[0][2] * e[1][0] - e[0][0] * e[1][2], e[0][0] * e[1][1] - e[0][1] * e[1][0]) / 2;
    if (area < 1e-12) continue;
    const middle = [0, 1, 2].map((a) => (at[0][a] + at[1][a] + at[2][a]) / 3);
    const whole = n[0].map((v, a) => v + n[1][a] + n[2][a]);
    const l = Math.hypot(...whole) || 1;
    const mid = look(middle, whole.map((v) => v / l));
    for (let q = 0; q < 3; q++) {
      const k = 0.6 * look(at[q].map((v, a) => v * 0.6 + middle[a] * 0.4), n[q]) + 0.4 * mid;
      open[who[q]] += k * area;
      weight[who[q]] += area;
    }
  }
  for (let i = 0; i < count; i++) {
    const k = weight[i] ? open[i] / weight[i] : 1;
    mean += k / count;
    const col = C.getElement(i, []);
    col[3] = (col[3] < 0.5 ? 0 : 0.55) + 0.45 * k;
    C.setElement(i, col);
  }

  // The ground round it.
  if (leaf || name === 'sails' || process.argv.includes('--corners')) continue;
  const m = Math.min(1.1 * hi[1], 0.45 * size + 0.25 * hi[1]);
  const box = [lo[0] - m, lo[2] - m, hi[0] + m, hi[2] + m];
  let text = '';
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      // (Nothing at its rim, so that it's laid on the ground without an edge.)
      const rim = Math.min(1, Math.min(i, j, N - 1 - i, N - 1 - j) / 2.5);
      const x = box[0] + ((i + 0.5) / N) * (box[2] - box[0]);
      const z = box[1] + ((j + 0.5) / N) * (box[3] - box[1]);
      const k = hidden(T, x, 0.004 * size, z, 0, 1, 0, GROUND, size * 1.2);
      text += String.fromCharCode(48 + Math.round(DEEP * k * rim));
    }
  node.setExtras({ shade: { box: box.map((v) => +v.toFixed(3)), n: N, a: text } });
  cards++;
  if (process.argv.includes('--show')) console.log(name, mean.toFixed(2), box.map((v) => v.toFixed(2)).join(' '), '\n' + text.match(new RegExp(`.{${N}}`, 'gs')).map((r) => [...r].map((c) => ' .:-=+*#%@'[Math.floor((c.charCodeAt(0) - 48) / 6.5)]).join('')).join('\n'));
}
await io.write(FILE, doc);
console.log(`${FILE}: ${nodes.length} pieces shaded, ${cards} with the ground round them, ${Math.round(statSync(FILE).size / 1024)} KB`);
