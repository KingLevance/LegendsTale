import { describe, expect, it } from '@jest/globals';
import * as THREE from 'three';

import { gownOn } from '../gown';
import { skirtsOf } from '../skirts';

/** A pair of legs under some hips, as the collection's are: each bone running down along its own y, and four more for a short skirt. */
function legs() {
  const body = new THREE.Group();
  const bone = (name: string, on: THREE.Object3D, x: number, y: number, over = false) => {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(x, y, 0);
    if (over) b.rotation.x = Math.PI;
    on.add(b);
    return b;
  };
  const hips = bone('hips', body, 0, 1);
  for (const [s, x] of [['l', 0.1], ['r', -0.1]] as const) bone(`foot${s}`, bone(`lowerleg${s}`, bone(`upperleg${s}`, hips, x, 0, true), 0, 0.45), 0, 0.45);
  for (const c of ['fl', 'bl', 'fr', 'br']) bone(`skirt${c}`, hips, 0, 0);
  body.updateMatrixWorld(true);
  const bones: THREE.Bone[] = [];
  hips.traverse((o) => bones.push(o as THREE.Bone));
  const like = new THREE.SkinnedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
  body.add(like);
  like.bind(new THREE.Skeleton(bones));
  const gown = gownOn(like, '#ffffff', '#ffcc00')!;
  body.add(gown);
  return { body, gown, skirts: skirtsOf(body)!, at: (n: string) => body.getObjectByName(n)! };
}
/** How far outside the cloth the most of a leg is (less than nothing: under it): the front of the left one, the back of the right. */
function through({ body, gown, at }: ReturnType<typeof legs>) {
  body.updateMatrixWorld(true);
  gown.skeleton.update();
  const pos = gown.geometry.attributes.position;
  const put = Array.from({ length: pos.count }, (_, i) => gown.localToWorld(gown.applyBoneTransform(i, new THREE.Vector3().fromBufferAttribute(pos, i))));
  const cloth = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints(put).setIndex(gown.geometry.index), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const out: number[] = [];
  for (const [s, side] of [['l', -1], ['r', 1]] as const)
    for (const [a, b] of [[`upperleg${s}`, `lowerleg${s}`], [`lowerleg${s}`, `foot${s}`]])
      for (const k of [0.3, 0.6, 0.9]) {
        const [p, q] = [a, b].map((n) => at(n).getWorldPosition(new THREE.Vector3()));
        const way = new THREE.Vector3(0, 0, side).applyQuaternion(at(a).getWorldQuaternion(new THREE.Quaternion()));
        const hit = new THREE.Raycaster(p.lerp(q, k), way).intersectObject(cloth)[0];
        out.push(0.07 - (hit?.distance ?? 0));
      }
  return Math.max(...out);
}

describe('a long skirt', () => {
  it('is over both legs, stood still', () => {
    const l = legs();
    l.skirts();
    expect(through(l)).toBeLessThan(0);
  });

  it('goes on ahead of a knee, however far up it comes, and trails after the leg behind', () => {
    for (const up of [0.25, 0.5, 0.8]) {
      const l = legs();
      l.at('upperlegl').rotation.x = Math.PI - up;
      l.at('lowerlegl').rotation.x = up * 0.9;
      l.at('upperlegr').rotation.x = Math.PI + up * 0.6;
      l.skirts();
      expect([up, through(l) < 0]).toEqual([up, true]);
    }
  });
});
