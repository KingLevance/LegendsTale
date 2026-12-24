// The locusts of Locust Swarm (spells9.ts). A cloud of them is one drawing: every one's flight is worked out where it's drawn,
// from where the cloud came from to where it is, and round and round it there. (The shader writes the screen's own colours.)

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { PropKind } from './cutaway';
import type { Look } from './props2';
import { chance } from './props7';

/** The most in a cloud. */
export const CLOUD = 150;

/** One, about 1 long, looking along +z: fat and bright, so it's a locust at a few steps' distance and not a speck. */
const LOCUST = (() => {
  const parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, color: string, wing = 0) => {
    // (Its corners shared where they can be: there are hundreds of these in the air at once.)
    const flat = g;
    flat.deleteAttribute('uv');
    const n = flat.attributes.position.count;
    if (!flat.index) flat.setIndex(Array.from({ length: n }, (_, i) => i));
    const c = new THREE.Color(color).convertLinearToSRGB();
    flat.setAttribute('aColor', new THREE.BufferAttribute(new Float32Array(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat()), 3));
    flat.setAttribute('aWing', new THREE.BufferAttribute(new Float32Array(n).fill(wing), 1));
    parts.push(flat);
  };
  const ball = (x: number, y: number, z: number, a: number, b: number, c: number, color: string) => add(new THREE.SphereGeometry(1, 5, 4).scale(a, b, c).translate(x, y, z), color);
  ball(0, -0.01, -0.2, 0.11, 0.12, 0.38, '#c9a22c');
  ball(0, 0.03, 0.16, 0.15, 0.16, 0.2, '#7fa32e');
  ball(0, 0.02, 0.38, 0.13, 0.15, 0.12, '#a9c63c');
  for (const s of [-1, 1]) {
    add(new THREE.TetrahedronGeometry(0.1, 0).translate(s * 0.11, 0.07, 0.42), '#3a120c');
    // The great hind legs, up over the back and down again.
    const rod = (from: THREE.Vector3, to: THREE.Vector3, r: number, r2: number, color: string) => {
      const d = to.clone().sub(from);
      const g = new THREE.CylinderGeometry(r2, r, d.length(), 3, 1, true).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
      add(g.translate(...from.clone().add(to).multiplyScalar(0.5).toArray()), color);
    };
    const knee = new THREE.Vector3(s * 0.24, 0.26, -0.3);
    rod(new THREE.Vector3(s * 0.12, -0.04, 0.05), knee, 0.065, 0.03, '#8fae30');
    rod(knee, new THREE.Vector3(s * 0.27, -0.24, -0.52), 0.028, 0.012, '#b5482a');
    // Two wings a side, hinged along the back.
    for (const [z, long, wide, color] of [[0.16, 0.72, 0.2, '#f3e7b0'], [0.0, 0.6, 0.27, '#e0b04c']] as const) {
      const g = new THREE.BufferGeometry();
      const y = 0.13;
      const root = [s * 0.05, y, z];
      const p = [root, [s * long * 0.6, y, z + wide * 0.5], [s * long, y, z - wide * 0.4], root, [s * long, y, z - wide * 0.4], [s * long * 0.55, y, z - wide]].flat();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(Array.from({ length: 6 }, () => [0, 1, 0]).flat()), 3));
      add(g, color, s);
    }
  }
  return mergeGeometries(parts)!;
})();
const SEEDS = new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: CLOUD }, (_, i) => [chance(i, 1), chance(i, 2), chance(i, 3), chance(i, 4)]).flat()), 4);

function locusts(): Look {
  const geo = new THREE.InstancedBufferGeometry();
  for (const [n, a] of Object.entries(LOCUST.attributes)) geo.setAttribute(n, a);
  geo.setIndex(LOCUST.index);
  geo.setAttribute('aSeed', SEEDS);
  const u = { uAt: { value: new THREE.Vector3() }, uFrom: { value: new THREE.Vector3() }, uR: { value: 1 }, uK: { value: 0 }, uM: { value: 0 }, uA: { value: 1 }, uT: { value: 0 }, uOwn: { value: 0 }, uSize: { value: 0.3 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    fog: false,
    side: THREE.DoubleSide,
    vertexShader: `
attribute vec3 aColor;
attribute vec4 aSeed;
attribute float aWing;
uniform vec3 uAt, uFrom;
uniform float uR, uK, uM, uA, uT, uOwn, uSize;
varying vec3 vC, vN;
varying float vW;
// Each its own, whichever cloud it's in.
vec4 own(float k) { return fract(aSeed + uOwn * vec4(0.37, 0.71, 0.53, 0.19) + k); }
float gone(vec4 s) { return smoothstep(0.0, 1.0, clamp(uK * 1.7 - s.x * 0.7, 0.0, 1.0)); }
vec3 flight(vec4 s, float t) {
  // Round him, up and down as it goes, and never quite where you'd look for it.
  float way = s.w > 0.5 ? 1.0 : -1.0;
  float a = 6.2832 * s.y + way * t * (2.6 + 3.4 * s.z);
  float far = 0.62 + 0.55 * s.x + 0.12 * sin(t * 3.1 + s.z * 40.0);
  vec3 o = vec3(cos(a) * far, 1.05 * sin(t * (1.3 + 1.9 * s.w) + s.y * 30.0) + 0.1, sin(a) * far) * uR;
  o += 0.13 * uR * vec3(sin(t * 13.0 + s.x * 50.0), sin(t * 11.0 + s.z * 50.0), sin(t * 12.0 + s.w * 50.0));
  float e = gone(s);
  float mid = sin(3.1416 * e);
  vec3 p = mix(uFrom + (s.yzw - 0.5) * vec3(1.6, 1.4, 1.6), uAt + o, e);
  p.y += mid * (0.3 + 1.5 * s.y);
  p += mid * 0.45 * vec3(sin(t * 8.0 + s.x * 30.0), cos(t * 9.0 + s.y * 30.0), sin(t * 7.0 + s.z * 30.0));
  // And away: up, and all ways.
  p += uM * uM * (vec3(o.x, 0.0, o.z) * 3.5 / max(uR, 0.4) + vec3(0.0, 4.5 + 4.0 * s.z, 0.0));
  return p;
}
void main() {
  vec4 s = own(0.0);
  float t = uT + s.x * 20.0;
  vec3 at = flight(s, t);
  float e = gone(s);
  vec3 v = at - flight(s, t - 0.03) + (uAt - uFrom) * step(0.001, e) * step(e, 0.97) * 0.02 + vec3(0.0, uM * 0.2, 0.0);
  vec3 f = normalize(v + vec3(1e-4, 0.0, 1e-4));
  f = normalize(vec3(f.x, f.y * 0.6, f.z));
  vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), f));
  vec3 up = cross(f, r);
  float size = uSize * (0.75 + 0.5 * s.w) * smoothstep(0.0, 0.06, uK * 1.7 - s.x * 0.7) * (1.0 - smoothstep(0.55 + 0.3 * s.y, 1.0, uM)) * step(0.02, uA);
  vec3 q = position;
  // (The hinge is along the back; the wings beat too fast to follow.)
  float beat = 0.35 + 0.95 * sin(uT * 83.0 + s.y * 60.0 + position.z * 2.0);
  float w = abs(aWing);
  float out1 = abs(q.x);
  q.x = mix(q.x, sign(aWing) * out1 * cos(beat), w);
  q.y += w * out1 * sin(beat);
  vec3 n = mix(normal, vec3(-aWing * sin(beat), cos(beat), 0.0), w);
  vN = r * n.x + up * n.y + f * n.z;
  // (No two quite of a colour: from gold and green to dark brown, so they show on grass and sky alike.)
  vC = aColor * mix(vec3(1.06), vec3(0.5, 0.36, 0.3), smoothstep(0.35, 0.75, s.z));
  vW = w;
  gl_Position = projectionMatrix * viewMatrix * vec4(at + (r * q.x + up * q.y + f * q.z) * size, 1.0);
}`,
    fragmentShader: `
varying vec3 vC, vN;
varying float vW;
void main() {
  float d = dot(normalize(vN), normalize(vec3(0.45, 0.8, 0.35)));
  float lit = mix(0.58 + 0.27 * smoothstep(-0.05, 0.1, d) + 0.25 * smoothstep(0.55, 0.7, d), 1.0, vW * 0.8);
  gl_FragColor = vec4(vC * lit, 1.0);
}`,
  });
  const obj = new THREE.Mesh(geo, mat);
  obj.frustumCulled = false;
  return {
    obj,
    pose(pr, t) {
      u.uAt.value.set(pr.x, pr.y, pr.z);
      u.uFrom.value.set(pr.tx, pr.ty, pr.tz);
      u.uR.value = pr.r;
      u.uK.value = pr.k;
      u.uM.value = pr.m;
      u.uA.value = pr.a;
      u.uT.value = t % 600;
      u.uOwn.value = pr.nx;
      u.uSize.value = pr.ny;
      geo.instanceCount = Math.min(CLOUD, Math.max(0, Math.round(pr.h)));
      obj.visible = pr.a > 0.01 && pr.k > 0 && pr.m < 1 && geo.instanceCount > 0;
    },
  };
}

export const lookFor18 = (kind: PropKind): Look | null => (kind === 'locusts' ? locusts() : null);
