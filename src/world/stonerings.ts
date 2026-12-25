/* What Mind the Step leaves in the ground (see `tiersAt` in arena.ts, which lets it down): ten rings of stone steps, one
   inside the other, laid on what was dug, and there till the fight's over. Each lies as the ground under it lies, so what's
   stood on is what's seen, to half a step; wherever the ground wouldn't go (by a camp, or a crag), there's no stone either.
   Where none of it would, the rings are only drawn on it. One drawing each, and only so many of them. */
import * as THREE from 'three';
import type { Arena, Crater } from './arena';
import { paint } from './art';
import { NOISE } from './noise';
import { MS, ringWide, STEPS, sunkAt } from './stairfall';

const MANY = 4;
/** Round each ring; and the rows across them all: the lip, and for each ring its riser and its tread. */
const ROUND = 72;
const ROWS = 2 + STEPS * 4;
const N = ROWS * (ROUND + 1);
const TAU = Math.PI * 2;
/** How broad the lip round the outside of it is, in rings. */
const LIP = 0.62;
/** How far under where it's stood on the bare ground's drawn, where there are steps over it: or it'd come up through them. */
export const UNDER = 0.3;

type High = (x: number, z: number) => number;
/** How high the ground's drawn: read off the corners of its own triangles. */
export function drawnAt(grid: NonNullable<Arena['grid']>, corner: (n: number) => number, x: number, z: number): number {
  const u = Math.min(grid.cols - 1e-3, Math.max(0, (x - grid.x0) / grid.cell));
  const v = Math.min(grid.rows - 1e-3, Math.max(0, (z - grid.z0) / grid.cell));
  const [i, j] = [Math.floor(u), Math.floor(v)];
  const [a, b] = [u - i, v - j];
  const n = j * (grid.cols + 1) + i;
  const [right, down] = [corner(n + 1), corner(n + grid.cols + 1)];
  if (a + b < 1) return corner(n) * (1 - a - b) + right * a + down * b;
  return corner(n + grid.cols + 2) * (a + b - 1) + right * (1 - b) + down * (1 - a);
}

let shape: { index: THREE.BufferAttribute; at: THREE.BufferAttribute } | null = null;
/** What's the same for them all: which row, and which way round. */
function shared() {
  if (shape) return shape;
  const at = new Float32Array(N * 4); // the ring; 0 a tread, 1 a riser, 2 the lip; how far across it; round
  const idx = new Uint16Array(((ROWS / 2) * ROUND) * 6);
  let k = 0;
  for (let row = 0; row < ROWS; row++) {
    const j = row < 2 ? 0 : Math.floor((row - 2) / 4);
    const kind = row < 2 ? 2 : (row - 2) % 4 < 2 ? 1 : 0;
    for (let i = 0; i <= ROUND; i++) {
      const n = row * (ROUND + 1) + i;
      at.set([j, kind, row % 2, (i / ROUND) * TAU], n * 4);
      if (row % 2 || i === ROUND) continue;
      const m = n + ROUND + 1;
      idx.set([n, n + 1, m, n + 1, m + 1, m], k);
      k += 6;
    }
  }
  return (shape = { index: new THREE.BufferAttribute(idx, 1), at: new THREE.BufferAttribute(at, 4) });
}

/** Pale stone, cut and laid: each ring so many blocks, worn at the edge you'd tread on, dark in the joints and at the foot of
    each riser; and a line of light along every edge of it while it's new. */
function stone(own: { uGlow: { value: number } }) {
  const m = paint('#d9ccb2', { shininess: 24, specular: '#3a352a', polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const plain = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    plain.call(m, shader, renderer);
    Object.assign(shader.uniforms, own);
    shader.vertexShader = 'attribute vec4 aAt;\nattribute float aOn;\nvarying vec4 vAt4;\nvarying float vOn;\nvarying vec2 vFlat;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt4 = aAt;\nvOn = aOn;\nvFlat = position.xz;');
    shader.fragmentShader = `varying vec4 vAt4;
varying float vOn;
varying vec2 vFlat;
uniform float uGlow;
${NOISE}
${shader.fragmentShader
  .replace(
    '#include <color_fragment>',
    `#include <color_fragment>
float rgRing = floor(vAt4.x + 0.5), rgKind = floor(vAt4.y + 0.5), rgIn = vAt4.z;
float rgEdge = 0.0;
if (vOn < 0.5) discard;
float rgGrain = noise(vFlat * 5.0 + 900.0, 4096.0) * 0.6 + noise(vFlat * 19.0 + 900.0, 4096.0) * 0.4;
if (vOn > 1.5) {
  // Only drawn: a line for each edge of it.
  rgEdge = rgKind > 1.5 ? step(0.72, rgIn) : step(0.93, rgIn) * step(rgRing, 8.5);
  if (rgKind > 0.5 && rgKind < 1.5 || rgEdge < 0.5) discard;
  diffuseColor.rgb = mix(vec3(0.62, 0.52, 0.33), vec3(0.9, 0.82, 0.62), rgGrain);
} else {
  float rgMany = max(1.0, floor((10.0 - rgRing) * 4.6));
  float rgRound = vAt4.w * 0.15915494 * rgMany + rgRing * 0.37;
  float rgStone = hash(vec2(floor(rgRound) + 3.0, rgRing + 11.0));
  float rgWide = 0.018 * rgMany / (10.5 - rgRing);
  float rgJoint = rgRing > 8.5 ? 0.0 : 1.0 - smoothstep(rgWide * 0.5, rgWide, min(fract(rgRound), 1.0 - fract(rgRound)));
  vec3 rgCol = mix(vec3(0.60, 0.53, 0.42), vec3(0.86, 0.79, 0.65), 0.25 + 0.75 * rgStone) * (0.86 + 0.24 * rgGrain);
  if (rgKind > 0.5 && rgKind < 1.5) {
    rgCol *= mix(0.86, 0.5, rgIn);
    rgEdge = 1.0 - smoothstep(0.0, 0.3, rgIn);
  } else {
    // (In the shade of the step above; and pale along its own edge.)
    rgCol *= mix(0.62, 1.0, smoothstep(0.0, 0.34, rgIn));
    rgCol = mix(rgCol, vec3(0.97, 0.91, 0.78), smoothstep(0.86, 0.93, rgIn) * step(rgRing, 8.5) * 0.75);
    rgEdge = smoothstep(0.88, 1.0, rgIn);
  }
  diffuseColor.rgb = mix(rgCol, vec3(0.16, 0.13, 0.11), rgJoint * 0.8);
}`,
  )
  .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.72, 0.28) * rgEdge * uGlow * 1.5 + vec3(1.0, 0.6, 0.2) * uGlow * uGlow * 0.12;')}`;
  };
  m.customProgramCacheKey = () => 'legendstale-stonerings';
  return m;
}

/** One lot of them. */
class Rings {
  readonly mesh: THREE.Mesh;
  x = 0;
  z = 0;
  r = 0;
  flat = false;
  /** Seconds since it came. */
  age = 1e9;
  private own = { uGlow: { value: 0 } };
  private from = new Float32Array(N);
  private to = new Float32Array(N);
  private pos = new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage);
  private nor = new THREE.BufferAttribute(new Float32Array(N * 3), 3);
  private on = new THREE.BufferAttribute(new Float32Array(N), 1).setUsage(THREE.DynamicDrawUsage);

  constructor() {
    const { index, at } = shared();
    const g = new THREE.BufferGeometry();
    g.setIndex(index);
    g.setAttribute('position', this.pos);
    g.setAttribute('normal', this.nor);
    g.setAttribute('aAt', at);
    g.setAttribute('aOn', this.on);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 12);
    this.mesh = new THREE.Mesh(g, stone(this.own));
    this.mesh.receiveShadow = true;
    this.mesh.visible = false;
  }

  /** Laid about there; going down from where the ground was to where it is. */
  lay(d: Crater, was: High, now: High) {
    Object.assign(this, { x: d.x, z: d.z, r: d.r, flat: !!d.flat, age: 0 });
    const w = ringWide(d.r);
    const P = this.pos.array as Float32Array;
    const O = this.on.array as Float32Array;
    const middle = now(d.x, d.z);
    const deep = was(d.x, d.z) - middle;
    for (let i = 0; i <= ROUND; i++) {
      const a = (i / ROUND) * TAU;
      const [sx, cz] = [Math.sin(a), Math.cos(a)];
      const at = (h: High, out: number) => h(d.x + sx * out, d.z + cz * out);
      const put = (row: number, out: number, from: number, to: number, on: boolean) => {
        const n = row * (ROUND + 1) + i;
        P[n * 3] = d.x + sx * out;
        P[n * 3 + 2] = d.z + cz * out;
        this.from[n] = from;
        this.to[n] = to;
        O[n] = on ? (this.flat ? 2 : 1) : 0;
        const up = row >= 2 && (row - 2) % 4 < 2 ? 0 : 1;
        this.nor.setXYZ(n, up ? 0 : -sx, up, up ? 0 : -cz);
      };
      const [lip0, lip1] = [at(was, d.r + LIP * w) + 0.02, at(was, d.r) + 0.07];
      let [f, t, on] = [lip1, lip1, true];
      for (let j = 0; j < STEPS; j++) {
        const out = d.r - w * j;
        const mid = j === STEPS - 1 ? 0 : out - w * 0.5;
        const from = at(was, mid) + 0.05;
        const to = this.flat ? from : at(now, mid) + 0.02;
        const here = this.flat || from - to > (0.3 * deep * (j + 1)) / STEPS;
        if (!j) {
          put(0, d.r + LIP * w, lip0, lip0, here);
          put(1, d.r, lip1, lip1, here);
        }
        put(2 + j * 4, out, f, t, on && here);
        put(3 + j * 4, out, from, to, on && here);
        put(4 + j * 4, out, from, to, here);
        put(5 + j * 4, out - w, from, to, here);
        [f, t, on] = [from, to, here];
      }
    }
    this.on.needsUpdate = this.nor.needsUpdate = true;
    this.mesh.geometry.boundingSphere!.set(new THREE.Vector3(d.x, middle + deep * 0.5, d.z), d.r + w + 3);
    this.mesh.visible = true;
    this.drop(MS.land);
  }

  /** Let down as far as it's gone by then (in the move's own seconds), and as warm. */
  drop(t: number) {
    this.age = t - MS.land;
    const P = this.pos.array as Float32Array;
    let before = 0;
    for (let row = 0; row < ROWS; row++) {
      const j = row < 2 ? -1 : Math.floor((row - 2) / 4);
      const k = j < 0 ? 0 : sunkAt(j, t) / (j + 1);
      // (The top of a riser's the edge of the ring outside it.)
      const mine = row >= 2 && (row - 2) % 4 === 0 ? before : k;
      if (row >= 2 && (row - 2) % 4 === 3) before = k;
      for (let n = row * (ROUND + 1), i = 0; i <= ROUND; i++, n++) P[n * 3 + 1] = this.from[n] + (this.to[n] - this.from[n]) * mine;
    }
    this.pos.needsUpdate = true;
    this.warm();
  }
  warm() {
    this.own.uGlow.value = Math.max(0, 1 - this.age / 4.5) ** 1.5;
  }

  /** Something else has gone off in it, or it's filling in: what's left of it. */
  after(keep: (x: number, z: number, down: number) => boolean) {
    const P = this.pos.array as Float32Array;
    const O = this.on.array as Float32Array;
    let any = false;
    for (let n = 0; n < N; n++) {
      if (!O[n]) continue;
      if (keep(P[n * 3], P[n * 3 + 2], this.from[n])) any = true;
      else O[n] = 0;
    }
    this.on.needsUpdate = true;
    this.mesh.visible &&= any;
  }
}

/** All there are of them. */
export class StoneRings {
  readonly group = new THREE.Group();
  private all: Rings[] = [];
  private next = 0;
  private newest: Rings | null = null;

  /** One to be going on with (made behind the loading screen, for whoever has the glaive). */
  stock() {
    if (!this.all.length) this.add();
  }
  private add() {
    const r = new Rings();
    this.all.push(r);
    this.group.add(r.mesh);
    return r;
  }
  lay(d: Crater, was: High, now: High) {
    this.gone(d.x, d.z, d.r * (1 + LIP / STEPS));
    const r = this.all.find((o) => !o.mesh.visible) ?? (this.all.length < MANY ? this.add() : this.all[this.next++ % MANY]);
    r.lay(d, was, now);
    this.newest = r;
  }
  /** Blown away there. */
  gone(x: number, z: number, r: number) {
    for (const o of this.all) if (o.mesh.visible && Math.hypot(o.x - x, o.z - z) < o.r + r + 1) o.after((px, pz) => Math.hypot(px - x, pz - z) > r);
  }
  /** The ground's filling in about there: they go as it comes up over them. */
  mend(x: number, z: number, r: number, now: High) {
    for (const o of this.all) if (o.mesh.visible && Math.hypot(o.x - x, o.z - z) < o.r + r) o.after((px, pz, was) => !o.flat && now(px, pz) < was - 0.35);
  }
  /** `t`: how far into the move that lays them it is, while that's playing. `soon`: what's only drawn on the ground isn't to stay
      (it's somebody's plaza). */
  update(dt: number, t: number | null, soon: boolean) {
    const n = this.newest;
    if (!n) return;
    if (t !== null && t < MS.sunk + 0.2) return t >= MS.land ? n.drop(t) : undefined;
    if (n.age < MS.sunk - MS.land + 0.1) n.drop(MS.end);
    n.age = Math.max(n.age, MS.sunk - MS.land + 0.1) + dt;
    n.warm();
    if (soon && n.flat && n.age > 14) n.mesh.visible = false;
    if (n.age > 20) this.newest = null;
  }
  dispose() {
    for (const o of this.all) {
      o.mesh.geometry.dispose();
      (o.mesh.material as THREE.Material).dispose();
    }
  }
}
