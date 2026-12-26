// What Subjugate is made of (subjugate.ts): black lightning, and the weight of it going out over the field. The lightning is
// really black: a dark core that covers what's behind it, with the colour only along its edges, so it's drawn over the
// picture and not added to it as light is. See cutaway.ts for what the numbers mean.

import * as THREE from 'three';
import type { PropKind } from './cutaway';
import { NOISE } from './noise';
import type { Look } from './props2';

export function lookFor26(kind: PropKind): Look | null {
  if (kind === 'blackbolt') return blackbolt();
  if (kind === 'pall') return pall();
  if (kind === 'hush') return hush();
  return null;
}

/** Drawn over what's behind by so much, and lit by its own light besides. */
const OVER = {
  fog: false,
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  blending: THREE.CustomBlending,
  blendEquation: THREE.AddEquation,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
  blendSrcAlpha: THREE.OneFactor,
  blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
} as const;
const QUAD = new THREE.PlaneGeometry(1, 1);
const eye = new THREE.Vector3();
const from = new THREE.Vector3();
const along = new THREE.Vector3();
const side = new THREE.Vector3();
const out = new THREE.Vector3();
const basis = new THREE.Matrix4();

function blackbolt(): Look {
  const mat = new THREE.ShaderMaterial({
    ...OVER,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uL: { value: 4 }, uK: { value: 1 }, uW: { value: 0.1 }, uSeed: { value: 0 }, uUp: { value: 0 }, uC: { value: new THREE.Color() } },
    vertexShader: `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    // One crooked line of straight pieces, and three that fork off it; all of it somewhere else a dozen times a second.
    fragmentShader: `
varying vec2 vUv;
uniform float uT, uA, uL, uK, uW, uSeed, uUp;
uniform vec3 uC;
${NOISE}
float zig(float x, float row) { float i = floor(x); return mix(hash(vec2(i, row)), hash(vec2(i + 1.0, row)), x - i) - 0.5; }
// (Along the ground it only ever strays up: the ground would cut it off.)
float path(float s, float row) {
  float c = (zig(s * 0.55, row) * 0.95 + zig(s * 1.9 + 7.0, row + 3.0) * 0.34) * smoothstep(0.0, 0.8, s);
  return mix(c, abs(c) * 1.2, uUp);
}
float near(float s, float y, float row) {
  float c = path(s, row);
  float lean = (path(s + 0.05, row) - c) / 0.05;
  return abs(y - c) / sqrt(1.0 + lean * lean);
}
void main() {
  float row = floor(uT * 12.0) * 5.0 + uSeed * 17.0;
  float s = vUv.x * uL;
  float y = (vUv.y - 0.5) * 2.0;
  // (Drawn out to a point at both ends, and gone before it gets there: never cut off square.)
  float x = vUv.x / max(uK, 0.01);
  float tip = max(0.02, smoothstep(-0.03, 0.24, x) * (1.0 - 0.45 * x) * (1.0 - smoothstep(0.6, 1.0, x)));
  float d = near(s, y, row) / tip;
  for (int i = 0; i < 3; i++) {
    float f = float(i);
    float s0 = uL * (0.16 + 0.24 * f + 0.12 * hash(vec2(f, row)));
    float go = s - s0;
    float reach = uL * 0.26;
    if (go < 0.0 || go > reach) continue;
    float way = hash(vec2(f + 9.0, row)) > 0.5 - uUp ? 1.0 : -1.0;
    float c = path(s0, row) + way * go * 0.62 + zig(go * 2.2, row + 20.0 + f) * 0.22 * min(1.0, go * 3.0);
    d = min(d, abs(y - c) / 1.25 / max(0.02, 0.66 * (1.0 - go / reach)) / max(tip, 0.3 * smoothstep(0.0, 0.2, x) * (1.0 - smoothstep(0.85, 1.0, x))));
  }
  float w = uW;
  float core = 1.0 - smoothstep(w * 0.8, w, d);
  float line = smoothstep(w * 0.75, w * 1.05, d) * (1.0 - smoothstep(w * 1.15, w * 1.7, d));
  float glow = exp(-max(0.0, d - w) / (w * 2.2)) * (1.0 - core);
  float edge = (1.0 - smoothstep(0.75, 1.0, abs(y))) * smoothstep(0.0, 0.2, x) * (1.0 - smoothstep(0.78, 0.99, x));
  float a = uA * edge * step(0.16, hash(vec2(row, 5.0)));
  vec3 col = uC * glow * 0.95 + mix(uC, vec3(1.0, 0.86, 0.8), 0.6) * line;
  gl_FragColor = vec4(col * a, clamp(core + glow * 0.45, 0.0, 1.0) * a);
}`,
  });
  const mesh = new THREE.Mesh(QUAD, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  mesh.matrixAutoUpdate = false;
  return {
    obj: mesh,
    pose(pr, t, camera) {
      camera.updateMatrixWorld();
      eye.setFromMatrixPosition(camera.matrixWorld);
      from.set(pr.x, pr.y, pr.z);
      along.set(pr.tx, pr.ty, pr.tz).sub(from);
      const long = along.length();
      mesh.visible = long > 0.01 && pr.a > 0.01;
      if (!mesh.visible) return;
      along.divideScalar(long);
      from.addScaledVector(along, long / 2);
      out.subVectors(eye, from);
      side.crossVectors(out, along).normalize();
      if (pr.nx && side.y < 0) side.negate();
      out.crossVectors(along, side);
      basis.makeBasis(along.multiplyScalar(long), side.multiplyScalar(pr.r * 2), out).setPosition(from);
      mesh.matrix.copy(basis);
      mesh.matrixWorldNeedsUpdate = true;
      const u = mat.uniforms;
      u.uT.value = t;
      u.uA.value = pr.a;
      u.uL.value = long / Math.max(0.05, pr.r);
      u.uK.value = pr.k;
      u.uW.value = pr.h;
      u.uSeed.value = pr.m;
      u.uUp.value = pr.nx;
      (u.uC.value as THREE.Color).set(pr.color).convertLinearToSRGB(); // (this shader writes the screen's own colours)
    },
  };
}

/** (Its skirt goes on down a way, for where the land falls off.) */
const SHELL = new THREE.SphereGeometry(1, 56, 22, 0, Math.PI * 2, 0, Math.PI * 0.6);

function hush(): Look {
  const mat = new THREE.ShaderMaterial({
    ...OVER,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uR: { value: 1 }, uK: { value: 0 }, uC: { value: new THREE.Color() } },
    vertexShader: `
varying vec3 vP, vV;
void main() {
  vP = position;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vV = cameraPosition - w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    // Next to nothing where you look through it, a soft edge, a line where it stands, and three rings at a time going out
    // from wherever a sound has just met it.
    fragmentShader: `
varying vec3 vP, vV;
uniform float uT, uA, uR, uK;
uniform vec3 uC;
${NOISE}
void main() {
  vec3 n = normalize(vP);
  float slant = 1.0 - abs(dot(n, normalize(vV)));
  float rings = 0.0;
  for (int i = 0; i < 3; i++) {
    float f = float(i);
    float beat = uT / 2.4 + f / 3.0;
    float t = fract(beat);
    float a = 6.2831853 * hash(vec2(floor(beat), f + 2.0));
    float h = 0.12 + 0.45 * hash(vec2(floor(beat) + 5.0, f));
    vec3 at = vec3(sin(a) * sqrt(1.0 - h * h), h, cos(a) * sqrt(1.0 - h * h));
    float d = distance(n, at);
    float front = t * 0.75;
    float wave = 0.5 + 0.5 * cos((d - front) * 70.0);
    rings += wave * wave * smoothstep(front + 0.02, front - 0.02, d) * smoothstep(front - 0.3, front, d) * (1.0 - t) * smoothstep(0.0, 0.08, t);
  }
  float high = vP.y * uR;
  float foot = exp(-abs(high) / 0.22);
  float haze = exp(-max(0.0, high) / 3.0);
  float glow = 0.05 + 0.5 * pow(slant, 3.0) + 0.16 * haze + 0.5 * rings + 0.85 * foot;
  float a = clamp(glow * (0.55 + 0.75 * uK), 0.0, 0.9) * uA;
  vec3 col = mix(uC, vec3(1.0, 0.97, 0.86), clamp(0.25 + rings * 0.5 + foot * 0.5, 0.0, 1.0));
  gl_FragColor = vec4(col * a, a * 0.6);
}`,
  });
  const mesh = new THREE.Mesh(SHELL, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  return {
    obj: mesh,
    pose(pr, t) {
      mesh.visible = pr.a > 0.01 && pr.r > 0.01;
      mesh.position.set(pr.x, pr.y, pr.z);
      mesh.scale.set(pr.r, pr.r * 0.62, pr.r);
      const u = mat.uniforms;
      u.uT.value = t;
      u.uA.value = pr.a;
      u.uR.value = pr.r * 0.62;
      u.uK.value = pr.k;
      (u.uC.value as THREE.Color).set(pr.color).convertLinearToSRGB(); // (this shader writes the screen's own colours)
    },
  };
}

function pall(): Look {
  const mat = new THREE.ShaderMaterial({
    ...OVER,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uR: { value: 1 }, uC: { value: new THREE.Color() } },
    vertexShader: `
varying vec3 vP, vN, vV;
void main() {
  vP = position;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vN = position;
  vV = cameraPosition - w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    // Dark where you look along it, all but clear where you look through it; black veins jumping about in its skin; and a
    // line of light where it meets the ground.
    fragmentShader: `
varying vec3 vP, vN, vV;
uniform float uT, uA, uR;
uniform vec3 uC;
${NOISE}
// (Noise in straight pieces, so what runs along it has corners.)
float hard(vec2 p, float wrap) {
  vec2 i = floor(p), f = fract(p);
  float x0 = mod(i.x, wrap), x1 = mod(i.x + 1.0, wrap);
  return mix(mix(hash(vec2(x0, i.y)), hash(vec2(x1, i.y)), f.x), mix(hash(vec2(x0, i.y + 1.0)), hash(vec2(x1, i.y + 1.0)), f.x), f.y);
}
float field(vec2 p, float many, float jump) { return hard(p + vec2(0.0, jump * 7.0), many) * 0.72 + hard(vec2(p.x * 3.0, p.y * 3.0 + jump * 11.0), many * 3.0) * 0.28; }
void main() {
  float slant = 1.0 - abs(dot(normalize(vN), normalize(vV)));
  float round = atan(vP.x, vP.z) / 6.2831853 + 0.5;
  float high = vP.y * uR;
  float jump = floor(uT * 12.0);
  float many = floor(clamp(uR * 1.1, 6.0, 40.0));
  vec2 at = vec2(round * many, high * 0.32);
  float n = field(at, many, jump);
  // (As far from the line as it is, and not as the noise says: or it's fat wherever that's flat.)
  vec2 steep = vec2(field(at + vec2(0.04, 0.0), many, jump) - n, field(at + vec2(0.0, 0.04), many, jump) - n) / 0.04;
  float d = abs(n - 0.5) / max(0.35, length(steep));
  float some = smoothstep(0.42, 0.6, noise(vec2(round * many * 0.5 + 3.0, high * 0.16 + jump * 3.0), many * 0.5));
  float vein = (1.0 - smoothstep(0.016, 0.022, d)) * some;
  float rim = (1.0 - smoothstep(0.022, 0.075, d)) * (1.0 - vein) * some;
  float foot = exp(-abs(high) / 0.55);
  float hot = exp(-abs(high) / 0.14);
  float shade = 0.1 + 0.62 * slant * slant + 0.4 * exp(-max(0.0, high) / 2.6);
  float edge = pow(slant, 7.0) * 0.55;
  float a = clamp(shade + vein + rim * 0.4, 0.0, 0.94) * uA;
  vec3 col = uC * (rim * 0.85 + foot * 0.8 + edge) + vec3(1.0, 0.85, 0.78) * hot * 0.9;
  gl_FragColor = vec4(col * uA, a);
}`,
  });
  const mesh = new THREE.Mesh(SHELL, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  return {
    obj: mesh,
    pose(pr, t) {
      mesh.visible = pr.a > 0.01 && pr.r > 0.01;
      mesh.position.set(pr.x, pr.y, pr.z);
      mesh.scale.setScalar(pr.r);
      const u = mat.uniforms;
      u.uT.value = t;
      u.uA.value = pr.a;
      u.uR.value = pr.r;
      (u.uC.value as THREE.Color).set(pr.color).convertLinearToSRGB(); // (this shader writes the screen's own colours)
    },
  };
}
