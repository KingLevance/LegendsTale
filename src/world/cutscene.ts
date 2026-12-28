/* How a special move's cutaway is shown: the camera placed where the script says (and gliding back to you after), the
   light going out of the world, a white flash, a frame of pure tone, speed lines and a punch of the lens; the props
   (a sun, a black hole, a blade as long as a tower, ice, thunderheads, a book the size of a house); and the cards,
   sparks, lights and lightning the script asks for. The scene calls this each frame; the script (moves.ts) only says
   what is so, and this makes it seen. */
import * as THREE from 'three';
import { NOISE } from './noise';
import type { Cue, CutProp, PropOwner, Cut, Feel, PropKind } from './cutaway';
import { emptyFeel, emptyProps } from './cutaway';
import { CardSprite, FxCards } from './fxkit';
import { groundIs } from './lie';
import type { Glow, Lighting } from './lighting';
import { lookFor } from './props2';
import { terrain } from './props3';
import { styleOf } from './sigil';
import type { Sim } from './sim';
import type { Bolts, Particles } from './vfx';

export const BASE_FOV = 62;

/** What the scene does for a script: animate someone, burn the ground, make a sound. */
export interface Hooks {
  anim(who: 'hero' | number, clip: string, dur: number, hold: boolean): void;
  scorch(x: number, z: number, r: number): void;
  sound(id: string, x: number, z: number, reach: number, vol: number): void;
}
/** Seconds to glide back to the game's camera when it's over. */
const RETURN = 0.75;

// A soft shell: bright where it faces you (a beam's core) or at its rim (a dome, a halo's edge). A beam is a tube, and
// looked at from one end (as you see your own, from behind your shoulder) no part of a tube faces you: `uAxial` is how
// bright it stays all the same when you look along it.
// It isn't still: energy runs through it, a flowing grain of brighter and darker, with white-hot veins where the
// flow folds (noise in the shape's own space, so it's as coarse on a dome as on an orb).
const SOFT_VERT = `
varying vec3 vN;
varying vec3 vV;
varying vec3 vA;
varying vec3 vP;
uniform float uPush;
void main() {
  vP = position;
  vec4 mv = modelViewMatrix * vec4(position + normal * uPush, 1.0);
  vN = normalize(normalMatrix * normal);
  vA = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));
  vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;
const SOFT_FRAG = `
uniform vec3 uColor;
uniform float uAlpha;
uniform float uPow;
uniform float uRim;
uniform float uAxial;
uniform float uTime;
uniform float uFlow;
uniform float uGrain;
varying vec3 vN;
varying vec3 vV;
varying vec3 vA;
varying vec3 vP;
float hash3(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float noise3(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1.0, 0.0, 0.0)), f.x), mix(hash3(i + vec3(0.0, 1.0, 0.0)), hash3(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(hash3(i + vec3(0.0, 0.0, 1.0)), hash3(i + vec3(1.0, 0.0, 1.0)), f.x), mix(hash3(i + vec3(0.0, 1.0, 1.0)), hash3(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}
void main() {
  vec3 v = normalize(vV);
  float f = abs(dot(normalize(vN), v));
  float a = mix(pow(f, uPow), pow(1.0 - f, 2.2) * 1.4, uRim);
  a = max(a, uAxial * smoothstep(0.6, 0.95, abs(dot(normalize(vA), v))));
  vec3 q = vP * uGrain + vec3(0.0, -uTime * 1.3, uTime * 0.4);
  float n = noise3(q) * 0.65 + noise3(q * 2.3 + vec3(uTime * 0.7, 0.0, 0.0)) * 0.35;
  float vein = 1.0 - smoothstep(0.0, 0.07, abs(n - 0.5));
  a *= mix(1.0, 0.45 + 1.1 * n + 0.9 * vein, uFlow);
  vec3 col = mix(uColor * 1.5, vec3(1.6), vein * 0.55 * uFlow);
  gl_FragColor = vec4(col, a * uAlpha);
}`;
/** The clock every soft shell's flow runs on (shared: set once a frame, wherever one is coloured). */
const SOFT_TIME = { value: 0 };
function softMat(rim: number, pow = 1.4, axial = 0) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color() }, uAlpha: { value: 1 }, uPow: { value: pow }, uRim: { value: rim }, uAxial: { value: axial }, uTime: SOFT_TIME, uFlow: { value: 1 }, uGrain: { value: 2.6 }, uPush: { value: 0 } },
    vertexShader: SOFT_VERT,
    fragmentShader: SOFT_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: rim > 0.5 ? THREE.DoubleSide : THREE.FrontSide,
    fog: false,
  });
}
/** One of each kind of glow a special move is drawn with, for the scene to ready before a fight (see prewarm). */
export const warmCutMaterials = (): THREE.Material[] => [softMat(0), softMat(1)];
const setSoft = (m: THREE.ShaderMaterial, color: THREE.ColorRepresentation, alpha: number) => {
  SOFT_TIME.value = (performance.now() * 0.001) % 1000;
  (m.uniforms.uColor.value as THREE.Color).set(color);
  m.uniforms.uAlpha.value = alpha;
};

const UP = new THREE.Vector3(0, 1, 0);
const WHITE = new THREE.Color('#ffffff');

// Shapes, shared by every prop.
const SPHERE = new THREE.SphereGeometry(1, 28, 18);
const HALF_SPHERE = new THREE.SphereGeometry(1, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2);
/** A streak of light: a tube that swells out of nothing and thins away to nothing again at both ends, and dims toward
    them (its colours, for the core drawn with them), so no streak ends on a hard, flat cut. */
const STREAK_TUBE = (() => {
  const geo = new THREE.CylinderGeometry(1, 1, 1, 16, 24, true).translate(0, 0.5, 0);
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const y = Math.min(1, Math.max(0, pos.getY(i)));
    const f = Math.pow(Math.sin(Math.PI * y), 0.6);
    pos.setX(i, pos.getX(i) * f);
    pos.setZ(i, pos.getZ(i) * f);
    const b = Math.pow(Math.sin(Math.PI * y), 1.5);
    col.set([b, b, b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return geo;
})();
/** A column or beam of raw energy: many rings tall so its walls can boil, tapered at both ends. */
const FLOW_TUBE = new THREE.CylinderGeometry(1, 1, 1, 24, 48, true).translate(0, 0.5, 0);
const FLOW_VERT = `
uniform float uTime;
uniform float uLen;
uniform float uWobble;
uniform float uTaper;
varying vec2 vUv;
varying float vEdge;
void main() {
  vec3 p = position;
  float y = p.y;
  float a = atan(p.z, p.x);
  float L = y * uLen;
  // Its walls boil: bulges running along it and round it, never a clean tube.
  float w = 1.0 + uWobble * (0.22 * sin(L * 1.7 - uTime * 9.0 + a * 3.0) + 0.14 * sin(L * 4.3 + uTime * 6.0 - a * 5.0) + 0.08 * sin(L * 9.0 - uTime * 17.0));
  // Pinched at the ends, flared just off the foot.
  float ends = mix(1.0, smoothstep(0.0, 0.06, y) * (1.0 - smoothstep(1.0 - uTaper, 1.0, y)) * (1.0 + 0.4 * (1.0 - smoothstep(0.0, 0.18, y))), step(0.001, uTaper));
  p.xz *= w * max(ends, 0.05);
  vUv = vec2(a / 6.2832 + 0.5, L);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vEdge = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz)));
  gl_Position = projectionMatrix * mv;
}`;
const FLOW_FRAG = `
uniform float uTime;
uniform float uSpeed;
uniform float uAlpha;
uniform float uCore;
uniform vec3 uColor;
varying vec2 vUv;
varying float vEdge;
${NOISE}
void main() {
  // Tongues of it racing along its length, twisting and swaying as they go: long thin threads of light, finer ones in them.
  float run = vUv.y - uTime * uSpeed * 0.77;
  float sway = vUv.y * 0.05 + 0.32 * noise(vec2(run * 0.9, 3.0), 4096.0) + 0.1 * noise(vec2(run * 2.7, 8.0), 4096.0);
  float x = fract(vUv.x + sway);
  float n = noise(vec2(x * 7.0, run * 0.55), 7.0) * 0.45 + noise(vec2(x * 19.0, run * 0.9 + 5.0), 19.0) * 0.33 + noise(vec2(x * 47.0, run * 1.7 + 2.0), 47.0) * 0.22;
  float tongue = smoothstep(0.28, 0.78, n);
  // The core faces you white-hot; the edges are the colour, ragged where the tongues thin out.
  float face = pow(vEdge, 1.6);
  vec3 col = mix(uColor, vec3(1.0), clamp(face * uCore + tongue * 0.3, 0.0, 1.0));
  float a = (0.42 + 0.58 * tongue) * mix(0.55, 1.0, face) * uAlpha;
  gl_FragColor = vec4(col * a, a);
}`;
function flowMat(speed: number, core: number, wobble: number, taper: number) {
  return new THREE.ShaderMaterial({
    vertexShader: FLOW_VERT,
    fragmentShader: FLOW_FRAG,
    uniforms: { uTime: SOFT_TIME, uLen: { value: 1 }, uWobble: { value: wobble }, uTaper: { value: taper }, uSpeed: { value: speed }, uAlpha: { value: 1 }, uCore: { value: core }, uColor: { value: new THREE.Color() } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    fog: false,
  });
}
function setFlow(m: THREE.ShaderMaterial, color: THREE.ColorRepresentation, alpha: number, len: number) {
  (m.uniforms.uColor.value as THREE.Color).set(color);
  m.uniforms.uAlpha.value = alpha;
  m.uniforms.uLen.value = len;
}
const TAIL = new THREE.ConeGeometry(1, 1, 20, 1, true).rotateX(Math.PI).translate(0, 0.5, 0); // wide at its base, to a point
const ICE = new THREE.IcosahedronGeometry(1, 1);
/** A blade: a long diamond, widest near its hilt, flat across. */
const BLADE = (() => {
  const g = new THREE.OctahedronGeometry(1, 0);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    pos.setXYZ(i, pos.getX(i) * 0.5, y < 0 ? 0.1 + y * 0.1 : 0.1 + y * 0.9, pos.getZ(i) * 0.08);
  }
  g.computeVertexNormals();
  return g;
})();
/** Its crossguard: a short bar across the hilt, pointed at both ends. */
const GUARD = (() => {
  const g = new THREE.OctahedronGeometry(1, 0);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, pos.getX(i) * 1.5, 0.08 + pos.getY(i) * 0.035, pos.getZ(i) * 0.16);
  g.computeVertexNormals();
  return g;
})();
/** A rock: a lump, no two faces alike. */
const ROCK = (() => {
  const g = new THREE.IcosahedronGeometry(1, 1);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // (The same push for the same corner, whichever face it's on.)
    const n = Math.sin(Math.round(x * 7) * 12.9898 + Math.round(y * 7) * 78.233 + Math.round(z * 7) * 37.719) * 43758.5453;
    const k = 0.78 + 0.4 * (n - Math.floor(n));
    pos.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  return g;
})();
/** A crystal: six-sided, from its blunt end at 0 to its point at 1 along +y, widest a quarter of the way up. */
const CRYSTAL = (() => {
  const v: number[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const b = ((i + 1) / 6) * Math.PI * 2;
    const ax = Math.cos(a);
    const az = Math.sin(a);
    const bx = Math.cos(b);
    const bz = Math.sin(b);
    v.push(0, 1, 0, bx, 0.25, bz, ax, 0.25, az, 0, 0, 0, ax, 0.25, az, bx, 0.25, bz);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
})();
const PAGE = new THREE.PlaneGeometry(0.42, 0.56);
const PAGES = 110;

/** The view of one prop slot: whatever it was last asked to be (each kind built the first time it's needed). */
interface Look {
  obj: THREE.Object3D;
  pose(pr: CutProp, t: number, camera: THREE.Camera, cut: PropOwner): void;
}

const FLAT_ICE = new THREE.MeshPhongMaterial({ color: '#d8f6ff', emissive: '#6fd3ff', emissiveIntensity: 0.35, specular: '#ffffff', shininess: 90, flatShading: true, transparent: true, opacity: 0.9 });

export class CutStage {
  readonly group = new THREE.Group();
  private cards: FxCards;
  /** The props' looks, by kind: as many of each as have ever been wanted at once (see STOCK). */
  private pool = new Map<PropKind, Look[]>();
  private used = new Map<PropKind, number>();
  private shells: THREE.Mesh[] = [];
  private shellMat = new THREE.MeshPhongMaterial({ color: '#cff4ff', emissive: '#7fdcff', emissiveIntensity: 0.45, specular: '#ffffff', shininess: 100, flatShading: true, transparent: true, opacity: 0.5, depthWrite: false });
  /** Lightning the script asked for, each kept crackling for its life. */
  private bolts: { x: number; y: number; z: number; x2: number; y2: number; z2: number; color: string; width: number; life: number; age: number; seed: number }[] = [];
  /** Straight cuts of light, each thinning away. */
  private streaks: { outer: THREE.Mesh; inner: THREE.Mesh; q: (Extract<Cue, { type: 'streak' }> & { age: number }) | null }[] = [];
  private nextStreak = 0;
  /** Over the lens: a white flash, a frame of pure tone, and speed lines. */
  private flashMesh: THREE.Mesh;
  private frameMesh: THREE.Mesh;
  private invertMesh: THREE.Mesh;
  private impactLen = 0;
  private linesMesh: THREE.Mesh;
  private feel: Feel = emptyFeel();
  /** The camera when the cut ended, gliding back from it to the game's. */
  private last: { pos: THREE.Vector3; quat: THREE.Quaternion; fov: number } | null = null;
  private back = 1;
  private was = false;
  private seed = 1;
  private tmp = new THREE.Vector3();
  private tmp2 = new THREE.Vector3();
  private tmpQ = new THREE.Quaternion();
  private col = new THREE.Color();
  /** The move playing now (or last played: kept for the glide back). */
  cut: Cut | null = null;

  constructor(scene: THREE.Scene, camera: THREE.PerspectiveCamera, later = false) {
    this.cards = new FxCards(440, later);
    scene.add(this.group, this.cards.group, camera);
    // What the spells show all the time is made now (and so readied with everything else, behind the loading screen),
    // not the first time a spell wants it.
    for (const [kind, n] of Object.entries(STOCK) as [PropKind, number][]) {
      const list: Look[] = [];
      for (let i = 0; i < n; i++) {
        const look = build(kind);
        look.obj.visible = false;
        this.group.add(look.obj);
        list.push(look);
      }
      this.pool.set(kind, list);
    }
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(ICE, this.shellMat);
      m.visible = false;
      m.renderOrder = 3;
      this.shells.push(m);
      this.group.add(m);
    }
    for (let i = 0; i < 24; i++) {
      const outer = new THREE.Mesh(STREAK_TUBE, softMat(0, 0.8));
      const inner = new THREE.Mesh(STREAK_TUBE, new THREE.MeshBasicMaterial({ color: '#ffffff', vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      outer.visible = inner.visible = false;
      outer.renderOrder = inner.renderOrder = 6;
      outer.frustumCulled = inner.frustumCulled = false;
      this.group.add(outer, inner);
      this.streaks.push({ outer, inner, q: null });
    }
    const overlay = (mat: THREE.Material, order: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), mat);
      m.position.z = -0.5;
      m.renderOrder = order;
      m.frustumCulled = false;
      m.visible = false;
      camera.add(m);
      return m;
    };
    this.flashMesh = overlay(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), 1001);
    this.frameMesh = overlay(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false }), 1002);
    // (White in, one minus what is there out: the picture's negative.)
    this.invertMesh = overlay(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthTest: false, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneMinusDstColorFactor, blendDst: THREE.ZeroFactor }), 1003);
    this.linesMesh = new THREE.Mesh(speedLines(), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    this.linesMesh.position.z = -1;
    this.linesMesh.renderOrder = 1000;
    this.linesMesh.frustumCulled = false;
    this.linesMesh.visible = false;
    camera.add(this.linesMesh);
  }

  /** Whether a move is playing, or the camera is still gliding back from one. */
  get active() {
    return !!this.cut || this.back < 1;
  }

  /** Take what the script asked for this frame: effects to start, and the feel of the moment. `anim` plays an
      animation on the caster or someone caught. */
  take(sim: Sim, dt: number, P: Particles, light: Lighting, hooks: Hooks) {
    for (const q of sim.cues) this.cue(q, P, light, hooks);
    sim.cues.length = 0;
    const f = this.feel;
    const s = sim.feel;
    f.shake = Math.max(f.shake, s.shake);
    f.flash = Math.max(f.flash, s.flash);
    if (s.frame > 0) {
      f.frame = Math.max(f.frame, s.frame);
      f.frameTint = s.frameTint;
    }
    if (s.impact > f.impact) {
      f.impact = s.impact;
      this.impactLen = s.impact;
    }
    f.lines = Math.max(f.lines, s.lines);
    f.punch = Math.max(f.punch, s.punch);
    // (A spell's dusk is asked for every frame it lasts: it comes on and goes off gently.)
    f.dusk += (s.dusk - f.dusk) * Math.min(1, dt * (s.dusk > f.dusk ? 6 : 2.5));
    if (s.dusk > 0) f.duskTint = s.duskTint;
    Object.assign(s, emptyFeel());
    // The moment's feel dies away (in real time).
    f.flash *= Math.exp(-dt * 7);
    f.frame = Math.max(0, f.frame - dt);
    f.impact = Math.max(0, f.impact - dt);
    f.lines *= Math.exp(-dt * 3.5);
    f.punch *= Math.exp(-dt * 6);
    const shake = f.shake;
    f.shake = 0;
    return shake;
  }

  private cue(q: Cue, P: Particles, light: Lighting, hooks: Hooks) {
    switch (q.type) {
      case 'card':
        this.cards.add(q.card);
        break;
      case 'sparks':
        if (q.ring) P.ring(q.x, q.y, q.z, q.count, q.speed, q.emit);
        else P.burst(q.x, q.y, q.z, q.count, q.speed, q.emit);
        break;
      case 'light':
        light.flash(q.x, q.y, q.z, q.color, q.power * 9, q.reach, q.life);
        break;
      case 'bolt':
        if (this.bolts.length > 40) this.bolts.shift();
        this.bolts.push({ ...q, age: 0, seed: this.seed++ });
        break;
      case 'anim':
        hooks.anim(q.who, q.clip, q.dur, q.hold);
        break;
      case 'scorch':
        hooks.scorch(q.x, q.z, q.r);
        break;
      case 'sound':
        hooks.sound(q.id, q.x, q.z, q.reach, q.vol);
        break;
      case 'streak': {
        const s = this.streaks[this.nextStreak];
        this.nextStreak = (this.nextStreak + 1) % this.streaks.length;
        s.q = { ...q, age: 0 };
        break;
      }
    }
  }

  /** Make these many of each kind of prop now (see ready.ts), hidden until a move asks for them. */
  ready(list: [PropKind, number][], camera: THREE.Camera) {
    const [pr] = emptyProps(1);
    for (const [kind, n] of list) {
      const have = this.pool.get(kind) ?? [];
      this.pool.set(kind, have);
      while (have.length < n) {
        const look = build(kind);
        // (Asked for once with all it can have: a king's sword is only made when he first holds it.)
        if (kind === 'kingecho') look.pose(Object.assign(pr, { kind, nx: have.length, k: 1, m: 1 }), 0, camera, FLAT);
        if (kind === 'snowkin' || kind === 'echostone') look.pose(Object.assign(pr, { kind, m: have.length && kind === 'snowkin' ? -2 : -1 }), 0, camera, FLAT); // (-2: another wolf, and nothing else.)
        look.obj.visible = false;
        this.group.add(look.obj);
        have.push(look);
      }
    }
  }

  /** Each frame, before the camera's light is placed: the props, the frozen, the lightning, the cards. Returns lights
      for the scene to shine. */
  update(sim: Sim, camera: THREE.PerspectiveCamera, bolts: Bolts, P: Particles, dt: number, clock: number, extra: CutProp[] = []): Glow[] {
    const c = sim.cut;
    const glows: Glow[] = [];
    if (c) this.cut = c;
    terrain.at = (x, z) => sim.arena.heightAt(x, z);
    groundIs(sim.arena, c ? c.key : null, sim.time);
    // Props: the special move's, every spell's, and the spells' missiles in flight (`extra`).
    for (const list of this.pool.values()) for (const look of list) look.obj.visible = false;
    this.used.clear();
    const place = (pr: CutProp, owner: PropOwner) => {
      if (!pr.on) return;
      const n = this.used.get(pr.kind) ?? 0;
      let list = this.pool.get(pr.kind);
      if (!list) this.pool.set(pr.kind, (list = []));
      let look = list[n];
      if (!look) {
        look = build(pr.kind);
        list.push(look);
        this.group.add(look.obj);
      }
      this.used.set(pr.kind, n + 1);
      look.obj.visible = true;
      look.pose(pr, clock, camera, owner);
      if (pr.kind === 'orb' || pr.kind === 'comet' || pr.kind === 'rock') glows.push({ x: pr.x, y: pr.y, z: pr.z, color: pr.color, power: 40 * pr.a * Math.min(2, pr.r), reach: 12 + pr.r * 8 });
      else if ((pr.kind === 'beam' && !pr.m) || pr.kind === 'blade') glows.push({ x: (pr.x + pr.tx) / 2, y: (pr.y + pr.ty) / 2, z: (pr.z + pr.tz) / 2, color: pr.color, power: 30 * pr.a, reach: 18 });
      else if (pr.kind === 'void') glows.push({ x: pr.x, y: pr.y, z: pr.z, color: pr.color, power: 14 * pr.a, reach: 12 });
      else if (pr.kind === 'beast') glows.push({ x: pr.x, y: pr.y + pr.r * 0.6, z: pr.z, color: pr.color, power: 40 * pr.a, reach: 14 + pr.r * 1.5 });
      else if (pr.kind === 'titan') glows.push({ x: pr.x, y: pr.y + pr.r * 0.8, z: pr.z, color: pr.color, power: 4 * pr.a, reach: 6 + pr.r * 0.5 });
      else if (pr.kind === 'giant') glows.push({ x: pr.x, y: pr.y + pr.r * 0.6, z: pr.z, color: pr.color, power: 30 * pr.a, reach: 12 + pr.r });
      else if (pr.kind === 'planet') glows.push({ x: pr.x, y: pr.y, z: pr.z, color: pr.color, power: 18 * pr.a * pr.h, reach: 12 + pr.r * 2 });
      else if (pr.kind === 'serpent' || pr.kind === 'bow') glows.push({ x: pr.tx, y: pr.ty, z: pr.tz, color: pr.color, power: 34 * pr.a, reach: 16 + pr.r * 3 });
      else if (pr.kind === 'pillar') glows.push({ x: pr.x, y: pr.y + pr.h * 0.4, z: pr.z, color: pr.color, power: 34 * pr.a, reach: 10 + pr.h });
      // A falling star sheds embers (the bigger, the more).
      if ((pr.kind === 'comet' || pr.kind === 'rock') && dt > 0) {
        const n2 = Math.min(6, Math.ceil(pr.r * 3));
        for (let k = 0; k < n2; k++)
          P.emit({ x: pr.x, y: pr.y, z: pr.z, spread: pr.r * 1.4, life: 0.7, size: pr.r * 0.5, grow: 1.8, color: k % 2 ? '#ffffff' : pr.color, fadeTo: '#4a1a10', alpha: 0.9, drag: 2 });
      }
    };
    if (c) for (const pr of c.props) place(pr, c);
    if (sim.acts) for (const a of sim.acts) for (const pr of a.c.props) place(pr, a.c);
    for (const pr of extra) place(pr, FLAT);
    // The frozen, in ice.
    let n = 0;
    if (c) {
      for (const v of c.victims) {
        if (!v.iced || n >= this.shells.length) continue;
        const m = this.shells[n++];
        const s = v.u.def.scale;
        m.visible = true;
        m.position.set(v.u.x, v.u.y + s * 1.05, v.u.z);
        m.scale.set(0.85 * s, 1.35 * s, 0.85 * s);
        m.rotation.y = v.u.uid;
      }
    }
    // And whoever a spell has frozen solid (the ice thinning as they thaw).
    for (const u of sim.units) {
      const kept = u.state === 'dead' && (u.kept ?? 0) > 0;
      if ((!kept && (!u.frozen || u.state === 'dead')) || n >= this.shells.length) continue;
      const m = this.shells[n++];
      const sc = u.def.scale * (kept ? 0.94 : Math.min(1, 0.5 + u.frozen! * 2));
      m.visible = true;
      m.position.set(u.x, u.y + u.def.scale * 1.05, u.z);
      // (Closer about those Winterkeep keeps: there may be a dozen, stood all round you.)
      m.scale.set((kept ? 0.62 : 0.85) * sc, 1.35 * sc, (kept ? 0.62 : 0.85) * sc);
      m.rotation.y = u.uid;
    }
    for (let i = n; i < this.shells.length; i++) this.shells[i].visible = false;
    // The caster stays lit in the dark. (Plain light, in a world with no colour in it: or their face would be red.)
    if (c && c.dark > 0.05 && !c.hidden) {
      const p = sim.player;
      glows.push({ x: p.x + Math.sin(c.shot.yaw) * 1.6, y: p.y + c.lift + 2.4, z: p.z + Math.cos(c.shot.yaw) * 1.6, color: c.drained > 0.2 ? '#ffffff' : c.color, power: 10 * c.dark, reach: 8 });
    }
    // Lightning, crackling for its life (a new shape every few frames).
    for (const b of this.bolts) {
      b.age += dt;
      const k = b.age / b.life;
      const frame = Math.floor(clock * 20);
      const seed = (b.seed * 7919 + frame * 104729) % 2147483646;
      // A strike flashes: full bright on most frames, a dim flicker on some, and gone as it dies.
      const flick = ((seed * 48271) % 2147483646) / 2147483646 > 0.3 ? 1 : 0.35;
      bolts.draw(b.x, b.y, b.z, b.x2, b.y2, b.z2, b.color, Math.min(b.width, 0.35), seed + 1, (1 - k * k) * flick);
    }
    this.bolts = this.bolts.filter((b) => b.age < b.life);
    for (const s of this.streaks) {
      const q = s.q;
      s.outer.visible = s.inner.visible = !!q;
      if (!q) continue;
      q.age += dt;
      const k = q.age / q.life;
      if (k >= 1) {
        s.q = null;
        s.outer.visible = s.inner.visible = false;
        continue;
      }
      // Drawn on fast (from its start to its end), then thinning away.
      const on = Math.min(1, k * 6);
      const x2 = q.x + (q.x2 - q.x) * on;
      const y2 = q.y + (q.y2 - q.y) * on;
      const z2 = q.z + (q.z2 - q.z) * on;
      const w = q.width * (1 - k) * (1 - k);
      // (Never finer than can be drawn, or it breaks up into dots.)
      const least = (camera.position.distanceTo(this.tmp.set((q.x + x2) / 2, (q.y + y2) / 2, (q.z + z2) / 2)) * Math.tan((camera.fov * Math.PI) / 360)) / 300;
      span(s.outer, q.x, q.y, q.z, x2, y2, z2, Math.max(w * 2.4, least * 2));
      span(s.inner, q.x, q.y, q.z, x2, y2, z2, Math.max(w * 0.7, least));
      setSoft(s.outer.material as THREE.ShaderMaterial, q.color, 1 - k);
      (s.inner.material as THREE.MeshBasicMaterial).opacity = 1 - k * k;
    }
    this.cards.update(dt, camera);
    return glows;
  }

  /** Place the camera: on the script's shot while it plays, then gliding back to the game's (already placed, which
      this takes over from). Returns the field of view (for the particles' size). */
  aim(sim: Sim, camera: THREE.PerspectiveCamera, dt: number): number {
    const c = sim.cut;
    const f = this.feel;
    if (c) {
      const s = c.shot;
      const cp = Math.cos(s.pitch);
      const x = s.x + Math.sin(s.yaw) * cp * s.d;
      const z = s.z + Math.cos(s.yaw) * cp * s.d;
      let y = Math.max(s.y + Math.sin(s.pitch) * s.d, sim.arena.heightAt(x, z) + 0.35);
      // Nor behind a rise between it and what it's on: on rolling ground a low shot would be all hillside.
      const y0 = y;
      for (let i = 1; i <= 6; i++) {
        const k = i / 8;
        const need = (sim.arena.heightAt(x + (s.x - x) * k, z + (s.z - z) * k) - s.y * k) / (1 - k) + 0.5;
        if (need > y) y = need;
      }
      y = Math.min(y, y0 + 12);
      camera.position.set(x, y, z);
      camera.up.copy(UP);
      camera.lookAt(s.x, s.y, s.z);
      camera.rotateZ(s.roll);
      camera.fov = BASE_FOV + s.fov - f.punch * 9;
      this.was = true;
      this.back = 0;
    } else if (this.was) {
      // It's over: remember where the camera was, to glide back from.
      this.was = false;
      this.last = { pos: this.tmp.copy(camera.position).clone(), quat: camera.quaternion.clone(), fov: camera.fov };
      this.back = 0;
    }
    if (!c && this.last && this.back < 1) {
      // (The camera holds the game's pose now; glide from the last shot to it.)
      this.back = Math.min(1, this.back + dt / RETURN);
      const k = this.back * this.back * (3 - 2 * this.back);
      this.tmp2.copy(camera.position);
      camera.position.copy(this.last.pos).lerp(this.tmp2, k);
      this.tmpQ.copy(camera.quaternion);
      camera.quaternion.copy(this.last.quat).slerp(this.tmpQ, k);
      camera.fov = this.last.fov + (BASE_FOV - this.last.fov) * k;
      if (this.back >= 1) {
        this.last = null;
        this.cut = null;
      }
    } else if (!c) camera.fov = BASE_FOV - f.punch * 9;
    // Over the lens.
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    this.flashMesh.visible = f.flash > 0.01;
    (this.flashMesh.material as THREE.MeshBasicMaterial).opacity = Math.min(1, f.flash);
    this.frameMesh.visible = f.frame > 0;
    if (f.frame > 0) {
      const m = this.frameMesh.material as THREE.MeshBasicMaterial;
      m.color.set(f.frameTint);
      m.opacity = 0.92;
    }
    // Negative, picture, negative: the beats of an impact frame.
    const ph = this.impactLen > 0 ? 1 - f.impact / this.impactLen : 1;
    this.invertMesh.visible = f.impact > 0 && (ph < 0.4 || ph > 0.62);
    this.linesMesh.visible = f.lines > 0.02;
    if (this.linesMesh.visible) {
      this.linesMesh.scale.set(tan * camera.aspect, tan, 1);
      this.linesMesh.rotation.z = Math.random() * Math.PI * 2;
      (this.linesMesh.material as THREE.MeshBasicMaterial).opacity = Math.min(0.75, f.lines * 0.6);
    }
    camera.updateProjectionMatrix();
    return camera.fov;
  }

  /** How dark the world should be (0..1) and toward what colour. */
  darkness(): { k: number; tint: string; drain: number } {
    const c = this.cut;
    // (A spell's own dusk, when no special move is playing.)
    if (!c) return this.feel.dusk > 0.01 ? { k: this.feel.dusk, tint: this.feel.duskTint, drain: 0 } : { k: 0, tint: '#000000', drain: 0 };
    const here = this.back < 1 && this.last ? 1 - this.back : 1;
    return { k: c.dark * here, tint: c.tint, drain: c.drained * here };
  }

  /** How many cards are showing (for the readout). */
  get cardCount() {
    return this.cards.count;
  }

  clear() {
    this.cards.clear();
    this.bolts.length = 0;
    this.cut = null;
    this.last = null;
    this.back = 1;
    this.was = false;
  }

  dispose() {
    this.cards.dispose();
    this.shellMat.dispose();
    this.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | undefined;
      m?.dispose();
    });
  }
}

/** Speed lines: thin wedges from round the edge of the view in toward (not quite to) its middle. */
function speedLines() {
  const pos: number[] = [];
  const N = 64;
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + rnd() * 0.08;
    const r0 = 0.62 + rnd() * 0.35;
    const r1 = 2.6;
    const w = 0.012 + rnd() * 0.03;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    pos.push(ca * r0, sa * r0, 0, Math.cos(a - w) * r1, Math.sin(a - w) * r1, 0, Math.cos(a + w) * r1, Math.sin(a + w) * r1, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

/** Point an object's +y from one place to another, stretched to reach. */
function span(o: THREE.Object3D, x: number, y: number, z: number, tx: number, ty: number, tz: number, w: number) {
  const d = new THREE.Vector3(tx - x, ty - y, tz - z);
  const L = d.length() || 0.001;
  o.position.set(x, y, z);
  o.quaternion.setFromUnitVectors(UP, d.divideScalar(L));
  o.scale.set(w, L, w);
}

// ---------------------------------------------------------------------------------------------------------------------
// Each kind of prop.

/** How many of each are made before a fight (what the spells show all the time: more are made if ever wanted). */
const STOCK: Partial<Record<PropKind, number>> = { orb: 3, comet: 6, rock: 5, shard: 8, pillar: 3, spire: 16, dome: 2, circle: 3, beam: 2, cloud: 1 };
/** (For a prop nobody's script owns: a missile in flight.) */
const FLAT = { yaw: 0 };

function build(kind: PropKind): Look {
  const more = lookFor(kind, { softMat, setSoft, span });
  if (more) return more;
  switch (kind) {
    case 'rock':
      return rock();
    case 'shard':
      return shard();
    case 'pillar':
      return pillar();
    case 'orb':
      return orb();
    case 'void':
      return voidHeart();
    case 'beam':
      return beam();
    case 'comet':
      return comet();
    case 'circle':
      return circle();
    case 'blade':
      return blade();
    case 'dome':
      return dome();
    case 'cloud':
      return cloud();
    case 'tome':
      return tome();
    case 'pages':
      return pages();
    default:
      return orb();
  }
}

function orb(): Look {
  const g = new THREE.Group();
  // (Its heart is light, not a ball: bright through and soft at the edge, and seething.)
  const coreMat = softMat(0, 0.35);
  const core = new THREE.Mesh(SPHERE, coreMat);
  core.renderOrder = 5;
  const haloMat = softMat(0, 1.1);
  const halo = new THREE.Mesh(SPHERE, haloMat);
  halo.renderOrder = 4;
  const glowS = new CardSprite();
  const star = new CardSprite();
  const flame = new CardSprite();
  g.add(core, halo, glowS.mesh, star.mesh, flame.mesh);
  const c = new THREE.Color();
  return {
    obj: g,
    pose(pr, t, camera) {
      core.position.set(pr.x, pr.y, pr.z);
      core.scale.setScalar(pr.r * 0.55);
      setSoft(coreMat, c.set(pr.color).lerp(WHITE, 0.7), pr.a);
      halo.position.copy(core.position);
      halo.scale.setScalar(pr.r);
      setSoft(haloMat, pr.color, pr.a);
      c.set(pr.color);
      glowS.show('light', pr.x, pr.y, pr.z, pr.r * 3.6, c, pr.a * 0.9, camera, { hot: 0.5 });
      star.show('star', pr.x, pr.y, pr.z, pr.r * 2.6, c, pr.a * 0.55, camera, { rot: t * 0.5, hot: 0.8 });
      flame.show('flame', pr.x, pr.y, pr.z, pr.r * 2.3, c, pr.a * 0.5, camera, { rot: -t * 1.3, hot: 0.6 });
    },
  };
}

function voidHeart(): Look {
  const g = new THREE.Group();
  const holeMat = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, fog: false });
  const hole = new THREE.Mesh(SPHERE, holeMat);
  hole.renderOrder = 6;
  const rimMat = softMat(1);
  const rim = new THREE.Mesh(SPHERE, rimMat);
  rim.renderOrder = 7;
  const lens = new CardSprite(false, 4);
  const disc = new CardSprite(false, 8);
  const disc2 = new CardSprite(false, 8);
  const ring = new CardSprite(false, 8);
  g.add(lens.mesh, hole, rim, disc.mesh, disc2.mesh, ring.mesh);
  return {
    obj: g,
    pose(pr, t, camera) {
      hole.position.set(pr.x, pr.y, pr.z);
      hole.scale.setScalar(pr.r);
      holeMat.opacity = pr.a;
      rim.position.copy(hole.position);
      rim.scale.setScalar(pr.r * 1.12);
      setSoft(rimMat, pr.color, pr.a);
      lens.show('light', pr.x, pr.y, pr.z, pr.r * 7, pr.color, 0.35 * pr.a, camera);
      disc.show('twirl', pr.x, pr.y, pr.z, pr.r * 4.2, pr.color, pr.a, camera, { rot: t * 4, hot: 1 });
      disc2.show('twirl', pr.x, pr.y, pr.z, pr.r * 3.1, '#ffffff', pr.a * 0.6, camera, { rot: -t * 6 + 1, hot: 1 });
      ring.show('ring', pr.x, pr.y, pr.z, pr.r * 2.5, pr.color, pr.a * 0.8, camera, { rot: t, hot: 0.9 });
    },
  };
}

function beam(): Look {
  const g = new THREE.Group();
  const outerMat = flowMat(6, 0.6, 1, 0.08);
  const innerMat = flowMat(10, 1, 0.5, 0.05);
  const outer = new THREE.Mesh(FLOW_TUBE, outerMat);
  const inner = new THREE.Mesh(FLOW_TUBE, innerMat);
  outer.renderOrder = inner.renderOrder = 5;
  const end = new CardSprite();
  const start = new CardSprite();
  g.add(outer, inner, end.mesh, start.mesh);
  return {
    obj: g,
    pose(pr, t, camera) {
      span(outer, pr.x, pr.y, pr.z, pr.tx, pr.ty, pr.tz, pr.r);
      span(inner, pr.x, pr.y, pr.z, pr.tx, pr.ty, pr.tz, pr.r * 0.4);
      const len = outer.scale.y / Math.max(0.05, pr.r);
      setFlow(outerMat, pr.color, pr.a * 0.9, len);
      setFlow(innerMat, '#ffffff', pr.a, len * 2.5);
      // Each end is somewhere: a burst of light where it starts and where it lands. (`m` 1: one of many from the same
      // place, so only where it lands; 2: a plain thread, with neither.)
      end.show('light', pr.tx, pr.ty, pr.tz, pr.r * 6 + 1, pr.color, pr.a * Math.min(1, 2 - pr.m), camera, { hot: 1 });
      start.show('light', pr.x, pr.y, pr.z, pr.r * 4 + 0.6, pr.color, pr.a * 0.8 * Math.max(0, 1 - pr.m), camera, { hot: 0.9 });
    },
  };
}

function comet(): Look {
  const g = new THREE.Group();
  const head = orb();
  const tailMat = softMat(0, 1);
  const coreTailMat = softMat(0, 2.2);
  const tail = new THREE.Mesh(TAIL, tailMat);
  const coreTail = new THREE.Mesh(TAIL, coreTailMat);
  tail.renderOrder = coreTail.renderOrder = 4;
  g.add(head.obj, tail, coreTail);
  const d = new THREE.Vector3();
  return {
    obj: g,
    pose(pr, t, camera, cut) {
      head.pose(pr, t, camera, cut);
      // The tail streams back, away from where it's going.
      d.set(pr.x - pr.tx, pr.y - pr.ty, pr.z - pr.tz).normalize();
      const L = pr.r * 9;
      span(tail, pr.x, pr.y, pr.z, pr.x + d.x * L, pr.y + d.y * L, pr.z + d.z * L, pr.r * 1.05);
      span(coreTail, pr.x, pr.y, pr.z, pr.x + d.x * L * 0.7, pr.y + d.y * L * 0.7, pr.z + d.z * L * 0.7, pr.r * 0.5);
      setSoft(tailMat, pr.color, pr.a * 0.9);
      setSoft(coreTailMat, '#fff4d8', pr.a);
    },
  };
}

const back3 = new THREE.Vector3();
function rock(): Look {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhongMaterial({ color: '#2a1a14', emissive: '#ff5a1c', emissiveIntensity: 0.2, flatShading: true, shininess: 6 });
  const stone = new THREE.Mesh(ROCK, mat);
  const tailMat = softMat(0, 1);
  const coreTailMat = softMat(0, 2.2);
  const tail = new THREE.Mesh(TAIL, tailMat);
  const coreTail = new THREE.Mesh(TAIL, coreTailMat);
  tail.renderOrder = coreTail.renderOrder = 4;
  const glowS = new CardSprite();
  const flame = new CardSprite();
  const blaze = new CardSprite();
  g.add(stone, tail, coreTail, glowS.mesh, flame.mesh, blaze.mesh);
  return {
    obj: g,
    pose(pr, t, camera) {
      stone.position.set(pr.x, pr.y, pr.z);
      stone.scale.setScalar(pr.r);
      stone.rotation.set(t * 3.1, t * 2.3, t * 1.7);
      mat.emissive.set(pr.color);
      // Its fire streams back, away from where it's going.
      const d = back3.set(pr.x - pr.tx, pr.y - pr.ty, pr.z - pr.tz).normalize();
      const L = pr.r * 11;
      span(tail, pr.x, pr.y, pr.z, pr.x + d.x * L, pr.y + d.y * L, pr.z + d.z * L, pr.r * 1.3);
      span(coreTail, pr.x, pr.y, pr.z, pr.x + d.x * L * 0.6, pr.y + d.y * L * 0.6, pr.z + d.z * L * 0.6, pr.r * 0.62);
      setSoft(tailMat, pr.color, pr.a * 0.85);
      setSoft(coreTailMat, '#fff0c0', pr.a);
      glowS.show('light', pr.x, pr.y, pr.z, pr.r * 5.5, pr.color, pr.a * 0.9, camera, { hot: 0.6 });
      flame.show('flame', pr.x + d.x * pr.r * 0.6, pr.y + d.y * pr.r * 0.6, pr.z + d.z * pr.r * 0.6, pr.r * 3.6, pr.color, pr.a * 0.9, camera, { rot: t * 5, hot: 0.8 });
      blaze.show('light', pr.x + d.x * pr.r * 1.8, pr.y + d.y * pr.r * 1.8, pr.z + d.z * pr.r * 1.8, pr.r * 4.4, pr.color, pr.a * 0.9, camera, { book: 'blast', frame: (t * 22) % 9, rot: t * 2, hot: 0.9 });
    },
  };
}

function shard(): Look {
  const g = new THREE.Group();
  const mat = FLAT_ICE.clone();
  mat.emissiveIntensity = 0.8;
  const ice = new THREE.Mesh(CRYSTAL, mat);
  const tailMat = softMat(0, 1.2);
  const tail = new THREE.Mesh(TAIL, tailMat);
  tail.renderOrder = 4;
  const glowS = new CardSprite();
  const glint = new CardSprite();
  g.add(ice, tail, glowS.mesh, glint.mesh);
  return {
    obj: g,
    pose(pr, t, camera) {
      // From its blunt end, a quarter of its length behind (x,y,z), to its point ahead.
      const d = back3.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z).normalize();
      const L = Math.max(0.01, pr.h);
      const bx = pr.x - d.x * L * 0.25;
      const by = pr.y - d.y * L * 0.25;
      const bz = pr.z - d.z * L * 0.25;
      const px = pr.x + d.x * L * 0.75;
      const py = pr.y + d.y * L * 0.75;
      const pz = pr.z + d.z * L * 0.75;
      span(ice, bx, by, bz, px, py, pz, pr.r);
      mat.emissive.set(pr.color);
      mat.opacity = 0.92 * pr.a;
      const back = Math.min(L * 2.2, 8);
      span(tail, bx, by, bz, bx - d.x * back, by - d.y * back, bz - d.z * back, pr.r * 0.9);
      // (`k`: hanging still, so with no tail to it.)
      setSoft(tailMat, pr.color, pr.a * 0.55 * (1 - pr.k));
      glowS.show('light', pr.x, pr.y, pr.z, pr.r * 5 + L * 0.6, pr.color, pr.a * 0.55, camera, { hot: 0.5 });
      glint.show('glint', px, py, pz, pr.r * 3.2, '#ffffff', pr.a * (0.6 + 0.4 * Math.sin(t * 31)), camera, { rot: t * 3, hot: 1 });
    },
  };
}

function pillar(): Look {
  const g = new THREE.Group();
  const outerMat = flowMat(3, 0.5, 1, 0.35);
  const innerMat = flowMat(5, 1, 0.6, 0.3);
  const outer = new THREE.Mesh(FLOW_TUBE, outerMat);
  const inner = new THREE.Mesh(FLOW_TUBE, innerMat);
  outer.renderOrder = inner.renderOrder = 4;
  // (Flames: a roar of them at the foot, and one long tongue drawn the whole height. Several cards stacked up it read
  // as a string of fireballs, not a column.)
  const fires = [new CardSprite(), new CardSprite(), new CardSprite()];
  const base = new CardSprite(false, 4);
  const ring = new CardSprite(false, 4);
  g.add(outer, inner, base.mesh, ring.mesh, ...fires.map((f) => f.mesh));
  return {
    obj: g,
    pose(pr, t, camera) {
      const h = Math.max(0.01, pr.h);
      span(outer, pr.x, pr.y, pr.z, pr.x, pr.y + h, pr.z, pr.r);
      span(inner, pr.x, pr.y, pr.z, pr.x, pr.y + h, pr.z, pr.r * 0.42);
      // (It thins away into the air at the top rather than ending in a flat lid.)
      setFlow(outerMat, pr.color, pr.a * 0.75, h / Math.max(0.05, pr.r));
      setFlow(innerMat, '#fff6d8', pr.a * 0.8, (h / Math.max(0.05, pr.r)) * 2);
      // Flames up its length, turned to the camera.
      const yaw = Math.atan2(camera.position.x - pr.x, camera.position.z - pr.z);
      const foot = pr.r * 3.6;
      fires[0].show('light', pr.x, pr.y + foot * 0.45, pr.z, foot, pr.color, pr.a, camera, { book: 'fire', frame: (t * 26) % 32, face: 'yaw', yaw, tall: 1.1, hot: 0.85 });
      fires[1].show('light', pr.x, pr.y + foot * 0.4, pr.z, foot * 0.8, pr.color, pr.a * 0.8, camera, { book: 'fire', frame: (t * 26 + 13) % 32, face: 'yaw', yaw: yaw + 0.6, tall: 1.3, hot: 0.85 });
      const w = pr.r * 2.4;
      fires[2].show('light', pr.x, pr.y + h * 0.5, pr.z, w, pr.color, pr.a * 0.55, camera, { book: 'fire', frame: (t * 22 + 7) % 32, face: 'yaw', yaw, tall: Math.max(1, (h * 0.95) / w), hot: 0.8 });
      base.show('light', pr.x, pr.y + 0.1, pr.z, pr.r * 6, pr.color, pr.a * 0.8, camera, { face: 'ground', hot: 0.7 });
      ring.show('thickRing', pr.x, pr.y + 0.12, pr.z, pr.r * 3.2, pr.color, pr.a, camera, { face: 'ground', rot: t * 3, hot: 0.9 });
    },
  };
}

function circle(): Look {
  const g = new THREE.Group();
  // (Drawn by the shader, so it's sharp however wide it is and however near: see sigil.ts. Its layers turn by themselves.)
  const sigil = new CardSprite(false, 4, true);
  const wash = new CardSprite(false, 4);
  g.add(wash.mesh, sigil.mesh);
  return {
    obj: g,
    pose(pr, t, camera) {
      wash.show('light', pr.x, pr.y, pr.z, pr.r * 2.6, pr.color, pr.a * 0.3, camera, { face: 'ground' });
      sigil.show('sigil', pr.x, pr.y + 0.03, pr.z, pr.r * 2.1, pr.color, pr.a, camera, { face: 'ground', hot: 0.7, body: 0.55, t, style: styleOf(pr.color) });
    },
  };
}

function blade(): Look {
  const g = new THREE.Group();
  const coreMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, fog: false });
  const edgeMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, fog: false });
  const glowMat = softMat(0, 0.8);
  // A sword, not a glow: a white-hot spine inside a coloured blade with a crossguard, and only a thin halo round it.
  const edge = new THREE.Mesh(BLADE, edgeMat);
  const core = new THREE.Mesh(BLADE, coreMat);
  const guard = new THREE.Mesh(GUARD, edgeMat);
  const halo = new THREE.Mesh(BLADE, glowMat);
  halo.renderOrder = 5;
  const glints = [new CardSprite(), new CardSprite()];
  g.add(edge, core, guard, halo, ...glints.map((s) => s.mesh));
  const c = new THREE.Color();
  return {
    obj: g,
    pose(pr, t, camera) {
      const L = Math.hypot(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z);
      span(edge, pr.x, pr.y, pr.z, pr.tx, pr.ty, pr.tz, pr.r);
      span(core, pr.x, pr.y, pr.z, pr.tx, pr.ty, pr.tz, pr.r * 0.42);
      core.scale.z = pr.r * 1.3;
      span(guard, pr.x, pr.y, pr.z, pr.tx, pr.ty, pr.tz, pr.r);
      guard.scale.y = Math.min(L, pr.r * 6);
      span(halo, pr.x, pr.y, pr.z, pr.tx, pr.ty, pr.tz, pr.r * 1.45);
      halo.scale.y = L * 1.04;
      edgeMat.color.set(pr.color).lerp(WHITE, 0.25);
      edgeMat.opacity = pr.a;
      coreMat.color.set(pr.color).lerp(WHITE, 0.92);
      coreMat.opacity = pr.a;
      setSoft(glowMat, pr.color, pr.a * 0.45);
      c.set(pr.color);
      // A glint at the hilt and one running up the blade.
      const run = (t * 1.6) % 1;
      glints.forEach((s, i) => {
        const k = i === 0 ? 0.02 : 0.15 + run * 0.85;
        s.show('light', pr.x + (pr.tx - pr.x) * k, pr.y + (pr.ty - pr.y) * k, pr.z + (pr.tz - pr.z) * k, pr.r * (i === 0 ? 3.2 : 2.2), c, pr.a * (i === 0 ? 0.6 : 0.5 * (1 - run)), camera, { hot: 0.8 });
      });
    },
  };
}

function dome(): Look {
  const mat = softMat(1);
  const m = new THREE.Mesh(HALF_SPHERE, mat);
  m.renderOrder = 5;
  return {
    obj: m,
    pose(pr) {
      m.position.set(pr.x, pr.y, pr.z);
      m.scale.setScalar(pr.r);
      setSoft(mat, pr.color, pr.a);
    },
  };
}

function cloud(): Look {
  const g = new THREE.Group();
  const puffs = Array.from({ length: 12 }, () => new CardSprite(true, 3));
  const lights = Array.from({ length: 5 }, () => new CardSprite(false, 4));
  g.add(...lights.map((s) => s.mesh), ...puffs.map((s) => s.mesh));
  return {
    obj: g,
    pose(pr, t, camera) {
      puffs.forEach((s, i) => {
        const a = i * 2.39996 + t * 0.15;
        const r = i === 0 ? 0 : pr.r * (0.3 + 0.5 * ((i * 0.618) % 1));
        s.show('smoke', pr.x + Math.sin(a) * r, pr.y + Math.sin(i * 1.7) * 0.8, pr.z + Math.cos(a) * r, pr.r * (0.9 - 0.03 * i), '#2a2838', pr.a * 0.95, camera, { rot: i + t * 0.2 * (i % 2 ? 1 : -1) });
      });
      // Lit from inside: flickering, and all white when it's about to break.
      lights.forEach((s, i) => {
        const flick = Math.max(0, Math.sin(t * (13 + i * 3.7) + i * 2)) ** 6;
        const a = i * 1.9 + t * 0.3;
        const r = pr.r * 0.4;
        s.show('light', pr.x + Math.sin(a) * r, pr.y - 0.5, pr.z + Math.cos(a) * r, pr.r * 1.2, pr.color, pr.a * (0.15 + 0.6 * flick + 1.2 * pr.h), camera, { hot: 0.7 });
      });
    },
  };
}

const TOME_TINT = new THREE.Color();
function tome(): Look {
  const g = new THREE.Group();
  const cover = new THREE.MeshPhongMaterial({ color: '#4a2f5e', emissive: '#22102e', specular: '#ffffff', shininess: 40 });
  const paper = new THREE.MeshPhongMaterial({ color: '#fff4dc', emissive: '#ffe9b8', emissiveIntensity: 0.35, shininess: 10 });
  const half = (side: number) => {
    const pivot = new THREE.Group();
    const c = new THREE.Mesh(new THREE.BoxGeometry(1, 0.05, 1.36), cover);
    c.position.x = 0.5 * side;
    const pgs = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 1.26), paper);
    pgs.position.set(0.47 * side, 0.085, 0);
    pivot.add(c, pgs);
    return pivot;
  };
  const left = half(-1);
  const right = half(1);
  const book = new THREE.Group();
  book.add(left, right);
  const glowS = new CardSprite();
  const sigil = new CardSprite(false, 5, true);
  g.add(book, glowS.mesh, sigil.mesh);
  return {
    obj: g,
    pose(pr, t, camera, cut) {
      book.position.set(pr.x, pr.y, pr.z);
      book.scale.setScalar(pr.r);
      // (`k` set: hung face down over those below it, so it shuts down on them like a pair of jaws.)
      book.rotation.set(pr.k > 0.5 ? Math.PI : 0, cut.yaw + Math.PI / 2, 0);
      const shut = (1 - pr.h) * (Math.PI / 2) * 0.98;
      left.rotation.z = -shut;
      right.rotation.z = shut;
      cover.color.set('#3b2552').lerp(TOME_TINT.set(pr.color), 0.2);
      cover.emissive.set(pr.color).multiplyScalar(0.1);
      g.visible = pr.a > 0.01;
      glowS.show('light', pr.x, pr.y + pr.r * 0.5, pr.z, pr.r * 1.8, pr.color, pr.a * pr.h * 0.45, camera, { hot: 0.6 });
      sigil.show('sigil', pr.x, pr.y + pr.r * 0.25, pr.z, pr.r * 1.6, pr.color, pr.a * pr.h * 0.8, camera, { face: 'ground', rot: t * 1.2, hot: 1, t });
    },
  };
}

function pages(): Look {
  const mat = new THREE.MeshPhongMaterial({ color: '#fff6e2', emissive: '#fff0d0', emissiveIntensity: 0.45, side: THREE.DoubleSide, shininess: 5 });
  const m = new THREE.InstancedMesh(PAGE, mat, PAGES);
  m.frustumCulled = false;
  const o = new THREE.Object3D();
  return {
    obj: m,
    pose(pr) {
      const phase = pr.tx; // (how far round they've gone)
      const hash = (i: number, k: number) => {
        const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
        return v - Math.floor(v);
      };
      const n = Math.round(PAGES * Math.min(1, pr.a));
      m.count = n;
      for (let i = 0; i < n; i++) {
        const f1 = hash(i, 1);
        const f2 = hash(i, 2);
        const a = hash(i, 3) * Math.PI * 2 + phase * (2.2 + f1 * 1.6);
        const r = pr.r * (0.35 + 0.75 * f1);
        const y = pr.y + 0.3 + pr.h * ((f2 + phase * 0.12 * (0.5 + f1)) % 1);
        o.position.set(pr.x + Math.sin(a) * r, y, pr.z + Math.cos(a) * r);
        o.rotation.set(Math.sin(phase * 7 + i) * 1.2, a + Math.PI / 2, Math.cos(phase * 5 + i * 2) * 0.8);
        o.scale.setScalar(0.8 + f2 * 0.7);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      }
      m.instanceMatrix.needsUpdate = true;
      mat.emissive.set('#fff0d0').lerp(new THREE.Color(pr.color), 0.25);
    },
  };
}
