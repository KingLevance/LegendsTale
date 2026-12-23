// What the Elderwood is grown of (moves2.ts): an oak that comes up out of the ground in a breath, and the roots that run
// out ahead of it. See cutaway.ts for what each kind's numbers mean. (These shaders write the screen's own colours.)

import * as THREE from 'three';
import { NOISE } from './noise';
import type { Look } from './props2';
import { chance, screen } from './props7';

type V = [number, number, number];

/** The whole tree, one unit tall. `aAxis`: the middle of what each corner belongs to (it swells out from there as it
 *  grows); `aAt`: when in the growing it does (0..1); `aLeaf`: 0 bark, 1 leaves; `aOne`: a number of its own. */
function tree(): THREE.BufferGeometry {
  const pos: number[] = [];
  const axis: number[] = [];
  const at: number[] = [];
  const leaf: number[] = [];
  const one: number[] = [];
  const put = (p: V, c: V, when: number, l: number, o: number) => {
    pos.push(...p);
    axis.push(...c);
    at.push(when);
    leaf.push(l);
    one.push(o);
  };
  /** A limb along `pts` (each a place and how thick it is there), grown between the times `t0` and `t1`. */
  const limb = (pts: [number, number, number, number][], t0: number, t1: number, sides: number, seed: number) => {
    const ring = (j: number, i: number): V => {
      const [x, y, z, w] = pts[j];
      const a = pts[Math.max(0, j - 1)];
      const b = pts[Math.min(pts.length - 1, j + 1)];
      const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      const u = new THREE.Vector3(0, 0, 1).cross(d);
      if (u.lengthSq() < 0.01) u.set(1, 0, 0);
      u.normalize();
      const v = d.clone().cross(u);
      const q = (i / sides) * Math.PI * 2;
      // (Ridged, as an old one is; and splayed at the foot.)
      const k = w * (0.82 + 0.34 * chance((i % sides) + seed * 13, 2) + (y < 0.06 && seed === 0 ? 0.5 * (i % 3 === 0 ? 1 : 0) : 0));
      return [x + (u.x * Math.cos(q) + v.x * Math.sin(q)) * k, y + (u.y * Math.cos(q) + v.y * Math.sin(q)) * k, z + (u.z * Math.cos(q) + v.z * Math.sin(q)) * k];
    };
    for (let j = 0; j < pts.length - 1; j++) for (let i = 0; i < sides; i++) {
      const c0 = pts[j].slice(0, 3) as V;
      const c1 = pts[j + 1].slice(0, 3) as V;
      const w0 = t0 + ((t1 - t0) * j) / (pts.length - 1);
      const w1 = t0 + ((t1 - t0) * (j + 1)) / (pts.length - 1);
      const o = chance(i + j * 17 + seed * 5, 3);
      const n = (i + 1) % sides;
      put(ring(j, i), c0, w0, 0, o), put(ring(j, n), c0, w0, 0, o), put(ring(j + 1, i), c1, w1, 0, o);
      put(ring(j, n), c0, w0, 0, o), put(ring(j + 1, n), c1, w1, 0, o), put(ring(j + 1, i), c1, w1, 0, o);
    }
  };
  limb([[0, -0.04, 0, 0.1], [0, 0.03, 0, 0.078], [0.008, 0.12, 0, 0.056], [0, 0.24, 0.008, 0.047], [-0.01, 0.36, 0, 0.042], [0, 0.48, -0.01, 0.032], [0.012, 0.62, 0, 0.018], [0, 0.78, 0, 0.006]], 0, 0.6, 9, 0);
  const ends: V[] = [[0, 0.86, 0]];
  for (let b = 0; b < 8; b++) {
    const a = b * 2.4 + 0.3 * chance(b, 1);
    const y = 0.3 + 0.035 * b;
    const out = 0.36 - 0.022 * b;
    const p = (r: number, h: number, w: number): [number, number, number, number] => [Math.sin(a + (r - 0.1) * 0.7) * r, h, Math.cos(a + (r - 0.1) * 0.7) * r, w];
    limb([p(0.0, y, 0.026), p(out * 0.35, y + 0.055, 0.021), p(out * 0.7, y + 0.1, 0.014), p(out, y + 0.2, 0.004)], 0.34 + b * 0.035, 0.62 + b * 0.03, 6, b + 1);
    const e = p(out, y + 0.2, 0);
    const m = p(out * 0.66, y + 0.17, 0);
    ends.push([e[0], e[1], e[2]], [m[0], m[1] + 0.05, m[2]]);
  }
  // Its leaves: in clumps, knobbly, each of them many small faces; and single ones out past the edge of every clump.
  ends.forEach((c, n) => {
    const R = (n === 0 ? 0.15 : n % 2 ? 0.115 : 0.135) * (0.9 + 0.3 * chance(n, 5));
    const when = 0.6 + 0.2 * chance(n, 6) + 0.1 * c[1];
    const ball = new THREE.IcosahedronGeometry(1, 2).getAttribute('position');
    for (let i = 0; i < ball.count; i++) {
      const x = ball.getX(i);
      const y = ball.getY(i);
      const z = ball.getZ(i);
      const k = R * (0.84 + 0.3 * chance(Math.round(x * 90) + Math.round(y * 90) * 3 + Math.round(z * 90) * 7 + n, 7));
      put([c[0] + x * k, c[1] + y * k * 0.8, c[2] + z * k], c, when, 1, chance(Math.floor(i / 3) + n * 400, 8));
    }
    for (let i = 0; i < 34; i++) {
      const a = chance(i + n * 40, 9) * Math.PI * 2;
      const s = chance(i + n * 40, 10) * 1.8 - 0.8;
      const h = Math.sqrt(Math.max(0, 1 - s * s));
      const r = R * (1 + 0.22 * chance(i + n * 40, 11));
      const q = new THREE.Vector3(Math.sin(a) * h * r, s * r * 0.8, Math.cos(a) * h * r);
      const d = new THREE.Vector3(chance(i, 12) - 0.5, chance(i, 13) - 0.7, chance(i + n, 14) - 0.5).normalize().multiplyScalar(0.02);
      const w = d.clone().cross(q).normalize().multiplyScalar(0.0085);
      const o = 0.5 + 0.5 * chance(i + n * 40, 15);
      const f = (x: THREE.Vector3): V => [c[0] + x.x, c[1] + x.y, c[2] + x.z];
      const mid = q.clone().addScaledVector(d, 0.5);
      put(f(q), c, when, 1, o), put(f(mid.clone().add(w)), c, when, 1, o), put(f(q.clone().add(d)), c, when, 1, o);
      put(f(q), c, when, 1, o), put(f(q.clone().add(d)), c, when, 1, o), put(f(mid.clone().sub(w)), c, when, 1, o);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aAxis', new THREE.Float32BufferAttribute(axis, 3));
  g.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 1));
  g.setAttribute('aLeaf', new THREE.Float32BufferAttribute(leaf, 1));
  g.setAttribute('aOne', new THREE.Float32BufferAttribute(one, 1));
  return g;
}
let TREE: THREE.BufferGeometry | null = null;

const LIT = `
varying vec3 vW, vP;
varying float vOne;
uniform vec3 uC;
uniform float uA, uT;
vec3 face() { vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); return dot(n, cameraPosition - vW) < 0.0 ? -n : n; }
${NOISE}`;

/** An oak on (x,y,z), `r` tall, `h` of it grown (0..1). `k`: how gold its leaves have turned; `m`: how many have gone;
 *  `nx`: how far up it light has run from the root (0..1, 0 for none); `ny`: turned about; `nz` 1: black, and its leaves blood. */
function oak(): Look {
  const mat = new THREE.ShaderMaterial({
    fog: false,
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: { uC: { value: new THREE.Color() }, uA: { value: 1 }, uT: { value: 0 }, uGrow: { value: 0 }, uGold: { value: 0 }, uGone: { value: 0 }, uRun: { value: 0 }, uBlood: { value: 0 } },
    vertexShader: `
attribute vec3 aAxis;
attribute float aAt, aLeaf, aOne;
uniform float uGrow, uGone, uT;
varying vec3 vW, vP;
varying float vOne, vLeaf;
void main() {
  vOne = aOne; vLeaf = aLeaf; vP = position;
  float w = clamp((uGrow - aAt) * (aLeaf > 0.5 ? 4.5 : 6.0), 0.0, 1.0);
  w = aLeaf > 0.5 ? w * (1.0 + 0.35 * sin(w * 3.14159)) : w;
  // (The leaves go a clump at a time.)
  if (aLeaf > 0.5) w *= 1.0 - smoothstep(0.0, 0.35, uGone * 1.35 - fract(aAxis.x * 37.0 + aAxis.z * 23.0));
  vec3 p = mix(aAxis, position, w);
  p.xz += aLeaf * 0.006 * vec2(sin(uT * 2.2 + p.y * 14.0 + p.x * 9.0), cos(uT * 1.9 + p.x * 12.0));
  vec4 q = modelMatrix * vec4(p, 1.0);
  vW = q.xyz;
  gl_Position = projectionMatrix * viewMatrix * q;
}`,
    fragmentShader: `
varying float vLeaf;
uniform float uGold, uRun, uBlood;
${LIT}
void main() {
  vec3 n = face();
  float day = 0.42 + 0.62 * max(0.0, dot(n, normalize(vec3(0.35, 0.8, 0.45)))) + 0.14 * n.y;
  vec3 col;
  if (vLeaf > 0.5) {
    vec3 green = mix(vec3(0.13, 0.36, 0.12), vec3(0.46, 0.7, 0.2), vOne * 0.75 + 0.3 * smoothstep(0.4, 1.0, vP.y));
    vec3 gold = mix(vec3(0.93, 0.52, 0.1), vec3(1.0, 0.88, 0.42), vOne);
    float turned = smoothstep(0.0, 0.3, uGold * 1.3 - 0.3 * vOne - 0.55 * (1.0 - vP.y));
    col = mix(green, gold, turned) * mix(day, 0.55 + 0.6 * day, turned);
    // (Light coming through from behind them.)
    col += mix(vec3(0.12, 0.2, 0.02), vec3(0.4, 0.2, 0.02), turned) * (0.4 + 0.6 * vOne);
    vec3 dry = mix(vec3(0.1, 0.02, 0.05), vec3(0.26, 0.05, 0.1), vOne) * (0.5 + 0.5 * day);
    vec3 fed = mix(vec3(0.72, 0.02, 0.09), vec3(1.0, 0.3, 0.34), vOne) * (0.55 + 0.6 * day);
    col = mix(col, mix(dry, fed, turned), uBlood);
  } else {
    float grain = noise(vec2(atan(vP.x, vP.z) * 5.0, vP.y * 26.0) + 30.0, 4096.0);
    float ridge = noise(vec2(atan(vP.x, vP.z) * 11.0, vP.y * 7.0) + 60.0, 4096.0);
    col = mix(vec3(0.2, 0.12, 0.07), vec3(0.5, 0.35, 0.21), 0.35 * vOne + 0.65 * grain) * (0.6 + 0.6 * ridge) * day;
    col = mix(col, vec3(0.62, 0.36, 0.44) * dot(col, vec3(0.5)), uBlood);
    // What it draws up from under it, running in the grain.
    float vein = smoothstep(0.62, 0.78, ridge);
    float lit = 1.0 - smoothstep(uRun - 0.08, uRun, vP.y);
    col += mix(uC, vec3(0.85, 0.02, 0.06), uBlood) * vein * lit * (uRun > 0.0 ? 1.3 : 0.0) * (0.75 + 0.25 * sin(uT * 9.0 - vP.y * 30.0));
    col += mix(uC, vec3(1.0), 0.5) * (uRun > 0.0 ? smoothstep(0.07, 0.0, abs(vP.y - uRun)) : 0.0) * 1.2;
  }
  gl_FragColor = vec4(min(col, vec3(1.0)), uA);
}`,
  });
  const mesh = new THREE.Mesh((TREE ??= tree()), mat);
  mesh.frustumCulled = false;
  return {
    obj: mesh,
    pose(pr, t) {
      mesh.visible = pr.a > 0.01; // (or, faded out, it would still hide what's behind it)
      mesh.position.set(pr.x, pr.y, pr.z);
      mesh.rotation.y = pr.ny;
      mesh.scale.setScalar(pr.r);
      const u = mat.uniforms;
      screen(u.uC, pr.color);
      u.uA.value = pr.a;
      u.uT.value = t;
      u.uGrow.value = pr.h * 1.12;
      u.uGold.value = pr.k;
      u.uGone.value = pr.m;
      u.uRun.value = pr.nx;
      u.uBlood.value = pr.nz;
    },
  };
}

const PIPE = new THREE.CylinderGeometry(1, 1, 1, 7, 40, true).translate(0, 0.5, 0);
/** A root from (x,y,z) to (tx,ty,tz), `r` thick where it starts, `h` of it grown (0..1), its back arched up `k` out of the
 *  ground, winding from side to side its own way (`m`: which). */
function root(): Look {
  const mat = new THREE.ShaderMaterial({
    fog: false,
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: { uC: { value: new THREE.Color() }, uA: { value: 1 }, uT: { value: 0 }, uFrom: { value: new THREE.Vector3() }, uTo: { value: new THREE.Vector3() }, uR: { value: 1 }, uH: { value: 1 }, uBow: { value: 0 }, uM: { value: 0 }, uBlood: { value: 0 } },
    vertexShader: `
uniform vec3 uFrom, uTo;
uniform float uR, uH, uBow, uM;
varying vec3 vW, vP;
varying float vOne;
vec3 way(float v) {
  vec3 d = uTo - uFrom;
  vec3 s = normalize(vec3(d.z, 0.0, -d.x) + vec3(1e-4));
  float l = length(d);
  vec3 p = uFrom + d * v;
  p += s * sin(v * 9.0 + uM * 5.0) * min(l * 0.06, 1.1) * sin(3.14159 * v);
  p.y += uBow * sin(3.14159 * v) + 0.16 * uR * sin(v * 21.0 + uM * 9.0);
  return p;
}
void main() {
  float v = min(uv.y, uH);
  vec3 c = way(v);
  vec3 d = normalize(way(v + 0.01) - way(v - 0.01));
  vec3 a = normalize(abs(d.y) > 0.9 ? cross(d, vec3(1.0, 0.0, 0.0)) : cross(d, vec3(0.0, 1.0, 0.0)));
  vec3 b = cross(d, a);
  float w = uR * (1.0 - 0.72 * v) * smoothstep(0.0, 0.12, uH - v + 0.002) * (0.85 + 0.3 * fract(sin(floor(uv.x * 7.0 + 0.5) * 12.9) * 437.5));
  vec3 p = c + (a * position.x + b * position.z) * w;
  vP = vec3(uv.x * 6.0, v * length(uTo - uFrom), 0.0); vOne = v; vW = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`,
    fragmentShader: `uniform float uBlood;
${LIT}
void main() {
  vec3 n = face();
  float day = 0.42 + 0.62 * max(0.0, dot(n, normalize(vec3(0.35, 0.8, 0.45)))) + 0.14 * n.y;
  float grain = noise(vec2(vP.x * 2.0, vP.y * 3.0) + 30.0, 4096.0);
  float ridge = noise(vec2(vP.x * 4.0, vP.y * 0.9) + 60.0, 4096.0);
  vec3 col = mix(vec3(0.2, 0.12, 0.07), vec3(0.5, 0.35, 0.21), grain) * (0.6 + 0.6 * ridge) * day;
  col = mix(col, vec3(0.62, 0.36, 0.44) * dot(col, vec3(0.5)), uBlood);
  col += mix(uC, vec3(0.8, 0.01, 0.05), uBlood) * smoothstep(0.62 + 0.1 * uBlood, 0.78 + 0.06 * uBlood, ridge) * (0.55 + 0.45 * sin(uT * 10.0 - vP.y * 1.6)) * 0.9;
  gl_FragColor = vec4(min(col, vec3(1.0)), uA);
}`,
  });
  const mesh = new THREE.Mesh(PIPE, mat);
  mesh.frustumCulled = false;
  return {
    obj: mesh,
    pose(pr, t) {
      mesh.visible = pr.a > 0.01; // (or, faded out, it would still hide what's behind it)
      const u = mat.uniforms;
      screen(u.uC, pr.color);
      u.uA.value = pr.a;
      u.uT.value = t;
      (u.uFrom.value as THREE.Vector3).set(pr.x, pr.y, pr.z);
      (u.uTo.value as THREE.Vector3).set(pr.tx, pr.ty, pr.tz);
      u.uR.value = pr.r;
      u.uH.value = pr.h;
      u.uBow.value = pr.k;
      u.uM.value = pr.m;
      u.uBlood.value = pr.nz;
    },
  };
}

export const lookFor13 = (kind: 'oak' | 'root'): Look => (kind === 'oak' ? oak() : root());
