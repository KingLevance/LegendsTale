import { describe, expect, it } from '@jest/globals';
import * as THREE from 'three';
import { Locks } from '../locks';

/** Somebody with a back and long hair down it, and a collar as high as you like. */
function somebody(collar = 0) {
  const [body, chest, head, l, r, le, re] = ['body', 'chest', 'head', 'upperarml', 'upperarmr', 'lowerarml', 'lowerarmr'].map((n) => Object.assign(new THREE.Bone(), { name: n }));
  chest.position.y = 1.7;
  head.position.y = 0.4;
  for (const [o, to, s] of [[l, le, 1], [r, re, -1]] as const) {
    o.position.set(0.42 * s, 0.17, 0);
    to.position.y = -0.3;
    chest.add(o);
    o.add(to);
  }
  chest.add(head);
  body.add(chest);
  body.updateMatrixWorld(true);
  const bones = [body, chest, head, l, r, le, re];
  const on = (g: THREE.BufferGeometry) => {
    const n = g.attributes.position.count;
    g.setAttribute('skinIndex', new THREE.BufferAttribute(Uint16Array.from({ length: n * 4 }, (_, i) => (i % 4 ? 0 : 1)), 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(Float32Array.from({ length: n * 4 }, (_, i) => (i % 4 ? 0 : 1)), 4));
    const m = new THREE.SkinnedMesh(g, new THREE.MeshBasicMaterial());
    m.bind(new THREE.Skeleton(bones), new THREE.Matrix4());
    return m;
  };
  const clothes = [on(new THREE.CylinderGeometry(0.17, 0.17, 0.8, 24, 16).translate(0, 1.6, 0))];
  if (collar) clothes.push(on(new THREE.CylinderGeometry(0.2, 0.18, 0.1 + collar, 24, 8, true).translate(0, 1.95 + collar / 2, 0)));
  const hair = new THREE.CylinderGeometry(0.2, 0.25, 0.8, 24, 16, true, Math.PI * 0.5, Math.PI).translate(0, 2, 0);
  const uv = hair.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.1, 0.1);
  const { mesh, hung } = Locks.of(`test${collar}`, 'loose', () => hair, new THREE.MeshBasicMaterial(), body, clothes[0], 2, clothes, []);
  const tip = () => {
    body.updateMatrixWorld(true);
    (mesh as THREE.SkinnedMesh).skeleton.update();
    const P = mesh.geometry.attributes.position;
    const sum = new THREE.Vector3();
    const v = new THREE.Vector3();
    let n = 0;
    for (let i = 0; i < P.count; i++) {
      if (P.getY(i) > 1.62 || Math.abs(P.getX(i)) > 0.1) continue;
      sum.add((mesh as THREE.SkinnedMesh).applyBoneTransform(i, v.fromBufferAttribute(P, i)).applyMatrix4(mesh.matrixWorld));
      n++;
    }
    return sum.multiplyScalar(1 / n).sub(body.position);
  };
  const go = (frames: number, speed = 0) => {
    for (let i = 0; i < frames; i++) {
      body.position.z += speed / 60;
      body.updateMatrixWorld(true);
      hung!.update(1 / 60);
    }
  };
  return { body, mesh, hung: hung!, tip, go };
}

describe('long hair, hung', () => {
  it('lies down his back, and lies still', () => {
    const { tip, go } = somebody();
    go(120);
    const was = tip();
    expect(was.z).toBeLessThan(-0.17);
    go(30);
    expect(tip().distanceTo(was)).toBeLessThan(0.01);
  });
  it('trails behind him as he runs, swings in when he stops, and settles', () => {
    const { tip, go } = somebody();
    go(120);
    const still = tip();
    go(60, 6);
    const ran = tip();
    expect(ran.z).toBeLessThan(still.z - 0.05);
    go(10);
    expect(tip().z).toBeGreaterThan(ran.z + 0.04);
    go(150);
    expect(tip().distanceTo(still)).toBeLessThan(0.04);
  });
  it('never comes through his back, however he goes about', () => {
    const { body, tip, go } = somebody();
    for (let i = 0; i < 40; i++) {
      go(6, [6, 0, -5, 8][i % 4]);
      if (i % 4 > 1) body.rotation.y += 0.4;
      const t = tip().applyAxisAngle(new THREE.Vector3(0, 1, 0), -body.rotation.y);
      expect(Math.hypot(t.x, t.z)).toBeGreaterThan(0.13);
    }
  });
  it('goes over a collar, and in behind one as high as his head', () => {
    const out = (m: THREE.Mesh, y: number) => {
      const P = m.geometry.attributes.position;
      let far = 0;
      for (let i = 0; i < P.count; i++) if (Math.abs(P.getY(i) - y) < 0.06) far = Math.max(far, Math.hypot(P.getX(i), P.getZ(i)));
      return far;
    };
    expect(out(somebody(0.12).mesh, 2.05)).toBeGreaterThan(0.2);
    expect(out(somebody(0.45).mesh, 1.85)).toBeLessThan(0.2);
  });
  it('isn’t shaken about by his being put somewhere else', () => {
    const { body, tip, go } = somebody();
    go(120);
    const was = tip();
    body.position.x += 30;
    go(1);
    expect(tip().distanceTo(was)).toBeLessThan(0.15);
  });
});
