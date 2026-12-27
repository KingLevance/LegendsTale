// The northern lights, for Whiteout's wolf (whiteout.ts): three curtains of it hung round (x,z), and what comes down out of
// them when it's called. (It writes the screen's own colours, and only ever adds to them.)

import * as THREE from 'three';
import type { PropKind } from './cutaway';
import { NOISE } from './noise';
import type { Look } from './props2';
import { LAID } from './props7';

export const lookFor29 = (kind: PropKind): Look | null => (kind === 'northlight' ? northlight() : kind === 'northtrail' ? northtrail() : null);

const SHEETS = 3;
const WIDE = 72;
const HIGH = 12;
function northlight(): Look {
  const own = { uAt: { value: new THREE.Vector3() }, uTo: { value: new THREE.Vector3() }, uR: { value: 40 }, uUp: { value: 0 }, uDown: { value: 0 }, uHot: { value: 0 }, uA: { value: 1 }, uT: { value: 0 } };
  const at: number[] = [];
  const index: number[] = [];
  for (let s = 0; s < SHEETS; s++)
    for (let i = 0; i <= WIDE; i++)
      for (let j = 0; j <= HIGH; j++) {
        at.push(i / WIDE, j / HIGH, s);
        if (i === WIDE || j === HIGH) continue;
        const a = s * (WIDE + 1) * (HIGH + 1) + i * (HIGH + 1) + j;
        index.push(a, a + HIGH + 1, a + 1, a + 1, a + HIGH + 1, a + HIGH + 2);
      }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  geo.setIndex(index);
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: own,
    vertexShader: `
uniform vec3 uAt, uTo;
uniform float uR, uDown, uT;
varying vec2 vUv;
varying float vSheet, vPull;
void main() {
  float u = position.x, v = position.y, s = position.z;
  float a = s * 2.094 + (u - 0.5) * 2.7;
  // Folded, and the folds going along it.
  float fold = sin(u * 11.0 + uT * 0.55 + s * 2.1) * 0.09 + sin(u * 23.0 - uT * 0.8 + s) * 0.035;
  float r = uR * (0.82 + 0.14 * s + fold);
  float low = uR * (0.3 + 0.07 * s + 0.05 * sin(u * 7.0 + uT * 0.4 + s * 3.0));
  float tall = uR * (0.42 + 0.12 * sin(u * 5.0 - uT * 0.3 + s));
  vec3 p = uAt + vec3(sin(a) * r, low + tall * v, cos(a) * r);
  // Called: the hem of each runs down, in a thread, to whoever it was.
  float bell = exp(-pow((u - 0.5) * 15.0, 2.0));
  vPull = uDown * bell * pow(1.0 - v, 1.3);
  vec3 way = uTo + vec3(sin(a), 0.0, cos(a)) * 0.3;
  float arch = sin(3.14159 * vPull) * uR * 0.1;
  p = mix(p, way, vPull) + vec3(0.0, arch, 0.0);
  vUv = vec2(u, v);
  vSheet = s;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`,
    fragmentShader: `
uniform float uUp, uHot, uA, uT;
varying vec2 vUv;
varying float vSheet, vPull;
${NOISE}
void main() {
  float u = vUv.x, v = vUv.y;
  float come = smoothstep(0.0, 0.25, uUp * 1.25 - abs(u - 0.5) * 2.0);
  if (come <= 0.0) discard;
  float rays = noise(vec2(u * 70.0 + uT * 0.7 + vSheet * 13.0, uT * 0.35), 4096.0) * 0.55 + noise(vec2(u * 19.0 - uT * 0.4 + vSheet * 5.0, 3.0 + uT * 0.2), 4096.0) * 0.45;
  rays = smoothstep(0.28, 0.85, rays);
  float body = smoothstep(0.0, 0.07, v) * pow(1.0 - v, 1.5);
  float ends = smoothstep(0.0, 0.16, u) * smoothstep(1.0, 0.84, u);
  vec3 c = mix(vec3(0.12, 1.0, 0.68), vec3(0.18, 0.55, 1.0), smoothstep(0.1, 0.45, v));
  c = mix(c, vec3(0.62, 0.24, 1.0), smoothstep(0.35, 0.85, v));
  c = mix(c, vec3(1.0, 0.45, 0.8), 0.45 * smoothstep(0.1, 0.0, v) * (1.0 - vPull));
  float k = body * ends * come * (0.35 + 1.1 * rays) * (0.7 + 0.5 * uHot);
  // (Where it comes down, it's drawn together, and runs.)
  float run = 0.55 + 0.45 * sin(v * 26.0 + uT * 11.0);
  k += smoothstep(0.03, 0.5, vPull) * exp(-pow((u - 0.5) * 16.0, 2.0)) * run * (0.5 + uHot) * 0.5;
  gl_FragColor = vec4(c * k * uA, 0.0);
}`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  m.renderOrder = 4;
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01 && pr.h > 0;
      own.uT.value = t;
      own.uAt.value.set(pr.x, pr.y, pr.z);
      own.uTo.value.set(pr.tx, pr.ty, pr.tz);
      own.uR.value = pr.r;
      own.uUp.value = pr.h;
      own.uDown.value = pr.m;
      own.uHot.value = pr.k;
      own.uA.value = pr.a;
    },
  };
}

/** How many places back a trail remembers. */
const PAST = 40;
function northtrail(): Look {
  const own = { uR: { value: 1 }, uA: { value: 1 }, uT: { value: 0 } };
  // Each place it's been (and when), the newest first; and two edges to each.
  const been = Array.from({ length: PAST }, () => ({ x: 0, y: 0, z: 0, t: -99 }));
  let many = 0;
  const at = new Float32Array(PAST * 6);
  const way = new Float32Array(PAST * 6);
  const side = new Float32Array(PAST * 4);
  const index: number[] = [];
  for (let i = 0; i < PAST - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  const geo = new THREE.BufferGeometry();
  const parts = { position: new THREE.BufferAttribute(at, 3), way: new THREE.BufferAttribute(way, 3), side: new THREE.BufferAttribute(side, 2) };
  for (const [name, a] of Object.entries(parts)) geo.setAttribute(name, a.setUsage(THREE.DynamicDrawUsage));
  geo.setIndex(index);
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    side: THREE.DoubleSide,
    uniforms: own,
    vertexShader: `
attribute vec3 way;
attribute vec2 side;
uniform float uR, uT;
varying vec2 vUv;
varying vec3 vAt;
void main() {
  vec4 mv = viewMatrix * vec4(position, 1.0);
  vec3 dir = (viewMatrix * vec4(way, 0.0)).xyz;
  vec3 out1 = cross(dir, mv.xyz);
  float far = length(out1);
  // (It widens as it hangs there, and frays.)
  float wide = uR * smoothstep(0.0, 0.05, side.y) * (0.45 + 0.75 * side.y);
  mv.xyz += (far > 1e-5 ? out1 / far : vec3(0.0)) * side.x * wide;
  mv.y += sin(side.y * 9.0 + uT * 3.0) * uR * 0.35 * side.y;
  vUv = side;
  vAt = position;
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: `
uniform float uA, uT;
varying vec2 vUv;
varying vec3 vAt;
${NOISE}
void main() {
  float old = vUv.y, v = vUv.x * 0.5 + 0.5;
  float run = noise(vec2(v * 7.0 + 30.0, old * 5.0 - uT * 1.2 + 60.0), 4096.0) * 0.6 + noise(vec2(v * 19.0 + 10.0, old * 9.0 - uT * 2.0 + 20.0), 4096.0) * 0.4;
  float threads = smoothstep(0.25 + 0.25 * old, 0.8, run);
  float edge = 1.0 - vUv.x * vUv.x;
  vec3 c = mix(mix(vec3(0.12, 1.0, 0.66), vec3(0.18, 0.55, 1.0), smoothstep(0.15, 0.55, v)), vec3(0.62, 0.26, 1.0), smoothstep(0.55, 0.95, v));
  float core = exp(-vUv.x * vUv.x * 26.0) * exp(-old * 5.0);
  float k = edge * pow(max(0.0, 1.0 - old), 1.4) * (0.3 + 0.95 * threads);
  gl_FragColor = vec4((c * k * 0.95 + vec3(0.75, 1.0, 0.95) * core * 0.55) * uA, 0.0);
}`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  m.renderOrder = 5;
  return {
    obj: m,
    pose(pr, t) {
      own.uT.value = t;
      own.uR.value = pr.r;
      own.uA.value = pr.a;
      const [now] = been;
      const far = Math.hypot(pr.x - now.x, pr.y - now.y, pr.z - now.z);
      // (Not seen for a while, or gone from one place to another: it starts again.)
      if (!many || t - now.t > 0.25 || t < now.t || far > 14) many = 0;
      if (!many || far > 0.12) {
        const last = been.pop()!;
        last.x = pr.x;
        last.y = pr.y;
        last.z = pr.z;
        last.t = t;
        been.unshift(last);
        many = Math.min(PAST, many + 1);
      } else now.t = t;
      const n = Math.max(1, many);
      for (let i = 0; i < PAST; i++) {
        const b = been[Math.min(i, n - 1)];
        const [p, q] = [been[Math.max(0, Math.min(i, n - 1) - 1)], been[Math.min(i + 1, n - 1)]];
        const old = Math.min(1, (t - b.t) / Math.max(0.05, pr.h));
        for (let e = 0; e < 2; e++) {
          const o = (i * 2 + e) * 3;
          at[o] = b.x;
          at[o + 1] = b.y;
          at[o + 2] = b.z;
          way[o] = p.x - q.x;
          way[o + 1] = p.y - q.y;
          way[o + 2] = p.z - q.z;
          side[(i * 2 + e) * 2] = e ? 1 : -1;
          side[(i * 2 + e) * 2 + 1] = i >= n ? 1 : old;
        }
      }
      parts.position.needsUpdate = parts.way.needsUpdate = parts.side.needsUpdate = true;
      m.visible = pr.a > 0.01 && many > 1;
    },
  };
}
