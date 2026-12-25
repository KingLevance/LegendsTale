/* The way the Tidewyrm goes (tidewyrm.ts), and the sea it goes through: worked out once, for the scene to put things by
   and for what's drawn (props23.ts) to lie along. */
import * as THREE from 'three';

/** How long it is, from its tail to its neck; and how far up from the sea it holds what it's caught. */
const LONG = 58;
export const HIGH = 25;
/** ...and how long it's drawn, by which way it's going. */
export const longOf = (way: number) => (way ? 26 : LONG);

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const round = (from: number, by: number, n: number, r: number, y0: number, y1: number) =>
  Array.from({ length: n + 1 }, (_, i) => v(Math.cos(from + (by * i) / n) * r, y0 + ((y1 - y0) * i) / n, Math.sin(from + (by * i) / n) * r));

/** Each way, right / up / on from where it's centred. The first: straight up out of the sea, once and a quarter round what
 *  it's thrown up, over the top, and down through the middle of it. The second (about whoever called it): up out of the
 *  ground before them, over, and its head put down in front of them. */
const WAYS = [
  [v(0, -90, 0), v(0, -40, 0), v(0, -12, 0), v(0.2, 2, -0.3), v(1.8, 8, -2.8), v(4.6, 13.3, -5.8), v(8, 17, -6), ...round(-0.35, 7.6, 11, 10.2, HIGH - 5, HIGH + 5.5), v(1, HIGH + 9, 11.6), v(-3, HIGH + 15, 11.4), v(-4.4, HIGH + 21.5, 9), v(-3, HIGH + 25, 4), v(-0.6, HIGH + 20.5, 0.2), v(0, HIGH + 8, 0), v(0, 9, 0), v(0, 0, 0), v(0, -40, 0), v(0, -110, 0)],
  [v(-7, -60, 25), v(-7, -20, 25), v(-7, 0, 25), v(-6.9, 7, 24.4), v(-5.8, 11.2, 21), v(-3.5, 10.6, 16.5), v(-1.3, 6.4, 13.2), v(-0.2, 2.9, 10.9), v(0, 1.8, 8.4), v(0, 1.75, 6.75)],
];
/** Points of the first way worth knowing: at the sea's face; as it comes round what it's caught; over the top; at what
 *  it's caught; and back at the sea. */
const STEP = 24;
const upAt = (i: number) => i * STEP;
const lay = (points: THREE.Vector3[], way: number) => {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const n = (points.length - 1) * STEP;
  const at = Array.from({ length: n + 1 }, (_, i) => curve.getPoint(i / n));
  // (No bend tighter than it can go round: worn down till it's smooth.)
  for (const c of ['x', 'y', 'z'] as const) {
    const a = Float64Array.from(at, (p) => p[c]);
    for (let k = 0; k < 500; k++) {
      let before = a[0];
      let here = a[1];
      for (let i = 1; i < n; i++) {
        const after = a[i + 1];
        a[i] = (before + 2 * here + after) / 4;
        before = here;
        here = after;
      }
    }
    at.forEach((p, i) => (p[c] = a[i]));
  }
  const far = [0];
  for (let i = 1; i <= n; i++) far.push(far[i - 1] + at[i].distanceTo(at[i - 1]));
  // Which way its back is, at each place: up, or out from the middle of what it's going round, turned into by degrees. (Kept
  // to the way, not worked out from its tail as it goes, or its skin would creep round it.)
  const back = at.map((p, i) => {
    const on = at[Math.min(n, i + 1)].clone().sub(at[Math.max(0, i - 1)]).normalize();
    const out = way ? v(0, 0, 0) : v(p.x, 0, p.z);
    const want = out.lengthSq() > 4 ? out.normalize().setY(0.5) : v(0, 0.5, 0);
    return { on, want };
  });
  const up = back.map(() => v(0, 0, 0));
  const square = (u: THREE.Vector3, on: THREE.Vector3) => u.addScaledVector(on, -u.dot(on)).normalize();
  // (From where it's plain, over the top, and carried back and on from there.)
  const mid = way ? Math.round(n * 0.45) : upAt(9);
  up[mid].copy(square(back[mid].want.clone(), back[mid].on));
  for (const by of [1, -1])
    for (let i = mid + by; i >= 0 && i <= n; i += by) {
      const step = at[i].distanceTo(at[i - by]);
      up[i].copy(up[i - by]).addScaledVector(back[i].want, Math.min(0.2, step * 0.06));
      square(up[i], back[i].on);
    }
  return { at, far, up };
};
// (Worked out when somebody's first about to call it, behind the loading screen, and not as the game opens: a fifth of a
// second on a phone, and most never will.)
let laid: ReturnType<typeof lay>[] | null = null;
export const ways = () => (laid ??= WAYS.map(lay));
const upTo = (way: number, i: number) => ways()[way].far[i * STEP];
const marks = () => ({ sea: upTo(0, 3), coil: upTo(0, 7), coiled: upTo(0, 18), top: upTo(0, 22), prey: upTo(0, 24) + 8, dive: upTo(0, 26) });
const bows = () => ({ sea: upTo(1, 2), over: upTo(1, 5), down: upTo(1, 9) });
let marked: ReturnType<typeof marks> | null = null;
let bowed: ReturnType<typeof bows> | null = null;
export const MARK = () => (marked ??= marks());
export const BOW = () => (bowed ??= bows());
/** How far its snout is ahead of where its neck ends, in its own thicknesses. */
export const SNOUT = 5.8;

/** Where it is, `s` along the way: right, up, on (and which way its back is). */
export function along(way: number, s: number, out: THREE.Vector3, back?: THREE.Vector3): THREE.Vector3 {
  const { at, far, up } = ways()[way];
  let [a, b] = [0, far.length - 1];
  const d = Math.max(0, Math.min(far[b], s));
  while (b - a > 1) {
    const m = (a + b) >> 1;
    if (far[m] <= d) a = m;
    else b = m;
  }
  const k = (d - far[a]) / (far[b] - far[a] || 1);
  back?.lerpVectors(up[a], up[b], k).normalize();
  return out.lerpVectors(at[a], at[b], k);
}

/** How wide the whirlpool is. */
export const WHIRL = 9.5;
/** The face of the sea, `r` out from its middle, over (or under) its level: sunk in the middle by `sunk`, and a wave
 *  `tall` going out, `ring` from there. */
export const swell = (r: number, sunk: number, ring: number, tall: number) => -sunk * Math.exp(-((r / WHIRL) ** 2)) + tall * Math.exp(-(((r - ring) / 4.2) ** 2));
