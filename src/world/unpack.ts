import * as THREE from 'three';

/** Packed models keep their points in whole numbers that can only say -1 to 1: baked into place, what's put past that comes
    round again at the other side. This makes them plain numbers, to be done before any baking. */
export function unpack(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const p = geo.getAttribute('position');
  const at = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) at.set([p.getX(i), p.getY(i), p.getZ(i)], i * 3);
  return geo.setAttribute('position', new THREE.BufferAttribute(at, 3));
}
