/* The animals' bodies (m_animals.glb, see assets/models/CREDITS.md), and how they move: all of a kind are drawn at once,
   and it's the graphics chip that swings each one's legs, bends its neck and beats its wings, from four numbers apiece.
   What they do with themselves is in life.ts. */
import * as THREE from 'three';
import { paint } from './art';
import { modelNow } from './models';
import type { Creature } from './places';

/** Where a beast bends (metres, as the model stands): the top of its legs, and what's in front and what's behind; its neck
 *  (how high, how far forward, and over how much of it); its tail (the same, how long, and how low it
 *  comes). `bounds`: both forelegs
 *  together at any pace. */
interface Bends {
  hip: number;
  middle: number;
  neck: [number, number, number];
  tail?: [number, number, number, number];
  bounds?: true;
}
const BENDS: Partial<Record<Creature, Bends>> = {
  cat: { hip: 0.25, middle: 0, neck: [0.36, 0.2, 0.16], tail: [0.4, -0.24, 0.4, 0.3] },
  sheep: { hip: 0.26, middle: 0, neck: [0.75, 0.36, 0.2] },
  hare: { hip: 0.2, middle: 0.02, neck: [0.38, 0.13, 0.12], bounds: true },
  frog: { hip: 0.09, middle: 0.03, neck: [0.1, 0.4, 0.1], bounds: true },
  horse: { hip: 0.88, middle: -0.1, neck: [1.28, 0.42, 0.42], tail: [1.4, -0.84, 0.9, 0] },
};
/** How a bird was modelled: how far forward to tip it to lie along the air (radians), and where its wings leave its body. */
const WINGS: Partial<Record<Creature, { tip: number; shoulder: number }>> = {
  crow: { tip: 0, shoulder: 0.11 },
  dove: { tip: 0.62, shoulder: 0.09 },
  gull: { tip: 0.05, shoulder: 0.13 },
  vulture: { tip: 0.68, shoulder: 0.27 },
  bat: { tip: 0.6, shoulder: 0.09 },
};

/** One kind of animal: all of them that there are, and four numbers for each.
 *  Beasts: how far through a stride, how wide a one (less than nothing: bounding), head down (0..1), head to the side.
 *  Birds: the wings' beat (-1..1), the same a little late (for their tips), folded (0..1). */
export interface Herd {
  mesh: THREE.InstancedMesh;
  moves: THREE.InstancedBufferAttribute;
  /** How far below its middle a bird's feet are. */
  foot: number;
  ready: boolean;
  /** How many are near enough to be seen (counted afresh each frame). */
  near: number;
}

/** A model out of the file, in plain numbers. */
function body(kind: Creature | 'catnap'): THREE.BufferGeometry | null {
  const mesh = modelNow('mAnimals')?.scene.getObjectByName(kind) as THREE.Mesh | undefined;
  if (!mesh?.geometry) return null;
  mesh.updateWorldMatrix(true, false);
  const g = new THREE.BufferGeometry();
  for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]] as const) {
    const a = mesh.geometry.getAttribute(k);
    const f = new Float32Array(a.count * n);
    for (let i = 0; i < a.count; i++) for (let j = 0; j < n; j++) f[i * n + j] = a.getComponent(i, j);
    g.setAttribute(k, new THREE.BufferAttribute(f, n));
  }
  if (mesh.geometry.index) g.setIndex(mesh.geometry.index.clone());
  return g.applyMatrix4(mesh.matrixWorld);
}
const picture = () => ((modelNow('mAnimals')?.scene.getObjectByName('cat') as THREE.Mesh | undefined)?.material as THREE.MeshStandardMaterial | undefined)?.map ?? null;

let blank: THREE.DataTexture | null = null;
const nothing = () => {
  if (!blank) {
    blank = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, THREE.RGBAFormat);
    blank.colorSpace = THREE.SRGBColorSpace;
    blank.needsUpdate = true;
  }
  return blank;
};

const BEAST = `attribute vec4 aMoves;
uniform vec4 uLeg, uNeck, uTail;
uniform float uClock;
vec3 moved(vec3 p) {
  float amp = abs(aMoves.y), own = instanceMatrix[3].x * 3.1 + instanceMatrix[3].z * 1.7;
  // The legs: across from each other in step at a walk, both at the front together at a bound.
  float up = uLeg.x - p.y;
  bool tail = uTail.z > 0.0 && p.z < uTail.y && p.y > uTail.w;
  if (up > 0.0 && !tail) {
    float front = step(uLeg.y, p.z), side = step(0.0, p.x);
    float ph = aMoves.x + (aMoves.y < 0.0 ? (1.0 - front) * 2.5 + side * 0.35 : 3.14159 * abs(front - side));
    float a = sin(ph) * amp;
    p.z += sin(a) * up;
    p.y += (1.0 - cos(a)) * up + max(0.0, cos(ph)) * amp * up * 0.5;
  }
  // The neck: down to the grass, and round to look.
  vec3 d = p - vec3(0.0, uNeck.x, uNeck.y);
  float w = smoothstep(0.0, uNeck.z, d.y * 0.45 + d.z * 0.89);
  if (w > 0.0) {
    float a = w * (aMoves.z * uNeck.w + 0.05 * sin(uClock * 1.3 + own) + 0.1 * amp * sin(aMoves.x * 2.0));
    d.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * d.yz * (1.0 + 0.3 * w * aMoves.z);
    float b = w * aMoves.w;
    d.xz = mat2(cos(b), -sin(b), sin(b), cos(b)) * d.xz;
    p = vec3(0.0, uNeck.x, uNeck.y) + d;
  }
  // The tail, swinging.
  if (tail) {
    float t = min(1.0, length(p.yz - uTail.xy) / uTail.z) * smoothstep(0.0, 0.1 * uTail.z, uTail.y - p.z);
    p.x += t * t * uTail.z * 0.35 * sin(uClock * 1.9 + own - t * 1.5);
    p.z -= t * amp * uTail.z * 0.35;
  }
  return p;
}
`;
const BIRD = `attribute vec4 aMoves;
uniform vec4 uWing;
vec3 moved(vec3 p) {
  float s = p.x < 0.0 ? -1.0 : 1.0, d = abs(p.x) - uWing.x;
  if (d <= 0.0) return p;
  vec3 q = vec3(d, p.y - uWing.y, p.z - uWing.z);
  float out1 = min(1.0, d / (uWing.x * 4.0));
  float a = (mix(aMoves.x, aMoves.y, out1) * 0.75 + 0.1 - uWing.w) * smoothstep(0.0, uWing.x * 0.7, d);
  vec3 open = vec3(uWing.x + q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a), q.z);
  // (Folded: laid back along its sides.)
  vec3 shut = vec3(uWing.x * (0.95 + 0.12 * out1) - uWing.x * 0.5 * smoothstep(0.5, 1.0, out1), q.z * 0.45 - d * 0.16, -d * 0.62 + q.z * 0.15);
  q = mix(open, shut, aMoves.z * smoothstep(0.0, uWing.x * 0.5, d));
  return vec3(s * q.x, q.y + uWing.y, q.z + uWing.z);
}
`;

export function herd(kind: Creature, n: number, clock: { value: number }): Herd {
  const bends = BENDS[kind];
  const uniforms = { uClock: clock, uLeg: { value: new THREE.Vector4() }, uNeck: { value: new THREE.Vector4() }, uTail: { value: new THREE.Vector4() }, uWing: { value: new THREE.Vector4(1, 0, 0, 0) } };
  if (bends) {
    uniforms.uLeg.value.set(bends.hip, bends.middle, 0, 0);
    uniforms.uNeck.value.set(...bends.neck, kind === 'horse' ? 1.45 : 1.1);
    if (bends.tail) uniforms.uTail.value.set(...bends.tail);
  }
  const mat = paint('#ffffff', { map: picture() ?? nothing(), side: bends ? THREE.FrontSide : THREE.DoubleSide });
  const base = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    base.call(mat, sh, r);
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = (bends ? BEAST : BIRD) + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = moved(position);');
  };
  mat.customProgramCacheKey = () => `legendstale-${bends ? 'beast' : 'bird'}`;
  const moves = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
  // (Nothing to see till the models are in; but there for the graphics to be got ready.)
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(9), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(6), 2));
  geo.setAttribute('aMoves', moves);
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  mesh.frustumCulled = false;
  mesh.castShadow = !!bends;
  const h: Herd = { mesh, moves, foot: 0, ready: false, near: 0 };
  h.mesh.userData.arrive = () => {
    const g = body(kind);
    const map = picture();
    if (!g || !map) return;
    const wing = WINGS[kind];
    if (wing) {
      g.rotateX(wing.tip);
      // Where the wings are fixed, and how far up they were held when it was modelled.
      const at = g.getAttribute('position');
      const root = { n: 0, y: 0, z: 0 };
      let rise = 0;
      let run = 0;
      for (let i = 0; i < at.count; i++) {
        const d = Math.abs(at.getX(i)) / wing.shoulder;
        if (d > 1 && d < 1.7) (root.n++, (root.y += at.getY(i)), (root.z += at.getZ(i)));
        if (d < 1) h.foot = Math.max(h.foot, -at.getY(i));
      }
      const y = root.y / Math.max(1, root.n);
      for (let i = 0; i < at.count; i++) {
        const d = Math.abs(at.getX(i)) - wing.shoulder;
        if (d > 0) (rise += (at.getY(i) - y) * d), (run += d * d);
      }
      uniforms.uWing.value.set(wing.shoulder, y, root.z / Math.max(1, root.n), Math.atan2(rise, run));
    }
    g.setAttribute('aMoves', moves);
    mesh.geometry.dispose();
    mesh.geometry = g;
    mat.map = map;
    h.ready = true;
  };
  h.mesh.userData.arrive();
  return h;
}
/** Have the models come in since? */
export const arrive = (h: Herd) => {
  if (!h.ready) h.mesh.userData.arrive();
};

/** Somebody's cat, asleep: its middle at the origin (null till the models are in). */
export function catnap(): THREE.Mesh | null {
  const g = body('catnap');
  const map = picture();
  return g && map ? new THREE.Mesh(g, paint('#ffffff', { map })) : null;
}
