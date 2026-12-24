// What Blood Eclipse (eclipse.ts) is made of: the sun going out, over all the sky there is; and the sword that's made of
// what comes down out of it. See cutaway.ts for what each kind's numbers mean. (These shaders write the screen's own
// colours.)

import * as THREE from 'three';
import type { PropKind } from './cutaway';
import { SOL } from './eclipse';
import { CRACK, NOISE } from './noise';
import type { Look } from './props2';
import { LAID } from './props7';

export const lookFor22 = (kind: PropKind): Look | null => (kind === 'totality' ? totality() : kind === 'sunsword' ? sunsword() : null);

/** The sky from noon to totality and back, the way each part of it lies from the lens. */
function totality(): Look {
  const own = { uT: { value: 0 }, uFwd: { value: new THREE.Vector3(0, 0, 1) }, uOver: { value: 0 }, uNight: { value: 0 }, uRed: { value: 0 }, uRun: { value: 0 }, uBreak: { value: 0 }, uDawn: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    side: THREE.BackSide,
    uniforms: own,
    vertexShader: `
varying vec3 vD;
void main() { vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 40.0, 1.0); gl_Position.z = gl_Position.w * 0.99995; }`,
    fragmentShader: `
varying vec3 vD;
uniform vec3 uFwd;
uniform float uT, uOver, uNight, uRed, uRun, uBreak, uDawn;
${NOISE}
${CRACK}
void main() {
  vec3 d = normalize(vD);
  // Laid out flat about the sun: p in its own radii.
  float ce = ${Math.cos(SOL.high).toFixed(4)}, se = ${Math.sin(SOL.high).toFixed(4)};
  vec3 sun = vec3(uFwd.x * ce, se, uFwd.z * ce);
  vec3 rt = vec3(-uFwd.z, 0.0, uFwd.x);
  vec3 u = cross(rt, sun);
  float ahead = dot(d, sun);
  float away = acos(clamp(ahead, -1.0, 1.0));
  vec2 way = vec2(dot(d, rt), dot(d, u));
  vec2 p = way / max(1e-4, length(way)) * away / ${SOL.wide.toFixed(3)};
  float r = length(p), ang = atan(p.y, p.x);
  float px = fwidth(away) / ${SOL.wide.toFixed(3)} * 1.2 + 0.002;

  // Day comes back from the sun outward.
  float night = uNight * smoothstep(uDawn - 0.5, uDawn, away + 0.001);
  // The dark of it: black overhead, a red sunset all the way round, and stars.
  float high = max(d.y, 0.0);
  float band = exp(-high * 7.0);
  float n1 = noise(vec2(atan(d.x, d.z) * 5.0 + 40.0, d.y * 26.0), 4096.0);
  vec3 sky = mix(vec3(0.03, 0.006, 0.026), vec3(0.004, 0.0, 0.008), smoothstep(0.1, 0.8, high));
  sky += mix(vec3(0.6, 0.3, 0.2), vec3(0.8, 0.07, 0.04), uRed) * band * (0.4 + 0.45 * n1) + vec3(0.35, 0.02, 0.03) * exp(-high * 2.4) * uRed * 0.6;
  vec2 cell = vec2(atan(d.x, d.z) * 34.0, asin(clamp(d.y, -1.0, 1.0)) * 34.0);
  vec2 id = floor(cell);
  float h1 = hash(id + 7.0);
  float star = step(0.8, h1) * (1.0 - smoothstep(0.02, 0.09, length(fract(cell) - 0.5 - 0.3 * (vec2(hash(id), hash(id + 3.0)) - 0.5))));
  sky += vec3(1.0, 0.9, 0.86) * star * (0.4 + 0.6 * sin(uT * 3.0 + h1 * 90.0) * 0.5 + 0.3) * smoothstep(0.12, 0.4, high) * smoothstep(1.6, 3.4, r);
  vec3 c = sky * night;
  float a = night;

  // The sun, and what slides over it.
  float moon = length(p - vec2(0.8, 0.62) * uOver * 2.2);
  float inSun = 1.0 - smoothstep(1.0 - px, 1.0 + px, r);
  float inMoon = 1.0 - smoothstep(1.03 - px, 1.03 + px, moon);
  float left = smoothstep(0.0, 0.85, uOver);
  float bright = max(left, uBreak);
  vec3 day = mix(vec3(1.0, 0.72, 0.42), vec3(1.0, 0.9, 0.66), bright);
  c += day * (0.5 * exp(-max(0.0, r - 1.0) * 2.6) * smoothstep(0.0, 0.5, bright) + 0.2 * exp(-r * 0.4) * bright) * (1.0 - inMoon * inSun * (1.0 - uBreak));
  float open = inSun * (1.0 - inMoon);
  c = mix(c, vec3(1.0, 0.99, 0.94), open);
  a = max(a, open);

  // All round it once it's gone: long pale streamers, turning to blood.
  float total = (1.0 - smoothstep(0.0, 0.05, uOver)) * night;
  float k6 = ang * 2.5465; // (sixteen to the turn)
  float fil = noise(vec2(k6 + 16.0, r * 0.7 - uT * 0.22), 16.0) * 0.55 + noise(vec2(k6 * 3.0 + 48.0, r * 1.1 - uT * 0.4), 48.0) * 0.45;
  float arms = 0.55 + 0.45 * pow(abs(cos(ang * 1.5 + 0.4)), 3.0);
  float out1 = max(0.0, r - 1.0);
  float glow = exp(-out1 * (2.9 - 2.0 * fil * arms)) * smoothstep(0.2, 0.75, fil + 0.4 * exp(-out1 * 5.0));
  vec3 pale = mix(vec3(0.86, 0.9, 1.0), vec3(1.0, 0.13, 0.07), uRed);
  vec3 near = mix(vec3(1.0), vec3(1.0, 0.62, 0.45), uRed);
  c += (pale * glow * (0.8 + 0.55 * uRed) + near * exp(-out1 * 12.0) * (0.6 + 0.5 * fil)) * step(1.0, r) * total;
  c += pale * exp(-out1 * 0.55) * 0.16 * total;

  // It runs: down from the under side of it, each thread at its own pace.
  if (uRun > 0.0 && abs(p.x) < 1.0 && p.y < 0.0) {
    float edge = -sqrt(1.0 - p.x * p.x);
    float fallen = edge - p.y;
    float lane = p.x * 5.0 + 0.16 * sin(p.y * 2.0 + p.x * 9.0);
    float at = floor(lane);
    float own = hash(vec2(at, 5.0));
    float len = uRun * (0.6 + 3.6 * own) * (1.0 - 0.6 * abs(p.x));
    float x = abs(fract(lane) - 0.5 + 0.25 * (hash(vec2(at, 9.0)) - 0.5));
    float body = clamp(fallen / max(len, 0.01), 0.0, 1.0);
    float w = (0.3 - 0.2 * body + 0.13 * exp(-pow((body - 0.95) * 11.0, 2.0))) * step(fallen, len);
    float drip = (1.0 - smoothstep(w * 0.55, w, x)) * step(-0.02, fallen) * total;
    c = mix(c, mix(vec3(1.0, 0.16, 0.08), vec3(0.66, 0.01, 0.02), body), drip);
    c += vec3(1.0, 0.65, 0.5) * drip * (1.0 - smoothstep(0.0, 0.1, x)) * 0.6;
  }

  // What's over it, black; and going to pieces.
  float over = inMoon * max(inSun, 1.0 - smoothstep(0.0, 0.03, uOver));
  float cr = crack(p * 2.3 + 20.0);
  float gone = smoothstep(0.55, 1.0, uBreak + 0.3 * (hash(floor(p * 3.0 + 9.0)) - 0.5));
  float split = 1.0 - smoothstep(0.02 + 0.3 * uBreak, 0.06 + 0.42 * uBreak, cr);
  float hot = split * smoothstep(0.0, 0.15, uBreak);
  vec3 dark = vec3(0.008, 0.0, 0.004) + mix(vec3(0.05), vec3(0.2, 0.0, 0.015), uRed) * pow(min(moon, 1.0), 9.0) * night;
  dark = mix(dark, vec3(1.0, 0.93, 0.78), max(hot, gone));
  c = mix(c, dark, over);
  a = max(a, over);
  // The last of the light, caught at the edge.
  float bead = exp(-pow((uOver - 0.05) * 40.0, 2.0));
  vec2 q = p - vec2(-0.79, -0.61);
  c += vec3(1.0, 0.98, 0.94) * bead * (exp(-dot(q, q) * 9.0) * 2.0 + 0.5 * exp(-abs(q.y - q.x * 0.0) * 14.0) * exp(-abs(q.x) * 1.0) + 0.3 * exp(-length(q) * 1.6));
  c += near * exp(-pow((r - 1.015) / 0.022, 2.0)) * total * (1.0 - uBreak);
  gl_FragColor = vec4(c, clamp(a, 0.0, 1.0));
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
      own.uFwd.value.set(pr.nx, 0, pr.nz).normalize();
      own.uOver.value = pr.h;
      own.uNight.value = pr.k;
      own.uRed.value = pr.m;
      own.uRun.value = pr.tx;
      own.uBreak.value = pr.ty;
      own.uDawn.value = pr.tz;
    },
  };
}

/** A strip from one end to the other, always turned broad side to the lens. x: across (-1..1), y: along (0..1). */
const STRIP = (() => {
  const g = new THREE.PlaneGeometry(2, 1, 1, 48);
  g.translate(0, 0.5, 0);
  return g;
})();

function sunsword(): Look {
  const own = { uT: { value: 0 }, uA: { value: 1 }, uFrom: { value: new THREE.Vector3() }, uTo: { value: new THREE.Vector3() }, uR: { value: 1 }, uUp: { value: 1 }, uHeat: { value: 0 }, uWay: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: own,
    vertexShader: `
uniform vec3 uFrom, uTo;
uniform float uR, uWay;
varying vec2 vP;
varying float vV;
void main() {
  vec3 at = mix(uFrom, uTo, position.y);
  vec3 way = uTo - uFrom;
  vV = position.y;
  if (uWay > 1.5) {
    // (Stood on edge: a wall.)
    vP = vec2(position.x * 0.5 + 0.5, position.y * length(way));
    at.y += vP.x * uR;
  } else {
    // (What pours is as broad to the eye at its far end as at this one, or nearly.)
    vec3 side = normalize(cross(way, cameraPosition - at) + 1e-5);
    vP = vec2(position.x * uR * (uWay > 0.5 ? 3.0 : 4.0), position.y * length(way));
    at += side * vP.x * (uWay > 0.5 ? 1.0 + 0.14 * distance(at, uTo) * step(0.2, uR) : 1.0);
  }
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
}`,
    fragmentShader: `
uniform float uT, uA, uR, uUp, uHeat, uWay;
varying vec2 vP;
varying float vV;
${NOISE}
void main() {
  float s = vP.y;
  vec3 c = vec3(0.0);
  float a = 0.0;
  if (uWay > 1.5) {
    // Daylight, standing up out of the cut like a fire.
    float up = vP.x;
    float n = noise(vec2(s * 0.8, up * 2.2 - uT * 3.4), 4096.0) * 0.6 + noise(vec2(s * 2.3, up * 5.0 - uT * 6.5), 4096.0) * 0.4;
    float ends = smoothstep(0.0, 0.22, vV) * (1.0 - smoothstep(0.78, 1.0, vV));
    float reach = uUp * (0.5 + 0.7 * noise(vec2(s * 0.35, uT * 0.9), 4096.0)) * ends;
    float body = 1.0 - smoothstep(reach * 0.35, max(0.01, reach), up + (n - 0.5) * 0.5 * up);
    vec3 hot = mix(vec3(1.0, 0.1, 0.05), vec3(1.0, 0.95, 0.82), smoothstep(0.3, 1.0, body * (0.4 + 0.85 * n) * (1.15 - 0.6 * up / max(0.05, reach))));
    c = hot * body * (0.75 + 0.5 * n);
    a = body * 0.72;
  } else {
    float x = abs(vP.x);
    float w;
    float tip = 1.0 - vV;
    if (uWay > 0.5) {
      // It pours: a rope of it, twisting, thick and thin.
      float bend = sin(s * 0.5 - uT * 9.0) * 0.35 + (noise(vec2(s * 0.6 - uT * 7.0, 3.0), 4096.0) - 0.5) * 0.8;
      x = abs(vP.x - bend * uR * min(1.0, tip * 6.0));
      w = uR * (0.45 + 0.75 * noise(vec2(s * 0.9 - uT * 11.0, 9.0), 4096.0));
    } else {
      // A long straight blade, broadest near the point, hooked twice above the hand.
      w = uR * (0.72 + 0.28 * smoothstep(0.1, 0.84, vV));
      w *= min(1.0, tip * 6.2) * smoothstep(0.0, 0.03, vV);
      float hook = exp(-pow((vV - 0.1) * 48.0, 2.0)) * 1.5 + exp(-pow((vV - 0.17) * 60.0, 2.0)) * 0.8;
      w += uR * hook;
      w += uR * 0.07 * (noise(vec2(s * 2.0 - uT * 5.0, vP.x > 0.0 ? 4.0 : 14.0), 4096.0) - 0.5);
    }
    float there = 1.0 - smoothstep(uUp - 0.03, uUp + 0.002, vV);
    float d = x - w;
    float px = fwidth(d) + 0.001;
    float inside = 1.0 - smoothstep(-px, px, d);
    // The heart of it's as black as what was over the sun.
    float vein = noise(vec2(s * 1.1 - uT * 8.0, vP.x / uR * 3.0 + 7.0), 4096.0);
    float full = exp(-pow(x / (uR * 0.1), 2.0)) * (0.5 + 0.8 * vein);
    vec3 heart = vec3(0.03, 0.0, 0.008) + vec3(1.0, 0.12, 0.06) * (full + 0.55 * exp(d / (uR * 0.24))) + vec3(1.0, 0.7, 0.5) * full * full * 0.8;
    if (uWay > 0.5) heart = mix(vec3(0.75, 0.01, 0.02), vec3(1.0, 0.5, 0.35), smoothstep(0.35, 0.9, vein) * inside);
    heart = mix(heart, vec3(1.0, 0.9, 0.78), uHeat * 0.85);
    // Fire off the edges, blown toward the point.
    float o = max(d, 0.0) / uR;
    float fil = noise(vec2(s * 0.7 - uT * 5.5 - o * 2.0, o * 1.5 + (vP.x > 0.0 ? 0.0 : 30.0)), 4096.0) * 0.6 + noise(vec2(s * 2.2 - uT * 9.0 - o * 3.0, o * 2.5 + (vP.x > 0.0 ? 8.0 : 50.0)), 4096.0) * 0.4;
    float ends = smoothstep(0.0, 0.05, vV) * smoothstep(0.0, 0.06, tip);
    float fade = 1.0 - smoothstep(2.1, 2.9, o + w / uR - 0.9);
    float fire = exp(-o * (5.2 - 4.0 * fil)) * smoothstep(0.25, 0.7, fil + 0.35 * exp(-o * 7.0)) * fade;
    float rim = exp(-pow(d / (uR * 0.075), 2.0));
    c = heart * inside + (vec3(1.0, 0.15, 0.06) * fire * 1.2 * ends + vec3(1.0, 0.1, 0.06) * exp(-o * 1.5) * 0.22 * ends * fade) * (1.0 - inside) + vec3(1.0, 0.82, 0.68) * rim * (uWay > 0.5 ? 0.35 : 1.15);
    a = inside;
    // Where it's got to.
    c += vec3(1.0, 0.8, 0.65) * exp(-pow((vV - uUp) * 26.0, 2.0)) * exp(-x / uR) * step(uUp, 0.995);
    c *= there;
    a *= there;
  }
  if (a + c.r < 0.01) discard;
  gl_FragColor = vec4(c, a) * uA;
}`,
  });
  const m = new THREE.Mesh(STRIP, mat);
  m.frustumCulled = false;
  m.renderOrder = 5;
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01;
      own.uT.value = t;
      own.uA.value = pr.a;
      own.uFrom.value.set(pr.x, pr.y, pr.z);
      own.uTo.value.set(pr.tx, pr.ty, pr.tz);
      own.uR.value = Math.max(0.01, pr.r);
      own.uUp.value = pr.h;
      own.uHeat.value = pr.k;
      own.uWay.value = pr.m;
    },
  };
}
