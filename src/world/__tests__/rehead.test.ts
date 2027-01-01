/* Another head on a body that's all ready (rehead.ts): only that, and really on it. (It was made every time, and thrown away: everybody in
   Magacia went about with the one head of hair.) */
import { describe, expect, it } from '@jest/globals';
import * as THREE from 'three';
import { SOLES } from '../refit';
import { rehead } from '../rehead';

/** Somebody drawn in one: a body, a head, and a leg after it, on two bones. */
function somebody() {
  const [hips, head] = [new THREE.Bone(), new THREE.Bone()];
  hips.name = 'hips';
  head.name = 'head';
  head.position.y = 1.5;
  hips.add(head);
  const pieces: [string, THREE.BufferGeometry, number][] = [
    ['Mage_Body', new THREE.BoxGeometry(0.5, 1, 0.3).toNonIndexed().translate(0, 1, 0), 0],
    ['Mage_Head', new THREE.BoxGeometry(0.4, 0.4, 0.4).toNonIndexed().translate(0, 1.7, 0), 1],
    ['Mage_LegLeft', new THREE.BoxGeometry(0.2, 0.5, 0.2).toNonIndexed().translate(0.1, 0.25, 0), 0],
  ];
  const g = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) g.setAttribute(name, new THREE.BufferAttribute(Float32Array.from(pieces.flatMap(([, p]) => [...p.attributes[name].array])), pieces[0][1].attributes[name].itemSize));
  const whose = pieces.flatMap(([, p, b]) => Array.from({ length: p.attributes.position.count }, () => b));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(Uint16Array.from(whose.flatMap((b) => [b, 0, 0, 0])), 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(Float32Array.from(whose.flatMap(() => [1, 0, 0, 0])), 4));
  g.userData.parts = pieces.map(([name, p]) => ({ name, count: p.attributes.position.count }));
  const skin = new THREE.SkinnedMesh(g, new THREE.MeshPhongMaterial());
  const soles = new THREE.Object3D();
  soles.name = SOLES;
  soles.userData = { tip: 0.05, girth: { out: 0.3, head: { mid: new THREE.Vector3(0, 0.2, 0), half: new THREE.Vector3(0.2, 0.2, 0.2) } } };
  const scene = new THREE.Group();
  scene.add(hips, skin, soles);
  scene.updateMatrixWorld(true);
  skin.bind(new THREE.Skeleton([hips, head]));
  return { scene, skin, soles };
}
const span = (g: THREE.BufferGeometry, from: number, n: number) => new THREE.Box3().setFromArray([...g.attributes.position.array.slice(from * 3, (from + n) * 3)]);

describe('another head', () => {
  const [his, new1] = [somebody(), somebody()];
  const head = new THREE.SphereGeometry(0.5, 12, 8).toNonIndexed().translate(0, 0.5, 0);
  const n = head.attributes.position.count;
  const done = rehead(new1.scene, his.scene, head, 0.6, (g) => g);
  const g = new1.skin.geometry;

  it('is on him, as big as heads are on him, and goes where his head does', () => {
    expect(done).toBe(true);
    expect(g.userData.parts).toEqual([{ name: 'Mage_Body', count: 36 }, { name: 'Mage_Head', count: n }, { name: 'Mage_LegLeft', count: 36 }]);
    const box = span(g, 36, n);
    expect(box.min.y).toBeCloseTo(1.5, 5);
    expect(box.max.y).toBeCloseTo(2.1, 5);
    for (let i = 36; i < 36 + n; i++) expect([g.attributes.skinIndex.getX(i), g.attributes.skinWeight.getX(i), g.attributes.skinWeight.getY(i)]).toEqual([1, 1, 0]);
  });

  it('is all that’s any different', () => {
    const was = his.skin.geometry;
    for (const name of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']) {
      const [a, b] = [was.attributes[name], g.attributes[name]];
      expect([...b.array.slice(0, 36 * a.itemSize)]).toEqual([...a.array.slice(0, 36 * a.itemSize)]);
      expect([...b.array.slice((36 + n) * a.itemSize)]).toEqual([...a.array.slice(72 * a.itemSize)]);
    }
    expect(was.attributes.position.count).toBe(108);
  });

  it('is what things are kept out of', () => {
    const { mid, half } = new1.soles.userData.girth.head as { mid: THREE.Vector3; half: THREE.Vector3 };
    expect([mid.y, half.y].map((x) => +x.toFixed(3))).toEqual([0.3, 0.3]);
    expect(new1.soles.userData.tip).toBe(0.05);
    expect(his.soles.userData.girth.head.mid.y).toBe(0.2);
  });
});
