/* The way the storm's two drakes go (Skyfang Drake, spellcuts4.ts): round the ball of storm, rising and falling, then in
   and down round each other onto whoever's under it. Worked out once, for the scene to put things by and for what's drawn
   (props3.ts) to lie along: each part of a drake goes where the one before it went. */
import * as THREE from 'three';

/** How thick one is, and how long at that from its tail to its neck (its model's own length: meshy.ts). */
export const THICK = 1.55;
export const LONG = THICK * 42.16;
/** How far out from the ball they go; how fast; and how far under it is what they dive at. */
export const RING = 27;
export const PACE = 20.5;
const DROP = 35.5;
/** Where round it (0 to its right, a quarter on beyond it) each leaves the ring, and how far it's come by then. */
const LEAVE = [5.5, 5.5 + Math.PI];
const ROUND = 7.4;
const FALL = 2.1;

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const N = 960;
const made = LEAVE.map((leave, way) => {
  const at: THREE.Vector3[] = [];
  for (let i = 0; i <= N; i++) {
    // (`d` below 0: still on the ring, that much of a turn from leaving it. Then 0 to 1, all the way down.)
    const a = -ROUND + ((ROUND + FALL) * i) / N;
    const d = Math.max(0, a / FALL);
    const turn = leave + (a < 0 ? a : FALL * (d - 0.62 * d * d * d));
    const wave = Math.cos(Math.min(0, a) * 4) * (1 - d * d);
    const out = (RING + Math.sin(Math.min(0, a) * 4) * 1.6) * (1 - d * d * (1.9 - 0.9 * d * d)) + 0.6 * d;
    const y = (way ? -3 : 4) * (1 - d) + 3 * wave - (DROP + 3) * d * d * (1.7 - 0.7 * d);
    at.push(v(Math.cos(turn) * out, y, Math.sin(turn) * out - 4 * d * d));
  }
  // (Eased where one leads into the next.)
  for (let pass = 0; pass < 2; pass++) {
    const was = at.map((p) => p.clone());
    for (let i = 1; i < N; i++) {
      const w = Math.min(26, i, N - i);
      at[i].set(0, 0, 0);
      for (let j = -w; j <= w; j++) at[i].add(was[i + j]);
      at[i].divideScalar(2 * w + 1);
    }
  }
  const far = [0];
  for (let i = 1; i <= N; i++) far.push(far[i - 1] + at[i].distanceTo(at[i - 1]));
  // Which way its back is, at each place: up and a little out, turned into by degrees and carried on down (kept to the
  // way, not worked out from its tail as it goes, or its skin would creep round it).
  const up: THREE.Vector3[] = [];
  for (let i = 0; i <= N; i++) {
    const on = at[Math.min(N, i + 1)].clone().sub(at[Math.max(0, i - 1)]).normalize();
    const want = v(at[i].x, 0, at[i].z).normalize().multiplyScalar(0.4).setY(1);
    const u = i ? up[i - 1].clone().addScaledVector(want, Math.min(0.2, 0.05 * (far[i] - far[i - 1]))) : want;
    up.push(u.addScaledVector(on, -u.dot(on)).normalize());
  }
  return { at, far, up };
});
/** How far along each is where it leaves the ring, and at the end of its dive. */
export const OFF = made.map((m) => m.far[Math.round((N * ROUND) / (ROUND + FALL))]);
export const END = made.map((m) => m.far[N]);

/** Where a drake is, `s` along its way: right, up and on from the middle of the ball (and which way its back is). */
export function drakeway(way: number, s: number, out: THREE.Vector3, back?: THREE.Vector3): THREE.Vector3 {
  const { at, far, up } = made[way];
  let [a, b] = [0, N];
  const d = Math.max(0, Math.min(far[N], s));
  while (b - a > 1) {
    const m = (a + b) >> 1;
    if (far[m] <= d) a = m;
    else b = m;
  }
  const k = (d - far[a]) / (far[b] - far[a] || 1);
  back?.lerpVectors(up[a], up[b], k).normalize();
  return out.lerpVectors(at[a], at[b], k);
}
