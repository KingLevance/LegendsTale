// What some of the great spells are made of when one comes in on another (see duets.ts): the wyrm's ice, broken (wyrmglass.ts);
// a whirlwind on fire (cinderspire.ts); and the sky along eight cuts (skyshear.ts). See cutaway.ts for what the numbers mean.
// (These shaders write the screen's own colours.)

import * as THREE from 'three';
import { SKY_CUTS } from './skycuts';
import type { PropKind } from './cutaway';
import { CRACK, NOISE } from './noise';
import type { Look } from './props2';
import { chance, LAID } from './props7';
import { along, HIGH, MARK } from './wyrmway';

export const lookFor33 = (kind: PropKind): Look | null => (kind === 'icebreak' ? icebreak() : kind === 'pyrespire' ? pyrespire() : kind === 'cutsky' ? cutsky() : null);

/** Lumps of ice where the wyrm was, let go all at once. */
function icebreak(): Look {
  const N = 300;
  const own = { uH: { value: 0 }, uC: { value: new THREE.Vector3() }, uFwd: { value: new THREE.Vector2(0, 1) }, uSize: { value: 1 }, uFloor: { value: 0 }, uA: { value: 1 } };
  const mat = new THREE.ShaderMaterial({
    fog: false,
    uniforms: own,
    vertexShader: `
attribute vec4 aAt, aHow;
uniform float uH, uSize, uFloor;
uniform vec3 uC;
uniform vec2 uFwd;
varying vec3 vW, vP;
varying float vOwn;
void main() {
  // (Each holds a moment, the top of it first to go; then falls, turning, and lies where it lands.)
  float wait = 0.12 * aHow.w;
  float t = max(0.0, uH - wait);
  vec2 out2 = normalize(aAt.xz + 0.01);
  vec3 v = vec3(out2 * (2.5 + 7.0 * aHow.x), 0.0).xzy;
  v.y = 1.0 + 5.0 * aHow.y;
  vec3 p = aAt.xyz + v * min(t, 3.0) + vec3(0.0, -13.0 * t * t, 0.0);
  float low = uFloor - uC.y + 0.25 * aAt.w;
  float down = step(p.y, low);
  // (When it comes down, and that far out it stays.)
  float land = (v.y + sqrt(max(0.0, v.y * v.y + 52.0 * (aAt.y - low)))) / 26.0;
  float tt = min(t, land);
  p = aAt.xyz + v * tt + vec3(0.0, -13.0 * tt * tt, 0.0);
  p.y = max(p.y, low);
  float spin = (2.0 + 5.0 * aHow.z) * tt + aHow.w * 6.0;
  vec3 ax = normalize(aHow.xyz - 0.5 + 0.01);
  vec3 q = position * aAt.w * uSize * mix(1.0, 0.6, down);
  q = q * cos(spin) + cross(ax, q) * sin(spin) + ax * dot(ax, q) * (1.0 - cos(spin));
  p += q;
  vec3 w = vec3(uFwd.y * p.x + uFwd.x * p.z, p.y, -uFwd.x * p.x + uFwd.y * p.z) + uC;
  vW = w;
  vP = position;
  vOwn = aHow.z;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`,
    fragmentShader: `
varying vec3 vW, vP;
varying float vOwn;
uniform float uA;
${NOISE}
void main() {
  vec3 N = normalize(cross(dFdx(vW), dFdy(vW)));
  vec3 V = normalize(cameraPosition - vW);
  N *= sign(dot(N, V) + 0.0001);
  float edge = pow(1.0 - max(0.0, dot(N, V)), 2.0);
  float lit = 0.5 + 0.5 * dot(N, normalize(vec3(0.3, 0.85, 0.25)));
  float rime = noise(vP.xy * 6.0 + vP.z * 5.0 + vOwn * 40.0, 4096.0);
  vec3 col = mix(vec3(0.05, 0.27, 0.38), vec3(0.62, 0.86, 0.95), lit * 0.75 + 0.25 * rime) + vec3(0.4, 0.75, 0.85) * edge * 0.7;
  col += vec3(1.0) * pow(max(0.0, dot(reflect(-V, N), normalize(vec3(0.2, 0.7, 0.5)))), 18.0) * 0.9;
  if (uA < 0.99 && hash(floor(gl_FragCoord.xy)) > uA) discard;
  gl_FragColor = vec4(col, 1.0);
}`,
  });
  const g = new THREE.InstancedBufferGeometry();
  const lump = new THREE.OctahedronGeometry(1, 0);
  lump.scale(0.75, 1.25, 0.6);
  g.setAttribute('position', lump.getAttribute('position'));
  const at = new Float32Array(N * 4);
  const how = new Float32Array(N * 4);
  const p = new THREE.Vector3();
  const { sea, coiled } = MARK();
  for (let i = 0; i < N; i++) {
    // (Most of it along the wyrm; some the ball they were in; some the wave that stood up round the foot of it.)
    const kind = i % 6;
    const [a, b, c] = [chance(i, 1), chance(i, 2), chance(i, 3)];
    if (kind === 5) p.setFromSphericalCoords(4.4 * Math.cbrt(a), Math.acos(2 * b - 1), c * 7).setY(p.y + HIGH);
    else if (kind === 4) p.set(Math.cos(c * 6.3) * (4 + 4 * a), 9 * b, Math.sin(c * 6.3) * (4 + 4 * a));
    else {
      along(0, sea + (coiled - sea + 6) * ((i + a) / N), p);
      p.x += 3 * (a - 0.5);
      p.y += 3 * (b - 0.5);
      p.z += 3 * (c - 0.5);
    }
    at.set([p.x, p.y, p.z, 0.35 + 1.25 * chance(i, 4) ** 2 + (kind < 4 ? 0.25 : 0)], i * 4);
    how.set([chance(i, 5), chance(i, 6), chance(i, 7), chance(i, 8)], i * 4);
  }
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4));
  g.setAttribute('aHow', new THREE.InstancedBufferAttribute(how, 4));
  g.instanceCount = N;
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  return {
    obj: m,
    pose(pr) {
      m.visible = pr.a > 0.01;
      own.uH.value = pr.h;
      own.uC.value.set(pr.x, pr.y, pr.z);
      own.uFwd.value.set(pr.nx, pr.nz).normalize();
      own.uSize.value = pr.r;
      own.uFloor.value = pr.ty;
      own.uA.value = pr.a;
    },
  };
}

/** Three skins of wind, one in another, that catch. */
function pyrespire(): Look {
  const shape = new THREE.PlaneGeometry(Math.PI * 2, 1, 56, 34);
  shape.translate(Math.PI, 0.5, 0);
  const g = new THREE.Group();
  const skins = [1, 0.7, 0.36].map((wide, i) => {
    const own = { uT: { value: 0 }, uA: { value: 1 }, uFoot: { value: 1 }, uTop: { value: 1 }, uTall: { value: 1 }, uSpin: { value: 0 }, uFire: { value: 0 }, uWhite: { value: 0 }, uStray: { value: 0 } };
    const mat = new THREE.ShaderMaterial({
      ...LAID,
      uniforms: own,
      vertexShader: `
uniform float uT, uFoot, uTop, uTall, uStray;
varying vec2 vQ;
varying vec3 vN, vV;
void main() {
  float u = position.y, a = position.x;
  float r = ${wide.toFixed(2)} * mix(uFoot, uTop, pow(u, 1.7)) * (1.0 + 0.07 * sin(u * 19.0 - uT * 7.0 + ${i}.0));
  vec2 mid = uStray * u * vec2(sin(u * 4.2 - uT * 1.9), cos(u * 3.6 - uT * 1.6));
  vec3 p = vec3(cos(a) * r + mid.x, u * uTall, sin(a) * r + mid.y);
  vN = normalize(vec3(cos(a), -0.35, sin(a)));
  vec4 w = modelMatrix * vec4(p, 1.0);
  vV = cameraPosition - w.xyz;
  vQ = vec2(a * 0.95493, u); // (six to the turn)
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
      fragmentShader: `
uniform float uT, uA, uTall, uSpin, uFire, uWhite, uFoot;
varying vec2 vQ;
varying vec3 vN, vV;
${NOISE}
void main() {
  // Wound round as it goes up; the smaller of it going faster.
  float y = vQ.y * uTall;
  float wind = vQ.x + y * 0.11 - uSpin * ${(1 + i * 0.5).toFixed(1)};
  float a1 = noise(vec2(wind * 2.0 + 240.0, y * 0.13 - uT * 1.3), 12.0);
  float a2 = noise(vec2(wind * 5.0 + 240.0, y * 0.34 - uT * 2.6 + 7.0), 30.0);
  float a3 = noise(vec2(wind * 13.0 + 240.0, y * 0.95 - uT * 4.6), 78.0);
  float f = a1 * 0.5 + a2 * 0.32 + a3 * 0.18;
  float face = abs(dot(normalize(vN), normalize(vV)));
  // As wind: pale strands, more of it seen at the sides.
  float air = smoothstep(0.42, 0.75, f) * (0.35 + 0.65 * pow(1.0 - face, 1.4));
  vec3 cool = mix(vec3(0.44, 0.52, 0.6), vec3(0.93, 0.98, 1.0), f);
  // As fire: from the top down to wherever it's got.
  float lit = smoothstep(0.0, 0.1, uFire * 1.16 - (1.0 - vQ.y) + 0.12 * (a2 - 0.5));
  float heat = smoothstep(0.3, 0.8, f + ${(0.05 + 0.1 * i).toFixed(2)} + 0.1 * uWhite);
  vec3 fire = mix(vec3(0.42, 0.03, 0.0), vec3(1.0, 0.33, 0.03), smoothstep(0.0, 0.4, heat));
  fire = mix(fire, vec3(1.0, 0.74, 0.22), smoothstep(0.35, 0.72, heat));
  fire = mix(fire, vec3(1.0, 0.97, 0.82), max(smoothstep(0.75, 1.0, heat), uWhite * smoothstep(0.1, 0.5, heat)));
  fire *= 1.15 + 0.5 * uWhite;
  float burn = smoothstep(0.26, 0.46, f + ${(0.06 * i).toFixed(2)} + 0.12 * uWhite);
  float front = exp(-pow((uFire * 1.16 - (1.0 - vQ.y) + 0.12 * (a2 - 0.5)) * 22.0, 2.0)) * step(0.01, uFire) * step(uFire, 0.985);
  vec3 col = mix(cool, fire, lit) + vec3(1.0, 0.85, 0.5) * front * 1.4;
  float al = mix(air * 0.8, burn * ${(0.72 + 0.1 * i).toFixed(2)}, lit) + front * 0.7;
  al = clamp(al, 0.0, 1.0) * uA * smoothstep(0.0, 0.025, vQ.y) * (1.0 - smoothstep(0.86, 1.0, vQ.y));
  if (al < 0.01) discard;
  // (Fire adds to what's behind it.)
  gl_FragColor = vec4(col * al, al * mix(1.0, 0.62, lit));
}`,
    });
    const m = new THREE.Mesh(shape, mat);
    m.frustumCulled = false;
    m.renderOrder = 4 + (2 - i) * 0.1;
    g.add(m);
    return own;
  });
  return {
    obj: g,
    pose(pr, t) {
      g.visible = pr.a > 0.01 && pr.h > 0.05;
      g.position.set(pr.x, pr.y, pr.z);
      for (const u of skins) {
        u.uT.value = t;
        u.uA.value = pr.a;
        u.uFoot.value = pr.r;
        u.uTop.value = pr.nx;
        u.uTall.value = pr.h;
        u.uSpin.value = pr.m;
        u.uFire.value = pr.k;
        u.uWhite.value = pr.ny;
        u.uStray.value = pr.nz;
      }
    },
  };
}

/** How high the middle of it is (radians). */
const LOOKED = 0.62;

/** The sky, in as many pieces as eight cuts leave it in: one grey sheet, till it's cut. */
function cutsky(): Look {
  const n = SKY_CUTS.length;
  const own = { uT: { value: 0 }, uA: { value: 1 }, uFwd: { value: new THREE.Vector2(0, 1) }, uMade: { value: 0 }, uSlid: { value: 0 }, uGone: { value: 0 } };
  const cuts = SKY_CUTS.map(([tip, off], i) => `  cut[${i}] = vec3(${(-Math.sin(tip)).toFixed(4)}, ${Math.cos(tip).toFixed(4)}, ${(-off).toFixed(4)});`).join('\n');
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    side: THREE.BackSide,
    uniforms: own,
    vertexShader: `
varying vec3 vD;
void main() { vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 40.0, 1.0); gl_Position.z = gl_Position.w * 0.99994; }`,
    fragmentShader: `
varying vec3 vD;
uniform float uT, uA, uMade, uSlid, uGone;
uniform vec2 uFwd;
${NOISE}
${CRACK}
// The grey of it: cloud, very flat, and a white sun somewhere behind.
vec3 sheet(vec3 e) {
  vec2 q = e.xy / (0.35 + abs(e.z));
  float c = noise(q * 2.2 + 30.0, 4096.0) * 0.6 + noise(q * 6.1 + 11.0, 4096.0) * 0.4;
  return mix(vec3(0.19, 0.25, 0.27), vec3(0.52, 0.62, 0.63), smoothstep(0.2, 0.85, c)) + vec3(0.17, 0.21, 0.2) * exp(-dot(q - vec2(0.16, 0.1), q - vec2(0.16, 0.1)) * 3.0);
}
void main() {
  vec3 d = normalize(vD);
  // Looked at from under it: x across, y up it, z at it.
  vec3 f = normalize(vec3(uFwd.x * ${Math.cos(LOOKED).toFixed(4)}, ${Math.sin(LOOKED).toFixed(4)}, uFwd.y * ${Math.cos(LOOKED).toFixed(4)}));
  vec3 s = normalize(cross(f, vec3(0.0, 1.0, 0.0)));
  vec3 u = cross(s, f);
  vec3 e = vec3(dot(d, s), dot(d, u), dot(d, f));
  vec3 cut[${n}];
${cuts}
  float id = 0.0, near = 9.0, fresh = 0.0, bit = 1.0;
  vec3 slid = vec3(0.0);
  for (int i = 0; i < ${n}; i++) {
    float come = clamp(uMade - float(i), 0.0, 1.0);
    if (come <= 0.0) break;
    float side = dot(e, cut[i]);
    // (It goes from one side of the sky to the other as it's made.)
    vec3 way = vec3(cut[i].y, -cut[i].x, 0.0);
    float reach = come * 2.6 - 1.3;
    float there = step(dot(e, way) * (mod(float(i), 2.0) * 2.0 - 1.0), reach);
    if (there > 0.5) {
      id += bit * step(0.0, side);
      slid += way * (side > 0.0 ? 1.0 : -1.0) * (0.4 + 0.6 * hash(vec2(float(i), 3.0)));
      near = min(near, abs(side));
      fresh = max(fresh, exp(-abs(side) * 90.0) * (1.0 - clamp((uMade - float(i) - 1.0) * 0.8, 0.0, 0.93)));
    }
    bit *= 2.0;
  }
  // Each piece goes in its own time: the nearest the middle last.
  float h = hash(vec2(id * 0.37 + 1.0, 5.0));
  float mid = clamp(length(e.xy - vec2(0.04, 0.06)) * 1.1 + step(e.z, 0.0), 0.0, 1.0);
  vec3 g = e + slid * 0.012 * uSlid;
  float lean = uSlid * (h - 0.5);
  vec3 col = sheet(g) * (1.0 + 0.5 * lean) + vec3(0.1, 0.13, 0.12) * lean;
  // (Cut, it's glass: the light of the sun runs over each piece differently.)
  col += vec3(0.7, 0.85, 0.8) * pow(max(0.0, sin(dot(e, vec3(2.0 + h * 3.0, 3.0 - h * 4.0, 1.0)) * 2.0 + h * 30.0 + uSlid * 1.4)), 14.0) * 0.4 * min(1.0, uSlid * 2.0);
  float line = exp(-near * 160.0) * min(1.0, uMade);
  col = mix(col, vec3(0.93, 1.0, 0.97), clamp(line + fresh * 0.75, 0.0, 1.0));
  // What's behind it: morning, a very long way up.
  float hi = max(0.0, d.y);
  vec3 behind = mix(vec3(1.0, 0.72, 0.4), vec3(0.28, 0.5, 0.86), smoothstep(0.0, 0.5, hi));
  behind = mix(behind, vec3(0.08, 0.17, 0.46), smoothstep(0.45, 1.0, hi));
  vec2 b = e.xy / (0.3 + abs(e.z));
  float cl = noise(b * vec2(1.6, 4.5) + 71.0 + uT * 0.02, 4096.0) * 0.6 + noise(b * vec2(4.0, 11.0) + 13.0, 4096.0) * 0.4;
  behind = mix(behind, vec3(1.0, 0.86, 0.68), smoothstep(0.55, 0.85, cl) * 0.75 * (1.0 - smoothstep(0.55, 0.95, hi)));
  float rays = noise(vec2(atan(e.y + 0.42, e.x) * 14.0 + 60.0, 1.0 + uT * 0.05), 4096.0);
  behind += vec3(1.0, 0.8, 0.5) * exp(-dot(b - vec2(0.0, -0.42), b - vec2(0.0, -0.42)) * 5.0) * (0.38 + 0.34 * rays);
  // (Gone from one edge of the piece to the other, white where it's going.)
  float when = 0.08 + 0.9 * (1.0 - mid) * 0.75 + 0.22 * h;
  float left = when - uGone * 1.12 + 0.03 * (noise(e.xy * 9.0, 4096.0) - 0.5);
  float open = 1.0 - smoothstep(-0.004, 0.004, left);
  col = mix(col, behind, open);
  col += vec3(1.0, 0.95, 0.85) * exp(-abs(left) * 60.0) * step(0.001, uGone) * 0.8;
  gl_FragColor = vec4(col * uA, uA);
}`,
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), mat);
  ball.frustumCulled = false;
  ball.renderOrder = -8;
  return {
    obj: ball,
    pose(pr, t) {
      ball.visible = pr.a > 0.01;
      own.uT.value = t;
      own.uA.value = pr.a;
      own.uFwd.value.set(pr.nx, pr.nz).normalize();
      own.uMade.value = pr.h;
      own.uSlid.value = pr.k;
      own.uGone.value = pr.m;
    },
  };
}
