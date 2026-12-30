/* Plain shapes in one colour each, for joining up into one drawing. (On their own, so what's only made of these doesn't
   need the halls, and all their models, to be made.) */
import * as THREE from 'three';

/** A shape in one colour, darker toward its foot. */
export function tint(g: THREE.BufferGeometry, color: string, low = 1): THREE.BufferGeometry {
  const o = g.index ? g.toNonIndexed() : g;
  for (const a of Object.keys(o.attributes)) if (a !== 'position') o.deleteAttribute(a);
  o.computeVertexNormals();
  o.computeBoundingBox();
  const { min, max } = o.boundingBox!;
  const p = o.getAttribute('position');
  const c = new THREE.Color(color);
  const C = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const k = low + (1 - low) * ((p.getY(i) - min.y) / (max.y - min.y || 1));
    C.set([c.r * k, c.g * k, c.b * k], i * 3);
  }
  o.setAttribute('color', new THREE.BufferAttribute(C, 3));
  return o;
}
export const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: string, low = 1) => tint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c, low);
export const rod = (r0: number, r1: number, h: number, x: number, y: number, z: number, c: string, n = 12, low = 1) => tint(new THREE.CylinderGeometry(r1, r0, h, n).translate(x, y + h / 2, z), c, low);
