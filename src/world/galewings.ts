/* The wings Windborne gives you: feathers of moving air, long ones fanned from the wrist and shorter ones along the arm,
   with the coverts laid over the roots of them. They're drawn (one mesh a side) by a shader: a bright quill, a soft
   edge, and streaks of wind running out along each to its tip. How they beat is the figure's affair (see characters.ts),
   and how you fly on them is wings.ts. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { NOISE } from './noise';
import { GALE, GALE_CORE } from './wings';

export interface Gale {
  group: THREE.Group;
  left: THREE.Group;
  right: THREE.Group;
  tips: THREE.Object3D[];
  /** `there`: how much of them there is (0..1); `bend`: which way the air's pushing the ends of them. */
  update(dt: number, there: number, bend: number): void;
  dispose(): void;
}

/** One feather, from its root at (x, y), `a` round from straight up toward its own side, `z` in front of the rest. */
function feather(side: number, x: number, y: number, z: number, a: number, len: number, wide: number, id: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(1, 1, 2, 7);
  const at = g.attributes.position;
  const uv = g.attributes.uv;
  const own = new Float32Array(at.count).fill(id);
  for (let i = 0; i < at.count; i++) {
    const v = uv.getY(i);
    const u = uv.getX(i) - 0.5;
    // (Curved down toward its tip as it goes, broadest past the middle.)
    const turn = a + 0.42 * v * v;
    const broad = wide * (0.42 + 0.95 * Math.sin(Math.PI * Math.min(1, 0.12 + 0.72 * v)));
    const px = Math.sin(turn) * len * v + Math.cos(turn) * u * broad;
    const py = Math.cos(turn) * len * v - Math.sin(turn) * u * broad;
    at.setXYZ(i, side * (x + px), y + py, z - 0.1 * v * v * len - Math.abs(u) * 0.05);
  }
  g.setAttribute('own', new THREE.BufferAttribute(own, 1));
  g.deleteAttribute('normal');
  return g;
}

export function galeWings(): Gale {
  const group = new THREE.Group();
  const mat = new THREE.ShaderMaterial({
    fog: false,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uT: { value: 0 }, uK: { value: 0 }, uBend: { value: 0 }, uC: { value: new THREE.Color(GALE) }, uHot: { value: new THREE.Color(GALE_CORE) } },
    vertexShader: `
attribute float own;
uniform float uBend, uT;
varying vec2 vUv;
varying float vOwn;
void main() {
  vUv = uv;
  vOwn = own;
  vec3 p = position;
  p.z += uv.y * uv.y * (uBend + 0.025 * sin(uT * 5.0 + own * 1.7));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`,
    fragmentShader: `
varying vec2 vUv;
varying float vOwn;
uniform float uT, uK;
uniform vec3 uC, uHot;
${NOISE}
void main() {
  float v = vUv.y;
  float d = abs(vUv.x - 0.5) * 2.0;
  // (They grow out from the root, and go from the tip, each in its own time.)
  float mine = clamp(uK * 1.5 - 0.5 * fract(vOwn * 0.377), 0.0, 1.0);
  float shape = (1.0 - smoothstep(0.66, 1.0, d)) * (1.0 - smoothstep(0.86, 1.0, v + 0.1 * d * d)) * smoothstep(0.0, 0.05, v);
  shape *= 1.0 - smoothstep(mine - 0.12, mine + 0.02, v * 0.98);
  float wind = noise(vec2(vOwn * 7.0 + (d + v * 0.5) * 5.0, v * 3.0 - uT * 2.6), 4096.0);
  float barb = 0.5 + 0.5 * sin((v * 34.0 - d * 9.0) + vOwn);
  float quill = 1.0 - smoothstep(0.03, 0.13, d);
  float rim = smoothstep(0.42, 0.72, d) * (1.0 - smoothstep(0.8, 1.0, d));
  float hot = clamp(quill * 0.7 * (1.0 - v * 0.5) + rim * 0.3 + smoothstep(0.6, 0.9, wind) * 0.55 + 0.1 * barb * (1.0 - v), 0.0, 1.0);
  // (Deep at the root and between them, so that one's told from the next.)
  vec3 c = mix(uC * mix(0.5, 1.0, smoothstep(0.0, 0.75, v)) * (1.0 - 0.45 * smoothstep(0.7, 0.95, d)), uHot, hot);
  float a = shape * clamp(0.5 + 0.45 * hot, 0.0, 1.0) * step(0.004, uK) * mix(1.0, 0.55 + 0.45 * sin(uT * 13.0 + vOwn * 2.0), smoothstep(0.8, 0.4, uK) * 0.7);
  gl_FragColor = vec4(c * a, a);
  #include <colorspace_fragment>
}`,
  });
  const halves: THREE.Group[] = [];
  const tips: THREE.Object3D[] = [];
  for (const side of [1, -1]) {
    const half = new THREE.Group();
    const all: THREE.BufferGeometry[] = [];
    // The arm goes up and out to the wrist, and the hand on from there.
    const wrist = [0.62, 0.5];
    let id = side > 0 ? 0 : 40;
    for (let i = 0; i < 8; i++) {
      const k = i / 7;
      all.push(feather(side, wrist[0] - 0.02 * i, wrist[1] - 0.015 * i, -0.012 * i, 0.72 + 1.45 * k, 1.12 - 0.28 * k * k - 0.1 * (1 - k), 0.2, id++));
    }
    for (let i = 0; i < 7; i++) {
      const k = i / 6;
      const on = 0.92 - 0.86 * k;
      all.push(feather(side, wrist[0] * on, wrist[1] * on, -0.1 - 0.01 * i, 2.2 + 0.5 * k, 0.8 - 0.3 * k, 0.2, id++));
    }
    for (let i = 0; i < 9; i++) {
      const k = i / 8;
      const on = 1.02 - 0.98 * k;
      all.push(feather(side, wrist[0] * on, wrist[1] * on + 0.03, 0.03, 1.15 + 1.25 * k, 0.42 - 0.12 * k, 0.16, id++));
    }
    const m = new THREE.Mesh(mergeGeometries(all)!, mat);
    for (const g of all) g.dispose();
    m.frustumCulled = false;
    m.renderOrder = 4;
    half.add(m);
    half.position.x = side * 0.07;
    const tip = new THREE.Object3D();
    tip.position.set(side * 1.5, 0.98, -0.12);
    half.add(tip);
    tips.push(tip);
    halves.push(half);
    group.add(half);
  }
  return {
    group,
    left: halves[0],
    right: halves[1],
    tips,
    update(dt, there, bend) {
      mat.uniforms.uT.value = (mat.uniforms.uT.value + dt) % 600;
      mat.uniforms.uK.value = there;
      mat.uniforms.uBend.value = bend;
    },
    dispose() {
      for (const h of halves) h.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
      mat.dispose();
    },
  };
}
