/* What the Commonwood's special move is made of: a tree that lives three hundred years while you watch and then comes down, and
   what grows where it lay. (What each number means is in cutaway.ts, beside the names. The tree's shader writes the screen's
   own colours, as the Elderwood's does.) */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from './art';
import { leafGeo } from './commonwood';
import { ground, type PropKind } from './cutaway';
import { NOISE } from './noise';
import type { Look } from './props2';
import { chance, screen } from './props7';

export const lookForWood = (kind: PropKind): Look | null => (kind === 'greatwood' ? greatwood() : kind === 'undergrowth' ? undergrowth() : null);

const TAU = Math.PI * 2;
/** How far up it's cut through, and how thick it is there, for each metre of its height. */
export const CUT = 0.03;
export const GIRTH = 0.06;

type V = [number, number, number];
/** A place on a limb: where, and how thick it is there. */
type Knot = [number, number, number, number];
/** Which piece a corner belongs to: bark, leaves, or the cut face of it. */
const [BARK, LEAF, FACE] = [0, 1, 2];

/** Everything there is to say of each corner: where; the middle of what it's on (it swells out from there); which way it
 *  faces; and when it grows, what it is, a number of its own, and (bark) how far round and along. */
class Build {
  pos: number[] = [];
  axis: number[] = [];
  nor: number[] = [];
  say: number[] = [];
  skin: number[] = [];
  put(p: V, c: V, n: V, when: number, kind: number, one: number, u = 0, v = 0) {
    this.pos.push(...p);
    this.axis.push(...c);
    this.nor.push(...n);
    this.say.push(when, kind, one);
    this.skin.push(u, v);
  }
  /** A limb along these knots, grown between two times. `flare`: how far its ribs stand out at each knot. */
  limb(pts: Knot[], t0: number, t1: number, sides: number, seed: number, flare: (j: number) => number = () => 0.1) {
    const [d, u, v] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const ring = (j: number, i: number): { p: V; n: V } => {
      const [x, y, z, w] = pts[j];
      const a = pts[Math.max(0, j - 1)];
      const b = pts[Math.min(pts.length - 1, j + 1)];
      d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      u.set(0, 0, 1).cross(d);
      if (u.lengthSq() < 0.01) u.set(1, 0, 0);
      u.normalize();
      v.copy(d).cross(u);
      const q = (i / sides) * TAU;
      const f = flare(j);
      const k = w * (1 + f * (0.6 * Math.cos(q * 5 + seed) + 0.4 * Math.cos(q * 3 + seed * 2 + 1)));
      const n: V = [u.x * Math.cos(q) + v.x * Math.sin(q), u.y * Math.cos(q) + v.y * Math.sin(q), u.z * Math.cos(q) + v.z * Math.sin(q)];
      return { p: [x + n[0] * k, y + n[1] * k, z + n[2] * k], n };
    };
    let along = 0;
    for (let j = 0; j < pts.length - 1; j++) {
      const c0 = pts[j].slice(0, 3) as V;
      const c1 = pts[j + 1].slice(0, 3) as V;
      const [w0, w1] = [j, j + 1].map((k) => t0 + ((t1 - t0) * k) / (pts.length - 1));
      const next = along + Math.hypot(c1[0] - c0[0], c1[1] - c0[1], c1[2] - c0[2]);
      for (let i = 0; i < sides; i++) {
        const [a, b, c, e] = [ring(j, i), ring(j, i + 1), ring(j + 1, i), ring(j + 1, i + 1)];
        const [u0, u1] = [i / sides, (i + 1) / sides];
        const o = chance(seed * 7 + j, 3);
        this.put(a.p, c0, a.n, w0, BARK, o, u0, along); this.put(b.p, c0, b.n, w0, BARK, o, u1, along); this.put(c.p, c1, c.n, w1, BARK, o, u0, next);
        this.put(b.p, c0, b.n, w0, BARK, o, u1, along); this.put(e.p, c1, e.n, w1, BARK, o, u1, next); this.put(c.p, c1, c.n, w1, BARK, o, u0, next);
      }
      along = next;
    }
    return ring;
  }
  /** Its cut face, at one knot of a limb: `up` 1 or -1. (`skin`: from the middle of it, out to 1.) */
  face(ring: (i: number) => V, mid: V, sides: number, up: number) {
    for (let i = 0; i < sides; i++) {
      const [a, b] = [ring(i), ring(i + 1)];
      const put = (p: V, q: number, r: number) => this.put(p, mid, [0, up, 0], 0, FACE, 0, Math.cos(q) * r, Math.sin(q) * r);
      const [q0, q1] = [(i / sides) * TAU, ((i + 1) / sides) * TAU];
      put(mid, 0, 0); put(a, q0, 1); put(b, q1, 1);
    }
  }
  /** A clump of leaves round `c`: knobbly, and single leaves out past the edge of it. */
  clump(c: V, R: number, when: number, seed: number, crown: V) {
    const ball = new THREE.IcosahedronGeometry(1, 2).getAttribute('position');
    const n = new THREE.Vector3();
    const facing = (x: number, y: number, z: number): V => {
      // (Lit as one great head of leaves as much as clump by clump.)
      n.set(c[0] + x * R - crown[0], (c[1] + y * R - crown[1]) * 0.8, c[2] + z * R - crown[2]).normalize().multiplyScalar(0.75).add({ x, y, z } as THREE.Vector3).normalize();
      return [n.x, n.y, n.z];
    };
    for (let i = 0; i < ball.count; i++) {
      const [x, y, z] = [ball.getX(i), ball.getY(i), ball.getZ(i)];
      const k = R * (0.82 + 0.34 * chance(Math.round(x * 90) + Math.round(y * 90) * 3 + Math.round(z * 90) * 7 + seed, 7));
      this.put([c[0] + x * k, c[1] + y * k * 0.72, c[2] + z * k], c, facing(x, y, z), when, LEAF, chance(Math.floor(i / 3) + seed * 400, 8), x * 3 + seed, y * 3 + z * 2);
    }
    const [q, d, w] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (let i = 0; i < 40; i++) {
      const s = seed * 50 + i;
      const a = chance(s, 9) * TAU;
      const h = chance(s, 10) * 1.8 - 0.8;
      const e = Math.sqrt(Math.max(0, 1 - h * h));
      q.set(Math.sin(a) * e, h * 0.72, Math.cos(a) * e).multiplyScalar(R * (1 + 0.2 * chance(s, 11)));
      d.set(chance(s, 12) - 0.5, chance(s, 13) - 0.7, chance(s, 14) - 0.5).normalize().multiplyScalar(0.019);
      w.copy(d).cross(q).normalize().multiplyScalar(0.0075);
      const o = 0.45 + 0.55 * chance(s, 15);
      const f = facing(Math.sin(a) * e, h, Math.cos(a) * e);
      const at = (k: number, side: number): V => [c[0] + q.x + d.x * k + w.x * side, c[1] + q.y + d.y * k + w.y * side, c[2] + q.z + d.z * k + w.z * side];
      for (const side of [1, -1]) for (const [k, z] of [[0, 0], [0.5, side], [1, 0]]) this.put(at(k, z), c, f, when, LEAF, o, 0, 0);
    }
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('aAxis', new THREE.Float32BufferAttribute(this.axis, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('aSay', new THREE.Float32BufferAttribute(this.say, 3));
    g.setAttribute('aSkin', new THREE.Float32BufferAttribute(this.skin, 2));
    return g;
  }
}

const SIDES = 22;
/** The trunk, foot to tip (a unit tall). The second of these is where it's cut through. */
const FOOT: Knot[] = [[0, -0.05, 0, 0.1], [0, 0, 0, 0.088], [0, 0.012, 0, 0.074], [0, CUT, 0, GIRTH]];
const TRUNK: Knot[] = [[0, CUT, 0, GIRTH], [0.001, 0.06, 0, 0.054], [0.003, 0.13, 0.001, 0.049], [0.004, 0.22, 0.003, 0.0455], [0.001, 0.32, 0.004, 0.042], [-0.004, 0.42, 0.001, 0.038], [-0.004, 0.52, -0.004, 0.032], [0.002, 0.63, -0.003, 0.024], [0.004, 0.75, 0.002, 0.014], [0, 0.88, 0, 0.004]];
let GROWN: [THREE.BufferGeometry, THREE.BufferGeometry] | null = null;
/** What's left stood when it's cut, and what comes down. */
function grown(): [THREE.BufferGeometry, THREE.BufferGeometry] {
  const foot = new Build();
  const f = foot.limb(FOOT, 0, 0.02, SIDES, 0, (j) => 0.16 - 0.03 * j);
  foot.face((i) => f(3, i).p, [0, CUT, 0], SIDES, 1);
  // (Its roots, along the top of the ground.)
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + 0.3 * chance(i, 21);
    const long = 0.17 + 0.12 * chance(i, 22);
    const at = (k: number, y: number, w: number): Knot => [Math.sin(a + 0.5 * k * (chance(i, 23) - 0.5)) * (0.05 + long * k), y, Math.cos(a + 0.5 * k * (chance(i, 23) - 0.5)) * (0.05 + long * k), w];
    foot.limb([at(-0.12, 0.012, 0.016), at(0.18, 0.006, 0.02), at(0.45, 0.001, 0.016), at(0.75, -0.004, 0.011), at(1, -0.016, 0.004)], 0.1, 0.6, 7, i + 40, () => 0.12);
  }
  const top = new Build();
  const r = top.limb(TRUNK, 0, 0.5, SIDES, 0, (j) => (j < 2 ? 0.07 : 0.1));
  top.face((i) => r(0, i).p, [0, CUT, 0], SIDES, -1);
  const crown: V = [0, 0.7, 0];
  const heads: [V, number, number][] = [[[0, 0.9, 0], 0.085, 0.95], [[0.04, 0.8, -0.03], 0.1, 0.9]];
  for (let b = 0; b < 13; b++) {
    // (High up, all of them: there's room to walk about under it.)
    const a = b * 2.4 + 0.4 * chance(b, 1);
    const y = 0.43 + 0.031 * b;
    const out = 0.27 * (1 - 0.52 * (b / 12) ** 1.4) * (0.85 + 0.3 * chance(b, 2));
    const p = (k: number, h: number, w: number, off = 0): Knot => [Math.sin(a + off + (k - 0.1) * 0.5) * out * k, y + h, Math.cos(a + off + (k - 0.1) * 0.5) * out * k, w * (1 - 0.35 * (b / 12))];
    const t0 = 0.3 + b * 0.03;
    top.limb([p(0, -0.01, 0.021), p(0.32, 0.035, 0.0165), p(0.66, 0.062, 0.011), p(1, 0.115, 0.004)], t0, t0 + 0.26, 7, b + 1);
    for (const [s, k] of [[-1, 0.42], [1, 0.62]] as const) {
      const from = p(k, 0.043, 0);
      const to = p(k + 0.36, 0.09 + 0.03 * chance(b, 4), 0, s * 0.62);
      top.limb([[from[0], from[1], from[2], 0.009], [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 - 0.008, (from[2] + to[2]) / 2, 0.006], [to[0], to[1], to[2], 0.002]], t0 + 0.14, t0 + 0.32, 5, b * 3 + s + 60);
      heads.push([[to[0], to[1] + 0.012, to[2]], 0.062 + 0.02 * chance(b * 2 + s, 5), t0 + 0.24]);
    }
    const e = p(1, 0.125, 0);
    heads.push([[e[0], e[1], e[2]], 0.075 + 0.02 * chance(b, 6), t0 + 0.2]);
    if (b % 2) heads.push([[e[0] * 0.55, e[1] + 0.02, e[2] * 0.55], 0.08, t0 + 0.2]);
  }
  heads.forEach(([c, R, when], i) => top.clump(c, R, Math.min(0.9, when), i, crown));
  return [foot.geo(), top.geo()];
}

const q1 = new THREE.Quaternion();
const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
function greatwood(): Look {
  const mat = new THREE.ShaderMaterial({
    fog: false,
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: { uC: { value: new THREE.Color() }, uA: { value: 1 }, uT: { value: 0 }, uGrow: { value: 0 }, uWide: { value: 1 }, uYear: { value: 0 }, uGone: { value: 0 }, uCut: { value: 0 }, uMoss: { value: 0 }, uBend: { value: new THREE.Vector3() }, uFloor: { value: -1e4 }, uSun: { value: new THREE.Vector3(0.35, 0.8, 0.45).normalize() } },
    vertexShader: `
attribute vec3 aAxis, aSay;
attribute vec2 aSkin;
uniform float uGrow, uWide, uYear, uGone, uT, uFloor;
uniform vec3 uBend;
varying vec3 vW, vN, vP;
varying vec3 vSay;
varying vec2 vSkin;
varying float vTurn;
void main() {
  vSay = aSay; vSkin = aSkin; vP = position;
  bool leaf = aSay.y > 0.5 && aSay.y < 1.5;
  float w = clamp((uGrow - aSay.x) * (leaf ? 5.0 : 7.0), 0.0, 1.0);
  // Every clump's a little before or behind the year.
  float lag = fract(aAxis.x * 37.0 + aAxis.z * 23.0 + aAxis.y * 11.0);
  vTurn = uYear - 0.09 * lag;
  if (leaf) {
    float f = fract(vTurn);
    w *= smoothstep(0.0, 0.14, f) * (1.0 - smoothstep(0.78, 0.9, f));
    w *= 1.0 - smoothstep(0.0, 0.3, uGone * 1.3 - lag);
    w *= 1.0 + 0.25 * sin(w * 3.14159);
  } else if (aSay.y < 0.5) w *= uWide;
  vec3 p = mix(aAxis, position, aSay.y > 1.5 ? uWide : w);
  float loose = max(0.0, p.y - 0.25);
  p += uBend * loose * loose * (leaf ? 1.5 : 1.0);
  if (leaf) p.xz += 0.004 * vec2(sin(uT * 2.2 + p.y * 14.0 + p.x * 9.0), cos(uT * 1.9 + p.x * 12.0));
  vec4 q = modelMatrix * vec4(p, 1.0);
  // (Down, it lies on the ground, not through it.)
  if (aSay.x > 0.25) q.y = max(q.y, uFloor + (leaf ? 1.6 : 0.5) * aSay.z);
  vW = q.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * q;
}`,
    fragmentShader: `
varying vec3 vW, vN, vP;
varying vec3 vSay;
varying vec2 vSkin;
varying float vTurn;
uniform vec3 uC, uSun;
uniform float uA, uT, uCut, uMoss, uWide;
${NOISE}
void main() {
  vec3 n = normalize(vN);
  vec3 f = normalize(cross(dFdx(vW), dFdy(vW)));
  vec3 see = normalize(cameraPosition - vW);
  if (dot(f, see) < 0.0) f = -f;
  vec3 col;
  vec3 glow = vec3(0.62, 0.92, 0.3);
  if (vSay.y > 1.5) {
    // Every year it lived.
    float r = length(vSkin);
    float a = atan(vSkin.y, vSkin.x);
    float stray = 0.035 * noise(vec2(a * 1.9 + 7.0, r * 5.0), 4096.0) + 0.02 * sin(a * 3.0 + 1.0) * r;
    float y = (r + stray) * 46.0;
    float line = smoothstep(0.35, 0.95, fract(y)) * (0.55 + 0.45 * hash(vec2(floor(y), 3.0)));
    float rays = 0.88 + 0.12 * noise(vec2(a * 34.0, r * 3.0), 4096.0);
    float day = 0.62 + 0.45 * max(0.0, dot(n, uSun));
    col = mix(vec3(0.34, 0.17, 0.08), vec3(0.8, 0.56, 0.33), smoothstep(0.05, 0.85, r)) * rays * (1.0 - 0.45 * line) * day;
    if (r > 0.94) col = vec3(0.2, 0.12, 0.08);
    // (Lit, year after year, from the middle out.)
    float ran = uCut * 1.25;
    float here = smoothstep(0.5, 0.95, fract(y)) * step(0.45, hash(vec2(floor(y), 9.0))) * smoothstep(ran, ran - 0.12, r) * step(r, 0.94);
    col += glow * here * 0.6 + glow * 0.9 * smoothstep(0.05, 0.0, abs(r - ran)) * step(uCut, 0.99);
  } else if (vSay.y > 0.5) {
    float y = fract(vTurn);
    float o = vSay.z;
    n = normalize(n + 0.55 * f);
    float day = 0.46 + 0.6 * max(0.0, dot(n, uSun)) + 0.14 * n.y;
    // (Leaf on leaf, rather than one skin.)
    vec2 lie = vSkin * 5.0 + vP.xz * 24.0;
    vec2 cell = floor(lie);
    float h = hash(cell + 5.0);
    float turn = h * 6.28;
    vec2 at = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * (fract(lie) - 0.5);
    float blade = 1.0 - smoothstep(0.3, 0.42, abs(at.x) * 1.9 + abs(at.y) * 0.75);
    float dapple = mix(0.12 + 0.35 * noise(lie * 0.4, 4096.0), 0.45 + 0.55 * h - 0.12 * step(abs(at.x), 0.03), blade);
    // (From far off they're too small to be told apart.)
    dapple = mix(dapple, 0.45 + 0.25 * noise(lie * 0.3, 4096.0), smoothstep(0.25, 0.7, fwidth(lie.x) + fwidth(lie.y)));
    float k = clamp(o * 0.4 + dapple * 0.7, 0.0, 1.0);
    vec3 pink = mix(vec3(0.93, 0.5, 0.64), vec3(1.0, 0.9, 0.93), k);
    vec3 green = mix(vec3(0.1, 0.31, 0.11), vec3(0.5, 0.74, 0.24), k);
    vec3 gold = mix(vec3(0.8, 0.3, 0.08), vec3(1.0, 0.78, 0.26), k);
    col = mix(pink, green, smoothstep(0.24, 0.38, y - 0.06 * o));
    col = mix(col, gold, smoothstep(0.56, 0.7, y - 0.08 * o));
    col *= day * (0.72 + 0.42 * dapple);
    col += 0.1 * vec3(0.7, 0.8, 0.2) * pow(max(0.0, dot(-see, uSun)), 2.0);
  } else {
    float round = vSkin.x * 26.0;
    float ridge = noise(vec2(round, vSkin.y * 34.0 + vSay.z * 9.0), 26.0);
    float fine = noise(vec2(round * 3.0, vSkin.y * 90.0), 78.0);
    // (Deep between the ridges, and catching the light along one side of them.)
    float deep = smoothstep(0.22, 0.62, ridge);
    n = normalize(n + 0.25 * f);
    float day = 0.4 + 0.62 * max(0.0, dot(n, uSun)) + 0.12 * n.y;
    col = mix(vec3(0.17, 0.1, 0.065), mix(vec3(0.43, 0.29, 0.18), vec3(0.62, 0.46, 0.3), fine), deep) * day;
    // Its cut, alight.
    float near = abs(vP.y - ${CUT.toFixed(3)});
    if (vSay.x < 0.06) col += glow * (smoothstep(0.004, 0.0, near) * 1.4 + 0.5 * smoothstep(0.02, 0.0, near)) * smoothstep(0.0, 0.15, uCut) * (1.0 - smoothstep(0.35, 0.9, uCut));
    // And what comes up over it, once it's down: moss, and flowers in the moss.
    float over = noise(vec2(vSkin.x * 5.0, vSkin.y * 30.0 + vSay.z * 7.0) + 11.0, 4096.0) * 0.6 + noise(vec2(vSkin.x * 22.0, vSkin.y * 130.0), 4096.0) * 0.3;
    float moss = smoothstep(over, over + 0.2, uMoss * 1.25 - 0.25 * (1.0 - n.y));
    float tuft = noise(vec2(vSkin.x * 70.0, vSkin.y * 330.0), 4096.0) * 0.6 + 0.4 * noise(vec2(vSkin.x * 20.0, vSkin.y * 90.0), 4096.0);
    vec3 green = mix(vec3(0.16, 0.36, 0.1), vec3(0.55, 0.76, 0.26), tuft) * (0.55 + 0.6 * max(0.0, dot(n, uSun)));
    vec2 lie = vec2(vSkin.x * 26.0, vSkin.y * 90.0);
    vec2 cell = floor(lie);
    vec2 in3 = fract(lie) - 0.5 - 0.5 * (vec2(hash(cell), hash(cell + 9.0)) - 0.5);
    float bud = smoothstep(0.17, 0.12, length(in3)) * step(0.72, hash(cell + 4.0)) * smoothstep(0.6, 1.0, uMoss);
    green = mix(green, vec3(1.0, 0.82, 0.88), bud);
    col = mix(col, green, moss);
  }
  gl_FragColor = vec4(min(col * uC, vec3(1.0)), uA);
}`,
  });
  const g = new THREE.Group();
  const [foot, top] = (GROWN ??= grown());
  const stump = new THREE.Mesh(foot, mat);
  const tree = new THREE.Mesh(top, mat);
  stump.frustumCulled = tree.frustumCulled = false;
  g.add(stump, tree);
  let [was, then, bend] = [0, 0, 0];
  return {
    obj: g,
    pose(pr, t) {
      g.visible = pr.a > 0.01;
      const u = mat.uniforms;
      screen(u.uC, pr.color);
      u.uA.value = pr.a;
      u.uT.value = t;
      u.uGrow.value = pr.h * 1.12;
      u.uYear.value = pr.m;
      u.uWide.value = pr.nx;
      u.uCut.value = pr.ny;
      u.uGone.value = pr.nz;
      u.uMoss.value = pr.ty;
      // How it comes down: over the edge of its own stump, and off it.
      v1.set(pr.tx - pr.x, 0, pr.tz - pr.z);
      if (v1.lengthSq() < 0.01) v1.set(0, 0, 1);
      v1.normalize();
      const a = pr.k;
      const dt = t - then;
      const pace = dt > 0 && dt < 0.2 ? (a - was) / dt : 0;
      bend += (pace - bend) * Math.min(1, Math.max(0, dt) * 14);
      [was, then] = [a, t];
      // (The head of it hangs back as it goes. In its own room, not the world's: it's turned about nothing else.)
      u.uBend.value.copy(v1).multiplyScalar(-0.16 * Math.min(1.2, Math.max(-1.2, bend)));
      const R = GIRTH * pr.r * pr.nx;
      stump.position.set(pr.x, pr.y, pr.z);
      stump.scale.setScalar(pr.r);
      const off = Math.min(1, Math.max(0, (a - 1.05) / 0.45));
      const slid = off * off * (3 - 2 * off);
      v2.copy(v1).multiplyScalar(R * (1 - Math.cos(a)) + 0.085 * pr.r * slid);
      v2.y = (CUT * pr.r + R * Math.sin(a)) * (1 - slid) + R * 0.82 * slid;
      v2.add(stump.position);
      q1.setFromAxisAngle(axis.set(v1.z, 0, -v1.x), a);
      tree.quaternion.copy(q1);
      tree.scale.setScalar(pr.r);
      tree.position.copy(v2).sub(v1.set(0, CUT * pr.r, 0).applyQuaternion(q1));
      u.uFloor.value = a > 0.9 ? pr.tz === undefined ? -1e4 : ground(pr.tx, pr.tz) + 0.1 : -1e4;
    },
  };
}
const axis = new THREE.Vector3();
/** What's left of the one it was all cut from (see Elderhay, in places.ts), three hundred years gone over with moss. */
export function oldStump(x: number, y: number, z: number): THREE.Object3D {
  const l = greatwood();
  const [stump, tree] = l.obj.children as THREE.Mesh[];
  tree.visible = false;
  const u = (stump.material as THREE.ShaderMaterial).uniforms;
  u.uGrow.value = 1.12;
  u.uMoss.value = 0.42;
  stump.position.set(x, y, z);
  stump.scale.set(80, 150, 80);
  return l.obj;
}

// ---------------------------------------------------------------------------------------------------------------------

const [FERNS, SHOOTS] = [170, 80];
const fern = () => {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.4 * chance(i, 31);
    parts.push(leafGeo(0.55 + 0.25 * chance(i, 32), 0.085, ['#3c7430', '#548f3a', '#2f6330'][i % 3], '#28502a').rotateX(0.75 + 0.35 * chance(i, 33)).rotateY(a));
  }
  return mergeGeometries(parts)!;
};
/** A young tree of the same kind, knee high: a stem, a few leaves, a blossom. */
const shoot = () => {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) parts.push(leafGeo(0.36, 0.1, i % 2 ? '#5f9a3e' : '#4a8138', '#5a4028').rotateX(1.05).rotateY(i * 2.4).translate(0, 0.35 + 0.16 * i, 0));
  parts.push(leafGeo(1.15, 0.022, '#6b4a2c', '#6b4a2c'), leafGeo(1.15, 0.022, '#6b4a2c', '#6b4a2c').rotateY(Math.PI / 2));
  for (let i = 0; i < 5; i++) parts.push(leafGeo(0.17, 0.075, '#ffd0dc', '#f59ab4').rotateX(0.95).rotateY((i / 5) * TAU).translate(0, 1.08, -0.15));
  return mergeGeometries(parts)!;
};
/** Ferns and young trees all along where it lay, thickest where its head came down. */
function undergrowth(): Look {
  const g = new THREE.Group();
  const mat = paint('#ffffff', { vertexColors: true, side: THREE.DoubleSide, shininess: 8 });
  const [ferns, shoots] = [new THREE.InstancedMesh(fern(), mat, FERNS), new THREE.InstancedMesh(shoot(), mat, SHOOTS)];
  for (const m of [ferns, shoots]) {
    m.frustumCulled = false;
    g.add(m);
  }
  const N = FERNS + SHOOTS;
  const spot = new Float32Array(N * 4);
  const at = new THREE.Object3D();
  let [laid, had] = ['', -1];
  return {
    obj: g,
    pose(pr) {
      const key = `${pr.x.toFixed(1)},${pr.z.toFixed(1)},${pr.tx.toFixed(1)},${pr.tz.toFixed(1)}`;
      const [dx, dz] = [pr.tx - pr.x, pr.tz - pr.z];
      const long = Math.hypot(dx, dz) || 1;
      if (key !== laid) {
        [laid, had] = [key, -1];
        for (let i = 0; i < N; i++) {
          const head = chance(i, 41) < 0.5;
          const a = chance(i, 42) * TAU;
          const r = Math.sqrt(chance(i, 43)) * pr.r * 2.1;
          const k = chance(i, 44);
          const e = (chance(i, 45) - 0.5) * 2 * pr.r;
          const x = head ? pr.tx + Math.sin(a) * r : pr.x + dx * k + (dz / long) * e;
          const z = head ? pr.tz + Math.cos(a) * r : pr.z + dz * k - (dx / long) * e;
          spot.set([x, ground(x, z), z, head ? 0.75 + (0.25 * r) / (pr.r * 2.1) : 0.7 * k], i * 4);
        }
      }
      // (Up: from the foot of it to the head. It only wants working out while something's growing.)
      if (Math.abs(had - pr.h) < 1e-4) return;
      had = pr.h;
      for (let i = 0; i < N; i++) {
        const k = Math.min(1, Math.max(0, pr.h * 1.35 - spot[i * 4 + 3]) / 0.35);
        const s = k <= 0 ? 0 : (0.8 + 0.7 * chance(i, 46)) * k * (1 + 0.5 * Math.sin(k * Math.PI));
        at.position.set(spot[i * 4], spot[i * 4 + 1] - 0.03, spot[i * 4 + 2]);
        at.rotation.set((chance(i, 47) - 0.5) * 0.3, chance(i, 48) * TAU, (chance(i, 49) - 0.5) * 0.3);
        at.scale.setScalar(s);
        at.updateMatrix();
        if (i < FERNS) ferns.setMatrixAt(i, at.matrix);
        else shoots.setMatrixAt(i - FERNS, at.matrix);
      }
      ferns.instanceMatrix.needsUpdate = shoots.instanceMatrix.needsUpdate = true;
    },
  };
}
