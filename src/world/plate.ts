/* The plate over the head of whoever you're fighting: their name and what they're made of, their health, and what they're
   weak to, where you're looking already and not in a box at the top of the screen. Drawn in the 3D view, not over it, so it
   stays with them exactly; the same size to read near or far, near enough; never out past the edge of the screen; and
   over the top of whatever's in the way. (There are no letters in the 3D view, so it has a sheet of them: see
   scripts/make-plates.cjs.) */
import * as THREE from 'three';
import { beatenBy } from '../engine/affinity';
import type { Element } from '../engine/types';
import { plateMap } from './fxkit';
import { BADGES, BOX, EM, GLYPHS, SHEET, TILE } from './plateAtlas';
import type { Unit } from './sim';

/** Somebody to have a plate: it's a duel with them (bigger), or you've locked on to them, or they're only who you're facing. */
export interface Marked {
  u: Unit;
  duel: boolean;
  locked: boolean;
}

/** What a square of it is. */
export const LETTER = 0;
export const BADGE = 1;
export const BAR = 2;
/** All in points, as on a phone (see TALL), from the middle of its foot. */
export interface Square {
  x: number;
  y: number;
  w: number;
  h: number;
  /** On the sheet: its left, its top, its width and its height, as shares of it. (A bar: its own, 0 to 1.) */
  at: [number, number, number, number];
  is: number;
  color: string;
}
export interface Plate {
  squares: Square[];
  wide: number;
  tall: number;
  bar: { w: number; h: number };
}

const NAME = 13.5;
const SMALL = 10.5;
const MARK = 18;
const WEAK_MARK = 16;
const COLORS = { name: '#ffffff', locked: '#ffd84a', duel: '#ffe3a0', weak: '#f3ecff' };

const known = (text: string) => [...text].filter((c) => c === ' ' || GLYPHS[c]);
const SPACE = 0.24;
/** How far along a line of it goes. */
const lengthOf = (text: string, size: number) => known(text).reduce((n, c) => n + (c === ' ' ? SPACE * size : (GLYPHS[c][3] / EM) * size), 0);
/** A line of letters from `x` on, standing on `y`. */
function line(out: Square[], text: string, size: number, x: number, y: number, color: string) {
  const k = size / EM;
  for (const c of known(text)) {
    if (c === ' ') {
      x += SPACE * size;
      continue;
    }
    const [gx, gy, w, on] = GLYPHS[c];
    out.push({ x: x - BOX.pad * k, y: y - (BOX.tall - BOX.up) * k, w: w * k, h: BOX.tall * k, at: [gx / SHEET, gy / SHEET, w / SHEET, BOX.tall / SHEET], is: LETTER, color });
    x += on * k;
  }
}
const badge = (out: Square[], e: Element, size: number, x: number, y: number) =>
  out.push({ x, y, w: size, h: size, at: [(BADGES.indexOf(e) * TILE) / SHEET, (SHEET - TILE) / SHEET, TILE / SHEET, TILE / SHEET], is: BADGE, color: '#ffffff' });

/** It, set out: the name over the bar, and the weaknesses under it (for anybody made of anything). */
export function layOut(name: string, element: Element | undefined, duel: boolean, locked: boolean): Plate {
  const squares: Square[] = [];
  const bar = duel ? { w: 124, h: 9 } : { w: 78, h: 7 };
  const weak = element && beatenBy(element);
  const barAt = weak ? WEAK_MARK + 2 : 0;
  // (Its bar first: the letters go over it.)
  squares.push({ x: -bar.w / 2, y: barAt, w: bar.w, h: bar.h, at: [0, 0, 1, 1], is: BAR, color: '#ff4a42' });
  let wide = bar.w;
  if (weak) {
    const word = 'weak to';
    const say = lengthOf(word, SMALL);
    const all = say + 4 + WEAK_MARK * 2 + 2;
    line(squares, word, SMALL, -all / 2, 5, COLORS.weak);
    badge(squares, weak[0], WEAK_MARK, -all / 2 + say + 4, 0);
    badge(squares, weak[1], WEAK_MARK, -all / 2 + say + 6 + WEAK_MARK, 0);
    wide = Math.max(wide, all);
  }
  const long = lengthOf(name, NAME);
  const all = long + (element ? MARK + 3 : 0);
  const y = barAt + bar.h + 1;
  if (element) badge(squares, element, MARK, -all / 2, y);
  line(squares, name, NAME, all / 2 - long, y + 5, duel ? COLORS.duel : locked ? COLORS.locked : COLORS.name);
  return { squares, wide: Math.max(wide, all), tall: y + MARK, bar };
}

/** How tall a phone's screen is, held sideways, in points: what the sizes here are measured against. */
const TALL = 402;
/** In front of the lens by this much, whoever it's for (it's drawn over the top of everything). */
const OFF = 2;
/** Full size this near, and no smaller than this much of it however far. */
const NEAR = 15;
const LEAST = 0.74;

/** Where its foot goes and how big it is, for a head at (x, y, -z) as the lens sees it: in the plane `OFF` in front of the lens,
    or null if they're out of sight. `half`: half the height of what's seen in that plane; `floor`: how far down from the top it's
    to keep, in points. */
export function placed(x: number, y: number, z: number, half: number, aspect: number, p: Pick<Plate, 'wide' | 'tall'>, big: number, floor: number): { x: number; y: number; k: number } | null {
  if (z < 0.3) return null;
  const point = (half * 2) / TALL;
  const size = Math.max(LEAST, Math.min(1, NEAR / z)) * big;
  const k = point * size;
  const [px, py] = [(x * OFF) / z, (y * OFF) / z];
  const side = half * aspect;
  if (Math.abs(px) > side * 1.06 || py < -half * 1.05) return null;
  const most = side - (p.wide / 2 + 10) * k;
  return { x: Math.max(-most, Math.min(most, px)), y: Math.min(half - floor * point - p.tall * k, py), k };
}

const MOST = 48;
const vertex = /* glsl */ `
attribute vec3 aInk;
attribute float aIs;
varying vec2 vUv;
varying vec3 vInk;
varying float vIs;
void main() {
  vUv = uv;
  vInk = aInk;
  vIs = aIs;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const fragment = /* glsl */ `
uniform sampler2D uSheet;
uniform float uShow;
uniform float uHp;
uniform float uWas;
uniform vec2 uBar;
varying vec2 vUv;
varying vec3 vInk;
varying float vIs;
const vec3 DARK = vec3(0.012, 0.006, 0.004);
void main() {
  vec3 c;
  float a;
  vec3 t = texture2D(uSheet, vUv, -0.6).rgb;
  if (vIs < 0.5) {
    a = smoothstep(0.1, 0.4, t.g);
    c = mix(DARK, vInk, smoothstep(0.58, 0.86, t.g));
  } else if (vIs < 1.5) {
    vec2 q = fract(vUv * ${(SHEET / TILE).toFixed(1)}) * 2.0 - 1.0;
    a = 1.0 - smoothstep(0.93, 1.0, length(q));
    c = pow(t, vec3(2.2));
  } else {
    vec2 q = (vUv - 0.5) * uBar;
    float r = uBar.y * 0.5;
    vec2 o = abs(q) - uBar * 0.5 + r;
    float d = length(max(o, 0.0)) + min(max(o.x, o.y), 0.0) - r;
    a = 1.0 - smoothstep(-0.6, 0.0, d);
    float x = (q.x + uBar.x * 0.5 - 1.6) / (uBar.x - 3.2);
    vec3 full = vInk * (vUv.y < 0.45 ? 1.35 : 0.82);
    c = x < uHp ? full : x < uWas ? vec3(1.0, 0.86, 0.62) : vec3(0.035, 0.018, 0.075);
    c = mix(c, DARK, smoothstep(-2.0, -1.3, d));
  }
  a *= uShow;
  if (a < 0.01) discard;
  gl_FragColor = vec4(c, a);
  #include <colorspace_fragment>
}`;

/** One of them, for whoever it's given. */
class PlateView {
  private at = new THREE.BufferAttribute(new Float32Array(MOST * 12), 3);
  private uv = new THREE.BufferAttribute(new Float32Array(MOST * 8), 2);
  private ink = new THREE.BufferAttribute(new Float32Array(MOST * 12), 3);
  private is = new THREE.BufferAttribute(new Float32Array(MOST * 4), 1);
  private geo = new THREE.BufferGeometry();
  private mat = new THREE.ShaderMaterial({
    uniforms: { uSheet: { value: plateMap() }, uShow: { value: 0 }, uHp: { value: 1 }, uWas: { value: 1 }, uBar: { value: new THREE.Vector2(1, 1) } },
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    forceSinglePass: true,
  });
  readonly mesh = new THREE.Mesh(this.geo, this.mat);
  private plate: Plate | null = null;
  private said = '';
  private who: Marked | null = null;
  /** How long since they were last hurt. */
  private since = 9;
  private color = new THREE.Color();
  private v = new THREE.Vector3();

  constructor() {
    const idx: number[] = [];
    for (let i = 0; i < MOST; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
    this.geo.setIndex(idx);
    for (const [n, a] of [['position', this.at], ['uv', this.uv], ['aInk', this.ink], ['aIs', this.is]] as const) this.geo.setAttribute(n, a);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = 990;
  }

  /** `m`: whoever it's for now, if anybody; and if there's nobody, it goes, from over whoever it was. */
  update(m: Marked | null, cam: THREE.PerspectiveCamera, dt: number, floor: number, off: boolean) {
    const u = this.mat.uniforms;
    if (off) {
      u.uShow.value = 0;
      this.who = null;
      this.mesh.visible = false;
      return;
    }
    if (m) {
      if (m.u !== this.who?.u) {
        u.uHp.value = u.uWas.value = m.u.hp / m.u.maxHp;
        this.since = 9;
      }
      this.who = m;
      this.write(m);
    }
    u.uShow.value = Math.max(0, Math.min(1, u.uShow.value + (m ? dt : -dt) * 7));
    const who = this.who;
    this.mesh.visible = !!who && u.uShow.value > 0;
    if (!this.mesh.visible) {
      this.who = null;
      return;
    }
    const { u: foe, duel } = who!;
    // What's just gone stays on the bar, pale, a moment before it follows.
    const hp = Math.max(0, Math.min(1, foe.hp / foe.maxHp));
    this.since = hp < u.uHp.value - 1e-4 ? 0 : this.since + dt;
    u.uHp.value = hp;
    if (hp >= u.uWas.value) u.uWas.value = hp;
    else if (this.since > 0.3) u.uWas.value = Math.max(hp, u.uWas.value - dt * 1.4);
    const half = OFF * Math.tan((cam.fov * Math.PI) / 360);
    const at = this.v.set(foe.x, foe.y + foe.def.scale * 2.25 + 0.25, foe.z).applyMatrix4(cam.matrixWorldInverse);
    const p = placed(at.x, at.y, -at.z, half, cam.aspect, this.plate!, duel ? 1.18 : 1, floor);
    if (!p) {
      this.mesh.visible = false;
      return;
    }
    this.mesh.quaternion.copy(cam.quaternion);
    this.mesh.position.set(p.x, p.y, -OFF).applyQuaternion(cam.quaternion).add(cam.position);
    this.mesh.scale.setScalar(p.k);
  }

  private write({ u, duel, locked }: Marked) {
    const key = `${u.def.name}|${u.element ?? ''}|${duel}|${locked}`;
    if (key === this.said) return;
    this.said = key;
    const p = (this.plate = layOut(u.def.name, u.element, duel, locked));
    const n = Math.min(MOST, p.squares.length);
    for (let i = 0; i < n; i++) {
      const s = p.squares[i];
      const c = this.color.set(s.color);
      for (let k = 0; k < 4; k++) {
        const [r, t] = [k & 1, k >> 1];
        this.at.setXYZ(i * 4 + k, s.x + r * s.w, s.y + t * s.h, 0);
        // (The sheet's rows run from the top down.)
        this.uv.setXY(i * 4 + k, s.at[0] + r * s.at[2], s.at[1] + (1 - t) * s.at[3]);
        this.ink.setXYZ(i * 4 + k, c.r, c.g, c.b);
        this.is.setX(i * 4 + k, s.is);
      }
    }
    for (const a of [this.at, this.uv, this.ink, this.is]) a.needsUpdate = true;
    this.geo.setDrawRange(0, n * 6);
    this.mat.uniforms.uBar.value.set(p.bar.w, p.bar.h);
  }

  dispose() {
    this.geo.dispose();
    this.mat.dispose();
  }
}

/** One for whoever it's a duel with, and one for whoever else you're on. */
export class Plates {
  readonly group = new THREE.Group();
  private duel = new PlateView();
  private other = new PlateView();
  private floor = 62;

  constructor() {
    this.group.add(this.duel.mesh, this.other.mesh);
  }

  /** (Once the lens is where it'll be for the frame.) `busy`: how far down the screen's taken up, in points;
      `off`: none at all, for a special move or the opening shot. */
  update(marked: readonly Marked[], cam: THREE.PerspectiveCamera, dt: number, busy: number, off: boolean) {
    this.floor += (busy - this.floor) * (1 - Math.exp(-10 * dt));
    this.duel.update(marked.find((m) => m.duel) ?? null, cam, dt, this.floor, off);
    this.other.update(marked.find((m) => !m.duel) ?? null, cam, dt, this.floor, off);
  }

  dispose() {
    this.duel.dispose();
    this.other.dispose();
  }
}
