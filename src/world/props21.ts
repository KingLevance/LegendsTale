// What Rend Reality (rend.ts) is made of: the other world, painted by the way you look at it; the tear it's first seen
// through, and the tear it goes in two by; and the hands that do the tearing. See cutaway.ts for what each kind's numbers
// mean. (These shaders write the screen's own colours.)

import * as THREE from 'three';
import type { PropKind } from './cutaway';
import { NOISE } from './noise';
import type { Look } from './props2';
import { LAID } from './props7';
import { SUN } from './rend';

export const lookFor21 = (kind: PropKind): Look | null => (kind === 'rend' ? rend() : kind === 'titanhand' ? titanhand() : null);

const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const v3 = new THREE.Vector3();
const m4 = new THREE.Matrix4();

/** The tear as it is this frame, for the hands that reach through it: they're only seen where it's open. */
const RIFT = { uO: { value: new THREE.Vector3() }, uN: { value: new THREE.Vector3(0, 0, 1) }, uL: { value: 1 }, uW: { value: 1 }, uOpen: { value: 0 }, uWay: { value: 0 } };

/** The edge of the tear. `p`: metres from its middle, across and up. Less than nothing inside it. */
const GASH = `
uniform vec3 uO, uN;
uniform float uL, uW, uOpen;
/** How far each lip has been drawn back at a height. */
float drawn(float y) { float v = clamp(y / uL, -1.0, 1.0); return uOpen * uW * pow(max(0.0, 1.0 - v * v), 0.62); }
float gash(vec2 p, out float side) {
  float v = p.y / uL;
  float mid = uL * 0.05 * (noise(vec2(v * 2.3 + 9.0, 3.0), 4096.0) - 0.5) + uL * 0.03 * (noise(vec2(v * 11.0 + 5.0, 7.0), 4096.0) - 0.5);
  float x = p.x - mid;
  side = x < 0.0 ? -1.0 : 1.0;
  float fine = noise(vec2(p.y * 1.9 + side * 31.0, 1.0), 4096.0) + 0.4 * noise(vec2(p.y * 4.1 + side * 17.0, 2.0), 4096.0);
  float rip = pow(noise(vec2(p.y * 1.3 + side * 53.0, 5.0), 4096.0), 6.0);
  float w = drawn(p.y);
  w += sqrt(max(0.0, w)) * (0.5 * (fine - 0.7) + 1.1 * rip);
  return abs(x) - max(w, 0.0) + max(0.0, abs(v) - 1.0) * uL * 3.0;
}`;

/** The other world, the way `d` from `eye`: a sky of torn cloth, a black sun, and a still black sea they lie in. */
const REALM = `
uniform vec3 uFwd;
uniform float uT, uFed, uSea, uWave;
uniform vec3 uWaveAt;
vec3 heaven(vec3 d, float blur) {
  vec3 rt = vec3(-uFwd.z, 0.0, uFwd.x);
  float el = asin(clamp(d.y, -1.0, 1.0));
  float az = atan(dot(d, rt), dot(d, uFwd));
  vec2 p = vec2(az * cos(el), el - ${SUN.high.toFixed(3)});
  float R = ${SUN.wide.toFixed(3)} * (1.0 + 0.14 * uFed);
  float r = length(p) / R;
  float ang = atan(p.y, p.x);
  float lit = exp(-max(0.0, r - 1.0) * 0.5);
  vec3 c = mix(vec3(0.25, 0.008, 0.016), vec3(0.02, 0.0, 0.01), smoothstep(0.0, 0.55, d.y));
  c += vec3(0.5, 0.035, 0.025) * lit + vec3(0.42, 0.035, 0.02) * exp(-abs(el) * 14.0);
  // Its clouds hang in strips, and are drawn round toward the sun.
  float tw = 1.5 / (0.8 + r * 0.55);
  mat2 m = mat2(cos(tw), -sin(tw), sin(tw), cos(tw));
  vec2 q = m * p;
  float n = noise(q * vec2(1.7, 7.0) + vec2(uT * 0.05, 20.0), 4096.0) * 0.6 + noise(q * vec2(6.0, 26.0) + vec2(uT * 0.11, 50.0), 4096.0) * 0.4;
  float cloth = smoothstep(0.42, 0.66, n) * smoothstep(1.0, 2.1, r);
  float hem = smoothstep(0.4, 0.49, n) * (1.0 - smoothstep(0.49, 0.6, n)) * smoothstep(1.0, 2.1, r) * smoothstep(-0.02, 0.12, d.y);
  c = mix(c, vec3(0.035, 0.002, 0.01), cloth * 0.86);
  c += vec3(1.0, 0.2, 0.1) * hem * (0.03 + 0.5 * lit);
  // Fire off the rim of it, streaming.
  float a6 = ang * 2.5465; // (sixteen to the turn)
  float fil = noise(vec2(a6 + 16.0, r * 1.6 - uT * 0.55), 16.0) * 0.6 + noise(vec2(a6 * 3.0 + 48.0, r * 2.6 - uT * 0.9), 48.0) * 0.4;
  float out1 = max(0.0, r - 1.0);
  float fire = exp(-out1 * (3.4 - 2.2 * fil)) * smoothstep(0.28, 0.72, fil + 0.32 * exp(-out1 * 6.0));
  c += (vec3(1.0, 0.16, 0.06) * fire * 1.25 + vec3(1.0, 0.62, 0.45) * exp(-out1 * 13.0) * (0.55 + 0.6 * fil)) * step(1.0, r) * (1.0 + 0.7 * uFed);
  float bead = exp(-pow((ang - 2.2) * 2.6, 2.0));
  float px = fwidth(r) + 0.004 + 0.3 * blur;
  c = mix(c, vec3(0.012, 0.0, 0.004) + vec3(0.16, 0.0, 0.015) * pow(min(r, 1.0), 9.0), 1.0 - smoothstep(1.0 - px, 1.0 + px, r));
  c += vec3(1.0, 0.8, 0.68) * exp(-pow((r - 1.01) / (0.016 + 0.03 * bead), 2.0)) * (0.75 + 1.2 * bead) * (1.0 - blur);
  return c;
}
vec3 realm(vec3 d, vec3 eye) {
  if (d.y > 0.0) return heaven(d, 0.0);
  // The sea: the same sky upside down in it, drawn out long and broken by what little moves it.
  float h = max(0.3, eye.y - uSea);
  float far = h / max(0.0015, -d.y);
  vec2 w = eye.xz + d.xz * far;
  float calm = exp(-far * 0.012);
  float a = noise(w * vec2(0.55, 0.55) + uT * 0.35, 4096.0) - 0.5;
  float b = noise(w * vec2(1.9, 1.9) - uT * 0.5, 4096.0) - 0.5;
  float ring = distance(w, uWaveAt.xz) - uWave;
  float surge = exp(-ring * ring * 0.35) * uWaveAt.y * step(0.01, uWave);
  vec3 up = normalize(vec3(d.x + (a * 0.06 + b * 0.03) * calm, -d.y + 0.004 + (0.16 * a + 0.2 * b) * calm + 0.3 * surge * sin(ring * 2.6), d.z));
  float glance = 0.16 + 0.72 * pow(1.0 + d.y, 5.0);
  return heaven(up, 1.0) * glance + vec3(0.9, 0.12, 0.08) * surge * 0.5;
}`;

function rend(): Look {
  const own = { uT: { value: 0 }, uA: { value: 1 }, uFed: { value: 0 }, uDrawn: { value: 0 }, uSlip: { value: 0 }, uGap: { value: 0 }, uSea: { value: 0 }, uWave: { value: 0 }, uWaveAt: { value: new THREE.Vector3() }, uFwd: { value: new THREE.Vector3(0, 0, 1) }, uWay: { value: 0 } };
  const uniforms = { ...own, uO: RIFT.uO, uN: RIFT.uN, uL: RIFT.uL, uW: RIFT.uW, uOpen: RIFT.uOpen };
  const dome = new THREE.ShaderMaterial({
    ...LAID,
    side: THREE.BackSide,
    uniforms,
    vertexShader: `
varying vec3 vD;
void main() { vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 40.0, 1.0); gl_Position.z = gl_Position.w * 0.99995; }`,
    fragmentShader: `
varying vec3 vD;
uniform float uDrawn, uSlip, uGap;
${NOISE}
${REALM}
void main() {
  vec3 d = normalize(vD);
  if (uDrawn < 0.001) { gl_FragColor = vec4(realm(d, cameraPosition), 1.0); return; }
  // Cut across, through the sun, not quite level; and each half gone its own way.
  vec3 rt = vec3(-uFwd.z, 0.0, uFwd.x);
  float el = asin(clamp(d.y, -1.0, 1.0));
  float az = atan(dot(d, rt), dot(d, uFwd));
  float off = el - ${SUN.high.toFixed(3)} - 0.16 * sin(az);
  float side = off < 0.0 ? -1.0 : 1.0;
  float gap = uGap * (1.0 + 0.5 * sin(az));
  float d1 = abs(off) - gap;
  float px = fwidth(off);
  if (d1 < -px) discard;
  el -= side * gap;
  az += side * uSlip;
  vec3 at = vec3(uFwd.x * cos(az) + rt.x * sin(az), 0.0, uFwd.z * cos(az) + rt.z * sin(az)) * cos(el);
  at.y = sin(el);
  vec3 c = realm(at, cameraPosition);
  float there = smoothstep(0.0, 0.12, uDrawn * 3.0 - 1.5 - az + side * uSlip);
  float edge = max(0.0, d1);
  c = mix(c, vec3(1.0, 0.96, 0.92), there * exp(-pow(edge / max(px * 1.1, 0.0016 + 0.004 * smoothstep(0.0, 0.03, uGap)), 2.0)));
  c += vec3(0.75, 0.88, 1.0) * there * exp(-edge * 46.0) * (0.25 + 0.4 * smoothstep(0.0, 0.05, uGap));
  gl_FragColor = vec4(c, 1.0);
}`,
  });
  const sheet = new THREE.ShaderMaterial({
    ...LAID,
    uniforms,
    vertexShader: `
varying vec3 vW;
varying vec2 vP;
uniform vec3 uO, uN;
uniform vec2 uSize;
void main() {
  vP = position.xy * uSize;
  vec3 rt = vec3(uN.z, 0.0, -uN.x);
  vW = uO + rt * vP.x + vec3(0.0, vP.y, 0.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}`,
    fragmentShader: `
varying vec3 vW;
varying vec2 vP;
uniform float uWay, uA;
${NOISE}
${GASH}
${REALM}
void main() {
  float side;
  float d = gash(vP, side);
  float px = fwidth(d) + 0.0005;
  float fold = 0.1 + 0.085 * drawn(vP.y) * (0.6 + 0.8 * noise(vec2(vP.y * 1.1 + side * 7.0, 11.0), 4096.0));
  float open = smoothstep(0.0, 0.04, uOpen);
  vec3 rt = vec3(uN.z, 0.0, -uN.x);
  // What's folded back along the lip is the back of the cloth, lit by whatever it's been opened on.
  float k = clamp(d / fold, 0.0, 1.0);
  float weave = 0.75 + 0.5 * noise(vec2(vP.y * 3.0, d * 9.0 + side * 5.0), 4096.0);
  float roll = sin(k * 3.1416);
  float inLip = smoothstep(-px, px, d) * (1.0 - smoothstep(fold - px, fold + px, d)) * open;
  float line = exp(-pow(d / (0.05 + 0.012 * uL * (1.0 - open)), 2.0));
  if (uWay < 1.5) {
    // The world's been torn, and the other's behind it.
    float inside = 1.0 - smoothstep(-px, px, d);
    vec3 c = realm(normalize(vW - cameraPosition), cameraPosition) * inside;
    vec3 lip = mix(vec3(0.85, 0.12, 0.07), vec3(0.09, 0.012, 0.02), k) * weave + vec3(1.0, 0.45, 0.3) * roll * 0.35 * (1.0 - k);
    float a = max(inside, inLip);
    c = mix(c, lip, inLip);
    float halo = exp(-max(d, 0.0) * (1.1 + 1.6 * (1.0 - open))) * (0.38 + 0.12 * sin(uT * 19.0));
    c += vec3(1.0, 0.07, 0.05) * halo * (1.0 - inside) * (1.0 - 0.7 * inLip) + vec3(1.0, 0.82, 0.74) * line;
    gl_FragColor = vec4(c, max(a, min(1.0, line))) * uA;
  } else {
    // It's the other that's torn, and home's behind it: each half goes off with what was painted on it.
    float gone = smoothstep(px, -px, d);
    vec3 at = vW - rt * side * drawn(vP.y);
    vec3 c = realm(normalize(at - cameraPosition), cameraPosition);
    // (Pulled about by the hands before it gives.)
    c *= 1.0 - 0.55 * exp(-max(0.0, d - fold) * 1.6) * open;
    vec3 lip = mix(vec3(1.0, 0.93, 0.82), vec3(0.34, 0.17, 0.17), k) * weave * (0.7 + 0.4 * roll);
    c = mix(c, lip, inLip);
    float glare = exp(-max(0.0, d) * 2.4) * (1.0 - inLip) * 0.5 * step(0.001, uOpen);
    c += vec3(1.0, 0.86, 0.72) * (glare + line * 1.4);
    float a = 1.0 - gone * open;
    float spill = exp(d * 3.0) * gone * open * 0.5;
    if (a + spill < 0.04) discard;
    gl_FragColor = vec4(c * a + vec3(1.0, 0.95, 0.86) * spill, a) * uA;
  }
}`,
  });
  const size = { value: new THREE.Vector2(1, 1) };
  sheet.uniforms.uSize = size;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), dome);
  const flat = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), sheet);
  ball.frustumCulled = flat.frustumCulled = false;
  ball.renderOrder = -9;
  flat.renderOrder = -7;
  const g = new THREE.Group();
  g.add(ball, flat);
  return {
    obj: g,
    pose(pr, t) {
      g.visible = pr.a > 0.01;
      const way = Math.round(pr.m);
      ball.visible = way === 0;
      flat.visible = way !== 0;
      own.uT.value = t;
      own.uA.value = pr.a;
      own.uWay.value = way;
      own.uFwd.value.set(Math.sin(pr.k), 0, Math.cos(pr.k));
      own.uSea.value = pr.ty;
      if (way === 0) {
        own.uFed.value = pr.h;
        own.uWave.value = pr.r;
        own.uWaveAt.value.set(pr.tx, Math.max(0, 1 - pr.r / 40), pr.tz);
        [own.uDrawn.value, own.uSlip.value, own.uGap.value] = [Math.max(0, pr.ny - 1), pr.nx, pr.nz];
        return;
      }
      own.uWave.value = 0;
      own.uFed.value = way === 2 ? 1 : 0;
      RIFT.uO.value.set(pr.x, pr.y, pr.z);
      RIFT.uN.value.set(pr.nx, 0, pr.nz).normalize();
      RIFT.uL.value = Math.max(0.01, pr.r);
      RIFT.uW.value = pr.tz;
      RIFT.uOpen.value = pr.h;
      // (There's mist and the like out behind the picture, that'd be drawn over it.)
      sheet.depthWrite = way === 2;
      if (way === 2) size.value.set(30, 26);
      else size.value.set(pr.tz * 1.5 + 5, pr.r * 1.12 + 1);
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// The hands.

/** A great clawed hand and its arm, laid out flat: the wrist at nothing, the fingers up +y, the palm toward +z, the arm down
    -y (one long, stretched as it's needed). Each finger's laid out straight, and bent at its knuckles as it's drawn. */
const TITAN = (() => {
  const at: number[] = []; // where it is (arm and palm), or: along the finger, off to its side, off its back
  const nm: number[] = [];
  const base: number[] = []; // the finger's root, and how it splays (length 0: no finger)
  const len: number[] = [];
  const horn: number[] = []; // 1: claw or spike
  const idx: number[] = [];
  const tube = (rings: { y: number; w: number; d: number; x?: number; z?: number }[], sides: number, b: number[], l: number, hornFrom = 9) => {
    const s0 = at.length / 3;
    rings.forEach((r, i) => {
      for (let j = 0; j <= sides; j++) {
        const a = (j / sides) * Math.PI * 2;
        const c = Math.cos(a);
        const s = Math.sin(a);
        at.push((r.x ?? 0) + c * r.w, r.y, (r.z ?? 0) + s * r.d);
        const p = rings[Math.max(0, i - 1)];
        const q = rings[Math.min(rings.length - 1, i + 1)];
        const slope = -(q.w - p.w) / Math.max(1e-3, Math.abs(q.y - p.y));
        v1.set(c / Math.max(r.w, 0.01), 0, s / Math.max(r.d, 0.01)).normalize();
        v1.y = Math.max(-2, Math.min(2, slope)) * Math.sign(q.y - p.y || 1);
        v1.normalize();
        nm.push(v1.x, v1.y, v1.z);
        base.push(...b);
        len.push(l);
        horn.push(i >= hornFrom ? 1 : 0);
        if (i < rings.length - 1 && j < sides) {
          const k = s0 + i * (sides + 1) + j;
          idx.push(k, k + sides + 1, k + 1, k + 1, k + sides + 1, k + sides + 2);
        }
      }
    });
  };
  // The arm: gaunt at the wrist, corded, heavier as it goes back.
  tube([{ y: -1, w: 0.3, d: 0.28 }, { y: -0.75, w: 0.36, d: 0.33 }, { y: -0.5, w: 0.38, d: 0.35 }, { y: -0.28, w: 0.33, d: 0.29 }, { y: -0.12, w: 0.24, d: 0.2 }, { y: -0.04, w: 0.19, d: 0.145 }, { y: 0, w: 0.18, d: 0.13 }], 12, [0, 0, 0, 0], 0);
  // The palm, wedge-shaped, the knuckles standing out along the back of it.
  tube([{ y: -0.02, w: 0.18, d: 0.13 }, { y: 0.08, w: 0.225, d: 0.14 }, { y: 0.2, w: 0.27, d: 0.135 }, { y: 0.32, w: 0.295, d: 0.115 }, { y: 0.41, w: 0.28, d: 0.09 }, { y: 0.46, w: 0.22, d: 0.04 }], 14, [0, 0, 0, 0], 0);
  const finger = (x: number, y: number, splay: number, l: number, r: number, z = -0.01) => {
    const rows: { y: number; w: number; d: number; z?: number }[] = [];
    const add = (k: number, f: number, zz = 0) => rows.push({ y: k * l, w: r * f, d: r * f * 1.08, z: zz * r });
    add(-0.08, 1.1);
    add(0.02, 1.28, -0.15);
    add(0.12, 0.95);
    add(0.28, 0.84);
    add(0.37, 1.04, -0.1);
    add(0.43, 1.1, -0.15);
    add(0.5, 0.86);
    add(0.62, 0.74);
    add(0.69, 0.92, -0.1);
    add(0.75, 0.92, -0.15);
    add(0.82, 0.72);
    add(0.86, 0.66, -0.1); // the claw
    add(0.95, 0.5, 0.02);
    add(1.08, 0.28, 0.3);
    add(1.2, 0.02, 0.75);
    tube(rows, 8, [x, y, z, splay], l, 11);
  };
  finger(-0.225, 0.385, -0.2, 0.46, 0.07);
  finger(-0.078, 0.425, -0.06, 0.58, 0.078);
  finger(0.078, 0.425, 0.06, 0.55, 0.077);
  finger(0.222, 0.385, 0.2, 0.42, 0.066);
  finger(0.215, 0.12, 0.92, 0.42, 0.086, 0.03);
  // Spikes down the back of the arm and one on each knuckle.
  const spike = (x: number, y: number, z: number, r: number, h: number, back: number) => {
    const s0 = at.length / 3;
    for (let i = 0; i < 2; i++)
      for (let j = 0; j <= 5; j++) {
        const a = (j / 5) * Math.PI * 2;
        at.push(x + Math.cos(a) * r * (1 - i), y + Math.sin(a) * r * 1.8 * (1 - i) - back * h * i, z - h * i);
        nm.push(Math.cos(a) * 0.9, Math.sin(a) * 0.9, -0.35);
        base.push(0, 0, 0, 0);
        len.push(0);
        horn.push(i ? 1 : 0.6);
        if (!i && j < 5) idx.push(s0 + j, s0 + j + 6, s0 + j + 1, s0 + j + 1, s0 + j + 6, s0 + j + 7);
      }
  };
  for (let i = 0; i < 6; i++) spike((i % 2 ? 1 : -1) * 0.03, -0.1 - i * 0.14, -0.1 - i * 0.042, 0.035 + i * 0.008, 0.13 + i * 0.02, 0.45);
  [-0.19, -0.07, 0.06, 0.18].forEach((x) => spike(x, 0.39, -0.06, 0.022, 0.075, 0.5));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nm, 3));
  geo.setAttribute('aBase', new THREE.Float32BufferAttribute(base, 4));
  geo.setAttribute('aLen', new THREE.Float32BufferAttribute(len, 1));
  geo.setAttribute('aHorn', new THREE.Float32BufferAttribute(horn, 1));
  geo.setIndex(idx);
  return geo;
})();

function titanhand(): Look {
  const own = { uT: { value: 0 }, uA: { value: 1 }, uHeat: { value: 0 }, uCurl: { value: 0 }, uArm: { value: 1 }, uSide: { value: 1 }, uClip: { value: 0 }, uLight: { value: new THREE.Vector3(0, 1, 0) }, uSeed: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    fog: false,
    side: THREE.DoubleSide,
    transparent: true,
    uniforms: { ...own, uO: RIFT.uO, uN: RIFT.uN, uL: RIFT.uL, uW: RIFT.uW, uOpen: RIFT.uOpen },
    vertexShader: `
attribute vec4 aBase;
attribute float aLen, aHorn;
uniform float uCurl, uArm, uSide, uT, uClip, uSeed;
uniform vec3 uO, uN;
varying vec3 vN2, vW, vAt;
varying float vHorn;
void main() {
  vec3 p = position, n = normal;
  vAt = position + vec3(aBase.xy, uSeed) * 3.0;
  vHorn = aHorn;
  if (aLen > 0.0) {
    // Bent at each knuckle, the rest of the finger going with it. (Each a little behind the next, so it closes like a hand.)
    float late = abs(aBase.x) * 0.8;
    float c = clamp(uCurl * 1.15 - late * 0.3, -0.12, 1.1) + 0.035 * sin(uT * 2.1 + aBase.x * 17.0);
    float thumb = step(0.6, aBase.w);
    float a1 = c * mix(1.05, 0.55, thumb), a2 = a1 + c * mix(1.35, 0.75, thumb), a3 = a2 + c * mix(0.95, 0.7, thumb);
    float s = position.y, l1 = aLen * 0.42, l2 = aLen * 0.32;
    float s1 = min(s, l1), s2 = clamp(s - l1, 0.0, l2), s3 = max(0.0, s - l1 - l2);
    vec2 q = s1 * vec2(cos(a1), sin(a1)) + s2 * vec2(cos(a2), sin(a2)) + s3 * vec2(cos(a3), sin(a3));
    // (Turning over the width of the knuckle, not all at once.)
    float w = aLen * 0.07;
    float a = a1 + (a2 - a1) * smoothstep(l1 - w, l1 + w, s) + (a3 - a2) * smoothstep(l1 + l2 - w, l1 + l2 + w, s);
    q += position.z * vec2(-sin(a), cos(a));
    vec2 nq = n.y * vec2(cos(a), sin(a)) + n.z * vec2(-sin(a), cos(a));
    float cs = cos(aBase.w), sn = sin(aBase.w);
    p = vec3(aBase.x + position.x * cs + q.x * sn, aBase.y - position.x * sn + q.x * cs, aBase.z + q.y);
    n = vec3(n.x * cs + nq.x * sn, -n.x * sn + nq.x * cs, nq.y);
  } else if (p.y < 0.0) {
    // (A long arm's a stout one, or it'd be a pole.)
    p.xz *= 1.0 + min(1.0, -p.y * 2.0) * min(1.0, uArm * 0.09);
    p.y *= uArm;
    vAt.y = p.y * 3.0;
  }
  p.x *= uSide;
  n.x *= uSide;
  vec4 w4 = modelMatrix * vec4(p, 1.0);
  vW = w4.xyz;
  vN2 = normalize(mat3(modelMatrix) * n);
  gl_Position = projectionMatrix * viewMatrix * w4;
  if (uClip > 0.5) {
    // Coming through the tear: as near as the tear is, so that nothing that's behind that is in front of it.
    vec3 e = vW - cameraPosition;
    float into = dot(uO - cameraPosition, uN) / min(-0.001, dot(e, uN));
    if (into < 1.0 && into > 0.0) {
      vec4 on = projectionMatrix * viewMatrix * vec4(cameraPosition + e * into, 1.0);
      gl_Position.z = mix(on.z / on.w, gl_Position.z / gl_Position.w, 0.03) * gl_Position.w;
    }
  }
}`,
    fragmentShader: `
varying vec3 vN2, vW, vAt;
varying float vHorn;
uniform float uT, uA, uHeat, uClip;
uniform vec3 uLight;
${NOISE}
${GASH}
void main() {
  if (uClip > 0.5) {
    float behind = dot(vW - uO, uN);
    if (behind < 0.0) {
      vec3 e = vW - cameraPosition;
      vec3 q = cameraPosition + e * (dot(uO - cameraPosition, uN) / dot(e, uN)) - uO;
      float side;
      if (gash(vec2(dot(q, vec3(uN.z, 0.0, -uN.x)), q.y), side) > 0.0) discard;
    }
  }
  vec3 n = normalize(vN2), v = normalize(cameraPosition - vW);
  if (dot(n, v) < 0.0) n = -n;
  float grain = noise(vAt.xy * vec2(9.0, 7.0) + vAt.z * 5.0, 4096.0);
  float vein = abs(noise(vAt.xy * vec2(5.0, 2.6) + vAt.z * 6.0 + 40.0, 4096.0) - 0.5);
  float split = (1.0 - smoothstep(0.0, 0.04, vein)) * (1.0 - vHorn) * smoothstep(0.35, 0.7, noise(vAt.xy * 1.7 + 9.0, 4096.0));
  float lit = max(0.0, dot(n, uLight));
  float up = 0.5 + 0.5 * n.y;
  vec3 hide = mix(vec3(0.12, 0.05, 0.075), vec3(0.23, 0.09, 0.115), grain);
  hide = mix(hide, vec3(0.05, 0.035, 0.045), vHorn);
  vec3 c = hide * (0.35 + 0.5 * up + 1.5 * lit * vec3(1.0, 0.4, 0.32));
  c += vec3(1.0, 0.7, 0.6) * pow(max(0.0, dot(reflect(-uLight, n), v)), 18.0) * (0.12 + 0.6 * vHorn);
  float rim = pow(1.0 - max(0.0, dot(n, v)), 2.6);
  c += vec3(1.0, 0.2, 0.13) * rim * (1.0 + 0.35 * uHeat);
  c += mix(vec3(0.75, 0.04, 0.02), vec3(1.0, 0.5, 0.2), uHeat) * split * (0.25 + (0.8 + 0.25 * sin(uT * 6.0 + vAt.y * 2.0)) * uHeat);
  gl_FragColor = vec4(c, uA);
}`,
  });
  const m = new THREE.Mesh(TITAN, mat);
  m.frustumCulled = false;
  m.renderOrder = -5;
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01;
      v2.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z);
      const arm = v2.length() || 1;
      v2.divideScalar(arm);
      v3.set(pr.nx, pr.ny, pr.nz);
      v3.addScaledVector(v2, -v3.dot(v2)).normalize();
      v1.crossVectors(v2, v3);
      m4.makeBasis(v1, v2, v3);
      m.quaternion.setFromRotationMatrix(m4);
      m.position.set(pr.tx, pr.ty, pr.tz);
      m.scale.setScalar(pr.r);
      own.uT.value = t;
      own.uA.value = pr.a;
      own.uHeat.value = pr.k;
      own.uCurl.value = pr.h;
      own.uArm.value = arm / pr.r;
      own.uSide.value = pr.m < 0 ? -1 : 1;
      own.uSeed.value = pr.m < 0 ? 5 : 0;
      own.uClip.value = Math.abs(pr.m) > 1.5 ? 1 : 0;
      own.uLight.value.set(-v3.x * 0.5, 0.75, -v3.z * 0.5).normalize();
    },
  };
}
