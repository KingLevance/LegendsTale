// What the five grimoires' moves (moves10.ts) are made of: the book itself, at any size; a page as wide as a field, the
// pen that marks it, and the ball it's crumpled into; a village of cut paper; iron rings, and a word of lightning; a
// lake of silver ink and the moon it's read by. See cutaway.ts for what each kind's numbers mean. (These shaders write
// the screen's own colours.)

import * as THREE from 'three';
import type { PropKind } from './cutaway';
import { CRACK, NOISE } from './noise';
import type { Look } from './props2';
import { chance, LAID, screen, UP } from './props7';
import { FLAT_VERT, ON_GROUND, sheet } from './props8';
import { GLYPH } from './props9';

export function lookFor10(kind: PropKind): Look | null {
  if (kind === 'grimoire') return grimoire();
  if (kind === 'leaf') return leaf();
  if (kind === 'quill') return quill();
  if (kind === 'brush') return brush();
  if (kind === 'crumple') return crumple();
  if (kind === 'popup') return popup();
  if (kind === 'ironring') return ironring();
  if (kind === 'rune') return rune();
  if (kind === 'stillwater') return stillwater();
  if (kind === 'silvermoon') return silvermoon();
  return null;
}

const a1 = new THREE.Vector3();
const a2 = new THREE.Vector3();
const a3 = new THREE.Vector3();
const m1 = new THREE.Matrix4();
const q1 = new THREE.Quaternion();
const SUN = 'normalize(vec3(0.3, 0.85, 0.35))';
const SOLID_VERT = `
varying vec3 vN, vV, vP;
varying vec2 vUv;
void main() { vUv = uv; vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;

/** Each grimoire's cover and trim, as they are in the shop (content.ts), and its paper and ink. */
const BINDING = [
  { cover: '#7a4e2c', trim: '#d6a35c', paper: '#f6ead0', ink: '#3a2a20' },
  { cover: '#a63a24', trim: '#ffcf33', paper: '#ffe9bf', ink: '#7a2a10' },
  { cover: '#2f4a7a', trim: '#ffe14d', paper: '#d9dfea', ink: '#1f2f58' },
  { cover: '#3d5a80', trim: '#cfe8ff', paper: '#dfe9f7', ink: '#8fa6c4' },
  { cover: '#2b2140', trim: '#b388ff', paper: '#0b0714', ink: '#8a5cff' },
];

function grimoire(): Look {
  const cover = new THREE.ShaderMaterial({
    fog: false,
    transparent: true,
    uniforms: { uA: { value: 1 }, uC: { value: new THREE.Color() }, uTrim: { value: new THREE.Color() }, uSide: { value: 1 }, uGlow: { value: 0 } },
    vertexShader: SOLID_VERT,
    fragmentShader: `
varying vec3 vN, vV, vP;
uniform float uA, uGlow;
uniform vec3 uC, uTrim;
${NOISE}
${GLYPH}
void main() {
  vec3 n = normalize(vN), v = normalize(vV);
  float day = 0.42 + 0.58 * max(0.0, dot(n, ${SUN}));
  float shine = pow(max(0.0, dot(reflect(-v, n), ${SUN})), 16.0);
  // Across the board from the spine, and up it: 0..1.
  vec2 q = vec2(abs(vP.x) / 0.76, vP.y + 0.5);
  float hide = noise(vP.xy * 34.0, 4096.0) * 0.5 + noise(vP.xy * 90.0, 4096.0) * 0.5;
  vec3 col = uC * (0.62 + 0.4 * hide) * day * 1.15;
  vec2 e = min(q, 1.0 - q);
  float edge = min(e.x, e.y);
  float metal = step(edge, 0.022) + step(abs(edge - 0.07), 0.008) + step(e.x + e.y, 0.16) + step(q.x, 0.05);
  float mark = 0.0;
  vec2 g = (q - vec2(0.27, 0.33)) / vec2(0.46, 0.34);
  if (g.x > 0.0 && g.x < 1.0 && g.y > 0.0 && g.y < 1.0) mark = glyph(g, 8.0, 0.06);
  mark = max(mark, 1.0 - smoothstep(0.008, 0.014, abs(length((q - 0.5) * vec2(0.76, 1.0)) - 0.25)));
  metal = clamp(metal + mark, 0.0, 1.0);
  col = mix(col, uTrim * (0.45 + 0.6 * day) + shine * 0.5, metal);
  col = mix(col, mix(uTrim, vec3(1.0), 0.5), metal * uGlow);
  gl_FragColor = vec4(col + shine * 0.12, uA);
}`,
  });
  const paper = new THREE.ShaderMaterial({
    fog: false,
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uGlow: { value: 0 }, uStyle: { value: 0 }, uP: { value: new THREE.Color() }, uI: { value: new THREE.Color() }, uC: { value: new THREE.Color() } },
    vertexShader: SOLID_VERT,
    fragmentShader: `
varying vec3 vN, vV, vP;
uniform float uT, uA, uGlow, uStyle;
uniform vec3 uP, uI, uC;
${NOISE}
${GLYPH}
void main() {
  vec3 n = normalize(vN);
  if (dot(n, vV) < 0.0) n = -n;
  float day = 0.6 + 0.4 * max(0.0, dot(n, ${SUN}));
  vec2 q = vec2(abs(vP.x) / 0.7, vP.y / 0.94 + 0.5);
  float side = step(0.0, vP.x);
  float grain = noise(vP.xy * vec2(26.0, 60.0), 4096.0);
  vec3 col = uP * (0.86 + 0.16 * grain) * day;
  col *= 1.0 - 0.45 * exp(-q.x * 9.0); // (the gutter)
  // Lines of it: a big letter to begin, then small ones, word by word.
  float ink = 0.0;
  vec2 b = (q - vec2(0.12, 0.09)) / vec2(0.78, 0.82);
  if (b.x > 0.0 && b.x < 1.0 && b.y > 0.0 && b.y < 1.0) {
    vec2 big = vec2(b.x / 0.36, (b.y - 0.74) / 0.26);
    if (side < 0.5 && big.x < 1.0 && big.y > 0.0) ink = glyph(big, uStyle * 5.0 + 1.0, 0.09);
    else {
      vec2 cell = vec2(b.x * 9.0, b.y * 12.0);
      vec2 id = floor(cell);
      float word = step(0.16, hash(id + side * 31.0 + uStyle * 7.0)) * step(0.12, b.y);
      ink = glyph(fract(cell) * 1.3 - 0.15, id.x + id.y * 9.0 + side * 100.0 + uStyle * 13.0, 0.1) * word;
    }
  }
  // The one written by no one: its ink never lies still.
  if (uStyle > 3.5) {
    float s = noise(vP.xy * 7.0 + vec2(uT * 0.5, -uT * 0.35), 4096.0) + 0.5 * noise(vP.xy * 17.0 - uT * 0.6, 4096.0);
    float vein = exp(-abs(s - 0.75) * 26.0);
    col = mix(vec3(0.02, 0.01, 0.05), uI * 0.5, vein) + uI * vein * 0.4;
    ink *= 0.6 + 0.4 * sin(uT * 3.0 + vP.x * 9.0);
  }
  vec3 lit = mix(uC, vec3(1.0), 0.35);
  col = mix(col, mix(uI, lit, uGlow), ink * 0.92);
  col += uC * uGlow * (0.22 + 0.2 * exp(-q.x * 4.0));
  gl_FragColor = vec4(col, uA);
}`,
  });
  // A half: its board, and its block of pages rounded up from the gutter.
  const board = new THREE.BoxGeometry(0.76, 1, 0.035).translate(0.38, 0, -0.0175);
  const block = new THREE.PlaneGeometry(0.7, 0.94, 14, 1).translate(0.35, 0, 0);
  const bp = block.attributes.position;
  const belly = (x: number) => 0.075 * Math.pow(Math.sin(Math.min(1, (x / 0.7) * 1.25 + 0.06) * Math.PI * 0.72), 0.8) + 0.012;
  for (let i = 0; i < bp.count; i++) bp.setZ(i, belly(bp.getX(i)));
  block.computeVertexNormals();
  const rimG = new THREE.BoxGeometry(0.69, 0.93, 0.055).translate(0.35, 0, 0.028);
  const g = new THREE.Group();
  const halves = [1, -1].map((s) => {
    const h = new THREE.Group();
    const flip = (geo: THREE.BufferGeometry) => {
      if (s > 0) return geo;
      const o = geo.clone().scale(-1, 1, 1);
      const idx = o.index!;
      for (let i = 0; i < idx.count; i += 3) {
        const v = idx.getX(i);
        idx.setX(i, idx.getX(i + 1));
        idx.setX(i + 1, v);
      }
      o.computeVertexNormals();
      return o;
    };
    h.add(new THREE.Mesh(flip(board), cover), new THREE.Mesh(flip(rimG), paper), new THREE.Mesh(flip(block), paper));
    g.add(h);
    return h;
  });
  // One leaf of it, turning over.
  const turnG = new THREE.PlaneGeometry(0.69, 0.93, 10, 1).translate(0.345, 0, 0);
  const flat = Float32Array.from(turnG.attributes.position.array);
  const turning = new THREE.Mesh(turnG, paper);
  g.add(turning);
  g.traverse((o) => (o.frustumCulled = false));
  return {
    obj: g,
    pose(pr, t) {
      g.visible = pr.a > 0.01 && pr.r > 0.01;
      if (!g.visible) return;
      const style = Math.min(4, Math.max(0, Math.floor(pr.m + 1e-4)));
      const phase = pr.m - style;
      const b = BINDING[style];
      a2.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z).normalize();
      a3.set(pr.nx, pr.ny, pr.nz);
      a1.crossVectors(a2, a3).normalize();
      a3.crossVectors(a1, a2).normalize();
      g.position.set(pr.x, pr.y, pr.z);
      g.quaternion.setFromRotationMatrix(m1.makeBasis(a1, a2, a3));
      g.scale.setScalar(pr.r);
      const shut = (1 - Math.min(1, Math.max(0, pr.h))) * Math.PI * 0.5;
      halves[0].rotation.y = -shut;
      halves[1].rotation.y = shut;
      // (Shut, its two sides stand a book's thickness apart.)
      const thick = 0.012 + 0.066 * Math.pow(shut / (Math.PI * 0.5), 2);
      halves[0].position.x = thick;
      halves[1].position.x = -thick;
      turning.visible = phase > 0.02 && phase < 0.98 && pr.h > 0.6;
      if (turning.visible) {
        const p = turnG.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = flat[i * 3];
          const an = Math.PI * phase + (0.55 - x) * 0.9 * Math.sin(Math.PI * phase);
          p.setXYZ(i, Math.cos(an) * x, flat[i * 3 + 1], Math.sin(an) * x + 0.05);
        }
        p.needsUpdate = true;
        turnG.computeVertexNormals();
      }
      cover.uniforms.uA.value = paper.uniforms.uA.value = pr.a;
      cover.uniforms.uGlow.value = paper.uniforms.uGlow.value = pr.k;
      paper.uniforms.uT.value = t;
      paper.uniforms.uStyle.value = style;
      screen(cover.uniforms.uC, b.cover);
      screen(cover.uniforms.uTrim, b.trim);
      screen(paper.uniforms.uP, b.paper);
      screen(paper.uniforms.uI, b.ink);
      screen(paper.uniforms.uC, pr.color);
    },
  };
}

/** A page as wide as a field, lying as the land lies. */
function leaf(): Look {
  const mat = new THREE.ShaderMaterial({
    ...ON_GROUND,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uText: { value: 0 }, uRing: { value: 0 }, uCurl: { value: 0 }, uM: { value: 0 }, uC: { value: new THREE.Color() } },
    vertexShader: FLAT_VERT,
    fragmentShader: `
varying vec2 vUv;
uniform float uT, uA, uText, uRing, uCurl, uM;
uniform vec3 uC;
${NOISE}
${CRACK}
${GLYPH}
void main() {
  vec2 p = vec2(vUv.x * cos(uM) - vUv.y * sin(uM), vUv.x * sin(uM) + vUv.y * cos(uM));
  // (A sheet a little taller than it's wide, its edges worn.)
  vec2 e = vec2(0.66, 0.84) - abs(p) - 0.012 * noise(p * 22.0, 4096.0);
  if (min(e.x, e.y) < 0.0) discard;
  float grain = noise(p * vec2(30.0, 60.0), 4096.0) * 0.6 + noise(p * 9.0, 4096.0) * 0.4;
  vec3 col = mix(vec3(0.9, 0.82, 0.65), vec3(1.0, 0.96, 0.84), grain);
  col *= 0.8 + 0.2 * smoothstep(0.0, 0.1, min(e.x, e.y));
  float margin = 1.0 - smoothstep(0.003, 0.007, abs(p.x + 0.5));
  col = mix(col, vec3(0.85, 0.45, 0.4), margin * 0.5);
  float ink = 0.0;
  vec2 b = (p + vec2(0.46, 0.76)) / vec2(1.04, 1.52);
  if (b.x > 0.0 && b.x < 1.0 && b.y > 0.0 && b.y < 1.0) {
    vec2 cell = vec2(b.x * 16.0, b.y * 15.0);
    vec2 id = floor(cell);
    float order = (14.0 - id.y + b.x) / 15.0;
    ink = glyph(fract(cell) * vec2(1.25, 1.7) - vec2(0.12, 0.3), id.x + id.y * 16.0, 0.09) * step(0.18, hash(id + 3.0)) * step(order, uText);
    ink *= step(0.3 / 1.7, fract(cell.y));
  }
  col = mix(col, vec3(0.16, 0.12, 0.14), ink * 0.85);
  // Red: a ring drawn round them, by hand.
  float r = length(p), a = fract(atan(p.x, p.y) / 6.2831853 + 0.5);
  float wob = 0.47 + 0.012 * sin(a * 19.0) + 0.02 * a;
  float ring = (1.0 - smoothstep(0.014, 0.024, abs(r - wob) + 0.006 * noise(p * 60.0, 4096.0))) * step(a, uRing);
  col = mix(col, uC, ring);
  float fold = 1.0 - smoothstep(0.0, 0.16, crack(p * 6.0));
  col *= 1.0 - fold * uCurl * 0.55;
  gl_FragColor = vec4(col * uA, uA);
}`,
  });
  const s = sheet(20, 60, 1.1);
  const m = new THREE.Mesh(s.geo, mat);
  m.frustumCulled = false;
  m.renderOrder = 1;
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01 && pr.r > 0.05;
      if (!m.visible) return;
      s.lay(pr.x, pr.z, pr.r, t, 0.1);
      const u = mat.uniforms;
      u.uT.value = t;
      u.uA.value = pr.a;
      u.uText.value = pr.k;
      u.uRing.value = pr.h;
      u.uM.value = pr.m;
      u.uCurl.value = pr.nx;
      screen(u.uC, pr.color);
    },
  };
}

function quill(): Look {
  // The vane: a leaf of it bowed over, its edges cut into barbs; the shaft; and the nib.
  const vane = new THREE.PlaneGeometry(0.3, 0.74, 8, 26).translate(0, 0.62, 0);
  const p = vane.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const x = p.getX(i);
    const u = (y - 0.25) / 0.74;
    const wide = Math.pow(Math.sin(Math.min(1, u * 0.92 + 0.08) * Math.PI), 0.55);
    p.setXYZ(i, x * wide * (x > 0 ? 1 : 0.7) + 0.16 * u * u, y - 0.05 * Math.abs(x) * 6 * (1 - u), 0.35 * x * x * 4 * 0.3 + 0.05 * Math.sin(u * 3));
  }
  vane.computeVertexNormals();
  const mat = (kind: string) =>
    new THREE.ShaderMaterial({
      fog: false,
      transparent: true,
      side: THREE.DoubleSide,
      uniforms: { uA: { value: 1 }, uC: { value: new THREE.Color() } },
      vertexShader: SOLID_VERT,
      fragmentShader: `
varying vec3 vN, vV, vP;
varying vec2 vUv;
uniform float uA;
uniform vec3 uC;
${NOISE}
void main() {
  vec3 n = normalize(vN), v = normalize(vV);
  if (dot(n, v) < 0.0) n = -n;
  float day = 0.55 + 0.45 * max(0.0, dot(n, ${SUN}));
  float shine = pow(max(0.0, dot(reflect(-v, n), ${SUN})), 20.0);
${
  kind === 'vane'
    ? `  float x = (vUv.x - 0.5) * 2.0;
  float barb = vUv.y * 46.0 + abs(x) * 9.0;
  float gap = noise(vec2(floor(barb * 0.32), step(0.0, x)), 4096.0);
  if (abs(x) > 0.9 - 0.45 * step(0.8, gap) * smoothstep(0.4, 0.9, abs(x))) discard;
  float line = 0.86 + 0.14 * sin(barb * 6.2831853);
  vec3 col = mix(vec3(0.99, 0.97, 0.93), uC, smoothstep(0.35, 0.95, vUv.y) * 0.75 + 0.12) * line * day;
  col += uC * 0.12;`
    : `  float dip = 1.0 - smoothstep(0.03, 0.15, vP.y);
  vec3 col = mix(vec3(0.96, 0.88, 0.7) * day, vec3(0.93, 0.74, 0.35) * day + shine * 0.7, 1.0 - smoothstep(0.1, 0.12, vP.y));
  col = mix(col, uC * (0.7 + 0.4 * day) + shine * 0.6, dip);`
}
  gl_FragColor = vec4(col, uA);
}`,
    });
  const vm = mat('vane');
  const sm = mat('shaft');
  const g = new THREE.Group();
  const nib = new THREE.ConeGeometry(0.02, 0.12, 8).rotateX(Math.PI).translate(0, 0.06, 0);
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.1, 0), new THREE.Vector3(0, 0.4, 0.01), new THREE.Vector3(0.05, 0.7, 0.03), new THREE.Vector3(0.15, 0.97, 0.03)]);
  g.add(new THREE.Mesh(vane, vm), new THREE.Mesh(nib, sm), new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.011, 6), sm));
  g.traverse((o) => (o.frustumCulled = false));
  return {
    obj: g,
    pose(pr) {
      g.visible = pr.a > 0.01 && pr.r > 0.01;
      g.position.set(pr.x, pr.y, pr.z);
      g.quaternion.setFromUnitVectors(UP, a1.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z).normalize()).multiply(q1.setFromAxisAngle(UP, pr.m));
      g.scale.setScalar(pr.r);
      for (const m of [vm, sm]) {
        m.uniforms.uA.value = pr.a;
        screen(m.uniforms.uC, pr.color);
      }
    },
  };
}

/** One stroke of a loaded brush, in the air, turned to the eye. */
function brush(): Look {
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: { uA: { value: 1 }, uH: { value: 1 }, uSeed: { value: 0 }, uR: { value: 1 }, uFrom: { value: new THREE.Vector3() }, uTo: { value: new THREE.Vector3() }, uC: { value: new THREE.Color() } },
    vertexShader: `
uniform float uR;
uniform vec3 uFrom, uTo;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec3 d = normalize(uTo - uFrom);
  vec3 at = mix(uFrom, uTo, uv.y);
  at += normalize(cross(d, cameraPosition - at)) * (position.x * uR + 0.12 * uR * sin(uv.y * 5.0));
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
}`,
    fragmentShader: `
varying vec2 vUv;
uniform float uA, uH, uSeed;
uniform vec3 uC;
${NOISE}
void main() {
  float x = abs(vUv.x - 0.5) * 2.0, u = vUv.y;
  float hair = noise(vec2(vUv.x * 16.0, u * 2.5) + uSeed * 9.0, 4096.0);
  float wide = 0.72 * smoothstep(0.0, 0.06, u) * (1.0 - 0.6 * smoothstep(0.55, 1.0, u)) + 0.14 * noise(vec2(u * 13.0, uSeed), 4096.0);
  float body = 1.0 - smoothstep(wide - 0.08, wide, x);
  float dry = 1.0 - smoothstep(0.35, 0.95, u) * smoothstep(0.42, 0.62, hair);
  float a = body * dry * (1.0 - smoothstep(uH - 0.03, uH, u)) * uA;
  vec3 col = uC * (0.75 + 0.45 * hair) + vec3(1.0) * 0.25 * smoothstep(0.35, 0.0, x) * hair;
  gl_FragColor = vec4(col * a, a);
}`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 16), mat);
  m.frustumCulled = false;
  m.renderOrder = 7;
  return {
    obj: m,
    pose(pr) {
      m.visible = pr.a > 0.01 && pr.h > 0.01;
      const u = mat.uniforms;
      (u.uFrom.value as THREE.Vector3).set(pr.x, pr.y, pr.z);
      (u.uTo.value as THREE.Vector3).set(pr.tx, pr.ty, pr.tz);
      u.uA.value = pr.a;
      u.uH.value = pr.h;
      u.uR.value = pr.r;
      u.uSeed.value = pr.m;
      screen(u.uC, pr.color);
    },
  };
}

function crumple(): Look {
  const geo = new THREE.IcosahedronGeometry(1, 4);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    a1.set(p.getX(i), p.getY(i), p.getZ(i));
    // Creased: near one of a few planes it's drawn in.
    let d = 1;
    for (let k = 0; k < 16; k++) {
      a2.set(chance(k, 1) - 0.5, chance(k, 2) - 0.5, chance(k, 3) - 0.5).normalize();
      d = Math.min(d, Math.abs(a1.dot(a2) - 0.7 * (chance(k, 4) - 0.5)) * 5);
    }
    a1.multiplyScalar(0.84 + 0.2 * d + 0.05 * chance(Math.round(a1.x * 90 + a1.y * 700 + a1.z * 5000), 5));
    p.setXYZ(i, a1.x, a1.y, a1.z);
  }
  const mat = new THREE.ShaderMaterial({
    fog: false,
    transparent: true,
    uniforms: { uA: { value: 1 }, uC: { value: new THREE.Color() } },
    vertexShader: `
varying vec3 vW, vP;
void main() { vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
varying vec3 vW, vP;
uniform float uA;
uniform vec3 uC;
${NOISE}
${GLYPH}
void main() {
  vec3 n = normalize(cross(dFdx(vW), dFdy(vW)));
  if (dot(n, cameraPosition - vW) < 0.0) n = -n;
  float day = 0.42 + 0.62 * max(0.0, dot(n, ${SUN}));
  vec3 col = vec3(1.0, 0.95, 0.83) * day;
  // (Writing on it any way up, as it was folded.)
  vec3 w = abs(vP);
  vec2 q = (w.x > w.y && w.x > w.z ? vP.zy : w.y > w.z ? vP.xz : vP.xy) * 3.4 + 20.0;
  col = mix(col, vec3(0.16, 0.12, 0.14), glyph(fract(q) * 1.2 - 0.1, floor(q.x) + floor(q.y) * 9.0, 0.09) * 0.75 * step(0.3, hash(floor(q))));
  float red = 1.0 - smoothstep(0.05, 0.1, abs(dot(vP, normalize(vec3(0.5, 0.7, 0.4))) - 0.2));
  col = mix(col, uC * (0.6 + 0.5 * day), red);
  gl_FragColor = vec4(col, uA);
}`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  return {
    obj: m,
    pose(pr) {
      m.visible = pr.a > 0.01 && pr.r > 0.01;
      m.position.set(pr.x, pr.y, pr.z);
      m.rotation.set(pr.m * 0.7, pr.m, pr.m * 0.3);
      m.scale.set(pr.r, pr.r * pr.h, pr.r);
      mat.uniforms.uA.value = pr.a;
      screen(mat.uniforms.uC, pr.color);
    },
  };
}

/** Things cut out of card: a pine, a cottage, a round tower, a church, a bank of hill. Two of each, crossed. */
const CUTS = (() => {
  const shape = (pts: [number, number][]) => {
    const s = new THREE.Shape();
    pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    s.closePath();
    return new THREE.ShapeGeometry(s);
  };
  return [
    shape([[-0.05, 0], [0.05, 0], [0.05, 0.16], [0.3, 0.16], [0.15, 0.42], [0.23, 0.42], [0.1, 0.68], [0.16, 0.68], [0, 1], [-0.16, 0.68], [-0.1, 0.68], [-0.23, 0.42], [-0.15, 0.42], [-0.3, 0.16], [-0.05, 0.16]]),
    shape([[-0.4, 0], [0.4, 0], [0.4, 0.45], [0.5, 0.45], [0.24, 0.84], [0.24, 1], [0.12, 1], [0.12, 0.92], [0, 0.98], [-0.5, 0.45], [-0.4, 0.45]]),
    shape([[-0.17, 0], [0.17, 0], [0.17, 0.58], [0.24, 0.58], [0.24, 0.68], [0, 1], [-0.24, 0.68], [-0.24, 0.58], [-0.17, 0.58]]),
    shape([[-0.42, 0], [0.32, 0], [0.32, 0.34], [0.05, 0.52], [0.05, 0.66], [-0.17, 1], [-0.39, 0.66], [-0.39, 0.5], [-0.42, 0.5]]),
  ];
})();
function popup(): Look {
  const mat = new THREE.ShaderMaterial({
    fog: false,
    side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 }, uBurn: { value: 0 }, uLit: { value: 0 }, uKind: { value: 0 }, uSeed: { value: 0 }, uC: { value: new THREE.Color() } },
    vertexShader: SOLID_VERT,
    fragmentShader: `
varying vec3 vN, vV, vP;
uniform float uT, uBurn, uLit, uKind, uSeed;
uniform vec3 uC;
${NOISE}
float box(vec2 p, vec2 at, vec2 half_) { vec2 d = abs(p - at) - half_; return 1.0 - smoothstep(0.0, 0.006, max(d.x, d.y)); }
void main() {
  vec3 n = normalize(vN);
  if (dot(n, vV) < 0.0) n = -n;
  float day = 0.6 + 0.4 * max(0.0, dot(n, normalize(vec3(0.5, 0.5, 0.6))));
  vec2 p = vP.xy;
  // It goes from the top down, a bright edge eating into it, black behind.
  float eat = noise(p * 7.0 + uSeed * 3.0, 4096.0) * 0.35 + (1.0 - p.y) * 0.65;
  float left = eat - uBurn * 1.12 + 0.03;
  if (left < 0.0) discard;
  vec3 wall = uKind < 0.5 ? mix(vec3(0.16, 0.42, 0.26), vec3(0.3, 0.6, 0.34), p.y) : uKind < 1.5 ? vec3(0.96, 0.84, 0.66) : uKind < 2.5 ? vec3(0.78, 0.76, 0.8) : vec3(0.93, 0.88, 0.8);
  vec3 col = wall;
  float win = 0.0;
  if (uKind > 0.5 && uKind < 1.5) {
    if (p.y > 0.45) col = vec3(0.77, 0.29, 0.2) * (0.86 + 0.14 * step(0.5, fract(p.y * 13.0 + 0.5 * floor(p.x * 12.0))));
    col = mix(col, vec3(0.45, 0.27, 0.16), box(p, vec2(0.0, 0.13), vec2(0.075, 0.13)));
    win = max(box(p, vec2(-0.24, 0.24), vec2(0.075, 0.075)), box(p, vec2(0.24, 0.24), vec2(0.075, 0.075)));
  } else if (uKind > 1.5 && uKind < 2.5) {
    if (p.y > 0.68) col = vec3(0.35, 0.38, 0.62);
    win = max(box(p, vec2(0.0, 0.46), vec2(0.04, 0.07)), box(p, vec2(0.0, 0.2), vec2(0.04, 0.07)));
  } else if (uKind > 2.5) {
    if (p.y > 0.66 || (p.x > 0.05 && p.y > 0.34)) col = vec3(0.4, 0.3, 0.5);
    win = max(1.0 - smoothstep(0.05, 0.056, length(p - vec2(-0.17, 0.57))), max(box(p, vec2(0.1, 0.17), vec2(0.035, 0.09)), box(p, vec2(0.23, 0.17), vec2(0.035, 0.09))));
    col = mix(col, vec3(0.45, 0.27, 0.16), box(p, vec2(-0.17, 0.12), vec2(0.07, 0.12)));
  } else col *= 0.9 + 0.1 * step(0.5, fract(p.y * 9.0 + abs(p.x) * 5.0));
  col *= (0.92 + 0.1 * noise(p * 60.0, 4096.0)) * day;
  col = mix(col, mix(vec3(0.3, 0.3, 0.4), vec3(1.0, 0.83, 0.4), uLit), win);
  col = mix(vec3(0.12, 0.05, 0.03), col, smoothstep(0.03, 0.2, left + 1.0 - step(0.001, uBurn)));
  col += (vec3(1.0, 0.55, 0.12) * exp(-left * 22.0) * 1.6 + vec3(1.0, 0.9, 0.6) * exp(-left * 70.0)) * step(0.001, uBurn);
  gl_FragColor = vec4(col, 1.0);
}`,
  });
  const g = new THREE.Group();
  const kinds = CUTS.map((geo) => {
    const k = new THREE.Group();
    for (const turn of [0, Math.PI / 2]) {
      const m = new THREE.Mesh(geo, mat);
      m.rotation.y = turn;
      m.frustumCulled = false;
      k.add(m);
    }
    g.add(k);
    return k;
  });
  return {
    obj: g,
    pose(pr, t) {
      const kind = Math.min(3, Math.floor(pr.m + 1e-4));
      kinds.forEach((k, i) => (k.visible = i === kind));
      g.visible = pr.h > 0.02 && pr.k < 0.999;
      g.position.set(pr.x, pr.y, pr.z);
      // Up from lying flat, hinged at its foot.
      g.rotation.set(0, Math.atan2(pr.nx, pr.nz), 0);
      const up = pr.h;
      kinds[kind].rotation.x = (1 - up) * -Math.PI * 0.49;
      g.scale.set(pr.r, pr.r, pr.r * Math.max(0.05, Math.min(1, up)));
      const u = mat.uniforms;
      u.uT.value = t;
      u.uBurn.value = pr.k;
      u.uLit.value = pr.a;
      u.uKind.value = kind;
      u.uSeed.value = (pr.m - kind) * 10;
      screen(u.uC, pr.color);
    },
  };
}

function ironring(): Look {
  // A band: broad and thin, its letters cut on the outside.
  const pts: THREE.Vector2[] = [[0.95, -0.075], [1, -0.075], [1.015, -0.06], [1.015, 0.06], [1, 0.075], [0.95, 0.075], [0.935, 0.06], [0.935, -0.06], [0.95, -0.075]].map(([x, y]) => new THREE.Vector2(x, y));
  const geo = new THREE.LatheGeometry(pts, 72);
  const mat = new THREE.ShaderMaterial({
    fog: false,
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uK: { value: 0 }, uC: { value: new THREE.Color() } },
    vertexShader: SOLID_VERT,
    fragmentShader: `
varying vec3 vN, vV, vP;
uniform float uT, uA, uK;
uniform vec3 uC;
${NOISE}
${GLYPH}
void main() {
  vec3 n = normalize(vN), v = normalize(vV);
  if (dot(n, v) < 0.0) n = -n;
  float day = 0.4 + 0.6 * max(0.0, dot(n, ${SUN}));
  float shine = pow(max(0.0, dot(reflect(-v, n), ${SUN})), 14.0);
  float rim = pow(1.0 - abs(dot(n, v)), 2.5);
  float a = atan(vP.x, vP.z) / 6.2831853;
  float pit = noise(vec2(a * 260.0, vP.y * 60.0), 4096.0);
  vec3 col = mix(vec3(0.2, 0.22, 0.31), vec3(0.42, 0.44, 0.52), pit) * day * 1.15 + vec3(0.9, 0.95, 1.0) * shine * 0.45 + uC * rim * 0.35;
  vec2 cell = vec2(fract(a * 30.0), (vP.y + 0.05) / 0.1);
  float ink = cell.y > 0.0 && cell.y < 1.0 ? glyph(cell, floor(a * 30.0) + 50.0, 0.08) : 0.0;
  float beat = 0.7 + 0.3 * sin(uT * 14.0 + a * 40.0);
  col = mix(col, mix(vec3(0.05, 0.06, 0.12), mix(uC, vec3(1.0), 0.45), uK * beat), ink);
  float edge = smoothstep(0.052, 0.06, abs(vP.y));
  col = mix(col, uC * (0.4 + 0.5 * day), edge * 0.8);
  gl_FragColor = vec4(col, uA);
}`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01 && pr.r > 0.01;
      m.position.set(pr.x, pr.y, pr.z);
      m.quaternion.setFromUnitVectors(UP, a1.set(pr.nx, pr.ny, pr.nz).normalize()).multiply(q1.setFromAxisAngle(UP, pr.m));
      m.scale.setScalar(pr.r);
      mat.uniforms.uT.value = t;
      mat.uniforms.uA.value = pr.a;
      mat.uniforms.uK.value = pr.k;
      screen(mat.uniforms.uC, pr.color);
    },
  };
}

/** A word of lightning: strokes written one after another, white at the heart, never quite still. */
function rune(): Look {
  const mat = new THREE.ShaderMaterial({
    ...ON_GROUND,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uK: { value: 0 }, uC: { value: new THREE.Color() } },
    vertexShader: FLAT_VERT,
    fragmentShader: `
varying vec2 vUv;
uniform float uT, uA, uK;
uniform vec3 uC;
${NOISE}
float bar(vec2 p, vec2 a, vec2 b, float i, inout float head) {
  float k = clamp(uK * 7.0 - i, 0.0, 1.0);
  if (k <= 0.0) return 9.0;
  vec2 d = (b - a) * k;
  float h = clamp(dot(p - a, d) / max(dot(d, d), 0.0001), 0.0, 1.0);
  if (k < 1.0) head = min(head, length(p - a - d));
  return length(p - a - d * h);
}
void main() {
  vec2 p = vUv;
  float tick_ = floor(uT * 22.0);
  p += (vec2(noise(p * 9.0 + tick_ * 7.1, 4096.0), noise(p * 9.0 - tick_ * 3.7, 4096.0)) - 0.5) * 0.055;
  p += (vec2(noise(p * 24.0 + tick_ * 2.1, 4096.0), noise(p * 24.0 - tick_ * 5.7, 4096.0)) - 0.5) * 0.03;
  float head = 9.0, d = 9.0;
  // The word: a mast, two arms off it, a crossing, and a hook.
  d = min(d, bar(p, vec2(0.0, 0.78), vec2(0.0, -0.78), 0.0, head));
  d = min(d, bar(p, vec2(0.0, 0.42), vec2(0.55, 0.7), 1.0, head));
  d = min(d, bar(p, vec2(0.0, 0.42), vec2(-0.55, 0.12), 2.0, head));
  d = min(d, bar(p, vec2(-0.55, 0.12), vec2(-0.55, -0.4), 3.0, head));
  d = min(d, bar(p, vec2(-0.55, -0.4), vec2(0.6, 0.06), 4.0, head));
  d = min(d, bar(p, vec2(0.6, 0.06), vec2(0.6, -0.5), 5.0, head));
  d = min(d, bar(p, vec2(0.6, -0.5), vec2(0.0, -0.78), 6.0, head));
  float ringed = abs(length(vUv) - 0.95);
  d = min(d, ringed + (1.0 - smoothstep(0.9, 1.0, uK)) * 9.0);
  float flick = 0.86 + 0.14 * hash(vec2(tick_, 3.0));
  float core = 1.0 - smoothstep(0.012, 0.03, d);
  float glow = exp(-d * 15.0);
  float tip = exp(-head * 9.0);
  float a = clamp(core + glow * 0.75 * flick + tip, 0.0, 1.0) * uA;
  vec3 col = mix(uC, vec3(1.0), clamp(core * 0.95 + tip * 0.8 + glow * glow * 0.4, 0.0, 1.0));
  gl_FragColor = vec4(col * a, a * 0.8);
}`,
  });
  const s = sheet(20, 48, 1.15);
  const g = new THREE.Group();
  const disc = new THREE.CircleGeometry(1.15, 40);
  const dp = disc.attributes.position;
  for (let i = 0; i < dp.count; i++) disc.attributes.uv.setXY(i, dp.getX(i), dp.getY(i));
  const hung = new THREE.Mesh(disc, mat);
  const laid = new THREE.Mesh(s.geo, mat);
  for (const m of [hung, laid]) {
    m.frustumCulled = false;
    m.renderOrder = 4;
    g.add(m);
  }
  return {
    obj: g,
    pose(pr, t) {
      g.visible = pr.a > 0.01 && pr.r > 0.01;
      if (!g.visible) return;
      laid.visible = pr.h > 0.5;
      hung.visible = !laid.visible;
      if (laid.visible) s.lay(pr.x, pr.z, pr.r, t);
      else {
        // (Its head toward (tx,ty,tz), its face to (nx,ny,nz).)
        a2.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z).normalize();
        a3.set(pr.nx, pr.ny, pr.nz);
        a1.crossVectors(a2, a3).normalize();
        a3.crossVectors(a1, a2).normalize();
        hung.position.set(pr.x, pr.y, pr.z);
        hung.quaternion.setFromRotationMatrix(m1.makeBasis(a1, a2, a3));
        hung.scale.setScalar(pr.r);
      }
      const u = mat.uniforms;
      u.uT.value = t;
      u.uA.value = pr.a;
      u.uK.value = pr.k;
      screen(u.uC, pr.color);
    },
  };
}

/** Silver ink lying on the ground as still as glass: the sky's in it, and the moon's road, and writing. */
function stillwater(): Look {
  const mat = new THREE.ShaderMaterial({
    ...ON_GROUND,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uTo: { value: 1 }, uText: { value: 0 }, uMoon: { value: new THREE.Vector2(0, 1) }, uRoad: { value: 0 }, uStep: { value: new THREE.Vector4(0, 0, 9, 0) }, uC: { value: new THREE.Color() } },
    vertexShader: `
varying vec2 vUv;
varying vec3 vW;
void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
varying vec2 vUv;
varying vec3 vW;
uniform float uT, uA, uTo, uText, uRoad;
uniform vec2 uMoon;
uniform vec4 uStep;
uniform vec3 uC;
const float TAU = 6.2831853;
${NOISE}
${GLYPH}
void main() {
  float r = length(vUv), a = atan(vUv.x, vUv.y);
  float shore = uTo * (0.9 + 0.13 * noise(vec2(cos(a), sin(a)) * 2.6 + 5.0, 4096.0) + 0.05 * noise(vec2(cos(a), sin(a)) * 9.0, 4096.0));
  if (r > shore) discard;
  float wave = noise(vW.xz * 0.7 + uT * 0.25, 4096.0) + 0.5 * noise(vW.xz * 2.1 - uT * 0.4, 4096.0);
  // A ring going out from the last step taken on it.
  float s = length(vUv - uStep.xy);
  float ring = sin((s - uStep.z) * 95.0) * exp(-pow((s - uStep.z) * 13.0, 2.0)) * uStep.w;
  vec3 v = normalize(cameraPosition - vW);
  float graze = pow(1.0 - clamp(v.y, 0.0, 1.0), 2.5);
  vec3 col = mix(vec3(0.03, 0.05, 0.12), vec3(0.3, 0.4, 0.58), graze * (0.65 + 0.35 * wave));
  // The moon's road, toward where it stands.
  vec2 way = normalize(uMoon - vUv + 0.0001);
  vec2 toEye = normalize(cameraPosition.xz - vW.xz);
  float line = max(0.0, dot(normalize((uMoon - vUv) + 0.0001), -toEye));
  float road = pow(line, 60.0) * (0.35 + 0.9 * smoothstep(0.62, 0.95, noise(vW.xz * vec2(1.6, 1.6) + vec2(0.0, uT * 0.9), 4096.0) + ring)) * uRoad;
  col += mix(uC, vec3(1.0), 0.5) * road;
  col += vec3(0.85, 0.93, 1.0) * max(0.0, ring) * 0.6;
  // The writing: ring outside ring of it, come up out of the dark.
  float n = r * 9.0, row = floor(n);
  float letters = 0.0;
  if (row > 1.5) {
    float around = floor(row * 5.0);
    float at = fract(a / TAU + (mod(row, 2.0) - 0.5) * uT * 0.012) * around;
    letters = glyph(vec2(fract(at) * 1.25 - 0.12, fract(n) * 1.3 - 0.15), floor(at) + row * 60.0, 0.075);
  }
  float seen = smoothstep(0.0, 0.1, uText * 1.1 - r);
  col = mix(col, mix(uC, vec3(1.0), 0.55), letters * seen * (0.75 + 0.25 * sin(uT * 5.0 - r * 12.0)));
  float lip = smoothstep(shore - 0.035, shore - 0.008, r);
  col = mix(col, mix(uC, vec3(1.0), 0.4), lip * 0.85);
  float al = mix(0.93, 1.0, lip) * uA;
  gl_FragColor = vec4(col * al, al);
}`,
  });
  const s = sheet(24, 64, 1.1);
  const m = new THREE.Mesh(s.geo, mat);
  m.frustumCulled = false;
  m.renderOrder = 1;
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01 && pr.h > 0.01;
      if (!m.visible) return;
      s.lay(pr.x, pr.z, pr.r, t, 0.09);
      const u = mat.uniforms;
      u.uT.value = t;
      u.uA.value = pr.a;
      u.uTo.value = pr.h;
      u.uText.value = pr.k;
      u.uRoad.value = pr.m;
      (u.uMoon.value as THREE.Vector2).set((pr.tx - pr.x) / pr.r, (pr.tz - pr.z) / pr.r);
      // (Where the last step was, how far its ring's gone, in the normal's place; its strength falls as it goes.)
      (u.uStep.value as THREE.Vector4).set((pr.nx - pr.x) / pr.r, (pr.nz - pr.z) / pr.r, pr.ny, pr.ny > 0 ? Math.max(0, 1 - pr.ny * 1.6) : 0);
      screen(u.uC, pr.color);
    },
  };
}

function silvermoon(): Look {
  const mat = new THREE.ShaderMaterial({
    fog: false,
    transparent: true,
    uniforms: { uA: { value: 1 }, uK: { value: 0 }, uC: { value: new THREE.Color() } },
    vertexShader: SOLID_VERT,
    fragmentShader: `
varying vec3 vN, vV, vP;
uniform float uA, uK;
uniform vec3 uC;
${NOISE}
${CRACK}
void main() {
  vec3 n = normalize(vN), v = normalize(vV);
  float f = max(0.0, dot(n, v));
  vec2 q = vec2(atan(vP.x, vP.z), asin(clamp(vP.y, -1.0, 1.0)) * 1.4);
  float seas = noise(q * 1.7 + 3.0, 4096.0) * 0.6 + noise(q * 4.1, 4096.0) * 0.4;
  // Its seas; and craters, each a bright lip round a grey floor, a few of them with rays.
  vec3 col = mix(vec3(0.5, 0.58, 0.74), vec3(0.97, 0.99, 1.0), smoothstep(0.34, 0.6, seas)) * (0.9 + 0.2 * noise(q * 14.0, 4096.0));
  for (int i = 0; i < 9; i++) {
    float fi = float(i);
    vec3 at = normalize(vec3(hash(vec2(fi, 1.0)) - 0.5, (hash(vec2(fi, 2.0)) - 0.5) * 1.3, hash(vec2(fi, 3.0)) - 0.5));
    float wide = 0.07 + 0.16 * hash(vec2(fi, 4.0));
    float d = length(vP - at) / wide;
    col *= 1.0 - 0.2 * (1.0 - smoothstep(0.7, 0.95, d));
    col += 0.13 * exp(-pow((d - 1.02) * 7.0, 2.0));
  }
  col *= 0.6 + 0.4 * pow(f, 0.6);
  float split = 1.0 - smoothstep(0.0, 0.05, crack(q * 1.5 + 9.0));
  col = mix(col, vec3(1.0), split * uK);
  gl_FragColor = vec4(col, uA);
}`,
  });
  const halo = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: { uA: { value: 1 }, uC: { value: new THREE.Color() } },
    vertexShader: `
varying vec2 vUv;
void main() { vUv = uv; vec4 c = viewMatrix * modelMatrix * vec4(0.0, 0.0, 0.0, 1.0); float s = length(modelMatrix[0].xyz); c.xy += position.xy * s * 4.6; gl_Position = projectionMatrix * c; }`,
    fragmentShader: `
varying vec2 vUv;
uniform float uA;
uniform vec3 uC;
void main() {
  float r = length(vUv - 0.5) * 4.6;
  float a = exp(-max(0.0, r - 1.0) * 2.6) * 0.55 + (1.0 - smoothstep(0.0, 0.03, abs(r - 1.75))) * 0.1;
  a *= (1.0 - smoothstep(1.7, 2.3, r)) * uA;
  gl_FragColor = vec4(mix(uC, vec3(1.0), 0.3) * a, a * 0.2);
}`,
  });
  const g = new THREE.Group();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), mat);
  const h = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), halo);
  h.renderOrder = -1;
  ball.frustumCulled = h.frustumCulled = false;
  g.add(h, ball);
  return {
    obj: g,
    pose(pr) {
      g.visible = pr.a > 0.01;
      g.position.set(pr.x, pr.y, pr.z);
      g.rotation.y = pr.m;
      g.scale.setScalar(pr.r);
      mat.uniforms.uA.value = pr.a;
      mat.uniforms.uK.value = pr.k;
      halo.uniforms.uA.value = pr.a;
      screen(mat.uniforms.uC, pr.color);
      screen(halo.uniforms.uC, pr.color);
    },
  };
}
