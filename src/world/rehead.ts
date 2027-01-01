/* A body that's all ready, with another head on it: nothing under the neck is any different. */
import * as THREE from 'three';
import type { Girth } from './girth';
import { flat } from './quick';
import { SOLES } from './refit';

const HEAD = /_Head(_Hooded)?$/;
type Part = { name: string; count: number };

/** `scene`: a copy of `plain`, which is ready (and left as it is). `head`: told from the head bone, as the models have it, each triangle with corners of its own; `size`: how big
    heads are on him; `smooth`: what's done to everybody's, once it's that big. False, and nothing done, if his head isn't drawn in one with the rest of him. */
export function rehead(scene: THREE.Object3D, plain: THREE.Object3D, head: THREE.BufferGeometry, size: number, smooth: (g: THREE.BufferGeometry) => THREE.BufferGeometry): boolean {
  let body: THREE.SkinnedMesh | undefined;
  scene.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (m.isSkinnedMesh && (m.geometry.userData.parts as Part[] | undefined)?.some((p) => HEAD.test(p.name))) body = m;
  });
  const k = body?.skeleton.bones.findIndex((b) => b.name === 'head') ?? -1;
  if (!body || k < 0 || body.geometry.index) return false;
  const was = body.geometry;
  const parts = was.userData.parts as Part[];
  const at = parts.findIndex((p) => HEAD.test(p.name));
  const from = parts.slice(0, at).reduce((n, p) => n + p.count, 0);
  const to = from + parts[at].count;
  const own = smooth(head.clone().scale(size, size, size).applyMatrix4(body.skeleton.boneInverses[k].clone().multiply(body.bindMatrix).invert()));
  const n = own.attributes.position.count;
  const g = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(was.attributes)) {
    const each = a.itemSize;
    const all = flat(a);
    const much = all.length + (n - (to - from)) * each;
    const out = name === 'skinIndex' ? new Uint16Array(much) : new Float32Array(much);
    out.set(all.subarray(0, from * each));
    out.set(all.subarray(to * each), (from + n) * each);
    if (name === 'skinIndex' || name === 'skinWeight') for (let i = from; i < from + n; i++) out[i * 4] = name === 'skinIndex' ? k : 1;
    else if (own.attributes[name]) out.set(flat(own.attributes[name]), from * each);
    g.setAttribute(name, new THREE.BufferAttribute(out, each));
  }
  g.userData.parts = parts.map((p, i) => (i === at ? { ...p, count: n } : p));
  g.computeBoundingSphere();
  body.geometry = g;
  // (And how big it is, for whatever's to be kept out of it: see girth.ts.)
  const [soles, his] = [scene.getObjectByName(SOLES), plain.getObjectByName(SOLES)];
  if (soles && his) {
    soles.userData = { ...his.userData };
    const girth = his.userData.girth as Girth | null | undefined;
    if (girth?.head && /_Head$/.test(parts[at].name)) {
      const skull = new THREE.Box3().setFromArray(flat(head.attributes.position));
      soles.userData.girth = { ...girth, head: { mid: skull.getCenter(new THREE.Vector3()).multiplyScalar(size), half: skull.getSize(new THREE.Vector3()).multiplyScalar(size / 2) } };
    }
  }
  return true;
}
