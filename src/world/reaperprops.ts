// The one that comes up out of the black sea for Quiet Harvest (quietharvest.ts): a hood and what's in it, the robe under it, and its
// sleeves. (Its hands are props21.ts's, its scythe props34.ts's.) See cutaway.ts for what the numbers mean. (These shaders write the
// screen's own colours.)

import * as THREE from 'three';
import type { PropKind } from './cutaway';
import { NOISE } from './noise';
import type { Look } from './props2';
import { screen } from './props7';

export const lookForReaper = (kind: PropKind): Look | null => (kind === 'reaper' ? reaper() : kind === 'reapersleeve' ? sleeve() : null);

const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const v3 = new THREE.Vector3();
const m4 = new THREE.Matrix4();

const hash = (i: number, k = 0) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** It, one unit tall and facing +z, from the point of its hood to well under the water: how high, how broad, how deep in front and behind,
    and how far forward the middle of it is. */
const ROWS: [number, number, number, number, number][] = [
  [1.0, 0.004, 0.004, 0.012, -0.035],
  [0.985, 0.024, 0.03, 0.03, -0.018],
  [0.955, 0.055, 0.066, 0.06, -0.004],
  [0.915, 0.078, 0.092, 0.085, 0],
  [0.87, 0.086, 0.1, 0.092, 0],
  [0.825, 0.08, 0.088, 0.088, -0.004],
  [0.79, 0.075, 0.064, 0.08, -0.008],
  [0.765, 0.1, 0.066, 0.088, -0.01],
  [0.74, 0.16, 0.074, 0.098, -0.012],
  [0.71, 0.205, 0.082, 0.106, -0.012],
  [0.66, 0.218, 0.094, 0.116, -0.01],
  [0.58, 0.205, 0.1, 0.124, -0.006],
  [0.46, 0.205, 0.116, 0.14, 0],
  [0.3, 0.25, 0.16, 0.18, 0],
  [0.14, 0.33, 0.23, 0.25, 0],
  [0, 0.43, 0.31, 0.33, 0],
  [-0.2, 0.58, 0.44, 0.44, 0],
];
const ROBE = (() => {
  const at: number[] = [];
  const how: number[] = []; // how far into the hood it is; how deep in a fold
  const idx: number[] = [];
  const N = 132;
  const M = 84;
  const sm = (a: number, b: number, x: number) => {
    const k = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return k * k * (3 - 2 * k);
  };
  for (let j = 0; j <= M; j++) {
    // (Closer together up at the hood.)
    const s = Math.pow(j / M, 1.35);
    const y = 1.0 - 1.2 * s;
    let r = 0;
    while (r < ROWS.length - 2 && y < ROWS[r + 1][0]) r++;
    const [a, b] = [ROWS[r], ROWS[r + 1]];
    const k = sm(0, 1, (a[0] - y) / (a[0] - b[0]));
    const mix = (q: number) => a[q] + (b[q] - a[q]) * k;
    const [w, front, back, mid] = [mix(1), mix(2), mix(3), mix(4)];
    for (let i = 0; i <= N; i++) {
      const u = (i / N) * Math.PI * 2; // (0: right in front)
      const c = Math.cos(u);
      const s1 = Math.sin(u);
      // Folds: more of them, and deeper, the further down it hangs.
      const deep = 0.03 + 0.17 * sm(0.72, 0.1, y);
      const fold = 0.55 * Math.sin(u * 13 + 1.5 * Math.sin(y * 9)) + 0.45 * Math.sin(u * 29 + y * 14 + 2 * Math.sin(u * 3));
      const out = 1 + deep * fold * (y > 0.77 ? 0.25 : 1);
      let x = s1 * w * out;
      let z = mid + (c > 0 ? c * front : c * back) * out;
      // The hood's open in front, and there's nothing in there.
      const open = Math.abs(u > Math.PI ? u - Math.PI * 2 : u);
      const hole = (1 - sm(0.62, 0.86, open)) * sm(0.8, 0.826, y) * (1 - sm(0.93, 0.95, y));
      z -= hole * 0.105;
      x *= 1 - 0.12 * hole;
      // (And its lip stands out round that.)
      const lip = sm(0.6, 0.85, open) * (1 - sm(0.95, 1.35, open)) * sm(0.79, 0.83, y) * (1 - sm(0.94, 0.965, y));
      z += lip * 0.018;
      at.push(x, y, z);
      how.push(hole, fold);
    }
  }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
    const s = j * (N + 1) + i;
    idx.push(s, s + N + 1, s + 1, s + 1, s + N + 1, s + N + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('aHow', new THREE.Float32BufferAttribute(how, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
})();

/** How it's bent over by `uBow` (quietharvest.ts has the same sum), and what the wind does with the bottom of it. */
const BEND = `
uniform float uBow, uT;
vec3 bent(vec3 p) {
  float q = pow(max(0.0, p.y - 0.2), 1.4);
  p.z += uBow * q;
  p.y -= 0.42 * uBow * uBow * q;
  float low = 1.0 - smoothstep(0.1, 0.7, p.y);
  p.x += low * 0.012 * sin(p.y * 17.0 + uT * 1.6 + p.z * 9.0);
  p.z += low * 0.012 * sin(p.y * 13.0 - uT * 1.9 + p.x * 11.0);
  return p;
}`;
const CLOTH = `
varying vec3 vN2, vW, vP;
varying vec2 vHow;
uniform float uT, uA, uK, uSea, uUnder, uWet, uHome;
uniform vec3 uC;
${NOISE}
void main() {
  if (vW.y < uSea) discard;
  vec3 n = normalize(vN2), v = normalize(cameraPosition - vW);
  if (dot(n, v) < 0.0) n = -n;
  float rim = pow(1.0 - max(0.0, dot(n, v)), 2.6);
  float weave = noise(vec2(vP.x * 60.0 + vP.z * 40.0, vP.y * 90.0), 4096.0);
  vec3 c = vec3(0.03, 0.012, 0.022) * (0.7 + 0.6 * weave) + vec3(0.07, 0.035, 0.05) * max(0.0, n.y) + vec3(0.035, 0.008, 0.014) * max(0.0, vHow.y);
  // The red it's come up into, round every side of it that's turned away.
  c += mix(vec3(1.0, 0.14, 0.08) * 0.8, uC * 0.55, uHome) * rim * (0.6 + 0.4 * weave);
  // What's lit in the hood, on the lip of it and down its front.
  float near = exp(-length((vP - vec3(0.0, 0.86, 0.1)) * vec3(1.0, 0.75, 1.0)) * 9.0) * (1.0 - vHow.x);
  c += uC * near * uK * 0.42 * (0.25 + 0.75 * max(0.0, vHow.y));
  c = mix(c, vec3(0.004, 0.002, 0.006), smoothstep(0.1, 0.6, vHow.x));
  // The sea, running off it.
  float run = smoothstep(0.66, 0.84, noise(vec2(vP.x * 70.0 + vP.z * 58.0, vP.y * 7.0 + uT * 3.2), 4096.0)) * uWet * (1.0 - vHow.x);
  c += vec3(1.0, 0.3, 0.22) * run * 0.32;
  float a = uA;
  if (uUnder > 0.5) {
    float deep = vW.y - uSea;
    a *= 0.4 * exp(-deep * 0.045) * (0.7 + 0.3 * sin(deep * 2.0 + uT * 3.0));
  }
  gl_FragColor = vec4(c, a);
}`;
const PLACE = `
  vW = w.xyz;
  if (uUnder > 0.5) {
    float deep = w.y - uSea;
    w.y = uSea - deep;
    w.xz += vec2(sin(deep * 1.3 + uT * 2.1), cos(deep * 1.7 - uT * 1.7)) * min(1.0, deep * 0.05) * 0.5;
  }
  gl_Position = projectionMatrix * viewMatrix * w;`;

const shared = () => ({ uT: { value: 0 }, uA: { value: 1 }, uK: { value: 0 }, uSea: { value: 0 }, uC: { value: new THREE.Color() }, uWet: { value: 0 }, uHome: { value: 0 } });

function reaper(): Look {
  const g = new THREE.Group();
  const own = { ...shared(), uBow: { value: 0 } };
  const made: THREE.Mesh[] = [0, 1].map((under) => {
    const mat = new THREE.ShaderMaterial({
      fog: false,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: !under,
      uniforms: { ...own, uUnder: { value: under } },
      vertexShader: `
attribute vec2 aHow;
uniform float uSea, uUnder;
varying vec3 vN2, vW, vP;
varying vec2 vHow;
${BEND}
void main() {
  vHow = aHow;
  vP = position;
  vec4 w = modelMatrix * vec4(bent(position), 1.0);
  vN2 = normalize(mat3(modelMatrix) * normal);
${PLACE}
}`,
      fragmentShader: CLOTH,
    });
    const m = new THREE.Mesh(ROBE, mat);
    m.renderOrder = under ? -7 : -5;
    return m;
  });
  // What there is in the hood: a face, of a kind.
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(0.118, 0.142, 8, 8),
    new THREE.ShaderMaterial({
      fog: false,
      transparent: true,
      depthWrite: false,
      uniforms: own,
      vertexShader: `
varying vec2 vUv;
${BEND}
void main() {
  vUv = (uv - 0.5) * 2.0;
  vec3 p = position + vec3(0.0, 0.868, 0.044 - 0.02 * vUv.x * vUv.x);
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(bent(p), 1.0);
}`,
      fragmentShader: `
varying vec2 vUv;
uniform float uT, uA, uK;
uniform vec3 uC;
${NOISE}
float egg(vec2 p, vec2 r) { return (length(p / r) - 1.0) * min(r.x, r.y); }
void main() {
  vec2 p = vUv;
  vec2 m = vec2(abs(p.x), p.y);
  // Its brow, its cheeks, and a long jaw.
  float d = min(egg(p - vec2(0.0, 0.3), vec2(0.62, 0.6)), egg(m - vec2(0.3, -0.12), vec2(0.24, 0.2)));
  float jaw = max(abs(p.x) - (0.36 + 0.12 * (p.y + 0.6)), abs(p.y + 0.5) - 0.4);
  d = min(d, jaw);
  float bone = 1.0 - smoothstep(-0.03, 0.03, d);
  vec2 s = m - vec2(0.29, 0.1);
  s = vec2(s.x * 0.95 + s.y * 0.3, s.y * 0.95 - s.x * 0.3);
  float eye = egg(s, vec2(0.2, 0.175));
  float nose = max(abs(p.x) - 0.09 * clamp((0.0 - p.y) * 4.0, 0.0, 1.0), abs(p.y + 0.16) - 0.12);
  float gaps = (1.0 - smoothstep(0.02, 0.05, abs(fract(p.x * 6.5) - 0.5) / 6.5 * 2.0)) * step(abs(p.y + 0.55), 0.16) * step(abs(p.x), 0.4);
  float bite = 1.0 - smoothstep(0.015, 0.04, abs(p.y + 0.55 + 0.05 * p.x * p.x));
  float hollow = max(max(1.0 - smoothstep(-0.02, 0.03, eye), 1.0 - smoothstep(-0.01, 0.02, nose)), max(gaps * 0.8, bite * step(abs(p.x), 0.42)));
  float worn = noise(p * 5.0 + 9.0, 4096.0);
  float lit = clamp(0.35 + 0.5 * (0.6 - length(p - vec2(0.0, 0.25))) + 0.25 * worn - 0.6 * smoothstep(0.1, 0.65, abs(p.x)), 0.0, 1.0);
  vec3 c = mix(vec3(0.20, 0.13, 0.17), uC, 0.45) * lit * bone * (1.0 - hollow) * (0.35 + 0.65 * uK);
  // Two lights a long way in.
  float at = length(s - vec2(-0.02, -0.01));
  float burn = 0.85 + 0.15 * sin(uT * 23.0 + p.x * 4.0);
  c += (uC * exp(-at * 9.0) * 1.5 + vec3(1.0) * (1.0 - smoothstep(0.03, 0.075, at))) * uK * burn;
  float a = max(bone, clamp(exp(-at * 7.0) * uK, 0.0, 1.0)) * uA;
  gl_FragColor = vec4(c, a);
}`,
    }),
  );
  face.renderOrder = -4.9;
  for (const m of [...made, face]) {
    m.frustumCulled = false;
    m.matrixAutoUpdate = false;
    g.add(m);
  }
  return {
    obj: g,
    pose(pr, t) {
      g.visible = pr.a > 0.01;
      v3.set(pr.nx, 0, pr.nz).normalize();
      v2.set(0, 1, 0);
      v1.crossVectors(v2, v3);
      m4.makeBasis(v1, v2, v3).scale(v1.setScalar(pr.r)).setPosition(pr.x, pr.y, pr.z);
      for (const m of [...made, face]) {
        m.matrix.copy(m4);
        m.matrixWorldNeedsUpdate = true;
      }
      own.uT.value = t;
      own.uA.value = pr.a;
      own.uK.value = pr.k;
      own.uSea.value = pr.h;
      own.uWet.value = pr.m;
      own.uBow.value = pr.ny;
      own.uHome.value = pr.ty;
      screen(own.uC, pr.color);
    },
  };
}

// ---- Its sleeves.
const ROUND = 26;
const ALONG = 22;
const ARM = (() => {
  const at: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= ALONG; j++) for (let i = 0; i <= ROUND; i++) at.push(i / ROUND, j / ALONG, hash(i % ROUND, 3));
  for (let j = 0; j < ALONG; j++) for (let i = 0; i < ROUND; i++) {
    const s = j * (ROUND + 1) + i;
    idx.push(s, s + 1, s + ROUND + 1, s + 1, s + ROUND + 2, s + ROUND + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(idx);
  return g;
})();

/** One of them: from the shoulder by way of the elbow to the wrist, narrow at the top and hanging open and torn at the end of it. */
function sleeve(): Look {
  const g = new THREE.Group();
  const own = { ...shared(), uP: { value: new THREE.Vector3() }, uQ: { value: new THREE.Vector3() }, uE: { value: new THREE.Vector3() }, uR: { value: 1 } };
  for (const under of [0, 1]) {
    const m = new THREE.Mesh(
      ARM,
      new THREE.ShaderMaterial({
        fog: false,
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: !under,
        uniforms: { ...own, uUnder: { value: under } },
        vertexShader: `
uniform vec3 uP, uQ, uE;
uniform float uR, uT, uSea, uUnder;
varying vec3 vN2, vW, vP;
varying vec2 vHow;
void main() {
  float a = position.x * 6.2831853, s = position.y;
  // (Through the elbow, near enough.)
  vec3 mid = uE * 2.0 - (uP + uQ) * 0.5;
  mid = mix((uP + uQ) * 0.5, mid, 0.85);
  vec3 at = mix(mix(uP, mid, s), mix(mid, uQ, s), s);
  vec3 way = normalize(mix(mid - uP, uQ - mid, s));
  vec3 side = normalize(cross(way, vec3(0.0, 1.0, 0.02)));
  vec3 top = cross(side, way);
  float wide = uR * mix(0.075, 0.072, s) * (1.0 + 0.55 * s * s);
  float fold = 0.5 * sin(a * 5.0 + s * 4.0) + 0.5 * sin(a * 11.0 - s * 7.0);
  vec3 n = side * cos(a) + top * sin(a);
  vec3 w3 = at + n * wide * (1.0 + 0.16 * fold * s);
  // It hangs: the under side of it, more and more, in torn strips.
  float under = max(0.0, -sin(a));
  w3.y -= uR * under * s * s * (0.17 + 0.09 * position.z) * (1.0 + 0.12 * sin(uT * 2.0 + a * 3.0));
  w3 -= way * uR * 0.05 * position.z * smoothstep(0.8, 1.0, s);
  vP = vec3(cos(a) * 0.09, s * 0.4 + 3.0, sin(a) * 0.09);
  vHow = vec2(0.0, fold);
  vN2 = normalize(n + vec3(0.0, 0.2 * fold, 0.0));
  vec4 w = vec4(w3, 1.0);
${PLACE}
}`,
        fragmentShader: CLOTH,
      }),
    );
    m.frustumCulled = false;
    m.renderOrder = under ? -7 : -5;
    g.add(m);
  }
  return {
    obj: g,
    pose(pr, t) {
      g.visible = pr.a > 0.01;
      own.uP.value.set(pr.x, pr.y, pr.z);
      own.uQ.value.set(pr.tx, pr.ty, pr.tz);
      own.uE.value.set(pr.nx, pr.ny, pr.nz);
      own.uHome.value = pr.h < -5000 ? 1 : 0; // (no sea)
      own.uR.value = pr.r;
      own.uT.value = t;
      own.uA.value = pr.a;
      own.uK.value = pr.k;
      own.uSea.value = pr.h;
      own.uWet.value = pr.m;
      screen(own.uC, pr.color);
    },
  };
}

