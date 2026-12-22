// What Heaven's Fetters and Ninefold Seal (moves9.ts) are made of: chain by the link, the anchor heaven hangs from and the
// hole it comes down through; paper seals as tall as towers, a flight of small ones, and the seal they all stand on.
// See cutaway.ts for what each kind's numbers mean. (These shaders write the screen's own colours.)

import * as THREE from 'three';
import type { PropKind } from './cutaway';
import { CRACK, NOISE } from './noise';
import type { Look } from './props2';
import { chance, LAID, screen, UP } from './props7';
import { FLAT_VERT, ON_GROUND, sheet } from './props8';

export function lookFor9(kind: PropKind): Look | null {
  if (kind === 'links') return links();
  if (kind === 'anchor') return anchor();
  if (kind === 'skyhole') return skyhole();
  if (kind === 'ofuda') return ofuda();
  if (kind === 'papers') return papers();
  if (kind === 'mandala') return mandala();
  return null;
}

const a1 = new THREE.Vector3();
const a2 = new THREE.Vector3();
const a3 = new THREE.Vector3();
const a4 = new THREE.Vector3();
const a5 = new THREE.Vector3();
const q1 = new THREE.Quaternion();
const m1 = new THREE.Matrix4();

/** A letter of no language there is: a few strokes from place to place on a small grid. `p` 0..1 across it, `seed` which
 *  letter, `w` how thick the strokes. (Needs NOISE.) */
export const GLYPH = `
float stroke(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / max(dot(d, d), 0.0001), 0.0, 1.0)); }
vec2 post(float s, float i) { return 0.16 + 0.34 * floor(vec2(hash(vec2(s, i * 3.7 + 1.0)), hash(vec2(i * 5.3 + 2.0, s + 4.0))) * 2.99); }
float glyph(vec2 p, float seed, float w) {
  vec2 a = post(seed, 0.0);
  float d = 1.0;
  for (int i = 1; i < 6; i++) {
    vec2 b = post(seed, float(i));
    d = min(d, stroke(p, a, b));
    a = hash(vec2(seed, float(i) + 9.0)) > 0.62 ? post(seed, float(i) + 20.0) : b;
  }
  return 1.0 - smoothstep(w, w + 0.05, d);
}`;

// ---------------------------------------------------------------------------------------------------------------------

const LINK = new THREE.TorusGeometry(0.33, 0.115, 7, 14).scale(1, 1.55, 1.15);
const HEAD = new THREE.ConeGeometry(0.62, 2.4, 4).translate(0, 1.2, 0);
/** The same shape many times over, each knowing which it is (`aN`). */
const numbered = <G extends THREE.BufferGeometry>(g: G, n: number) => g.setAttribute('aN', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => i), 1)) as G;
const METAL_VERT = `
attribute float aN;
varying vec3 vN, vV;
varying float vAt;
void main() {
  mat4 m = modelMatrix;
#ifdef USE_INSTANCING
  m = modelMatrix * instanceMatrix;
  vAt = aN;
#else
  vAt = 0.0;
#endif
  vec4 w = m * vec4(position, 1.0);
  vN = normalize(mat3(m) * normal);
  vV = cameraPosition - w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const MOST = 110;
function links(): Look {
  const g = new THREE.Group();
  const mat = new THREE.ShaderMaterial({
    fog: false,
    transparent: true,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uHot: { value: 0 }, uC: { value: new THREE.Color() } },
    vertexShader: METAL_VERT,
    fragmentShader: `
varying vec3 vN, vV;
varying float vAt;
uniform float uT, uA, uHot;
uniform vec3 uC;
void main() {
  vec3 n = normalize(vN), v = normalize(vV);
  float day = 0.4 + 0.6 * max(0.0, dot(n, normalize(vec3(0.3, 0.85, 0.35))));
  float shine = pow(max(0.0, dot(reflect(-v, n), normalize(vec3(0.3, 0.85, 0.35)))), 22.0);
  float rim = pow(1.0 - abs(dot(n, v)), 2.2);
  // Light running up it, link by link.
  float run = pow(0.5 + 0.5 * sin(vAt * 0.42 - uT * 11.0), 6.0);
  vec3 col = uC * uC * (0.25 + 0.75 * day) + vec3(1.0, 0.94, 0.75) * shine * 0.55 + uC * (rim * 0.3 + run * 0.4);
  col = mix(col, mix(uC, vec3(1.0), 0.6), uHot);
  gl_FragColor = vec4(col, uA);
}`,
  });
  const m = new THREE.InstancedMesh(numbered(LINK.clone(), MOST), mat, MOST);
  m.frustumCulled = false;
  const head = new THREE.Mesh(HEAD, mat);
  head.frustumCulled = false;
  g.add(m, head);
  const s = new THREE.Vector3();
  return {
    obj: g,
    pose(pr, t) {
      // Along a curve from one end to the other, thrown out to (nx,ny,nz) from the straight in the middle.
      const mx = (pr.x + pr.tx) / 2 + pr.nx * 2;
      const my = (pr.y + pr.ty) / 2 + pr.ny * 2;
      const mz = (pr.z + pr.tz) / 2 + pr.nz * 2;
      const at = (k: number, o: THREE.Vector3) => {
        const a = (1 - k) * (1 - k);
        const b = 2 * k * (1 - k);
        const c = k * k;
        return o.set(a * pr.x + b * mx + c * pr.tx, a * pr.y + b * my + c * pr.ty, a * pr.z + b * mz + c * pr.tz);
      };
      let len = 0;
      at(0, a1);
      for (let i = 1; i <= 10; i++) {
        at(i / 10, a2);
        len += a2.distanceTo(a1);
        a1.copy(a2);
      }
      const shown = Math.min(1, Math.max(0, pr.h));
      g.visible = pr.a > 0.01 && shown > 0.005 && len > 0.05;
      if (!g.visible) return;
      let step = pr.r * 0.74;
      let n = Math.ceil(len / step);
      const size = n > MOST ? (pr.r * n) / MOST : pr.r; // (too long for its links: they're longer)
      if (n > MOST) {
        n = MOST;
        step = len / MOST;
      }
      const slide = ((pr.m / step) % 1 + 1) % 1;
      let j = 0;
      a5.set(0, 0, 0);
      for (let i = 0; i < n; i++) {
        const k = (i + slide) / n;
        if (k > shown) break;
        at(k, a1);
        at(Math.min(1, k + 0.01), a2);
        if (k > 0.985) at(k - 0.01, a2).sub(a1).negate();
        else a2.sub(a1);
        a2.normalize();
        a3.crossVectors(a2, Math.abs(a2.y) > 0.9 ? a5.set(1, 0, 0) : UP).normalize();
        a4.crossVectors(a2, a3);
        // (Each a quarter turned from the last.)
        const odd = (i + Math.floor(pr.m / step)) % 2 !== 0;
        m1.makeBasis(odd ? a4 : a3, a2, odd ? a3.negate() : a4).scale(s.setScalar(size));
        m1.setPosition(a1);
        m.setMatrixAt(j++, m1);
      }
      m.count = j;
      m.instanceMatrix.needsUpdate = true;
      head.visible = pr.k > 0.5;
      if (head.visible) {
        at(shown, a1);
        at(Math.max(0, shown - 0.02), a2);
        a3.copy(a1).sub(a2).normalize();
        head.position.copy(a1);
        head.quaternion.setFromUnitVectors(UP, a3);
        head.scale.setScalar(size * 0.8);
      }
      mat.uniforms.uT.value = t;
      mat.uniforms.uA.value = pr.a;
      mat.uniforms.uHot.value = pr.k > 0.5 ? pr.k * 2 - 2 : pr.k * 2; // (`k`: 0..0.5 its heat; 1 and up the same, with a head)
      screen(mat.uniforms.uC, pr.color);
    },
  };
}

/** An anchor a unit tall, standing on its crown: shank, stock, ring, two arms and their flukes. */
const ANCHOR = (() => {
  const list: THREE.BufferGeometry[] = [];
  const shank = new THREE.CylinderGeometry(0.032, 0.06, 0.8, 8).translate(0, 0.45, 0);
  const collar = new THREE.CylinderGeometry(0.06, 0.06, 0.07, 8).translate(0, 0.76, 0);
  const stock = new THREE.CylinderGeometry(0.026, 0.026, 0.62, 8).rotateX(Math.PI / 2).translate(0, 0.76, 0);
  const ring = new THREE.TorusGeometry(0.085, 0.022, 8, 20).translate(0, 0.93, 0);
  list.push(shank, collar, stock, ring);
  for (const s of [-1, 1]) {
    list.push(new THREE.SphereGeometry(0.045, 8, 6).translate(0, 0.76, 0.31 * s));
    const arm = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.03, 0), new THREE.Vector3(0.17 * s, 0.06, 0), new THREE.Vector3(0.32 * s, 0.17, 0), new THREE.Vector3(0.4 * s, 0.34, 0)]);
    list.push(new THREE.TubeGeometry(arm, 14, 0.045, 8));
    // The fluke: a broad barbed leaf, its point up and out.
    const leaf = new THREE.Shape();
    leaf.moveTo(0, 0.2);
    leaf.lineTo(0.12, -0.05);
    leaf.lineTo(0.04, -0.02);
    leaf.lineTo(0, -0.1);
    leaf.lineTo(-0.04, -0.02);
    leaf.lineTo(-0.12, -0.05);
    leaf.closePath();
    list.push(new THREE.ExtrudeGeometry(leaf, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 }).translate(0, 0, -0.015).rotateY(Math.PI / 2).rotateZ(-0.35 * s).translate(0.4 * s, 0.33, 0));
  }
  // The crown: a spike under the middle.
  list.push(new THREE.ConeGeometry(0.075, 0.2, 6).rotateX(Math.PI).translate(0, -0.01, 0));
  return list;
})();
function anchor(): Look {
  const mat = new THREE.ShaderMaterial({
    fog: false,
    transparent: true,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uK: { value: 0 }, uHot: { value: 0 }, uC: { value: new THREE.Color() } },
    vertexShader: `
varying vec3 vN, vV, vP;
void main() { vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
varying vec3 vN, vV, vP;
uniform float uT, uA, uK, uHot;
uniform vec3 uC;
${NOISE}
${CRACK}
${GLYPH}
void main() {
  vec3 n = normalize(vN), v = normalize(vV);
  float day = 0.35 + 0.65 * max(0.0, dot(n, normalize(vec3(0.3, 0.85, 0.35))));
  float shine = pow(max(0.0, dot(reflect(-v, n), normalize(vec3(0.3, 0.85, 0.35)))), 10.0);
  float rim = pow(1.0 - abs(dot(n, v)), 2.0);
  vec2 q = vec2(atan(vP.z, vP.x) * 0.12 + vP.x, vP.y - vP.z * 0.7);
  float rust = noise(q * 26.0, 4096.0);
  // Old iron, gilt where it's worn.
  vec3 col = mix(vec3(0.11, 0.12, 0.19), vec3(0.27, 0.25, 0.29), rust) * day * 1.2 + vec3(1.0, 0.9, 0.66) * shine * 0.3;
  // Letters cut in it, lit from the foot up.
  vec2 cell = vec2(vP.x * 11.0 + 0.5, vP.y * 11.0);
  float front = abs(vP.z) < 0.2 ? glyph(fract(cell), floor(cell.x) * 7.0 + floor(cell.y) + 3.0, 0.07) : 0.0;
  float lit = smoothstep(0.0, 0.12, uK * 1.15 - vP.y);
  float veins = 1.0 - smoothstep(0.0, 0.1, crack(q * 9.0));
  float glow = max(front, veins * 0.6) * lit * (0.8 + 0.2 * sin(uT * 7.0 + vP.y * 20.0));
  col += uC * (0.04 + 0.6 * rim * rim);
  col = mix(col, mix(uC, vec3(1.0), 0.3), clamp(glow, 0.0, 1.0));
  col = mix(col, mix(uC, vec3(1.0), 0.75), uHot);
  gl_FragColor = vec4(col, uA);
}`,
  });
  const g = new THREE.Group();
  for (const geo of ANCHOR) {
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    g.add(m);
  }
  return {
    obj: g,
    pose(pr, t) {
      g.visible = pr.a > 0.01;
      g.position.set(pr.x, pr.y, pr.z);
      g.quaternion.setFromUnitVectors(UP, a1.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z).normalize()).multiply(q1.setFromAxisAngle(UP, pr.m));
      g.scale.setScalar(pr.r);
      mat.uniforms.uT.value = t;
      mat.uniforms.uA.value = pr.a;
      mat.uniforms.uK.value = pr.k;
      mat.uniforms.uHot.value = pr.h;
      screen(mat.uniforms.uC, pr.color);
    },
  };
}

function skyhole(): Look {
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uH: { value: 0 }, uC: { value: new THREE.Color() } },
    vertexShader: FLAT_VERT,
    fragmentShader: `
varying vec2 vUv;
uniform float uT, uA, uH;
uniform vec3 uC;
${NOISE}
void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float r = length(p), a = atan(p.x, p.y);
  float turn = a / 6.2831853 + uT * 0.05 + 0.35 / (r + 0.3);
  float billow = noise(vec2(turn * 9.0, r * 5.0 - uT * 0.3), 9.0) * 0.6 + noise(vec2(turn * 22.0, r * 11.0 + uT * 0.2), 22.0) * 0.4;
  float hole = 0.36 * uH;
  float edge = r - hole - (billow - 0.5) * 0.16 * min(1.0, uH * 3.0);
  float cloud = smoothstep(0.0, 0.05, edge) * (1.0 - smoothstep(0.45, 1.0, r + (billow - 0.5) * 0.35));
  float lining = exp(-max(0.0, edge) * 11.0) * smoothstep(-0.02, 0.02, edge) * step(0.01, uH);
  float light = (1.0 - smoothstep(-0.1, 0.02, edge)) * step(0.01, uH);
  vec3 col = mix(vec3(0.1, 0.11, 0.2), vec3(0.42, 0.43, 0.58), billow) * cloud * 0.95;
  col += mix(uC, vec3(1.0), 0.5) * lining * 0.95 * (0.5 + 0.7 * billow);
  float rays = 0.75 + 0.25 * noise(vec2(a * 4.0, uT * 0.8), 4096.0);
  col += mix(uC, vec3(1.0), 0.7) * light * rays;
  float al = max(cloud * 0.95, light);
  gl_FragColor = vec4(col * uA, al * uA);
}`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(Math.PI / 2), mat);
  m.frustumCulled = false;
  m.renderOrder = -1;
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01;
      m.position.set(pr.x, pr.y, pr.z);
      m.scale.setScalar(pr.r);
      mat.uniforms.uT.value = t;
      mat.uniforms.uA.value = pr.a;
      mat.uniforms.uH.value = pr.h;
      screen(mat.uniforms.uC, pr.color);
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------

/** The face of a paper seal: `q` 0..1 over it (up the way it stands), `ink` how much is written, `glow` how it burns. */
const SEAL_FACE = `
vec4 face(vec2 q, float seed, float ink, float glow, vec3 tint) {
  float grain = noise(q * vec2(9.0, 40.0) + seed * 13.0, 4096.0);
  vec3 paper = mix(vec3(0.93, 0.86, 0.7), vec3(1.0, 0.97, 0.87), grain);
  vec2 e = min(q, 1.0 - q) * vec2(1.0, 2.8);
  float edge = min(e.x, e.y);
  float rule = 1.0 - smoothstep(0.018, 0.034, abs(edge - 0.085));
  // One great letter over four small ones, and a round stamp.
  float mark = 0.0;
  vec2 g1 = (q - vec2(0.18, 0.62)) / vec2(0.64, 0.23);
  if (g1.x > 0.0 && g1.x < 1.0 && g1.y > 0.0 && g1.y < 1.0) mark = glyph(g1, seed + 2.0, 0.09);
  vec2 g2 = (q - vec2(0.3, 0.27)) / vec2(0.4, 0.32);
  if (g2.x > 0.0 && g2.x < 1.0 && g2.y > 0.0 && g2.y < 1.0) mark = max(mark, glyph(vec2(g2.x, fract(g2.y * 2.0)), seed * 3.0 + floor(g2.y * 2.0) + 11.0, 0.08));
  float stamp = length((q - vec2(0.5, 0.17)) * vec2(1.0, 2.8));
  float seal = smoothstep(0.17, 0.155, stamp) * (1.0 - glyph((q - vec2(0.39, 0.131)) / vec2(0.22, 0.078), seed + 40.0, 0.09) * step(stamp, 0.12));
  float written = smoothstep(0.0, 0.06, ink * 1.1 - (1.0 - q.y) - 0.04 * grain);
  vec3 col = paper;
  col = mix(col, vec3(0.78, 0.12, 0.1), max(rule, seal) * 0.9);
  vec3 wet = mix(vec3(0.12, 0.05, 0.1), mix(tint, vec3(1.0), 0.3), glow);
  col = mix(col, wet, mark * written);
  return vec4(col + tint * glow * 0.22, 1.0);
}`;

function ofuda(): Look {
  const mat = new THREE.ShaderMaterial({
    fog: false,
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uInk: { value: 0 }, uGlow: { value: 0 }, uSeed: { value: 0 }, uC: { value: new THREE.Color() } },
    vertexShader: `
uniform float uT, uSeed;
varying vec2 vUv;
varying vec3 vN, vV;
void main() {
  vUv = uv;
  vec3 p = position;
  // (It bellies and curls a little at its corners.)
  float curl = sin(uv.y * 5.0 + uT * 2.2 + uSeed) * 0.012 * uv.y + pow(abs(uv.x - 0.5) * 2.0, 3.0) * 0.02 * uv.y;
  p.z += curl;
  vec4 w = modelMatrix * vec4(p, 1.0);
  vN = mat3(modelMatrix) * vec3(0.0, -0.06 * cos(uv.y * 5.0 + uT * 2.2 + uSeed), 1.0);
  vV = cameraPosition - w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: `
varying vec2 vUv;
varying vec3 vN, vV;
uniform float uT, uA, uInk, uGlow, uSeed;
uniform vec3 uC;
${NOISE}
${GLYPH}
${SEAL_FACE}
void main() {
  vec4 f = face(vUv, uSeed, uInk, uGlow, uC);
  vec3 n = normalize(vN);
  if (dot(n, vV) < 0.0) n = -n;
  float day = 0.62 + 0.38 * max(0.0, dot(n, normalize(vec3(0.3, 0.85, 0.35))));
  float e = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y) * 2.8);
  vec3 col = f.rgb * mix(day, 1.0, uGlow * 0.6) + uC * exp(-e * 16.0) * uGlow * 0.9;
  // (Going, it burns away in from its edges.)
  float burn = uA - 1.0 + smoothstep(0.0, 0.5, e) * 0.5 + 0.5 * noise(vUv * vec2(5.0, 14.0) + uSeed, 4096.0) + 0.001;
  if (uA < 0.999 && burn < 0.0) discard;
  if (uA < 0.999) col = mix(mix(uC, vec3(1.0), 0.6), col, smoothstep(0.0, 0.14, burn));
  gl_FragColor = vec4(col, 1.0);
}`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 1, 6, 14).translate(0, 0.5, 0), mat);
  m.frustumCulled = false;
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01 && pr.r > 0.01;
      m.position.set(pr.x, pr.y, pr.z);
      a2.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z).normalize();
      a3.set(pr.nx, pr.ny, pr.nz);
      a1.crossVectors(a2, a3).normalize();
      a3.crossVectors(a1, a2).normalize();
      m.quaternion.setFromRotationMatrix(m1.makeBasis(a1, a2, a3));
      m.scale.setScalar(pr.r);
      const u = mat.uniforms;
      u.uT.value = t;
      u.uA.value = pr.a;
      u.uInk.value = pr.h;
      u.uGlow.value = pr.k;
      u.uSeed.value = pr.m;
      screen(u.uC, pr.color);
    },
  };
}

const FLIGHT = 90;
function papers(): Look {
  const mat = new THREE.ShaderMaterial({
    fog: false,
    side: THREE.DoubleSide,
    uniforms: { uGlow: { value: 0 }, uC: { value: new THREE.Color() } },
    vertexShader: `
attribute float aN;
varying vec2 vUv;
varying vec3 vN;
varying float vSeed;
void main() {
  vUv = uv;
  vSeed = aN;
  mat4 m = modelMatrix * instanceMatrix;
  vN = normalize(mat3(m) * normal);
  gl_Position = projectionMatrix * viewMatrix * m * vec4(position, 1.0);
}`,
    fragmentShader: `
varying vec2 vUv;
varying vec3 vN;
varying float vSeed;
uniform float uGlow;
uniform vec3 uC;
${NOISE}
${GLYPH}
${SEAL_FACE}
void main() {
  vec4 f = face(vUv, mod(vSeed, 17.0), 1.0, uGlow, uC);
  gl_FragColor = vec4(f.rgb * (0.68 + 0.32 * abs(normalize(vN).y)) , 1.0);
}`,
  });
  const m = new THREE.InstancedMesh(numbered(new THREE.PlaneGeometry(0.36, 1), FLIGHT), mat, FLIGHT);
  m.frustumCulled = false;
  const o = new THREE.Object3D();
  o.rotation.order = 'YXZ';
  return {
    obj: m,
    pose(pr) {
      // Loose (`k` 0) they whirl about the middle; bound (1) they lie round it in turns, like the wrappings of a parcel.
      const n = Math.round(FLIGHT * Math.min(1, Math.max(0, pr.a)));
      m.visible = n > 0;
      m.count = n;
      const w = Math.min(1, Math.max(0, pr.k));
      const turns = Math.max(3, Math.round(n / 7));
      for (let i = 0; i < n; i++) {
        const f1 = chance(i, 1);
        const f2 = chance(i, 2);
        const a = chance(i, 3) * Math.PI * 2 + pr.m * (2 + f1 * 1.7);
        const r = pr.r * (0.3 + 0.8 * f1);
        const y = pr.h * ((f2 + pr.m * 0.1 * (0.5 + f1)) % 1);
        const b = (i / n) * turns * Math.PI * 2 + pr.m * 0.15;
        const by = (i / n) * pr.h;
        const br = pr.r * (0.82 + 0.3 * Math.sin((i / n) * Math.PI));
        const x = Math.sin(a) * r * (1 - w) + Math.sin(b) * br * w;
        const z = Math.cos(a) * r * (1 - w) + Math.cos(b) * br * w;
        o.position.set(pr.x + x, pr.y + y * (1 - w) + by * w, pr.z + z);
        o.rotation.set(Math.sin(pr.m * 6 + i) * 1.1 * (1 - w) - 0.12 * w, a * (1 - w) + b * w, (Math.cos(pr.m * 5 + i * 2) * 1.2 + 1.3) * (1 - w) + (Math.PI / 2 - 0.16) * w);
        o.scale.setScalar(pr.ty > 0 ? pr.ty * (0.8 + 0.4 * f2) : 0.5 + 0.3 * f2);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      }
      m.instanceMatrix.needsUpdate = true;
      mat.uniforms.uGlow.value = pr.nx;
      screen(mat.uniforms.uC, pr.color);
    },
  };
}

function mandala(): Look {
  const mat = new THREE.ShaderMaterial({
    ...ON_GROUND,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uK: { value: 0 }, uM: { value: 0 }, uFlat: { value: 0 }, uC: { value: new THREE.Color() } },
    vertexShader: FLAT_VERT,
    fragmentShader: `
varying vec2 vUv;
uniform float uT, uA, uK, uM, uFlat;
uniform vec3 uC;
const float TAU = 6.2831853;
${NOISE}
${GLYPH}
float line(float d, float w) { return 1.0 - smoothstep(w * 0.5, w * 0.5 + 0.008, abs(d)); }
/** A ring of letters between r0 and r1. */
float script(vec2 p, float r, float r0, float r1, float n, float turn, float seed) {
  if (r < r0 || r > r1) return 0.0;
  float a = fract(atan(p.x, p.y) / TAU + turn) * n;
  return glyph(vec2(fract(a) * 1.25 - 0.12, (r - r0) / (r1 - r0)), floor(a) + seed, 0.075);
}
void main() {
  vec2 p = vUv;
  float r = length(p);
  if (r > 1.03) discard;
  float at = fract(atan(p.x, p.y) / TAU + 0.5);
  float ink = line(r - 0.985, 0.028) + line(r - 0.8, 0.014) + line(r - 0.77, 0.008) + line(r - 0.52, 0.012) + line(r - 0.2, 0.014);
  ink += script(p, r, 0.82, 0.965, 27.0, uM * 0.05, 3.0) + script(p, r, 0.54, 0.65, 18.0, -uM * 0.08, 60.0);
  // Nine lines, each from one post to the fourth on: a star with nine points.
  float star = 9.0;
  for (int i = 0; i < 9; i++) {
    float a = (float(i) / 9.0) * TAU, b = a + TAU * 4.0 / 9.0;
    star = min(star, stroke(p, vec2(sin(a), cos(a)) * 0.77, vec2(sin(b), cos(b)) * 0.77));
  }
  ink += line(star, 0.012);
  vec2 c = p / 0.32 + 0.5;
  if (r < 0.17) ink += glyph(c, 5.0, 0.07);
  ink = clamp(ink, 0.0, 1.0);
  // Written round from one side, and out from the middle, the wet end of it burning.
  float when = 0.55 * abs(at - 0.5) * 2.0 + 0.45 * r;
  float shown = smoothstep(when, when + 0.03, uK * 1.05);
  float wet = exp(-pow((uK * 1.05 - when - 0.02) * 14.0, 2.0)) * step(uK, 0.999);
  float wash = (1.0 - smoothstep(0.9, 1.0, r)) * shown * mix(0.12, 0.34, uFlat);
  float pulse = 0.85 + 0.15 * sin(uT * 6.0 - r * 9.0);
  vec3 lit = mix(uC, vec3(1.0), 0.35 * ink * pulse + 0.6 * wet);
  float a = ink * shown * pulse + wet * ink;
  vec3 col = lit * clamp(a, 0.0, 1.0) + mix(uC * 0.35, vec3(0.05, 0.02, 0.09), uFlat) * wash;
  gl_FragColor = vec4(col * uA, clamp(max(clamp(a, 0.0, 1.0) * 0.85, wash * mix(0.5, 2.0, uFlat)), 0.0, 1.0) * uA);
}`,
  });
  const s = sheet(16, 54);
  const laid = new THREE.Mesh(s.geo, mat);
  const hung = new THREE.Mesh(sheetFlat(), mat);
  const g = new THREE.Group();
  for (const m of [laid, hung]) {
    m.frustumCulled = false;
    m.renderOrder = 3;
    g.add(m);
  }
  const front = new THREE.Vector3(0, 0, 1);
  return {
    obj: g,
    pose(pr, t) {
      g.visible = pr.a > 0.01 && pr.r > 0.01;
      if (!g.visible) return;
      laid.visible = pr.h > 0.5; // (`h` 1: on the ground, however that lies; 0: hung in the air, facing (nx,ny,nz))
      hung.visible = !laid.visible;
      if (laid.visible) s.lay(pr.x, pr.z, pr.r, t);
      else {
        hung.position.set(pr.x, pr.y, pr.z);
        hung.quaternion.setFromUnitVectors(front, a1.set(pr.nx, pr.ny, pr.nz).normalize());
        hung.scale.setScalar(pr.r);
      }
      const u = mat.uniforms;
      u.uT.value = t;
      u.uA.value = pr.a;
      u.uK.value = pr.k;
      u.uM.value = pr.m;
      u.uFlat.value = laid.visible ? 1 : 0;
      screen(u.uC, pr.color);
    },
  };
}
/** A flat disc whose uv is where on it, -1..1. */
export function sheetFlat() {
  const g = new THREE.CircleGeometry(1.05, 48);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getY(i));
  return g;
}
