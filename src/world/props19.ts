// What Black Pyre (blackpyre.ts) burns with: the sky, alight like paper; black fire, one flame of it or a field; and what
// comes down of the sky. See cutaway.ts for what each kind's numbers mean. (These shaders write the screen's own colours.)

import * as THREE from 'three';
import { ground, type PropKind } from './cutaway';
import { NOISE } from './noise';
import type { Look } from './props2';
import { chance, LAID, screen } from './props7';

export const lookFor19 = (kind: PropKind): Look | null => (kind === 'skyfire' ? skyfire() : kind === 'blackfire' ? fire(1) : kind === 'wildfire' ? fire(46) : kind === 'skyash' ? skyash() : null);

const a1 = new THREE.Vector3();
const numbered = <G extends THREE.BufferGeometry>(g: G, n: number) => g.setAttribute('aN', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => i), 1)) as G;
const copies = (base: THREE.BufferGeometry, n: number) => {
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index;
  g.attributes.position = base.attributes.position;
  g.attributes.uv = base.attributes.uv;
  g.instanceCount = n;
  return g;
};

function skyfire(): Look {
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    side: THREE.BackSide,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uOpen: { value: 0 }, uHot: { value: 1 }, uBlaze: { value: 0 }, uFrom: { value: new THREE.Vector3(0, 1, 0) }, uU: { value: new THREE.Vector3(1, 0, 0) }, uV: { value: new THREE.Vector3(0, 0, 1) }, uC: { value: new THREE.Color() } },
    vertexShader: `
varying vec3 vD;
// (As far off as anything's drawn, however near that is.)
void main() { vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 40.0, 1.0); gl_Position.z = gl_Position.w * 0.99995; }`,
    fragmentShader: `
varying vec3 vD;
uniform float uT, uA, uOpen, uHot, uBlaze;
uniform vec3 uFrom, uU, uV, uC;
${NOISE}
void main() {
  vec3 d = normalize(vD);
  // (Nothing under the ground: the glow that's taken of all this would show through it.)
  if (d.y < -0.16) discard;
  float over = smoothstep(-0.15, -0.02, d.y);
  // The sky laid flat about the place it was lit: p is how far from there, and which way.
  float away = acos(clamp(dot(d, uFrom), -1.0, 1.0));
  vec2 way = normalize(vec2(dot(d, uU), dot(d, uV)) + 1e-5);
  vec2 p = way * away;
  float small = min(1.0, uOpen * 5.0);
  float torn = 0.5 * noise(p * 3.1 + 7.0, 4096.0) + 0.32 * noise(p * 8.3 + 3.0, 4096.0) + 0.18 * noise(p * 21.0, 4096.0) - 0.5;
  float lick = noise(p * 13.0 - way * uT * 1.6, 4096.0) - 0.5;
  // Over nought, it's burnt through; under it, it's still to go.
  float f = uOpen * 3.9 - away + (torn * 0.85 + lick * 0.07) * (0.12 + 0.88 * small);
  if (f < -0.5) discard;
  vec3 hot = mix(uC, vec3(1.0), 0.8);
  float line = exp(-pow(f / (fwidth(f) * 1.6 + 0.006), 2.0));
  vec3 col;
  float a;
  if (f > 0.0) {
    // What's behind it: nothing, with a slow black fire turning in it, all drawn in toward the middle.
    float w = 1.3 / (away + 0.35) + uT * 0.16;
    vec2 q = mat2(cos(w), -sin(w), sin(w), cos(w)) * p;
    float s = 0.6 * noise(q * 2.6 + 11.0, 4096.0) + 0.4 * noise(q * 6.8 - 5.0, 4096.0);
    float wisp = pow(smoothstep(0.42, 0.86, s), 1.7);
    float grain = noise(way * 34.0 + vec2(away * 3.0 + uT * 0.5, 0.0), 4096.0);
    col = vec3(0.016, 0.005, 0.035) + uC * wisp * (0.1 + 0.55 * exp(-away * 1.3)) * uHot;
    col += uC * 0.2 * pow(grain, 5.0) * exp(-away * 0.9) * uHot;
    // (Lit up behind whatever stands in front of the middle of it.)
    float rays = 0.55 + 0.9 * noise(way * 5.0 + vec2(uT * 0.35, 0.0), 4096.0) * noise(way * 13.0 - uT * 0.4, 4096.0) * 2.0;
    col += (mix(uC, vec3(1.0), 0.72 * exp(-away * 3.4)) * exp(-away * 1.75) * rays * 1.5 + uC * 0.22 * wisp) * uBlaze;
    // Its lip still burning, the flames of it leaning in.
    float tongue = noise(vec2(p.x * 9.0 + p.y * 9.0, f * 7.0 - uT * 2.6) + way * 4.0, 4096.0);
    col += mix(uC, vec3(1.0), 0.3) * exp(-f * 7.0) * smoothstep(0.25, 0.9, tongue + 0.25) * 1.5;
    a = 1.0;
  } else {
    // Charred, and the char alight in its creases.
    float near = exp(f * 9.0);
    float crease = 1.0 - smoothstep(0.0, 0.1, abs(noise(p * 15.0 + 9.0, 4096.0) - 0.5));
    col = vec3(0.02, 0.008, 0.03) + uC * near * 0.75 + hot * crease * exp(f * 16.0) * 0.8;
    a = smoothstep(-0.5, -0.06, f);
    a *= a;
  }
  col += hot * line * 1.6;
  gl_FragColor = vec4(col * a * uA * over, a * uA);
}`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat);
  m.frustumCulled = false;
  m.renderOrder = -8;
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01 && pr.h > 0.0005;
      const u = mat.uniforms;
      u.uT.value = t;
      u.uA.value = pr.a;
      u.uOpen.value = pr.h;
      u.uHot.value = pr.k;
      u.uBlaze.value = pr.m;
      const from = (u.uFrom.value as THREE.Vector3).set(pr.tx, pr.ty, pr.tz).normalize();
      (u.uU.value as THREE.Vector3).crossVectors(from, a1.set(0, 1, 0)).normalize();
      (u.uV.value as THREE.Vector3).crossVectors(u.uU.value as THREE.Vector3, from).normalize();
      screen(u.uC, pr.color);
    },
  };
}

/** One flame, `r` wide and `h` tall; or a field of them, out to `r`, `h` of the way across it. */
function fire(n: number): Look {
  const field = n > 1;
  const uniforms = { uT: { value: 0 }, uA: { value: 1 }, uPull: { value: 0 }, uLoose: { value: 0 }, uTo: { value: 1 }, uCam: { value: new THREE.Vector3() }, uC: { value: new THREE.Color() } };
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms,
    vertexShader: `
attribute vec4 aAt; // where it stands, and how far out that is (0..1)
attribute vec4 aAs; // how wide, how tall, its number, and how lit
uniform float uPull;
uniform vec3 uCam;
varying vec2 vUv;
varying vec4 vAs;
void main() {
  vUv = vec2(uv.x * 2.0 - 1.0, uv.y);
  vAs = aAs;
  vec2 to = normalize(uCam.xz - aAt.xz + 1e-4);
  float tall = aAs.y * (1.0 + 1.5 * uPull);
  // (Rooted a little under the ground, so it's never seen to stand on it.)
  vec3 w = aAt.xyz + vec3(to.y, 0.0, -to.x) * position.x * 2.0 * aAs.x * (1.0 - 0.25 * uPull);
  w.y += (position.y + 0.5) * tall - min(0.5, aAs.y * 0.08);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`,
    fragmentShader: `
varying vec2 vUv;
varying vec4 vAs;
uniform float uT, uA, uPull, uLoose;
uniform vec3 uC;
#define TONGUES ${field ? 3 : 5}
#define LICKS ${field ? 1 : 3}
${NOISE}
void main() {
  float y = vUv.y, x = vUv.x;
  // (Its number, rounded off: it reaches here a hair different from one dot to the next, and hash makes that all the
  // difference in the world.)
  float s = floor(vAs.z * 32.0 + 0.5) / 32.0 * 17.31;
  // Big ones move slower.
  float T = uT * (1.0 + 0.7 * uPull) / (0.55 + 0.045 * vAs.y);
  // A few tongues, each one clean line up to its point: full low down, leaning over, and never still. The middle one's tallest.
  float f = -1.0;
  for (int i = 0; i < TONGUES; i++) {
    float n = float(i), h = hash(vec2(s + n * 3.7, n * 1.9 + 2.0));
    float side = n < 0.5 ? 0.0 : (mod(n, 2.0) < 0.5 ? 1.0 : -1.0) * (0.24 + 0.15 * floor((n + 1.0) * 0.5));
    float tall = (n < 0.5 ? 0.9 : 0.72 - 0.13 * floor((n + 1.0) * 0.5) + 0.12 * h) * (1.0 + 0.09 * sin(T * (2.1 + h) + n * 2.4 + s));
    float wide = n < 0.5 ? 0.4 : 0.29 - 0.02 * n + 0.05 * h;
    float v = y / tall;
    float w1 = min(v, 1.2);
    float lean = side * (0.7 + 0.3 * h) * (1.0 - 0.3 * y) + tall * w1 * (0.2 * sin(v * 5.2 - T * 3.4 + s + n * 1.7) + 0.09 * sin(v * 10.5 - T * 5.6 + n * 2.9 + s));
    // (And its tip curls over, one way and then the other.)
    lean += 0.2 * tall * w1 * w1 * w1 * sin(T * 1.7 + n * 2.3 + s);
    float up1 = max(0.0, 1.0 - v);
    float half1 = wide * 2.1 * pow(v + 0.1, 0.42) * pow(up1, 1.3) * (1.0 + 0.16 * sin(v * 8.0 - T * 5.0 + n * 2.0 + s));
    float one = half1 - abs(x - lean) - max(0.0, v - 1.0) * 0.6;
    // (Run together where they meet, as fire does.)
    float k = clamp(0.5 + 0.5 * (one - f) / 0.11, 0.0, 1.0);
    f = mix(f, one, k) + 0.11 * k * (1.0 - k) * step(0.5, n);
  }
  // Licks that have got loose of it, going up and out.
  for (int i = 0; i < LICKS; i++) {
    float n = float(i), at = fract(T * 0.42 + n * 0.37 + s * 0.13), h = hash(vec2(s + n * 5.1, floor(T * 0.42 + n * 0.37 + s * 0.13)));
    vec2 o = vec2(x - (h - 0.5) * 0.9 - 0.12 * sin(at * 7.0 + h * 6.0), y - mix(0.42, 1.0, at));
    o.x += o.y * 0.7 * sin(T * 2.0 + h * 9.0);
    f = max(f, 0.075 * sin(3.14159 * min(1.0, at * 1.15)) * (0.6 + 0.6 * h) - length(vec2(o.x * (1.0 + 5.0 * max(0.0, o.y)), o.y * 0.5)));
  }
  // (Up in the air there's no ground for it to come out of: it closes underneath, in points that trail and flicker as the top
  // does.)
  if (uLoose > 0.0) {
    float hem = 0.0;
    for (int i = 0; i < 4; i++) {
      float n = float(i), c1 = -0.6 + 0.4 * n + 0.09 * sin(T * 1.9 + n * 2.6 + s);
      float long1 = 0.2 + 0.1 * hash(vec2(s + n, 8.0)) + 0.07 * sin(T * (2.6 + 0.3 * n) + n * 1.7 + s);
      hem = max(hem, long1 * exp(-pow((x - c1 - 0.25 * (0.3 - y) * sin(T * 2.3 + n + s)) / 0.17, 2.0)));
    }
    float under1 = (y - 0.36 - 0.16 * x * x + hem) * 0.62;
    float k = clamp(0.5 + 0.5 * (under1 - f) / 0.12, 0.0, 1.0);
    f = mix(f, mix(under1, f, k) - 0.12 * k * (1.0 - k), uLoose);
  }
  f -= (1.0 - vAs.w) * 0.5;
  float px = fwidth(f); // (Asked before anything's thrown away: after that there's no telling.)
  if (f < -0.2) discard;
  if (f < 0.0) { // (the light it throws on the air)
    float halo = exp(f * 15.0) * smoothstep(-0.2, -0.1, f) * smoothstep(0.0, 0.08, y) * (1.0 - smoothstep(0.75, 0.98, abs(vUv.x))) * smoothstep(1.0, 0.9, y);
    gl_FragColor = vec4(uC * halo * 0.6 * uA, 0.0);
    return;
  }
  // Black at the heart of it, a glow coming in from the edges, broad soft folds of light going up through it; and one clean
  // bright line round the lot.
  float rim = exp(-f * 11.0);
  float line = (1.0 - smoothstep(0.014 + px * 0.6, 0.034 + px * 1.8, f)) * min(1.0, 0.02 / px);
  float fold = noise(vec2(x * 2.4 + s + 0.5 * sin(y * 5.0 - T * 2.0), y * 2.6 - T * 1.6), 4096.0);
  vec3 col = vec3(0.016, 0.005, 0.032) + uC * (rim * 0.95 + 0.34 * smoothstep(0.42, 0.85, fold) * (1.0 - 0.6 * y));
  col = mix(col, mix(uC, vec3(1.0), 0.72), line * 0.9);
  col += uC * 0.35 * exp(-y * max(12.0, vAs.y * 1.8)) * (1.0 - uLoose);
  float al = uA * smoothstep(0.0, 0.012 + px, f) * smoothstep(0.0, 0.05, y);
  // (Under the soft edge of it there's the same light as there is outside: no dark seam between the two.)
  float under = uA * 0.6 * smoothstep(0.0, 0.08, y) * smoothstep(1.0, 0.9, y);
  gl_FragColor = vec4(col * al + uC * under * (1.0 - al / max(uA, 0.001)), al * (1.0 - 0.3 * rim));
}`,
  });
  const g = copies(new THREE.PlaneGeometry(1, 1), n);
  const at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
  const as = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
  at.setUsage(THREE.DynamicDrawUsage);
  as.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aAt', at);
  g.setAttribute('aAs', as);
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  m.renderOrder = 4;
  // (Where they stand is worked out once for each place it's lit.)
  const spot = new Float32Array(n * 4);
  const order = Array.from({ length: n }, (_, i) => i);
  const off = new Float32Array(n);
  let laid = '';
  return {
    obj: m,
    pose(pr, t, camera) {
      m.visible = pr.a > 0.01 && pr.h > 0.01 && pr.r > 0.01;
      if (!m.visible) return;
      uniforms.uT.value = t;
      uniforms.uA.value = pr.a;
      uniforms.uPull.value = pr.k;
      uniforms.uLoose.value = field ? 0 : pr.nx;
      uniforms.uCam.value.copy(camera.position);
      screen(uniforms.uC, pr.color);
      if (!field) {
        at.setXYZW(0, pr.x, pr.y, pr.z, 0);
        as.setXYZW(0, pr.r, pr.h, pr.m, 1);
      } else {
        const key = `${pr.x.toFixed(1)},${pr.z.toFixed(1)},${pr.r},${pr.m}`;
        if (key !== laid) {
          laid = key;
          for (let i = 0; i < n; i++) {
            const out = Math.sqrt((i + 0.6) / n);
            const a = i * 2.39996 + pr.m;
            const r = pr.r * (out + 0.05 * (chance(i, 1) - 0.5));
            const x = pr.x + Math.cos(a) * r;
            const z = pr.z + Math.sin(a) * r;
            spot.set([x, ground(x, z), z, out], i * 4);
          }
        }
        const c = camera.position;
        for (let i = 0; i < n; i++) off[i] = (spot[i * 4] - c.x) ** 2 + (spot[i * 4 + 2] - c.z) ** 2;
        order.sort((p, q) => off[q] - off[p]); // (the farthest first: they stand in front of one another)
        order.forEach((i, j) => {
          const lit = Math.min(1, Math.max(0, (pr.h * 1.25 - spot[i * 4 + 3]) * 5));
          const clear = Math.min(1, Math.max(0, (Math.sqrt(off[i]) - 6) / 4)); // (none in the lens)
          const big = 0.65 + 0.8 * chance(i, 3);
          at.setXYZW(j, spot[i * 4], spot[i * 4 + 1], spot[i * 4 + 2], spot[i * 4 + 3]);
          as.setXYZW(j, 1.5 * pr.ny * big * (0.4 + 0.6 * lit), 4.6 * pr.ny * big * lit + 0.01, i, lit * clear);
        });
      }
      at.needsUpdate = as.needsUpdate = true;
    },
  };
}

/** Scraps of it, still alight, coming down all round (x,y,z) out to `r`. */
function skyash(): Look {
  const N = 70;
  const uniforms = { uT: { value: 0 }, uA: { value: 1 }, uR: { value: 1 }, uO: { value: new THREE.Vector3() }, uC: { value: new THREE.Color() } };
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms,
    vertexShader: `
attribute float aN;
uniform float uT, uR;
uniform vec3 uO;
varying vec2 vUv;
varying float vLeft, vN;
${NOISE}
void main() {
  vUv = uv * 2.0 - 1.0;
  vN = aN;
  float a = aN * 2.39996, s = hash(vec2(aN, 3.0)), s2 = hash(vec2(aN, 7.0));
  float went = fract(s + uT * (0.13 + 0.09 * s2));
  vec3 at = uO + vec3(cos(a), 0.0, sin(a)) * uR * sqrt((aN + 0.5) / ${N}.0);
  at.y += (1.0 - went) * 17.0;
  at.xz += vec2(sin(uT * (0.7 + s) + aN), cos(uT * (0.6 + s2) + aN * 1.7)) * (0.7 + 1.1 * s);
  vLeft = 1.0 - went;
  // It tumbles as it comes.
  float r1 = uT * (1.2 + 2.0 * s) + aN, r2 = uT * (0.8 + 1.7 * s2) + aN * 2.1;
  // (None so near the lens as to fill it.)
  vec3 q = vec3(position.xy * (0.3 + 0.7 * s * s) * smoothstep(5.0, 11.0, distance(at, cameraPosition)), 0.0);
  q = vec3(q.x * cos(r2) - q.y * sin(r2), q.x * sin(r2) + q.y * cos(r2), 0.0);
  q = vec3(q.x, q.y * cos(r1), q.y * sin(r1));
  gl_Position = projectionMatrix * viewMatrix * vec4(at + q, 1.0);
}`,
    fragmentShader: `
varying vec2 vUv;
varying float vLeft, vN;
uniform float uT, uA;
uniform vec3 uC;
${NOISE}
void main() {
  float f = 0.15 + 0.8 * min(1.0, vLeft * 1.6) - length(vUv) * 0.75 + 0.9 * (noise(vUv * 2.3 + vN * 5.0, 4096.0) - 0.5);
  if (f < 0.0) discard;
  float lip = exp(-f * 11.0);
  vec3 col = mix(vec3(0.02, 0.008, 0.03), mix(uC, vec3(1.0), 0.5 * lip), lip);
  float al = uA * smoothstep(0.0, 0.12, vLeft) * smoothstep(1.0, 0.9, vLeft);
  gl_FragColor = vec4(col * al * (1.0 + lip), al);
}`,
  });
  const m = new THREE.Mesh(numbered(copies(new THREE.PlaneGeometry(1, 1), N), N), mat);
  m.frustumCulled = false;
  m.renderOrder = 6;
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01;
      uniforms.uT.value = t;
      uniforms.uA.value = pr.a;
      uniforms.uR.value = pr.r;
      uniforms.uO.value.set(pr.x, pr.y, pr.z);
      screen(uniforms.uC, pr.color);
    },
  };
}
