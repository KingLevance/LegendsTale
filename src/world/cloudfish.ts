/* The cloudfins off the Sky Dock: what comes for your float (see dock.ts). A fat bright fish about as long as you're tall, with fins
   like silk, that swims half out of the cloud. It jumps on its way in, noses up to the float, and takes it with its tail in the
   air; and when you pull, it lets go of whatever it had in its mouth and jumps clear.

   The fish is one drawing, bent as it swims by its own shader: its patches, scales and fins are painted there too. What it leaves behind
   it on the cloud is a ribbon laid along wherever it's been. Nothing's made while it swims. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from './art';
import type { Fish } from './fishing';
import type { Geo } from './lodge';
import type { Particles } from './vfx';

const TAU = Math.PI * 2;
/** How big it's drawn, and how far its nose is from its middle. */
const BIG = 1.2;
const NOSE = 1.02 * BIG;

/** All of it that colour. (Not `tint` from halls.ts, which makes it all facets.) */
function dye(g: Geo, color: string): Geo {
  const c = new THREE.Color(color);
  const n = g.getAttribute('position').count;
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => [c.r, c.g, c.b][i % 3]), 3));
  return g;
}
/** What it's made of, for the shader: 0 its body, 1 a fin (how far out along it, and which way across), 2 its own colour. */
function kind(from: Geo, k: number): Geo {
  const g = (from.index ? from.toNonIndexed() : from) as Geo;
  const n = g.getAttribute('position').count;
  const old = g.getAttribute('aFin') as THREE.BufferAttribute | undefined;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([k, old?.getX(i) ?? 0, old?.getY(i) ?? 0], i * 3);
  g.deleteAttribute('aFin');
  g.deleteAttribute('uv');
  g.setAttribute('aFin', new THREE.BufferAttribute(a, 3));
  if (!g.getAttribute('color')) dye(g, '#ffffff');
  return g;
}

/** From nose to tail: where, how wide, how far up and how far down. */
const SHAPE = [
  [1.02, 0.05, 0.03, 0.05], [0.98, 0.16, 0.12, 0.13], [0.86, 0.29, 0.25, 0.23], [0.6, 0.41, 0.39, 0.35], [0.25, 0.44, 0.45, 0.41],
  [-0.15, 0.36, 0.39, 0.36], [-0.5, 0.22, 0.27, 0.24], [-0.8, 0.11, 0.17, 0.15], [-1.02, 0.07, 0.15, 0.13],
];
function body(): Geo {
  const RINGS = 30;
  const ROUND = 18;
  const curves = [0, 1, 2, 3].map((c) => new THREE.CatmullRomCurve3(SHAPE.map((s) => new THREE.Vector3(s[c], 0, 0)), false, 'catmullrom', 0.5));
  const at: number[] = [];
  const index: number[] = [];
  for (let r = 0; r <= RINGS; r++) {
    const [z, w, up, down] = curves.map((c) => c.getPoint(r / RINGS).x);
    for (let i = 0; i < ROUND; i++) {
      const a = (i / ROUND) * TAU;
      at.push(Math.sin(a) * w, Math.cos(a) * (Math.cos(a) > 0 ? up : down), z);
      if (r === RINGS) continue;
      const [p, q] = [r * ROUND + i, r * ROUND + ((i + 1) % ROUND)];
      index.push(p, p + ROUND, q, q, p + ROUND, q + ROUND);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return kind(g as Geo, 0);
}
/** A sheet of a fin: `root(u)` where it leaves the body, `edge(u)` where it ends, bellied out sideways a bit by `cup`. */
function fin(across: number, root: (u: number) => THREE.Vector3, edge: (u: number) => THREE.Vector3, cup: THREE.Vector3): Geo {
  const OUT = 6;
  const g = new THREE.PlaneGeometry(1, 1, across, OUT) as Geo;
  const p = g.getAttribute('position');
  const how = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5;
    const v = p.getY(i) + 0.5;
    const o = root(u).lerp(edge(u), v).addScaledVector(cup, Math.sin(v * Math.PI));
    p.setXYZ(i, o.x, o.y, o.z);
    how.set([v, u], i * 2);
  }
  g.setAttribute('aFin', new THREE.BufferAttribute(how, 2));
  g.computeVertexNormals();
  return kind(g, 1);
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function fishGeometry(): Geo {
  const all: Geo[] = [body()];
  // The tail: two veils of it, side by side, so that there's something to see from over it as well as from beside it.
  for (const s of [-1, 1]) {
    all.push(fin(16, (u) => V(s * 0.03, 0.13 - 0.26 * u, -0.98), (u) => {
      const a = (u - 0.5) * 2.3;
      const long = 0.62 + 0.72 * Math.sin(Math.abs(u - 0.5) * 2 * 1.9) ** 2 + 0.05 * Math.cos(u * 60);
      return V(s * (0.12 + 0.42 * Math.cos(a)), 0.02 - Math.sin(a) * long, -1 - Math.cos(a) * long);
    }, V(s * 0.1, 0, 0)));
    // The two at its sides, held out like wings.
    all.push(fin(9, (u) => V(s * 0.4, -0.08, 0.42 - 0.24 * u), (u) => V(s * (0.52 + 0.78 * Math.sin(0.35 + u * 1.5)), 0.04 - 0.1 * u, 0.42 - 1.05 * u + 0.03 * Math.cos(u * 40)), V(0, 0.12, 0)));
    // And the little ones underneath.
    all.push(fin(5, (u) => V(s * 0.16, -0.3, -0.16 - 0.16 * u), (u) => V(s * (0.34 + 0.08 * u), -0.5 + 0.06 * u, -0.38 - 0.34 * u), V(s * 0.04, 0, 0)));
    // Its eyes, big ones; and a bit of a blush.
    const ball = (r: number, x: number, y: number, z: number, c: string, flat = 1) => all.push(kind(dye(new THREE.SphereGeometry(r, 14, 10).scale(flat, 1, 1).rotateY(-s * 0.5).translate(s * x, y, z) as Geo, c), 2));
    ball(0.135, 0.315, 0.13, 0.72, '#ffffff', 0.62);
    ball(0.1, 0.366, 0.135, 0.755, '#1b1738', 0.5);
    ball(0.036, 0.406, 0.182, 0.79, '#ffffff', 0.6);
    ball(0.055, 0.365, -0.04, 0.72, '#ff8fa6', 0.35);
  }
  // Along its back, a sail.
  all.push(fin(12, (u) => V(0, 0.42 - 0.24 * u * u, 0.42 - 1.05 * u), (u) => V(0, 0.44 + 0.52 * Math.sin(0.5 + u * 2.3) - 0.18 * u + 0.035 * Math.cos(u * 48), 0.2 - 1.24 * u), V(0.02, 0, 0)));
  // Its mouth: an O, with a lip to it.
  all.push(kind(dye(new THREE.TorusGeometry(0.085, 0.034, 7, 14).scale(1.15, 0.85, 1).translate(0, -0.01, 1.01) as Geo, '#ffb9a4'), 2));
  all.push(kind(dye(new THREE.SphereGeometry(0.08, 10, 6).scale(1.1, 0.8, 0.3).translate(0, -0.01, 1.01) as Geo, '#5a1f3a'), 2));
  return mergeGeometries(all)!.scale(BIG, BIG, BIG) as Geo;
}

/** What they come in: most of it, its patches, its belly, and the ends of its fins. (It says nothing about what it's carrying.) */
const COATS = [
  ['#f2552c', '#fff3e0', '#fff1d8', '#ffd24a'],
  ['#3a37b4', '#ffb43a', '#cfd6ff', '#ff9ad6'],
  ['#0d8f98', '#ffe9b8', '#e4fff4', '#ffd24a'],
  ['#c93a86', '#ffe6f1', '#ffe9f0', '#9a7bff'],
] as const;

function fishPaint() {
  const u = { uSwim: { value: 0 }, uClock: { value: 0 }, uLaid: { value: 0 }, uBeat: { value: 1 }, uTurn: { value: 0 }, uFlap: { value: 0 }, uMain: { value: new THREE.Color() }, uPatch: { value: new THREE.Color() }, uBelly: { value: new THREE.Color() }, uTip: { value: new THREE.Color() }, uSeed: { value: 0 } };
  const m = paint('#ffffff', { vertexColors: true, shininess: 60, specular: '#3a3a44', side: THREE.DoubleSide, transparent: true });
  const plain = m.onBeforeCompile;
  m.onBeforeCompile = (shader, r) => {
    plain.call(m, shader, r);
    Object.assign(shader.uniforms, u);
    shader.vertexShader = `attribute vec3 aFin; varying vec3 vFin, vSkin; varying float vHigh; uniform float uSwim, uBeat, uTurn, uFlap, uLaid;\n${shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vFin = aFin;
  vSkin = position / ${BIG.toFixed(3)};
  {
    // Down its length: hardly at all at its nose, and more and more toward its tail.
    float back = (1.0 - vSkin.z) * 0.5;
    float sway = 0.03 + 0.2 * back * back;
    if (aFin.x > 0.5 && aFin.x < 1.5) {
      float loose = aFin.y * aFin.y;
      // (Its tail and its sail trail behind it as it swims, and stand up when it's in the air.)
      float laid = uLaid * aFin.y * step(0.0, transformed.y) * (1.0 - step(0.35, abs(vSkin.x)) * step(-0.8, vSkin.z));
      transformed.y *= 1.0 - 0.5 * laid;
      transformed.z -= 0.35 * laid;
      transformed.x += loose * 0.12 * sin(uSwim * 0.9 - aFin.y * 2.4 + aFin.z * 3.0);
      transformed.y += loose * (0.07 * sin(uSwim * 0.7 - aFin.y * 2.0 + aFin.z * 4.0) + abs(vSkin.x) * uFlap * step(-0.7, vSkin.z));
    }
    transformed.x += sway * uBeat * sin(uSwim - vSkin.z * -2.1) - uTurn * back * back;
    vHigh = (modelMatrix * vec4(transformed, 1.0)).y;
  }`)}`;
    shader.fragmentShader = `varying vec3 vFin, vSkin; varying float vHigh; uniform vec3 uMain, uPatch, uBelly, uTip; uniform float uSeed, uClock;
// Every colour there is, going round: pale, like oil on water.
vec3 pearl(float t) { return 0.58 + 0.42 * cos(6.2832 * (t + vec3(0.0, 0.36, 0.62))); }
float bit(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
${shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  float lit = 0.0;
  if (vFin.x < 0.5) {
    // Patches over its back, a pale belly, and a row or two of scales between.
    vec3 q = vSkin * vec3(3.2, 2.2, 3.4) + uSeed;
    float blot = sin(q.x + 1.7 * sin(q.z * 0.9 + uSeed)) + sin(q.z * 1.3 + 1.3 * sin(q.x * 1.1)) + 0.6 * sin(q.y * 1.7 + q.z);
    float patched = smoothstep(0.42, 0.56, blot) * smoothstep(-0.12, 0.02, vSkin.y);
    float under = smoothstep(0.02, -0.2, vSkin.y + 0.05 * sin(vSkin.z * 9.0));
    float round_ = atan(vSkin.x, vSkin.y);
    vec2 s = vec2(vSkin.z * 9.5, abs(round_) * 5.2);
    s.y += 0.5 * mod(floor(s.x), 2.0);
    vec2 c = fract(s) - vec2(0.05, 0.5);
    float scale = smoothstep(0.62, 0.74, length(c * vec2(0.9, 1.15))) * smoothstep(0.62, 0.42, vSkin.z) * smoothstep(-0.95, -0.7, vSkin.z);
    vec3 skin = mix(uMain, uPatch, patched);
    skin = mix(skin, uBelly, under * 0.92);
    skin *= 1.0 - 0.2 * scale;
    // (A gill; and darker along the very top of it.)
    float gill = smoothstep(0.03, 0.0, abs(vSkin.z - 0.47 + 0.55 * vSkin.y * vSkin.y)) * smoothstep(0.32, 0.2, abs(vSkin.y));
    skin *= 1.0 - 0.3 * gill;
    // Lights down its side.
    float bead_ = length(vec2(fract(vSkin.z * 4.6) - 0.5, (vSkin.y - 0.02) * 4.6 * 1.05));
    float row = (1.0 - smoothstep(0.13, 0.2, bead_)) * smoothstep(0.4, 0.3, vSkin.z) * smoothstep(-0.95, -0.85, vSkin.z);
    skin = mix(skin, uTip, row);
    // Light going slowly through it, from its nose to its tail; and stars in it, that come and go.
    float drift = 0.5 + 0.5 * sin(vSkin.z * 5.0 + 1.6 * sin(vSkin.y * 4.0 + uClock * 0.7) + uClock * 1.8);
    vec2 sky = vec2(vSkin.z, round_ * 0.42) * 9.0;
    float seed = bit(floor(sky));
    float star = step(0.62, seed) * smoothstep(0.26, 0.02, length(fract(sky) - 0.5 + (seed - 0.8) * 0.9)) * (0.25 + 0.75 * pow(0.5 + 0.5 * sin(uClock * (1.5 + 2.5 * seed) + seed * 50.0), 2.0));
    skin = mix(skin, pearl(vSkin.z * 0.5 + vSkin.y * 0.6 + uClock * 0.12), 0.34 * drift);
    skin = mix(skin, vec3(1.0, 0.99, 0.94), star);
    lit = 0.2 + row * 0.8 + 0.12 * drift + star * 1.2;
    diffuseColor.rgb = skin;
    // (Less and less of it toward its tail.)
    diffuseColor.a = mix(0.62, 0.95, smoothstep(-1.0, 0.1, vSkin.z));
  } else if (vFin.x < 1.5) {
    float ray = 0.5 + 0.5 * cos(vFin.z * 88.0);
    vec3 silk = mix(uMain, uTip, smoothstep(0.12, 0.92, vFin.y));
    silk *= 0.82 + 0.25 * ray;
    silk = mix(silk, vec3(1.0, 0.98, 0.92), 0.7 * smoothstep(0.9, 0.98, vFin.y));
    diffuseColor.rgb = silk;
    silk = mix(silk, pearl(vFin.y * 0.7 + vFin.z * 0.45 - uClock * 0.16), smoothstep(0.15, 0.75, vFin.y) * 0.72);
    diffuseColor.rgb = silk;
    float run = pow(0.5 + 0.5 * sin(vFin.y * 7.0 - uClock * 3.2 + vFin.z * 5.0), 4.0);
    lit = 0.22 + 0.14 * vFin.y + 0.4 * run * ray;
    diffuseColor.a = (0.85 - 0.55 * vFin.y) * (0.55 + 0.45 * ray) + 0.45 * smoothstep(0.88, 0.97, vFin.y) + 0.2 * run;
  }`).replace('#include <opaque_fragment>', `if (vFin.x < 1.5) {
    // Alight round its edges; and where it goes into the cloud it's all light, and then it isn't there.
    float edge = 1.0 - abs(dot(normalize(vViewPosition), normal));
    float low = 1.0 - smoothstep(0.06, 0.24, vHigh);
    outgoingLight += pearl(vSkin.z * 0.6 - uClock * 0.2) * (edge * edge * 0.7 * step(vFin.x, 0.5) + low * 0.25);
    diffuseColor.a *= 1.0 - 0.7 * low * low;
  }
  outgoingLight += diffuseColor.rgb * lit;
#include <opaque_fragment>`)}`;
  };
  m.customProgramCacheKey = () => 'legendstale-cloudfin';
  return { m, u };
}

const soft = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));

/** Where it's been, on the cloud: a furrow that spreads and fills in again. */
const TRAIL = 30;
const LASTS = 1.5;
class Trail {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private was = Array.from({ length: TRAIL }, () => ({ x: 0, z: 0, nx: 0, nz: 0, t: -99, wet: 0 }));
  private n = 0;
  private at = new THREE.BufferAttribute(new Float32Array(TRAIL * 2 * 3), 3).setUsage(THREE.DynamicDrawUsage);
  private how = new THREE.BufferAttribute(new Float32Array(TRAIL * 2 * 3), 3).setUsage(THREE.DynamicDrawUsage);
  constructor(tip: { value: THREE.Color }, clock: { value: number }) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', this.at);
    g.setAttribute('aHow', this.how);
    const index: number[] = [];
    for (let i = 0; i < TRAIL - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    g.setIndex(index);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { uTip: tip, uClock: clock },
      vertexShader: 'attribute vec3 aHow; varying vec3 vHow; void main() { vHow = aHow; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 vHow; uniform vec3 uTip; uniform float uClock;
void main() {
  // (Across it, how old it is, and whether it was in the cloud there at all.)
  float a = abs(vHow.x);
  float lip = smoothstep(0.5, 0.74, a) * (1.0 - smoothstep(0.8, 1.0, a));
  float inside = 1.0 - smoothstep(0.35, 0.62, a);
  float left = 1.0 - vHow.y * vHow.y;
  // (Pale lips can't be told from the cloud but for the dark either side of them. And down the middle, its light, going out.)
  float dark = max(inside * 0.62, (1.0 - smoothstep(0.0, 0.1, abs(a - 0.9))) * 0.4);
  float light = inside * (0.65 + 0.35 * sin(vHow.y * 24.0 + uClock * 5.0));
  vec3 c = mix(mix(vec3(0.22, 0.3, 0.66), mix(uTip, vec3(0.62, 0.5, 1.0), 0.55), light), vec3(1.0), lip * (1.0 - smoothstep(0.76, 0.86, a)));
  gl_FragColor = vec4(c, max(lip * 0.95, dark) * left * vHow.z);
  #include <colorspace_fragment>
}`,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
  }
  clear() {
    for (const w of this.was) w.t = -99;
  }
  /** It's turned right round: what's behind it now isn't where it's just been. */
  cut() {
    this.was[(this.n + TRAIL - 1) % TRAIL].wet = 0;
  }
  /** How much of it there is at one of them: less and less toward where it stops, so that it's never cut off square. */
  private there(i: number, clock: number): number {
    let k = 1;
    for (let j = Math.max(0, i - 5); j <= Math.min(TRAIL - 1, i + 5); j++) {
      const w = this.was[(this.n + j) % TRAIL];
      k = Math.min(k, (clock - w.t < LASTS ? w.wet : 0) + Math.abs(j - i) / 6);
    }
    return k;
  }
  /** Its middle's there now, going that way. */
  update(clock: number, x: number, z: number, yaw: number, wet: number) {
    const last = this.was[(this.n + TRAIL - 1) % TRAIL];
    const put = { x, z, nx: Math.cos(yaw), nz: -Math.sin(yaw), t: clock, wet };
    if (clock - last.t > LASTS / (TRAIL - 2)) {
      Object.assign(this.was[this.n], put);
      this.n = (this.n + 1) % TRAIL;
    }
    // (Oldest first; and the ones there never were lie where the newest is.)
    let alive = false;
    for (let i = 0; i < TRAIL; i++) {
      const w = this.was[(this.n + i) % TRAIL];
      const age = Math.min(1, (clock - w.t) / LASTS);
      if (age < 1) alive = true;
      const wide = 0.22 + 0.85 * Math.sqrt(age);
      const o = age < 1 ? w : put;
      const wetness = age < 1 ? this.there(i, clock) : 0;
      for (const s of [0, 1]) {
        const k = i * 2 + s;
        const side = (s ? 1 : -1) * (age < 1 ? wide : 0);
        this.at.setXYZ(k, o.x + o.nx * side, 0.085, o.z + o.nz * side);
        this.how.setXYZ(k, s ? 1 : -1, age, wetness);
      }
    }
    this.at.needsUpdate = this.how.needsUpdate = true;
    this.mesh.visible = alive;
  }
}

/** How high it swims, with just its back and its sail out of the cloud; and how deep it goes when it's gone. */
const SWIM = -0.15;
const DEEP = -1.7;
/** On its way in: when it's up, and when it jumps and for how long. */
const JUMP = { from: 0.34, for: 0.82, high: 1.45 };
/** When it's let go: how long it's in the air, how high and how far. */
const FREE = { for: 1.1, high: 2.3, far: 5.2 };
const BOLT = 0.75;

/** How big the light of it in the cloud is. */
const SHEET = 6;

/** Its shape, kept once it's made: it's the same one every time you're back in Magacia. */
let made: Geo | null = null;

export class CloudFish {
  readonly group = new THREE.Group();
  private skin = fishPaint();
  private fish = new THREE.Mesh((made ??= fishGeometry()), this.skin.m);
  private shade: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private trail = new Trail(this.skin.u.uTip, this.skin.u.uClock);
  private does: 'none' | 'comes' | 'has' | 'free' | 'bolts' = 'none';
  private t = 0;
  private n = -1;
  /** Its nose; its middle; which way it's going, and which way it goes off. */
  private nose = { x: 0, z: 0 };
  private mid = { x: 0, y: DEEP, z: 0 };
  private yaw = 0;
  private off = 0;
  private bend = 0;
  private swim = 0;
  private wet = false;
  private clock = 0;

  constructor() {
    this.fish.rotation.order = 'YXZ';
    this.fish.frustumCulled = false;
    this.shade = new THREE.Mesh(new THREE.PlaneGeometry(SHEET, SHEET).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uK: { value: 0 }, uSwim: this.skin.u.uSwim, uTurn: this.skin.u.uTurn, uClock: this.skin.u.uClock, uMain: this.skin.u.uMain },
      vertexShader: 'varying vec2 vAt; void main() { vAt = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      // The rest of it, seen through the cloud: its own shape, in light. (Its nose is at the bottom of the sheet.)
      fragmentShader: `varying vec2 vAt; uniform float uK, uSwim, uTurn, uClock; uniform vec3 uMain;
void main() {
  float z = -vAt.y * ${(SHEET / 2 / BIG).toFixed(3)};
  float back = (1.0 - z) * 0.5;
  float x = vAt.x * ${(SHEET / 2 / BIG).toFixed(3)} - (0.03 + 0.2 * back * back) * sin(uSwim + z * 2.1) + uTurn * back * back;
  float wide = 0.44 * sqrt(max(0.0, 1.0 - pow(abs(z - 0.2) / (z > 0.2 ? 0.85 : 1.25), 2.0)));
  float body = (1.0 - smoothstep(wide * 0.55, wide + 0.16, abs(x))) * smoothstep(0.0, 0.3, wide);
  float t = clamp((-0.85 - z) / 1.2, 0.0, 1.0);
  float tail = step(z, -0.85) * (1.0 - smoothstep(0.35, 1.0, abs(abs(x) - 0.32 * t) / (0.12 + 0.3 * t))) * (1.0 - t * t) * (0.6 + 0.4 * cos(x * 30.0));
  float side = 1.0 - smoothstep(0.3, 1.0, length(vec2((abs(x) - 0.78) / 0.55, (z - 0.02 + 0.4 * abs(x)) / 0.3)));
  float glow = exp(-3.2 * dot(vAt, vAt));
  float is = max(body, max(tail * 0.8, side * 0.6));
  // (The cloud's pale: what shows on it is colour, not light.)
  vec3 pearl = 0.5 + 0.5 * cos(6.2832 * (length(vec2(x, z)) * 0.4 - uClock * 0.16 + vec3(0.0, 0.36, 0.62)));
  vec3 c = mix(mix(vec3(0.4, 0.34, 0.95), pearl, 0.4), uMain, is * 0.55);
  float fade = 1.0 - smoothstep(0.7, 1.0, length(vAt));
  gl_FragColor = vec4(c, uK * fade * (0.6 * is + 0.5 * glow * (0.85 + 0.15 * sin(uClock * 2.4))));
  #include <colorspace_fragment>
}`,
    }));
    this.shade.renderOrder = 1;
    this.group.add(this.shade, this.trail.mesh, this.fish);
    this.group.visible = false;
  }

  private splash(p: Particles, big: number) {
    const { x, z } = this.mid;
    p.burst(x, 0.15, z, Math.round(16 * big), 2.6 * big, { life: 0.7, size: 0.5, grow: 0.6, color: '#ffffff', fadeTo: '#c3d2f4', alpha: 0.95, glow: false, gravity: 6, drag: 1 });
    p.ring(x, 0.18, z, Math.round(12 * big), 1.9 * big, { life: 0.65, size: 0.42, grow: 0.8, color: '#ffffff', fadeTo: '#c3d2f4', alpha: 0.85, glow: false, drag: 2.4 });
    p.burst(x, 0.3, z, Math.round(7 * big), 3 * big, { life: 0.7, size: 0.16, color: '#fff4b8', fadeTo: '#ffb03a', gravity: 5 });
  }

  /** `say`: something's landed in the cloud there. */
  update(f: Fish | null, dt: number, particles: Particles, say: (x: number, z: number) => void) {
    this.clock += dt;
    this.t += dt;
    const { mid, nose, skin } = this;
    const begin = (what: typeof this.does) => {
      this.does = what;
      this.t = 0;
    };
    if (f?.stage === 'wake' && (this.does !== 'comes' || this.n !== f.n)) {
      begin('comes');
      this.n = f.n;
      this.trail.clear();
      this.yaw = Math.atan2(f.x - f.fromX, f.z - f.fromZ);
      Object.assign(nose, { x: f.fromX, z: f.fromZ });
      Object.assign(mid, { x: nose.x - Math.sin(this.yaw) * NOSE, y: DEEP, z: nose.z - Math.cos(this.yaw) * NOSE });
      this.wet = true;
      const coat = COATS[(f.n * 7 + Math.floor(Math.abs(f.fromX) * 13)) % COATS.length];
      skin.u.uMain.value.set(coat[0]);
      skin.u.uPatch.value.set(coat[1]);
      skin.u.uBelly.value.set(coat[2]);
      skin.u.uTip.value.set(coat[3]);
      skin.u.uSeed.value = (Math.abs(f.fromZ) * 7) % 6;
    } else if (f?.stage === 'bite' && this.does === 'comes') begin('has');
    else if (f?.stage === 'pull' && this.does === 'has') {
      begin('free');
      this.trail.cut();
      this.off = f.yaw + (Math.sin(f.n * 5.3) > 0 ? 0.75 : -0.75);
      Object.assign(nose, { x: mid.x, z: mid.z });
      this.splash(particles, 1.5);
      this.wet = false;
    } else if ((this.does === 'comes' || this.does === 'has') && f?.stage !== 'wake' && f?.stage !== 'bite') {
      // (Too soon, or too late, or you've gone off and left it.)
      begin('bolts');
      this.trail.cut();
      this.off = this.yaw + Math.PI * (Math.sin(this.n * 3.1) > 0 ? 0.72 : -0.72);
      this.splash(particles, 1);
    }
    this.group.visible = this.does !== 'none' || this.trail.mesh.visible;
    if (!this.group.visible) return;

    const { t } = this;
    const [ox, oz] = [mid.x, mid.z];
    let pitch = 0;
    let roll = 0;
    let beat = 1;
    let quick = 9;
    let flap = 0.12 * Math.sin(this.clock * 5);
    const was = this.yaw;
    if (this.does === 'comes' && f) {
      // Its nose leads, and the rest is drawn along after it.
      Object.assign(nose, { x: f.wx, z: f.wz });
      const [dx, dz] = [nose.x - mid.x, nose.z - mid.z];
      if (Math.hypot(dx, dz) > 0.05) this.yaw = Math.atan2(dx, dz);
      mid.x = nose.x - Math.sin(this.yaw) * NOSE;
      mid.z = nose.z - Math.cos(this.yaw) * NOSE;
      const j = (t - JUMP.from) / JUMP.for;
      mid.y = DEEP + (SWIM - DEEP) * soft(t / JUMP.from) + 0.04 * Math.sin(this.clock * 4.2);
      pitch = 0.5 * (1 - soft(t / JUMP.from));
      if (j > 0 && j < 1) {
        mid.y = SWIM + JUMP.high * 4 * j * (1 - j);
        pitch = 0.95 * Math.cos(j * Math.PI);
        flap = 0.5;
      } else if (j >= 1) pitch = -0.45 * Math.max(0, 1 - (j - 1) / 0.35);
      const near = 1 - soft((Math.hypot(f.x - nose.x, f.z - nose.z) - 0.3) / 2.2);
      quick = 13 - 6 * near;
      beat = 1.15 - 0.5 * near;
    } else if (this.does === 'has' && f) {
      // A gulp, and it's over on its nose with its tail thrashing.
      const down = soft((t - 0.05) / 0.2);
      pitch = 0.35 * (1 - down) - 0.72 * down;
      const back = NOSE * (0.98 - 0.3 * down);
      mid.x = f.x - Math.sin(this.yaw) * back;
      mid.z = f.z - Math.cos(this.yaw) * back;
      mid.y = SWIM + 0.12 * (1 - down) - 0.12 * down + 0.05 * Math.sin(t * 30);
      roll = 0.22 * Math.sin(t * 19) * down;
      quick = 27;
      beat = 1.5;
      if (dt > 0 && Math.random() < dt * 22) particles.emit({ x: mid.x, y: 0.25, z: mid.z, vy: 2.4, spread: 1.5, life: 0.55, size: 0.36, grow: 0.5, color: '#ffffff', fadeTo: '#c3d2f4', alpha: 0.9, glow: false, gravity: 7 });
    } else if (this.does === 'free') {
      const k = t / FREE.for;
      const turn = this.off - this.yaw;
      this.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-14 * dt));
      mid.x = nose.x + Math.sin(this.off) * FREE.far * k;
      mid.z = nose.z + Math.cos(this.off) * FREE.far * k;
      mid.y = SWIM + FREE.high * 4 * k * (1 - k);
      pitch = 1.05 * Math.cos(Math.min(1, k) * Math.PI);
      roll = TAU * soft((k - 0.12) / 0.66) * (Math.sin(this.n * 5.3) > 0 ? 1 : -1);
      flap = 0.6;
      quick = 20;
      if (k > 1) mid.y = Math.max(DEEP, SWIM - (k - 1) * 6);
      if (dt > 0 && k < 1 && Math.random() < dt * 40) particles.emit({ x: mid.x, y: mid.y, z: mid.z, spread: 0.5, life: 0.6, size: 0.17, color: '#fff4b8', fadeTo: '#8a6aff', gravity: 3 });
      if (k > 1.3) this.does = 'none';
    } else if (this.does === 'bolts') {
      const turn = this.off - this.yaw;
      this.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-11 * dt));
      const fast = 2 + 9 * soft(t / 0.3);
      mid.x += Math.sin(this.yaw) * fast * dt;
      mid.z += Math.cos(this.yaw) * fast * dt;
      mid.y = SWIM + (DEEP - SWIM) * soft((t - 0.32) / (BOLT - 0.32));
      pitch = -0.5 * soft((t - 0.25) / 0.3);
      quick = 30;
      beat = 1.4;
      if (t > BOLT) this.does = 'none';
    }
    const { does } = this;
    // In or out of the cloud, and what that throws up.
    const wet = mid.y < 0.5;
    if (does !== 'none' && wet !== this.wet) {
      this.splash(particles, does === 'free' ? 1.5 : 1.1);
      if (wet) say(mid.x, mid.z);
      this.wet = wet;
    }
    const went = Math.hypot(mid.x - ox, mid.z - oz);
    if (dt > 0 && wet && mid.y > -0.5 && (does === 'comes' || does === 'bolts') && Math.random() < went * 2.6) {
      const s = Math.random() < 0.5 ? -1 : 1;
      particles.emit({ x: nose.x - Math.sin(this.yaw) * 0.5, y: 0.2, z: nose.z - Math.cos(this.yaw) * 0.5, vx: Math.cos(this.yaw) * s * 1.1, vy: 0.9, vz: -Math.sin(this.yaw) * s * 1.1, spread: 0.3, life: 0.6, size: 0.34, grow: 0.6, color: '#ffffff', fadeTo: '#c3d2f4', alpha: 0.8, glow: false, gravity: 2.5, drag: 1 });
    }
    // Motes of light, coming off it all the while.
    if (dt > 0 && does !== 'none' && mid.y > -0.7 && Math.random() < dt * 15) {
      const [along, across] = [Math.random() * 2.2 - 1.3, Math.random() * 1.2 - 0.6];
      const [sy, cy] = [Math.sin(this.yaw), Math.cos(this.yaw)];
      particles.emit({ x: mid.x + sy * along + cy * across, y: Math.max(0.15, mid.y + 0.3), z: mid.z + cy * along - sy * across, vy: 0.55, spread: 0.25, life: 1.3, size: 0.13, color: '#ffffff', fadeTo: `#${skin.u.uTip.value.getHexString()}`, gravity: -0.4, drag: 0.6 });
    }
    if (dt > 0) {
      const turned = Math.atan2(Math.sin(this.yaw - was), Math.cos(this.yaw - was)) / dt;
      this.bend += (Math.max(-0.55, Math.min(0.55, turned * 0.16)) - this.bend) * (1 - Math.exp(-9 * dt));
    }
    if (does === 'comes' && mid.y < 0.5) roll = -this.bend * 0.6;
    this.swim += quick * dt;
    // (Quickly up, and quickly down.)
    skin.u.uLaid.value += ((wet ? 1 : 0) - skin.u.uLaid.value) * (1 - Math.exp(-8 * dt));
    skin.u.uClock.value = this.clock;
    skin.u.uSwim.value = this.swim;
    skin.u.uBeat.value = beat;
    skin.u.uTurn.value = this.bend;
    skin.u.uFlap.value = flap;
    this.fish.visible = does !== 'none' && mid.y > DEEP + 0.02;
    this.fish.position.set(mid.x, mid.y, mid.z);
    this.fish.rotation.set(-pitch, this.yaw, roll);
    // (Hanging about by the float, it hardly leaves a mark.)
    if (dt > 0) this.trail.update(this.clock, mid.x, mid.z, this.yaw, does !== 'none' && wet && mid.y > -0.7 ? Math.max(0, Math.min(1, went / dt / 1.6 - 0.35)) : 0);
    this.shade.visible = does !== 'none';
    this.shade.position.set(mid.x, 0.075, mid.z);
    this.shade.rotation.y = this.yaw;
    this.shade.material.uniforms.uK.value = Math.max(0, 1 - Math.max(0, Math.abs(mid.y) - 0.3) / 1.9);
  }
}
