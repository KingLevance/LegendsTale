// What some of the great spells are made of when one comes in on another (see duets.ts): the scythe that stands up out of the black sea
// (quietharvest.ts). See cutaway.ts for what the numbers mean. (These shaders write the screen's own colours.)

import * as THREE from 'three';
import type { PropKind } from './cutaway';
import { NOISE } from './noise';
import type { Look } from './props2';
import { screen } from './props7';

export const lookFor34 = (kind: PropKind): Look | null => (kind === 'tollscythe' ? tollscythe() : null);

const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const v3 = new THREE.Vector3();
const m4 = new THREE.Matrix4();

/** A scythe one unit long, its foot at nothing and its haft up +y, the blade off the top of it toward -x. `aAt`: along the blade
    (0..1, below nought on the haft), and how near its edge (0..1). */
const SCYTHE = (() => {
  const at: number[] = [];
  const nm: number[] = [];
  const how: number[] = [];
  const idx: number[] = [];
  const face = (p: number[][], h: number[][]) => {
    // (Flat, each its own: it's cut, not cast.)
    const s = at.length / 3;
    v1.set(p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]);
    v2.set(p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]);
    v3.crossVectors(v1, v2).normalize();
    p.forEach((q, i) => {
      at.push(...q);
      nm.push(v3.x, v3.y, v3.z);
      how.push(...h[i]);
    });
    for (let i = 1; i < p.length - 1; i++) idx.push(s, s + i, s + i + 1);
  };
  // The haft: bent back a little and forward again, seven-sided, with bands round it.
  const N = 40;
  const SIDES = 7;
  const mid = (y: number) => 0.035 * Math.sin(y * Math.PI * 1.6) * (1 - 0.4 * y);
  const wide = (y: number) => 0.0125 * (1 + 0.35 * Math.pow(Math.abs(y - 0.5) * 2, 6)) + (Math.abs(((y * 8) % 1) - 0.5) > 0.44 ? 0.0035 : 0);
  const ring = (y: number) => Array.from({ length: SIDES + 1 }, (_, j) => {
    const a = (j / SIDES) * Math.PI * 2;
    return [mid(y) + Math.cos(a) * wide(y), y, Math.sin(a) * wide(y)];
  });
  for (let i = 0; i < N; i++) {
    const [a, b] = [ring(i / N), ring((i + 1) / N)];
    for (let j = 0; j < SIDES; j++) face([a[j], b[j], b[j + 1], a[j + 1]], [[-1, 0], [-1, 0], [-1, 0], [-1, 0]]);
  }
  // The blade: a long hook of it, thick along its back and drawn out to nothing at the edge, with a barb behind the haft.
  const curve = (s: number, p: number[][]) => {
    const u = 1 - s;
    return [0, 1].map((k) => u * u * u * p[0][k] + 3 * u * u * s * p[1][k] + 3 * u * s * s * p[2][k] + s * s * s * p[3][k]);
  };
  const BACK = [[0.06, 1.0], [-0.2, 1.17], [-0.56, 1.1], [-0.76, 0.64]];
  const EDGE = [[0.06, 0.86], [-0.16, 0.95], [-0.42, 0.93], [-0.76, 0.64]];
  const M = 34;
  const row = (s: number) => {
    const [bx, by] = curve(s, BACK);
    const [ex, ey] = curve(s, EDGE);
    const thick = 0.016 * (1 - s) + 0.0008;
    const [rx, ry] = [bx + (ex - bx) * 0.3, by + (ey - by) * 0.3];
    return { b: [bx, by, 0], f: [rx, ry, thick], k: [rx, ry, -thick], e: [ex, ey, 0] };
  };
  for (let i = 0; i < M; i++) {
    const [s0, s1] = [i / M, (i + 1) / M];
    const [a, b] = [row(s0), row(s1)];
    face([a.b, a.f, b.f, b.b], [[s0, 0], [s0, 0.3], [s1, 0.3], [s1, 0]]);
    face([a.f, a.e, b.e, b.f], [[s0, 0.3], [s0, 1], [s1, 1], [s1, 0.3]]);
    face([a.b, b.b, b.k, a.k], [[s0, 0], [s1, 0], [s1, 0.3], [s0, 0.3]]);
    face([a.k, b.k, b.e, a.e], [[s0, 0.3], [s1, 0.3], [s1, 1], [s0, 1]]);
  }
  const barb = [[0.05, 1.0, 0], [0.05, 0.9, 0], [0.17, 0.985, 0]];
  for (const z of [0.012, -0.012]) face([[...barb[0]], [...barb[1]], [...barb[2]]].map((q, i) => (i < 2 ? [q[0], q[1], z] : q)), [[0, 0], [0, 0], [0, 0.9]]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nm, 3));
  g.setAttribute('aAt', new THREE.Float32BufferAttribute(how, 2));
  g.setIndex(idx);
  return g;
})();

/** It, black against what's behind it, its edge alight; and it again, upside down in the water. */
function tollscythe(): Look {
  const g = new THREE.Group();
  const own = { uT: { value: 0 }, uA: { value: 1 }, uK: { value: 0 }, uSea: { value: 0 }, uC: { value: new THREE.Color() }, uWet: { value: 0 } };
  const made = [0, 1].map((under) => {
    const mat = new THREE.ShaderMaterial({
      fog: false,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: !under,
      uniforms: { ...own, uUnder: { value: under } },
      vertexShader: `
attribute vec2 aAt;
uniform float uSea, uUnder, uT;
varying vec2 vAt;
varying vec3 vN2, vW, vP;
void main() {
  vAt = aAt;
  vP = position;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vN2 = normalize(mat3(modelMatrix) * normal);
  vW = w.xyz;
  if (uUnder > 0.5) {
    float deep = w.y - uSea;
    w.y = uSea - deep;
    w.xz += vec2(sin(deep * 1.3 + uT * 2.1), cos(deep * 1.7 - uT * 1.7)) * min(1.0, deep * 0.05) * 0.5;
  }
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
      fragmentShader: `
varying vec2 vAt;
varying vec3 vN2, vW, vP;
uniform float uT, uA, uK, uSea, uUnder, uWet;
uniform vec3 uC;
${NOISE}
void main() {
  if (vW.y < uSea) discard;
  vec3 n = normalize(vN2), v = normalize(cameraPosition - vW);
  if (dot(n, v) < 0.0) n = -n;
  float rim = pow(1.0 - max(0.0, dot(n, v)), 2.2);
  float blade = step(0.0, vAt.x);
  vec3 c = vec3(0.022, 0.01, 0.018) + vec3(0.05, 0.035, 0.05) * max(0.0, n.y);
  // The red it stands in, round every side of it that's turned away.
  c += vec3(0.95, 0.13, 0.08) * rim * (0.55 - 0.2 * blade);
  // Fine lines beaten into the blade, along it, and its edge ground bright.
  float grain = noise(vec2(vAt.x * 60.0, vAt.y * 9.0), 4096.0);
  float cloud = noise(vec2(vAt.x * 13.0, vAt.y * 3.0 + 7.0), 4096.0);
  float ground1 = smoothstep(0.66 + 0.1 * cloud, 0.74 + 0.1 * cloud, vAt.y);
  c += blade * mix(vec3(0.06, 0.05, 0.075) * (0.4 + 0.9 * grain), uC * (0.42 + 0.4 * grain), ground1);
  float edge = smoothstep(0.93, 0.965, vAt.y) * blade;
  c += (uC * 0.7 + 0.3) * edge * (0.7 + 1.3 * uK);
  c += uC * blade * smoothstep(0.55, 1.0, vAt.y) * uK * 0.45;
  // And the names of whoever it's had, up the haft: small, and lit from in it.
  float row = vP.y * 150.0;
  float seen = 1.0 - smoothstep(0.25, 0.6, fwidth(row)); // (left out where they'd be too small to read as anything)
  float mark = step(0.55, noise(vec2(floor(row), floor(atan(vP.z, vP.x) * 3.0) + 20.0), 4096.0)) * step(0.4, fract(row)) * seen;
  c += uC * (1.0 - blade) * mark * (0.1 + 0.5 * uK) * step(0.12, vP.y);
  // Water, running down it.
  float run = smoothstep(0.62, 0.8, noise(vec2(vP.x * 90.0 + vP.z * 70.0, vP.y * 9.0 + uT * 3.0), 4096.0)) * uWet;
  c += vec3(1.0, 0.35, 0.28) * run * 0.6;
  float a = uA;
  if (uUnder > 0.5) {
    float deep = vW.y - uSea;
    a *= 0.42 * exp(-deep * 0.03) * (0.7 + 0.3 * sin(deep * 2.0 + uT * 3.0));
  }
  gl_FragColor = vec4(c, a);
}`,
    });
    const m = new THREE.Mesh(SCYTHE, mat);
    m.frustumCulled = false;
    m.matrixAutoUpdate = false;
    m.renderOrder = under ? -7 : -4;
    g.add(m);
    return m;
  });
  return {
    obj: g,
    pose(pr, t) {
      g.visible = pr.a > 0.01;
      v2.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z);
      if (v2.lengthSq() < 1e-6) v2.set(0, 1, 0);
      v2.normalize();
      // (The blade's the model's -x: turned the way it's going.)
      v1.set(-pr.nx, -pr.ny, -pr.nz);
      v1.addScaledVector(v2, -v1.dot(v2)).normalize();
      v3.crossVectors(v1, v2);
      m4.makeBasis(v1, v2, v3).scale(v3.setScalar(pr.r)).setPosition(pr.x, pr.y, pr.z);
      for (const m of made) {
        m.matrix.copy(m4);
        m.matrixWorldNeedsUpdate = true;
      }
      own.uT.value = t;
      own.uA.value = pr.a;
      own.uK.value = pr.k;
      own.uSea.value = pr.h;
      own.uWet.value = pr.m;
      screen(own.uC, pr.color);
    },
  };
}
