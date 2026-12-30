/* What a leg's let have under a skirt. A robe's cut to go round a pair of legs, and the legs inside these were made as thick as the
   robe: there was no room for a thigh in there to move, and it came out through the back of it, or the side, a little, every stride.
   Nobody sees that leg. So where there's cloth over it, it's drawn in toward its bone by some of its thickness, and no more of it than
   that's shown: by the hem it's as it was. */
import * as THREE from 'three';

/** How much of it's drawn in, where it's covered all round. */
const DRAWN_IN = 0.24;
const LEG = /Leg_?(Left|Right|L|R)$/i;
const CLOTH = /Body|Skirt|Robe|Coat|Tabard|Armor/i;
/** So many ways round a leg, and so many steps down it. */
const ROUND = 12;
const DOWN = 14;

/** `scene`: a figure as `rebuild` has left it. */
export function roomUnder(scene: THREE.Object3D) {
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
    for (const s of ['l', 'r']) {
      const [hip, knee, foot] = [`upperleg${s}`, `lowerleg${s}`, `foot${s}`].map(place);
      if (!hip || !knee || !foot) continue;
      const long = hip.distanceTo(foot);
      const thigh = hip.distanceTo(knee) / long;
      const side = hip.x > 0 ? 1 : -1;
      // Where along it a place is, which way out, and how far: down the thigh, and on down the shin.
      const at = new THREE.Vector3();
      const read = (i: number) => {
        v.fromBufferAttribute(pos, i).applyMatrix4(mesh.bindMatrix);
        const u = (hip.y - v.y) / long;
        if (u < thigh) at.lerpVectors(hip, knee, Math.max(0, u / thigh));
        else at.lerpVectors(knee, foot, Math.min(1, (u - thigh) / (1 - thigh)));
        return u;
      };
      const ring = (z: number, x: number) => ((Math.atan2(z, x) / (Math.PI * 2) + 1) % 1) * ROUND;
      // (How thick it is.)
      const far: number[] = [];
      let from = 0;
      for (const p of parts) {
        if (LEG.test(p.name))
          for (let i = from; i < from + p.count; i++) {
            const u = read(i);
            if (v.x * side > 0 && u > 0.1 && u < 0.6) far.push(Math.hypot(v.x - at.x, v.z - at.z));
          }
        from += p.count;
      }
      if (far.length < 12) continue;
      far.sort((a, b) => a - b);
      const thick = far[Math.floor(far.length * 0.6)];
      // Where there's cloth over it.
      const over = new Uint8Array(ROUND * DOWN);
      from = 0;
      for (const p of parts) {
        if (!LEG.test(p.name) && CLOTH.test(p.name))
          for (let i = from; i < from + p.count; i += 3) {
            // (By its edges: a big one covers more than its corners.)
            let [x, y, z] = [0, 0, 0];
            const c = [0, 1, 2].map((k) => {
              const u = read(i + k);
              [x, y, z] = [x + (v.x - at.x) / 3, y + u / 3, z + (v.z - at.z) / 3];
              return [v.x - at.x, u, v.z - at.z];
            });
            for (const [cx, u, cz] of [...c, [x, y, z], ...c.map((a, k) => a.map((n, j) => (n + c[(k + 1) % 3][j]) / 2))]) {
              const d = Math.hypot(cx, cz);
              if (u < 0 || u >= 1 || d < 0.75 * thick || d > 3.2 * thick) continue;
              over[Math.floor(u * DOWN) * ROUND + (Math.floor(ring(cz, cx)) % ROUND)] = 1;
            }
          }
        from += p.count;
      }
      // (It covers what's above it too, as far as the belt: and a thigh on the inside's covered by the other one.)
      for (let r = 0; r < ROUND; r++) for (let d = DOWN - 2; d >= 0; d--) if (over[(d + 1) * ROUND + r]) over[d * ROUND + r] = 1;
      const covered = (u: number, r: number) => {
        // (Of what's about there, and a step further down: at the hem it's as it was.)
        let n = 0;
        for (let k = -1; k <= 1; k++) for (const d of [u, u + 0.06, u + 0.12]) n += d >= 1 ? 0 : over[Math.max(0, Math.floor(d * DOWN)) * ROUND + ((Math.floor(r) + k + ROUND) % ROUND)];
        return n / 9;
      };
      from = 0;
      for (const p of parts) {
        if (LEG.test(p.name))
          for (let i = from; i < from + p.count; i++) {
            const u = read(i);
            if (v.x * side < 0 || u > 0.95) continue;
            const by = covered(Math.max(0, u), ring(v.z - at.z, v.x - at.x));
            if (!by) continue;
            const k = 1 - DRAWN_IN * by * by * (3 - 2 * by);
            fresh ??= new THREE.BufferAttribute(new Float32Array(pos.count * 3).map((_, j) => pos.getComponent(Math.floor(j / 3), j % 3)), 3);
            v.set(at.x + (v.x - at.x) * k, v.y, at.z + (v.z - at.z) * k).applyMatrix4(back);
            fresh.setXYZ(i, v.x, v.y, v.z);
          }
        from += p.count;
      }
    }
    if (fresh) g.setAttribute('position', fresh);
  });
}
