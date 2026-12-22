// What the spells cast in the thick of it (spells.ts, spells2.ts) are made of: stone and ice thrown up out of the ground,
// and a breath of fire. See cutaway.ts for what each kind's numbers mean. (These shaders write the screen's own colours.)

import * as THREE from 'three';
import { CRACK, NOISE } from './noise';
import type { Look } from './props2';
import { chance, LAID, screen, UP } from './props7';

const a1 = new THREE.Vector3();
const q1 = new THREE.Quaternion();

/** Spikes in a clump: one a unit high standing on a foot a unit across, and lesser ones leaning out from round it.
 *  `aUp`: how far up its own spike each spot is; `aOne`: a number for each face, so that no two are quite alike. */
function clump(ice: boolean): THREE.BufferGeometry {
  const pos: number[] = [];
  const rise: number[] = [];
  const one: number[] = [];
  const spikes = ice ? 6 : 5;
  for (let s = 0; s < spikes; s++) {
    const main = s === 0;
    const sides = ice ? 6 : 7;
    const way = (s / (spikes - 1)) * Math.PI * 2 + chance(s, 1) * 0.7;
    const wide = main ? (ice ? 0.62 : 0.8) : (ice ? 0.3 : 0.42) * (0.8 + 0.5 * chance(s, 2));
    const tall = main ? 1 : (ice ? 0.62 : 0.46) * (0.55 + 0.6 * chance(s, 3));
    const lean = main ? 0.03 : ice ? 0.62 : 0.5;
    const off = main ? 0 : ice ? 0.42 : 0.62;
    // (Ice: straight-sided, and cut to a point; rock: tapering all the way, and knocked about.)
    const rings: [number, number][] = ice ? [[0.92, -0.1], [1, 0.3], [0.86, 0.72], [0, 1]] : [[1.25, -0.1], [1, 0.1], [0.78, 0.34], [0.52, 0.62], [0.3, 0.83], [0.05, 1]];
    const at = (i: number, r: number): number[] => {
      const n = (i % sides) + r * 11 + s * 101;
      const a = (i / sides) * Math.PI * 2 + (ice ? 0 : 0.35 * (chance(n, 4) - 0.5));
      const w = wide * rings[r][0] * (ice ? 0.94 + 0.12 * chance((i % sides) + s * 7, 5) : 0.8 + 0.42 * chance(n, 5));
      const h = tall * (rings[r][1] + (r === 0 || r === rings.length - 1 ? 0 : (ice ? 0.16 : 0.1) * (chance(n, 6) - 0.5)));
      // (Leaning out: the top of it further than its foot.)
      const out = off + lean * Math.max(0, h) * (main ? 1 : 1.1);
      return [Math.sin(a) * w + Math.sin(way) * out, h, Math.cos(a) * w + Math.cos(way) * out, rings[r][1]];
    };
    for (let i = 0; i < sides; i++) for (let r = 0; r < rings.length - 1; r++) for (const tri of [[at(i, r), at(i + 1, r), at(i, r + 1)], [at(i + 1, r), at(i + 1, r + 1), at(i, r + 1)]]) {
      const f = chance(pos.length, 7);
      for (const v of tri) (pos.push(v[0], v[1], v[2]), rise.push(v[3]), one.push(f));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aUp', new THREE.Float32BufferAttribute(rise, 1));
  g.setAttribute('aOne', new THREE.Float32BufferAttribute(one, 1));
  return g;
}

/** Flat faces, whatever it's been stretched to: the way each looks is taken from the picture itself. */
const FACES = `
attribute float aUp, aOne;
varying vec3 vW, vP;
varying float vUp, vOne;
void main() {
  vUp = aUp; vOne = aOne; vP = position;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FACE_IN = `
varying vec3 vW, vP;
varying float vUp, vOne;
uniform vec3 uC;
uniform float uA, uT, uHeat, uDark;
vec3 face() { vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); return dot(n, cameraPosition - vW) < 0.0 ? -n : n; }
${NOISE}
${CRACK}`;

function stand(geo: THREE.BufferGeometry, fragmentShader: string, tilt: number, toward: number): Look {
  const mat = new THREE.ShaderMaterial({
    fog: false,
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: { uC: { value: new THREE.Color() }, uA: { value: 1 }, uT: { value: 0 }, uHeat: { value: 0 }, uDark: { value: 0 } },
    vertexShader: FACES,
    fragmentShader,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return {
    obj: mesh,
    pose(pr, t) {
      const dx = pr.tx - pr.x;
      const dz = pr.tz - pr.z;
      const l = Math.hypot(dx, dz);
      a1.set(l > 1e-3 ? (dx / l) * tilt * toward : 0, 1, l > 1e-3 ? (dz / l) * tilt * toward : 0).normalize();
      mesh.position.set(pr.x, pr.y - 0.15, pr.z);
      mesh.quaternion.setFromUnitVectors(UP, a1).multiply(q1.setFromAxisAngle(UP, pr.x * 1.7 + pr.z));
      mesh.scale.set(pr.r, Math.max(0.01, pr.h), pr.r);
      const u = mat.uniforms;
      screen(u.uC, pr.color);
      u.uA.value = pr.a;
      u.uT.value = t + pr.x;
      u.uHeat.value = 0.55 + pr.k;
      u.uDark.value = pr.m;
    },
  };
}

/** Rock, broken out of the ground: earth still on its foot, pale where it's sheared, and what raised it burning low in the
 *  cracks of it. (`m` 1: black glass instead of stone.) */
const STONES = clump(false);
const stones = () => stand(STONES, `${FACE_IN}
void main() {
  vec3 n = face();
  float day = 0.4 + 0.62 * max(0.0, dot(n, normalize(vec3(0.35, 0.8, 0.45)))) + 0.12 * n.y;
  float grain = noise(vP.xz * 7.0 + vP.y * 5.0 + 30.0, 4096.0);
  vec3 col = mix(vec3(0.25, 0.19, 0.15), vec3(0.62, 0.55, 0.47), smoothstep(-0.05, 0.75, vUp + 0.3 * (grain - 0.5)));
  col = mix(col, vec3(0.1, 0.07, 0.15), uDark) * (0.78 + 0.4 * vOne) * (0.88 + 0.24 * grain) * day;
  // (Glass catches the light along its faces.)
  vec3 v = normalize(cameraPosition - vW);
  float rim = pow(1.0 - abs(dot(n, v)), 2.5);
  col += uDark * uC * rim * 0.9;
  float a = atan(vP.x, vP.z);
  float m = crack(vec2(a * 2.2 + 9.0, vP.y * 3.4 + vOne * 0.15) + 0.3 * grain);
  float low = 1.0 - smoothstep(0.1, mix(0.7, 1.05, uDark), vUp);
  col += uC * (1.0 - smoothstep(0.0, 0.32, m)) * low * uHeat * 0.35;
  col = mix(col, mix(uC, vec3(1.0, 0.95, 0.85), 0.4), (1.0 - smoothstep(0.02, 0.075, m)) * low * clamp(uHeat, 0.0, 1.0));
  gl_FragColor = vec4(col, uA);
}`, 0.35, 1);

/** Ice: deep blue at the root and white at the point, lit through, frost across its faces and its edges bright. */
const ICES = clump(true);
const ices = () => stand(ICES, `${FACE_IN}
void main() {
  vec3 n = face();
  vec3 v = normalize(cameraPosition - vW);
  float facing = abs(dot(n, v));
  float day = 0.5 + 0.5 * max(0.0, dot(n, normalize(vec3(0.35, 0.8, 0.45))));
  vec3 deep = mix(vec3(0.05, 0.26, 0.52), uC * 0.55, 0.3);
  vec3 col = mix(deep, mix(uC, vec3(0.86, 0.97, 1.0), 0.45), smoothstep(-0.05, 0.95, vUp + 0.25 * (vOne - 0.5)));
  col *= 0.62 + 0.55 * day + 0.25 * (vOne - 0.5);
  // What's inside it: pale planes that shift as you go round.
  float in_ = noise(vP.xy * vec2(5.0, 3.0) + v.xz * 2.2 + 40.0, 4096.0);
  col += vec3(0.55, 0.85, 1.0) * smoothstep(0.62, 0.8, in_) * 0.35;
  float m = crack(vec2(atan(vP.x, vP.z) * 1.6 + 9.0, vP.y * 2.6) + 0.2 * in_);
  col += vec3(0.8, 0.95, 1.0) * (1.0 - smoothstep(0.0, 0.05, m)) * 0.4;
  col += mix(uC, vec3(1.0), 0.6) * pow(1.0 - facing, 2.2) * 0.8;
  // A face now and then catches the sun.
  float glint = pow(max(0.0, dot(reflect(-normalize(vec3(0.35, 0.8, 0.45)), n), v)), 24.0);
  col += glint * 0.9;
  col = mix(col, vec3(0.95, 0.99, 1.0), smoothstep(0.86, 1.0, vUp) * 0.6);
  gl_FragColor = vec4(col, uA * mix(0.8, 0.97, pow(1.0 - facing, 1.5) + 0.4 * vUp));
}`, 0.28, -1);

const CONE = new THREE.CylinderGeometry(1, 1, 1, 28, 14, true).translate(0, 0.5, 0);
/** Fire (or whatever `color` is) breathed out from (x,y,z) to (tx,ty,tz), opening to `r` at its end. `h`: how far along it
 *  has got (0..1); `k`: how far it's burnt out from its root (0..1). */
function breath(): Look {
  const g = new THREE.Group();
  const shells = [1, 0.68, 0.36].map((w, i) => {
    const mat = new THREE.ShaderMaterial({
      ...LAID,
      uniforms: { uC: { value: new THREE.Color() }, uA: { value: 1 }, uT: { value: 0 }, uTo: { value: 1 }, uFrom: { value: 0 }, uIn: { value: i / 2 } },
      vertexShader: `
varying vec2 vUv;
varying float vRim;
uniform float uT, uIn;
void main() {
  vUv = vec2(uv.x, position.y);
  float v = position.y;
  float w = (0.05 + 0.95 * pow(v, 0.85)) * (1.0 + 0.1 * sin(v * 17.0 - uT * 26.0 + uIn * 4.0) * v);
  vec3 p = vec3(position.x * w, v, position.z * w);
  p.x += 0.12 * v * sin(uT * 7.0 + v * 5.0);
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vec3 n = normalize(mat3(modelMatrix) * vec3(position.x, 0.0, position.z));
  vRim = abs(dot(n, normalize(cameraPosition - wp.xyz)));
  gl_Position = projectionMatrix * viewMatrix * wp;
}`,
      fragmentShader: `
varying vec2 vUv;
varying float vRim;
uniform vec3 uC;
uniform float uA, uT, uTo, uFrom, uIn;
${NOISE}
void main() {
  float v = vUv.y;
  // Tongues of it, torn longer the faster they go, and coming apart toward the end.
  vec2 p = vec2(vUv.x * 9.0, v * 3.2 - uT * 5.2 + uIn * 3.0);
  float n = 0.62 * noise(p, 9.0) + 0.38 * noise(p * vec2(2.0, 2.2) + 7.0, 18.0);
  float hold = smoothstep(uFrom - 0.02, uFrom + 0.2, v) * (1.0 - smoothstep(uTo - 0.18, uTo, v));
  float f = smoothstep(0.18 + 0.5 * v * v, 0.62 + 0.3 * v, n + 0.32 * (1.0 - v) + 0.14 * uIn) * hold;
  // (Soft at its edges from the side; but from behind whoever breathes it, all of it is edge.)
  f *= mix(0.72, 1.0, smoothstep(0.0, 0.5, vRim));
  float heat = clamp(f * (1.15 - 0.75 * v) + 0.45 * uIn * (1.0 - v), 0.0, 1.0);
  vec3 col = mix(uC * vec3(0.75, 0.28, 0.2), uC, smoothstep(0.05, 0.4, heat));
  col = mix(col, vec3(1.0, 0.83, 0.38), smoothstep(0.35, 0.72, heat));
  col = mix(col, vec3(1.0, 0.98, 0.88), smoothstep(0.72, 1.0, heat));
  gl_FragColor = vec4(col * f * uA, f * uA * 0.62);
}`,
    });
    const mesh = new THREE.Mesh(CONE, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 5 + i;
    g.add(mesh);
    return { mesh, mat, w };
  });
  return {
    obj: g,
    pose(pr, t) {
      a1.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z);
      const l = a1.length() || 1;
      q1.setFromUnitVectors(UP, a1.divideScalar(l));
      for (const { mesh, mat, w } of shells) {
        mesh.position.set(pr.x, pr.y, pr.z);
        mesh.quaternion.copy(q1);
        mesh.scale.set(pr.r * w, l * (0.82 + 0.18 * w), pr.r * w);
        const u = mat.uniforms;
        screen(u.uC, pr.color);
        u.uA.value = pr.a;
        u.uT.value = t;
        u.uTo.value = pr.h * 1.18;
        u.uFrom.value = pr.k * 1.2 - 0.2;
      }
    },
  };
}

export function lookFor12(kind: PropKindOf12): Look {
  return kind === 'crag' ? stones() : kind === 'spire' ? ices() : breath();
}
export type PropKindOf12 = 'crag' | 'spire' | 'breath';
