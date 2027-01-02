/* The newer models keep their numbers small in the file (scripts/squeeze-models.mjs): which way a corner faces in three little
   numbers, what moves it in whole shares, and so on. Here they're put back in full as a model's loaded: so what measures a
   body, cuts cloth to it or joins it to something else needn't know there was ever a file. */
import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { flat } from './quick';

type Any = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;

/** What a list's numbers are, how far apart its corners, and where the first is. */
function laid(a: Any): [ArrayLike<number>, number, number] {
  const woven = (a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a as THREE.InterleavedBufferAttribute) : null;
  return woven ? [woven.data.array, woven.data.stride, woven.offset] : [a.array, a.itemSize, 0];
}

/** Ways to face, each made one long. (They come any length: see `facing` in the script.) */
function faced(a: Any): Float32Array {
  const to = new Float32Array(a.count * 3);
  const [n, wide, first] = laid(a);
  for (let o = 0, i = first; o < to.length; o += 3, i += wide) {
    const x = n[i];
    const y = n[i + 1];
    const z = n[i + 2];
    const k = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    to[o] = x * k;
    to[o + 1] = y * k;
    to[o + 2] = z * k;
  }
  return to;
}

/** Every share in a bone there is, of 65535. Most were given in hundredths, and are again: who has hold of a thing goes by whether
    they've half of it, or three tenths (see `legsOf` and `cutOf` in tails.ts), and there's no half of an odd number. */
let shares: Float32Array | null = null;
function table(): Float32Array {
  if (shares) return shares;
  shares = new Float32Array(65536);
  for (let n = 0; n < 65536; n++) shares[n] = n / 65535;
  // (A thousandth's 65 and a half, so none of them are near each other.)
  for (let k = 1; k < 1000; k++) for (let n = Math.ceil(k * 65.535 - 1.01); n <= k * 65.535 + 1.01; n++) shares[n] = k / 1000;
  return shares;
}
/** (Most of a body's moved by one of them, or two.) */
function shared(a: Any): Float32Array {
  if (!(a.array instanceof Uint16Array) || !a.normalized) return flat(a);
  const to = new Float32Array(a.count * 4);
  const share = table();
  const [n, wide, first] = laid(a);
  for (let o = 0, i = first; o < to.length; o += 4, i += wide) {
    const x = n[i];
    to[o] = share[x];
    if (x === 65535) continue;
    const y = n[i + 1];
    to[o + 1] = share[y];
    if (x + y === 65535) continue;
    to[o + 2] = share[n[i + 2]];
    to[o + 3] = share[n[i + 3]];
  }
  return to;
}

/** A model just read, back in full. (One that was never packed this way is let alone.) */
export function widen(gltf: GLTF): void {
  if (!(gltf.parser.json as { asset?: { extras?: { squeezed?: boolean } } }).asset?.extras?.squeezed) return;
  // (Several pieces may share a list: each once.)
  const made = new Map<Any, THREE.BufferAttribute>();
  const once = (a: Any, to: (a: Any) => Float32Array) => {
    let b = made.get(a);
    if (!b) {
      made.set(a, (b = new THREE.BufferAttribute(to(a), a.itemSize)));
      b.name = a.name;
    }
    return b;
  };
  gltf.scene.traverse((o) => {
    const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
    if (!g) return;
    for (const [name, a] of Object.entries(g.attributes) as [string, Any][]) {
      if (!a.normalized) continue;
      if (name === 'normal') g.setAttribute(name, once(a, faced));
      else if (name === 'skinWeight') g.setAttribute(name, once(a, shared));
      else if (name === 'uv' || name === 'uv1') g.setAttribute(name, once(a, (x) => flat(x)));
    }
  });
}
