/* What lives on a battlefield besides the armies: sheep and hares that bolt from a blast, crows that rise off the graves
   as you come and settle again behind you, gulls and vultures wheeling over, fireflies, snow and embers on the air,
   smoke from the chimneys, and lamps still burning. None of it touches the fight: it's only watched. */
import * as THREE from 'three';
import { rng } from '../engine/rng';
import { arrive, herd, type Herd } from './animals';
import type { Arena, Obstacle } from './arena';
import { grownBy, PLAZA } from './places';
import type { Creature } from './places';
import { coverNear, type Sim } from './sim';
import type { Particles } from './vfx';

/** What drifts on the air: how many, their colours, size, how they move (metres a second; `wander`: about on their
    own; `blink`: glowing on and off), and how high above the ground they keep. */
interface Air {
  n: number;
  colors: [string, string];
  size: number;
  move: [number, number, number];
  wander: number;
  blink?: number;
  glow: boolean;
  high: number;
}
const AIRS: Record<string, Air[]> = {
  border: [{ n: 26, colors: ['#ffffff', '#ffd23f'], size: 0.17, move: [0.3, 0, 0.1], wander: 1.6, glow: false, high: 2.2 }, { n: 60, colors: ['#fff6d0', '#ffffff'], size: 0.06, move: [0.7, 0.05, 0.3], wander: 0.7, glow: true, high: 7 }],
  magacia: [{ n: 60, colors: ['#ffc4d6', '#fff0f2'], size: 0.12, move: [0.9, -0.55, 0.4], wander: 1.3, glow: false, high: 9 }, { n: 60, colors: ['#ffe6a0', '#ffffff'], size: 0.07, move: [0.4, 0.12, 0.2], wander: 0.8, glow: true, high: 8 }],
  'hall-tower': [{ n: 70, colors: ['#ffe9b0', '#ffffff'], size: 0.06, move: [0.08, -0.06, 0.05], wander: 0.6, glow: true, high: 8 }],
  'hall-cellar': [{ n: 60, colors: ['#ff9a8a', '#ffd9c0'], size: 0.06, move: [0.04, 0.1, 0.04], wander: 0.6, blink: 1.2, glow: true, high: 4 }],
  'hall-cells': [{ n: 40, colors: ['#ffe0b0', '#d4ddff'], size: 0.05, move: [0.04, -0.04, 0.04], wander: 0.5, glow: true, high: 3.4 }],
  'hall-lodge': [{ n: 90, colors: ['#ffd88a', '#fff3c8'], size: 0.09, move: [0.04, 0.28, 0.04], wander: 0.8, blink: 1.1, glow: true, high: 14 }],
  'hall-room': [{ n: 26, colors: ['#ffe9b0', '#ffffff'], size: 0.05, move: [0.05, -0.05, 0.04], wander: 0.5, glow: true, high: 4 }],
  'hall-pets': [{ n: 44, colors: ['#ffe9b0', '#ffffff'], size: 0.05, move: [0.05, 0.04, 0.04], wander: 0.6, glow: true, high: 6 }],
  'hall-study': [{ n: 40, colors: ['#ffe9b0', '#ffffff'], size: 0.05, move: [0.05, -0.05, 0.04], wander: 0.5, glow: true, high: 7 }],
  'hall-fire': [{ n: 90, colors: ['#ffb14a', '#ff5a24'], size: 0.09, move: [0.1, 0.9, 0.05], wander: 0.9, blink: 2.2, glow: true, high: 9 }],
  'hall-frost': [{ n: 200, colors: ['#ffffff', '#d4ecff'], size: 0.09, move: [0.15, -0.6, 0.1], wander: 0.5, glow: false, high: 9 }],
  'hall-storm': [{ n: 70, colors: ['#d8c8ff', '#8fd0ff'], size: 0.1, move: [0.1, 0.5, 0.1], wander: 1.6, blink: 5, glow: true, high: 9 }],
  'hall-earth': [{ n: 70, colors: ['#e6ff8a', '#ffe6a0'], size: 0.11, move: [0.05, 0.05, 0.05], wander: 0.9, blink: 1.3, glow: true, high: 6 }],
  'hall-wind': [{ n: 50, colors: ['#ffffff', '#9ff0d0'], size: 0.13, move: [2.4, 0.2, 1.2], wander: 1.6, glow: false, high: 9 }],
  'hall-shadow': [{ n: 80, colors: ['#c44dff', '#7a4dff'], size: 0.12, move: [0.05, 0.4, 0.05], wander: 0.8, blink: 1.1, glow: true, high: 8 }],
  'hall-light': [{ n: 130, colors: ['#fff3c4', '#ffffff'], size: 0.07, move: [0.1, -0.1, 0.05], wander: 0.6, glow: true, high: 9 }],
  'hall-arcane': [{ n: 90, colors: ['#ffe27a', '#c79bff'], size: 0.09, move: [0.05, 0.3, 0.05], wander: 0.8, blink: 1.6, glow: true, high: 9 }],
  exam: [{ n: 70, colors: ['#ffe6a0', '#ffffff'], size: 0.07, move: [0.4, 0.1, 0.2], wander: 0.8, glow: true, high: 8 }, { n: 40, colors: ['#ffb27a', '#ffd9a0'], size: 0.13, move: [0.9, -0.5, 0.4], wander: 1.2, glow: false, high: 9 }],
  bog: [{ n: 90, colors: ['#d8ff6a', '#8cffb0'], size: 0.15, move: [0.1, 0, 0.05], wander: 1.1, blink: 1.6, glow: true, high: 3.2 }],
  dunes: [{ n: 130, colors: ['#ffe2ae', '#f4c98c'], size: 0.07, move: [4.6, 0.15, 1.6], wander: 0.8, glow: false, high: 5 }],
  crypt: [{ n: 70, colors: ['#ffc46a', '#c79bff'], size: 0.1, move: [0.1, 0.35, 0.05], wander: 0.8, blink: 1.1, glow: true, high: 5 }, { n: 40, colors: ['#c0602c', '#8a4426'], size: 0.17, move: [0.9, -0.7, 0.3], wander: 1.1, glow: false, high: 7 }],
  pass: [{ n: 420, colors: ['#ffffff', '#e4efff'], size: 0.12, move: [1.6, -1.9, 0.5], wander: 0.7, glow: false, high: 13 }],
  mind: [{ n: 160, colors: ['#ffffff', '#ffe9b8'], size: 0.11, move: [0.12, 0.4, 0.06], wander: 0.8, blink: 1.1, glow: true, high: 8 }],
  eskerfell: [{ n: 300, colors: ['#ffffff', '#e4efff'], size: 0.12, move: [0.5, -1.1, 0.2], wander: 0.8, glow: false, high: 12 }],
  nest: [{ n: 320, colors: ['#ffffff', '#d4e6ff'], size: 0.1, move: [2.6, -1.4, 0.9], wander: 0.8, glow: false, high: 12 }, { n: 36, colors: ['#8fe4ff', '#c4a8ff'], size: 0.14, move: [0, 0.25, 0], wander: 0.8, blink: 1, glow: true, high: 4 }],
  elderhay: [{ n: 70, colors: ['#e6ff8a', '#fff3b0'], size: 0.1, move: [0.1, 0.04, 0.06], wander: 1.1, blink: 1.2, glow: true, high: 4 }, { n: 30, colors: ['#8fc75a', '#5f9e3a'], size: 0.14, move: [0.5, -0.6, 0.2], wander: 1.3, glow: false, high: 8 }],
  recordhouse: [{ n: 80, colors: ['#e6ff8a', '#ffe6a0'], size: 0.12, move: [0.08, 0.02, 0.05], wander: 1, blink: 1.4, glow: true, high: 3 }],
  kingshill: [{ n: 60, colors: ['#ffe9b0', '#ffffff'], size: 0.08, move: [0.5, 0.1, 0.2], wander: 0.8, glow: true, high: 7 }, { n: 40, colors: ['#e0a04a', '#c9702c'], size: 0.14, move: [0.9, -0.6, 0.3], wander: 1.2, glow: false, high: 8 }],
  gate: [{ n: 130, colors: ['#ffb14a', '#ff5a24'], size: 0.09, move: [0.9, 0.9, 0.4], wander: 1.1, blink: 2.6, glow: true, high: 9 }, { n: 90, colors: ['#8a7f7a', '#5f5654'], size: 0.09, move: [0.6, -0.5, 0.2], wander: 0.6, glow: false, high: 9 }],
  sundering: [{ n: 150, colors: ['#c79bff', '#7fd4ff'], size: 0.12, move: [0.1, 0.8, 0.05], wander: 0.7, blink: 1.4, glow: true, high: 10 }],
};
/** The box of air that's filled, and goes with the camera. */
const BOX = 34;

const air = (spec: Air, floor: { value: number }, clock: { value: number }, scale: { value: number }, r: () => number): THREE.Points => {
  const P = new Float32Array(spec.n * 3);
  const S = new Float32Array(spec.n * 2);
  const C = new Float32Array(spec.n * 3);
  const [a, b] = spec.colors.map((c) => new THREE.Color(c));
  const c = new THREE.Color();
  for (let i = 0; i < spec.n; i++) {
    P.set([r() * BOX, r(), r() * BOX], i * 3);
    S.set([r() * 6.283, 0.7 + r() * 0.7], i * 2);
    c.copy(a).lerp(b, r()).toArray(C, i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  geo.setAttribute('aS', new THREE.BufferAttribute(S, 2));
  geo.setAttribute('aC', new THREE.BufferAttribute(C, 3));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uClock: clock, uFloor: floor, uScale: scale, uMove: { value: new THREE.Vector3(...spec.move) }, uSpec: { value: new THREE.Vector4(spec.size, spec.wander, spec.blink ?? 0, spec.high) } },
    vertexShader: `attribute vec2 aS;
attribute vec3 aC;
uniform float uClock, uFloor, uScale;
uniform vec3 uMove;
uniform vec4 uSpec;
varying vec3 vC;
varying float vA;
void main() {
  float t = uClock, f = aS.x;
  vec3 p = vec3(position.x, 0.0, position.z) + vec3(uMove.x, 0.0, uMove.z) * t * aS.y;
  p.x += uSpec.y * sin(t * 0.7 * aS.y + f) + 0.4 * uSpec.y * sin(t * 1.9 + f * 3.0);
  p.z += uSpec.y * cos(t * 0.6 * aS.y + f * 1.7) + 0.4 * uSpec.y * sin(t * 2.3 + f * 5.0);
  // (Out of one side of the box and in at the other, wherever the camera's gone to.)
  p.xz = cameraPosition.xz + mod(p.xz - cameraPosition.xz, ${BOX.toFixed(1)}) - ${(BOX / 2).toFixed(1)};
  float h = fract(position.y + uMove.y * t * aS.y / uSpec.w);
  p.y = uFloor + 0.15 + h * uSpec.w + 0.2 * uSpec.y * sin(t * 1.3 + f * 2.0);
  vec4 mv = viewMatrix * vec4(p, 1.0);
  vC = aC;
  float d = length(p.xz - cameraPosition.xz) / ${(BOX / 2).toFixed(1)};
  vA = (1.0 - smoothstep(0.7, 1.0, d)) * smoothstep(0.0, 0.1, h) * (1.0 - smoothstep(0.85, 1.0, h)) * smoothstep(0.6, 1.6, -mv.z);
  if (uSpec.z > 0.0) vA *= pow(0.5 + 0.5 * sin(t * uSpec.z + f * 4.0), 2.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = max(1.5, uSpec.x * aS.y * uScale / max(0.1, -mv.z));
}`,
    fragmentShader: `varying vec3 vC;
varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = ${spec.glow ? 'pow(max(0.0, 1.0 - d), 1.6) * 1.8' : '1.0 - smoothstep(0.55, 0.95, d)'};
  if (a * vA < 0.01) discard;
  gl_FragColor = vec4(vC${spec.glow ? ' * 1.5' : ''}, min(1.0, a * vA));
  #include <colorspace_fragment>
}`,
    transparent: true,
    depthWrite: false,
    blending: spec.glow ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.renderOrder = 3;
  return pts;
};

/** How each gets about: at a graze and at a bolt (metres a second), how high it hops, what scares it from how far, and how
    quickly its legs go for the ground it covers; and how much bigger than it was modelled. */
const GAIT: Partial<Record<Creature, { size?: number; slow: number; fast: number; hop: number; shy: number; stride: number }>> = {
  sheep: { slow: 0.5, fast: 5.2, hop: 0.22, shy: 5, stride: 9 },
  // (Big enough to ride, and you're over two metres tall.)
  horse: { size: 1.5, slow: 0.9, fast: 11, hop: 0.45, shy: 6, stride: 3 },
  hare: { slow: 1.2, fast: 8.5, hop: 0.42, shy: 8, stride: 6 },
  cat: { slow: 0.9, fast: 6, hop: 0.12, shy: 1.6, stride: 8 },
  frog: { slow: 0.3, fast: 3.2, hop: 0.26, shy: 3.5, stride: 7 },
};
/** Birds: whether they come down (crows) or keep to the air (how high, how wide they wheel). */
const BIRD: Partial<Record<Creature, { lands?: boolean; high: number; wide: number; beat: number; speed: number }>> = {
  crow: { lands: true, high: 11, wide: 13, beat: 11, speed: 8 },
  dove: { lands: true, high: 10, wide: 14, beat: 10, speed: 7.5 },
  gull: { high: 13, wide: 17, beat: 5, speed: 7 },
  vulture: { high: 20, wide: 19, beat: 2.2, speed: 6 },
  bat: { high: 6, wide: 9, beat: 17, speed: 7 },
};

interface Beast {
  kind: Creature;
  i: number;
  x: number;
  z: number;
  yaw: number;
  /** Where it's ambling to, and how long it'll stand first. */
  tx: number;
  tz: number;
  wait: number;
  /** Bolting, for this much longer. */
  fear: number;
  step: number;
  /** How it's holding itself: the width of its stride, its head (down, and to the side). */
  amp: number;
  dip: number;
  turn: number;
  hx: number;
  hz: number;
}
interface Bird {
  kind: Creature;
  i: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** The middle of its wheeling, and where on it it is. */
  cx: number;
  cz: number;
  a: number;
  /** Aloft for this much longer (a crow on the ground: 0). */
  aloft: number;
  lift: number;
  phase: number;
  /** Wings put away (0..1), and how far it's tipped up or down. */
  fold: number;
  tip: number;
}

const TAU = Math.PI * 2;

export class Life {
  readonly group = new THREE.Group();
  /** Lamps near enough to light the ground by. */
  readonly lamps: { x: number; y: number; z: number; o?: Obstacle; color: string }[] = [];
  private uniforms = { clock: { value: 0 }, floor: { value: 0 }, scale: { value: 800 } };
  private beasts: Beast[] = [];
  private birds: Bird[] = [];
  private herds = new Map<Creature, Herd>();
  private stacks: { x: number; y: number; z: number; o: Obstacle; next: number }[] = [];
  private lampMat: THREE.ShaderMaterial | null = null;
  private lampSize: THREE.BufferAttribute | null = null;
  private seenEffect = 0;
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();
  private v = new THREE.Vector3();
  private s = new THREE.Vector3();
  private fishAt = 2;
  private pools: { x: number; z: number }[] = [];

  constructor(private arena: Arena, private particles: Particles) {
    const r = rng((arena.seed ?? 1) ^ 0x77c1);
    for (const a of AIRS[arena.contract ?? ''] ?? []) this.group.add(air(a, this.uniforms.floor, this.uniforms.clock, this.uniforms.scale, r));
    const life = arena.place?.life ?? {};
    // (In Magacia they keep to where people are.)
    const [wx, wz] = arena.walk ? [PLAZA.roam * 1.4, PLAZA.roam * 1.4] : [arena.halfX * 2 - 16, arena.halfZ * 2 - 30];
    const spot = (near?: { x: number; z: number }, wide = 8) => {
      for (let t = 0; t < 40; t++) {
        const x = near ? near.x + (r() - 0.5) * wide * 2 : (r() - 0.5) * wx;
        const z = near ? near.z + (r() - 0.5) * wide * 2 : (r() - 0.5) * wz;
        if (this.open(x, z)) return { x, z };
      }
      return { x: 0, z: arena.halfZ - 20 };
    };
    for (const [kind, n] of Object.entries(life) as [Creature, number][]) {
      if (GAIT[kind]) {
        // (In twos and threes, and more: a flock keeps together.)
        const band = kind === 'sheep' ? 8 : kind === 'horse' ? 2 : kind === 'frog' ? 3 : 1;
        let home = spot();
        for (let i = 0; i < n; i++) {
          if (i % band === 0) home = spot();
          const p = spot(home, band > 1 ? 5 : 1);
          this.beasts.push({ kind, i, x: p.x, z: p.z, yaw: r() * TAU, tx: p.x, tz: p.z, wait: r() * 6, fear: 0, step: r() * TAU, amp: 0, dip: 0, turn: 0, hx: home.x, hz: home.z });
        }
        this.gather(kind, n);
      } else if (BIRD[kind]) {
        const b = BIRD[kind]!;
        let home = spot();
        for (let i = 0; i < n; i++) {
          if (i % (b.lands ? 5 : 3) === 0) home = spot();
          const p = b.lands ? spot(home, 3.5) : home;
          this.birds.push({ kind, i, x: p.x, y: arena.heightAt(p.x, p.z) + (b.lands ? 0 : b.high), z: p.z, yaw: r() * TAU, cx: home.x, cz: home.z, a: r() * TAU, aloft: b.lands ? 0 : 1e9, lift: b.high * (0.75 + r() * 0.5), phase: r() * TAU, fold: b.lands ? 1 : 0, tip: 0 });
        }
        this.gather(kind, n);
      } else if (kind === 'fish') for (let t = 0; t < 400 && this.pools.length < 24; t++) {
        const x = (r() - 0.5) * arena.halfX * 1.8;
        const z = (r() - 0.5) * arena.halfZ * 1.8;
        if (arena.heightAt(x, z) < -0.35) this.pools.push({ x, z });
      }
    }
    // Smoke from whatever has a hearth, and light from whatever has a flame.
    const HEARTH: Record<string, number> = { home: 0.95, house: 0.98, tavern: 0.95, townhall: 0.8, smithy: 1, yurt: 1, barracks: 0.85 };
    const LAMP: Record<string, [number, string, [number, number]?]> = { postlantern: [2.3, '#ffb545', [0.62, 0]], postskull: [2.6, '#8affc0'], shrinecandles: [1.5, '#ffb545'], altar: [1.5, '#ffb545'], torch: [1.4, '#ff9a3a'] };
    for (const o of arena.obstacles) {
      if (!o.model) continue;
      const g = arena.heightAt(o.x, o.z);
      if (HEARTH[o.model]) this.stacks.push({ x: o.x + Math.sin(o.x) * o.r * 0.3, y: g + o.h * HEARTH[o.model], z: o.z, o, next: r() });
      const l = LAMP[o.model];
      if (l) this.lamps.push({ x: o.x + Math.cos(o.rot) * (l[2]?.[0] ?? 0) * grownBy(o.model), y: g + l[0] * grownBy(o.model), z: o.z - Math.sin(o.rot) * (l[2]?.[0] ?? 0) * grownBy(o.model), o, color: l[1] });
    }
    if (this.lamps.length) this.light(!!arena.walk);
  }

  private gather(kind: Creature, n: number) {
    const h = herd(kind, n, this.uniforms.clock);
    this.herds.set(kind, h);
    this.group.add(h.mesh);
  }

  private open(x: number, z: number): boolean {
    const a = this.arena;
    if (Math.abs(x) > a.halfX - 4 || Math.abs(z) > a.halfZ - 8 || a.heightAt(x, z) < 0.25) return false;
    for (const o of coverNear(a, x, z)) if (!o.broken && Math.abs(o.x - x) < o.r + 0.6 && Math.abs(o.z - z) < o.r + 0.6) return false;
    return true;
  }

  /** Every lamp's flame and the glow round it (a small one in town, in daylight): one drawing. */
  private light(town: boolean) {
    const n = this.lamps.length;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.lamps.flatMap((l) => [l.x, l.y, l.z])), 3));
    const c = new THREE.Color();
    geo.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(this.lamps.flatMap((l) => c.set(l.color).toArray())), 3));
    geo.setAttribute('aLit', (this.lampSize = new THREE.BufferAttribute(new Float32Array(n).fill(1), 1)));
    this.lampMat = new THREE.ShaderMaterial({
      uniforms: { uClock: this.uniforms.clock, uScale: this.uniforms.scale, uWide: { value: town ? 1 : 2.3 } },
      vertexShader: `attribute vec3 aC;
attribute float aLit;
uniform float uClock, uScale, uWide;
varying vec3 vC;
void main() {
  vec4 mv = viewMatrix * vec4(position, 1.0);
  mv.xyz *= 1.0 - 0.35 / max(0.5, length(mv.xyz));
  float f = 0.9 + 0.1 * sin(uClock * 9.0 + position.x * 7.0) * sin(uClock * 6.1 + position.z * 3.0);
  vC = aC * f * (1.0 - smoothstep(45.0, 75.0, -mv.z));
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aLit * f * uWide * uScale / max(0.1, -mv.z);
}`,
      fragmentShader: `varying vec3 vC;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = pow(max(0.0, 1.0 - d), 2.6);
  gl_FragColor = vec4(vC * a * 0.8 + vec3(1.0, 0.95, 0.8) * pow(max(0.0, 1.0 - d * 4.5), 1.5), 1.0);
  #include <colorspace_fragment>
}`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const pts = new THREE.Points(geo, this.lampMat);
    pts.frustumCulled = false;
    pts.renderOrder = 4;
    this.group.add(pts);
  }

  /** `pixels`: how many a thing one metre across fills at a metre off. */
  update(dt: number, clock: number, sim: Sim, eye: THREE.Vector3, pixels: number, dark: number) {
    this.group.visible = dark < 0.8;
    this.uniforms.clock.value = clock;
    this.uniforms.scale.value = pixels;
    const p = sim.player;
    this.uniforms.floor.value += (Math.max(0, this.arena.heightAt(eye.x, eye.z)) - this.uniforms.floor.value) * (Math.abs(eye.y - this.uniforms.floor.value) > 40 ? 1 : Math.min(1, dt * 2));
    // What has gone off since last time, and how far it carries.
    const bangs: { x: number; z: number; r: number }[] = [];
    let last = this.seenEffect;
    for (const e of sim.effects) {
      if (e.id <= this.seenEffect) continue;
      last = Math.max(last, e.id);
      if (e.kind === 'burst') bangs.push({ x: e.x, z: e.z, r: 7 + e.radius * 2.5 });
    }
    this.seenEffect = last;
    for (const d of this.arena.dug ?? []) bangs.push({ x: d.x, z: d.z, r: d.r * 5 });
    const scared = (x: number, z: number, shy: number): { x: number; z: number } | null => {
      for (const b of bangs) if ((b.x - x) ** 2 + (b.z - z) ** 2 < b.r * b.r) return b;
      if ((p.x - x) ** 2 + (p.z - z) ** 2 < shy * shy) return p;
      return null;
    };
    for (const h of this.herds.values()) {
      arrive(h);
      h.near = 0;
    }
    const look = Math.floor(clock * 60);
    for (const [k, b] of this.beasts.entries()) {
      const g = GAIT[b.kind]!;
      const h = this.herds.get(b.kind)!;
      const off = (b.x - eye.x) ** 2 + (b.z - eye.z) ** 2;
      let from = scared(b.x, b.z, g.shy);
      // (Soldiers too, but each beast only looks round for them now and then.)
      if (!from && (look + k * 7) % 23 === 0) from = sim.units.find((u) => u.state !== 'dead' && (u.x - b.x) ** 2 + (u.z - b.z) ** 2 < g.shy * g.shy * 0.6) ?? null;
      if (from) {
        b.fear = 2 + (k % 5) * 0.4;
        b.yaw = Math.atan2(b.x - from.x, b.z - from.z) + ((k % 3) - 1) * 0.4;
      }
      let sp = 0;
      if (b.fear > 0) {
        b.fear -= dt;
        sp = g.fast;
        if (b.fear <= 0) (b.wait = 2 + (k % 4)), (b.hx = b.x), (b.hz = b.z), (b.tx = b.x), (b.tz = b.z);
      } else if (b.wait > 0) {
        b.wait -= dt;
        if (b.wait <= 0) (b.tx = b.hx + (Math.random() - 0.5) * 12), (b.tz = b.hz + (Math.random() - 0.5) * 12);
      } else {
        const dx = b.tx - b.x;
        const dz = b.tz - b.z;
        if (dx * dx + dz * dz < 0.5) b.wait = 1.5 + Math.random() * 6;
        else {
          const to = Math.atan2(dx, dz) - b.yaw;
          b.yaw += Math.atan2(Math.sin(to), Math.cos(to)) * Math.min(1, dt * 3);
          sp = g.slow;
        }
      }
      if (sp > 0) {
        const nx = b.x + Math.sin(b.yaw) * sp * dt;
        const nz = b.z + Math.cos(b.yaw) * sp * dt;
        if (this.open(nx, nz)) (b.x = nx), (b.z = nz);
        else if (b.fear > 0) b.yaw += 1.3;
        else b.wait = 1;
        b.step += dt * Math.min(b.fear > 0 ? 21 : 9, sp * g.stride);
      }
      // (Too far off to be seen: not drawn at all. Nor right in front of the lens while a scene's playing.)
      if (off > 62 * 62 || (sim.cut && off < 25)) continue;
      // At a bolt it bounds (hares and frogs never do anything else): off the ground once a stride, up at the front and
      // then at the back. Stood still, it has its head down in the grass for a while, or looks about.
      const bound = b.fear > 0 || b.kind === 'hare' || b.kind === 'frog';
      const ease = Math.min(1, dt * 5);
      b.amp += ((sp > 0 ? (b.fear > 0 ? 0.85 : bound ? 0.6 : 0.38) : 0) - b.amp) * ease;
      const idle = Math.sin(clock * 0.35 + k * 2.4);
      const eats = b.kind === 'sheep' || b.kind === 'horse' || b.kind === 'hare';
      b.dip += ((sp > 0 ? (b.fear > 0 ? -0.12 : 0) : eats && idle > -0.2 ? 0.9 + 0.1 * Math.sin(clock * 5 + k) : 0) - b.dip) * ease * 0.5;
      b.turn += ((sp > 0 || b.dip > 0.4 ? 0 : 0.7 * Math.sin(Math.floor(clock * 0.45 + k * 0.37) * 2.3 + k)) - b.turn) * ease * 0.7;
      const n = h.near++;
      h.moves.setXYZW(n, b.step, bound ? -b.amp : b.amp, b.dip, b.turn);
      const air = Math.max(0, Math.sin(b.step + 0.6));
      const hop = sp > 0 && bound ? air * g.hop * (b.fear > 0 ? 1 : 0.35) : 0;
      this.e.set(bound ? -Math.cos(b.step + 0.6) * 0.2 * b.amp : 0, b.yaw, 0, 'YXZ');
      h.mesh.setMatrixAt(n, this.m.compose(this.v.set(b.x, this.arena.heightAt(b.x, b.z) + hop, b.z), this.q.setFromEuler(this.e), this.s.setScalar((g.size ?? 1) * (0.9 + (b.i % 4) * 0.07))));
    }
    for (const b of this.birds) {
      const def = BIRD[b.kind]!;
      const h = this.herds.get(b.kind)!;
      const { foot } = h;
      let beat = 0;
      let late = 0;
      let roll = 0;
      let tip = 0;
      const down = b.aloft <= 0;
      if (down) {
        // On the ground, pecking about.
        const from = scared(b.x, b.z, 9);
        b.y = this.arena.heightAt(b.x, b.z) + foot * 0.92;
        // (A peck or two, and then a look round.)
        const t = (clock * 0.8 + b.phase) % 3;
        tip = t < 1 ? 0.75 * Math.abs(Math.sin(t * TAU)) : b.kind === 'dove' ? -0.35 : -0.25;
        if (from) {
          b.aloft = 9 + Math.random() * 8;
          b.yaw = Math.atan2(b.x - from.x, b.z - from.z) + (Math.random() - 0.5);
          b.cx = b.x + Math.sin(b.yaw) * 20;
          b.cz = b.z + Math.cos(b.yaw) * 20;
          b.a = Math.atan2(b.x - b.cx, b.z - b.cz);
        } else if (Math.random() < dt * 0.4) b.yaw += (Math.random() - 0.5) * 2;
      } else {
        b.aloft -= dt;
        const landing = def.lands && b.aloft < 4;
        b.a += (dt * def.speed) / def.wide;
        const R = landing ? Math.max(1, def.wide * b.aloft * 0.25) : def.wide * (0.8 + 0.2 * Math.sin(b.phase + clock * 0.3));
        const tx = b.cx + Math.sin(b.a) * R;
        const tz = b.cz + Math.cos(b.a) * R;
        const g = Math.max(0, this.arena.heightAt(b.x, b.z));
        const ty = g + (landing ? Math.max(foot, b.lift * b.aloft * 0.2) : b.lift + Math.sin(clock * 0.8 + b.phase));
        const dx = tx - b.x;
        const dz = tz - b.z;
        const d = Math.hypot(dx, dz) || 1;
        const step = Math.min(d, def.speed * 1.25 * dt);
        const turn = Math.atan2(dx, dz) - b.yaw;
        const by = Math.atan2(Math.sin(turn), Math.cos(turn));
        b.yaw += by * Math.min(1, dt * 5);
        roll = -Math.max(-0.7, Math.min(0.7, by * 1.5)) - 0.25;
        b.x += (dx / d) * step;
        b.z += (dz / d) * step;
        b.y += Math.max(-5 * dt, Math.min(6.5 * dt, ty - b.y));
        const climbing = ty - b.y > 0.6;
        // (Beating to climb and to come down; in between, now and then, it only glides.)
        const works = climbing || (landing && b.aloft < 1.2) || Math.sin(clock * 0.9 + b.phase) > (def.beat < 6 ? 0.45 : -0.2);
        beat = works ? Math.sin(clock * def.beat + b.phase) : 0.12;
        late = works ? Math.sin(clock * def.beat + b.phase - 0.9) * 1.15 : 0.2;
        tip = landing ? -0.35 * Math.max(0, 1 - b.aloft) : climbing ? -0.3 : 0;
        if (b.aloft <= 0 && !this.open(b.x, b.z)) b.aloft = 5;
      }
      b.fold += ((down ? 1 : 0) - b.fold) * Math.min(1, dt * (down ? 5 : 14));
      b.tip += (tip - b.tip) * Math.min(1, dt * 9);
      if ((b.x - eye.x) ** 2 + (b.z - eye.z) ** 2 > 85 * 85) continue;
      const n = h.near++;
      h.moves.setXYZ(n, beat, late, b.fold);
      this.e.set(b.tip, b.yaw, roll, 'YXZ');
      h.mesh.setMatrixAt(n, this.m.compose(this.v.set(b.x, b.y, b.z), this.q.setFromEuler(this.e), this.s.setScalar(1)));
    }
    for (const h of this.herds.values()) {
      h.mesh.count = h.near;
      h.mesh.instanceMatrix.needsUpdate = h.moves.needsUpdate = true;
    }
    for (const s of this.stacks) {
      s.next -= dt;
      if (s.next > 0) continue;
      s.next = 0.45 + Math.random() * 0.35;
      const d = (s.x - eye.x) ** 2 + (s.z - eye.z) ** 2;
      if (s.o.broken || d > 60 * 60) continue;
      this.particles.emit({ x: s.x, y: s.y, z: s.z, vx: 0.5, vy: 1.1, vz: 0.2, spread: 0.2, life: 4, size: 0.7, grow: 2.6, color: '#e8e4e0', fadeTo: '#b8b4b8', alpha: 0.32, gravity: -0.3, drag: 0.3, glow: false });
    }
    // A fish jumps.
    this.fishAt -= dt;
    if (this.fishAt < 0 && this.pools.length) {
      this.fishAt = 1.2 + Math.random() * 3;
      const f = this.pools[Math.floor(Math.random() * this.pools.length)];
      if ((f.x - eye.x) ** 2 + (f.z - eye.z) ** 2 < 40 * 40) this.particles.burst(f.x, 0.1, f.z, 9, 2.4, { life: 0.6, size: 0.16, color: '#eafcff', gravity: 9, drag: 0.5, glow: false });
    }
    this.lamps.forEach((l, i) => {
      const lit = l.o?.broken ? 0 : 1;
      if (this.lampSize!.array[i] === lit) return;
      this.lampSize!.setX(i, lit);
      this.lampSize!.needsUpdate = true;
    });
  }
}
