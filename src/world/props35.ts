// What some of the great spells are made of when one comes in on another (see duets.ts): lightning that's stopped (longsecond.ts), snow
// that's stars (starsnow.ts), a sun with a hand shut over it (blackhalo.ts), and a giant heaped up out of the field (moonpitch.ts).
// See cutaway.ts for what the numbers mean. (These shaders write the screen's own colours.)

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { PropKind } from './cutaway';
import { giantAt, type P3 } from './giantway';
import { NOISE } from './noise';
import type { Look } from './props2';
import { chance, LAID, screen, UP } from './props7';

export const lookFor35 = (kind: PropKind): Look | null => (kind === 'stillbolt' ? stillbolt() : kind === 'corona' ? corona() : kind === 'starflakes' ? starflakes() : kind === 'greatstar' ? greatstar() : kind === 'fieldgiant' ? fieldgiant() : null);

const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const v3 = new THREE.Vector3();
const m4 = new THREE.Matrix4();
const m5 = new THREE.Matrix4();
const q1 = new THREE.Quaternion();

// ---------------------------------------------------------------------------------------------------------------------
// Lightning, stopped.

/** Three of them, each one long (up y) and about one to either side: a crooked stem, and what's come off it. `aThin`: how near its point. */
const STILL = [0, 1, 2].map((which) => {
  const at: number[] = [];
  const nm: number[] = [];
  const idx: number[] = [];
  const SIDES = 5;
  const tube = (pts: number[][], wide: (k: number) => number) => {
    const s0 = at.length / 3;
    pts.forEach((p, i) => {
      const w = wide(i / (pts.length - 1));
      for (let j = 0; j < SIDES; j++) {
        const a = (j / SIDES) * Math.PI * 2;
        at.push(p[0] + Math.cos(a) * w, p[1], p[2] + Math.sin(a) * w);
        nm.push(Math.cos(a), 0, Math.sin(a));
      }
    });
    for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < SIDES; j++) {
      const [a, b] = [s0 + i * SIDES + j, s0 + i * SIDES + ((j + 1) % SIDES)];
      idx.push(a, a + SIDES, b, b, a + SIDES, b + SIDES);
    }
  };
  const N = 13;
  const stem = Array.from({ length: N + 1 }, (_, i) => {
    const k = i / N;
    const w = Math.sin(k * Math.PI) ** 0.6 * (i % N ? 1 : 0);
    return [(chance(i, 3 + which * 9) - 0.5) * 1.7 * w, k + (i % N ? (chance(i, 4 + which * 9) - 0.5) * 0.045 : 0), (chance(i, 5 + which * 9) - 0.5) * 1.7 * w];
  });
  tube(stem, (k) => 0.17 * (1 - k * 0.82) + 0.004);
  for (let f = 0; f < 6; f++) {
    // (Every fork goes on the way it's going, and out.)
    const from = 1 + Math.floor(chance(f, 11 + which) * (N - 4));
    const a = chance(f, 12 + which) * Math.PI * 2;
    const long = 0.09 + 0.15 * chance(f, 13 + which);
    const n = 5;
    tube(Array.from({ length: n + 1 }, (_, i) => {
      const k = i / n;
      const w = i ? 0.35 : 0;
      return [stem[from][0] + Math.cos(a) * k * 2.3 + (chance(i, 20 + f) - 0.5) * w, stem[from][1] + long * k, stem[from][2] + Math.sin(a) * k * 2.3 + (chance(i, 30 + f) - 0.5) * w];
    }), (k) => 0.085 * (1 - k) + 0.002);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nm, 3));
  g.setIndex(idx);
  return g;
});

/** A bolt that isn't going anywhere: you could walk round it. White in the middle, like ice with a light in it. */
function stillbolt(): Look {
  const g = new THREE.Group();
  const own = { uA: { value: 1 }, uK: { value: 0 }, uT: { value: 0 }, uC: { value: new THREE.Color() } };
  const made = [0, 1].map((halo) => {
    const mat = new THREE.ShaderMaterial({
      fog: false,
      transparent: true,
      depthWrite: !halo,
      side: halo ? THREE.BackSide : THREE.FrontSide,
      blending: halo ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { ...own, uHalo: { value: halo } },
      vertexShader: `
uniform float uHalo, uK;
varying vec3 vN2, vW;
varying float vY;
void main() {
  vec3 p = position + normal * uHalo * (0.16 + 0.12 * uK) * (1.0 - 0.7 * position.y);
  vY = position.y;
  vec4 w = modelMatrix * vec4(p, 1.0);
  vW = w.xyz;
  vN2 = normalize(mat3(modelMatrix) * (normal / vec3(dot(modelMatrix[0].xyz, modelMatrix[0].xyz), 1.0, dot(modelMatrix[2].xyz, modelMatrix[2].xyz))));
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
      fragmentShader: `
varying vec3 vN2, vW;
varying float vY;
uniform float uHalo, uK, uA, uT;
uniform vec3 uC;
void main() {
  float f = abs(dot(normalize(vN2), normalize(cameraPosition - vW)));
  if (uHalo > 0.5) {
    gl_FragColor = vec4(uC * pow(f, 1.6) * (0.35 + 0.5 * uK) * uA, 1.0);
    return;
  }
  // (Its point's the brightest of it. Lit, a gleam goes along it.)
  float gleam = uK * smoothstep(0.86, 1.0, sin(vY * 9.0 - uT * 7.0));
  vec3 c = mix(uC * 0.62, vec3(0.93, 0.98, 1.0), clamp(pow(f, 1.3) + 0.35 * vY + gleam + 0.4 * uK, 0.0, 1.0));
  gl_FragColor = vec4(c, uA);
}`,
    });
    const m = new THREE.Mesh(STILL[0], mat);
    m.frustumCulled = false;
    m.matrixAutoUpdate = false;
    m.renderOrder = halo ? 5 : 3;
    g.add(m);
    return m;
  });
  return {
    obj: g,
    pose(pr, t) {
      g.visible = pr.a > 0.01;
      if (!g.visible) return;
      v1.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z);
      const long = v1.length() || 0.01;
      q1.setFromUnitVectors(UP, v1.divideScalar(long));
      m4.makeRotationFromQuaternion(q1).multiply(m5.makeRotationY(pr.m * 2.4)).scale(v2.set(pr.r, long, pr.r)).setPosition(pr.x, pr.y, pr.z);
      for (const m of made) {
        m.geometry = STILL[Math.abs(Math.round(pr.m)) % 3];
        m.matrix.copy(m4);
        m.matrixWorldNeedsUpdate = true;
      }
      own.uA.value = pr.a;
      own.uK.value = pr.k;
      own.uT.value = t;
      screen(own.uC, pr.color);
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// The ring round a sun with something in front of it.

const HOOP = new THREE.TorusGeometry(1, 0.012, 8, 160);
function corona(): Look {
  const g = new THREE.Group();
  const own = { uT: { value: 0 }, uA: { value: 1 }, uH: { value: 1 }, uK: { value: 1 }, uDrawn: { value: 1 }, uGem: { value: 0 }, uC: { value: new THREE.Color() } };
  const HEAD = `
varying vec3 vP, vW;
uniform float uT, uA, uH, uK, uDrawn, uGem;
uniform vec3 uC;
${NOISE}
/** How much of it there is this way round (it's drawn from the foot of it, up both sides at once). */
float drawn(float a) { return 1.0 - smoothstep(uDrawn * 3.3 - 0.12, uDrawn * 3.3, abs(a)); }`;
  const VERT = `
varying vec3 vP, vW;
void main() { vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShaderMaterial({
    ...LAID,
    uniforms: own,
    vertexShader: VERT,
    fragmentShader: `${HEAD}
void main() {
  float d = length(vP.xy);
  if (d > 2.98) discard;
  float a = atan(vP.x, -vP.y);
  float here = drawn(a);
  // Long threads of light out from it, slowly moving, longest at two sides.
  float way = a * 9.0 + 60.0;
  float threads = noise(vec2(way, d * 1.2 - uT * 0.22), 4096.0) * 0.6 + noise(vec2(way * 3.7, d * 2.0 - uT * 0.4 + 7.0), 4096.0) * 0.4;
  float reach = 2.6 + 1.5 * abs(sin(a)) + 1.2 * noise(vec2(a * 1.5 + 30.0, uT * 0.15), 4096.0);
  float off = d - 1.0;
  float out1 = step(0.0, off) * exp(-off * (9.0 - reach)) * (0.35 + 0.75 * threads * threads);
  float line = exp(-off * off * 2600.0) * 1.3 + exp(-abs(off) * 34.0) * 0.55;
  // (Close in under the edge it's only a breath.)
  float gem = uGem * exp(-(a * a * 26.0 + off * off * 26.0)) * 2.2;
  vec3 c = (uC * out1 * 0.75 + mix(uC, vec3(1.0), 0.75) * line) * here + vec3(1.0, 0.97, 0.88) * gem;
  c *= uH * (1.0 - smoothstep(2.3, 2.95, d));
  float black = uK * (1.0 - smoothstep(0.985, 1.0, d));
  float edge = smoothstep(0.02, 0.2, abs(normalize(cameraPosition - vW).y * 0.0 + dot(normalize(cross(dFdx(vW), dFdy(vW))), normalize(cameraPosition - vW))));
  gl_FragColor = vec4(c * edge * uA, clamp(max(black * step(0.05, edge), max(c.r, c.g)), 0.0, 1.0) * uA * edge);
}`,
  }));
  const hoop = new THREE.Mesh(HOOP, new THREE.ShaderMaterial({
    fog: false,
    transparent: true,
    uniforms: own,
    vertexShader: VERT,
    fragmentShader: `${HEAD}
void main() {
  float a = atan(vP.x, -vP.y);
  float here = drawn(a) * uA * min(1.0, uH);
  if (here < 0.02) discard;
  gl_FragColor = vec4(mix(uC, vec3(1.0), 0.8), here);
}`,
  }));
  for (const m of [face, hoop]) {
    m.frustumCulled = false;
    m.renderOrder = 4;
    g.add(m);
  }
  return {
    obj: g,
    pose(pr, t) {
      g.visible = pr.a > 0.01;
      g.position.set(pr.x, pr.y, pr.z);
      // (Its foot stays its foot as it's laid down flat.)
      v3.set(pr.nx, pr.ny, pr.nz).normalize();
      v1.crossVectors(UP, v3);
      if (v1.lengthSq() < 1e-6) v1.set(1, 0, 0);
      v1.normalize();
      v2.crossVectors(v3, v1);
      g.quaternion.setFromRotationMatrix(m4.makeBasis(v1, v2, v3));
      g.scale.setScalar(pr.r);
      own.uT.value = t;
      own.uA.value = pr.a;
      own.uH.value = pr.h;
      own.uK.value = pr.k;
      own.uDrawn.value = pr.m;
      own.uGem.value = pr.ty - pr.y;
      screen(own.uC, pr.color);
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// Snow that isn't.

const FLAKES = 1500;
/** Flakes over a whole field, hung; each a star, once it's lit; let fall, all of them at once; and sent back up. */
function starflakes(): Look {
  const own = { uT: { value: 0 }, uA: { value: 1 }, uMid: { value: new THREE.Vector3() }, uR: { value: 1 }, uTall: { value: 1 }, uFell: { value: 0 }, uLit: { value: 0 }, uUp: { value: 0 }, uIn: { value: 0 }, uTo: { value: new THREE.Vector3() }, uFrom: { value: new THREE.Vector2() } };
  const mat = new THREE.ShaderMaterial({
    fog: false,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: own,
    vertexShader: `
attribute vec4 aAt;
uniform vec3 uMid, uTo;
uniform vec2 uFrom;
uniform float uT, uR, uTall, uFell, uLit, uUp, uIn;
varying vec2 vQ;
varying float vLit, vOwn, vA;
void main() {
  float own = aAt.w;
  float a = aAt.x * 6.2831853;
  float r = sqrt(aAt.y) * uR;
  vec3 p = uMid + vec3(cos(a) * r, 0.0, sin(a) * r);
  // (Lit one after another, going out from whoever saw it first.)
  float far = distance(p.xz, uFrom) / uR;
  vLit = smoothstep(0.0, 0.12, uLit * 1.9 - far - 0.15 * own);
  float h = aAt.z * uTall - uFell;
  float down = step(h, 0.0);
  vA = 1.0;
  if (uUp > 0.0) {
    // Back where they came from: some of them before the rest.
    float s = max(0.0, uUp - 0.35 * fract(own * 7.3));
    h = s * (16.0 + 30.0 * own) + 18.0 * s * s;
    vA = step(0.001, s) * (1.0 - smoothstep(60.0, 110.0, h));
    vLit = 1.0;
  } else {
    // (Gone, in the snow; but for a wink as it goes.)
    vA = 1.0 - smoothstep(0.0, 1.2, -h);
    h = max(h, -0.02 - 0.2 * down);
  }
  p.y += h;
  p.xz += vec2(sin(uFell * 0.7 + own * 40.0), cos(uFell * 0.6 + own * 70.0)) * 0.35;
  if (uIn > 0.0) {
    // (Round, and in: the nearest of them first.)
    float in1 = clamp(uIn * 1.6 - 0.6 * own, 0.0, 1.0);
    vec3 to = uTo;
    vec3 off = (p - to) * (1.0 - in1 * in1);
    float w = 3.4 * in1 * in1;
    off.xz = vec2(off.x * cos(w) - off.z * sin(w), off.x * sin(w) + off.z * cos(w));
    p = to + off;
    vA *= 1.0 - smoothstep(0.93, 1.0, in1);
  }
  vec4 mv = viewMatrix * vec4(p, 1.0);
  float z = -mv.z;
  float wink = 0.72 + 0.28 * sin(uT * (2.0 + 4.0 * own) + own * 50.0);
  float size = mix(0.035 + 0.05 * own * own + 0.0016 * z, (0.14 + 0.5 * own * own * own + 0.008 * z) * wink, vLit);
  mv.xy += position.xy * vec2(1.0, 1.0 + 2.5 * min(1.0, uUp * 2.0)) * size;
  vQ = position.xy;
  vOwn = own;
  vA *= smoothstep(0.5, 1.6, z);
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: `
varying vec2 vQ;
varying float vLit, vOwn, vA;
uniform float uA;
void main() {
  float r = length(vQ);
  if (r > 1.0) discard;
  float flake = 1.0 - smoothstep(0.35, 1.0, r);
  vec3 tint = vOwn < 0.4 ? vec3(1.0, 0.86, 0.55) : vOwn < 0.75 ? vec3(0.66, 0.84, 1.0) : vec3(1.0, 0.72, 0.86);
  float cross = exp(-abs(vQ.x) * 26.0) * (1.0 - abs(vQ.y)) + exp(-abs(vQ.y) * 26.0) * (1.0 - abs(vQ.x));
  float star = exp(-r * r * 60.0) * 1.5 + 0.55 * cross * (1.0 - r) + 0.22 * exp(-r * r * 9.0);
  vec3 c = mix(vec3(0.95, 0.98, 1.0) * flake * 0.8, mix(tint, vec3(1.0), clamp(star, 0.0, 1.0)) * star, vLit);
  gl_FragColor = vec4(c, mix(flake * 0.8, min(1.0, star) * 0.5, vLit)) * vA * uA;
}`,
  });
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const at = new Float32Array(FLAKES * 4);
  for (let i = 0, seed = 11; i < at.length; i++) at[i] = (seed = (seed * 16807) % 2147483647) / 2147483647;
  geo.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4));
  geo.instanceCount = FLAKES;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  return {
    obj: mesh,
    pose(pr, t) {
      mesh.visible = pr.a > 0.01;
      own.uT.value = t;
      own.uA.value = pr.a;
      own.uMid.value.set(pr.x, pr.y, pr.z);
      own.uFrom.value.set(pr.tx, pr.tz);
      own.uR.value = pr.r;
      own.uTall.value = pr.h;
      own.uFell.value = pr.k;
      own.uLit.value = pr.m;
      own.uUp.value = pr.nx;
      own.uIn.value = pr.ny;
      if (pr.ny > 0) own.uTo.value.set(pr.tx, pr.ty, pr.tz);
    },
  };
}

/** The one they make between them: points like a flake's, each a blade of light, and a white heart. */
function greatstar(): Look {
  const own = { uT: { value: 0 }, uA: { value: 1 }, uAt: { value: new THREE.Vector3() }, uR: { value: 1 }, uMade: { value: 1 }, uHot: { value: 0 }, uTurn: { value: 0 }, uBack: { value: new THREE.Vector3() }, uTail: { value: 0 } };
  const g = new THREE.Group();
  const shared = { fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: own } as const;
  const flat = new THREE.PlaneGeometry(2, 2);
  const star = new THREE.Mesh(
    flat,
    new THREE.ShaderMaterial({
      ...shared,
      vertexShader: `
uniform vec3 uAt;
uniform float uR;
varying vec2 vQ;
void main() {
  vQ = position.xy * 2.0;
  vec4 mv = viewMatrix * vec4(uAt, 1.0);
  mv.xy += vQ * uR;
  gl_Position = projectionMatrix * mv;
}`,
      fragmentShader: `
varying vec2 vQ;
uniform float uT, uA, uMade, uHot, uTurn;
vec2 turned(vec2 p, float a) { return vec2(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a)); }
// (A blade of it along x: long, and drawn in to nothing.)
float blade(vec2 p, float l, float w) {
  float s = clamp(1.0 - abs(p.x) / l, 0.0, 1.0);
  return smoothstep(1.0, 0.0, abs(p.y) / max(0.0005, w * s * s)) * step(0.001, s);
}
void main() {
  float r = length(vQ);
  float grow = uMade;
  vec2 p = turned(vQ, uTurn);
  float lines1 = 0.0, wide = 0.0;
  for (int i = 0; i < 3; i++) {
    vec2 q = turned(p, float(i) * 1.0471976);
    lines1 = max(lines1, blade(q, 1.35 * grow, 0.075 * grow));
    wide = max(wide, blade(q, 1.6 * grow, 0.2 * grow));
    // The barbs of a flake, off each point of it.
    float side = abs(q.x);
    vec2 b1 = turned(vec2(side - 0.42 * grow, abs(q.y)), -1.0471976);
    vec2 b2 = turned(vec2(side - 0.64 * grow, abs(q.y)), -1.0471976);
    lines1 = max(lines1, blade(b1, 0.24 * grow, 0.045 * grow) * step(0.0, b1.x) * 0.9);
    lines1 = max(lines1, blade(b2, 0.15 * grow, 0.035 * grow) * step(0.0, b2.x) * 0.9);
  }
  vec2 cr = turned(p, 0.5235988);
  for (int i = 0; i < 3; i++) lines1 = max(lines1, 0.55 * blade(turned(cr, float(i) * 1.0471976), 0.46 * grow, 0.07 * grow));
  // Its heart, and rings of light going out from it.
  float heart = exp(-pow(r / (0.085 * grow + 0.001), 2.0));
  float glow = exp(-r * 4.2 / max(0.05, grow)) * (0.4 + 0.25 * uHot) + 0.06 * exp(-r * 1.3);
  float ring = exp(-pow((r - 0.7 * grow) * 26.0, 2.0)) * 0.35 + exp(-pow((r - (0.3 + 0.9 * fract(uT * 0.7))) * 16.0, 2.0)) * 0.22 * (1.0 - fract(uT * 0.7));
  float a = atan(p.y, p.x);
  vec3 tint = mix(vec3(1.0, 0.82, 0.46), vec3(0.58, 0.8, 1.0), 0.5 + 0.5 * sin(a * 6.0 + r * 5.0 - uT * 2.0));
  tint = mix(tint, vec3(1.0, 0.66, 0.86), 0.35 * (0.5 + 0.5 * sin(a * 3.0 + uT * 1.3)));
  float edge = 1.0 - smoothstep(1.5, 1.95, r);
  vec3 c = tint * (glow + wide * 0.25 + ring * 0.8) + mix(tint, vec3(1.0), 0.75) * lines1 * 1.0 + vec3(1.0) * heart * 1.2;
  gl_FragColor = vec4(c * edge * uA, 1.0);
}`,
    }),
  );
  const tail = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 1, 1, 24),
    new THREE.ShaderMaterial({
      ...shared,
      vertexShader: `
uniform vec3 uAt, uBack;
uniform float uR, uTail;
varying vec2 vQ;
void main() {
  vQ = vec2(position.x, position.y + 0.5);
  vec3 a = (viewMatrix * vec4(uAt, 1.0)).xyz;
  vec3 way = mat3(viewMatrix) * (uBack - uAt) * uTail;
  vec3 at = a + way * vQ.y;
  vec3 side = normalize(cross(way + vec3(0.0001, 0.0, 0.0), at));
  at += side * vQ.x * uR * (0.75 - 0.55 * vQ.y);
  gl_Position = projectionMatrix * vec4(at, 1.0);
}`,
      fragmentShader: `
varying vec2 vQ;
uniform float uT, uA, uTail;
${NOISE}
void main() {
  float x = abs(vQ.x), y = vQ.y;
  float s = noise(vec2(vQ.x * 7.0 + 20.0, y * 2.2 + uT * 5.0), 4096.0);
  float body = pow(1.0 - x, 1.8) * pow(1.0 - y, 1.4);
  float core = exp(-x * x * 28.0) * pow(1.0 - y, 2.0);
  vec3 tint = mix(vec3(1.0, 0.82, 0.46), vec3(0.58, 0.8, 1.0), smoothstep(0.1, 0.9, x + 0.4 * y));
  gl_FragColor = vec4((tint * body * (0.35 + 1.0 * smoothstep(0.35, 0.8, s)) + vec3(1.0) * core * 0.9) * uA * step(0.01, uTail), 1.0);
}`,
    }),
  );
  for (const [i, m] of [tail, star].entries()) {
    m.frustumCulled = false;
    m.renderOrder = 7 + i;
    g.add(m);
  }
  return {
    obj: g,
    pose(pr, t) {
      g.visible = pr.a > 0.01;
      tail.visible = pr.nx > 0.01;
      own.uT.value = t;
      own.uA.value = pr.a;
      own.uAt.value.set(pr.x, pr.y, pr.z);
      own.uBack.value.set(pr.tx, pr.ty, pr.tz);
      own.uTail.value = pr.nx;
      own.uR.value = pr.r;
      own.uMade.value = pr.h;
      own.uHot.value = pr.k;
      own.uTurn.value = pr.m;
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// The giant.

/** A lump of rock, about one from its middle to its skin, all flat faces. */
const LUMP = (() => {
  const g = new THREE.IcosahedronGeometry(1, 1);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    v1.fromBufferAttribute(p, i);
    // (The same corner is moved the same way in every face it's in.)
    const k = (n: number) => { const s = Math.sin(v1.x * 12.9 + v1.y * 78.2 + v1.z * 37.7 + n) * 43758.5; return s - Math.floor(s); };
    const w = 0.74 + 0.42 * k(1);
    p.setXYZ(i, v1.x * w, v1.y * (0.74 + 0.42 * k(2)), v1.z * w);
  }
  g.computeVertexNormals();
  return g;
})();
/** A pine; a stretch of broken wall; each standing on y = 0, one tall. */
const PINE = (() => {
  const parts = [new THREE.CylinderGeometry(0.03, 0.05, 0.3, 5).translate(0, 0.15, 0), ...[0, 1, 2].map((i) => new THREE.ConeGeometry(0.27 - 0.06 * i, 0.42, 7).translate(0, 0.4 + 0.2 * i, 0))].map((g) => g.toNonIndexed());
  parts.forEach((g, i) => {
    g.computeVertexNormals();
    g.setAttribute('aPaint', new THREE.Float32BufferAttribute(Array.from({ length: g.getAttribute('position').count }, () => (i ? [0.17, 0.3, 0.16] : [0.3, 0.2, 0.13])).flat(), 3));
  });
  return mergeGeometries(parts)!;
})();
const WALL = (() => {
  const box = (w: number, h: number, d: number, x: number, y: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, 0);
  const parts = [box(1.7, 0.6, 0.34, 0, 0.3), box(0.34, 0.4, 0.34, -0.68, 0.8), box(0.34, 0.4, 0.34, -0.02, 0.8), box(0.34, 0.22, 0.34, 0.66, 0.7), box(1.8, 0.12, 0.42, 0, 0.06)].map((g) => g.toNonIndexed());
  parts.forEach((g) => {
    g.computeVertexNormals();
    g.setAttribute('aPaint', new THREE.Float32BufferAttribute(Array.from({ length: g.getAttribute('position').count }, () => [0.52, 0.49, 0.45]).flat(), 3));
  });
  return mergeGeometries(parts)!;
})();

type Bone = 'hips' | 'chest' | 'neck' | 'head' | 'armL' | 'armR' | 'foreL' | 'foreR' | 'handL' | 'handR' | 'thighL' | 'thighR' | 'shinL' | 'shinR' | 'footL' | 'footR';
interface Lump { bone: Bone; at: P3; size: P3; turn: number; moss: number }
const twoOf = (f: (w: number, s: 'L' | 'R') => Lump[]) => [...f(1, 'L'), ...f(-1, 'R')];
/** Every stone of it: which bone it's on, where on that (across, along, out in front; in its heights), and how big. */
const LUMPS: Lump[] = (() => {
  let n = 0;
  const r = (k = 1) => (chance(n++, 5) - 0.5) * 2 * k;
  const one = (bone: Bone, at: P3, size: P3, moss = 0): Lump => ({ bone, at: [at[0] + r(0.004), at[1] + r(0.004), at[2] + r(0.004)], size: [size[0] * (1 + r(0.08)), size[1] * (1 + r(0.08)), size[2] * (1 + r(0.08))], turn: r(0.35), moss });
  const crust = (bone: Bone, long: number, wide: number, count: number, size: number, moss = 0): Lump[] => Array.from({ length: count }, (_, i) => {
    const a = i * 2.4 + r(0.4);
    const s = size * (0.75 + 0.5 * chance(n++, 6));
    return { bone, at: [Math.cos(a) * wide, long * ((i + 0.5) / count), Math.sin(a) * wide] as P3, size: [s, s * 0.9, s] as P3, turn: r(3), moss: chance(n++, 7) < moss ? 1 : 0 };
  });
  return [
    one('hips', [0, -0.01, 0], [0.125, 0.085, 0.09]), one('hips', [0.07, -0.02, 0.01], [0.075, 0.075, 0.075]), one('hips', [-0.07, -0.02, 0.01], [0.075, 0.075, 0.075]), ...crust('hips', 0.06, 0.1, 7, 0.036, 0.2),
    // (A great slab of the field, turf and all, over its shoulders.)
    one('chest', [0, -0.09, 0.01], [0.115, 0.075, 0.09]), one('chest', [0, 0.0, 0.015], [0.155, 0.1, 0.115]), one('chest', [0.075, 0.055, 0.045], [0.1, 0.085, 0.08]), one('chest', [-0.075, 0.055, 0.045], [0.1, 0.085, 0.08]),
    one('chest', [0, 0.09, -0.035], [0.2, 0.07, 0.115], 1), one('chest', [0.14, 0.1, -0.01], [0.09, 0.07, 0.085], 1), one('chest', [-0.14, 0.1, -0.01], [0.09, 0.07, 0.085], 1), one('chest', [0.03, 0.05, -0.09], [0.13, 0.12, 0.07], 1),
    ...crust('chest', 0.1, 0.13, 16, 0.042, 0.35), ...crust('chest', -0.12, 0.11, 8, 0.034),
    one('neck', [0, 0, 0], [0.06, 0.05, 0.06]),
    // Its head: a boulder, a brow, a jaw and a stub of a nose, and turf on top.
    one('head', [0, 0.02, -0.01], [0.072, 0.075, 0.075]), one('head', [0, 0.042, 0.042], [0.075, 0.022, 0.035]), one('head', [0, -0.035, 0.035], [0.055, 0.032, 0.048]), one('head', [0, 0.01, 0.07], [0.018, 0.026, 0.02]), one('head', [0, 0.075, -0.01], [0.066, 0.026, 0.07], 1),
    one('head', [0.06, 0, 0.01], [0.028, 0.04, 0.035]), one('head', [-0.06, 0, 0.01], [0.028, 0.04, 0.035]),
    ...twoOf((w, s) => [
      one(`arm${s}`, [w * 0.01, 0.015, 0], [0.085, 0.08, 0.085], 1), one(`arm${s}`, [0, 0.09, 0], [0.062, 0.085, 0.062]), one(`arm${s}`, [0, 0.165, 0], [0.056, 0.07, 0.056]), ...crust(`arm${s}`, 0.2, 0.05, 7, 0.032, 0.4),
      one(`fore${s}`, [0, 0.01, 0], [0.06, 0.058, 0.06]), one(`fore${s}`, [0, 0.085, 0], [0.068, 0.085, 0.066]), one(`fore${s}`, [0, 0.16, 0], [0.058, 0.07, 0.056]), ...crust(`fore${s}`, 0.18, 0.054, 9, 0.032, 0.25),
      // (A palm, four fingers and a thumb, each of two stones.)
      one(`hand${s}`, [0, 0.03, 0], [0.058, 0.05, 0.036]),
      ...[-1.5, -0.5, 0.5, 1.5].flatMap((f) => [one(`hand${s}`, [f * 0.029, 0.078, 0.008], [0.0165, 0.03, 0.019]), one(`hand${s}`, [f * 0.031, 0.114, 0.024], [0.0145, 0.026, 0.016])]),
      one(`hand${s}`, [-w * 0.056, 0.04, 0.02], [0.018, 0.026, 0.02]), one(`hand${s}`, [-w * 0.066, 0.07, 0.036], [0.015, 0.024, 0.017]),
      one(`thigh${s}`, [0, 0.03, 0], [0.078, 0.08, 0.078]), one(`thigh${s}`, [0, 0.11, 0], [0.072, 0.085, 0.072]), one(`thigh${s}`, [0, 0.18, 0], [0.063, 0.065, 0.063]), ...crust(`thigh${s}`, 0.2, 0.06, 6, 0.034, 0.2),
      one(`shin${s}`, [0, 0.0, 0.012], [0.062, 0.055, 0.066], 1), one(`shin${s}`, [0, 0.08, 0], [0.07, 0.085, 0.07]), one(`shin${s}`, [0, 0.16, 0], [0.076, 0.075, 0.076]), ...crust(`shin${s}`, 0.2, 0.062, 7, 0.036, 0.2),
      one(`foot${s}`, [0, -0.002, 0.01], [0.082, 0.05, 0.085]), one(`foot${s}`, [0, -0.012, 0.075], [0.08, 0.036, 0.07]), one(`foot${s}`, [0.045, -0.02, 0.13], [0.03, 0.024, 0.035]), one(`foot${s}`, [-0.005, -0.02, 0.138], [0.03, 0.024, 0.035]), one(`foot${s}`, [-0.05, -0.02, 0.128], [0.028, 0.024, 0.032]),
    ]),
  ];
})();
/** What was standing on the field, and is still standing on it: which bone, where, how tall, how far tipped. */
const PINES: [Bone, P3, number, number][] = [['chest', [0.17, 0.15, -0.02], 0.15, 0.25], ['chest', [0.11, 0.15, -0.09], 0.12, 0.05], ['chest', [-0.2, 0.15, -0.03], 0.11, -0.3], ['chest', [-0.05, 0.14, -0.11], 0.14, -0.1], ['head', [-0.02, 0.09, -0.03], 0.075, -0.12], ['head', [0.03, 0.09, -0.01], 0.055, 0.2], ['foreL', [0.05, 0.08, -0.03], 0.08, 1.2]];
const WALLS: [Bone, P3, number, number][] = [['chest', [-0.13, 0.14, -0.02], 0.1, 0.12], ['armL', [0.05, 0.03, 0], 0.06, 0.9], ['shinR', [-0.03, 0.03, 0.05], 0.05, 0.4]];

/** A giant heaped up out of the field it was under: rock, turf, pines, and a bit of somebody's wall. */
function fieldgiant(): Look {
  const g = new THREE.Group();
  const own = { uT: { value: 0 }, uC: { value: new THREE.Color() }, uGlow: { value: 0 }, uFire: { value: new THREE.Vector4() }, uDay: { value: 0 } };
  const paint = (rock: boolean) => new THREE.ShaderMaterial({
    fog: false,
    uniforms: own,
    vertexShader: `
${rock ? 'attribute vec4 aOwn;' : 'attribute vec3 aPaint;'}
varying vec3 vN2, vP, vW, vPaint;
varying vec4 vOwn;
void main() {
  vP = position;
  vOwn = ${rock ? 'aOwn' : 'vec4(0.0)'};
  vPaint = ${rock ? 'vec3(0.0)' : 'aPaint'};
  mat3 m = mat3(modelMatrix) * mat3(instanceMatrix);
  vN2 = normalize(m * (normal / vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2]))));
  vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: `
varying vec3 vN2, vP, vW, vPaint;
varying vec4 vOwn;
uniform float uT, uGlow, uDay;
uniform vec3 uC;
uniform vec4 uFire;
${NOISE}
void main() {
  vec3 n = normalize(vN2);
  vec3 v = normalize(cameraPosition - vW);
  ${rock ? `
  float grain = noise(vP.xy * 7.0 + vOwn.x * 40.0 + 60.0, 4096.0) * 0.6 + noise(vP.zy * 15.0 + vOwn.x * 90.0 + 60.0, 4096.0) * 0.4;
  vec3 c = mix(vec3(0.33, 0.29, 0.25), vec3(0.52, 0.47, 0.4), vOwn.x) * (0.72 + 0.56 * grain);
  c = mix(c, vec3(0.3, 0.2, 0.13) * (0.8 + 0.4 * grain), 0.55 * vOwn.z * (1.0 - smoothstep(-0.1, 0.35, vP.y)));
  // (What was the top of it when it was only ground is grass yet.)
  float turf = vOwn.y * smoothstep(0.12, 0.3, vP.y + (grain - 0.5) * 0.7);
  c = mix(c, mix(vec3(0.2, 0.31, 0.12), vec3(0.42, 0.5, 0.2), grain), turf);` : `
  vec3 c = vPaint * (0.8 + 0.4 * noise(vP.xy * 14.0 + vP.z * 9.0 + 60.0, 4096.0));`}
  vec3 sun = normalize(vec3(0.35, 0.85, 0.3));
  float day = 0.3 + 0.52 * max(0.0, dot(n, sun)) + 0.14 * n.y;
  c *= day * (1.0 + 0.85 * uDay);
  // The light of what it's holding, on whatever's turned to that.
  vec3 to = uFire.xyz - vW;
  float far = length(to);
  float lit = max(0.0, dot(n, to / max(far, 0.01)) * 0.75 + 0.25) * uFire.w / (1.0 + far * far * 0.004);
  c += c * vec3(1.0, 0.48, 0.2) * lit * 3.4;
  // The edges of it stand out against the dark.
  c += vec3(0.32, 0.4, 0.58) * pow(1.0 - max(0.0, dot(n, v)), 3.0) * 0.5;
  // And between its stones there's something alight.
  c += uC * uGlow * pow(1.0 - max(0.0, dot(n, v)), 2.0) * smoothstep(0.55, 0.8, noise(vW.xy * 0.3 + vW.z * 0.21 + 90.0, 4096.0)) * 0.8;
  gl_FragColor = vec4(c, 1.0);
}`,
  });
  const rocks = new THREE.InstancedMesh(LUMP.clone(), paint(true), LUMPS.length);
  rocks.geometry.setAttribute('aOwn', new THREE.InstancedBufferAttribute(new Float32Array(LUMPS.flatMap((l, i) => [chance(i, 1), l.moss, chance(i, 2), chance(i, 3)])), 4));
  const plain = paint(false);
  const pines = new THREE.InstancedMesh(PINE, plain, PINES.length);
  const walls = new THREE.InstancedMesh(WALL, plain, WALLS.length);
  const eyeMat = new THREE.MeshBasicMaterial({ fog: false });
  const eyes = [1, -1].map(() => new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), eyeMat));
  for (const m of [rocks, pines, walls, ...eyes]) {
    m.frustumCulled = false;
    g.add(m);
  }
  const bones = new Map<Bone, THREE.Matrix4>();
  const seat = (b: Bone, at: P3, side: P3, up: P3, out?: P3) => {
    v2.set(...up).normalize();
    v1.set(...side).addScaledVector(v2, -v2.dot(v1)).normalize();
    v3.crossVectors(v1, v2);
    if (out && v3.dot(v1.set(...out)) < 0) v3.negate();
    v1.crossVectors(v2, v3);
    const m = bones.get(b) ?? new THREE.Matrix4();
    bones.set(b, m.makeBasis(v1, v2, v3).setPosition(...at));
  };
  const less = (a: P3, b: P3): P3 => [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const part = new THREE.Matrix4();
  const at = new THREE.Vector3();
  const size = new THREE.Vector3();
  const euler = new THREE.Euler();
  const eased = (k: number) => k * k * (3 - 2 * k);
  /** Where a piece of it is: on its way up out of the ground, in its place, or let go. */
  const put = (mesh: THREE.InstancedMesh, i: number, bone: Bone, p: P3, s: P3, turn: number, tip: number, made: number, gone: number, salt: number) => {
    const m = bones.get(bone)!;
    at.set(...p).applyMatrix4(m);
    // (From the feet up; and it goes from the top down.)
    const low = Math.min(1, Math.max(0, at.y));
    const own = chance(i, salt);
    const come = Math.min(1, Math.max(0, (made * 1.75 - low * 0.45 - own * 0.3) / 0.6));
    const go = Math.min(1, Math.max(0, gone * 1.9 - (1 - low) * 0.55 - own * 0.25));
    q1.setFromRotationMatrix(m).multiply(q2.setFromEuler(euler.set(tip * 0.4, turn, tip)));
    size.set(...s);
    if (come < 1) {
      const a = own * 40 + i;
      const k = eased(come);
      const far = 0.25 + 0.5 * chance(i, salt + 1);
      v1.set(at.x + Math.cos(a) * far, -0.09, at.z + Math.sin(a) * far);
      at.lerpVectors(v1, at, k);
      at.y += Math.sin(k * Math.PI) * 0.1 * own;
      q1.multiply(q2.setFromEuler(euler.set((1 - k) * 4 * own, (1 - k) * 3, 0)));
      if (come <= 0) size.setScalar(0.0001);
    }
    if (go > 0) {
      const f = go * 0.85;
      at.x += (own - 0.5) * 0.3 * f;
      at.z += (chance(i, salt + 2) - 0.5) * 0.3 * f;
      at.y = Math.max(-0.06 - 0.05 * go, at.y - 1.6 * f * f);
      q1.multiply(q2.setFromEuler(euler.set(go * 3 * own, 0, go * 2)));
      if (go >= 1) size.setScalar(0.0001);
    }
    part.compose(at, q1, size);
    mesh.setMatrixAt(i, part);
  };
  const q2 = new THREE.Quaternion();
  return {
    obj: g,
    pose(pr, t) {
      g.visible = pr.a > 0.01;
      if (!g.visible) return;
      g.position.set(pr.x, pr.y, pr.z);
      g.rotation.set(0, Math.atan2(pr.nx, pr.nz), 0);
      g.scale.setScalar(pr.r);
      const w = giantAt(pr.h);
      seat('hips', w.hips, w.side, w.up);
      seat('chest', w.chest, w.side, w.up);
      seat('neck', w.neck, w.side, w.up);
      const ear: P3 = [w.face[2], 0, -w.face[0]];
      seat('head', w.head, ear, [-w.face[1] * w.face[0], w.face[0] ** 2 + w.face[2] ** 2, -w.face[1] * w.face[2]]);
      (['L', 'R'] as const).forEach((s, i) => {
        const [a, b, c] = w.arms[i];
        seat(`arm${s}`, a, w.side, less(a, b));
        seat(`fore${s}`, b, w.side, less(b, c));
        // (Hands go on the way the arm does, a little in and over.)
        const f = less(b, c);
        seat(`hand${s}`, c, w.side, [f[0] - (i ? -1 : 1) * 0.05, f[1] + 0.04, f[2] + 0.07]);
        const [p, q, r] = w.legs[i];
        seat(`thigh${s}`, p, [1, 0, 0], less(p, q));
        seat(`shin${s}`, q, [1, 0, 0], less(q, r));
        seat(`foot${s}`, r, [1, 0, 0], [0, 1, 0]);
      });
      LUMPS.forEach((l, i) => put(rocks, i, l.bone, l.at, l.size, l.turn, 0, pr.k, pr.m, 40));
      PINES.forEach(([b, p, tall, tip], i) => put(pines, i, b, p, [tall, tall, tall], i, tip, pr.k, pr.m, 50));
      WALLS.forEach(([b, p, tall, tip], i) => put(walls, i, b, p, [tall, tall, tall], i * 0.4, tip, pr.k, pr.m, 60));
      for (const m of [rocks, pines, walls]) m.instanceMatrix.needsUpdate = true;
      const awake = Math.min(1, Math.max(0, (pr.k - 0.85) * 8)) * (pr.m > 0.2 ? 0 : 1);
      eyes.forEach((e, i) => {
        e.visible = awake > 0.02;
        e.position.set((i ? -1 : 1) * 0.03, 0.017, 0.062).applyMatrix4(bones.get('head')!);
        e.scale.set(0.0125, 0.0085 * awake, 0.0125);
      });
      eyeMat.color.set(pr.color).lerp(v4c, 0.55);
      own.uT.value = t;
      own.uGlow.value = pr.ny - 1;
      own.uDay.value = pr.a - 1; // (how far the day's come back)
      own.uFire.value.set(pr.tx, pr.ty, pr.tz, pr.x === pr.tx && pr.z === pr.tz ? 0 : 1);
      screen(own.uC, pr.color);
    },
  };
}
const v4c = new THREE.Color('#ffffff');
