// What makes a blow of Krampus's look like one (krampus.ts): the way his hand has come, hanging in the air behind it; and the snow
// and ice that go out of the far side of whoever it landed on. (Both are laid over the world as well as lighting it: it's all snow
// behind them, and light alone wouldn't show. Each is one thing to draw, and made once.)

import * as THREE from 'three';
import type { PropKind } from './cutaway';
import type { Look } from './props2';
import { LAID } from './props7';
import { HIS } from './props31';

export const lookForBlow = (kind: PropKind): Look | null => (kind === 'swipe' ? swipe() : kind === 'gust' ? gust() : null);

/** How many places back it remembers, and how many steps it's drawn in between one and the next (a fist goes a long way in a frame). */
const PAST = 9;
const FINE = 5;
/** How long it hangs there. */
const LASTS = 0.13;
function swipe(): Look {
  const own = { uR: { value: 1 }, uA: { value: 1 } };
  const been = Array.from({ length: PAST }, () => ({ at: new THREE.Vector3(), t: -99 }));
  let many = 0;
  const rows = (PAST - 1) * FINE + 1;
  const [at, way, side] = [new Float32Array(rows * 6), new Float32Array(rows * 6), new Float32Array(rows * 4)];
  const index: number[] = [];
  for (let i = 0; i < rows - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  const geo = new THREE.BufferGeometry();
  const parts = [new THREE.BufferAttribute(at, 3), new THREE.BufferAttribute(way, 3), new THREE.BufferAttribute(side, 2)];
  ['position', 'way', 'side'].forEach((name, i) => geo.setAttribute(name, parts[i].setUsage(THREE.DynamicDrawUsage)));
  geo.setIndex(index);
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    side: THREE.DoubleSide,
    uniforms: own,
    vertexShader: `
attribute vec3 way;
attribute vec2 side;
uniform float uR;
varying vec2 vUv;
void main() {
  vec4 mv = viewMatrix * vec4(position, 1.0);
  vec3 out1 = cross((viewMatrix * vec4(way, 0.0)).xyz, mv.xyz);
  float far = length(out1);
  mv.xyz += (far > 1e-5 ? out1 / far : vec3(0.0)) * side.x * uR * pow(1.0 - side.y, 0.7) * (0.55 + 0.45 * smoothstep(0.0, 0.12, side.y));
  vUv = side;
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: `
uniform float uA;
varying vec2 vUv;
void main() {
  // (White-hot along the middle of it at the hand, and red out to its edges and back along it.)
  float across = abs(vUv.x), old = vUv.y;
  float k = (1.0 - smoothstep(0.55, 1.0, across)) * pow(1.0 - old, 0.6) * uA;
  float core = (1.0 - smoothstep(0.1, 0.5, across)) * (1.0 - smoothstep(0.15, 0.7, old));
  vec3 c = mix(vec3(0.95, 0.07, 0.16), vec3(1.0, 0.9, 0.84), core);
  gl_FragColor = vec4(c * k, k * 0.92);
}`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  m.renderOrder = 5;
  const spot = new THREE.Vector3();
  /** Where it was `f` of the way from one place to the one before it, on a curve through them all. */
  const curve = (i: number, f: number, n: number, into: THREE.Vector3) => {
    const p = (j: number) => been[Math.max(0, Math.min(n - 1, j))].at;
    const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    const of = (w: number, x: number, y: number, z: number) => 0.5 * (2 * x + (y - w) * f + (2 * w - 5 * x + 4 * y - z) * f * f + (3 * x - w - 3 * y + z) * f * f * f);
    return into.set(of(a.x, b.x, c.x, d.x), of(a.y, b.y, c.y, d.y), of(a.z, b.z, c.z, d.z));
  };
  return {
    obj: m,
    pose(pr, t) {
      own.uR.value = pr.r;
      own.uA.value = pr.a;
      const now = pr.k > 0.5 ? HIS.l : HIS.r;
      // (Not seen for a while: it starts again.)
      if (!many || t - been[0].t > 0.2 || t < been[0].t) many = 0;
      if (!many || t > been[0].t) {
        const last = been.pop()!;
        last.at.copy(now);
        last.t = t;
        been.unshift(last);
        many = Math.min(PAST, many + 1);
      }
      m.visible = pr.a > 0.01 && many > 1;
      if (!m.visible) return;
      for (let i = 0; i < rows; i++) {
        const [n, f] = [Math.min(many - 1, Math.floor(i / FINE)), (i % FINE) / FINE];
        const end = n >= many - 1;
        curve(n, end ? 0 : f, many, spot);
        const t1 = end ? been[n].t : been[n].t + (been[n + 1].t - been[n].t) * f;
        // (However short a way it's come, it's a point by the end of it.)
        const old = end ? 1 : Math.min(1, Math.max((t - t1) / LASTS, ((n + f) / (many - 1)) ** 2));
        for (let e = 0; e < 2; e++) {
          const o = (i * 2 + e) * 3;
          [at[o], at[o + 1], at[o + 2]] = [spot.x, spot.y, spot.z];
          [side[(i * 2 + e) * 2], side[(i * 2 + e) * 2 + 1]] = [e ? 1 : -1, old];
        }
      }
      // (Which way it's going, there.)
      for (let i = 0; i < rows; i++) {
        const [p, q] = [Math.max(0, i - 1) * 6, Math.min(rows - 1, i + 1) * 6];
        for (let e = 0; e < 6; e++) way[i * 6 + e] = at[p + (e % 3)] - at[q + (e % 3)];
      }
      for (const a of parts) a.needsUpdate = true;
    },
  };
}

const STREAKS = 30;
function gust(): Look {
  const own = { uAt: { value: new THREE.Vector3() }, uWay: { value: new THREE.Vector3(0, 0, 1) }, uR: { value: 1 }, uS: { value: 0 }, uK: { value: 1 }, uSeed: { value: 0 } };
  const [at, its, index]: number[][] = [[], [], []];
  for (let i = 0; i < STREAKS; i++) {
    const four = [1, 2, 3, 4].map((n) => (Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1).map(Math.abs);
    for (const [x, y] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) {
      at.push(x, y, 0);
      its.push(...four);
    }
    const o = i * 4;
    index.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  geo.setAttribute('its', new THREE.Float32BufferAttribute(its, 4));
  geo.setIndex(index);
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    side: THREE.DoubleSide,
    uniforms: own,
    vertexShader: `
attribute vec4 its;
uniform vec3 uAt, uWay;
uniform float uR, uS, uK, uSeed;
varying vec2 vUv;
varying float vOld, vOwn;
void main() {
  vec4 o = fract(its + uSeed * vec4(0.37, 0.61, 0.23, 0.79));
  vec3 u = normalize(uWay);
  vec3 s = normalize(cross(abs(u.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0), u));
  vec3 v = cross(u, s);
  float a = o.x * 6.2831853;
  // (A cone of them, the most along the middle; each off at once, and stopped by the air.)
  float off = (0.08 + 0.5 * o.y * o.y) * (0.8 + 0.4 * uK);
  vec3 dir = normalize(u + (s * cos(a) + v * sin(a)) * off);
  float life = 0.24 + 0.26 * o.z;
  float k = uS / life;
  float reach = uR * (0.55 + 0.75 * o.w) * (1.15 - 0.6 * off);
  float head = reach * (1.0 - exp(-uS * 15.0));
  float tail = reach * (1.0 - exp(-max(0.0, uS - 0.05) * 7.0)) * 0.9;
  vec3 from = uAt + (s * cos(a) + v * sin(a)) * uR * 0.16 * o.y;
  vec3 p = from + dir * mix(tail, head, position.y) - vec3(0.0, 2.2 * uS * uS * uR * 0.12, 0.0);
  vec4 mv = viewMatrix * vec4(p, 1.0);
  vec3 out1 = cross((viewMatrix * vec4(dir, 0.0)).xyz, mv.xyz);
  float wide = uR * (0.045 + 0.1 * o.z * o.w) * (1.0 - 0.6 * k);
  // (Some of them aren't there at all, for a light one.)
  wide *= step(its.x, 0.3 + 0.7 * uK) * step(k, 1.0);
  mv.xyz += out1 / max(1e-5, length(out1)) * position.x * wide * (0.15 + 0.85 * sin(3.14159 * pow(position.y, 1.6)));
  vUv = position.xy;
  vOld = k;
  vOwn = o.y + o.z;
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: `
varying vec2 vUv;
varying float vOld, vOwn;
void main() {
  float across = abs(vUv.x);
  // (Dragged, as with a dry brush: it parts along its length, the more the longer it's been.)
  float hair = 0.5 + 0.5 * sin(vUv.x * 7.0 + vOwn * 40.0 + 1.5 * sin(vUv.y * 5.0 + vOwn * 9.0));
  float k = (1.0 - smoothstep(0.6, 1.0, across)) * smoothstep(0.0, 0.4, vUv.y - 0.4 * hair * vOld) * (1.0 - vOld * vOld) * (1.0 - 0.6 * hair * smoothstep(0.3, 1.0, vOld + 0.3 * (1.0 - vUv.y)));
  // (Ice: blue enough at its edges to be seen against snow, and white at its heart.)
  vec3 c = mix(mix(vec3(0.05, 0.36, 0.85), vec3(0.2, 0.72, 1.0), fract(vOwn * 3.0)), vec3(1.0), (1.0 - smoothstep(0.15, 0.6, across)) * smoothstep(0.25, 0.85, vUv.y));
  gl_FragColor = vec4(c * k, k * 0.95);
}`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  m.renderOrder = 5;
  return {
    obj: m,
    pose(pr) {
      own.uAt.value.set(pr.x, pr.y, pr.z);
      own.uWay.value.set(pr.nx, pr.ny, pr.nz);
      own.uR.value = pr.r;
      own.uS.value = pr.h;
      own.uK.value = pr.k;
      own.uSeed.value = pr.m;
      m.visible = pr.h > 0;
    },
  };
}
