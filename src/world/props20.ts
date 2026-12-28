// What Heavenbreak (heavenbreak.ts) breaks: a sky that's only a sheet of glass, with a red moon in it; the panes of it that
// come down; and the moon, which is as flat as the rest. See cutaway.ts for what each kind's numbers mean. (These shaders
// write the screen's own colours.)

import * as THREE from 'three';
import { ground, type PropKind } from './cutaway';
import { NOISE } from './noise';
import type { Look } from './props2';
import { chance, LAID } from './props7';

export const lookFor20 = (kind: PropKind): Look | null => (kind === 'glasssky' ? glasssky() : kind === 'panes' ? panes() : kind === 'flatmoon' ? flatmoon() : null);

const a1 = new THREE.Vector3();
const a2 = new THREE.Vector3();
const a3 = new THREE.Vector3();
/** The moon's face: `p` out from its middle, 1 at its edge. */
const MOON = `
vec3 moon(vec2 p) {
  float d = length(p);
  float seas = 0.6 * noise(p * 2.1 + 31.0, 4096.0) + 0.4 * noise(p * 5.3 + 17.0, 4096.0);
  float grit = noise(p * 19.0 + 5.0, 4096.0);
  float pits = smoothstep(0.62, 0.8, noise(p * 9.0 + 2.0, 4096.0)) - smoothstep(0.7, 0.9, noise(p * 9.0 + vec2(2.12, 2.09), 4096.0));
  vec3 c = mix(vec3(0.95, 0.17, 0.14), vec3(0.42, 0.02, 0.07), smoothstep(0.36, 0.62, seas));
  c *= 0.82 + 0.3 * grit;
  c += vec3(0.4, 0.13, 0.1) * pits;
  return c * (1.0 - 0.45 * d * d * d) + vec3(0.6, 0.16, 0.12) * smoothstep(0.86, 1.0, d) * 0.5;
}`;

function glasssky(): Look {
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    side: THREE.BackSide,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uLine: { value: 0 }, uSlip: { value: 0 }, uWeb: { value: 0 }, uGone: { value: 0 }, uMoon: { value: 1 }, uBack: { value: 1 }, uFrom: { value: new THREE.Vector3(0, 1, 0) }, uU: { value: new THREE.Vector3(1, 0, 0) }, uV: { value: new THREE.Vector3(0, 0, 1) } },
    vertexShader: `
varying vec3 vD;
// (As far off as anything's drawn, however near that is.)
void main() { vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 40.0, 1.0); gl_Position.z = gl_Position.w * 0.99995; }`,
    fragmentShader: `
varying vec3 vD;
uniform float uT, uA, uLine, uSlip, uWeb, uGone, uMoon, uBack;
uniform vec3 uFrom, uU, uV;
${NOISE}
${MOON}
// The sky as it was painted: dark over, red at the foot of it, a few stars, and the moon.
vec3 painted(vec2 p, float high) {
  float away = length(p);
  vec3 c = mix(vec3(0.3, 0.035, 0.07), vec3(0.03, 0.012, 0.07), smoothstep(-0.02, 0.55, high));
  float cloud = noise(p * vec2(1.5, 3.6) + 3.0, 4096.0) * 0.6 + noise(p * vec2(3.7, 9.0) + 8.0, 4096.0) * 0.4;
  c += vec3(0.24, 0.03, 0.07) * smoothstep(0.45, 0.85, cloud) * (0.35 + exp(-away * 1.4));
  vec2 g = p * 19.0, i = floor(g), f = fract(g) - 0.5;
  float s = hash(i + 5.0);
  if (s > 0.8) c += vec3(1.0, 0.85, 0.86) * exp(-dot(f, f) * (90.0 + 260.0 * hash(i + 9.0))) * (0.5 + 0.5 * sin(uT * 2.0 + s * 90.0)) * smoothstep(0.1, 0.4, high);
  float r = away / 0.28;
  c += vec3(0.85, 0.1, 0.12) * exp(-max(0.0, r - 1.0) * 2.1) * 0.55 * uMoon;
  if (r < 1.0) c = mix(c, moon(p / 0.28), uMoon * smoothstep(1.0, 0.985, r));
  return c;
}
void main() {
  vec3 d = normalize(vD);
  if (d.y < -0.16) discard;
  float over = smoothstep(-0.15, -0.02, d.y);
  // The sky laid flat about the moon.
  float away = acos(clamp(dot(d, uFrom), -1.0, 1.0));
  vec2 way = normalize(vec2(dot(d, uU), dot(d, uV)) + 1e-5);
  vec2 p = way * away;
  // The cut: a line through it, and which side of that this is.
  vec2 along = vec2(0.945, 0.327), off = vec2(-0.327, 0.945);
  float l = dot(p, off), s = l > 0.0 ? 1.0 : -1.0;
  vec2 q = p - along * s * uSlip * 0.055;
  // The pane it's in.
  vec2 z = q * 3.4 + 40.0, i0 = floor(z), f0 = fract(z);
  float a = 9.0, b = 9.0;
  vec2 id = vec2(0.0), mid = vec2(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    vec2 o = g + 0.08 + 0.84 * vec2(hash(i0 + g), hash(i0 + g + 37.0));
    vec2 w = o - f0;
    float e = dot(w, w);
    if (e < a) { b = a; a = e; id = i0 + g; mid = i0 + o; } else if (e < b) b = e;
  }
  vec2 m = (mid - 40.0) / 3.4;
  float edge = min((sqrt(b) - sqrt(a)) / 3.4, abs(l) * 1.4);
  id += s * 0.37; // (cut in two, it's two)
  float n1 = hash(id + 3.0), n2 = hash(id + 13.0), n3 = hash(id + 23.0);
  // (The moon's a piece by itself: nothing cracks it but the line, and it doesn't fall with the rest.)
  float round = uMoon * step(length(q), 0.28);
  // How far the cracks have run: out from the line.
  float run = uWeb * 3.4 - abs(l) * 0.8 - 0.35 * abs(dot(p, along)) + 0.3 * (noise(p * 5.0, 4096.0) - 0.5);
  float broke = smoothstep(0.0, 0.12, run) * step(0.001, uWeb) * (1.0 - round);
  // Each hangs a little out of true once it's loose, and catches the light its own way.
  vec2 r = q + (vec2(n1, n2) - 0.5) * 0.085 * broke;
  float high = d.y + (n3 - 0.5) * 0.12 * broke;
  vec3 col = painted(r, high);
  float glint = pow(0.5 + 0.5 * sin(uT * 1.1 + n1 * 40.0 + dot(p - m, vec2(n2, n3) - 0.5) * 22.0), 22.0);
  col = col * (1.0 + (n2 - 0.4) * 0.6 * broke) + vec3(1.0, 0.72, 0.6) * (glint * 0.4 + 0.05 * n3) * broke;
  // Its turn to fall.
  float gone = clamp((uGone * 1.12 - 0.04 - 0.86 * n1) / 0.1, 0.0, 1.0) * (1.0 - round);
  float hole = gone * gone * 0.36;
  // What was behind it all along.
  float rays = noise(way * 3.5 + vec2(uT * 0.12, 0.0), 4096.0) * noise(way * 9.0 - uT * 0.17, 4096.0);
  float haze = noise(p * 2.2 + vec2(uT * 0.05, 0.0), 4096.0);
  float glow = exp(-away * 1.25);
  vec3 light = mix(vec3(0.5, 0.17, 0.07), vec3(1.0, 0.72, 0.38), clamp(glow * 1.15 + 0.55 * rays * (0.4 + glow) + 0.25 * (haze - 0.5), 0.0, 1.0)) * (0.62 + 0.38 * glow);
  vec3 white = vec3(1.0, 0.93, 0.84);
  float px = fwidth(edge) + 0.0006;
  // (The line first; then every crack, all with that light in them.)
  float reach = abs(dot(p, along)) / max(0.001, uLine * 3.0);
  float line = exp(-pow(l / (0.0025 + 0.0045 * uSlip + fwidth(l)), 2.0)) * step(reach, 1.0) * step(0.001, uLine);
  float crack = (1.0 - smoothstep(0.0025, 0.0025 + px * 1.6, edge)) * broke;
  float halo = exp(-edge * 60.0) * broke * 0.35 + exp(-abs(l) * 34.0) * step(reach, 1.0) * step(0.001, uLine) * 0.4;
  col += white * halo;
  // (And a ring of it about the moon, once that's all there is.)
  float rim = uMoon * exp(-pow((length(q) - 0.282) / 0.004, 2.0)) * smoothstep(0.0, 0.3, uWeb);
  col = mix(col, white, max(max(crack, rim), line * (1.0 - smoothstep(0.7, 1.0, uGone) * (1.0 - round))));
  if (gone > 0.0) {
    col = mix(col, vec3(1.0, 0.9, 0.8), 0.6 * gone * smoothstep(0.03, 0.0, edge - hole));
    // (Only the moon still has the cut in it, by then.)
    col = mix(col, light * uBack, smoothstep(-px, px, hole - edge) * (1.0 - rim));
  }
  gl_FragColor = vec4(col * uA * over, uA * over);
}`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat);
  m.frustumCulled = false;
  m.renderOrder = -8;
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01;
      const u = mat.uniforms;
      u.uT.value = t;
      u.uA.value = pr.a;
      u.uLine.value = pr.r;
      u.uSlip.value = pr.m;
      u.uWeb.value = pr.h;
      u.uGone.value = pr.k;
      u.uMoon.value = pr.ny;
      u.uBack.value = pr.nz;
      const from = (u.uFrom.value as THREE.Vector3).set(pr.tx, pr.ty, pr.tz).normalize();
      (u.uU.value as THREE.Vector3).crossVectors(from, a1.set(0, 1, 0)).normalize();
      (u.uV.value as THREE.Vector3).crossVectors(u.uU.value as THREE.Vector3, from).normalize();
    },
  };
}

/** Panes of it coming down about (x,y,z), out to `r`: `h` seconds since the first let go, over `nx` seconds; each lands on
    its edge and stands there till they're broken by `k`. (With `m`, only one of them, that big.) */
function panes(): Look {
  const N = 44;
  const SIDES = 7;
  const uniforms = { uT: { value: 0 }, uA: { value: 1 }, uAge: { value: 0 }, uBurst: { value: 0 }, uClear: { value: 0 }, uO: { value: new THREE.Vector3() } };
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms,
    vertexShader: `
attribute vec4 aAt; // where it comes down, and when
attribute vec2 aIs; // its number, and how big it is
attribute float aSide; // which corner this is (-1: the middle)
uniform float uAge, uBurst;
uniform vec3 uO;
varying float vRim, vN, vLit;
varying vec2 vP;
${NOISE}
vec3 about(vec3 v, vec3 k, float a) { return v * cos(a) + cross(k, v) * sin(a) + k * dot(k, v) * (1.0 - cos(a)); }
void main() {
  float n = aIs.x, left = aAt.w - uAge; // (seconds till it lands)
  float s1 = hash(vec2(n, 3.0)), s2 = hash(vec2(n, 7.0)), s3 = hash(vec2(n, 11.0));
  float rim = aSide < 0.0 ? 0.0 : 1.0;
  float a = (aSide + 0.55 * hash(vec2(n, aSide + 20.0))) / ${SIDES}.0 * 6.2832;
  vec3 v = vec3(cos(a) * 0.62, sin(a), 0.0) * rim * (0.62 + 0.5 * hash(vec2(n, aSide + 40.0)));
  vP = v.xy;
  vRim = rim;
  vN = n;
  // It stands the way it fell: leaning a little, faced anyhow.
  float spin = max(0.0, left) * (3.0 + 5.0 * s1);
  v = about(v, vec3(0.0, 0.0, 1.0), (s2 - 0.5) * 0.9 + spin * 0.4);
  v = about(v, vec3(1.0, 0.0, 0.0), (s1 - 0.5) * 0.7 + spin);
  v = about(v, vec3(0.0, 1.0, 0.0), s3 * 6.2832);
  vec3 w = aAt.xyz + v * aIs.y * (1.0 - 0.75 * uBurst);
  w.y += aIs.y * 0.55 + max(0.0, left) * 42.0;
  vec3 fly = normalize(vec3(aAt.xz - uO.xz, 0.0).xzy + vec3(0.0, 0.8 + s1, 0.0) + 1e-3);
  w += fly * uBurst * (9.0 + 12.0 * s2);
  w.y -= uBurst * uBurst * 5.0;
  vLit = step(left, 1.1) * smoothstep(2.5, 5.5, distance(w, cameraPosition)) * (1.0 - uBurst * uBurst);
  vLit *= 1.0 + 1.4 * exp(-max(0.0, -left) * 6.0) * step(left, 0.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`,
    fragmentShader: `
varying float vRim, vN, vLit;
varying vec2 vP;
uniform float uT, uA;
uniform float uClear;
${NOISE}
void main() {
  if (vLit < 0.01) discard;
  float line = smoothstep(1.0 - fwidth(vRim) * 1.6 - 0.02, 1.0 - fwidth(vRim) * 0.4, vRim);
  float n = hash(vec2(vN, 5.0));
  // (A piece of the painted sky, still.)
  vec3 sky = mix(vec3(0.1, 0.03, 0.2), vec3(0.62, 0.06, 0.11), smoothstep(0.35, 0.75, noise(vP * 1.6 + vN * 3.0, 4096.0) * 0.6 + n * 0.4));
  // (Or a grey one.)
  sky = mix(sky, mix(vec3(0.2, 0.28, 0.3), vec3(0.6, 0.74, 0.74), smoothstep(0.35, 0.75, noise(vP * 1.6 + vN * 3.0, 4096.0) * 0.6 + n * 0.4)), uClear);
  float sweep = pow(0.5 + 0.5 * sin(dot(vP, vec2(2.6, 1.7)) + vN * 2.0 + uT * 1.6), 10.0);
  vec3 col = sky * 0.75 + mix(vec3(1.0, 0.8, 0.68), vec3(0.86, 1.0, 0.95), uClear) * (sweep * 0.55 + line);
  float al = clamp((0.5 + 0.4 * sweep + line) * vLit, 0.0, 1.0) * uA;
  gl_FragColor = vec4(col * al, al * 0.85);
}`,
  });
  const g = new THREE.InstancedBufferGeometry();
  const side = [-1];
  const index: number[] = [];
  for (let i = 0; i < SIDES; i++) {
    side.push(i);
    index.push(0, 1 + i, 1 + ((i + 1) % SIDES));
  }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SIDES + 1) * 3), 3));
  g.setAttribute('aSide', new THREE.BufferAttribute(Float32Array.from(side), 1));
  g.setIndex(index);
  const at = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4);
  const is = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2);
  g.setAttribute('aAt', at);
  g.setAttribute('aIs', is);
  g.instanceCount = N;
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  m.renderOrder = 4;
  let laid = '';
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01 && pr.k < 0.99;
      if (!m.visible) return;
      g.instanceCount = pr.m ? 1 : N;
      const key = `${pr.x.toFixed(1)},${pr.z.toFixed(1)},${pr.r},${pr.nx},${pr.m}`;
      if (key !== laid) {
        laid = key;
        for (let i = 0; i < N; i++) {
          const a = i * 2.39996;
          const out = pr.r * Math.sqrt((i + 1.2) / (N + 1));
          const x = pr.x + Math.cos(a) * out;
          const z = pr.z + Math.sin(a) * out;
          at.setXYZW(i, x, ground(x, z), z, 0.9 + pr.nx * chance(i, 2));
          is.setXY(i, i, pr.m || 1.1 + 2.1 * chance(i, 6) * chance(i, 7));
        }
        at.needsUpdate = is.needsUpdate = true;
      }
      uniforms.uT.value = t;
      uniforms.uA.value = pr.a;
      uniforms.uAge.value = pr.h;
      uniforms.uBurst.value = pr.k;
      uniforms.uClear.value = pr.nz;
      uniforms.uO.value.set(pr.x, pr.y, pr.z);
    },
  };
}

/** The moon, off its nail: a disc as thin as a plate, `r` out, facing (nx,ny,nz), the cut across it lying toward (tx,ty,tz). */
function flatmoon(): Look {
  const mat = new THREE.ShaderMaterial({
    fog: false,
    side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 }, uHalf: { value: 0 }, uHot: { value: 0 }, uGone: { value: 0 } },
    vertexShader: `
varying vec3 vP;
varying float vEdge;
void main() { vP = position; vEdge = 1.0 - abs(normal.z); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
varying vec3 vP;
varying float vEdge;
uniform float uT, uHalf, uHot, uGone;
${NOISE}
${MOON}
void main() {
  float y = vP.y * uHalf;
  if (uHalf != 0.0 && y < 0.0) discard;
  float crumb = 0.6 * noise(vP.xy * 7.0 + 3.0, 4096.0) + 0.4 * noise(vP.xy * 23.0, 4096.0) + 0.25 * (1.0 - length(vP.xy));
  float f = crumb - uGone * 1.3;
  if (f < 0.0) discard;
  float d = length(vP.xy);
  vec3 hot = vec3(1.0, 0.86, 0.7);
  // (Dark at the edge of it, all but a thread of light: any paler and it's a slice of melon.)
  vec3 col = moon(vP.xy) * 0.86 * (1.0 - 0.5 * smoothstep(0.8, 1.0, d));
  col = mix(col, vec3(0.36, 0.015, 0.05), step(0.5, vEdge));
  col = mix(col, hot, smoothstep(0.991, 0.996, d) * (1.0 - step(0.5, vEdge)));
  // The cut, ground sharp.
  col = mix(col, hot, exp(-abs(y) * 40.0) * abs(uHalf) + exp(-abs(vP.y) * 70.0) * (1.0 - abs(uHalf)));
  // Cracks through it from where it struck.
  float vein = 1.0 - smoothstep(0.0, 0.05, abs(noise(vP.xy * 4.0 + 11.0, 4096.0) - 0.5));
  col += vec3(1.0, 0.5, 0.35) * vein * uHot;
  col = mix(col, hot, exp(-f * 16.0) * step(0.001, uGone));
  gl_FragColor = vec4(col, 1.0);
}`,
  });
  const g = new THREE.CylinderGeometry(1, 1, 0.045, 72, 1);
  g.rotateX(Math.PI / 2);
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  m.matrixAutoUpdate = false;
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01 && pr.m < 0.99;
      const n = a1.set(pr.nx, pr.ny, pr.nz).normalize();
      const l = a2.set(pr.tx, pr.ty, pr.tz).normalize();
      m.matrix.makeBasis(l, a3.crossVectors(n, l), n).scale(a1.setScalar(pr.r)).setPosition(pr.x, pr.y, pr.z);
      m.matrixWorldNeedsUpdate = true;
      const u = mat.uniforms;
      u.uT.value = t;
      u.uHalf.value = pr.h;
      u.uHot.value = pr.k;
      u.uGone.value = pr.m;
    },
  };
}
