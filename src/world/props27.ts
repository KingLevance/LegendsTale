// What Stillwind is made of (stillwind.ts): leaves that hang where they are when the wind stops, and go up with everything
// else when it comes back; and a grey sky, cut open from side to side, with the day coming through. See cutaway.ts for
// what the numbers mean. (These shaders write the screen's own colours.)

import * as THREE from 'three';
import type { PropKind } from './cutaway';
import { NOISE } from './noise';
import type { Look } from './props2';
import { chance, LAID, screen } from './props7';

export function lookFor27(kind: PropKind): Look | null {
  if (kind === 'adrift') return adrift();
  if (kind === 'cleft') return cleft();
  return null;
}

const LEAVES = 190;
function adrift(): Look {
  const geo = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1, 1, 2);
  geo.index = quad.index;
  geo.setAttribute('position', quad.attributes.position);
  geo.setAttribute('uv', quad.attributes.uv);
  const seed = new Float32Array(LEAVES * 4);
  for (let i = 0; i < seed.length; i++) seed[i] = chance(i, 27);
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4));
  geo.instanceCount = LEAVES;
  const mat = new THREE.ShaderMaterial({
    fog: false,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uP: { value: 0 }, uA: { value: 1 }, uR: { value: 1 }, uH: { value: 1 }, uUp: { value: 0 }, uTurn: { value: 0 }, uWay: { value: new THREE.Vector2() }, uO: { value: new THREE.Vector3() }, uC: { value: new THREE.Color() } },
    // (Nothing in here goes by the clock: only by what it's told, so it can be stopped dead.)
    vertexShader: `
attribute vec4 aSeed;
uniform float uP, uR, uH, uUp, uTurn;
uniform vec2 uWay;
uniform vec3 uO;
varying vec2 vUv;
varying float vLit, vKind, vFade;
void main() {
  vUv = uv;
  float along = fract(aSeed.x + uP * 0.09 * (0.6 + 0.8 * aSeed.w)) * 2.0 - 1.0;
  float across = aSeed.y * 2.0 - 1.0;
  float up = uH * (0.03 + 0.97 * aSeed.z * aSeed.z);
  vec2 q = uR * (uWay * along + vec2(uWay.y, -uWay.x) * across);
  q *= 1.0 - 0.45 * uUp * (1.0 - uUp * 0.6);
  float a = uTurn * (0.5 + 0.9 * aSeed.w);
  q = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
  up += 0.35 * sin(uP * 1.3 + aSeed.x * 30.0) + uUp * (7.0 + 30.0 * aSeed.w);
  vec3 at = uO + vec3(q.x, up, q.y);
  float p = uP * (1.6 + 2.4 * aSeed.y) + aSeed.z * 40.0, r = uP * (1.1 + 1.8 * aSeed.x) + aSeed.w * 40.0;
  vec3 X = vec3(cos(p), sin(p) * sin(r), sin(p) * cos(r));
  vec3 Y = vec3(0.0, cos(r), -sin(r));
  vec3 n = cross(X, Y);
  float size = 0.26 + 0.26 * aSeed.y;
  at += X * position.x * size * 0.62 + Y * position.y * size * 1.25 + n * (0.25 - uv.y * (1.0 - uv.y)) * size * 0.6;
  vLit = 0.74 + 0.32 * abs(n.y);
  vKind = aSeed.w;
  vFade = 1.0 - smoothstep(0.86, 1.0, abs(along));
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
}`,
    fragmentShader: `
varying vec2 vUv;
varying float vLit, vKind, vFade;
uniform float uA;
uniform vec3 uC;
void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float w = 0.92 * (1.0 - p.y * p.y) * (0.86 - 0.22 * p.y);
  float a = (1.0 - smoothstep(w - 0.1, w, abs(p.x))) * vFade * uA;
  if (a < 0.03) discard;
  vec3 col = vKind < 0.5 ? uC : vKind < 0.8 ? mix(uC, vec3(0.96, 0.93, 0.62), 0.6) : vec3(0.95, 1.0, 0.95);
  gl_FragColor = vec4(col * vLit * (0.8 + 0.3 * smoothstep(0.0, 0.14, abs(p.x))), a);
}`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  return {
    obj: mesh,
    pose(pr) {
      mesh.visible = pr.a > 0.01;
      const u = mat.uniforms;
      u.uP.value = pr.k;
      u.uA.value = pr.a;
      u.uR.value = pr.r;
      u.uH.value = pr.ny;
      u.uUp.value = pr.h;
      u.uTurn.value = pr.m;
      (u.uWay.value as THREE.Vector2).set(pr.nx, pr.nz);
      (u.uO.value as THREE.Vector3).set(pr.x, pr.y, pr.z);
      screen(u.uC, pr.color);
    },
  };
}

const RAYS = 11;
function cleft(): Look {
  const sky = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uH: { value: 0 }, uLine: { value: 0 }, uC: { value: new THREE.Color() } },
    vertexShader: `
varying vec2 vP;
void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    // x runs along the cut, y across it. The cloud's drawn aside whole, not worn away, so it's seen to part.
    fragmentShader: `
varying vec2 vP;
uniform float uT, uA, uH, uLine;
uniform vec3 uC;
${NOISE}
float fbm(vec2 p) { return noise(p, 512.0) * 0.52 + noise(p * 2.3 + 11.0, 512.0) * 0.3 + noise(p * 5.1 + 31.0, 512.0) * 0.18; }
void main() {
  float r = length(vP);
  if (r > 1.0) discard;
  float reach = max(0.0, 1.0 - vP.x * vP.x * 1.5);
  float wide = 0.23 * uH * pow(reach, 0.8);
  float side = vP.y < 0.0 ? -1.0 : 1.0;
  float bank = exp(-max(0.0, abs(vP.y) - wide) * 5.0);
  vec2 q = vec2(vP.x, vP.y - side * wide * bank);
  float b = fbm(q * 9.0 + 200.0 + vec2(uT * 0.012, 0.0));
  float edge = abs(vP.y) - wide - (b - 0.5) * 0.11 * min(1.0, uH * 4.0) * step(0.001, reach);
  float cloud = uH > 0.001 ? smoothstep(0.0, 0.02, edge) : 1.0;
  float near = exp(-max(0.0, edge) * 13.0) * min(1.0, uH * 3.0) * smoothstep(0.0, 0.25, reach);
  vec3 grey = mix(vec3(0.36, 0.41, 0.45), vec3(0.72, 0.77, 0.78), smoothstep(0.25, 0.78, b));
  vec3 col = mix(grey, mix(uC, vec3(1.0), 0.55) * (0.72 + 0.45 * b), clamp(near * 1.15, 0.0, 1.0));
  vec3 day = mix(vec3(1.0, 0.98, 0.86), vec3(0.42, 0.74, 0.98), smoothstep(0.0, 0.8, abs(vP.y) / max(wide, 0.001)) * 0.45 + 0.35 * abs(vP.x));
  col = mix(day, col, cloud);
  float line = exp(-abs(vP.y) * 260.0) * uLine * smoothstep(0.0, 0.1, reach);
  col += line * vec3(0.9, 1.0, 0.95);
  float a = uA * (1.0 - smoothstep(0.25, 0.98, r));
  gl_FragColor = vec4(col * a, a);
}`,
  });
  const over = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(Math.PI / 2), sky);
  over.frustumCulled = false;
  over.renderOrder = -2;
  // The day, down through it: shafts standing along the cut, each turned to the lens.
  const geo = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  geo.index = quad.index;
  geo.setAttribute('position', quad.attributes.position);
  geo.setAttribute('uv', quad.attributes.uv);
  const seed = new Float32Array(RAYS * 4);
  for (let i = 0; i < RAYS; i++) seed.set([(i + 0.5) / RAYS - 0.5 + (chance(i, 3) - 0.5) * 0.06, chance(i, 4), chance(i, 5), chance(i, 6)], i * 4);
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4));
  geo.instanceCount = RAYS;
  const shaft = new THREE.ShaderMaterial({
    fog: false,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uTop: { value: 40 }, uSpan: { value: 60 }, uO: { value: new THREE.Vector3() }, uAlong: { value: new THREE.Vector2(1, 0) } },
    vertexShader: `
attribute vec4 aSeed;
uniform float uTop, uSpan;
uniform vec3 uO;
uniform vec2 uAlong;
varying vec2 vUv;
varying float vK;
void main() {
  vUv = uv;
  vK = 0.45 + 0.55 * aSeed.y;
  vec2 lean = vec2(uAlong.y, -uAlong.x) * (3.0 + 3.0 * aSeed.w) + uAlong * (aSeed.x * 12.0);
  float d = 0.5 - position.y;
  vec3 at = uO + vec3(uAlong.x, 0.0, uAlong.y) * aSeed.x * uSpan + vec3(lean.x * d, -uTop * d, lean.y * d);
  vec3 look = cameraPosition - at;
  vec2 face = normalize(vec2(look.z, -look.x) + 1e-4);
  at.xz += face * position.x * (2.2 + 4.5 * aSeed.z) * (0.75 + 0.7 * d);
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
}`,
    fragmentShader: `
varying vec2 vUv;
varying float vK;
uniform float uT, uA;
void main() {
  float x = abs(vUv.x - 0.5) * 2.0;
  float a = pow(1.0 - x, 1.6) * smoothstep(0.0, 0.3, vUv.y) * (1.0 - 0.35 * vUv.y) * vK * uA;
  gl_FragColor = vec4(vec3(1.0, 0.96, 0.8) * a * (0.9 + 0.1 * sin(uT * 0.9 + vK * 30.0)), a);
}`,
  });
  const rays = new THREE.Mesh(geo, shaft);
  rays.frustumCulled = false;
  rays.renderOrder = 4;
  const g = new THREE.Group();
  g.add(over, rays);
  return {
    obj: g,
    pose(pr, t) {
      over.visible = pr.a > 0.01;
      over.position.set(pr.x, pr.y, pr.z);
      over.rotation.set(0, Math.atan2(-pr.nz, pr.nx), 0);
      over.scale.set(pr.r, 1, pr.r);
      const u = sky.uniforms;
      u.uT.value = t;
      u.uA.value = pr.a;
      u.uH.value = pr.h;
      u.uLine.value = pr.k;
      screen(u.uC, pr.color);
      const v = shaft.uniforms;
      rays.visible = pr.m > 0.01;
      v.uT.value = t;
      v.uA.value = 0.34 * pr.m;
      v.uTop.value = pr.y - pr.ty;
      v.uSpan.value = pr.r * 0.62;
      (v.uO.value as THREE.Vector3).set(pr.x, pr.y, pr.z);
      (v.uAlong.value as THREE.Vector2).set(pr.nx, pr.nz);
    },
  };
}
