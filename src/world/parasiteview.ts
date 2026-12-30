/* What Parasite looks like (what it does is in parasite.ts, and its being thrown in spells14.ts): the thing itself, all teeth,
   and the same wound round whoever's got it; the spawn that goes round him once it can spread, and jumps to the next; and the
   threads it feeds you by. Three draws for all of those who have it, made the first time there's one to draw. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { UnitKind } from '../engine/types';
import type { PropKind } from './cutaway';
import { type Feast, FEEDS, JUMP, phaseOf, SPREADS } from './parasite';
import type { Look } from './props2';
import type { Unit } from './sim';

/** The most of them drawn (the nearest), how many of those have threads, and how many jump at once. */
const MOST = 48;
const FED = 26;
const LEAPS = 24;
/** How much closer it has to wind round some of them. */
const THIN: Partial<Record<UnitKind, number>> = { archer: 0.68, mage: 0.68, fiend: 0.76, spitter: 0.76 };
const TAU = Math.PI * 2;
const clamp01 = (k: number) => (k < 0 ? 0 : k > 1 ? 1 : k);
const sm = (k: number) => k * k * (3 - 2 * k);

/** A long soft body along `at` (0: the tail, to 1: the mouth), in rings, with a row of lights down each side of it and teeth. */
function body(at: (s: number) => [number, number, number], fat: (s: number) => number, along: number, round: number, up: THREE.Vector3): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const put = (g: THREE.BufferGeometry, s: (i: number) => number, hot: number) => {
    g.deleteAttribute('uv');
    const n = g.attributes.position.count;
    g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(Array.from({ length: n }, (_, i) => s(i))), 1));
    g.setAttribute('aHot', new THREE.BufferAttribute(new Float32Array(n).fill(hot), 1));
    if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i));
    parts.push(g);
  };
  const p = new THREE.Vector3();
  const q = new THREE.Vector3();
  const d = new THREE.Vector3();
  const side = new THREE.Vector3();
  const top = new THREE.Vector3();
  const frame = (s: number) => {
    p.set(...at(s));
    d.set(...at(Math.min(1, s + 0.01))).sub(q.set(...at(Math.max(0, s - 0.01)))).normalize();
    side.crossVectors(up, d).normalize();
    top.crossVectors(d, side);
  };
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const ss: number[] = [];
  for (let i = 0; i <= along; i++) {
    const s = i / along;
    frame(s);
    // (Every other ring's a crease: that's what makes it a grub, and not a hose.)
    const r = fat(s) * (i % 2 ? 1.1 : 0.84);
    for (let j = 0; j <= round; j++) {
      const a = (j / round) * TAU;
      const n = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(top, Math.sin(a));
      nor.push(n.x, n.y, n.z);
      pos.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r);
      ss.push(s);
      if (i < along && j < round) {
        const k = i * (round + 1) + j;
        idx.push(k, k + 1, k + round + 1, k + 1, k + round + 2, k + round + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
  g.setIndex(idx);
  put(g, (i) => ss[i], 0);
  // The lights in it, down either side and biggest in the middle; and the mouth: a red throat with teeth all round it.
  for (let i = 0; i < 7; i++) {
    const s = 0.16 + i * 0.115;
    frame(s);
    const r = fat(s);
    for (const w of [-1, 1]) {
      const c = p.clone().addScaledVector(side, w * r * 0.72).addScaledVector(top, r * 0.7);
      put(new THREE.OctahedronGeometry(r * 0.42, 0).translate(c.x, c.y, c.z), () => s, 1);
    }
  }
  frame(1);
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  const r = fat(1);
  put(new THREE.SphereGeometry(r * 0.8, 7, 4).applyQuaternion(turn).translate(p.x, p.y, p.z), () => 1, 1);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    const tooth = new THREE.ConeGeometry(r * 0.3, r * 1.5, 3).translate(0, r * 0.75, 0).rotateZ(-0.35).translate(r * 0.85, 0, 0).rotateY(a).applyQuaternion(turn);
    put(tooth.translate(p.x + d.x * r * 0.25, p.y + d.y * r * 0.25, p.z + d.z * r * 0.25), () => 1, 2);
  }
  return mergeGeometries(parts)!;
}
/** By itself: 1 long along +z, its middle at 0. */
const GRUB = () => body((s) => [0, 0, s - 0.5], (s) => 0.035 + 0.115 * Math.sin(Math.PI * Math.min(1, 0.12 + s * 0.72)), 15, 7, new THREE.Vector3(0, 1, 0));
/** Round somebody a metre and three quarters tall, their feet at 0 and looking along +z: once and a half round his chest, and up
    over one shoulder with its mouth at his neck. */
const COIL = () =>
  body(
    (s) => {
      const a = 0.5 + s * TAU * 1.5;
      const over = sm(clamp01((s - 0.8) / 0.2));
      const r = 0.47 - 0.06 * s + 0.05 * Math.sin(s * 9) - 0.13 * over;
      // (Wider behind: it goes round the outside of a cape, and not through it.)
      const back = sm(clamp01(-Math.sin(a) * 1.4)) * (1 - over);
      return [Math.cos(a) * r, 0.9 + s * 0.3 + over * 0.26, Math.sin(a) * r * (0.88 + 0.36 * back)];
    },
    (s) => 0.025 + 0.085 * Math.sin(Math.PI * Math.min(1, 0.1 + s * 0.7)),
    40, 6, new THREE.Vector3(0, 1, 0),
  );

const SKIN_VERT = `
attribute float aS, aHot;
uniform float uT, uSquirm, uCurl;
varying vec3 vN, vV;
varying float vS, vHot, vHow, vOwn;
#ifdef USE_INSTANCING
attribute vec2 aOwn;
#endif
void main() {
#ifdef USE_INSTANCING
  mat4 m = instanceMatrix; vOwn = aOwn.x; vHow = aOwn.y;
#else
  mat4 m = mat4(1.0); vOwn = 0.0; vHow = 1.0;
#endif
  vec3 p = position;
  // A swallow going down it, over and over: faster once it feeds.
  float gulp = pow(0.5 + 0.5 * sin(aS * 11.0 + uT * (3.0 + 5.0 * step(0.99, vHow)) + vOwn * 40.0), 4.0);
  p += normal * (0.012 + 0.03 * vHow) * gulp * step(aHot, 0.5);
  // Thrown, it squirms; and dead, it curls up.
  p.x += uSquirm * 0.17 * sin(aS * 6.0 - uT * 26.0) * (1.0 - 0.6 * aS);
  if (uCurl > 0.001) {
    float a = (aS - 0.5) * 5.2 * uCurl;
    float far = 1.0 / (5.2 * uCurl);
    float in1 = p.y;
    p.z = sin(a) * (far - in1);
    p.y = far - cos(a) * (far - in1);
  }
  vec4 w = modelMatrix * m * vec4(p, 1.0);
  vN = normalize(mat3(modelMatrix) * mat3(m) * normal);
  vV = cameraPosition - w.xyz;
  vS = aS; vHot = aHot;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const SKIN_FRAG = `
uniform float uT, uDull;
varying vec3 vN, vV;
varying float vS, vHot, vHow, vOwn;
void main() {
  vec3 n = normalize(vN);
  float lit = 0.5 + 0.5 * dot(n, normalize(vec3(0.4, 0.85, 0.35)));
  float rim = pow(1.0 - abs(dot(n, normalize(vV))), 2.0);
  vec3 c = mix(vec3(0.10, 0.02, 0.16), vec3(0.40, 0.13, 0.50), lit * lit);
  c += rim * vec3(0.62, 0.12, 0.62) * (0.45 + 0.55 * vHow);
  float beat = 0.55 + 0.45 * sin(uT * (2.5 + 6.0 * step(0.99, vHow)) - vS * 9.0 + vOwn * 40.0);
  vec3 hot = mix(vec3(0.72, 0.10, 0.62), vec3(1.0, 0.55, 0.92), beat) * (0.45 + 0.65 * vHow);
  c = mix(c, hot, step(0.5, vHot) * step(vHot, 1.5));
  c = mix(c, vec3(0.98, 0.93, 0.82) * (0.55 + 0.45 * lit), step(1.5, vHot));
  gl_FragColor = vec4(mix(c, vec3(0.20, 0.17, 0.19) * (0.5 + 0.7 * lit), uDull), 1.0);
}`;
const skin = () => new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uSquirm: { value: 0 }, uCurl: { value: 0 }, uDull: { value: 0 } }, vertexShader: SKIN_VERT, fragmentShader: SKIN_FRAG, side: THREE.DoubleSide });

/** The one that's thrown. */
export function lookForParasite(_: PropKind): Look {
  const mat = skin();
  const mesh = new THREE.Mesh(GRUB(), mat);
  mesh.frustumCulled = false;
  const obj = new THREE.Group();
  obj.add(mesh);
  return {
    obj,
    pose(pr, t) {
      obj.position.set(pr.x, pr.y, pr.z);
      obj.lookAt(pr.tx, pr.ty, pr.tz);
      obj.scale.setScalar(pr.r);
      Object.assign(mat.uniforms.uT, { value: t % 600 });
      mat.uniforms.uSquirm.value = pr.m;
      mat.uniforms.uCurl.value = pr.k;
      mat.uniforms.uDull.value = pr.k;
    },
  };
}

/** The threads: each a strip along `s`, laid by the shader from him to you with its flat to the eye, and what it's had going
    down it in lumps. (`aStrand`: which of his it is.) */
function threads() {
  const STEPS = 22;
  const g = new THREE.InstancedBufferGeometry();
  const at: number[] = [];
  const idx: number[] = [];
  for (let k = 0; k < 2; k++)
    for (let i = 0; i <= STEPS; i++) {
      for (const w of [-1, 1]) at.push(i / STEPS, w, k);
      const n = (k * (STEPS + 1) + i) * 2;
      if (i < STEPS) idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
    }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3));
  g.setIndex(idx);
  const from = new THREE.InstancedBufferAttribute(new Float32Array(FED * 4), 4);
  g.setAttribute('aFrom', from);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uTo: { value: new THREE.Vector3() } },
    vertexShader: `
attribute vec4 aFrom;
uniform float uT;
uniform vec3 uTo;
varying vec2 vP;
varying float vOwn, vNear;
vec3 way(float s, float k) {
  vec3 d = uTo - aFrom.xyz;
  vec3 across = normalize(vec3(d.z, 0.0, -d.x) + vec3(1e-4));
  float mid = sin(3.1416 * s);
  float o = fract(aFrom.w * 7.13) * 40.0 + k * 2.6;
  vec3 p = aFrom.xyz + d * s;
  p.y += mid * (k * 0.7 - 0.45) + mid * 0.16 * sin(s * 9.0 - uT * 3.0 + o);
  return p + across * (mid * (k * 1.1 - 0.55) + mid * 0.22 * sin(s * 7.0 + uT * 2.3 + o));
}
void main() {
  float s = position.x;
  // (Grown out to you when it starts.)
  float grown = clamp(fract(aFrom.w) * 1.02, 0.0, 1.0);
  vec3 p = way(s * grown, position.z);
  vec3 d = way(min(1.0, s * grown + 0.02), position.z) - way(max(0.0, s * grown - 0.02), position.z);
  vec3 eye = cameraPosition - p;
  vNear = smoothstep(0.8, 3.0, length(eye));
  float lump = pow(0.5 + 0.5 * sin(s * 19.0 - uT * 7.0 + position.z * 2.0 + floor(aFrom.w)), 6.0);
  float wide = (0.022 + 0.06 * lump) * (0.35 + 0.65 * sin(3.1416 * clamp(s * 0.94 + 0.05, 0.0, 1.0)));
  p += normalize(cross(d, eye)) * position.y * wide * (1.0 + 0.03 * length(eye));
  vP = vec2(lump, position.y);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`,
    fragmentShader: `
varying vec2 vP;
varying float vOwn, vNear;
void main() {
  float in1 = 1.0 - abs(vP.y);
  vec3 c = mix(vec3(0.24, 0.04, 0.34), vec3(1.0, 0.42, 0.9), vP.x * smoothstep(0.1, 0.7, in1));
  gl_FragColor = vec4(c, smoothstep(0.0, 0.45, in1) * (0.6 + 0.4 * vP.x) * vNear);
}`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false;
  return { mesh, mat, from, g };
}

const m = new THREE.Matrix4();
const p = new THREE.Vector3();
const s = new THREE.Vector3();
const q = new THREE.Quaternion();
const e = new THREE.Euler();
const UP = new THREE.Vector3(0, 1, 0);
const FORE = new THREE.Vector3(0, 0, 1);
const d = new THREE.Vector3();

export class ParasiteView {
  readonly group = new THREE.Group();
  private made: { coils: THREE.InstancedMesh; own: THREE.InstancedBufferAttribute; spawn: THREE.InstancedMesh; their: THREE.InstancedBufferAttribute; feed: ReturnType<typeof threads>; mat: THREE.ShaderMaterial; wild: THREE.ShaderMaterial } | null = null;

  update(f: Feast<Unit> | undefined, you: { x: number; y: number; z: number }, eye: THREE.Vector3, time: number) {
    const on = f?.on.length || f?.jumps.length ? f : undefined;
    this.group.visible = !!on;
    if (!on) return;
    if (!this.made) this.make();
    const { coils, own, spawn, their, feed, mat, wild } = this.made!;
    const t = time % 600;
    mat.uniforms.uT.value = wild.uniforms.uT.value = feed.mat.uniforms.uT.value = t;
    wild.uniforms.uSquirm.value = 0.8;
    const near = on.on.length > MOST ? on.on.slice().sort((a, b) => Math.hypot(a.x - eye.x, a.z - eye.z) - Math.hypot(b.x - eye.x, b.z - eye.z)).slice(0, MOST) : on.on;
    let n = 0;
    let k = 0;
    let fed = 0;
    for (const u of near) {
      const has = u.parasite;
      if (!has || u.state === 'dead') continue;
      const size = u.def.scale;
      const phase = phaseOf(has);
      // It winds itself on to him, and gets fatter: a little all the while, and a lot once it's eating.
      const grown = 0.4 + 0.6 * sm(clamp01(has.t / 0.7)) + 0.05 * clamp01(has.t / FEEDS) + (phase === 3 ? 0.12 * clamp01((has.t - FEEDS) / 12) : 0);
      const flat = u.down > 0 || u.air > 0.5;
      const y = u.y - (u.sunk ?? 0) - (flat ? 0.66 * size : 0);
      q.setFromAxisAngle(UP, u.yaw);
      // (An archer's half as wide as a man in armour, and bones are hardly any wider; and neither has a cape to get round.)
      const wide = size * (0.9 + 0.1 * grown) * (THIN[u.def.kind] ?? (/Bone|Hollow/.test(u.def.name) ? 0.82 : 1));
      coils.setMatrixAt(n, m.compose(p.set(u.x, y, u.z), q, s.set(wide, size * (0.75 + 0.25 * grown), wide)));
      own.setXY(n, (u.uid * 0.618) % 1, phase === 1 ? 0.12 : phase === 2 ? 0.55 : 1);
      n++;
      // Its young, going round and round him till there's somebody else to go to.
      if (phase > 1 && k < MOST * 3) {
        const out = clamp01((has.t - SPREADS) / 0.8);
        for (let i = 0; i < 3; i++) {
          const a = t * (1.7 + 0.2 * i) + (i / 3) * TAU + u.uid;
          const r = (0.72 + 0.12 * Math.sin(t * 2.1 + i * 2)) * size * (0.5 + 0.5 * out);
          p.set(u.x + Math.sin(a) * r, y + (1.0 + 0.42 * Math.sin(t * 1.9 + i * 2.1 + u.uid)) * size, u.z + Math.cos(a) * r);
          q.setFromEuler(e.set(0.35 * Math.cos(t * 1.9 + i * 2.1 + u.uid), a + Math.PI / 2, 0, 'YXZ'));
          spawn.setMatrixAt(k, m.compose(p, q, s.setScalar(0.3 * Math.sqrt(size) * out)));
          their.setXY(k++, (u.uid * 0.31 + i * 0.37) % 1, 0.9);
        }
      }
      if (phase === 3 && fed < FED) feed.from.setXYZW(fed++, u.x, y + 1.25 * size, u.z, (u.uid % 50) + Math.min(0.99, (has.t - FEEDS) / 0.9));
    }
    // And those on their way from one to the next: over in a hop, mouth first.
    for (const j of on.jumps.slice(-LEAPS)) {
      const at = (h: number) => [j.a.x + (j.b.x - j.a.x) * h, j.a.y + 1.1 * j.a.def.scale + (j.b.y + 1.1 * j.b.def.scale - j.a.y - 1.1 * j.a.def.scale) * h + 1.5 * 4 * h * (1 - h), j.a.z + (j.b.z - j.a.z) * h] as const;
      const h = clamp01(j.t / JUMP);
      p.set(...at(h));
      d.set(...at(h + 0.02)).sub(p).normalize();
      spawn.setMatrixAt(k, m.compose(p, q.setFromUnitVectors(FORE, d), s.setScalar(0.8)));
      their.setXY(k++, 0.5, 0.9);
    }
    coils.count = n;
    spawn.count = k;
    coils.visible = n > 0;
    spawn.visible = k > 0;
    feed.mesh.visible = fed > 0;
    feed.g.instanceCount = fed;
    feed.mat.uniforms.uTo.value.set(you.x, you.y + 1.15, you.z);
    for (const a of [coils.instanceMatrix, own, spawn.instanceMatrix, their, feed.from]) a.needsUpdate = true;
  }

  private make() {
    const several = (g: THREE.BufferGeometry, mat: THREE.Material, most: number) => {
      const own = new THREE.InstancedBufferAttribute(new Float32Array(most * 2), 2);
      g.setAttribute('aOwn', own);
      const mesh = new THREE.InstancedMesh(g, mat, most);
      mesh.frustumCulled = false;
      this.group.add(mesh);
      return { mesh, own };
    };
    const mat = skin();
    const wild = skin();
    const a = several(COIL(), mat, MOST);
    const b = several(GRUB(), wild, MOST * 3 + LEAPS);
    const feed = threads();
    this.group.add(feed.mesh);
    this.made = { coils: a.mesh, own: a.own, spawn: b.mesh, their: b.own, feed, mat, wild };
  }
}
