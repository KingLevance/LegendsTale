/* The sums that place everything, written out. Most of what the game asks of a phone's processor (its JavaScript runs
   without a compiler there) is one figure's bones after another: each bone placed on its parent, then each measured
   against its rest for the skin to follow. three.js does it through half a dozen small calls to a bone, and as though
   any of it might be a picture in perspective; here it's the same sums, only those that can come out as anything, in
   one go. */
import * as THREE from 'three';

/** Place `o` on its parent: its own matrix, and (`world`) where that puts it in the world. */
export function place(o: THREE.Object3D, world: boolean) {
  const { position: p, scale: s } = o;
  // (Read from where it keeps them: by their names, each is a call.)
  const { _x: x, _y: y, _z: z, _w: w } = o.quaternion as unknown as { _x: number; _y: number; _z: number; _w: number };
  const x2 = x + x;
  const y2 = y + y;
  const z2 = z + z;
  const xx = x * x2;
  const xy = x * y2;
  const xz = x * z2;
  const yy = y * y2;
  const yz = y * z2;
  const zz = z * z2;
  const wx = w * x2;
  const wy = w * y2;
  const wz = w * z2;
  const sx = s.x;
  const sy = s.y;
  const sz = s.z;
  const m = o.matrix.elements;
  const a0 = (m[0] = (1 - (yy + zz)) * sx);
  const a1 = (m[1] = (xy + wz) * sx);
  const a2 = (m[2] = (xz - wy) * sx);
  const b0 = (m[4] = (xy - wz) * sy);
  const b1 = (m[5] = (1 - (xx + zz)) * sy);
  const b2 = (m[6] = (yz + wx) * sy);
  const c0 = (m[8] = (xz + wy) * sz);
  const c1 = (m[9] = (yz - wx) * sz);
  const c2 = (m[10] = (1 - (xx + yy)) * sz);
  const d0 = (m[12] = p.x);
  const d1 = (m[13] = p.y);
  const d2 = (m[14] = p.z);
  m[3] = m[7] = m[11] = 0;
  m[15] = 1;
  if (!world) return;
  const t = o.matrixWorld.elements;
  const on = o.parent;
  if (!on) {
    for (let i = 0; i < 16; i++) t[i] = m[i];
    return;
  }
  const f = on.matrixWorld.elements;
  const f0 = f[0];
  const f1 = f[1];
  const f2 = f[2];
  const f4 = f[4];
  const f5 = f[5];
  const f6 = f[6];
  const f8 = f[8];
  const f9 = f[9];
  const f10 = f[10];
  t[0] = f0 * a0 + f4 * a1 + f8 * a2;
  t[1] = f1 * a0 + f5 * a1 + f9 * a2;
  t[2] = f2 * a0 + f6 * a1 + f10 * a2;
  t[4] = f0 * b0 + f4 * b1 + f8 * b2;
  t[5] = f1 * b0 + f5 * b1 + f9 * b2;
  t[6] = f2 * b0 + f6 * b1 + f10 * b2;
  t[8] = f0 * c0 + f4 * c1 + f8 * c2;
  t[9] = f1 * c0 + f5 * c1 + f9 * c2;
  t[10] = f2 * c0 + f6 * c1 + f10 * c2;
  t[12] = f0 * d0 + f4 * d1 + f8 * d2 + f[12];
  t[13] = f1 * d0 + f5 * d1 + f9 * d2 + f[13];
  t[14] = f2 * d0 + f6 * d1 + f10 * d2 + f[14];
  t[3] = t[7] = t[11] = 0;
  t[15] = 1;
}

/** Which picture this is: a skeleton is worked out once for each, whoever asks (see `once`). */
let frame = 0;
export const nextFrame = () => void frame++;

/** From now on this skeleton is worked out once a picture. (three.js means to do so itself, but counts the shadows, the
    world and the glow as a picture each: whoever casts a shadow was worked out, and sent to the graphics chip, two or
    three times over.) Bones that aren't in the figure any more (see `shed`) are passed over. `resting`:
    whether its figure sits this one out, left just as it was. */
export function once(sk: THREE.Skeleton, resting?: () => boolean) {
  const own = sk as THREE.Skeleton & { lsOnce?: boolean };
  if (own.lsOnce) return;
  own.lsOnce = true;
  const update = sk.update.bind(sk);
  // (The first time as three.js would, every bone of it.)
  let done = -1;
  let list: number[] | null = null;
  sk.update = () => {
    if (done === frame || resting?.()) return;
    done = frame;
    if (!list) {
      list = sk.bones.map((b, i) => (b?.parent ? i : -1)).filter((i) => i >= 0);
      update();
      return;
    }
    const { bones, boneInverses, boneMatrices: out } = sk;
    if (!out) return;
    for (let n = 0; n < list.length; n++) {
      const i = list[n];
      const a = bones[i].matrixWorld.elements;
      const b = boneInverses[i].elements;
      const a0 = a[0];
      const a1 = a[1];
      const a2 = a[2];
      const a4 = a[4];
      const a5 = a[5];
      const a6 = a[6];
      const a8 = a[8];
      const a9 = a[9];
      const a10 = a[10];
      let k = i * 16;
      for (let c = 0; c < 16; c += 4) {
        const x = b[c];
        const y = b[c + 1];
        const z = b[c + 2];
        const w = c === 12 ? 1 : 0;
        out[k] = a0 * x + a4 * y + a8 * z + (w && a[12]);
        out[k + 1] = a1 * x + a5 * y + a9 * z + (w && a[13]);
        out[k + 2] = a2 * x + a6 * y + a10 * z + (w && a[14]);
        out[k + 3] = w;
        k += 4;
      }
    }
    if (sk.boneTexture) sk.boneTexture.needsUpdate = true;
  };
}

/** Take the animator's own handles off a figure (eighteen of its forty-one bones are only the levers its clips were made
    with: no skin hangs from them, nothing moves them now). They stay in the skeleton's list, where the skin counts by
    number, but are no longer carried about. */
export function shed(figure: THREE.Object3D) {
  const off: THREE.Object3D[] = [];
  figure.traverse((o) => {
    if ((o as THREE.Bone).isBone && /IK|^control-/.test(o.name)) off.push(o);
  });
  for (const o of off) o.removeFromParent();
}
