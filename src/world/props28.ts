// What the two spells of the dark are drawn with (spells12.ts): ink on the ground, with cracks running out of it, that's
// also what you are when you've gone down into your shadow; and the snakes that come up out of it. See cutaway.ts for what
// the numbers mean. (These shaders write the screen's own colours.)

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ground, type PropKind } from './cutaway';
import { NOISE } from './noise';
import type { Look } from './props2';
import { chance, LAID, screen } from './props7';

export function lookFor28(kind: PropKind): Look | null {
  if (kind === 'ink') return ink();
  if (kind === 'nightsnake') return nightsnake();
  return null;
}

const ACROSS = 26;
function ink(): Look {
  const geo = new THREE.PlaneGeometry(2, 2, ACROSS, ACROSS).rotateX(-Math.PI / 2);
  const uv = geo.attributes.position.array.slice() as Float32Array;
  geo.setAttribute('aP', new THREE.BufferAttribute(uv, 3));
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    polygonOffset: true,
    polygonOffsetFactor: -6,
    polygonOffsetUnits: -60,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uOpen: { value: 1 }, uPower: { value: 0 }, uCracks: { value: 0 }, uSeed: { value: 0 }, uEyes: { value: 0 }, uR: { value: 1 }, uWay: { value: new THREE.Vector2(0, 1) }, uLong: { value: 0 }, uThrough: { value: 0 }, uC: { value: new THREE.Color() } },
    vertexShader: `
attribute vec3 aP;
varying vec2 vP;
void main() { vP = aP.xz; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
varying vec2 vP;
uniform float uT, uA, uOpen, uPower, uCracks, uSeed, uEyes, uR, uLong, uThrough;
uniform vec2 uWay;
uniform vec3 uC;
${NOISE}
void main() {
  // y along the way it's going, x across it.
  vec2 p = vec2(vP.x * uWay.y - vP.y * uWay.x, dot(vP, uWay));
  float f;
  if (uEyes > 0.0) {
    // You, laid out flat: the hat going first, the robe behind, and the hem of it in tatters.
    vec2 q = p / (0.25 + 0.75 * uOpen);
    q.x += (noise(vec2(q.y * 4.0 - uT * 1.6, 3.0), 4096.0) - 0.5) * 0.11 * (1.0 - smoothstep(-0.2, 0.5, q.y)) + (noise(vec2(q.y * 11.0 - uT * 3.0, 8.0), 4096.0) - 0.5) * 0.045;
    float x = abs(q.x);
    float hem = -0.5 - 0.12 * uLong - (0.16 + 0.3 * uLong) * noise(vec2(q.x * 10.0 + 40.0, uT * 2.6), 4096.0);
    float robe = min(mix(0.4, 0.15, clamp((q.y - hem) / (0.14 - hem), 0.0, 1.0)) - x, min(q.y - hem, 0.2 - q.y));
    float head = 0.17 - length(q - vec2(0.0, 0.2));
    float brim = (1.0 - length((q - vec2(0.0, 0.35)) / vec2(0.5, 0.115))) * 0.115;
    float up = (q.y - 0.35) / 0.56;
    float cone = min(0.25 * (1.0 - up) * (1.0 - 0.25 * up) - abs(q.x - 0.13 * up * up), q.y - 0.33);
    f = max(max(robe, head), max(brim, cone)) * 2.4;
  } else {
    // A splash: long thin points, none of them alike.
    float a = atan(p.x, p.y) + uSeed;
    // (Eight to the turn. The cracks are drawn round to the front, to leave the way behind you clear: see NARROW in spells12.ts.)
    float k = (uCracks > 0.0 ? atan(p.x, p.y) * 1.3888889 : a) * 1.2732395 + 40.5;
    float spike = pow(noise(vec2(k * 3.0, uSeed), 24.0), 3.0) * 1.1 + 0.35 * noise(vec2(k * 7.0, uSeed + 9.0), 56.0);
    f = (0.34 + 0.62 * spike) * uOpen - length(p) * (uCracks > 0.0 ? 3.4 : 1.0);
    if (uCracks > 0.0) {
      // And the ground gone black along eight lines out of it, crooked, the last of each as thin as a hair.
      float r = length(p);
      float bend = (noise(vec2(r * 9.0, floor(k + 0.5) + uSeed), 4096.0) - 0.5) * 0.75 + (noise(vec2(r * 26.0, floor(k + 0.5) + 7.0), 4096.0) - 0.5) * 0.3;
      float off = abs(k - floor(k + 0.5) + bend * smoothstep(0.02, 0.2, r)) * r * 0.785;
      float thin = 0.034 * (1.0 - 0.6 * r) * smoothstep(0.0, 0.05, uCracks - r);
      f = max(f, (thin - off) * 5.0);
    }
  }
  float aa = max(fwidth(f), 0.002);
  float in1 = smoothstep(-aa, aa, f);
  // Black, and a rim to it that burns the brighter the more there is stored in it.
  float rim = exp(-abs(f) * (uCracks > 0.0 ? 30.0 : 16.0)) * (0.55 + 1.3 * uPower);
  float deep = noise(vP * uR * 1.6 + vec2(uT * 0.35, -uT * 0.25), 4096.0) * noise(vP * uR * 3.9 - vec2(uT * 0.5, uT * 0.2), 4096.0);
  vec3 col = vec3(0.012, 0.004, 0.03) + uC * deep * (0.1 + 0.7 * uPower) * in1;
  col += uC * rim + vec3(1.0) * rim * rim * 0.3 * uPower;
  float a1 = max(in1 * 0.97, rim * 0.35);
  if (uEyes > 0.0) {
    vec2 e = vec2(abs(p.x) - 0.075, p.y - 0.17);
    e = mat2(0.88, 0.47, -0.47, 0.88) * e;
    float eye = 1.0 - smoothstep(0.75, 1.0, length(e / vec2(0.052, 0.024)));
    float glow = exp(-dot(e, e) * 260.0);
    col = mix(col, mix(uC, vec3(1.0), 0.72), eye * uEyes) + uC * glow * 0.6 * uEyes;
  }
  // (Behind whoever's standing in front of you, only the edge of you shows, and your eyes.)
  if (uThrough > 0.0) { col = uC * rim * 0.9 + (uEyes > 0.0 ? col * step(0.35, col.r) : vec3(0.0)); a1 = rim * 0.3; }
  a1 *= uA;
  if (a1 < 0.01) discard;
  gl_FragColor = vec4(col * uA, a1);
}`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  let behind: THREE.Mesh | null = null;
  const pos = geo.attributes.position as THREE.BufferAttribute;
  let [lx, lz, lr, lt] = [NaN, 0, 0, -9];
  return {
    obj: mesh,
    pose(pr, t) {
      mesh.visible = pr.a > 0.01 && pr.k > 0.001;
      if (!mesh.visible) return void (lx = NaN);
      if (pr.x !== lx || pr.z !== lz || pr.r !== lr || Math.abs(t - lt) > 0.15) {
        [lx, lz, lr, lt] = [pr.x, pr.z, pr.r, t];
        for (let i = 0; i < pos.count; i++) {
          const x = pr.x + uv[i * 3] * pr.r;
          const z = pr.z + uv[i * 3 + 2] * pr.r;
          pos.setXYZ(i, x, ground(x, z) + 0.07, z);
        }
        pos.needsUpdate = true;
      }
      const u = mat.uniforms;
      u.uT.value = t;
      u.uA.value = pr.a;
      u.uOpen.value = pr.k;
      u.uCracks.value = pr.ty;
      u.uSeed.value = pr.m;
      u.uPower.value = pr.h;
      u.uEyes.value = pr.ny;
      u.uLong.value = pr.tx;
      u.uR.value = pr.r;
      if (pr.ny > 0 && !behind) {
        const m2 = mat.clone();
        m2.uniforms = { ...mat.uniforms, uThrough: { value: 1 } };
        m2.depthFunc = THREE.GreaterDepth;
        m2.polygonOffset = false;
        behind = new THREE.Mesh(geo, m2);
        behind.frustumCulled = false;
        behind.renderOrder = 3;
        mesh.add(behind);
      }
      if (behind) behind.visible = pr.ny > 0;
      (u.uWay.value as THREE.Vector2).set(pr.nx, pr.nz);
      screen(u.uC, pr.color);
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// A snake of it. All one mesh, bent in the shader along a curve from the hole it's come up through to the back of its head.
// Everything's made straight, up the z of its own: `aAt` (how far along the body 0..1, past 1 for the head; which part: 0
// skin, 1 spine, 2 the head, 3 the jaw, 4 a fang, 5 an eye, 6 the inside of its mouth).

const part = (geo: THREE.BufferGeometry, along: (z: number) => number, kind: number, keep: (z: number) => number = (z) => z) => {
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  const p = g.attributes.position;
  const at = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i);
    at[i * 2] = along(z);
    at[i * 2 + 1] = kind;
    p.setZ(i, keep(z));
  }
  g.setAttribute('aAt', new THREE.BufferAttribute(at, 2));
  return g;
};
/** A long flat snake's skull (or, `jaw`, the under half of it), a unit wide at the back, looking up +z. */
const skull = (jaw: boolean) => {
  const g = new THREE.SphereGeometry(1, 22, 16);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const k = Math.max(0, z);
    // (Broad at the back where the jaw hangs, and drawn in to a blunt snout.)
    x *= 1.28 * (1 - 0.52 * k) * (1 + 0.22 * Math.exp(-((z + 0.15) ** 2) * 7));
    const brow = Math.exp(-((Math.abs(x) - 0.62) ** 2) * 14 - ((z - 0.32) ** 2) * 12);
    if (jaw) y = y > 0 ? y * 0.06 : y * 0.4 * (1 - 0.35 * k);
    else y = y > 0 ? y * 0.72 * (1 - 0.35 * k) + 0.24 * brow : y * 0.1;
    z = z > 0 ? z * 2.35 : z * 0.95;
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
};
let snakeGeo: THREE.BufferGeometry | null = null;
function snake(): THREE.BufferGeometry {
  if (snakeGeo) return snakeGeo;
  const bits: THREE.BufferGeometry[] = [];
  // (The body: a tube, wider under than over.)
  const tube = new THREE.CylinderGeometry(1, 1, 1, 14, 56, true).rotateX(Math.PI / 2).translate(0, 0, 0.5);
  bits.push(part(tube, (z) => z, 0, () => 0));
  // (Spines, in three rows down its back, leaning away from its head.)
  const N = 21;
  for (let i = 0; i < N; i++)
    for (const row of [0, -1, 1]) {
      const u = (i + (row ? 0.5 : 0) + 0.8) / (N + 0.6);
      const long = (row ? 0.75 : 1.25) * (0.75 + 0.5 * chance(i, 3 + row));
      const c = new THREE.ConeGeometry(0.17, long, 4, 1).translate(0, long / 2, 0).rotateX(-0.75).translate(0, 0.86, 0).rotateZ(row * 0.72);
      bits.push(part(c, () => u, 1));
    }
  bits.push(part(skull(false), () => 1, 2), part(skull(true), () => 1, 3));
  // (The roof of its mouth and the floor of it.)
  const lip = new THREE.CircleGeometry(1, 18).rotateX(Math.PI / 2).scale(0.92, 1, 1.9).translate(0, -0.04, 0.35);
  bits.push(part(lip.clone(), () => 1, 6), part(lip.clone().translate(0, 0.07, 0), () => 1, 3.5));
  for (const s of [-1, 1]) {
    bits.push(part(new THREE.SphereGeometry(0.17, 10, 7).scale(0.6, 0.62, 1.35).rotateY(s * 0.3).translate(s * 0.93, 0.37, 0.78), () => 1, 5));
    // (Horns swept back off its brows.)
    bits.push(part(new THREE.ConeGeometry(0.2, 1.7, 5).translate(0, 0.85, 0).rotateX(-1.15).rotateY(-s * 0.35).translate(s * 0.72, 0.42, 0.1), () => 1, 1));
    bits.push(part(new THREE.ConeGeometry(0.15, 1.05, 5).translate(0, 0.5, 0).rotateX(-1.35).rotateY(-s * 0.7).translate(s * 1.1, 0.1, 0), () => 1, 1));
    bits.push(part(new THREE.ConeGeometry(0.11, 0.95, 6).translate(0, 0.475, 0).rotateX(Math.PI - 0.22).translate(s * 0.42, 0.05, 1.85), () => 1, 4));
    bits.push(part(new THREE.ConeGeometry(0.07, 0.5, 6).translate(0, 0.25, 0).rotateX(Math.PI - 0.15).translate(s * 0.62, 0.05, 1.25), () => 1, 4));
    bits.push(part(new THREE.ConeGeometry(0.08, 0.6, 6).translate(0, 0.3, 0).translate(s * 0.36, 0, 1.75), () => 1, 3.8));
  }
  snakeGeo = mergeGeometries(bits)!;
  return snakeGeo;
}
const FROM = new THREE.Vector3();
const UPTO = new THREE.Vector3();
const FACE = new THREE.Vector3();
function nightsnake(): Look {
  const mat = new THREE.ShaderMaterial({
    fog: false,
    side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 }, uP0: { value: new THREE.Vector3() }, uP1: { value: new THREE.Vector3() }, uP2: { value: new THREE.Vector3() }, uP3: { value: new THREE.Vector3() }, uSide: { value: new THREE.Vector3(1, 0, 0) }, uFace: { value: new THREE.Vector3(0, 0, 1) }, uR: { value: 0.5 }, uJaw: { value: 0 }, uGone: { value: 0 }, uFloor: { value: 0 }, uSeed: { value: 0 }, uC: { value: new THREE.Color() } },
    vertexShader: `
attribute vec2 aAt;
uniform vec3 uP0, uP1, uP2, uP3, uSide, uFace;
uniform float uR, uJaw, uT, uSeed;
varying vec3 vN, vW;
varying vec2 vS;
varying float vKind, vAng;
void main() {
  float u = min(aAt.x, 1.0), v = 1.0 - u;
  float kind = aAt.y;
  vec3 p = position, n = normal;
  // The jaw hangs on its hinge at the back.
  if (kind >= 3.0 && kind < 4.0) {
    float c = cos(uJaw), s = sin(uJaw);
    p.z += 0.45;
    p.yz = vec2(p.y * c - p.z * s, p.y * s + p.z * c);
    n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c);
    p.z -= 0.45;
  }
  if (kind == 6.0 || kind == 2.0 || kind == 4.0 || kind == 5.0) {
    // (The top of its head goes back a little too.)
    float c = cos(uJaw * 0.35), s = -sin(uJaw * 0.35);
    p.yz = vec2(p.y * c - p.z * s, p.y * s + p.z * c);
    n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c);
  }
  vec3 at = v * v * v * uP0 + 3.0 * v * v * u * uP1 + 3.0 * v * u * u * uP2 + u * u * u * uP3;
  vec3 way = normalize(3.0 * v * v * (uP1 - uP0) + 6.0 * v * u * (uP2 - uP1) + 3.0 * u * u * (uP3 - uP2) + 1e-4);
  if (kind > 1.5 || (aAt.x >= 1.0 && kind > 0.5)) way = uFace;
  vec3 side = normalize(uSide - way * dot(uSide, way));
  vec3 up = cross(way, side);
  // (It moves as it hangs there: a slow wave down it, none of it at the hole or the head.)
  float wave = u * v * 4.0;
  at += side * sin(u * 8.0 - uT * 2.6 + uSeed) * wave * uR * 0.55;
  // Thick at the hole, thinner to the neck; and breathing.
  float w = uR * (aAt.x >= 1.0 ? 1.0 : mix(1.3, 0.78, smoothstep(0.0, 0.92, u)) * (1.0 + 0.035 * sin(uT * 3.0 - u * 14.0)));
  if (kind == 0.0 && p.y < 0.0) p.y *= 0.82;
  vW = at + (side * p.x + up * p.y + way * p.z) * w;
  vN = side * n.x + up * n.y + way * n.z;
  vS = vec2(u, p.y);
  vAng = atan(p.x, p.y);
  vKind = kind;
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}`,
    fragmentShader: `
varying vec3 vN, vW;
varying vec2 vS;
varying float vKind, vAng;
uniform float uT, uGone, uFloor, uSeed, uR;
uniform vec3 uC;
${NOISE}
#define IS(n) (abs(vKind - n) < 0.05)
void main() {
  float edge = 0.0;
  if (uGone > 0.0) {
    // Going: it comes to pieces from the hole up, in flecks.
    float g = noise(vW.xz * 2.4 + vW.y * 1.7 + uSeed, 4096.0) * 0.5 + noise(vW.xy * 6.5 + vW.z * 5.0, 4096.0) * 0.5 - uGone * 1.15 + 0.12 * vS.x;
    if (g < 0.0) discard;
    edge = exp(-g * 22.0);
  }
  vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
  vec3 v = normalize(cameraPosition - vW);
  float facing = max(dot(n, v), 0.0);
  vec3 col;
  if (IS(5.0)) col = mix(uC, vec3(1.0), 0.55 + 0.35 * facing);
  else if (IS(4.0) || IS(3.8)) col = vec3(0.86, 0.8, 0.94) * (0.45 + 0.6 * max(dot(n, vec3(0.3, 0.8, 0.5)), 0.0));
  else if (IS(6.0) || IS(3.5)) col = uC * 0.55 + vec3(0.1, 0.0, 0.08);
  else {
    vec3 base = vec3(0.05, 0.028, 0.085);
    float ridge = 0.0, scale = 1.0;
    if (IS(0.0)) {
      // Scales, in rows like tiles, each one's edge a line of light; broad plain plates underneath.
      float under = smoothstep(2.05, 2.35, abs(vAng));
      vec2 q = vec2(vAng * 2.55, vS.x * 58.0);
      float row = floor(q.y);
      q.x += mod(row, 2.0) * 0.5;
      vec2 f = vec2(fract(q.x) - 0.5, fract(q.y));
      float d = f.y - (1.0 - 3.4 * f.x * f.x) * 0.62;
      scale = mix(0.55 + 0.75 * smoothstep(0.0, 0.7, abs(d)), 0.7 + 0.5 * abs(fract(vS.x * 40.0) - 0.5), under);
      ridge = (1.0 - smoothstep(0.0, 0.16, abs(d))) * (1.0 - under);
      base = mix(base, vec3(0.13, 0.08, 0.18), under);
    } else if (IS(1.0)) base = vec3(0.09, 0.05, 0.14);
    float sun = 0.4 + 0.75 * max(dot(n, normalize(vec3(0.35, 0.85, 0.4))), 0.0);
    float shine = pow(max(dot(n, normalize(v + vec3(0.35, 0.85, 0.4))), 0.0), 22.0);
    float rim = pow(1.0 - facing, 2.6);
    col = base * sun * scale + vec3(0.62, 0.55, 0.85) * shine * 0.4 + uC * (rim * 0.85 + ridge * 0.16 * (0.4 + rim));
  }
  // (Lit from under by what it's come up out of.)
  col += uC * 0.5 * exp(-max(vW.y - uFloor, 0.0) * 0.9);
  col += (uC + 0.25) * edge * 1.3;
  gl_FragColor = vec4(col, 1.0);
}`,
  });
  const mesh = new THREE.Mesh(snake(), mat);
  mesh.frustumCulled = false;
  return {
    obj: mesh,
    pose(pr, t) {
      const u = mat.uniforms;
      mesh.visible = pr.a > 0.01 && pr.k < 0.99;
      FROM.set(pr.x, pr.y, pr.z);
      UPTO.set(pr.tx, pr.ty, pr.tz);
      FACE.set(pr.nx, pr.ny, pr.nz).normalize();
      const flat = Math.hypot(UPTO.x - FROM.x, UPTO.z - FROM.z);
      // Up out of the hole, then over; and into the back of the head the way the head looks.
      (u.uP0.value as THREE.Vector3).copy(FROM);
      (u.uP1.value as THREE.Vector3).set(FROM.x - FACE.x * pr.h * 0.35, FROM.y + pr.h * 1.15, FROM.z - FACE.z * pr.h * 0.35);
      (u.uP2.value as THREE.Vector3).copy(UPTO).addScaledVector(FACE, -Math.max(1.4, 0.3 * flat + 0.2 * pr.h)).y += 0.25 * pr.h;
      (u.uP3.value as THREE.Vector3).copy(UPTO);
      (u.uFace.value as THREE.Vector3).copy(FACE);
      const l = Math.hypot(FACE.x, FACE.z) || 1;
      (u.uSide.value as THREE.Vector3).set(FACE.z / l, 0, -FACE.x / l);
      u.uR.value = pr.r;
      u.uJaw.value = pr.m;
      u.uGone.value = pr.k;
      u.uFloor.value = pr.y > pr.ty + 12 ? -1e3 : pr.y + 0.6; // (not one that's come down out of the sky)
      u.uSeed.value = (pr.x * 3.1 + pr.z * 1.7) % 40;
      u.uT.value = t;
      screen(u.uC, pr.color);
    },
  };
}
