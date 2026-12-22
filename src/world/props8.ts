// Finer things for the light and arcane spells: white light split into its colours, a cut crystal, a clock laid on the
// ground, the cogs behind it, and stars that look like stars. See cutaway.ts for what each kind's numbers mean.

import * as THREE from 'three';
import { ground, type PropKind } from './cutaway';
import { NOISE } from './noise';
import type { Look } from './props2';
import { chance, LAID, screen, UP } from './props7';

export function lookFor8(kind: PropKind): Look | null {
  if (kind === 'spectrum') return spectrum();
  if (kind === 'gem') return gem();
  if (kind === 'clock') return clock();
  if (kind === 'cog') return cog();
  if (kind === 'fallstar') return fallstar();
  return null;
}

const a1 = new THREE.Vector3();
const q1 = new THREE.Quaternion();
/** Every colour in turn, as `h` goes round 0..1. */
export const BOW = `
vec3 bow(float h) { return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }`;

function spectrum(): Look {
  const g = new THREE.Group();
  const geo = new THREE.CylinderGeometry(1, 1, 1, 42, 36, true).translate(0, 0.5, 0);
  const make = (core: number) => {
    const mat = new THREE.ShaderMaterial({
      ...LAID,
      uniforms: { uT: { value: 0 }, uA: { value: 1 }, uR: { value: 1 }, uL: { value: 1 } },
      vertexShader: `
uniform float uT, uR, uL;
varying vec2 vUv;
varying vec3 vN, vV;
void main() {
  vUv = uv;
  vec3 p = position;
  float w = uR * mix(0.12, 1.0, pow(uv.y, 0.7)) * (1.0 + 0.05 * sin(uv.y * uL * 1.4 - uT * 22.0));
  p.xz *= w * ${core ? '0.3' : '1.0'};
  p.y *= uL;
  vec4 at = modelMatrix * vec4(p, 1.0);
  vN = normalize(mat3(modelMatrix) * vec3(position.x, 0.0, position.z));
  vV = cameraPosition - at.xyz;
  gl_Position = projectionMatrix * viewMatrix * at;
}`,
      fragmentShader: `
varying vec2 vUv;
varying vec3 vN, vV;
uniform float uT, uA, uL;
${NOISE}
${BOW}
void main() {
  float face = abs(dot(normalize(vN), normalize(vV)));
  float ends = smoothstep(0.0, 0.02, vUv.y) * (1.0 - smoothstep(0.72, 1.0, vUv.y));
${
  core
    ? `  float a = smoothstep(0.1, 0.9, face) * ends * uA;
  gl_FragColor = vec4(vec3(1.0) * a, a * 0.8);`
    : `  // Seven bands wound about it, each its own colour, with light running down them.
  float turn = vUv.x + vUv.y * uL * 0.045 - uT * 0.9;
  float h = fract(turn);
  float band = fract(h * 7.0);
  float edge = smoothstep(0.0, 0.16, band) * (1.0 - smoothstep(0.84, 1.0, band));
  vec3 col = bow((floor(h * 7.0) + 0.1) / 7.2);
  col = mix(col, vec3(1.0), 0.16);
  float run = noise(vec2(floor(h * 7.0) * 3.0 + band * 2.0, vUv.y * uL * 0.5 - uT * 16.0), 4096.0);
  float a = smoothstep(0.0, 0.45, face) * ends * (0.2 + 0.75 * edge * (0.45 + 0.8 * run)) * uA;
  gl_FragColor = vec4(col * a, a * 0.7);`
}
}`,
    });
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    m.renderOrder = core ? 6 : 5;
    g.add(m);
    return mat;
  };
  const mats = [make(0), make(1)];
  // The fan: seven bands side by side, opening from the crystal.
  const fan = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uL: { value: 1 }, uW: { value: 1 }, uO: { value: new THREE.Vector3() }, uD: { value: new THREE.Vector3() } },
    vertexShader: `
uniform float uL, uW;
uniform vec3 uO, uD;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), uD));
  // (Bowed up in the middle as it opens, as a rainbow is, so there's a face of it to see from behind.)
  float open = pow(uv.y, 0.62), x = (uv.x - 0.5) * 2.0;
  vec3 at = uO + uD * uv.y * uL + side * x * mix(0.15, uW, open) + vec3(0.0, uW * 0.62 * open * (1.0 - x * x), 0.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
}`,
    fragmentShader: `
varying vec2 vUv;
uniform float uT, uA, uL;
${NOISE}
${BOW}
void main() {
  float x = vUv.x * 7.0;
  float n = floor(x), f = fract(x);
  float body = smoothstep(0.02, 0.2, f) * (1.0 - smoothstep(0.8, 0.98, f));
  float heart = exp(-pow((f - 0.5) * 6.0, 2.0));
  float d = vUv.y * uL;
  float run = noise(vec2(n * 5.0 + f * 2.0, d * 0.45 - uT * (15.0 + n)), 4096.0);
  float pulse = smoothstep(0.75, 1.0, fract(d * 0.07 - uT * 2.6 + n * 0.13));
  float ends = smoothstep(0.0, 0.02, vUv.y) * (1.0 - smoothstep(0.62 + 0.25 * noise(vec2(n * 3.0, uT * 3.0), 4096.0), 1.0, vUv.y));
  vec3 col = mix(bow((n + 0.05) / 7.6), vec3(1.0), 0.08 + heart * (0.3 * run + 0.5 * pulse) + 0.6 * exp(-d * 0.5));
  float a = ends * (body * (0.42 + 0.4 * run) + heart * (0.2 + 0.3 * pulse)) * uA;
  gl_FragColor = vec4(col * a, a * 0.92);
}`,
  });
  const sheetOf = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 21, 24), fan);
  sheetOf.frustumCulled = false;
  sheetOf.renderOrder = 4;
  g.add(sheetOf);
  return {
    obj: g,
    pose(pr, t) {
      g.visible = pr.a > 0.01 && pr.r > 0.01;
      a1.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z);
      const l = a1.length() || 0.01;
      g.position.set(pr.x, pr.y, pr.z);
      g.quaternion.setFromUnitVectors(UP, a1.divideScalar(l));
      sheetOf.visible = pr.h > 0.01;
      fan.uniforms.uT.value = t;
      fan.uniforms.uA.value = pr.a;
      fan.uniforms.uL.value = l;
      fan.uniforms.uW.value = pr.h;
      (fan.uniforms.uO.value as THREE.Vector3).set(pr.x, pr.y, pr.z);
      (fan.uniforms.uD.value as THREE.Vector3).copy(a1);
      for (const m of mats) {
        m.uniforms.uT.value = t;
        m.uniforms.uA.value = pr.a;
        m.uniforms.uR.value = pr.r;
        m.uniforms.uL.value = l;
      }
    },
  };
}

function gem(): Look {
  const top = new THREE.ConeGeometry(0.42, 0.62, 6, 1, true).translate(0, 0.31 + 0.1, 0);
  const mid = new THREE.CylinderGeometry(0.42, 0.42, 0.2, 6, 1, true);
  const low = new THREE.ConeGeometry(0.42, 0.62, 6, 1, true).rotateX(Math.PI).translate(0, -0.41, 0);
  const g = new THREE.Group();
  const mat = new THREE.ShaderMaterial({
    fog: false,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    uniforms: { uT: { value: 0 }, uA: { value: 1 } },
    vertexShader: `
varying vec3 vW;
varying vec2 vUv;
void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
varying vec3 vW;
varying vec2 vUv;
uniform float uT, uA;
${BOW}
void main() {
  vec3 n = normalize(cross(dFdx(vW), dFdy(vW)));
  float f = abs(dot(n, normalize(cameraPosition - vW)));
  vec3 col = mix(bow(fract(f * 1.6 + n.y * 0.4 + uT * 0.15)), vec3(1.0), 0.45);
  float rim = 1.0 - smoothstep(0.0, 0.09, abs(fract(vUv.x * 6.0) - 0.5) < 0.5 ? min(fract(vUv.x * 6.0), 1.0 - fract(vUv.x * 6.0)) : 1.0);
  gl_FragColor = vec4(col * (0.55 + 0.6 * f) + rim * 0.6, (0.55 + 0.4 * rim + 0.25 * pow(f, 6.0)) * uA);
}`,
  });
  for (const q of [top, mid, low]) {
    const m = new THREE.Mesh(q, mat);
    m.renderOrder = 7;
    g.add(m);
  }
  return {
    obj: g,
    pose(pr, t) {
      g.visible = pr.a > 0.01;
      g.position.set(pr.x, pr.y, pr.z);
      g.rotation.set(0.25, pr.m, 0.18);
      g.scale.setScalar(pr.r);
      mat.uniforms.uT.value = t;
      mat.uniforms.uA.value = pr.a;
    },
  };
}

/** A round sheet that lies on the ground, however that goes; its uv is where on it, -1..1. */
export function sheet(rings: number, around: number, reach = 1.05) {
  const count = (rings + 1) * (around + 1);
  const pos = new Float32Array(count * 3);
  const uv = new Float32Array(count * 2);
  const index: number[] = [];
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= around; j++) {
    const n = i * (around + 1) + j;
    const a = (j / around) * Math.PI * 2;
    uv[n * 2] = (Math.sin(a) * i * reach) / rings;
    uv[n * 2 + 1] = (Math.cos(a) * i * reach) / rings;
    if (i < rings && j < around) index.push(n, n + around + 1, n + 1, n + 1, n + around + 1, n + around + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(index);
  let last = -1;
  let lx = 0;
  let lz = 0;
  let lr = 0;
  return {
    geo,
    /** Lay it (asked again now and then: the ground may have been broken since). */
    lay(x: number, z: number, r: number, t: number, lift = 0.12) {
      if (last >= 0 && t - last < 0.15 && t >= last && lx === x && lz === z && lr === r) return;
      last = t;
      lx = x;
      lz = z;
      lr = r;
      for (let n = 0; n < count; n++) {
        const px = x + uv[n * 2] * r;
        const pz = z + uv[n * 2 + 1] * r;
        pos[n * 3] = px;
        pos[n * 3 + 1] = ground(px, pz) + lift;
        pos[n * 3 + 2] = pz;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
export const FLAT_VERT = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
export const ON_GROUND: THREE.ShaderMaterialParameters = { ...LAID, polygonOffset: true, polygonOffsetFactor: -0.5, polygonOffsetUnits: -4 };

function clock(): Look {
  const s = sheet(18, 60);
  const mat = new THREE.ShaderMaterial({
    ...ON_GROUND,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uTo: { value: 1 }, uBig: { value: 0 }, uSmall: { value: 0 }, uR: { value: 1 }, uC: { value: new THREE.Color() } },
    vertexShader: FLAT_VERT,
    fragmentShader: `
varying vec2 vUv;
uniform float uT, uA, uTo, uBig, uSmall, uR;
uniform vec3 uC;
const float TAU = 6.2831853;
float line(float d, float w) { return 1.0 - smoothstep(w * 0.5, w * 0.5 + 0.007, abs(d)); }
float bars(float a, float n, float w, float r) { float f = (fract(a / TAU * n + 0.5) - 0.5) * TAU / n * r; return line(f, w); }
float between(float r, float a, float b) { return smoothstep(a - 0.004, a, r) * (1.0 - smoothstep(b, b + 0.004, r)); }
/** A hand: from a little behind the middle, thin at its point. */
float hand(vec2 p, float at, float len, float w) {
  vec2 d = vec2(sin(at), cos(at));
  float u = dot(p, d), v = dot(p, vec2(d.y, -d.x));
  float wide = w * (1.0 - 0.75 * smoothstep(0.0, len, u)) * (1.0 + 1.4 * exp(-pow((u - len * 0.62) * 14.0, 2.0)));
  return (1.0 - smoothstep(wide, wide + 0.01, abs(v))) * step(-0.14, u) * step(u, len);
}
float cogwheel(vec2 p, float r, float teeth, float turn) {
  float q = length(p), a = atan(p.x, p.y) + turn;
  float rim = r + 0.018 * clamp(sin(a * teeth) * 3.0, -1.0, 1.0);
  float body = line(q - rim, 0.016) + line(q - r * 0.72, 0.012);
  body += bars(a, 6.0, 0.022, q) * between(q, r * 0.2, r * 0.72) + line(q - r * 0.2, 0.014);
  return clamp(body, 0.0, 1.0);
}
void main() {
  float r = length(vUv);
  if (r > 1.03) discard;
  float a = atan(vUv.x, vUv.y);
  float ink = line(r - 0.985, 0.024) + line(r - 0.89, 0.012) + line(r - 0.66, 0.012);
  ink += bars(a, 60.0, 0.008, r) * between(r, 0.9, 0.95);
  ink += bars(a, 12.0, 0.022, r) * between(r, 0.9, 0.975);
  // The hours: one stroke, two or three, as they'd be cut in stone; the quarters crossed.
  float hour = floor(a / TAU * 12.0 + 0.5);
  float off = (a - hour * TAU / 12.0) * r;
  float q = mod(hour + 12.0, 12.0);
  float strokes = mod(q, 3.0) == 0.0 ? line(off - (r - 0.775) * 0.5, 0.02) + line(off + (r - 0.775) * 0.5, 0.02) : mod(q, 3.0) == 1.0 ? line(off, 0.02) : line(off - 0.022, 0.017) + line(off + 0.022, 0.017);
  ink += strokes * between(r, 0.7, 0.85);
  // The works behind it.
  float works = cogwheel(vUv - vec2(0.27, 0.2), 0.27, 20.0, uT * 0.8) + cogwheel(vUv - vec2(-0.25, -0.12), 0.23, 17.0, -uT * 0.94 + 0.1) + cogwheel(vUv - vec2(0.14, -0.36), 0.16, 12.0, uT * 1.35);
  float hands = max(hand(vUv, uBig, 0.82, 0.026), hand(vUv, uSmall, 0.52, 0.036)) + (1.0 - smoothstep(0.045, 0.052, r));
  // What the long hand has just gone over, still lit.
  float since = mod(uBig - a + TAU * 2.0, TAU);
  float wake = exp(-since * 1.5) * (1.0 - smoothstep(0.86, 0.9, r)) * 0.4;
  float shown = 1.0 - smoothstep(uTo - 0.04, uTo, r / 1.03);
  float front = exp(-pow((r / 1.03 - uTo) * 16.0, 2.0)) * step(uTo, 0.999);
  ink = clamp(ink, 0.0, 1.0);
  works = clamp(works, 0.0, 1.0) * (1.0 - smoothstep(0.64, 0.655, r));
  vec3 night = vec3(0.05, 0.06, 0.2);
  vec3 pale = mix(uC, vec3(1.0), 0.55);
  float cover = 0.62 * (1.0 - smoothstep(0.985, 1.0, r));
  vec3 col = night * cover + uC * wake * 0.6;
  col = mix(col, uC * 0.62, works * 0.75);
  col = mix(col, uC, ink);
  col = mix(col, pale, clamp(hands, 0.0, 1.0));
  float al = max(cover, max(ink, clamp(hands, 0.0, 1.0)));
  gl_FragColor = vec4((col * shown + pale * front) * uA, max(al * shown, front * 0.5) * uA);
}`,
  });
  const mesh = new THREE.Mesh(s.geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return {
    obj: mesh,
    pose(pr, t) {
      mesh.visible = pr.a > 0.01;
      if (!mesh.visible) return;
      s.lay(pr.x, pr.z, pr.r, t);
      const u = mat.uniforms;
      u.uT.value = t;
      u.uA.value = pr.a;
      u.uTo.value = pr.h;
      u.uBig.value = pr.m;
      u.uSmall.value = pr.k;
      screen(u.uC, pr.color);
    },
  };
}

const COG = (() => {
  const TEETH = 16;
  const s = new THREE.Shape();
  for (let i = 0; i < TEETH; i++) {
    const at = (f: number, r: number) => {
      const a = ((i + f) / TEETH) * Math.PI * 2;
      return [Math.cos(a) * r, Math.sin(a) * r] as const;
    };
    if (i === 0) s.moveTo(...at(0, 0.86));
    s.lineTo(...at(0.12, 1));
    s.lineTo(...at(0.42, 1));
    s.lineTo(...at(0.54, 0.86));
    s.lineTo(...at(1, 0.86));
  }
  for (let i = 0; i < 5; i++) {
    const h = new THREE.Path();
    const a = (i / 5) * Math.PI * 2 + 0.14;
    const b = ((i + 1) / 5) * Math.PI * 2 - 0.14;
    h.absarc(0, 0, 0.7, a, b, false);
    h.absarc(0, 0, 0.26, b - 0.12, a + 0.12, true);
    s.holes.push(h);
  }
  return new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1, curveSegments: 8 }).translate(0, 0, -0.06);
})();
function cog(): Look {
  const mat = new THREE.ShaderMaterial({
    fog: false,
    transparent: true,
    uniforms: { uA: { value: 1 }, uC: { value: new THREE.Color() } },
    vertexShader: `
varying vec3 vN, vV;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
varying vec3 vN, vV;
uniform float uA;
uniform vec3 uC;
void main() {
  vec3 n = normalize(vN), v = normalize(vV);
  float day = 0.45 + 0.55 * max(0.0, dot(n, normalize(vec3(0.3, 0.85, 0.35))));
  float shine = pow(max(0.0, dot(reflect(-v, n), normalize(vec3(0.3, 0.85, 0.35)))), 18.0);
  float rim = pow(1.0 - abs(dot(n, v)), 2.0);
  gl_FragColor = vec4(uC * day * 0.85 + vec3(1.0, 0.95, 0.8) * shine * 0.7 + uC * rim * 0.5, uA);
}`,
  });
  const mesh = new THREE.Mesh(COG, mat);
  mesh.frustumCulled = false;
  const fwd = new THREE.Vector3(0, 0, 1);
  return {
    obj: mesh,
    pose(pr) {
      mesh.visible = pr.a > 0.01;
      mesh.position.set(pr.x, pr.y, pr.z);
      mesh.quaternion.setFromUnitVectors(fwd, a1.set(pr.nx, pr.ny, pr.nz).normalize()).multiply(q1.setFromAxisAngle(fwd, pr.m));
      mesh.scale.setScalar(pr.r);
      mat.uniforms.uA.value = pr.a;
      screen(mat.uniforms.uC, pr.color);
    },
  };
}

/** A star with thickness: five points, ridged down each. */
const STAR = (() => {
  const pos: number[] = [];
  const at = (i: number) => {
    const a = (i / 10) * Math.PI * 2;
    const r = i % 2 ? 0.42 : 1;
    return [Math.sin(a) * r, Math.cos(a) * r, 0];
  };
  for (let i = 0; i < 10; i++) for (const z of [0.3, -0.3]) {
    const p = at(i);
    const q = at(i + 1);
    if (z > 0) pos.push(0, 0, z, ...q, ...p);
    else pos.push(0, 0, z, ...p, ...q);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
})();
function fallstar(): Look {
  const g = new THREE.Group();
  const body = new THREE.ShaderMaterial({
    fog: false,
    side: THREE.DoubleSide,
    uniforms: { uC: { value: new THREE.Color() } },
    vertexShader: `
varying vec3 vN, vV;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
varying vec3 vN, vV;
uniform vec3 uC;
void main() {
  float f = abs(dot(normalize(vN), normalize(vV)));
  gl_FragColor = vec4(mix(uC * 0.8, mix(uC, vec3(1.0), 0.45), smoothstep(0.35, 1.0, f)), 1.0);
}`,
  });
  const star = new THREE.Mesh(STAR, body);
  star.frustumCulled = false;
  const tailGeo = new THREE.PlaneGeometry(1, 1, 1, 14).translate(0, 0.5, 0);
  const light = (frag: string) => new THREE.ShaderMaterial({
    ...LAID,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uR: { value: 1 }, uL: { value: 1 }, uSeed: { value: 0 }, uO: { value: new THREE.Vector3() }, uD: { value: new THREE.Vector3() }, uC: { value: new THREE.Color() } },
    vertexShader: `
uniform float uR, uL;
uniform vec3 uO, uD;
varying vec2 vUv;
void main() {
  vUv = uv;
${
  frag === 'tail'
    ? `  vec3 at = uO + uD * (uv.y * uL - uR * 0.4);
  vec3 side = normalize(cross(uD, cameraPosition - at));
  at += side * position.x * uR * 2.6;`
    : `  vec3 at = uO;
  vec3 z = normalize(cameraPosition - at), x = normalize(cross(vec3(0.0, 1.0, 0.0), z)), y = cross(z, x);
  at += (x * position.x + y * (position.y - 0.5)) * uR * 6.0 - z * uR * 0.4;`
}
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
}`,
    fragmentShader: `
varying vec2 vUv;
uniform float uT, uA, uL, uR, uSeed;
uniform vec3 uC;
${NOISE}
void main() {
${
  frag === 'tail'
    ? `  float u = vUv.y;
  float across = abs(vUv.x - 0.5) * 2.0;
  float wide = mix(1.0, 0.1, pow(u, 0.6));
  float d = across / wide;
  float fibre = noise(vec2(vUv.x * 13.0 + uSeed * 7.0, u * uL * 0.35 - uT * 9.0), 4096.0);
  float core = (1.0 - smoothstep(0.0, 0.3, d)) * pow(1.0 - u, 2.2) * smoothstep(0.0, 0.12, u);
  float body = (1.0 - smoothstep(0.1, 1.0, d)) * pow(1.0 - u, 1.3) * (0.3 + 0.9 * fibre);
  // Dust caught in it, twinkling.
  vec2 cell = vec2(vUv.x * 9.0, u * uL * 1.3 - uT * 2.0);
  vec2 f = fract(cell) - 0.5;
  float seed = hash(floor(cell) + uSeed);
  float dust = smoothstep(0.24, 0.0, length(f)) * step(0.72, seed) * (0.5 + 0.5 * sin(uT * 18.0 + seed * 40.0)) * (1.0 - smoothstep(0.5, 1.3, d)) * (1.0 - u);
  vec3 col = mix(mix(uC, vec3(1.0), 0.35), vec3(0.42, 0.45, 1.0), smoothstep(0.1, 0.75, u));
  float a = clamp(core + body * 0.8 + dust, 0.0, 1.0) * uA;
  gl_FragColor = vec4(mix(col, vec3(1.0), clamp(core * 0.8 + dust, 0.0, 1.0)) * a, a * 0.5);`
    : `  vec2 p = (vUv - 0.5) * 2.0;
  float r = length(p);
  float beat = 0.85 + 0.15 * sin(uT * 11.0 + uSeed * 9.0);
  float rays = exp(-abs(p.x) * 34.0) * exp(-abs(p.y) * 3.4) + exp(-abs(p.y) * 34.0) * exp(-abs(p.x) * 3.4);
  float halo = exp(-r * 5.0) * 0.5;
  // (Clear of the star itself, so its shape shows.)
  float a = (rays * beat * (0.25 + 0.75 * smoothstep(0.1, 0.34, r)) + halo * smoothstep(0.0, 0.3, r) * 1.3) * (1.0 - smoothstep(0.7, 1.0, r)) * uA;
  gl_FragColor = vec4(mix(uC, vec3(1.0), rays * 0.7) * a, a * 0.3);`
}
}`,
  });
  const tm = light('tail');
  const hm = light('halo');
  const tail = new THREE.Mesh(tailGeo, tm);
  const halo = new THREE.Mesh(tailGeo, hm);
  for (const m of [tail, halo]) {
    m.frustumCulled = false;
    m.renderOrder = 5;
  }
  g.add(star, tail, halo);
  return {
    obj: g,
    pose(pr, t) {
      g.visible = pr.a > 0.01 && pr.r > 0.01;
      star.position.set(pr.x, pr.y, pr.z);
      star.rotation.set(pr.m * 0.7, pr.m, pr.m * 0.45);
      star.scale.setScalar(pr.r * Math.min(1, pr.a * 1.5));
      tail.visible = pr.h > 0.05;
      a1.set(pr.x - pr.tx, pr.y - pr.ty, pr.z - pr.tz).normalize();
      for (const m of [tm, hm]) {
        const u = m.uniforms;
        u.uT.value = t;
        u.uA.value = pr.a;
        u.uR.value = pr.r;
        u.uL.value = pr.h;
        u.uSeed.value = chance(Math.round(pr.tx * 7 + pr.tz * 3), 3);
        (u.uO.value as THREE.Vector3).set(pr.x, pr.y, pr.z);
        (u.uD.value as THREE.Vector3).copy(a1);
        screen(u.uC, pr.color);
      }
      screen(body.uniforms.uC, pr.color);
    },
  };
}
