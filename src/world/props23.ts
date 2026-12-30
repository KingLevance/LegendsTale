// What Tidewyrm (tidewyrm.ts) is made of: a sea over the whole field and the night over that, the wyrm, water thrown up in
// crowns and columns, a ball of it to be held in, and rain. See cutaway.ts for what each kind's numbers mean. (These shaders
// write the screen's own colours.)

import * as THREE from 'three';
import type { PropKind } from './cutaway';
import { makeDrake } from './meshy';
import { modelNow } from './models';
import { CRACK, NOISE } from './noise';
import type { Look } from './props2';
import { chance, LAID } from './props7';
import { along, WHIRL } from './wyrmway';

export const lookFor23 = (kind: PropKind): Look | null =>
  kind === 'sea' ? sea() : kind === 'voltsea' ? sea(1) : kind === 'icesea' ? sea(2) : kind === 'nightsky' ? nightsky() : kind === 'wyrm' ? wyrm() : kind === 'surge' ? surge() : kind === 'waterball' ? waterball() : kind === 'downpour' ? downpour() : null;

/** The night over the sea, and the moon in it. */
const HEAVEN = `
const float MOON_WIDE = 0.2;
vec3 moonWay(vec2 fwd) { return normalize(vec3(fwd.x * 0.9, 0.44, fwd.y * 0.9)); }
vec3 heaven(vec3 d, vec2 fwd) {
  float high = max(d.y, 0.0);
  vec3 c = mix(vec3(0.05, 0.2, 0.3), vec3(0.008, 0.03, 0.085), smoothstep(0.0, 0.55, high));
  float to = max(0.0, dot(d, moonWay(fwd)));
  return c + vec3(0.32, 0.52, 0.62) * (pow(to, 14.0) * 0.35 + pow(to, 90.0) * 0.4);
}`;

function nightsky(): Look {
  const own = { uT: { value: 0 }, uA: { value: 0 }, uFwd: { value: new THREE.Vector2(0, 1) }, uDawn: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    side: THREE.BackSide,
    uniforms: own,
    vertexShader: `
varying vec3 vD;
void main() { vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 40.0, 1.0); gl_Position.z = gl_Position.w * 0.99995; }`,
    fragmentShader: `
varying vec3 vD;
uniform float uT, uA, uDawn;
uniform vec2 uFwd;
${NOISE}
${HEAVEN}
void main() {
  vec3 d = normalize(vD);
  vec3 m = moonWay(uFwd);
  vec3 c = heaven(d, uFwd);
  // Stars.
  vec2 cell = vec2(atan(d.x, d.z) * 38.0, asin(clamp(d.y, -1.0, 1.0)) * 38.0);
  vec2 id = floor(cell);
  float h = hash(id + 7.0);
  float star = step(0.82, h) * (1.0 - smoothstep(0.02, 0.1, length(fract(cell) - 0.5 - 0.6 * (vec2(hash(id), hash(id + 3.0)) - 0.5))));
  c += vec3(0.8, 0.95, 1.0) * star * (0.35 + 0.35 * sin(uT * 2.0 + h * 90.0)) * smoothstep(0.05, 0.3, d.y);
  // The moon: pale, its seas blue.
  vec3 rt = normalize(cross(vec3(0.0, 1.0, 0.0), m));
  vec2 p = vec2(dot(d, rt), dot(d, cross(m, rt))) / MOON_WIDE;
  float r = length(p), px = fwidth(r) + 0.001;
  float on = (1.0 - smoothstep(1.0 - px, 1.0 + px, r)) * step(0.0, dot(d, m));
  float seas = 0.6 * noise(p * 2.1 + 31.0, 4096.0) + 0.4 * noise(p * 5.3 + 17.0, 4096.0);
  float grit = noise(p * 19.0 + 5.0, 4096.0);
  float pits = smoothstep(0.62, 0.8, noise(p * 9.0 + 2.0, 4096.0)) - smoothstep(0.7, 0.9, noise(p * 9.0 + vec2(2.12, 2.09), 4096.0));
  vec3 moon = mix(vec3(0.95, 0.99, 1.0), vec3(0.5, 0.7, 0.82), smoothstep(0.36, 0.62, seas)) * (0.86 + 0.2 * grit) + 0.16 * pits;
  c = mix(c, moon * (1.0 - 0.25 * r * r), on);
  // Long clouds, silver where they cross it.
  vec2 q = vec2(atan(d.x, d.z) * 3.0 + uT * 0.02, d.y * 11.0);
  float cloud = noise(q + 40.0, 4096.0) * 0.55 + noise(q * 2.7 + 9.0, 4096.0) * 0.3 + noise(q * 6.1, 4096.0) * 0.15;
  cloud = smoothstep(0.52, 0.8, cloud) * smoothstep(0.02, 0.14, d.y) * (1.0 - smoothstep(0.5, 0.8, d.y));
  float lit = exp(-max(0.0, length(p) - 0.6) * 0.9);
  c = mix(c, vec3(0.03, 0.08, 0.13) + vec3(0.5, 0.66, 0.74) * lit * 0.75, cloud * 0.8);
  float a = uA * smoothstep(uDawn - 0.6, uDawn, acos(clamp(dot(d, m), -1.0, 1.0)) + 0.001);
  gl_FragColor = vec4(c * a, a);
}`,
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), mat);
  ball.frustumCulled = false;
  ball.renderOrder = -9;
  return {
    obj: ball,
    pose(pr, t) {
      ball.visible = pr.a > 0.01;
      own.uT.value = t;
      own.uA.value = pr.a;
      own.uFwd.value.set(pr.nx, pr.nz).normalize();
      own.uDawn.value = pr.h;
    },
  };
}

/** A round of the sea: rings of points, near together in the middle and far apart at the edge of it. */
const ROUND = (() => {
  const [rings, spokes, out] = [60, 88, 300];
  const at: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= rings; i++)
    for (let j = 0; j < spokes; j++) {
      const r = i < 40 ? (i / 40) * 34 : 34 + (out - 34) * ((i - 40) / (rings - 40)) ** 1.6;
      const a = ((j + (i % 2) / 2) / spokes) * Math.PI * 2;
      at.push(Math.cos(a) * r, 0, Math.sin(a) * r);
      if (i === rings) continue;
      const [p, q] = [i * spokes + j, i * spokes + ((j + 1) % spokes)];
      if (i % 2) index.push(p, p + spokes, q + spokes, p, q + spokes, q);
      else index.push(p, p + spokes, q, q, p + spokes, q + spokes);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  return g;
})();

/** Lightning in it: branches running out from the middle, as far as they've got, never the same twice; and all of it lit. */
const VOLTS = `
  {
    float out1 = uBeast.x - r + 5.0 * (noise(c * 0.3, 4096.0) - 0.5);
    float in1 = smoothstep(0.0, 1.5, out1);
    float beat = floor(uT * 13.0);
    vec2 w = c + 2.6 * (vec2(noise(c * 0.45 + beat * 3.1, 4096.0), noise(c * 0.45 + 50.0 + beat * 1.7, 4096.0)) - 0.5);
    float wr = length(w), wa = atan(w.y, w.x) * 0.95493;
    // (Out from the middle, forking as they go; and finer ones across.)
    float b1 = abs(noise(vec2(wa * 3.0 + 60.0, wr * 0.06 + beat * 7.0), 18.0) - 0.5);
    float b2 = abs(noise(vec2(wa * 9.0 + 60.0, wr * 0.13 + beat * 3.0), 54.0) - 0.5);
    float b3 = abs(noise(w * 0.42 + beat * 5.0, 4096.0) - 0.5);
    float wide = 0.012 + 0.0011 * away;
    float vein = exp(-b1 / wide) + 0.7 * exp(-b2 / (wide * 1.3)) * smoothstep(3.0, 9.0, r) + 0.5 * exp(-b3 / wide) * smoothstep(0.35, 0.65, noise(c * 0.1 + beat, 4096.0));
    float halo = exp(-b1 * 14.0) * 0.5 + exp(-b3 * 11.0) * 0.28;
    float lead = exp(-pow(out1 / 2.2, 2.0));
    vec3 blue = vec3(0.16, 0.62, 1.0);
    col += blue * (0.14 + 0.6 * h0 * h0 + halo) * in1 * uBeast.y;
    col += mix(blue, vec3(1.0), 0.8) * (min(vein, 1.4) * in1 + lead * 1.3) * uBeast.y * (0.75 + 0.5 * hash(vec2(beat, 3.0)));
  }`;
/** Ice, as far as it's got from where it began, and a line of white where it's still going; and cracks in it from the middle out. */
const FROZEN = `
  {
    float edge1 = uBeast.x - from + 2.4 * (noise(c * 0.6, 4096.0) - 0.5) + 1.2 * (noise(c * 2.1, 4096.0) - 0.5);
    float ice = smoothstep(0.0, 0.5, edge1);
    vec2 q0 = c + 1.4 * (vec2(noise(c * 0.5, 4096.0), noise(c * 0.5 + 40.0, 4096.0)) - 0.5);
    float frost = noise(q0 * 0.35, 4096.0) * 0.5 + noise(q0 * 1.4 + 9.0, 4096.0) * 0.3 + noise(q0 * 6.0, 4096.0) * 0.2;
    float fine = exp(-crack(q0 * 0.2) * (34.0 / (1.0 + away * 0.05))) * 0.8 + exp(-crack(q0 * 0.62 + 7.0) * 26.0 / (1.0 + away * 0.12)) * 0.35 * smoothstep(60.0, 10.0, away);
    vec3 body = mix(vec3(0.035, 0.2, 0.3), vec3(0.42, 0.68, 0.8), smoothstep(0.38, 0.72, frost + 0.25 * vCrest * 0.25));
    vec3 cold = mix(body, heaven(normalize(R), uFwd) * 1.3, fres * 0.8) + vec3(0.55, 0.8, 0.9) * fine * 0.55;
    cold += vec3(0.9, 0.98, 1.0) * (pow(m, 90.0) * 1.1 + pow(m, 12.0) * 0.12);
    // (Points of light caught in it.)
    cold += vec3(1.0) * step(0.985, hash(floor(c * 7.0))) * pow(max(0.0, sin(dot(V, vec3(31.0, 17.0, 23.0)) + hash(floor(c * 7.0) + 5.0) * 40.0)), 8.0) * smoothstep(30.0, 6.0, away);
    // Broken: wide cracks, lit from under, out from where it was struck.
    float broke = smoothstep(0.0, 4.0, uBeast.y * 75.0 - from);
    float big = crack(q0 * 0.13 + 3.0);
    cold = mix(cold, vec3(0.002, 0.03, 0.05), broke * (1.0 - smoothstep(0.03, 0.09, big)));
    cold += vec3(0.35, 0.95, 1.0) * broke * exp(-pow((big - 0.1) * 26.0, 2.0)) * 0.9;
    col = mix(col, cold, ice);
    col += vec3(0.8, 0.97, 1.0) * exp(-pow(edge1 / 0.8, 2.0)) * step(0.01, uBeast.x);
  }`;

/** `what`: 0 only a sea; 1 lightning in it; 2 frozen over. (See cutaway.ts.) */
function sea(what = 0): Look {
  const own = { uAt: { value: 0 }, uT: { value: 0 }, uA: { value: 1 }, uC: { value: new THREE.Vector3() }, uFwd: { value: new THREE.Vector2(0, 1) }, uFrom: { value: new THREE.Vector3() }, uSunk: { value: 0 }, uRing: { value: 0 }, uTall: { value: 0 }, uWhirl: { value: 0 }, uBeast: { value: new THREE.Vector2() } };
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    depthWrite: true,
    side: THREE.DoubleSide,
    uniforms: own,
    vertexShader: `
uniform vec3 uC;
uniform float uAt;
uniform float uT, uSunk, uRing, uTall;
uniform vec2 uBeast;
uniform vec3 uFrom;
varying vec3 vW;
varying float vCrest;
void main() {
  vec3 p = position + uC;
  float r = length(position.xz);
  // (What's frozen has stopped.)
  float uNow = ${what === 2 ? 'length(p.xz - uFrom.xy) < uBeast.x ? uAt : uT' : 'uT'};
  float ring = exp(-pow((r - uRing) / 4.2, 2.0)) * uTall;
  float calm = 1.0 - exp(-r * 0.05);
  p.y += -uSunk * exp(-pow(r / ${WHIRL.toFixed(1)}, 2.0)) + ring + (0.32 * sin(p.x * 0.16 + uNow * 1.1) + 0.26 * sin(p.z * 0.21 - p.x * 0.07 + uNow * 1.5)) * (0.35 + 0.65 * calm);
  vCrest = ring;
  vW = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`,
    fragmentShader: `
uniform vec3 uC, uFrom;
uniform vec2 uFwd, uBeast;
uniform float uT, uA, uSunk, uRing, uTall, uWhirl;
varying vec3 vW;
varying float vCrest;
uniform float uAt;
${NOISE}
${what === 2 ? CRACK : ''}
${HEAVEN}
float chop(vec2 p) { return noise(p * 0.55 + vec2(uT * 0.5, uT * 0.3), 4096.0) * 0.6 + noise(p * 1.5 - vec2(uT * 0.7, uT * 0.45) + 40.0, 4096.0) * 0.28 + noise(p * 4.1 + vec2(-uT, uT * 0.8), 4096.0) * 0.12; }
void main() {
  // (It comes in as a ring running out over the land from where the drop fell.)
  float from = length(vW.xz - uFrom.xy);
  float reach = uFrom.z + 1.2 * noise(vW.xz * 0.5, 4096.0);
  if (from > reach) discard;
  vec2 c = vW.xz - uC.xz;
  float r = length(c), ang = atan(c.y, c.x);
  float away = length(cameraPosition - vW);
  vec3 V = (cameraPosition - vW) / away;
  // Its face: the lie of it, and the chop on that (less, far off, where it would only sparkle).
  vec3 N = normalize(cross(dFdx(vW), dFdy(vW)));
  N *= sign(N.y + 1e-5);
  vec2 g = c;
  float turn = uWhirl * 5.0 * exp(-r / 11.0) * uT;
  g = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * c;
  float e = 0.14;
  float h0 = chop(g), hx = chop(g + vec2(e, 0.0)), hz = chop(g + vec2(0.0, e));
  float rough = 1.5 / (1.0 + away * 0.035);
  N = normalize(N + vec3(h0 - hx, 0.0, h0 - hz) / e * 0.42 * rough);
  vec3 R = reflect(-V, N);
  R.y = abs(R.y);
  float fres = 0.03 + 0.97 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
  // Deep, and lit through where it's thrown up thin.
  vec3 deep = mix(vec3(0.004, 0.06, 0.1), vec3(0.02, 0.2, 0.26), smoothstep(0.35, 0.8, h0));
  deep += vec3(0.05, 0.42, 0.46) * clamp(vCrest * 0.1, 0.0, 1.0) * (0.6 + 0.5 * h0);
  // What's down there, going round.
  if (uBeast.x > 0.0 && ${what === 0}) {
    float back = mod(uBeast.y - ang, 6.2831853);
    float bodyLong = 4.6;
    float t1 = back / bodyLong;
    float wide = 2.3 * (1.0 - t1 * 0.75) * smoothstep(0.0, 0.05, back) + 0.25;
    float lane = 13.0 + 1.3 * sin(back * 3.4 - uT * 2.4) * min(1.0, back);
    float off = abs(r - lane) + (h0 - 0.5) * 1.3;
    float in1 = (1.0 - smoothstep(wide * 0.75, wide * 1.35, off)) * step(back, bodyLong);
    deep *= 1.0 - 0.93 * in1 * uBeast.x;
    float spine = exp(-pow(off / 0.32, 2.0)) * step(back, bodyLong) * (1.0 - t1) * (0.45 + 0.55 * sin(back * 26.0 - uT * 5.0));
    deep += vec3(0.1, 0.95, 0.9) * max(0.0, spine) * 0.75 * uBeast.x;
    vec2 head = vec2(cos(uBeast.y - 0.1), sin(uBeast.y - 0.1)) * 13.0;
    vec2 rt = normalize(head);
    vec2 q = c - head + (h0 - 0.5) * 0.7;
    deep += vec3(0.75, 1.0, 0.85) * (exp(-dot(q - rt * 0.95, q - rt * 0.95) * 3.2) + exp(-dot(q + rt * 0.95, q + rt * 0.95) * 3.2)) * 1.5 * uBeast.x;
  }
  vec3 col = mix(deep, heaven(normalize(R), uFwd), fres);
  // The moon on the water.
  float m = max(0.0, dot(normalize(R), moonWay(uFwd)));
  col += vec3(0.85, 0.96, 1.0) * (pow(m, 260.0) * 2.2 + pow(m, 30.0) * 0.16);
  // Foam: drawn out in arms where it whirls, on the back of a wave, round the edge as it comes in.
  // (Each finer lot of it turned from the last, and drawn about: squared up with one another they look like tiles from overhead.)
  vec2 gw = g + 0.55 * (vec2(noise(g * 1.3 + 3.0, 4096.0), noise(g * 1.3 + 57.0, 4096.0)) - 0.5);
  float froth = 0.45 * noise(gw * 1.7, 4096.0) + 0.33 * noise(mat2(0.8, 0.6, -0.6, 0.8) * gw * 3.3 + 9.0, 4096.0) + 0.22 * noise(mat2(0.28, 0.96, -0.96, 0.28) * gw * 6.9 + 21.0, 4096.0);
  float k = ang * 0.95493 * 1.0; // (six to the turn)
  float arms = noise(vec2(k * 2.0 + log(r + 0.6) * 5.4 + uT * 3.2 + 480.0, log(r + 0.6) * 3.2 - uT * 0.6), 12.0);
  float fine = noise(vec2(k * 6.0 + log(r + 0.6) * 15.0 + uT * 9.0 + 480.0, r * 0.8), 36.0);
  float foam = uWhirl * smoothstep(0.5, 0.78, arms * 0.65 + fine * 0.35 + 0.12 * exp(-r / 6.0)) * exp(-pow(r / 17.0, 2.0));
  foam = max(foam, uWhirl * exp(-r * 0.75));
  foam = max(foam, smoothstep(0.12, 0.6, vCrest * 0.075 + froth - 0.45) * smoothstep(0.6, 3.0, vCrest));
  // (What the wave leaves behind it.)
  foam = max(foam, step(0.1, uTall + uRing) * smoothstep(0.5, 0.75, froth + 0.12) * (1.0 - smoothstep(uRing - 3.0, uRing + 1.0, r)) * exp(-uRing * 0.018) * ${what === 1 ? '0.12' : '0.8'});
  float shore = exp(-(reach - from) * 0.55);
  foam = max(foam, shore * smoothstep(0.25, 0.6, froth + shore * 0.3));
  col = mix(col, vec3(0.72, 0.92, 0.95) * (0.62 + 0.4 * froth), clamp(foam, 0.0, 1.0) * 0.92);
${what === 1 ? VOLTS : what === 2 ? FROZEN : ''}
  // Away into the night.
  col = mix(col, heaven(normalize(vec3(-V.x, 0.02, -V.z)), uFwd), smoothstep(55.0, 150.0, r));
  float a = uA * mix(0.97, 0.75, shore);
  gl_FragColor = vec4(col * a, a);
}`,
  });
  const m = new THREE.Mesh(ROUND, mat);
  m.frustumCulled = false;
  m.renderOrder = 1;
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01;
      own.uT.value = t;
      own.uA.value = pr.a;
      own.uC.value.set(pr.x, pr.y, pr.z);
      own.uFwd.value.set(pr.nx, pr.nz).normalize();
      own.uFrom.value.set(pr.tx, pr.tz, pr.r);
      own.uSunk.value = pr.h;
      own.uWhirl.value = Math.min(1, pr.h / 2);
      own.uRing.value = pr.k;
      own.uTall.value = pr.m;
      own.uBeast.value.set(pr.ny, pr.ty);
      if (pr.ny <= 0) own.uAt.value = t;
    },
  };
}

/** The wyrm of water, lying along its way: the light of the moon round the edges of it, light running through it like
 *  the light on the bottom of a pool, and when it goes, it goes to water. */
function wyrm(): Look {
  const g = new THREE.Group();
  let made: ReturnType<typeof makeDrake> = null;
  const own = { uT: { value: 0 }, uGone: { value: 0 }, uGlow: { value: 0 }, uFloor: { value: 0 }, uIce: { value: -1e4 }, uCrack: { value: 0 } };
  // (When each part of it last moved.)
  const moved = new Float32Array(97);
  const pts = Array.from({ length: 97 }, () => new THREE.Vector3());
  const backs = pts.map(() => new THREE.Vector3());
  return {
    obj: g,
    pose(pr, t) {
      if (!made && modelNow('mWaterwyrm')) {
        made = makeDrake(true);
        if (made) {
          const { mat, obj } = made;
          mat.onBeforeCompile = (s) => {
            Object.assign(s.uniforms, own);
            s.vertexShader = `uniform float uGone, uFloor; varying vec3 vWy;
${s.vertexShader.replace(
  '#include <begin_vertex>',
  `#include <begin_vertex>
  vWy = position;
  // (Going, it falls: here a little sooner, there a little later, as water let go of does.)
  float own = 0.5 + 0.5 * sin(position.x * 0.45 + position.z * 0.6 + position.y * 0.3);
  float let = max(0.0, uGone * 1.25 - 0.25 * own);
  transformed.y = max(min(transformed.y, uFloor), transformed.y - let * let * 14.0);`,
)}`;
            s.fragmentShader = `uniform float uT, uGone, uGlow, uIce, uCrack; varying vec3 vWy;
${`${NOISE}${CRACK}`.replace(/\bnoise\b/g, 'wNoise').replace(/\bhash\b/g, 'wHash').replace(/\bcrack\b/g, 'wCrack')}
${s.fragmentShader.replace(
  '#include <emissivemap_fragment>',
  `#include <emissivemap_fragment>
  vec2 wp = vWy.xz + vWy.y * vec2(0.7, -0.5);
  float let = uGone;
  if (uGone > 0.0) {
    float g1 = wNoise(wp * 3.4 + vec2(0.0, uT * 2.5), 4096.0) * 0.45 + wNoise(wp * 11.0 + 7.0, 4096.0) * 0.55 - let * 1.1;
    if (g1 < 0.0) discard;
    totalEmissiveRadiance += vec3(0.55, 0.95, 1.0) * exp(-g1 * 14.0);
  }
  float edge = 1.0 - abs(dot(normalize(vViewPosition), normal));
  float net = abs(wNoise(wp * 0.8 + vec2(uT * 0.7, -uT * 0.5), 4096.0) + wNoise(wp * 1.3 - vec2(uT * 0.6, uT * 0.4) + 20.0, 4096.0) - 1.0);
  totalEmissiveRadiance += vec3(0.35, 0.85, 0.95) * (pow(edge, 2.6) * 0.95 + (1.0 - smoothstep(0.0, 0.09, net)) * 0.3) + diffuseColor.rgb * uGlow;
  // Frozen, from the sea up.
  float cold = uIce - vWy.y + 1.6 * (wNoise(wp * 1.3, 4096.0) - 0.5) + 0.7 * (wNoise(wp * 4.0, 4096.0) - 0.5);
  if (cold > -2.0) {
    float ice = smoothstep(0.0, 0.4, cold);
    float rime = 0.6 * wNoise(wp * 1.1 + 5.0, 4096.0) + 0.4 * wNoise(wp * 5.0, 4096.0);
    float lay = smoothstep(0.35, 0.95, normal.y + rime * 0.8 - 0.2);
    vec3 clear = mix(vec3(0.03, 0.2, 0.3), vec3(0.4, 0.74, 0.88), pow(edge, 1.3)) + vec3(0.5, 0.85, 0.95) * exp(-wCrack(wp * 0.55) * 24.0) * 0.35;
    vec3 skin = mix(clear, vec3(0.7, 0.86, 0.94), 0.3 + 0.55 * lay);
    float big = wCrack(wp * 0.34 + 2.0);
    skin = mix(skin, vec3(0.85, 1.0, 1.0) * 1.5, uCrack * (1.0 - smoothstep(0.02, 0.07, big)));
    diffuseColor.rgb = mix(diffuseColor.rgb, skin * 0.55, ice);
    totalEmissiveRadiance = mix(totalEmissiveRadiance, skin * 0.5 + vec3(0.4, 0.7, 0.8) * pow(edge, 3.0) * 0.6, ice);
    totalEmissiveRadiance += vec3(0.7, 0.97, 1.0) * exp(-pow(cold / 0.55, 2.0)) * 1.3;
  }`,
)}`;
          };
          mat.customProgramCacheKey = () => 'tidewyrm2';
          mat.transparent = false; // (what's under the sea is under it)
          obj.renderOrder = 0;
          g.add(obj);
        }
      }
      if (!made) return;
      const [f, s] = [pr.nz, pr.nx];
      const icy = Math.max(0, pr.ny - 1); // (1 is what it is if nobody's said)
      for (let i = 0; i < pts.length; i++) {
        const back = 1 - i / (pts.length - 1);
        const u = backs[i];
        const p = along(pr.m, pr.h - pr.tx * back, pts[i], u);
        u.set(f * u.x + s * u.z, u.y, f * u.z - s * u.x);
        // (Winding a little as it goes, but for its head.)
        if (!icy || p.y > icy) moved[i] = t;
        const tm = moved[i];
        const wind = Math.sin(back * 11 - tm * 2.4) * pr.r * 0.4 * Math.min(1, back * 5);
        const [x, z] = [p.x + wind, p.z + Math.cos(back * 9 - tm * 2.1) * pr.r * 0.25 * Math.min(1, back * 5)];
        p.set(pr.x + f * x + s * z, pr.y + p.y, pr.z - s * x + f * z);
      }
      made.lay(pts, pr.r, t, backs);
      own.uT.value = t;
      own.uGone.value = pr.k;
      own.uFloor.value = pr.k > 0 ? pr.y - 0.2 : 1e4;
      own.uGlow.value = pr.ty;
      own.uIce.value = icy > 0 ? pr.y + icy : -1e4;
      own.uCrack.value = pr.tz;
      made.mat.emissive.set('#d8f6ff').multiplyScalar(0.5);
    },
  };
}
/** Water thrown up: a wall of it standing round (x,y,z). */
function surge(): Look {
  const own = { uT: { value: 0 }, uA: { value: 1 }, uH: { value: 1 }, uR: { value: 1 }, uOut: { value: 0 }, uTorn: { value: 0 }, uTurn: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: own,
    vertexShader: `
uniform float uT, uH, uR, uOut, uTorn, uTurn;
varying vec2 vQ;
varying vec3 vN, vV;
${NOISE}
void main() {
  float u = position.y, a = position.x;
  // (Its top's ragged: tongues of it, each to its own height.)
  float k = a * 1.2732395; // (eight to the turn)
  float tongue = noise(vec2(k * 2.0, 3.0), 16.0) * 0.6 + noise(vec2(k * 5.0, 9.0 + uT * 0.5), 40.0) * 0.4;
  float tall = uH * (1.0 - 0.75 * uTorn * tongue);
  float r = uR + uOut * u * u;
  float b = a + uTurn * uT * 0.4 + u * uTurn * 1.4;
  vec3 p = vec3(cos(b) * r, u * tall, sin(b) * r);
  vN = vec3(cos(b), -uOut * u * 1.5 / max(uH, 0.1), sin(b));
  vec4 w = modelMatrix * vec4(p, 1.0);
  vV = cameraPosition - w.xyz;
  vQ = vec2(k, u);
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: `
uniform float uT, uA, uH, uR, uTorn;
varying vec2 vQ;
varying vec3 vN, vV;
${NOISE}
void main() {
  // Strands of it going up, breaking into foam and drops toward the top.
  float up1 = vQ.y * uH;
  float n = max(1.0, floor(uR * 0.5 + 1.5));
  float a = noise(vec2(vQ.x * n * 2.0, up1 * 0.16 - uT * 2.6), 16.0 * n) * 0.5 + noise(vec2(vQ.x * n * 5.0, up1 * 0.42 - uT * 4.2), 40.0 * n) * 0.32 + noise(vec2(vQ.x * n * 11.0, up1 * 1.1 - uT * 6.0), 88.0 * n) * 0.18;
  float body = smoothstep(vQ.y * 0.62 + 0.05, vQ.y * 0.62 + 0.3, a + 0.24 * (1.0 - uTorn));
  float foam = smoothstep(0.5, 0.72, a + 0.22 * vQ.y);
  float edge = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);
  vec3 col = mix(vec3(0.02, 0.24, 0.33), vec3(0.1, 0.55, 0.64), a) + vec3(0.3, 0.6, 0.66) * edge * 0.6;
  col = mix(col, vec3(0.84, 0.97, 1.0), foam);
  float al = uA * body * mix(0.62, 0.95, max(foam, edge)) * (1.0 - smoothstep(0.88, 1.0, vQ.y)) * smoothstep(0.0, 0.03, vQ.y);
  if (al < 0.01) discard;
  gl_FragColor = vec4(col * al, al);
}`,
  });
  const g = new THREE.PlaneGeometry(Math.PI * 2, 1, 96, 14);
  g.translate(Math.PI, 0.5, 0);
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  m.renderOrder = 3;
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01;
      m.position.set(pr.x, pr.y, pr.z);
      own.uT.value = t;
      own.uA.value = pr.a;
      own.uR.value = pr.r;
      own.uH.value = pr.h;
      own.uOut.value = pr.k;
      own.uTorn.value = pr.m;
      own.uTurn.value = pr.nx;
    },
  };
}

/** A ball of water, never quite round, that you can see into. */
function waterball(): Look {
  const own = { uT: { value: 0 }, uA: { value: 1 }, uWild: { value: 0 }, uIce: { value: 0 }, uStop: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    side: THREE.FrontSide,
    uniforms: own,
    vertexShader: `
uniform float uStop, uWild;
varying vec3 vP, vV, vN;
void main() {
  vec3 d = normalize(position);
  float uT = uStop;
  float w = sin(d.x * 4.0 + uT * 2.6) * sin(d.y * 5.0 - uT * 2.1) + 0.6 * sin(d.z * 7.0 + d.x * 3.0 + uT * 3.4);
  vec3 p = position * (1.0 + (0.035 + uWild) * w);
  vP = d;
  vec4 at = modelMatrix * vec4(p, 1.0);
  vN = normalize(mat3(modelMatrix) * d);
  vV = cameraPosition - at.xyz;
  gl_Position = projectionMatrix * viewMatrix * at;
}`,
    fragmentShader: `
uniform float uStop, uA, uIce;
varying vec3 vP, vV, vN;
${NOISE}
${CRACK}
void main() {
  float uT = uStop;
  vec3 V = normalize(vV);
  vec2 q = vP.xy * 3.0 + vP.z * vec2(1.7, -2.3);
  float n = noise(q + vec2(uT * 0.8, -uT), 4096.0), n2 = noise(q * 2.1 - vec2(uT, uT * 0.6) + 30.0, 4096.0);
  vec3 N = normalize(vN + vec3(n - 0.5, n2 - 0.5, n - n2) * 0.7);
  float edge = pow(1.0 - max(0.0, dot(N, V)), 2.2);
  float net = 1.0 - smoothstep(0.0, 0.08, abs(n + n2 - 1.0));
  float shine = pow(max(0.0, dot(reflect(-V, N), normalize(vec3(0.3, 0.9, 0.2)))), 40.0);
  vec3 col = mix(vec3(0.03, 0.3, 0.4), vec3(0.55, 0.92, 1.0), edge) + vec3(0.5, 0.95, 1.0) * net * 0.35 + shine * 1.2;
  float al = uA * clamp(0.3 + 0.65 * edge + 0.25 * net + shine, 0.0, 1.0);
  if (uIce > 0.0) {
    // (Frozen from the bottom up; you can still see who's in it.)
    float cold = uIce * 2.6 - 1.3 - vP.y + 0.35 * (n - 0.5);
    float ice = smoothstep(0.0, 0.12, cold);
    float lines1 = exp(-crack(q * 0.75) * 22.0);
    vec3 hard = mix(vec3(0.16, 0.42, 0.54), vec3(0.88, 0.97, 1.0), clamp(edge * 0.9 + 0.35 * n2 + 0.5 * lines1, 0.0, 1.0)) + shine;
    col = mix(col, hard, ice) + vec3(0.8, 0.98, 1.0) * exp(-pow(cold / 0.1, 2.0));
    al = mix(al, uA * clamp(0.36 + 0.6 * edge + 0.5 * lines1 + shine, 0.0, 1.0), ice);
  }
  gl_FragColor = vec4(col * al, al);
}`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 44, 28), mat);
  m.frustumCulled = false;
  m.renderOrder = 2;
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01;
      m.position.set(pr.x, pr.y, pr.z);
      m.scale.setScalar(pr.r);
      own.uT.value = t;
      own.uA.value = pr.a;
      own.uWild.value = pr.h;
      own.uIce.value = pr.k;
      if (pr.k < 0.5) own.uStop.value = t;
    },
  };
}

/** Rain, all round the lens. (`N` drops of it, each so `wide` and so `bright`.) */
export function downpour(N = 420, wide = 0.016, bright = 1.3): Look {
  const own = { uT: { value: 0 }, uA: { value: 1 }, uFloor: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: own,
    vertexShader: `
attribute vec4 aAt;
uniform float uT, uFloor;
varying vec2 vQ;
varying float vFar;
void main() {
  // (The same few drops, always in the box of air about the lens.)
  vec3 box = vec3(34.0, 22.0, 34.0);
  vec3 p = aAt.xyz * box;
  p.y -= uT * (30.0 + 12.0 * aAt.w);
  p = mod(p - cameraPosition, box) - box * 0.5 + cameraPosition;
  vec3 V = normalize(cameraPosition - p);
  vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), V));
  p += side * position.x * ${wide.toFixed(4)} + vec3(0.03, 1.0, 0.0) * position.y * (0.7 + 0.6 * aAt.w);
  vFar = length(cameraPosition - p);
  vQ = position.xy;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  if (p.y < uFloor) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`,
    fragmentShader: `
uniform float uA;
varying vec2 vQ;
varying float vFar;
void main() {
  float a = uA * (1.0 - abs(vQ.x)) * smoothstep(0.0, 0.3, vQ.y) * (1.0 - vQ.y) * ${bright.toFixed(3)} * smoothstep(1.0, 4.0, vFar) * (1.0 - smoothstep(11.0, 17.0, vFar));
  gl_FragColor = vec4(vec3(0.7, 0.9, 1.0) * a, a * 0.4);
}`,
  });
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(Float32Array.from({ length: N * 4 }, (_, i) => chance(i, 5)), 4));
  g.instanceCount = N;
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  m.renderOrder = 6;
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01;
      own.uT.value = t;
      own.uA.value = pr.a;
      own.uFloor.value = pr.y;
    },
  };
}
