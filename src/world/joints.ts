/* Elbows and knees. As the figures were made, all of the bend in one was between two rings of its corners: the arm on the one side was
   the upper arm's, and on the other the forearm's, and folded to a right angle for a run the inside of it was crushed flat. So what's
   either side of the joint is shared out anew between its two bones, by how far along it is and nothing else: evenly over a good two
   thirds of the thickness of the limb each way, and half and half at the joint itself. */
import * as THREE from 'three';
import { pieces } from './skirts';

const JOINTS = ['l', 'r'].flatMap((s) => [
  [`upperarm${s}`, `lowerarm${s}`, `wrist${s}`],
  [`upperleg${s}`, `lowerleg${s}`, `foot${s}`],
]);
/** How far either way the bend goes, in half thicknesses of the limb there; and no further than so much of the bone. */
const REACH = { upperarm: 1.9, upperleg: 2.6 };
const MOST = 0.62;
const LEAST = 0.4;
/** Anything this far from how it was made isn't a limb with a joint in it (a golem's elbow's two boulders, one hung over the other). */
const OTHER = 0.6;

/** Every elbow and knee of a figure (as `rebuild` has left it, its arms held straight out), bent over its own length. */
export function easeJoints(scene: THREE.Object3D) {
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    const mesh = o as THREE.SkinnedMesh;
    if (!mesh.isSkinnedMesh || mesh.geometry.index) return;
    const g = mesh.geometry;
    const { position: pos, skinIndex, skinWeight } = g.attributes;
    const { bones, boneInverses } = mesh.skeleton;
    const n = pos.count;
    const [si, sw] = [new Uint16Array(n * 4), new Float32Array(n * 4)];
    for (let i = 0; i < n * 4; i++) {
      si[i] = skinIndex.getComponent(i >> 2, i & 3);
      sw[i] = skinWeight.getComponent(i >> 2, i & 3);
    }
    // (Where everything is in its own rest: every bone has it in the same place there.)
    const at = new Float32Array(n * 3);
    const v = new THREE.Vector3();
    for (let i = 0; i < n; i++) v.fromBufferAttribute(pos, i).applyMatrix4(mesh.bindMatrix).toArray(at, i * 3);
    let whose: Int32Array | null = null;
    const joint = new THREE.Matrix4();
    const place = (b: number) => new THREE.Vector3().setFromMatrixPosition(joint.copy(boneInverses[b]).invert());
    for (const names of JOINTS) {
      const [a, b, c] = names.map((name) => bones.findIndex((x) => x.name === name));
      if (a < 0 || b < 0 || c < 0) continue;
      const [A, B, C] = [place(a), place(b), place(c)];
      const up = B.clone().sub(A);
      const down = C.clone().sub(B);
      const short = Math.min(up.length(), down.length());
      const way = up.normalize().add(down.normalize()).normalize();
      // What's these two bones' and nobody else's, how far along it is, and how thick it is there.
      const own: number[] = [];
      const along: number[] = [];
      const thick: number[] = [];
      for (let i = 0; i < n; i++) {
        let [wa, wb] = [0, 0];
        for (let k = 0; k < 4; k++) {
          if (si[i * 4 + k] === a) wa += sw[i * 4 + k];
          else if (si[i * 4 + k] === b) wb += sw[i * 4 + k];
        }
        if (wa + wb < 0.98) continue;
        v.fromArray(at, i * 3).sub(B);
        const u = v.dot(way);
        if (Math.abs(u) > MOST * short) continue;
        own.push(i);
        along.push(u);
        if (Math.abs(u) < 0.25 * short) thick.push(v.addScaledVector(way, -u).length());
      }
      if (thick.length < 6) continue;
      thick.sort((x, y) => x - y);
      const reach = Math.min(MOST, Math.max(LEAST, (REACH[names[0].slice(0, -1) as keyof typeof REACH] * thick[thick.length >> 1]) / short)) * short;
      const shared = (u: number) => {
        const t = Math.min(1, Math.max(0, u / reach / 2 + 0.5));
        return 0.4 * t * t * (3 - 2 * t) + 0.6 * t;
      };
      // (A buckle, a spike, a plate strapped to the one bone: it stays on it, and all of it.)
      whose ??= pieces(at, 0, n);
      const share = new Map<number, [least: number, most: number, off: number]>();
      own.forEach((i, j) => {
        let w = 0;
        for (let k = 0; k < 4; k++) if (si[i * 4 + k] === b) w += sw[i * 4 + k];
        const off = Math.abs(w - shared(along[j]));
        const s = share.get(whose![i]);
        if (s) [s[0], s[1], s[2]] = [Math.min(s[0], w), Math.max(s[1], w), Math.max(s[2], off)];
        else share.set(whose![i], [w, w, off]);
      });
      own.forEach((i, j) => {
        const [least, most, off] = share.get(whose![i])!;
        if (most - least < 0.3 || off > OTHER) return;
        const w = shared(along[j]);
        si.set([a, b, 0, 0], i * 4);
        sw.set([1 - w, w, 0, 0], i * 4);
      });
    }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  });
}
