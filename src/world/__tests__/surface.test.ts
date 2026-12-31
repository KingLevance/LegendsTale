import { expect, test } from '@jest/globals';
import * as THREE from 'three';
import { seatOf, settle, surface } from '../surface';

/** A body stood off to one side in units of its own, as the pack's are: a head bone, feet, and an eye either side of its nose. */
function body(eye: [number, number]) {
  const at: number[] = [];
  const uv: number[] = [];
  const dot = (x: number, y: number, u: number, v: number) => (at.push(-1.2 + x * 3, -3.6 + y * 3, 0.5), uv.push(u, v));
  dot(0, 0, 0.8, 0.8);
  dot(0, 1.6, 0.05, 0.1);
  dot(0, 1.7, 0.05, 0.1);
  for (const s of [-1, 1]) for (const x of eye) for (const y of [1.48, 1.54]) dot(s * x, y, 0.3, 0.1);
  while ((at.length / 3) % 3) dot(0, 1, 0.05, 0.1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const n = at.length / 3;
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(n * 4), 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(Float32Array.from({ length: n * 4 }, (_, i) => (i % 4 ? 0 : 1)), 4));
  const head = new THREE.Bone();
  head.name = 'head';
  head.position.set(-1.2, -3.6 + 1.35 * 3, 0.5);
  head.updateMatrixWorld(true);
  const mat = new THREE.MeshPhongMaterial();
  mat.userData.seat = seatOf('');
  const mesh = new THREE.SkinnedMesh(g, mat);
  mesh.name = 'Some_Body';
  mesh.bind(new THREE.Skeleton([head]), new THREE.Matrix4());
  return mesh;
}

test('a body is measured for its paint, whatever units it stands in', () => {
  const m = body([0.06, 0.11]);
  settle(m);
  const { stand, eyes } = m.material.userData.seat;
  expect(stand.value.toArray().map((v: number) => +v.toFixed(3))).toEqual([-1.2, -3.6, 0.333]);
  expect(eyes.value.toArray().map((v: number) => +v.toFixed(3))).toEqual([0.085, 1.51, 0.025, 0.03]);
});

test("a visor's not a pair of eyes", () => {
  const m = body([0.01, 0.2]);
  settle(m);
  expect(m.material.userData.seat.eyes.value.z).toBe(0);
  expect(m.material.userData.seat.stand.value.z).toBeGreaterThan(0);
});

test("every bit of it finds its place in three's own paint", () => {
  // (One that didn't would be left out without a word.)
  const { vertexShader, fragmentShader } = THREE.ShaderLib.phong;
  const shader = { uniforms: {} as Record<string, { value: unknown }>, vertexShader, fragmentShader };
  surface(shader, seatOf('mage_texture'));
  expect(shader.vertexShader).toContain('vShut =');
  for (const s of ['sfRoom(', '#define RE_Direct sfDirect', 'sfBrink = ', 'irradiance *=', 'float rim =']) expect(shader.fragmentShader).toContain(s);
  for (const u of shader.fragmentShader.match(/\bu[A-Z]\w+\b/g) ?? []) if (u !== 'uRim') expect(shader.uniforms).toHaveProperty(u);
});
