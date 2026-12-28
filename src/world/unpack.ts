import * as THREE from 'three';
import { flat } from './quick';

/** Packed models keep their points in whole numbers that can only say -1 to 1: baked into place, what's put past that comes
    round again at the other side. This makes them plain numbers, to be done before any baking. */
export const unpack = (geo: THREE.BufferGeometry): THREE.BufferGeometry => geo.setAttribute('position', new THREE.BufferAttribute(flat(geo.getAttribute('position'), 3), 3));
