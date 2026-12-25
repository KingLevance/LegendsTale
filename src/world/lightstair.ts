// What Mind the Step is made of, besides stone: ten steps of light, and the pieces of them; the glaive itself, for while it's in
// nobody's hand; and what its blade grows into, coming down. See cutaway.ts for what each kind's numbers mean, and
// stairfall.ts for where each step is, and when. (These shaders write the screen's own colours.)

import * as THREE from 'three';
import type { PropKind } from './cutaway';
import { NOISE } from './noise';
import type { Look } from './props2';
import { chance, LAID } from './props7';
import { litSteps, tenthStep } from './stairarms';
import { type Climb, type Step, STEPS, stepAt, wideOf } from './stairfall';

export const lookForLight = (kind: PropKind): Look | null => (kind === 'lightstair' ? lightstair() : kind === 'loosestep' ? loosestep() : kind === 'steplance' ? steplance() : null);

const TAU = Math.PI * 2;
/** How many pieces each breaks into, how finely each is cut round its edge, and how thick a step is. */
const PIECES = 14;
const FINE = 3;
const THICK = 0.13;

function lightstair(): Look {
  // (A round slab, one out and one deep, in wedges.)
  const pos: number[] = [];
  const own1: number[] = [];
  for (let p = 0; p < PIECES; p++) {
    const [a0, a1] = [(p / PIECES) * TAU, ((p + 1) / PIECES) * TAU];
    const [mid, salt] = [(a0 + a1) / 2, chance(p, 5)];
    const at = (r: number, a: number, y: number) => [Math.sin(a) * r, y, Math.cos(a) * r];
    const tri = (...q: number[][]) => {
      for (const v of q) {
        pos.push(...v);
        own1.push(mid, salt);
      }
    };
    for (let i = 0; i < FINE; i++) {
      const [b0, b1] = [a0 + ((a1 - a0) * i) / FINE, a0 + ((a1 - a0) * (i + 1)) / FINE];
      tri(at(0, mid, 0), at(1, b0, 0), at(1, b1, 0));
      tri(at(1, b0, 0), at(1, b0, -1), at(1, b1, 0));
      tri(at(1, b1, 0), at(1, b0, -1), at(1, b1, -1));
    }
  }
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('aPiece', new THREE.BufferAttribute(new Float32Array(own1), 2));
  const place = new THREE.InstancedBufferAttribute(new Float32Array(STEPS * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const life = new THREE.InstancedBufferAttribute(new Float32Array(STEPS * 3), 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aPlace', place);
  geo.setAttribute('aLife', life);
  geo.instanceCount = STEPS;
  const own = { uA: { value: 1 }, uT: { value: 0 }, uTo: { value: new THREE.Vector3() } };
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: own,
    vertexShader: `
attribute vec2 aPiece;
attribute vec4 aPlace; // where, and how wide
attribute vec3 aLife; // seconds since it was trodden on, and since it was broken; and which it is
uniform vec3 uTo;
varying vec3 vP;
varying vec3 vL;
varying float vSide;
varying float vFly;
void main() {
  vP = position;
  vL = aLife;
  vSide = position.y < -0.001 ? 1.0 : 0.0;
  float come = clamp(aLife.x / 0.16, 0.0, 1.0);
  float u = come - 1.0;
  float size = aLife.x < 0.0 ? 0.0 : 1.0 + 2.4 * u * u * u + 1.4 * u * u;
  vec3 p = vec3(position.x * aPlace.w * size, position.y * ${THICK.toFixed(2)}, position.z * aPlace.w * size);
  vec3 w = aPlace.xyz + p;
  vFly = 0.0;
  if (aLife.y > 0.0) {
    // Broken: out from under them, and round, and in after the blade.
    float k = clamp((aLife.y - 0.05 * aPiece.y) / (0.34 + 0.12 * aPiece.y), 0.0, 1.0);
    vec3 way = vec3(sin(aPiece.x), 0.0, cos(aPiece.x));
    vec3 mid = way * aPlace.w * 0.6;
    float turn = k * (5.0 + 6.0 * aPiece.y);
    vec3 q = (p - mid) * (1.0 - 0.8 * k);
    q.xy = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * q.xy;
    vec3 home = aPlace.xyz + mid + way * (2.2 + 1.6 * aPiece.y) * (1.0 - (1.0 - k) * (1.0 - k)) + vec3(0.0, 0.8 * aPiece.y * k, 0.0);
    w = mix(home, uTo, k * k * k) + q;
    vFly = k;
    if (k >= 1.0) w = uTo;
  }
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`,
    fragmentShader: `
varying vec3 vP;
varying vec3 vL;
varying float vSide;
varying float vFly;
uniform float uA, uT;
${NOISE}
void main() {
  if (vL.x < 0.0 || vFly >= 1.0) discard;
  float r = length(vP.xz);
  float round1 = atan(vP.x, vP.z);
  float px = fwidth(r) * 1.2 + 0.001;
  // Its edge, a finer line inside that, and as many marks between them as it's a step.
  float rim = smoothstep(0.925 - px, 0.925 + px, r);
  float line = 1.0 - smoothstep(0.008, 0.008 + px, abs(r - 0.7));
  float many = vL.z + 1.0;
  float one = abs(fract(round1 * 0.15915494 * many) - 0.5) / many * 6.2831853;
  float marks = (1.0 - smoothstep(0.035, 0.035 + px, one)) * smoothstep(0.74 - px, 0.74 + px, r) * (1.0 - smoothstep(0.85 - px, 0.85 + px, r));
  float cloud = noise(vP.xz * 3.0 + vec2(vL.z * 7.0 + 20.0, uT * 0.25 + 20.0), 4096.0);
  // Trodden on: a ring goes out over it, and it settles.
  float ripple = exp(-pow((r - vL.x * 2.6) * 6.0, 2.0)) * exp(-vL.x * 2.2);
  float fresh = exp(-vL.x * 5.0);
  float a = 0.03 + 0.10 * cloud + 0.05 * r + 0.8 * rim + 0.45 * line + 0.7 * marks + 0.5 * ripple + 0.3 * fresh;
  vec3 c = mix(vec3(1.0, 0.82, 0.46), vec3(1.0, 0.97, 0.88), clamp(0.25 + rim + marks * 0.7 + ripple + fresh, 0.0, 1.0));
  if (vSide > 0.5 || vP.y < 0.0) { a = 0.62; c = vec3(1.0, 0.84, 0.5); }
  a = mix(a, 0.55, min(1.0, vFly * 3.0)) * uA;
  a = min(a, 1.0);
  gl_FragColor = vec4(c * a, a * 0.82);
}`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  const w: Climb = { x: 0, y: 0, z: 0, nx: 0, nz: 1, far: 10, gy: 0, bow: 0 };
  const s: Step = { x: 0, y: 0, z: 0, lit: 0, gone: 0, slid: 0 };
  return {
    obj: mesh,
    pose(pr, t) {
      Object.assign(w, { x: pr.x, y: pr.y, z: pr.z, nx: pr.nx, nz: pr.nz, far: pr.r, gy: pr.ty, bow: pr.k });
      own.uA.value = pr.a;
      own.uT.value = t % 1000;
      own.uTo.value.set(pr.tx, pr.m, pr.tz);
      for (let i = 0; i < STEPS; i++) {
        stepAt(w, i, pr.h, s);
        place.setXYZW(i, s.x, s.y, s.z, wideOf(i, s.slid));
        life.setXYZ(i, s.lit, s.gone, i);
      }
      place.needsUpdate = life.needsUpdate = true;
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------

/** How big it is out of the hand (what it is in it). */
const SIZE = 1;

function loosestep(): Look {
  const { g, steps } = tenthStep('#a9d2ff', '#e6b84a');
  const all = new THREE.Group();
  all.add(g);
  g.scale.setScalar(SIZE);
  g.traverse((o) => (o.frustumCulled = false));
  const UP = new THREE.Vector3(0, 1, 0);
  const way = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  return {
    obj: all,
    pose(pr) {
      way.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z).normalize();
      all.position.set(pr.x, pr.y, pr.z);
      all.quaternion.setFromUnitVectors(UP, way).multiply(turn.setFromAxisAngle(UP, pr.h));
      litSteps(steps, pr.k);
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------

/** The glaive's own blade, drawn in light and as long as you like: a long edge to one side, steps up the back of it, and
    what's behind it running up out of sight. (Always turned to the lens, about its own length.) */
function steplance(): Look {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const own = { uA: { value: 1 }, uT: { value: 0 }, uFrom: { value: new THREE.Vector3() }, uTo: { value: new THREE.Vector3() }, uWide: { value: 1 }, uMany: { value: 0 }, uHot: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: own,
    vertexShader: `
uniform vec3 uFrom, uTo;
uniform float uWide;
varying vec2 vP; // across, in half widths; and up from its point, in the same
void main() {
  vec3 along = uTo - uFrom;
  float len = length(along);
  along /= max(len, 0.001);
  vec3 c = mix(uFrom, uTo, position.y);
  vec3 side = normalize(cross(along, cameraPosition - c) + vec3(0.0001, 0.0, 0.0));
  // (A little over at each end, for its glow.)
  float up = position.y * (len + uWide * 1.2) - uWide * 1.2;
  vP = vec2(position.x * 1.7, up / uWide);
  gl_Position = projectionMatrix * viewMatrix * vec4(uFrom + along * up + side * position.x * 1.7 * uWide, 1.0);
}`,
    fragmentShader: `
varying vec2 vP;
uniform vec3 uFrom, uTo;
uniform float uA, uT, uWide, uMany, uHot;
${NOISE}
void main() {
  float q = vP.y, len = length(uTo - uFrom) / uWide;
  float many = max(uMany, 1.0);
  float head = 1.5 + 0.92 * many; // how long its blade is; the rest of it's behind
  // The edge: out from the point in one long curve, and back in to the shaft.
  float k = clamp(q / head, 0.0, 1.0);
  float edge = 0.95 * pow(k, 0.55) * (1.0 - smoothstep(0.86, 1.0, k) * 0.86);
  // The back: a step at a time.
  float n = clamp(floor((q - 0.7) / 0.92), 0.0, many);
  float back = (0.10 + 0.052 * n) * smoothstep(-0.05, 0.5, q) + (n >= many ? -0.1 - 0.03 * many : 0.0);
  float shaft = 0.13;
  edge = max(edge, shaft * step(1.0, k));
  back = max(back, shaft * step(1.0, k));
  float d = vP.x < 0.0 ? -vP.x - edge : vP.x - back;
  d = max(d, -q * 0.6);
  float px = fwidth(d) + 0.001;
  float body = 1.0 - smoothstep(-px, px, d);
  float core = 1.0 - smoothstep(-0.30, -0.02, d);
  // It thins out going up, and streams.
  float fade = 1.0 - smoothstep(0.55, 1.0, q / len);
  float stream = 0.75 + 0.5 * noise(vec2(vP.x * 9.0 + 40.0, q * 0.5 + uT * 9.0), 4096.0);
  float glow = exp(-max(d, 0.0) * 7.0) * (0.3 + 0.35 * uHot);
  float a = max(body * (0.62 + 0.38 * core), glow * (1.0 - body)) * fade * mix(1.0, stream, step(1.0, k) * 0.8) * uA;
  a *= smoothstep(1.7, 1.3, abs(vP.x)) * smoothstep(-1.2, -0.7, q);
  vec3 c = mix(vec3(1.0, 0.68, 0.24), vec3(1.0, 0.97, 0.86), body * (0.2 + 0.8 * core));
  gl_FragColor = vec4(c * a, a * mix(0.3, 0.95, body));
}`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  return {
    obj: mesh,
    pose(pr, t) {
      own.uFrom.value.set(pr.x, pr.y, pr.z);
      own.uTo.value.set(pr.tx, pr.ty, pr.tz);
      own.uWide.value = pr.r;
      own.uMany.value = pr.h;
      own.uHot.value = pr.k;
      own.uA.value = pr.a;
      own.uT.value = t % 1000;
    },
  };
}
