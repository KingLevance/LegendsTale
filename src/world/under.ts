/* What a leg's let have under a skirt. A robe's cut to go round a pair of legs, and the legs inside these were made as thick as the
   robe: there was no room for a thigh in there to move, and it came out through the back of it, or the side, a little, every stride.
   Nobody sees that leg. So where there's cloth over it, it's drawn in toward its bone by some of its thickness, and no more of it than
   that's shown: by the hem it's as it was. */
import * as THREE from 'three';
import { flat } from './quick';

/** How much of it's drawn in, where it's covered all round. */
const DRAWN_IN = 0.24;
/** ...and how far up under the hem (legs) it's all of that, if he's been given an outline. */
const EASE = 0.13;
const LEG = /Leg_?(Left|Right|L|R)$/i;
const CLOTH = /Body|Skirt|Robe|Coat|Tabard|Armor/i;
/** So many ways round a leg, and so many steps down it. */
const ROUND = 12;
const DOWN = 14;
const STILL = new THREE.Matrix4();
const [X, D, Z] = [0, 1, 2].map(() => new Float64Array(3));

/** `scene`: a figure as `rebuild` has left it. `stout`: how many times as thick its thighs are as they were made, if it's been given an
    outline since (see outline.ts): that's for what shows of them, and under his coat they're to be no thicker than they were. */
export function roomUnder(scene: THREE.Object3D, stout = 1) {
  const v = new THREE.Vector3();
  const m = new THREE.Matrix4();
  scene.traverse((o) => {
    const mesh = o as THREE.SkinnedMesh;
    const g = mesh.geometry;
    const parts = mesh.isSkinnedMesh && !g.index && (g.userData.parts as { name: string; count: number }[] | undefined);
    if (!parts || !parts.some((p) => LEG.test(p.name))) return;
    const { bones, boneInverses } = mesh.skeleton;
    const pos = g.attributes.position;
    const place = (n: string) => {
      const i = bones.findIndex((b) => b.name === n);
      return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(m.copy(boneInverses[i]).invert());
    };
    const back = new THREE.Matrix4().copy(mesh.bindMatrix).invert();
    let fresh: THREE.BufferAttribute | null = null;
    // (Where everything is, stood at rest.)
    const at = flat(pos, 3);
    // (The middle of him, which isn't always at nought: a model packed small has its corners told from the middle of whichever piece
    // came first, and that's one of his legs as often as not. Told by nought, both legs were on the one side of it, and the left was
    // drawn in toward the right one's bone: a thigh that went out sideways to its own knee, on the hero of all people.)
    const hips = [place('upperlegl'), place('upperlegr')];
    const mid = hips[0] && hips[1] ? (hips[0].x + hips[1].x) / 2 : 0;
    if (!STILL.equals(mesh.bindMatrix)) for (let i = 0; i < pos.count; i++) v.fromArray(at, i * 3).applyMatrix4(mesh.bindMatrix).toArray(at, i * 3);
    for (const s of ['l', 'r']) {
      const [hip, knee, foot] = [`upperleg${s}`, `lowerleg${s}`, `foot${s}`].map(place);
      if (!hip || !knee || !foot) continue;
      const long = hip.distanceTo(foot);
      const thigh = hip.distanceTo(knee) / long;
      const side = hip.x > mid ? 1 : -1;
      // Where along it a place is (down the thigh, and on down the shin), and how far off the bone there, ahead and aside.
      const kx = knee.x - hip.x;
      const kz = knee.z - hip.z;
      const fx = foot.x - knee.x;
      const fz = foot.z - knee.z;
      let u = 0;
      let ox = 0;
      let oz = 0;
      const read = (i: number) => {
        u = (hip.y - at[i * 3 + 1]) / long;
        if (u < thigh) {
          const k = Math.max(0, u / thigh);
          ox = at[i * 3] - hip.x - kx * k;
          oz = at[i * 3 + 2] - hip.z - kz * k;
        } else {
          const k = Math.min(1, (u - thigh) / (1 - thigh));
          ox = at[i * 3] - knee.x - fx * k;
          oz = at[i * 3 + 2] - knee.z - fz * k;
        }
      };
      const ring = (z: number, x: number) => ((Math.atan2(z, x) / (Math.PI * 2) + 1) % 1) * ROUND;
      // (How thick it is.)
      const far: number[] = [];
      let from = 0;
      for (const p of parts) {
        if (LEG.test(p.name))
          for (let i = from; i < from + p.count; i++) {
            if ((at[i * 3] - mid) * side <= 0) continue;
            read(i);
            if (u > 0.1 && u < 0.6) far.push(Math.hypot(ox, oz));
          }
        from += p.count;
      }
      if (far.length < 12) continue;
      far.sort((a, b) => a - b);
      const thick = far[Math.floor(far.length * 0.6)];
      // Where there's cloth over it.
      const over = new Uint8Array(ROUND * DOWN);
      /** How far down the cloth comes, each way round. */
      const hem = new Float32Array(ROUND);
      const cloth = (x: number, u: number, z: number) => {
        if (u < 0 || u >= 1) return;
        const d = Math.sqrt(x * x + z * z);
        if (d < (0.75 / stout) * thick || d > 3.2 * thick) return;
        const w = Math.floor(ring(z, x)) % ROUND;
        over[Math.floor(u * DOWN) * ROUND + w] = 1;
        hem[w] = Math.max(hem[w], u);
      };
      from = 0;
      for (const p of parts) {
        if (!LEG.test(p.name) && CLOTH.test(p.name))
          for (let i = from; i < from + p.count; i += 3) {
            // (By its middle and its edges: a big one covers more than its corners.)
            for (let k = 0; k < 3; k++) {
              read(i + k);
              X[k] = ox;
              D[k] = u;
              Z[k] = oz;
            }
            if (Math.max(D[0], D[1], D[2]) < 0 || Math.min(D[0], D[1], D[2]) >= 1) continue;
            cloth((X[0] + X[1] + X[2]) / 3, (D[0] + D[1] + D[2]) / 3, (Z[0] + Z[1] + Z[2]) / 3);
            for (let k = 0; k < 3; k++) {
              const n = (k + 1) % 3;
              cloth(X[k], D[k], Z[k]);
              cloth((X[k] + X[n]) / 2, (D[k] + D[n]) / 2, (Z[k] + Z[n]) / 2);
            }
          }
        from += p.count;
      }
      // (It covers what's above it too, as far as the belt: and a thigh on the inside's covered by the other one.)
      for (let r = 0; r < ROUND; r++) for (let d = DOWN - 2; d >= 0; d--) if (over[(d + 1) * ROUND + r]) over[d * ROUND + r] = 1;
      // (Or as far as it comes to one side of there, or the other: a skirt stands a long way off the front of a leg.)
      const hems = hem.map((h, w) => Math.max(h, hem[(w + 1) % ROUND], hem[(w + ROUND - 1) % ROUND]));
      const covered = (u: number, r: number) => {
        // (Of what's about there, and a step further down: at the hem it's as it was.)
        let n = 0;
        for (let d = u; d < u + 0.13; d += 0.06) {
          if (d >= 1) break;
          const row = Math.max(0, Math.floor(d * DOWN)) * ROUND;
          for (let k = -1; k <= 1; k++) n += over[row + ((Math.floor(r) + k + ROUND) % ROUND)];
        }
        return n / 9;
      };
      from = 0;
      for (const p of parts) {
        if (LEG.test(p.name))
          for (let i = from; i < from + p.count; i++) {
            if ((at[i * 3] - mid) * side < 0) continue;
            read(i);
            if (u > 0.95) continue;
            const all = covered(Math.max(0, u), ring(oz, ox));
            let k = DRAWN_IN * all * all * (3 - 2 * all);
            if (stout !== 1) {
              // (A stouter one has further to come in, and it's to be seen to go up into his coat as thick as it comes out: so it's by how
              // far above the hem it is, and by degrees.)
              const w = ring(oz, ox) - 0.5;
              const [i0, v] = [Math.floor(w), w - Math.floor(w)];
              const down = hems[(i0 + ROUND) % ROUND] * (1 - v) + hems[(i0 + 1) % ROUND] * v;
              const up = Math.min(1, Math.max(0, (down + 0.045 - Math.max(0, u)) / EASE));
              const by = up * up * (3 - 2 * up);
              const his = 1 - (1 - DRAWN_IN * 1.6 * by) * (1 - (1 - 1 / stout) * by);
              // (The inside of it was never let out: there it's in by whichever's the more.)
              k = ox * side < 0 ? Math.max(k, his) : his;
            }
            if (k <= 0) continue;
            fresh ??= new THREE.BufferAttribute(flat(pos, 3), 3);
            v.set(at[i * 3] - ox * k, at[i * 3 + 1], at[i * 3 + 2] - oz * k).applyMatrix4(back);
            fresh.setXYZ(i, v.x, v.y, v.z);
          }
        from += p.count;
      }
    }
    if (fresh) g.setAttribute('position', fresh);
  });
}
