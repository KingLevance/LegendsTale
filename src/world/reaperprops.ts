// The one that comes up out of the black sea for Quiet Harvest (quietharvest.ts): a hood and what's in it, the robe under it, and its
// sleeves. (Its hands are props21.ts's, its scythe props34.ts's.) See cutaway.ts for what the numbers mean. (These shaders write the
// screen's own colours.)

import * as THREE from 'three';
import type { PropKind } from './cutaway';
import { NOISE } from './noise';
import type { Look } from './props2';
import { LAID, screen } from './props7';

export const lookForReaper = (kind: PropKind): Look | null => (kind === 'reaper' ? reaper() : kind === 'reapersleeve' ? sleeve() : null);

const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const v3 = new THREE.Vector3();
const m4 = new THREE.Matrix4();

const hash = (i: number, k = 0) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const sm = (a: number, b: number, x: number) => {
  const k = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const bump = (x: number, y: number, rx: number, ry: number) => Math.exp(-((x / rx) ** 2) - (y / ry) ** 2);
const made = (at: number[], how: number[], idx: number[]) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('aHow', new THREE.Float32BufferAttribute(how, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
/** The faces of a sheet of points, `m` + 1 rows of `n` + 1. */
const sheet = (n: number, m: number) => {
  const idx: number[] = [];
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const s = j * (n + 1) + i;
    idx.push(s, s + n + 1, s + 1, s + 1, s + n + 1, s + n + 2);
  }
  return idx;
};

/** Its robe, one unit tall and facing +z, from the neck to well under the water: how high, how broad, how deep in front and behind, and how
    far forward the middle of it is. (The hood's its own.) */
const ROWS: [number, number, number, number, number][] = [
  [0.82, 0.03, 0.03, 0.03, 0],
  [0.8, 0.075, 0.06, 0.07, -0.004],
  [0.775, 0.122, 0.085, 0.1, -0.008],
  [0.745, 0.168, 0.096, 0.112, -0.01],
  [0.705, 0.206, 0.1, 0.118, -0.012],
  [0.65, 0.22, 0.104, 0.122, -0.01],
  [0.56, 0.212, 0.108, 0.13, -0.006],
  [0.44, 0.215, 0.122, 0.146, 0],
  [0.3, 0.252, 0.16, 0.18, 0],
  [0.14, 0.33, 0.23, 0.25, 0],
  [0, 0.43, 0.31, 0.33, 0],
  [-0.2, 0.58, 0.44, 0.44, 0],
];
/** What it is `s` of the way down them, on one curve through all of them: there's no step from any to the next. */
const rowAt = (s: number, q: number) => {
  const f = s * (ROWS.length - 1);
  const i = Math.min(ROWS.length - 2, Math.floor(f));
  const k = f - i;
  const of = (j: number) => ROWS[Math.max(0, Math.min(ROWS.length - 1, j))][q];
  const [p0, p1, p2, p3] = [of(i - 1), of(i), of(i + 1), of(i + 2)];
  return 0.5 * (2 * p1 + (p2 - p0) * k + (2 * p0 - 5 * p1 + 4 * p2 - p3) * k * k + (3 * p1 - p0 - 3 * p2 + p3) * k * k * k);
};
const ROBE = (() => {
  const at: number[] = [];
  const how: number[] = []; // how far into the hood it is; how deep in a fold
  const [N, M] = [132, 84];
  for (let j = 0; j <= M; j++) {
    const s = j / M;
    const [y, w, front, back, mid] = [0, 1, 2, 3, 4].map((q) => rowAt(s, q));
    for (let i = 0; i <= N; i++) {
      const u = (i / N) * Math.PI * 2 + Math.PI; // (0: right in front. Sewn up at the back.)
      const c = Math.cos(u);
      // Folds: more of them, and deeper, the further down it hangs.
      const deep = 0.02 + 0.18 * sm(0.74, 0.1, y);
      const fold = 0.55 * Math.sin(u * 13 + 1.5 * Math.sin(y * 9)) + 0.45 * Math.sin(u * 29 + y * 14 + 2 * Math.sin(u * 3));
      const out = 1 + deep * fold;
      at.push(Math.sin(u) * w * out, y, mid + (c > 0 ? c * front : c * back) * out);
      how.push(0, fold);
    }
  }
  return made(at, how, sheet(N, M));
})();

/** Its hood: one sheet of cloth, from right at the back of the inside of it, forward to the lip, rolled over that, and back round the
    outside to a point. Every loop of it's the same shape, come to a soft peak at the top. */
const HOOD = (() => {
  const at: number[] = [];
  const how: number[] = [];
  const [N, M] = [96, 72];
  for (let j = 0; j <= M; j++) {
    const s = j / M;
    // Where along it: how big a loop, how far back (0 at the lip, 1 right at the back), and how far inside.
    let [size, back, inside] = [0, 0, 0];
    if (s < 0.3) {
      const k = s / 0.3;
      back = 0.62 * (1 - k);
      size = 0.88 * Math.pow(Math.max(0, 1 - Math.pow(1 - k, 2.6)), 0.5);
      inside = 0.35 + 0.65 * sm(0, 0.3, back);
    } else if (s < 0.42) {
      // (Over the lip, and it's thick.)
      const a = ((s - 0.3) / 0.12) * Math.PI;
      size = 0.94 - 0.06 * Math.cos(a);
      back = -0.055 * Math.sin(a);
      inside = 0.35 * (1 - sm(0.1, 0.62, (s - 0.3) / 0.12));
    } else {
      const k = (s - 0.42) / 0.58;
      back = k;
      size = Math.pow(Math.max(0, 1 - Math.pow(k, 2.5)), 0.5) * (1 + 0.05 * Math.sin(Math.PI * Math.min(1, k * 1.6)));
    }
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2 - Math.PI; // (0: the top. Sewn up underneath.)
      const [c, n] = [Math.cos(a), Math.sin(a)];
      // The way it hangs: gathered along the top, and in slow folds down from there; fewer, close to the lip.
      const fold = 0.6 * Math.sin(a * 5 + back * 7) + 0.4 * Math.sin(a * 9 - back * 11);
      const r = size * (1 + 0.022 * fold * sm(0.02, 0.4, back) * (1 - inside));
      const peak = 0.03 * Math.exp(-((a / 0.5) ** 2)) * size;
      const x = 0.134 * n * (1 - 0.17 * c - 0.05 * Math.cos(2 * a)) * r;
      const y = 0.885 + 0.022 * back + (c > 0 ? 0.122 : 0.15) * c * r + peak;
      // (The top of it's further forward than the foot of it, and it comes to its point low down behind.)
      const z = 0.092 + 0.05 * c * (1 - Math.min(1, back * 1.4)) - 0.235 * back;
      at.push(x, y, z);
      how.push(inside, fold * 0.7);
    }
  }
  return made(at, how, sheet(N, M));
})();

/** What's in it: a skull, out of one ball pushed about. In a face's own lights: `x` a cheek to a cheek, `y` chin to crown, both -1 to 1. */
const EYE = { x: 0.41, y: 0.03 };
const HEAD = { y: 0.893, z: 0.014, w: 0.097, h: 0.112, d: 0.1 };
const SKULL = (() => {
  const at: number[] = [];
  const how: number[] = []; // how far in a hollow it is; how much it's jaw
  const face: number[] = [];
  const [N, M] = [120, 96];
  for (let j = 0; j <= M; j++) {
    const lat = Math.PI * (0.5 - j / M);
    for (let i = 0; i <= N; i++) {
      const lon = (i / N) * Math.PI * 2 + Math.PI; // (0: right in front.)
      const [X, Y, Z] = [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
      const front = sm(0.05, 0.5, Z);
      const m = Math.abs(X);
      // Broad over the ears, in at the temples, and a long jaw.
      const low = sm(0.05, -0.8, Y);
      let x = X * (1.04 - 0.36 * low - 0.1 * bump(m - 0.9, Y - 0.12, 0.4, 0.2));
      let y = Y * (Y < 0 ? 1.12 : 1);
      let z = Z * (1 - 0.1 * low * (Z < 0 ? 4 : 0)) + 0.1 * low * front;
      // The flat of a face; a brow over the eyes; cheekbones; the teeth, standing out; a chin.
      z -= front * 0.1 * bump(X, Y + 0.05, 0.7, 0.5);
      z += front * 0.15 * bump(m - 0.36, Y - 0.2 - 0.32 * (m - 0.3), 0.3, 0.09);
      z += front * 0.13 * bump(m - 0.62, Y + 0.24, 0.17, 0.11);
      x += Math.sign(X) * front * 0.06 * bump(m - 0.66, Y + 0.24, 0.16, 0.1);
      z += front * 0.11 * bump(X, Y + 0.6, 0.4, 0.16);
      z += front * 0.1 * bump(X, Y + 0.93, 0.26, 0.12);
      // And what's not there: the eyes, tipped down toward the nose; the nose; under the cheeks.
      const [ex, ey] = [m - EYE.x, Y - EYE.y];
      const [tx, ty] = [ex * 0.94 + ey * 0.34, ey * 0.94 - ex * 0.34];
      // (Cut off flat along the top, under the brow.)
      const eye = 1 - sm(0.6, 1.15, Math.hypot(tx / 0.28, ty / (ty > 0 ? 0.15 : 0.24)));
      const wide = 0.13 * Math.max(0, Math.min(1, (-0.06 - Y) / 0.26));
      const nose = (1 - sm(wide * 0.6, wide + 0.05, m)) * sm(-0.4, -0.33, Y) * sm(-0.06, -0.14, Y);
      const cheek = bump(m - 0.6, Y + 0.55, 0.16, 0.17);
      const slit = bump(0, Y + 0.6, 1, 0.022) * (1 - sm(0.34, 0.5, m));
      z -= front * (0.45 * eye + 0.26 * nose + 0.24 * cheek + 0.05 * slit);
      const ow = front * Math.max(eye, nose, 0.6 * cheek, slit);
      at.push(x * HEAD.w, HEAD.y + y * HEAD.h, HEAD.z + z * HEAD.d);
      how.push(ow, sm(-0.585, -0.615, Y) * sm(-0.35, 0.1, Z));
      face.push(X, Y, Z);
    }
  }
  const g = made(at, how, sheet(N, M));
  g.setAttribute('aFace', new THREE.Float32BufferAttribute(face, 3));
  return g;
})();

/* (All of it's laid on the way light is, dark as it is: that's what puts it into the glow (see post.ts), to stand in front of the black
   sun there too. Left out, the sun's own glow comes straight through it.) */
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
  float near = exp(-length((vP - vec3(0.0, 0.88, 0.1)) * vec3(1.0, 0.75, 1.0)) * 9.0) * (1.0 - vHow.x);
  c += uC * near * uK * 0.42 * (0.25 + 0.75 * max(0.0, vHow.y));
  c = mix(c, vec3(0.004, 0.002, 0.006), smoothstep(0.05, 0.75, vHow.x));
  // The sea, running off it.
  float run = smoothstep(0.66, 0.84, noise(vec2(vP.x * 70.0 + vP.z * 58.0, vP.y * 7.0 + uT * 3.2), 4096.0)) * uWet * (1.0 - vHow.x);
  c += vec3(1.0, 0.3, 0.22) * run * 0.32;
  float a = uA;
  if (uUnder > 0.5) {
    float deep = vW.y - uSea;
    a *= 0.4 * exp(-deep * 0.045) * (0.7 + 0.3 * sin(deep * 2.0 + uT * 3.0));
  }
  gl_FragColor = vec4(c * a, a);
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
  const uJaw = { value: 0 };
  const cloth: THREE.Mesh[] = [0, 1].flatMap((under) => {
    const mat = new THREE.ShaderMaterial({
      ...LAID,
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
    return [ROBE, HOOD].map((of) => {
      const m = new THREE.Mesh(of, mat);
      m.renderOrder = under ? -7 : -5;
      return m;
    });
  });
  // What there is in the hood.
  const skull = new THREE.Mesh(
    SKULL,
    new THREE.ShaderMaterial({
      ...LAID,
      side: THREE.FrontSide,
      depthWrite: true,
      uniforms: { ...own, uJaw },
      vertexShader: `
attribute vec2 aHow;
attribute vec3 aFace;
uniform float uJaw;
varying vec3 vN2, vW, vF;
varying vec2 vHow;
${BEND}
void main() {
  vHow = aHow;
  vF = aFace;
  vec3 p = position;
  // (Its jaw's hung from under the ears.)
  float a = uJaw * 0.42 * aHow.y;
  const vec2 hinge = vec2(${(0.893 - 0.03).toFixed(3)}, 0.0);
  vec2 q = p.yz - hinge;
  p.yz = hinge + vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
  vec4 w = modelMatrix * vec4(bent(p), 1.0);
  vW = w.xyz;
  vN2 = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
      fragmentShader: `
varying vec3 vN2, vW, vF;
varying vec2 vHow;
uniform float uT, uA, uK, uSea, uHome;
uniform vec3 uC;
${NOISE}
void main() {
  if (vW.y < uSea) discard;
  vec3 n = normalize(vN2), v = normalize(cameraPosition - vW);
  float worn = noise(vF.xy * 5.0 + 9.0, 4096.0) * 0.6 + noise(vF.xy * 17.0 + 3.0, 4096.0) * 0.4;
  float up = 0.5 + 0.5 * n.y, facing = max(0.0, dot(n, v));
  // Bone, lit from in front and a little over it, and gone dark in every hollow of it, and back under the hood.
  float lit = (0.16 + 0.5 * facing * facing + 0.34 * up * facing) * (0.72 + 0.4 * worn);
  lit *= 1.0 - 0.97 * smoothstep(0.12, 0.7, vHow.x);
  lit *= mix(0.12, 1.0, smoothstep(-0.05, 0.75, vF.z)) * (1.0 - 0.94 * smoothstep(0.22, 0.68, vF.y));
  // The teeth.
  float row = (1.0 - smoothstep(0.32, 0.42, abs(vF.x))) * smoothstep(-0.79, -0.76, vF.y) * (1.0 - smoothstep(-0.46, -0.43, vF.y));
  float each1 = abs(fract(vF.x * 10.0) - 0.5) * 2.0;
  lit *= 1.0 - row * 0.75 * smoothstep(0.6, 0.95, each1);
  // (A crack or two in it.)
  float crack = 1.0 - smoothstep(0.0, 0.016, abs(vF.x - 0.3 - 0.11 * sin(vF.y * 13.0) - 0.05 * sin(vF.y * 37.0)));
  lit *= 1.0 - 0.7 * crack * smoothstep(0.3, 0.42, vF.y) * step(0.0, vF.z);
  vec3 c = mix(vec3(0.95, 0.88, 0.8), uC, 0.35) * lit * (0.3 + 0.62 * uK);
  c += mix(vec3(1.0, 0.16, 0.09), uC * 0.5, uHome) * pow(1.0 - facing, 3.0) * 0.35 * (1.0 - vHow.x);
  // What's lit in the eyes, on the bone about them.
  float near1 = length((vec2(abs(vF.x), vF.y) - vec2(${EYE.x.toFixed(2)}, ${EYE.y.toFixed(2)})) / vec2(1.0, 0.9));
  c += uC * uK * step(0.0, vF.z) * (0.42 * exp(-near1 * near1 * 26.0) + 0.1 * exp(-near1 * 4.0));
  gl_FragColor = vec4(c * uA, uA);
}`,
    }),
  );
  skull.renderOrder = -4.9;
  // Two lights, a long way in.
  const eyes = new THREE.Mesh(
    new THREE.PlaneGeometry(0.17, 0.1),
    new THREE.ShaderMaterial({
      fog: false,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: own,
      vertexShader: `
varying vec2 vQ;
varying float vSeen;
${BEND}
void main() {
  vQ = position.xy;
  vec3 p = position + vec3(0.0, ${(HEAD.y + EYE.y * HEAD.h).toFixed(4)}, ${(HEAD.z + 0.056).toFixed(4)});
  vec4 w = modelMatrix * vec4(bent(p), 1.0);
  // (From behind there's a hood in the way.)
  vSeen = smoothstep(0.15, 0.4, dot(normalize(mat3(modelMatrix) * vec3(0.0, 0.0, 1.0)), normalize(cameraPosition - w.xyz)));
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
      fragmentShader: `
varying vec2 vQ;
varying float vSeen;
uniform float uT, uA, uK;
uniform vec3 uC;
void main() {
  vec2 p = vec2(abs(vQ.x) - ${(EYE.x * HEAD.w).toFixed(4)}, vQ.y);
  float d = length(p * vec2(1.0, 1.15));
  float burn = 0.9 + 0.1 * sin(uT * 23.0);
  float out1 = 1.0 - smoothstep(0.02, 0.05, d);
  vec3 c = uC * (exp(-d * 150.0) * 1.1 + 0.25 * exp(-d * 60.0) * out1) + vec3(1.0) * (1.0 - smoothstep(0.0025, 0.0065, d));
  gl_FragColor = vec4(c * uK * uA * burn * vSeen, 1.0);
}`,
    }),
  );
  eyes.renderOrder = -4.8;
  const all = [...cloth, skull, eyes];
  for (const m of all) {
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
      for (const m of all) {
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
      uJaw.value = pr.tx;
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
        ...LAID,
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

