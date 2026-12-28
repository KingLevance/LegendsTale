// What Nightmother (nightmother.ts) is seen by: the eye the black sun turns out to be, and the eyes of all the others, in the
// dark. See cutaway.ts for what the numbers mean. (These shaders write the screen's own colours.)

import * as THREE from 'three';
import type { PropKind } from './cutaway';
import { NOISE } from './noise';
import type { Look } from './props2';
import { LAID, screen } from './props7';

export const lookFor32 = (kind: PropKind): Look | null => (kind === 'greateye' ? greateye() : kind === 'manyeyes' ? manyeyes() : null);

/** Turned to the lens, `uSize` from its middle to its edge. */
const TO_EYE = `
varying vec2 vUv;
uniform float uSize;
void main() { vUv = uv * 2.0 - 1.0; vec4 c = viewMatrix * modelMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy * 2.0 * uSize; gl_Position = projectionMatrix * c; }`;
const board = (mat: THREE.ShaderMaterial, order: number) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  m.frustumCulled = false;
  m.renderOrder = order;
  return m;
};

function greateye(): Look {
  const WIDE = 7.5;
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uSize: { value: 1 }, uTo: { value: 0 }, uLid: { value: 1 }, uLook: { value: new THREE.Vector2() }, uC: { value: new THREE.Color() } },
    vertexShader: TO_EYE,
    fragmentShader: `
varying vec2 vUv;
uniform float uT, uA, uTo, uLid;
uniform vec2 uLook;
uniform vec3 uC;
${NOISE}
void main() {
  // (One is as far as the sun was from its middle to its edge.)
  vec2 p = vUv * ${WIDE.toFixed(1)};
  float t1 = 0.14;
  p = mat2(cos(t1), sin(t1), -sin(t1), cos(t1)) * p;
  vec3 white = mix(uC, vec3(1.0), 0.86);
  vec2 o = p - uLook * uTo;

  // The iris: fibres of light running out from the black of it, hot next to that and gone dark at the rim.
  float d = length(o);
  vec2 way = o / max(d, 0.001);
  float R = mix(1.1, 2.45, uTo);
  float k = clamp((d - 0.35) / (R - 0.35), 0.0, 1.0);
  float fib = noise(way * 13.0 + vec2(d * 0.8, 0.0), 4096.0) * 0.55 + noise(way * 34.0 + vec2(0.0, d * 1.7 - uT * 0.25), 4096.0) * 0.45;
  float ring = noise(vec2(d * 5.0 - uT * 0.35, 4.0), 4096.0);
  vec3 iris = mix(white, uC, smoothstep(0.0, 0.55, k)) * (0.35 + 1.5 * smoothstep(0.3, 0.8, fib)) * (1.15 - 0.75 * k) * (0.75 + 0.5 * ring);
  iris = mix(iris, vec3(0.03, 0.006, 0.06), smoothstep(0.74, 1.0, k));
  float in_ = 1.0 - smoothstep(R - 0.06, R + 0.05, d);
  // Round that, the rest of the eye: nearly black, and wet.
  float vein = 1.0 - smoothstep(0.0, 0.09, abs(noise(p * 2.1 + 6.0, 4096.0) - 0.5));
  vec3 col = vec3(0.028, 0.01, 0.05) + uC * (0.3 * exp(-max(0.0, d - R) * 1.6) + 0.13 * vein);
  col = mix(col, iris, in_);
  // The black of it: round when it was a sun, a slit now.
  float slit = mix(0.96, 0.27, uTo) * (1.0 - pow(abs(o.y) / mix(0.97, 2.15, uTo), 2.0)) - abs(o.x);
  float hole = mix(1.0 - d, slit, uTo);
  col = mix(col, vec3(0.004, 0.0, 0.01), smoothstep(-0.03, 0.03, hole));
  col += white * exp(-pow(hole * 15.0, 2.0)) * 0.85 * (1.0 - 0.5 * smoothstep(1.2, 2.2, abs(o.y)));
  // (A light caught on it.)
  col += vec3(1.0) * exp(-dot(o - vec2(-0.85, 1.0), o - vec2(-0.85, 1.0)) * 13.0) * 0.8 * uTo;

  // The lids, the upper one heavy at the inner end: it isn't pleased.
  float q = p.x / 4.7;
  float along = max(0.0, 1.0 - q * q);
  float upper = uLid * (2.0 * pow(along, 0.8) - 0.2 * p.x) - p.y;
  float under = p.y + uLid * 1.65 * along;
  float inside = min(upper, under) - 0.06;
  float bulge = noise(p * 0.8 + 3.0, 4096.0);
  // Skin round it, in scales, each edged with what light there is, smaller the nearer the eye.
  float far = max(0.0, -inside);
  vec2 s = vec2(atan(p.y, p.x) * (5.0 + 1.0 * floor(far * 1.55)), far * 1.55);
  float row = floor(s.y);
  s.x += 0.5 * mod(row, 2.0) + row * 0.37;
  vec2 f = vec2(fract(s.x) - 0.5, fract(s.y));
  float e = 1.0 - length(vec2(f.x * 1.75, f.y - 0.12) );
  float edge = exp(-abs(e - 0.12) * 15.0);
  float lit = exp(-far * 0.62);
  vec3 skin = vec3(0.035, 0.018, 0.06) * (0.5 + 0.9 * smoothstep(0.0, 0.8, e)) + uC * edge * 0.5 * lit * (0.4 + bulge) + uC * 0.16 * lit;
  skin += white * exp(-far * 9.0) * 0.55;
  float open = smoothstep(-0.03, 0.03, inside);
  col *= 1.0 - 0.55 * exp(-max(0.0, upper) * 1.7) * uTo; // (the shade of the lid on it)
  col = mix(skin, col, open);
  float there = 1.0 - smoothstep(4.0, 7.2, length(p * vec2(0.86, 1.25)) + 1.4 * (bulge - 0.5));
  // (Coming out of what it was: the sun first, and the rest of it out from there.)
  float a = there * smoothstep(0.0, 1.0, uTo * 5.0 - max(0.0, d - 1.0) * 0.9 + 0.1) * uA;
  if (a < 0.004) discard;
  gl_FragColor = vec4(col * a, a);
}`,
  });
  const m = board(mat, 5);
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01 && pr.h > 0.001;
      m.position.set(pr.x, pr.y, pr.z);
      const u = mat.uniforms;
      u.uT.value = t;
      u.uA.value = pr.a;
      u.uSize.value = pr.r * WIDE;
      u.uTo.value = pr.h;
      u.uLid.value = pr.k;
      (u.uLook.value as THREE.Vector2).set(pr.nx, pr.ny);
      screen(u.uC, pr.color);
    },
  };
}

function manyeyes(): Look {
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uSize: { value: 1 }, uTo: { value: 0 }, uShut: { value: 0 }, uC: { value: new THREE.Color() } },
    vertexShader: TO_EYE,
    fragmentShader: `
varying vec2 vUv;
uniform float uT, uA, uTo, uShut;
uniform vec3 uC;
${NOISE}
void main() {
  vec3 col = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    float n = float(i), h = hash(vec2(n * 3.1, 5.0)), h2 = hash(vec2(n * 7.7, 2.0));
    // Two by two, all round, none of them the same way off.
    float a = (n * 3.0 + 0.5) * 0.7853982 + 0.35 * (h - 0.5);
    vec2 c = vec2(cos(a) * (0.6 + 0.22 * h2), sin(a) * (0.36 + 0.13 * h)) + 0.008 * vec2(sin(uT * 1.1 + n), cos(uT * 0.9 + n * 2.0));
    float s = 0.036 + 0.03 * h2;
    // (Each opens, and blinks once, in its own time.)
    float open = clamp((uTo - n) * 2.2, 0.0, 1.0) * (1.0 - uShut);
    open *= 1.0 - exp(-pow((uTo - n - 3.2 - h) * 5.0, 2.0));
    vec2 p = (vUv - c) / s;
    float tip = (h - 0.5) * 0.5;
    p = mat2(cos(tip), -sin(tip), sin(tip), cos(tip)) * p;
    vec2 e = vec2(abs(p.x) - 0.95, p.y);
    e = mat2(0.93, 0.36, -0.36, 0.93) * e;
    float f = open * 0.34 * (1.0 - pow(abs(e.x) / 0.6, 2.0)) - abs(e.y);
    float in_ = smoothstep(-0.02, 0.05, f);
    float pupil = smoothstep(0.1, 0.05, abs(e.x) + 0.25 * abs(e.y));
    col += mix(uC, vec3(1.0), 0.6) * in_ * (1.0 - 0.95 * pupil);
    col += uC * exp(-dot(e, e) * 2.6) * 0.5 * open;
  }
  gl_FragColor = vec4(col * uA, 0.0);
}`,
  });
  const m = board(mat, 7);
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01 && pr.h > 0.001;
      m.position.set(pr.x, pr.y, pr.z);
      const u = mat.uniforms;
      u.uT.value = t;
      u.uA.value = pr.a;
      u.uSize.value = pr.r;
      u.uTo.value = pr.h;
      u.uShut.value = pr.k;
      screen(u.uC, pr.color);
    },
  };
}
