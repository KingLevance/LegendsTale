/* The models kept small in the file (scripts/squeeze-models.mjs): every one of them comes out of `widen` in full numbers, as
   whatever measures a body and cuts cloth to it expects. Where its corners are, nobody's touched: see the script for why. */
import { describe, expect, it, jest } from '@jest/globals';
import * as THREE from 'three';
import { widen } from '../widen';

const { readdirSync, readFileSync } = jest.requireActual<{ readdirSync(p: string): string[]; readFileSync(p: string): Uint8Array }>('node:fs');
const AT = 'assets/models';
type Held = { componentType: number; type: 'SCALAR' | 'VEC2' | 'VEC3' | 'VEC4' | 'MAT4'; count: number; bufferView: number; normalized?: boolean; min?: number[]; max?: number[] };
type Plan = {
  asset: { extras?: { squeezed?: boolean } };
  accessors: Held[];
  bufferViews: { byteOffset: number; byteStride?: number }[];
  nodes: { name: string; mesh?: number; skin?: number; children?: number[]; translation?: number[]; rotation?: number[]; scale?: number[] }[];
  skins?: { joints: number[]; inverseBindMatrices: number }[];
  scenes: { nodes: number[] }[];
  meshes?: { primitives: { attributes: Record<string, number>; targets?: Record<string, number>[] }[] }[];
};
const open = (f: string) => {
  const b = Uint8Array.from(readFileSync(`${AT}/${f}`));
  const n = new DataView(b.buffer).getUint32(12, true);
  return { bytes: b.buffer as ArrayBuffer, from: 28 + n, plan: JSON.parse(new TextDecoder().decode(b.subarray(20, 20 + n))) as Plan };
};
const KIND = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5126: Float32Array } as unknown as Record<number, Float32ArrayConstructor>;
const MANY = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const CALLED: Record<string, string> = { POSITION: 'position', NORMAL: 'normal', TEXCOORD_0: 'uv', TEXCOORD_1: 'uv1', JOINTS_0: 'skinIndex', WEIGHTS_0: 'skinWeight' };
/** What three's loader makes of a file, near enough (it's a module of the new kind, which Jest can't read without a flag): a
    list with gaps in it comes woven, and its size is what the file says it is. */
function load(f: string): { scene: THREE.Group } {
  const { bytes, from, plan } = open(f);
  const list = (i: number) => {
    const a = plan.accessors[i];
    const v = plan.bufferViews[a.bufferView];
    const Kind = KIND[a.componentType];
    const n = MANY[a.type];
    const step = (v.byteStride ?? n * Kind.BYTES_PER_ELEMENT) / Kind.BYTES_PER_ELEMENT;
    const all = new Kind(bytes.slice(from + v.byteOffset, from + v.byteOffset + a.count * step * Kind.BYTES_PER_ELEMENT));
    return step === n ? new THREE.BufferAttribute(all, n, a.normalized) : new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(all, step), n, 0, a.normalized);
  };
  const nodes = plan.nodes.map((d) => {
    const p = d.mesh === undefined ? null : plan.meshes![d.mesh].primitives[0];
    let o: THREE.Object3D = new THREE.Bone();
    if (p) {
      const g = new THREE.BufferGeometry();
      for (const [k, i] of Object.entries(p.attributes)) g.setAttribute(CALLED[k] ?? k.toLowerCase(), list(i));
      if (p.targets) g.morphAttributes.position = p.targets.map((t) => list(t.POSITION) as THREE.BufferAttribute);
      const { min, max } = plan.accessors[p.attributes.POSITION];
      g.boundingBox = new THREE.Box3(new THREE.Vector3(...min!), new THREE.Vector3(...max!));
      g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
      o = d.skin === undefined ? new THREE.Mesh(g) : new THREE.SkinnedMesh(g);
    }
    o.name = d.name;
    o.position.fromArray(d.translation ?? [0, 0, 0]);
    o.quaternion.fromArray((d.rotation ?? [0, 0, 0, 1]) as THREE.QuaternionTuple);
    o.scale.fromArray(d.scale ?? [1, 1, 1]);
    return o;
  });
  plan.nodes.forEach((d, i) => d.children?.forEach((c) => nodes[i].add(nodes[c])));
  const scene = new THREE.Group();
  for (const i of plan.scenes[0].nodes) scene.add(nodes[i]);
  const bones = plan.skins?.map((s) => {
    const all = (list(s.inverseBindMatrices) as THREE.BufferAttribute).array;
    return new THREE.Skeleton(s.joints.map((j) => nodes[j] as THREE.Bone), s.joints.map((_, k) => new THREE.Matrix4().fromArray(all, k * 16)));
  });
  plan.nodes.forEach((d, i) => d.skin !== undefined && (nodes[i] as THREE.SkinnedMesh).bind(bones![d.skin], new THREE.Matrix4()));
  widen({ scene, parser: { json: plan } } as unknown as Parameters<typeof widen>[0]);
  scene.updateMatrixWorld(true);
  return { scene };
}
const pieces = (o: THREE.Object3D) => {
  const out: THREE.SkinnedMesh[] = [];
  o.traverse((m) => void ((m as THREE.Mesh).isMesh && out.push(m as THREE.SkinnedMesh)));
  return out;
};

describe('the models kept small', () => {
  it('have every corner where it was made, in full', () => {
    const small = readdirSync(AT).filter((f) => f.endsWith('.glb')).flatMap((f) => (open(f).plan.asset.extras?.squeezed ? [[f, open(f).plan] as const] : []));
    expect(small.length).toBeGreaterThan(50);
    for (const [f, plan] of small) for (const m of plan.meshes ?? []) for (const p of m.primitives) expect([f, plan.accessors[p.attributes.POSITION].componentType]).toEqual([f, 5126]);
  });

  it.each(['a_mannequin_lite.glb', 'o_knight.glb', 'h_manhair.glb', 'w_weapons.glb'])('%s comes back as plain numbers', (f) => {
    const { scene } = load(f);
    const all = pieces(scene);
    expect(all.length).toBeGreaterThan(3);
    for (const m of all) {
      const { position, normal, uv, skinWeight } = m.geometry.attributes;
      for (const a of [position, normal, uv, ...(m.isSkinnedMesh ? [skinWeight] : [])]) expect([m.name, a.array instanceof Float32Array, a.normalized, (a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ?? false]).toEqual([m.name, true, false, false]);
      const face = new THREE.Vector3();
      for (let i = 0; i < normal.count; i += 97) expect(Math.abs(face.fromBufferAttribute(normal as THREE.BufferAttribute, i).length() - 1)).toBeLessThan(1e-6);
    }
  });

  it('gives back a half as a half, and the whole as the whole', () => {
    // (Of 65535 there's no half: and a leg's measured off whatever has at least that much of it. See `legsOf`.)
    const g = new THREE.BufferGeometry();
    g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint16Array([32768, 32767, 0, 0, 19661, 45874, 0, 0, 65535, 0, 0, 0, 6553, 6554, 26214, 26214]), 4, true));
    const scene = new THREE.Group().add(new THREE.Mesh(g));
    widen({ scene, parser: { json: { asset: { extras: { squeezed: true } } } } } as unknown as Parameters<typeof widen>[0]);
    expect(g.attributes.skinWeight.array).toEqual(new Float32Array([0.5, 0.5, 0, 0, 0.3, 0.7, 0, 0, 1, 0, 0, 0, 0.1, 0.1, 0.4, 0.4]));
  });
});
