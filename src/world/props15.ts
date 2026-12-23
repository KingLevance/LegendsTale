// What the blood magic is made of (moves15.ts): not light but something wet, dark in the middle and shining where it's
// turned to the sky. Drops of it by the hundred, a ball of it as big as a house, the crown it throws up when it lands,
// a flower cut out of it, and blades. See cutaway.ts for what each kind's numbers mean. (These shaders write the
// screen's own colours.)

import * as THREE from 'three';
import type { PropKind } from './cutaway';
import type { Look } from './props2';
import { chance, screen } from './props7';

/** How it takes the light. `n` and `v`: which way it faces, and which way the eye is (as the camera sees them). */
const WET = `
uniform vec3 uC;
uniform float uA;
vec3 wet(vec3 n, vec3 v, float thick) {
  float f = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  vec3 r = reflect(-v, n);
  mat3 w = mat3(viewMatrix);
  float up = dot(r, w * vec3(0.0, 1.0, 0.0));
  float sky = smoothstep(-0.25, 0.75, up);
  float glint = pow(max(dot(r, w * normalize(vec3(0.45, 0.75, 0.5))), 0.0), 48.0) + 0.55 * pow(max(dot(r, w * normalize(vec3(-0.6, 0.5, -0.55))), 0.0), 30.0);
  vec3 c = mix(uC * vec3(0.3, 0.1, 0.14), uC * vec3(0.92, 0.55, 0.6), 0.75 * sky + 0.2 * f);
  c = mix(c, uC * vec3(0.36, 0.1, 0.14), 0.45 * thick);
  return c + uC * 0.4 * f + vec3(1.0, 0.86, 0.86) * min(1.0, glint + 0.35 * f * sky);
}`;
const uniforms = <M extends Record<string, { value: unknown }>>(more: M) => ({ uC: { value: new THREE.Color() }, uA: { value: 1 }, uT: { value: 0 }, uAt: { value: new THREE.Vector3() }, uR: { value: 1 }, ...more });
const lone = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  return m;
};

// ---------------------------------------------------------------------------------------------------------------------

const DROPS = 800;
function drops(): Look {
  const base = new THREE.LatheGeometry(
    [[0, -1], [0.55, -0.84], [0.93, -0.42], [0.98, -0.05], [0.72, 0.36], [0.36, 0.7], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y)),
    8,
  );
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = base.index;
  geo.attributes = base.attributes;
  const seat = new Float32Array(DROPS * 3);
  const one = new Float32Array(DROPS * 4);
  for (let i = 0; i < DROPS; i++) {
    const a = i * 2.39996;
    const r = Math.sqrt((i + 0.5) / DROPS);
    seat.set([Math.sin(a) * r, chance(i, 1), Math.cos(a) * r], i * 3);
    one.set([chance(i, 2), chance(i, 3), chance(i, 4), chance(i, 5)], i * 4);
  }
  geo.setAttribute('aSeat', new THREE.InstancedBufferAttribute(seat, 3));
  geo.setAttribute('aOne', new THREE.InstancedBufferAttribute(one, 4));
  geo.instanceCount = DROPS;
  const mat = new THREE.ShaderMaterial({
    uniforms: uniforms({ uTo: { value: new THREE.Vector3() }, uRise: { value: 0 }, uPoint: { value: 0 }, uFly: { value: 0 } }),
    fog: false,
    vertexShader: `
uniform float uT, uR, uRise, uPoint, uFly, uA;
uniform vec3 uAt, uTo;
attribute vec3 aSeat;
attribute vec4 aOne;
varying vec3 vN, vV;
void main() {
  float up = clamp(uRise * 1.6 - aOne.x * 0.6, 0.0, 1.0);
  up = 1.0 - (1.0 - up) * (1.0 - up);
  vec3 p = uAt + vec3(aSeat.x * uR, mix(-1.8, 0.5 + 13.0 * aSeat.y * aSeat.y, up) + 0.16 * up * sin(uT * 1.5 + aOne.y * 40.0), aSeat.z * uR);
  // (Where each means to go in; and turned to it, and drawn out thin.)
  vec3 to = uTo + (aOne.xyz - 0.5) * vec3(6.0, 3.0, 6.0);
  float turn = smoothstep(0.0, 1.0, clamp(uPoint * 1.7 - aOne.z * 0.7, 0.0, 1.0));
  vec3 way = normalize(to - p);
  vec3 axis = normalize(mix(vec3(0.0, up < 0.98 ? -1.0 : 1.0, 0.0), way, turn) + vec3(0.001, 0.0, 0.002));
  float fly = clamp(uFly * 1.5 - aOne.w * 0.5, 0.0, 1.0);
  vec3 q = mix(p - way * turn * 1.6 * (1.0 - fly) * smoothstep(0.75, 1.0, uPoint), to, fly * fly * fly);
  float s = mix(0.07, 0.24, aOne.y * aOne.y);
  float wide = mix(s, s * 0.5 + 0.03, turn);
  float tall = mix(s * (1.15 + 0.9 * (1.0 - up)), 0.75 + 1.1 * aOne.y, turn) * (1.0 + 1.2 * fly);
  // (None of them up against the lens.)
  float k = uA * smoothstep(0.7, 2.4, distance(q, cameraPosition)) * (1.0 - step(0.995, fly)) * step(0.02, up);
  vec3 u = normalize(cross(abs(axis.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0), axis));
  vec3 w = cross(axis, u);
  vec4 mv = viewMatrix * vec4(q + k * (axis * position.y * tall + (u * position.x + w * position.z) * wide), 1.0);
  vN = mat3(viewMatrix) * normalize(axis * normal.y / tall + (u * normal.x + w * normal.z) / wide);
  vV = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: `${WET}
varying vec3 vN, vV;
void main() { gl_FragColor = vec4(wet(normalize(vN), normalize(vV), 0.0), 1.0); }`,
  });
  const obj = lone(geo, mat);
  const U = mat.uniforms;
  return {
    obj,
    pose(pr, t) {
      screen(U.uC, pr.color);
      U.uA.value = pr.a;
      U.uT.value = t;
      U.uR.value = pr.r;
      (U.uAt.value as THREE.Vector3).set(pr.x, pr.y, pr.z);
      (U.uTo.value as THREE.Vector3).set(pr.tx, pr.ty, pr.tz);
      U.uRise.value = pr.h;
      U.uPoint.value = pr.k;
      U.uFly.value = pr.m;
      obj.visible = pr.a > 0.01 && pr.h > 0;
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------

const PETALS = 84;
const STEPS = 20;
/** One petal: a strip of `STEPS`, four corners round (its two edges, the ridge down its back and its front). */
const PETAL = (() => {
  const pos: number[] = [];
  const index: number[] = [];
  const corner = [[-1, 0], [0, 1], [1, 0], [0, -1]];
  for (let i = 0; i <= STEPS; i++) for (const [x, r] of corner) pos.push(x, i / STEPS, r);
  for (let i = 0; i < STEPS; i++) for (let j = 0; j < 4; j++) {
    const [a, b, c, d] = [i * 4 + j, i * 4 + ((j + 1) % 4), (i + 1) * 4 + j, (i + 1) * 4 + ((j + 1) % 4)];
    index.push(a, b, c, b, d, c);
  }
  // (Which way round it is, what sort it is (0 petal, 1 the long threads, 2 its stalk), and two numbers of its own.)
  const one = new Float32Array(PETALS * 4);
  for (let i = 0; i < PETALS; i++) {
    const thread = i % 7 === 2 || i % 7 === 5;
    one.set([i * 2.39996 + 0.25 * chance(i, 8), i === 0 ? 2 : thread ? 1 : 0, chance(i, 9), chance(i, 10)], i * 4);
  }
  return { pos: new THREE.Float32BufferAttribute(pos, 3), index: new THREE.Uint16BufferAttribute(index, 1), one: new THREE.InstancedBufferAttribute(one, 4) };
})();

/** A spider lily: petals that go up, over and back down, and long threads that go out and up past them. */
function lily(): Look {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', PETAL.pos);
  geo.setAttribute('aOne', PETAL.one);
  geo.setIndex(PETAL.index);
  const mat = new THREE.ShaderMaterial({
    uniforms: uniforms({ uGrow: { value: 0 }, uBreak: { value: 0 }, uStalk: { value: 0 } }),
    fog: false,
    transparent: true,
    side: THREE.DoubleSide,
    vertexShader: `
uniform float uT, uR, uGrow, uBreak, uStalk;
uniform vec3 uAt;
attribute vec4 aOne;
varying vec3 vV, vN;
varying float vS;
void main() {
  float s = position.y;
  float thread = step(0.5, aOne.y) * (1.0 - step(1.5, aOne.y));
  float stalk = step(1.5, aOne.y);
  float g = clamp(uGrow * 1.4 - 0.4 * aOne.z * (1.0 - stalk), 0.0, 1.0);
  // (A spring in it: past where it'll stop, and back.)
  float open = 1.0 - exp(-5.0 * g) * cos(7.0 * g);
  float size = 1.0 - pow(1.0 - g, 3.0);
  float from = mix(0.1 + 0.42 * aOne.w, 0.75 + 0.35 * aOne.w, thread);
  float bend = mix(2.7 + 1.5 * aOne.z, -0.95 - 0.35 * aOne.z, thread) * open;
  float len = mix(0.8 + 0.3 * aOne.z, 0.85 + 0.25 * aOne.w, thread) * size;
  from = mix(from, 0.0, stalk);
  bend = mix(bend, 0.16, stalk);
  len = mix(len, uStalk, stalk);
  if (abs(bend) < 0.02) bend = 0.02;
  float a = aOne.x;
  vec3 e = vec3(sin(a), 0.0, cos(a)), side = vec3(cos(a), 0.0, -sin(a));
  float th = from + bend * s;
  vec3 at = e * (cos(from) - cos(th)) / bend * len + vec3(0.0, (sin(th) - sin(from)) / bend * len, 0.0);
  vec3 along = e * sin(th) + vec3(0.0, cos(th), 0.0);
  vec3 out_ = cross(along, side);
  float w = mix(0.05 * pow(sin(3.14159 * pow(s * 0.985 + 0.015, 0.62)), 0.8) * (1.0 + 0.16 * sin(s * 34.0 + aOne.z * 30.0)), 0.007 + 0.017 * smoothstep(0.93, 0.98, s), thread);
  w = mix(w, 0.022, stalk) * smoothstep(0.0, 0.25, size);
  // (Broken: it comes apart in splinters, five to a petal, pointed at both ends, and each goes its own way.)
  float bit = floor(s * 5.0 - 0.001), in_ = s * 5.0 - bit;
  float gone = clamp(uBreak * 6.0, 0.0, 1.0);
  w *= mix(1.0, step(0.4, in_) * step(in_, 0.85) * 1.5, gone);
  vec3 p = at + side * position.x * w + out_ * position.z * w * mix(0.34, 1.0, max(thread, stalk)) + vec3(0.0, uStalk * (1.0 - stalk) * smoothstep(0.0, 0.5, uGrow), 0.0);
  p += 0.01 * sin(uT * 1.7 + a * 3.0) * s * s * e;
  float mid = from + bend * (bit + 0.5) / 5.0;
  vec3 off = e * (0.25 + sin(mid)) + vec3(0.0, 0.75 + cos(mid), 0.0) + side * (fract(bit * 0.37 + aOne.w * 7.0) - 0.5);
  vec3 core = e * (cos(from) - cos(mid)) / bend * len + vec3(0.0, (sin(mid) - sin(from)) / bend * len + uStalk * (1.0 - stalk), 0.0);
  p = mix(p, core, 0.45 * gone);
  p += off * uBreak * (0.35 + 0.8 * fract(aOne.w * 5.0 + bit * 0.618)) + vec3(0.0, -0.85 * uBreak * uBreak, 0.0);
  vN = mat3(viewMatrix) * normalize(side * position.x * mix(0.4, 1.0, max(thread, stalk)) + out_ * position.z + 1e-4);
  vec4 mv = viewMatrix * vec4(uAt + uR * p, 1.0);
  vV = -mv.xyz;
  vS = mix(s, 0.3, stalk);
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: `${WET}
varying vec3 vV, vN;
varying float vS;
void main() {
  vec3 n = normalize(vN);
  vec3 v = normalize(vV);
  if (dot(n, v) < 0.0) n = -n;
  vec3 c = wet(n, v, 1.0 - vS);
  gl_FragColor = vec4(c + uC * 0.22 * vS * vS, uA);
}`,
  });
  const obj = lone(geo, mat);
  const U = mat.uniforms;
  return {
    obj,
    pose(pr, t) {
      screen(U.uC, pr.color);
      U.uA.value = pr.a;
      U.uT.value = t;
      U.uR.value = pr.r;
      (U.uAt.value as THREE.Vector3).set(pr.x, pr.y, pr.z);
      U.uGrow.value = pr.h;
      U.uBreak.value = pr.k;
      U.uStalk.value = pr.m;
      // (A small one's a few petals; the great one's all of them.)
      geo.instanceCount = pr.r > 6 ? PETALS : 22;
      obj.visible = pr.a > 0.01 && pr.h > 0;
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------

const BALL = new THREE.IcosahedronGeometry(1, 14);
const HEAVE = `
float heave(vec3 p) { return sin(p.x * 3.1 + uT * 2.1) * sin(p.y * 2.7 - uT * 1.7) * sin(p.z * 3.4 + uT * 1.3) + 0.4 * sin(p.x * 6.3 - uT * 3.0) * sin(p.z * 5.7 + p.y * 4.0 + uT * 2.4); }`;
function ball(): Look {
  const mat = new THREE.ShaderMaterial({
    uniforms: uniforms({ uWild: { value: 0 }, uClear: { value: 0 } }),
    fog: false,
    transparent: true,
    vertexShader: `
uniform float uT, uR, uWild;
uniform vec3 uAt;
varying vec3 vN, vV, vP;
${HEAVE}
void main() {
  vec3 p = normalize(position);
  float h = heave(p);
  // (Which way it faces, from how it swells to either side.)
  vec3 a = normalize(cross(p, abs(p.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0))), b = cross(p, a);
  vec3 n = normalize(p - uWild * (a * (heave(normalize(p + a * 0.03)) - h) + b * (heave(normalize(p + b * 0.03)) - h)) / 0.03);
  vec4 mv = viewMatrix * vec4(uAt + uR * p * (1.0 + uWild * h), 1.0);
  vP = p;
  vN = mat3(viewMatrix) * n;
  vV = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: `${WET}
uniform float uT, uClear;
varying vec3 vN, vV, vP;
void main() {
  vec3 n = normalize(vN), v = normalize(vV);
  // (Currents in it, going round.)
  float a = atan(vP.x, vP.z) * 3.0 + vP.y * 5.0 - uT * 2.6;
  float band = 0.5 + 0.5 * sin(a + 1.6 * sin(vP.y * 6.0 + uT));
  float rim = 1.0 - max(dot(n, v), 0.0);
  gl_FragColor = vec4(wet(n, v, 0.4 + 0.6 * band), uA * mix(1.0, 0.62 + 0.38 * smoothstep(0.1, 0.75, rim), uClear));
}`,
  });
  const obj = lone(BALL, mat);
  const U = mat.uniforms;
  return {
    obj,
    pose(pr, t) {
      screen(U.uC, pr.color);
      U.uA.value = pr.a;
      U.uT.value = t;
      U.uR.value = pr.r;
      (U.uAt.value as THREE.Vector3).set(pr.x, pr.y, pr.z);
      U.uWild.value = pr.k;
      U.uClear.value = pr.m;
      mat.depthWrite = pr.m < 0.5;
      obj.visible = pr.a > 0.01 && pr.r > 0.001;
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------

const POINTS = 13;
/** Where the wall of it is, `a` round (0..1) and `v` up: standing, with a rim of points; and closed over into a ball. */
const WALL = `
uniform float uT, uR, uH, uSpike, uShut, uLip;
uniform vec3 uAt;
float point(float a) {
  float k = a * ${POINTS}.0 + 0.35 * sin(a * 18.8496);
  return pow(0.5 + 0.5 * cos(6.2831853 * k), 2.2) * (0.78 + 0.22 * sin(floor(k + 0.5) * 2.7));
}
vec3 wall(float a, float v) {
  float q = point(a) * uSpike, th = a * 6.2831853;
  float r = uR * (0.8 + 0.3 * v * v + 0.12 * q * v * v * v) + uR * 0.02 * sin(th * 9.0 + v * 9.0 - uT * 6.0);
  float y = uH * (v * (1.0 - 0.36 * uSpike) + 0.5 * q * v * v * v * v);
  float ph = v * 3.05;
  float r2 = uR * sin(ph) * (1.0 + 0.03 * sin(th * 5.0 + uT * 4.0)), y2 = uR * (1.0 - cos(ph));
  r = mix(r, r2, uShut);
  y = mix(y, y2, uShut);
  // (Or only a ripple, that far across.)
  if (uLip > 0.0) {
    r = uR - uLip * cos(v * 3.14159);
    y = uH * sin(v * 3.14159);
  }
  return vec3(sin(th) * r, y, cos(th) * r);
}`;
function crown(): Look {
  const [A, V] = [156, 18];
  const pos: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= V; j++) for (let i = 0; i <= A; i++) {
    pos.push(i / A, j / V, 0);
    const k = j * (A + 1) + i;
    if (i < A && j < V) index.push(k, k + 1, k + A + 1, k + 1, k + A + 2, k + A + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  const U = uniforms({ uH: { value: 1 }, uSpike: { value: 0 }, uShut: { value: 0 }, uLip: { value: 0 } });
  const fragmentShader = `${WET}
varying vec3 vN, vV;
varying float vUp;
void main() {
  vec3 n = normalize(vN), v = normalize(vV);
  if (dot(n, v) < 0.0) n = -n;
  gl_FragColor = vec4(wet(n, v, 0.45 * (1.0 - vUp)), uA);
}`;
  const sheet = new THREE.ShaderMaterial({
    uniforms: U,
    fog: false,
    transparent: true,
    side: THREE.DoubleSide,
    vertexShader: `${WALL}
varying vec3 vN, vV;
varying float vUp;
void main() {
  vec3 p = wall(position.x, position.y);
  vec3 n = cross(wall(position.x + 0.002, position.y) - p, wall(position.x, position.y + 0.02) - p);
  vec4 mv = viewMatrix * vec4(uAt + p, 1.0);
  vN = mat3(viewMatrix) * normalize(n + vec3(0.0, 1e-5, 0.0));
  vV = -mv.xyz;
  vUp = position.y;
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader,
  });
  // (A bead at each point of it; and another, come off.)
  const bead = new THREE.InstancedBufferGeometry();
  const round = new THREE.SphereGeometry(1, 12, 9);
  bead.index = round.index;
  bead.setAttribute('position', round.attributes.position);
  const which = new Float32Array(POINTS * 2 * 2);
  for (let i = 0; i < POINTS * 2; i++) {
    // (Its place round: worked back from the lie of the points.)
    let a = (i % POINTS) / POINTS;
    for (let n = 0; n < 12; n++) a = ((i % POINTS) - 0.35 * Math.sin(a * 18.8496)) / POINTS;
    which.set([a, i < POINTS ? 0 : 1], i * 2);
  }
  bead.setAttribute('aBead', new THREE.InstancedBufferAttribute(which, 2));
  bead.instanceCount = POINTS * 2;
  const beads = new THREE.ShaderMaterial({
    uniforms: U,
    fog: false,
    transparent: true,
    vertexShader: `${WALL}
attribute vec2 aBead;
varying vec3 vN, vV;
varying float vUp;
void main() {
  vec3 tip = wall(aBead.x, 1.0), way = normalize(tip - wall(aBead.x, 0.9));
  float s = uR * mix(0.05, 0.032, aBead.y) * smoothstep(0.35, 0.9, uSpike) * (1.0 - uShut);
  vec4 mv = viewMatrix * vec4(uAt + tip + way * aBead.y * uR * 0.26 * uSpike + position * s, 1.0);
  vN = mat3(viewMatrix) * position;
  vV = -mv.xyz;
  vUp = 1.0;
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader,
  });
  const obj = new THREE.Group();
  obj.add(lone(geo, sheet), lone(bead, beads));
  return {
    obj,
    pose(pr, t) {
      screen(U.uC, pr.color);
      U.uA.value = pr.a;
      U.uT.value = t;
      U.uR.value = pr.r;
      (U.uAt.value as THREE.Vector3).set(pr.x, pr.y, pr.z);
      U.uH.value = pr.h;
      U.uSpike.value = pr.k;
      U.uShut.value = pr.m;
      U.uLip.value = pr.nx;
      obj.visible = pr.a > 0.01 && pr.h > 0.01;
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------

/** One long, one unit: out along x, its edge toward y, sweeping back as it goes. Four corners round, all the way. */
const SICKLE = (() => {
  const N = 26;
  const ring = (i: number): [number, number, number][] => {
    const s = i / N;
    const x = 0.04 + 0.96 * Math.pow(s, 0.85) - 0.1 * s * s;
    const y = 0.2 * Math.sin(s * 2.4) - 0.52 * s * s;
    const w = 0.15 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + 0.9 * s)), 0.75) * (1 - 0.35 * s);
    const [tx, ty] = [0.85 - 0.2 * s, 0.48 * Math.cos(s * 2.4) - 1.04 * s];
    const q = Math.hypot(tx, ty);
    const [nx, ny] = [-ty / q, tx / q];
    // (The edge keen, the back of it blunt, and a ridge between them nearer the back.)
    return [[x + nx * w, y + ny * w, 0], [x - nx * w * 0.35, y - ny * w * 0.35, 0.032 * (1 - 0.7 * s)], [x - nx * w * 0.8, y - ny * w * 0.8, 0], [x - nx * w * 0.35, y - ny * w * 0.35, -0.032 * (1 - 0.7 * s)]];
  };
  const pos: number[] = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) {
    const [a, b] = [ring(i), ring(i + 1)];
    const n = (j + 1) % 4;
    pos.push(...a[j], ...a[n], ...b[j], ...a[n], ...b[n], ...b[j]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return geo;
})();
const X = new THREE.Vector3();
const Y = new THREE.Vector3();
const Z = new THREE.Vector3();
function sickle(): Look {
  const mat = new THREE.ShaderMaterial({
    uniforms: uniforms({}),
    fog: false,
    transparent: true,
    side: THREE.DoubleSide,
    vertexShader: `
varying vec3 vV, vP;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vV = -mv.xyz;
  vP = position;
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: `${WET}
varying vec3 vV, vP;
void main() {
  vec3 n = normalize(cross(dFdx(vV), dFdy(vV)));
  vec3 v = normalize(vV);
  if (dot(n, v) < 0.0) n = -n;
  // (Its edge catches what light there is.)
  float keen = 1.0 - smoothstep(0.0, 0.012, abs(vP.z));
  gl_FragColor = vec4(wet(n, v, 0.2) + uC * 0.18 + vec3(1.0, 0.72, 0.72) * keen * 0.55, uA);
}`,
  });
  const obj = lone(SICKLE, mat);
  const m = new THREE.Matrix4();
  return {
    obj,
    pose(pr) {
      X.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z).normalize();
      Y.set(pr.nx, pr.ny, pr.nz).addScaledVector(X, -X.dot(Y.set(pr.nx, pr.ny, pr.nz))).normalize();
      Z.crossVectors(X, Y);
      obj.quaternion.setFromRotationMatrix(m.makeBasis(X, Y, Z));
      obj.position.set(pr.x, pr.y, pr.z);
      obj.scale.setScalar(pr.r);
      screen(mat.uniforms.uC, pr.color);
      mat.uniforms.uA.value = pr.a;
      obj.visible = pr.a > 0.01;
    },
  };
}

const MADE: Partial<Record<PropKind, () => Look>> = { drops, lily, bloodball: ball, splashcrown: crown, sickle };
export const lookFor15 = (kind: PropKind): Look | null => MADE[kind]?.() ?? null;
