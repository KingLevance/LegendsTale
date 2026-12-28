/* What the judge of Scales of Truth wears, all of it cloth and none of it carved: a robe from its belt to well past where its
   feet would be, two great sleeves, its hair, and the ribbons at its waist and behind its blindfold. Every bit hangs from
   strings of beads, and every bead goes by its own weight: it lags, streams out, is blown about and settles. The cloth goes to
   night and stars toward its hems, and out into light at the last, so there's no foot to it to stand on.
   (Everything in here is worked out in the judge's own measure, but where it is in the world, so that whatever the judge does,
   its robe comes after it. It's all one shape and one paint: what each bit is goes by `aKind`.) */
import * as THREE from 'three';
import type { Lit } from './plumage';

const TAU = Math.PI * 2;
/** The robe: strings round it, and beads down each (the first at its belt). */
const ROUND = 14;
const DOWN = 10;
/** Where it's held: how high, how far out, and about where. */
const BELT = { y: 1.125, x: 0.128, z: 0.142, cz: 0.078 };
/** A sleeve: places along the arm; beads down from each; how far down they go, and how wide it is round the arm there. */
const ALONG = 6;
const HANG = 4;
const SLEEVE = { at: [0, 0.22, 0.45, 0.66, 0.84, 0.95], hang: [0.2, 0.22, 0.28, 0.36, 0.3, 0.17], wide: [0.1, 0.082, 0.066, 0.058, 0.055, 0.056] };
/** Round the arm, over the top of it: this many; then down one side of what hangs and up the other. */
const OVER = 5;
const LOOP = OVER + HANG * 2;
/** And in from the shoulder to the foot of its neck: so many more rows, or a sleeve would end in the air, cut off square. They
 *  go by way of `by` to `to` (on its +x side), so wide there. */
const YOKE = { rows: 5, by: [0.115, 1.432, 0.056], to: [0.04, 1.44, 0.066], wide: 0.076 };
/** Its hair: strands from ear to ear over the crown, and beads on each. */
const HAIRS = 11;
const HAIR = 10;
const LOCKS = 1.12;
/** (The first few of them lie on its skull, and go with it.) */
const LAID_ON = 4;
/** Its skull: where it is, and how big. */
const SKULL = { y: 1.712, z: 0.074, r: 0.097 };
/** The ribbons: what each is tied to (its head, or its waist), where, which way it goes to begin with, how long and wide it is, whether gold. */
const RIBBONS = [
  { head: true, x: 0.03, y: 1.675, z: -0.022, dx: 0.4, long: 0.95, wide: 0.03, gold: false },
  { head: true, x: -0.03, y: 1.675, z: -0.022, dx: -0.4, long: 1.08, wide: 0.03, gold: false },
  { head: false, x: 0.13, y: 1.17, z: 0.08, dx: 0.7, long: 1.5, wide: 0.034, gold: true },
  { head: false, x: -0.13, y: 1.17, z: 0.08, dx: -0.7, long: 1.62, wide: 0.034, gold: true },
  { head: false, x: 0.09, y: 1.17, z: -0.05, dx: 0.35, long: 1.9, wide: 0.05, gold: false },
  { head: false, x: -0.09, y: 1.17, z: -0.05, dx: -0.35, long: 1.78, wide: 0.05, gold: false },
];
const LINKS = 12;

/** One string of beads: where its first is in the lists, how many, how far from each to the next, how hard each is held to where it's told to be. */
interface Strand {
  o: number;
  n: number;
  link: number;
  stiff: number[];
  drag: number;
  /** What carries it (0 its waist, 1 its chest, 2 its head), and how much of the way it's simply taken along by that: the rest it
   *  has to catch up by itself. (With none of this, anything the judge does fast has it in tatters.) */
  by: number;
  carry: number;
  /** So many of its beads aren't loose at all. */
  pin: number;
  /** How much it'd sooner be straight. */
  limber: number;
}
/** How the judge is, this moment: what carries each part of it (from its own measure, to the world), and its arms (in the world). */
export interface Worn {
  waist: THREE.Matrix4;
  chest: THREE.Matrix4;
  head: THREE.Matrix4;
  /** Each arm: shoulder, elbow, wrist. The +x one, then the other. */
  arms: THREE.Vector3[][];
  yaw: number;
  /** How far it streams out behind, and how high the ground is (in the world). */
  stream: number;
  floor: number;
  /** Where its sword is, if it's out, for the cloth to keep clear of. */
  edge: { at: THREE.Vector3; to: THREE.Vector3 } | null;
}
const CLEAR = 0.17;
/** The most it's left behind by whatever carries it, each second. */
const LEFT = 1.1;

const PAINT = `
float rbit(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float rlick(vec2 p) { return 0.5 + 0.25 * sin(p.x * 9.0 + sin(p.y * 7.0 + uT * 1.3) * 1.6) + 0.25 * sin(p.x * 17.0 - p.y * 11.0 - uT * 1.9); }
float rstars(vec2 p) {
  vec2 q = fract(p) - 0.5;
  float seed = rbit(floor(p));
  return step(0.72, seed) * smoothstep(0.17, 0.0, length(q + (seed - 0.86) * 2.4)) * (0.5 + 0.5 * sin(uT * (1.2 + 3.0 * seed) + seed * 60.0));
}`;
const LINEN = 'vec3(0.79, 0.73, 0.64)';
const NAVY = 'vec3(0.024, 0.03, 0.105)';
const GILT = 'vec3(0.86, 0.55, 0.13)';

export function drapery(lit: Lit) {
  const strands: Strand[] = [];
  let count = 0;
  const string = (n: number, long: number, stiff: (k: number) => number, drag: number, by: number, carry: number, limber: number, pin = 1) => {
    strands.push({ o: count, n, link: long / (n - 1), stiff: Array.from({ length: n }, (_, j) => stiff(j / (n - 1))), drag, by, carry, limber, pin });
    count += n;
    return strands.length - 1;
  };
  // (The robe's shorter before it than behind.)
  const around = Array.from({ length: ROUND }, (_, c) => (c / ROUND) * TAU);
  const lengths = around.map((a) => 1.5 - 0.42 * Math.cos(a) + 0.06 * Math.sin(a * 3));
  const robes = around.map((_, c) => string(DOWN, lengths[c], (k) => 6 + 80 * (1 - k) ** 2.2, 2.2, 0, 0.66, 0));
  const sleeves = [0, 1].map(() => SLEEVE.hang.map((h) => string(HANG + 1, h, (k) => 20 + 40 * (1 - k), 2.6, 1, 0.7, 0)));
  const hairs = Array.from({ length: HAIRS }, (_, i) => string(HAIR, LOCKS * (0.86 + 0.28 * Math.abs(Math.sin(i * 2.4))), (k) => 7 + 90 * (1 - k) ** 2.4, 2.6, 2, 0.7, 0.05, LAID_ON));
  const ribbons = RIBBONS.map((r) => string(LINKS, r.long, (k) => 2.4 + 24 * (1 - k) ** 3, 2, r.head ? 2 : 0, 0.6, 0.16));

  const now = new Float32Array(count * 3);
  const was = new Float32Array(count * 3);
  const want = new Float32Array(count * 3);

  // --- The shape: each bit of it a sheet of so many across and so many down.
  const [RX, RY] = [ROUND * 2, (DOWN - 1) * 2];
  const [SX, SY] = [LOOP, (ALONG - 1) * 2];
  const [HX, HY] = [(HAIRS - 1) * 2, (HAIR - 1) * 2];
  const sheets: { at: number; w: number; h: number }[] = [];
  let verts = 0;
  const kinds: number[] = [];
  const uvs: number[] = [];
  const tris: number[] = [];
  const sheet = (w: number, h: number, kind: number) => {
    const at = verts;
    for (let j = 0; j <= h; j++)
      for (let i = 0; i <= w; i++) {
        kinds.push(kind);
        uvs.push(i / w, j / h);
        if (i < w && j < h) tris.push(at + j * (w + 1) + i, at + (j + 1) * (w + 1) + i, at + j * (w + 1) + i + 1, at + j * (w + 1) + i + 1, at + (j + 1) * (w + 1) + i, at + (j + 1) * (w + 1) + i + 1);
      }
    verts += (w + 1) * (h + 1);
    sheets.push({ at, w, h });
  };
  sheet(RX, RY, 0);
  sheet(SX, SY + YOKE.rows, 1);
  sheet(SX, SY + YOKE.rows, 1);
  RIBBONS.forEach((r) => sheet(2, (LINKS - 1) * 2, r.gold ? 4 : 3));
  sheet(HX, HY, 2);
  // (Along a sleeve's edge: how far down what hangs each place round it is.)
  for (const s of [1, 2]) for (let j = 0; j <= SY + YOKE.rows; j++) for (let i = 0; i <= SX; i++) {
    const q = (sheets[s].at + j * (SX + 1) + i) * 2;
    uvs[q] = i < OVER || i === SX ? 0 : 1 - Math.abs(i - OVER + 1 - HANG) / HANG;
    uvs[q + 1] = (j - YOKE.rows) / SY;
    // (There's no hem to it in at its shoulder.)
    if (j < YOKE.rows) uvs[q] *= j / YOKE.rows;
  }

  const spots = new Float32Array(verts * 3);
  const faces = new Float32Array(verts * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(spots, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('normal', new THREE.BufferAttribute(faces, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('aKind', new THREE.Float32BufferAttribute(kinds, 1));
  geo.setIndex(tris);
  const mat = new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, lit);
    s.vertexShader = `attribute float aKind; varying float vKind; varying vec2 vAt;\n${s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vKind = aKind; vAt = uv;')}`;
    s.fragmentShader = `uniform float uT, uPower; uniform vec3 uGlow; varying float vKind; varying vec2 vAt;${PAINT}
${s.fragmentShader
  .replace(
    '#include <color_fragment>',
    `float inside = gl_FrontFacing ? 0.0 : 1.0;
  float deep = 0.0;      // how far gone to night it is here
  float gone = 0.0;      // and how far out into light
  float metal = 0.0;
  vec3 cloth = ${LINEN};
  vec2 sky = vAt;
  if (vKind < 0.5) {
    // The robe: a gold sash before it, night to either side of that, linen in pleats, and night again behind.
    float a = abs(vAt.x - 0.5) * 2.0;
    float drift = 0.02 * sin(vAt.y * 9.0);
    float pleat = 0.5 + 0.5 * sin(vAt.x * 6.2832 * 21.0 + sin(vAt.y * 5.0) * 0.6);
    cloth *= 0.62 + 0.42 * pleat;
    float dark1 = max(1.0 - smoothstep(0.2, 0.212, a + drift), smoothstep(0.8, 0.812, a));
    cloth = mix(cloth, ${NAVY} * (0.7 + 0.6 * pleat), dark1);
    metal = (1.0 - smoothstep(0.072, 0.08, a)) * (1.0 - smoothstep(0.5, 0.53, vAt.y + a * 0.8));
    metal = max(metal, smoothstep(0.018, 0.008, abs(a + drift - 0.206)) + smoothstep(0.018, 0.008, abs(a - 0.806)));
    deep = smoothstep(0.24, 0.72, vAt.y + 0.14 * rlick(vec2(vAt.x * 6.0, vAt.y * 2.0)) - 0.06);
    gone = smoothstep(0.62, 1.0, vAt.y) * 1.45 - 0.62 * rlick(vec2(vAt.x * 14.0, vAt.y * 2.2 - uT * 0.25));
    sky = vec2(vAt.x * 30.0, vAt.y * 17.0);
  } else if (vKind < 1.5) {
    // A sleeve: across is how far down what hangs of it, and along is out along the arm.
    float pleat = 0.5 + 0.5 * sin(vAt.y * 40.0 + vAt.x * 3.0);
    cloth *= 0.7 + 0.36 * pleat;
    float hem = smoothstep(0.62, 0.66, vAt.x);
    cloth = mix(cloth, ${NAVY}, max(hem, smoothstep(0.93, 0.945, vAt.y)));
    metal = max(smoothstep(0.03, 0.015, abs(vAt.x - 0.64)), smoothstep(0.975, 0.985, vAt.y)) + smoothstep(0.93, 0.98, vAt.x);
    cloth = mix(cloth, ${NAVY} * 0.6, inside);
    metal *= 1.0 - 0.7 * inside;
    deep = hem * 0.8;
    sky = vec2(vAt.y * 13.0, vAt.x * 7.0);
  } else if (vKind < 2.5) {
    // Its hair, in strands, each with an end of its own.
    float lock = vAt.x * 26.0 + 0.5 * sin(vAt.y * 5.0 + vAt.x * 8.0);
    float one = rbit(vec2(floor(lock), 3.0));
    float strand = abs(fract(lock) - 0.5) * 2.0;
    cloth = mix(vec3(0.42, 0.27, 0.09), vec3(0.68, 0.49, 0.21), one) * (0.82 + 0.2 * (1.0 - strand * strand));
    cloth *= 0.86 + 0.14 * sin(vAt.x * 71.0 + vAt.y * 3.0) * sin(vAt.x * 23.0);
    cloth = mix(cloth, vec3(0.95, 0.74, 0.38), smoothstep(0.4, 1.0, vAt.y) * 0.6);
    gone = smoothstep(0.55 + 0.3 * one, 1.0, vAt.y) * 0.8 + strand * smoothstep(0.4, 0.95, vAt.y) * 0.6;
    // (No two of them start from the same place on its brow; and whatever's at either end of the row runs out sooner.)
    gone += smoothstep(0.035 + 0.05 * one, 0.0, vAt.y) * 0.95;
    gone += smoothstep(0.42, 0.5, abs(vAt.x - 0.5)) * smoothstep(0.45, 0.9, vAt.y);
  } else {
    float rim1 = abs(vAt.x - 0.5) * 2.0;
    float gold1 = step(3.5, vKind);
    cloth = ${NAVY};
    metal = max(gold1 * 0.85, smoothstep(0.7, 0.8, rim1));
    deep = (1.0 - gold1) * 0.6;
    gone = smoothstep(0.55, 1.0, vAt.y) * 0.95;
    sky = vec2(vAt.x * 3.0, vAt.y * 26.0);
  }
  metal = clamp(metal, 0.0, 1.0);
  float ends = smoothstep(0.05, 0.62, gone);
  diffuseColor.rgb = mix(cloth, vec3(0.02, 0.024, 0.09), deep * (1.0 - metal * 0.65));
  diffuseColor.rgb = mix(diffuseColor.rgb, ${GILT}, metal);
  diffuseColor.a *= 1.0 - smoothstep(0.5, 0.9, gone);
  if (diffuseColor.a < 0.02) discard;`,
  )
  .replace(
    '#include <emissivemap_fragment>',
    `float rim = 1.0 - abs(dot(normalize(vViewPosition), normal));
  float hair1 = step(1.5, vKind) * step(vKind, 2.5);
  totalEmissiveRadiance += diffuseColor.rgb * (0.34 + 0.2 * metal + 0.24 * hair1);
  totalEmissiveRadiance += vec3(0.8, 0.88, 1.0) * rstars(sky) * deep * (1.0 - metal) * 1.1;
  totalEmissiveRadiance += vec3(0.05, 0.04, 0.2) * deep * (1.0 - metal) * (0.6 + 0.4 * sin(uT * 0.9 + sky.x * 0.4 + sky.y * 0.3));
  totalEmissiveRadiance += uGlow * (rim * rim * (0.24 + 0.3 * uPower) * (1.0 - 0.6 * hair1) + ends * (0.32 + 0.32 * uPower) * (1.0 - 0.75 * hair1) + metal * 0.2 * uPower);`,
  )}`;
  };
  mat.customProgramCacheKey = () => 'judge-drapery';
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;

  /** How each of what carries it has moved since last time, and how each stood then. */
  const moved = [0, 1, 2].map(() => new THREE.Matrix4());
  const stood = [0, 1, 2].map(() => new THREE.Matrix4());
  const upright = new THREE.Quaternion();
  const Y = new THREE.Vector3(0, 1, 0);
  const [v, w, e, c1, hilt, along] = Array.from({ length: 6 }, () => new THREE.Vector3());
  const [f1, f2, f3, outward] = Array.from({ length: 4 }, () => new THREE.Vector3());
  const skull = new THREE.Vector3();
  const put = (a: Float32Array, i: number, p: THREE.Vector3) => {
    a[i * 3] = p.x;
    a[i * 3 + 1] = p.y;
    a[i * 3 + 2] = p.z;
  };
  const out = new Float32Array(DOWN);
  for (let j = 0; j < DOWN; j++) out[j] = 0.06 * Math.min(1, j / 2) + 0.36 * (j / (DOWN - 1)) ** 0.85;
  /** A net of strings, `n` of them of `m` beads, made finer: `by` times as many across (round and round, if `round`) and twice as
   *  many down, all on smooth curves; put into a sheet, the one at `first` first. */
  const fine = new Float32Array(Math.max(ROUND * (RY + 1), HAIRS * (HY + 1)) * 3);
  const weights = [1, 2].map((by) => Array.from({ length: by }, (_, i) => {
    const u = i / by;
    return [0.5 * u * (-1 + u * (2 - u)), 1 + 0.5 * u * u * (3 * u - 5), 0.5 * u * (1 + u * (4 - 3 * u)), 0.5 * u * u * (u - 1)];
  }));
  const LAST = [0, 0, 1, 0];
  const weave = (part: { at: number; w: number; h: number }, ids: number[], m: number, by: number, round: boolean, first: number, k: number) => {
    const n = ids.length;
    const h0 = weights[1][1][0];
    const h1 = weights[1][1][1];
    for (let c = 0; c < n; c++) {
      const o = strands[ids[c]].o;
      for (let j = 0; j < m; j++) {
        const q0 = (o + Math.max(0, j - 1)) * 3;
        const q1 = (o + j) * 3;
        const q2 = (o + Math.min(m - 1, j + 1)) * 3;
        const q3 = (o + Math.min(m - 1, j + 2)) * 3;
        const to = (j * 2 * n + c) * 3;
        fine[to] = now[q1];
        fine[to + 1] = now[q1 + 1];
        fine[to + 2] = now[q1 + 2];
        if (j === m - 1) continue;
        const mid = to + n * 3;
        fine[mid] = h0 * (now[q0] + now[q3]) + h1 * (now[q1] + now[q2]);
        fine[mid + 1] = h0 * (now[q0 + 1] + now[q3 + 1]) + h1 * (now[q1 + 1] + now[q2 + 1]);
        fine[mid + 2] = h0 * (now[q0 + 2] + now[q3 + 2]) + h1 * (now[q1 + 2] + now[q2 + 2]);
      }
    }
    const last = round ? n * by : (n - 1) * by;
    for (let r = 0; r <= part.h; r++) {
      const line = r * n;
      for (let i = 0; i <= last; i++) {
        const c = Math.floor(i / by);
        const g = weights[by - 1][i - c * by];
        const g0 = g[0] * k;
        const g1 = g[1] * k;
        const g2 = g[2] * k;
        const g3 = g[3] * k;
        const s0 = (line + (round ? (c + first + n - 1) % n : Math.max(0, c - 1))) * 3;
        const s1 = (line + (round ? (c + first) % n : c)) * 3;
        const s2 = (line + (round ? (c + first + 1) % n : Math.min(n - 1, c + 1))) * 3;
        const s3 = (line + (round ? (c + first + 2) % n : Math.min(n - 1, c + 2))) * 3;
        const to = (part.at + r * (part.w + 1) + i) * 3;
        spots[to] = g0 * fine[s0] + g1 * fine[s1] + g2 * fine[s2] + g3 * fine[s3];
        spots[to + 1] = g0 * fine[s0 + 1] + g1 * fine[s1 + 1] + g2 * fine[s2 + 1] + g3 * fine[s3 + 1];
        spots[to + 2] = g0 * fine[s0 + 2] + g1 * fine[s1 + 2] + g2 * fine[s2 + 2] + g3 * fine[s3 + 2];
      }
    }
  };
  /** The faces of a sheet, from how it lies. (`round`: its two sides are one.) */
  const shade = (s: { at: number; w: number; h: number }, round: boolean) => {
    const row = s.w + 1;
    for (let j = 0; j <= s.h; j++)
      for (let i = 0; i <= s.w; i++) {
        const a = (s.at + j * row + (i > 0 ? i - 1 : round ? s.w - 1 : 0)) * 3;
        const b = (s.at + j * row + (i < s.w ? i + 1 : round ? 1 : s.w)) * 3;
        const c = (s.at + Math.max(0, j - 1) * row + i) * 3;
        const d = (s.at + Math.min(s.h, j + 1) * row + i) * 3;
        const ax = spots[b] - spots[a];
        const ay = spots[b + 1] - spots[a + 1];
        const az = spots[b + 2] - spots[a + 2];
        const bx = spots[d] - spots[c];
        const by = spots[d + 1] - spots[c + 1];
        const bz = spots[d + 2] - spots[c + 2];
        const nx = by * az - bz * ay;
        const ny = bz * ax - bx * az;
        const nz = bx * ay - by * ax;
        const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        const o = (s.at + j * row + i) * 3;
        faces[o] = nx / l;
        faces[o + 1] = ny / l;
        faces[o + 2] = nz / l;
      }
  };

  return {
    mesh,
    mat,
    /** On by `dt`; `k`: how many times its own size it is. `anew`: seen afresh, so hanging still. */
    step(worn: Worn, k: number, dt: number, t: number, anew: boolean, camera: THREE.Vector3) {
      const { waist, head, arms, stream, edge } = worn;
      upright.setFromAxisAngle(Y, worn.yaw);
      const low = worn.floor / k + 0.03;
      /** Wherever it's told to go: `v`, from the bead it hangs from. */
      const tell = (i: number) => put(want, i, v);

      // --- The robe: out from its hips, down, and more and more behind it.
      for (let c = 0; c < ROUND; c++) {
        const a = around[c];
        const { o, link } = strands[robes[c]];
        e.set(Math.sin(a) * BELT.x, BELT.y, BELT.cz + Math.cos(a) * BELT.z).applyMatrix4(waist).divideScalar(k);
        put(now, o, e);
        c1.set(0, BELT.y - 1, BELT.cz).applyMatrix4(waist).divideScalar(k);
        w.set(0, BELT.y, BELT.cz).applyMatrix4(waist).divideScalar(k);
        c1.sub(w).negate();
        for (let j = 1; j < DOWN; j++) {
          const f = j / (DOWN - 1);
          const far = link * j;
          const back = stream * far * f ** 0.7 * 0.62;
          const wide = out[j] * (1 - 0.25 * stream * f);
          v.set(Math.sin(a) * wide, -Math.sqrt(Math.max(0.02, far * far - back * back)), Math.cos(a) * wide * 0.92 - back).applyQuaternion(upright);
          // (Near its belt it goes with its hips; further down, it hangs.)
          const keeps = (1 - f) ** 2 * 0.8;
          v.y += (1 - Math.abs(c1.y)) * keeps * far;
          v.addScaledVector(c1, -keeps * far).addScaledVector(Y, keeps * far * c1.y);
          v.add(e);
          tell(o + j);
        }
      }
      // --- Its sleeves: down from along each arm.
      for (let s = 0; s < 2; s++) {
        const [from, bend, end] = arms[s];
        for (let i = 0; i < ALONG; i++) {
          const { o, link } = strands[sleeves[s][i]];
          const at = SLEEVE.at[i] * 2;
          // (Round at the elbow, not a corner.)
          e.copy(at < 1 ? from : bend).lerp(at < 1 ? bend : end, at < 1 ? at : at - 1);
          const u = at / 2;
          v.copy(from).multiplyScalar((1 - u) * (1 - u)).addScaledVector(bend, 2 * u * (1 - u)).addScaledVector(end, u * u);
          e.lerp(v, 0.5).divideScalar(k);
          put(now, o, e);
          for (let j = 1; j <= HANG; j++) {
            v.set(0, -link * j, -0.3 * stream * link * j).applyQuaternion(upright).add(e);
            tell(o + j);
          }
        }
      }
      // --- Its hair: back over its skull, and down, and out behind.
      skull.set(0, SKULL.y, SKULL.z).applyMatrix4(head).divideScalar(k);
      for (let i = 0; i < HAIRS; i++) {
        const { o, link } = strands[hairs[i]];
        const a = (i / (HAIRS - 1) - 0.5) * 3.7;
        const r = SKULL.r * 1.05;
        // (From the brow of it, or by its ears, back over its crown; and in at the nape.)
        const brow = 0.75 + 0.42 * Math.abs(a);
        for (let j = 0; j < HAIR; j++) {
          const f = j / (HAIR - 1);
          const over = brow + ((2.6 - brow) * j) / 2;
          if (j < 3) v.set(Math.sin(a) * Math.sin(over) * r, SKULL.y + 0.008 + Math.cos(a) * Math.sin(over) * r, SKULL.z + Math.cos(over) * r).applyMatrix4(head).divideScalar(k);
          else if (j === 3) v.set(Math.sin(a) * r * 0.75, SKULL.y - 0.04 + Math.cos(a) * r * 0.15, SKULL.z - 1.08 * r).applyMatrix4(head).divideScalar(k);
          else v.set(Math.sin(a) * (0.05 + 0.18 * f), -link * (j - 3) * (0.95 - 0.34 * stream), -link * (j - 3) * (0.14 + 0.62 * stream) - 0.03).applyQuaternion(upright).add(e);
          if (j === 3) e.copy(v);
          if (j < LAID_ON) put(now, o + j, v);
          tell(o + j);
        }
      }
      // --- And the ribbons.
      RIBBONS.forEach((r, i) => {
        const { o, link } = strands[ribbons[i]];
        e.set(r.x, r.y, r.z).applyMatrix4(r.head ? head : waist).divideScalar(k);
        put(now, o, e);
        for (let j = 1; j < LINKS; j++) {
          v.set(r.dx * 0.5 * link * j, -link * j * (0.8 - 0.4 * stream), -link * j * (0.3 + 0.7 * stream)).applyQuaternion(upright).add(e);
          tell(o + j);
        }
      });

      if (anew) {
        for (const s of strands) for (let i = s.o + 1; i < s.o + s.n; i++) for (let a = 0; a < 3; a++) now[i * 3 + a] = want[i * 3 + a];
        was.set(now);
      } else {
        // (Taken along, some of the way, by what carries it.)
        for (let b = 0; b < 3; b++) moved[b].copy(b === 0 ? waist : b === 1 ? worn.chest : head).multiply(stood[b]);
        for (let g = 0; g < strands.length; g++) {
          const s = strands[g];
          const m = moved[s.by].elements;
          // (However fast that went, it's never left more than so far behind by it.)
          const [rx, ry, rz] = [now[s.o * 3] * k, now[s.o * 3 + 1] * k, now[s.o * 3 + 2] * k];
          const went = Math.hypot(m[0] * rx + m[4] * ry + m[8] * rz + m[12] - rx, m[1] * rx + m[5] * ry + m[9] * rz + m[13] - ry, m[2] * rx + m[6] * ry + m[10] * rz + m[14] - rz) / k;
          const carry = Math.max(s.carry, 1 - (LEFT * dt) / Math.max(1e-5, went));
          for (let i = (s.o + s.pin) * 3; i < (s.o + s.n) * 3; i += 3) {
            const [x, y, z] = [now[i] * k, now[i + 1] * k, now[i + 2] * k];
            const dx = ((m[0] * x + m[4] * y + m[8] * z + m[12] - x) / k) * carry;
            const dy = ((m[1] * x + m[5] * y + m[9] * z + m[13] - y) / k) * carry;
            const dz = ((m[2] * x + m[6] * y + m[10] * z + m[14] - z) / k) * carry;
            now[i] += dx;
            now[i + 1] += dy;
            now[i + 2] += dz;
            was[i] += dx;
            was[i + 1] += dy;
            was[i + 2] += dz;
          }
        }
      }
      for (let b = 0; b < 3; b++) stood[b].copy(b === 0 ? waist : b === 1 ? worn.chest : head).invert();
      // (Which way its face is, and the top of its head.)
      const fe = head.elements;
      const fl = Math.hypot(fe[8], fe[9], fe[10]) || 1;
      const [fx, fy, fz] = [fe[8] / fl, fe[9] / fl, fe[10] / fl];
      const [ux, uy, uz] = [fe[4] / fl, fe[5] / fl, fe[6] / fl];
      if (edge) {
        hilt.copy(edge.at).divideScalar(k);
        along.copy(edge.to).divideScalar(k).sub(hilt);
      }
      const reach = edge ? along.length() : 0;
      if (reach) along.divideScalar(reach);
      const [sinY, cosY] = [Math.sin(worn.yaw), Math.cos(worn.yaw)];
      const steps = Math.min(4, Math.ceil(dt * 50));
      const h = steps ? dt / steps : 0;
      const most = 6 * h;
      for (let n = 0; n < steps; n++) {
        const at = t - dt + h * (n + 1);
        for (let g = 0; g < strands.length; g++) {
          const s = strands[g];
          const keep = Math.exp(-s.drag * h);
          const light = g >= ribbons[0] ? 1.5 : g >= hairs[0] ? 1.15 : g < ROUND ? 1 : 0.55;
          for (let j = s.pin; j < s.n; j++) {
            const i = (s.o + j) * 3;
            const f = j / (s.n - 1);
            // Blown about: waves that run down it, and round it.
            const wave = light * f * (Math.sin(at * 2.3 - f * 5.5 + g * 0.9) + 0.55 * Math.sin(at * 3.7 - f * 8 + g * 2.1));
            const across = light * f * (0.8 * Math.sin(at * 1.7 - f * 4 + g * 0.45) + 0.4 * Math.sin(at * 2.9 + g * 1.3));
            const lift = light * f * 0.7 * Math.sin(at * 1.9 - f * 5 + g * 0.7);
            const stiff = s.stiff[j];
            const ax = across * cosY + wave * sinY;
            const az = wave * cosY - across * sinY;
            for (let a = 0; a < 3; a++) {
              const p = now[i + a];
              const push = (want[i + a] - p) * stiff + (a === 0 ? ax : a === 1 ? lift : az);
              now[i + a] = p + Math.max(-most, Math.min(most, (p - was[i + a]) * keep)) + push * h * h;
              was[i + a] = p;
            }
            // It keeps its length.
            const dx = now[i] - now[i - 3];
            const dy = now[i + 1] - now[i - 2];
            const dz = now[i + 2] - now[i - 1];
            const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
            const fit = d > s.link ? s.link / d : d < s.link * 0.8 ? (s.link * 0.8) / d : 1;
            now[i] = now[i - 3] + dx * fit;
            now[i + 1] = Math.max(low, now[i - 2] + dy * fit);
            now[i + 2] = now[i - 1] + dz * fit;
            // (No kinks in it: each bead's drawn on to the line of the two before.)
            if (j > 1 && s.limber) for (let a = 0; a < 3; a++) now[i + a] += (now[i - 3 + a] * 2 - now[i - 6 + a] - now[i + a]) * s.limber;
            // (And keeps clear of the sword.)
            if (reach) {
              v.set(now[i], now[i + 1], now[i + 2]).sub(hilt);
              const on = Math.min(reach, Math.max(0, v.dot(along)));
              v.addScaledVector(along, -on);
              const d1 = v.length() || 1;
              if (d1 < CLEAR) for (let a = 0; a < 3; a++) now[i + a] += ((a === 0 ? v.x : a === 1 ? v.y : v.z) * (CLEAR - d1)) / d1;
            }
          }
        }
        // (The robe keeps its room inside.)
        for (let j = 1; j < DOWN; j++) {
          let mx = 0;
          let mz = 0;
          for (let c = 0; c < ROUND; c++) {
            const i = (strands[robes[c]].o + j) * 3;
            mx += now[i] / ROUND;
            mz += now[i + 2] / ROUND;
          }
          const need = (0.1 + out[j]) * 0.62;
          for (let c = 0; c < ROUND; c++) {
            const i = (strands[robes[c]].o + j) * 3;
            const dx = now[i] - mx;
            const dz = now[i + 2] - mz;
            const d = Math.sqrt(dx * dx + dz * dz) || 1;
            if (d < need) {
              now[i] = mx + (dx / d) * need;
              now[i + 2] = mz + (dz / d) * need;
            }
          }
        }
        // (The ends of its blindfold never stand up over it, like a hare's ears; and no ribbon's blown round before it.)
        for (let i = 0; i < RIBBONS.length; i++) {
          const { o, n: beads } = strands[ribbons[i]];
          const tied = o * 3;
          for (let j = 1; j < beads; j++) {
            const q = (o + j) * 3;
            if (RIBBONS[i].head) now[q + 1] = Math.min(now[q + 1], skull.y + 0.02 - 0.03 * j);
            const before = (now[q] - now[tied]) * sinY + (now[q + 2] - now[tied + 2]) * cosY + 0.012 * j;
            if (before > 0) {
              now[q] -= sinY * before;
              now[q + 2] -= cosY * before;
            }
          }
        }
        // (And its hair goes round its head, not through it, nor through its back.)
        for (let i = 0; i < HAIRS; i++) {
          const { o } = strands[hairs[i]];
          for (let j = LAID_ON; j < HAIR; j++) {
            const q = (o + j) * 3;
            let dx = now[q] - skull.x;
            let dy = now[q + 1] - skull.y;
            let dz = now[q + 2] - skull.z;
            // (Never before its face, nor stood on end.)
            const before = dx * fx + dy * fy + dz * fz + SKULL.r * 0.75;
            if (before > 0) {
              dx -= fx * before;
              dy -= fy * before;
              dz -= fz * before;
            }
            const over = dx * ux + dy * uy + dz * uz - SKULL.r * 0.55;
            if (over > 0) {
              dx -= ux * over;
              dy -= uy * over;
              dz -= uz * over;
            }
            now[q] = skull.x + dx;
            now[q + 1] = skull.y + dy;
            now[q + 2] = skull.z + dz;
            const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
            const r = SKULL.r * 1.08;
            if (d < r) {
              now[q] = skull.x + (dx / d) * r;
              now[q + 1] = skull.y + (dy / d) * r;
              now[q + 2] = skull.z + (dz / d) * r;
            }
          }
        }
      }

      // --- And what's seen of it.
      const [body, right, left] = sheets;
      // (0 across is behind it, and the middle before.)
      weave(body, robes, DOWN, 2, true, ROUND / 2, k);
      shade(body, true);
      for (let s = 0; s < 2; s++) {
        const [from, bend, end] = arms[s];
        const part = s ? left : right;
        const sg = s ? -1 : 1;
        e.set(sg * YOKE.to[0], YOKE.to[1], YOKE.to[2]).applyMatrix4(worn.chest).divideScalar(k);
        c1.set(sg * YOKE.by[0], YOKE.by[1], YOKE.by[2]).applyMatrix4(worn.chest).divideScalar(k);
        outward.copy(c1).sub(e).normalize();
        for (let r = 0; r <= SY; r++) {
          const i0 = Math.min(ALONG - 2, Math.floor(r / 2));
          const u = r / 2 - i0;
          const [s0, s1, s2, s3] = [strands[sleeves[s][Math.max(0, i0 - 1)]].o, strands[sleeves[s][i0]].o, strands[sleeves[s][i0 + 1]].o, strands[sleeves[s][Math.min(ALONG - 1, i0 + 2)]].o];
          const g = u >= 1 ? LAST : u > 0 ? weights[1][1] : weights[1][0];
          const wide = SLEEVE.wide[i0] + (SLEEVE.wide[i0 + 1] - SLEEVE.wide[i0]) * u;
          // (Out along the arm; across it; and up from it.)
          f1.copy(bend).multiplyScalar(1 - (2 * r) / SY).addScaledVector(from, r / SY - 1).addScaledVector(end, r / SY).normalize();
          // (At the shoulder itself, half way round from the way it comes out of its neck.)
          if (r === 0) f1.add(outward).normalize();
          f2.crossVectors(Y, f1).normalize();
          if (f2.lengthSq() < 0.5) f2.set(cosY, 0, -sinY);
          f3.crossVectors(f1, f2).normalize();
          for (let i = 0; i <= SX; i++) {
            const n = i % SX;
            const q = (part.at + (r + YOKE.rows) * (SX + 1) + i) * 3;
            const j = n < OVER ? 0 : HANG - Math.abs(n - OVER + 1 - HANG);
            const [q0, q1, q2, q3] = [(s0 + j) * 3, (s1 + j) * 3, (s2 + j) * 3, (s3 + j) * 3];
            v.set(g[0] * now[q0] + g[1] * now[q1] + g[2] * now[q2] + g[3] * now[q3], g[0] * now[q0 + 1] + g[1] * now[q1 + 1] + g[2] * now[q2 + 1] + g[3] * now[q3 + 1], g[0] * now[q0 + 2] + g[1] * now[q1 + 2] + g[2] * now[q2 + 2] + g[3] * now[q3 + 2]);
            if (n < OVER) {
              const b = Math.PI * (n / (OVER - 1));
              v.addScaledVector(f2, Math.cos(b) * wide).addScaledVector(f3, Math.sin(b) * wide);
            } else {
              const f = j / HANG;
              v.addScaledVector(f2, (n - OVER + 1 < HANG ? -1 : n - OVER + 1 > HANG ? 1 : 0) * wide * (1 - 0.45 * f));
            }
            spots[q] = v.x * k;
            spots[q + 1] = v.y * k;
            spots[q + 2] = v.z * k;
          }
        }
        // In from there to its neck.
        const o = strands[sleeves[s][0]].o * 3;
        w.set(now[o], now[o + 1], now[o + 2]);
        f1.copy(bend).sub(from).normalize().add(outward).normalize();
        for (let r = 0; r < YOKE.rows; r++) {
          const u = r / YOKE.rows;
          const wide = YOKE.wide + (SLEEVE.wide[0] - YOKE.wide) * u;
          const turn = u * u;
          f3.copy(outward).multiplyScalar(1 - turn).addScaledVector(f1, turn).normalize();
          f2.crossVectors(Y, f3).normalize();
          if (f2.lengthSq() < 0.5) f2.set(cosY, 0, -sinY);
          f3.cross(f2).normalize();
          for (let i = 0; i <= SX; i++) {
            const n = i % SX;
            const q = (part.at + r * (SX + 1) + i) * 3;
            const j = n < OVER ? 0 : HANG - Math.abs(n - OVER + 1 - HANG);
            v.copy(e).multiplyScalar((1 - u) * (1 - u)).addScaledVector(c1, 2 * u * (1 - u)).addScaledVector(w, u * u);
            if (n < OVER) {
              const b = Math.PI * (n / (OVER - 1));
              v.addScaledVector(f2, Math.cos(b) * wide).addScaledVector(f3, Math.sin(b) * wide);
            } else {
              const d = o + j * 3;
              v.x += (now[d] - w.x) * u;
              v.y += (now[d + 1] - w.y) * u;
              v.z += (now[d + 2] - w.z) * u;
              v.addScaledVector(f2, (n - OVER + 1 < HANG ? -1 : n - OVER + 1 > HANG ? 1 : 0) * wide * (1 - (0.45 * j) / HANG));
            }
            spots[q] = v.x * k;
            spots[q + 1] = v.y * k;
            spots[q + 2] = v.z * k;
          }
        }
        shade(part, true);
      }
      RIBBONS.forEach((r, i) => {
        const part = sheets[3 + i];
        const { o } = strands[ribbons[i]];
        for (let j = 0; j <= part.h; j++) {
          // (Two of its rows to every bead, on a curve through them.)
          const l = j >> 1;
          const g = weights[1][j & 1];
          const [q0, q1, q2, q3] = [(o + Math.max(0, l - 1)) * 3, (o + l) * 3, (o + Math.min(LINKS - 1, l + 1)) * 3, (o + Math.min(LINKS - 1, l + 2)) * 3];
          w.set(g[0] * now[q0] + g[1] * now[q1] + g[2] * now[q2] + g[3] * now[q3], g[0] * now[q0 + 1] + g[1] * now[q1 + 1] + g[2] * now[q2 + 1] + g[3] * now[q3 + 1], g[0] * now[q0 + 2] + g[1] * now[q1 + 2] + g[2] * now[q2 + 2] + g[3] * now[q3 + 2]);
          const from = j & 1 ? q1 : q0;
          v.set(now[q2] - now[from], now[q2 + 1] - now[from + 1], now[q2 + 2] - now[from + 2]).normalize();
          // (Broadside to whoever's looking, more or less, turning over as it goes.)
          e.copy(camera).divideScalar(k).sub(w).normalize();
          c1.crossVectors(v, e).normalize().applyAxisAngle(v, 0.95 * Math.sin(t * 1.3 - j * 0.25 + i * 2) * (j / part.h));
          const wide = r.wide * (0.6 + 0.6 * Math.sin(Math.PI * (0.15 + (0.85 * j) / part.h)));
          for (let x = 0; x < 3; x++) {
            const q = (part.at + j * 3 + x) * 3;
            spots[q] = (w.x + c1.x * (x - 1) * wide) * k;
            spots[q + 1] = (w.y + c1.y * (x - 1) * wide) * k;
            spots[q + 2] = (w.z + c1.z * (x - 1) * wide) * k;
          }
        }
        shade(part, false);
      });
      const mane = sheets[sheets.length - 1];
      weave(mane, hairs, HAIR, 2, false, 0, k);
      shade(mane, false);
      geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
    },
  };
}
