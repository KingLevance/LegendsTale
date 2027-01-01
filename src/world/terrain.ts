/* A battlefield's ground, close to: worn roads with ragged edges, laid stones, furrows, ice and ash (all drawn by the
   ground's own shader from one small map of what lies where), water that shows its bed at the edges and froths along
   them, and grass that grows round wherever you are, leans in the wind, and parts as you push through it. */
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Arena } from './arena';
import { paint, RIM_LIGHT } from './art';
import type { Contact } from './contact';
import { NET, ripples } from './foliage';
import { NOISE, NOISE_SLOPE } from './noise';
import { fieldDepth, lineDist } from './places';
import { glint, SHINE } from './shine';
import { snowyGrass, snowyGround } from './snow';

export interface GroundLook {
  road: string;
  stone: string;
  /** Tilled earth or mud (with furrows, or without). */
  till: string;
  furrows: boolean;
  /** Ice, or ash. */
  sheet: string;
  icy: boolean;
  /** Grass: how much of the ground has it (0..1), how high it stands, the colour of its tips, and how far it bends. */
  grass: { much: number; tall: number; tip: string; root?: number; reeds?: boolean };
  /** Water: shallow, deep, and the line it leaves along its edge. */
  water: [string, string, string];
  /** What the bare ground is, if it isn't turf: sand lies in ripples, and snow in drifts. */
  lies?: 'sand' | 'snow';
  /** It's cloud all round, and not the sea (see cloudPaint). */
  cloud?: boolean;
}
export const GROUNDS: Record<string, GroundLook> = {
  border: { road: '#b89560', stone: '#a9a194', till: '#7a5636', furrows: true, sheet: '#4b4440', icy: false, grass: { much: 0.95, tall: 0.62, tip: '#c3e06a', reeds: true }, water: ['#6fc4c6', '#2179ad', '#e8fbff'] },
  magacia: { road: '#dcc79e', stone: '#dccfb8', till: '#8a6a48', furrows: false, sheet: '#6a5f58', icy: false, grass: { much: 0.85, tall: 0.4, tip: '#d3e678' }, water: ['#cfdcf6', '#93acdf', '#ffffff'], cloud: true },
  exam: { road: '#d9c39a', stone: '#d8cbb4', till: '#8a6a48', furrows: false, sheet: '#6a5f58', icy: false, grass: { much: 0.6, tall: 0.45, tip: '#d9d97a' }, water: ['#6fc4c6', '#2179ad', '#e8fbff'] },
  stair: { road: '#d8c7b4', stone: '#cabfc6', till: '#8a7a70', furrows: false, sheet: '#6a5f68', icy: false, grass: { much: 0, tall: 0.4, tip: '#d9d0c0' }, water: ['#d8c4dc', '#a897c8', '#ffffff'] },
  bog: { road: '#7f7458', stone: '#77796c', till: '#4f4a36', furrows: false, sheet: '#3f4636', icy: false, grass: { much: 0.85, tall: 0.72, tip: '#a9ad5c', reeds: true }, water: ['#6f8a5c', '#25403a', '#b9c98a'] },
  dunes: { road: '#f3d9a6', stone: '#d8b084', till: '#c98f58', furrows: false, sheet: '#8a6a50', icy: false, grass: { much: 0.1, tall: 0.7, tip: '#d8cf86', reeds: true }, water: ['#6fd8c8', '#1a8f9c', '#ffffff'], lies: 'sand' },
  crypt: { road: '#8d8290', stone: '#9b94a4', till: '#5a5060', furrows: false, sheet: '#3f3a48', icy: false, grass: { much: 0.7, tall: 0.55, tip: '#b9b276' }, water: ['#7f8fa0', '#3a4a66', '#d8d0ec'] },
  pass: { road: '#b9c4d6', stone: '#a4b0c2', till: '#94a4ba', furrows: false, sheet: '#9fd4ee', icy: true, grass: { much: 0.22, tall: 0.5, tip: '#d9e6dc' }, water: ['#a8dcee', '#3b7fae', '#ffffff'], lies: 'snow' },
  mind: { road: '#b9aebb', stone: '#bdb5c6', till: '#8d8194', furrows: false, sheet: '#8a8494', icy: false, grass: { much: 0.6, tall: 0.55, tip: '#e2dcb8' }, water: ['#b9c4d6', '#7484a4', '#ffffff'] },
  eskerfell: { road: '#a9b6cc', stone: '#97a5bb', till: '#8898b0', furrows: false, sheet: '#9fd4ee', icy: true, grass: { much: 0.16, tall: 0.5, tip: '#cddbe4' }, water: ['#a8dcee', '#3b7fae', '#ffffff'], lies: 'snow' },
  nest: { road: '#a3b2c9', stone: '#8fa0b8', till: '#8898b0', furrows: false, sheet: '#8ccbe8', icy: true, grass: { much: 0.18, tall: 0.55, tip: '#cddbe4' }, water: ['#9ad4ec', '#34719e', '#ffffff'], lies: 'snow' },
  elderhay: { road: '#a5946a', stone: '#a3a592', till: '#6d5236', furrows: false, sheet: '#4b4440', icy: false, grass: { much: 1, tall: 0.72, tip: '#b6dc68' }, water: ['#6fc4c6', '#2179ad', '#e8fbff'] },
  recordhouse: { road: '#b39a72', stone: '#a7a49c', till: '#6d5236', furrows: false, sheet: '#4b4440', icy: false, grass: { much: 0.95, tall: 0.6, tip: '#a9c96a' }, water: ['#6fa4b6', '#21507d', '#d8ebff'] },
  kingshill: { road: '#d6c49c', stone: '#cfc6b4', till: '#8a6a48', furrows: false, sheet: '#6a5f58', icy: false, grass: { much: 0.9, tall: 0.5, tip: '#d8d87c' }, water: ['#6fc4c6', '#2179ad', '#e8fbff'] },
  gate: { road: '#97826c', stone: '#8f8680', till: '#5b4636', furrows: false, sheet: '#38302f', icy: false, grass: { much: 0.45, tall: 0.5, tip: '#c7a866' }, water: ['#8a9a90', '#3c5058', '#e8dcc8'] },
  sundering: { road: '#8f7f98', stone: '#857a94', till: '#574a66', furrows: false, sheet: '#3a3148', icy: false, grass: { much: 0.3, tall: 0.55, tip: '#b79ad0' }, water: ['#8a6fe0', '#2a1f66', '#d9c8ff'] },
};

const ROAD = 0;
const PAVED = 1;
const TILL = 2;
const SHEET = 3;

/** What lies where, to the metre: how far inside a road, a pavement, a field or a sheet of ice each spot is (half way
    up the scale at its edge, so the shader can find that edge as sharp as it likes), and the height of the ground. */
export class GroundMap {
  readonly w: number;
  readonly d: number;
  readonly tex: THREE.DataTexture;
  readonly heights: THREE.DataTexture;
  private data: Uint8Array;
  private h: Uint8Array;
  /** Where a building or a rock stands. */
  private taken: Uint8Array;

  constructor(private arena: Arena) {
    const w = (this.w = Math.round(arena.halfX * 2));
    const d = (this.d = Math.round(arena.halfZ * 2));
    this.data = new Uint8Array(w * d * 4);
    this.taken = new Uint8Array(w * d);
    const place = arena.place;
    const put = (x0: number, z0: number, x1: number, z1: number, ch: number, inside: (x: number, z: number) => number) => {
      for (let j = Math.max(0, Math.floor(z0 + arena.halfZ)); j < Math.min(d, z1 + arena.halfZ); j++) {
        for (let i = Math.max(0, Math.floor(x0 + arena.halfX)); i < Math.min(w, x1 + arena.halfX); i++) {
          const v = Math.max(0, Math.min(255, 127.5 + inside(i + 0.5 - arena.halfX, j + 0.5 - arena.halfZ) * 42));
          const n = (j * w + i) * 4 + ch;
          if (v > this.data[n]) this.data[n] = v;
        }
      }
    };
    for (const l of place?.roads ?? []) {
      // (A stretch at a time, so that only the ground beside each is looked at.)
      for (let i = 0; i + 1 < l.pts.length; i++) {
        const [a, b] = [l.pts[i], l.pts[i + 1]];
        const one = { pts: [a, b], w: l.w };
        const m = l.w + 4;
        put(Math.min(a[0], b[0]) - m, Math.min(a[1], b[1]) - m, Math.max(a[0], b[0]) + m, Math.max(a[1], b[1]) + m, ROAD, (x, z) => l.w - lineDist(one, x, z));
      }
    }
    for (const f of place?.fields ?? []) {
      const m = Math.hypot(f.w, f.d) + 4;
      const ch = f.kind === 'paved' ? PAVED : f.kind === 'ice' || f.kind === 'ash' ? SHEET : TILL;
      if (f.kind === 'meadow') continue;
      put(f.x - m, f.z - m, f.x + m, f.z + m, ch, (x, z) => fieldDepth(f, x, z));
    }
    for (const o of arena.obstacles) {
      if (o.r < 1.1 && !o.of) continue;
      const r = o.r + 0.2;
      for (let j = Math.max(0, Math.floor(o.z - r + arena.halfZ)); j < Math.min(d, o.z + r + arena.halfZ); j++)
        for (let i = Math.max(0, Math.floor(o.x - r + arena.halfX)); i < Math.min(w, o.x + r + arena.halfX); i++)
          if (Math.hypot(i + 0.5 - arena.halfX - o.x, j + 0.5 - arena.halfZ - o.z) < r) this.taken[j * w + i] = 1;
    }
    const make = (data: Uint8Array, format: THREE.PixelFormat) => {
      const t = new THREE.DataTexture(data as Uint8Array<ArrayBuffer>, w, d, format);
      t.magFilter = t.minFilter = THREE.LinearFilter;
      t.needsUpdate = true;
      return t;
    };
    this.tex = make(this.data, THREE.RGBAFormat);
    // (Four numbers a spot where one would do: a texture of single bytes isn't read alike by every phone.)
    this.h = new Uint8Array(w * d * 4);
    this.survey(0, 0, 1e9);
    this.heights = make(this.h, THREE.RGBAFormat);
  }

  /** Note the height of the ground again, round where it's changed. */
  survey(x: number, z: number, r: number) {
    const { arena, w, d } = this;
    // (What's under the dock, and not the dock.)
    const at = arena.dock?.floor ?? arena.heightAt;
    for (let j = Math.max(0, Math.floor(z - r + arena.halfZ)); j < Math.min(d, z + r + arena.halfZ); j++)
      for (let i = Math.max(0, Math.floor(x - r + arena.halfX)); i < Math.min(w, x + r + arena.halfX); i++)
        this.h[(j * w + i) * 4] = Math.max(0, Math.min(255, 128 + at(i + 0.5 - arena.halfX, j + 0.5 - arena.halfZ) * 85));
    if (this.heights) this.heights.needsUpdate = true;
  }

  private at(x: number, z: number): number {
    const i = Math.floor(x + this.arena.halfX);
    const j = Math.floor(z + this.arena.halfZ);
    return i < 0 || j < 0 || i >= this.w || j >= this.d ? -1 : j * this.w + i;
  }
  /** Whether grass could grow there. */
  bare(x: number, z: number): boolean {
    const n = this.at(x, z);
    if (n < 0 || this.taken[n]) return true;
    const q = n * 4;
    return this.data[q + ROAD] > 118 || this.data[q + PAVED] > 118 || this.data[q + TILL] > 118 || this.data[q + SHEET] > 118;
  }
  standing(x: number, z: number): boolean {
    const n = this.at(x, z);
    return n < 0 || this.taken[n] === 1;
  }

  dispose() {
    this.tex.dispose();
    this.heights.dispose();
  }
}

/** How hard the ground's bumps catch the light, and how far off the finest and the broadest of them can still be made out (past
    that they'd only shimmer). The first is let down to nothing when the phone's struggling (see `setQuality` in scene.ts). */
export const BUMPS = { value: 1 };
const NEAR = '1.0 - smoothstep(9.0, 26.0, off)';
const FAR = '1.0 - smoothstep(22.0, 60.0, off)';
/** What each kind of ground is like underfoot: its lumps, its grit, its ripples, its drifts. */
const LIES: Record<NonNullable<GroundLook['lies']> | 'turf', [number, number, number, number]> = {
  turf: [0.2, 0.034, 0, 0],
  sand: [0.1, 0.02, 1, 0],
  snow: [0.15, 0.016, 0, 1],
};

/** The colour the ground goes under something that hides all of the sky from it. */
const UNDER = '0.3, 0.32, 0.42';

const v2 = (a: Arena) => new THREE.Vector2(a.halfX, a.halfZ);

/** The ground's paint: its own colours (at its corners), over them what the map says lies there, and over it all the shade of
    whatever stands on it. (It needs a `burn` for each corner: how far it's been blown bare.) All of it's bumpy: the noise that
    colours it is its lie too, so what's pale stands up and catches the sun, and no more is asked of the phone for it than
    the slope of what's been worked out already. */
export function groundPaint(arena: Arena, map: GroundMap, look: GroundLook, contact: Contact, sunUp: number): THREE.MeshPhongMaterial {
  // (The lower the sun, the more it makes of the same bump: they're all let down to look as they do under a sun halfway up.)
  const low = Math.min(1, Math.tan((sunUp * Math.PI) / 180) / 0.84);
  const m = paint('#ffffff', { vertexColors: true, shininess: 10, specular: '#0a0a0a' });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uRim: RIM_LIGHT,
      uMap: { value: map.tex },
      uFoot: { value: contact.tex },
      uHalf: { value: v2(arena) },
      uRoad: { value: new THREE.Color(look.road) },
      uStone: { value: new THREE.Color(look.stone) },
      uTill: { value: new THREE.Color(look.till) },
      uSheet: { value: new THREE.Color(look.sheet) },
      uKind: { value: new THREE.Vector3(look.furrows ? 1 : 0, look.icy ? 1 : 0, low) },
      uLies: { value: new THREE.Vector4(...LIES[look.lies ?? 'turf']) },
      uBumps: BUMPS,
    });
    shader.vertexShader = 'attribute float burn;\nvarying float vBurn;\nvarying vec3 vAt;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBurn = burn;\nvAt = position;');
    shader.fragmentShader = `uniform vec3 uRim;
uniform sampler2D uMap, uFoot;
uniform vec2 uHalf;
uniform vec3 uRoad, uStone, uTill, uSheet;
uniform vec3 uKind;
uniform vec4 uLies;
uniform float uBumps;
varying float vBurn;
varying vec3 vAt;
${NOISE}${NOISE_SLOPE}
` + shader.fragmentShader.replace('void main() {', `${SHINE}
void main() {`).replace('#include <color_fragment>', `#include <color_fragment>
// (Which way the bumps lean, how polished it is there, and how much of the sky what stands about it hides.)
vec2 lsLean = vec2(0.0);
float lsIce = 0.0, lsShade = 0.0;
{
  vec2 p = vAt.xz + 300.0;
  float off = length(vViewPosition);
  float near = ${NEAR}, far = ${FAR};
  vec3 s1 = noiseSlope(p * 0.32, 1e4);
  float n1 = s1.x;
  vec3 s2 = noiseSlope(p * 1.7, 1e4), s3 = noiseSlope(p * 6.0, 1e4);
  float n2 = s2.x, n3 = s3.x;
  vec2 lumps = s2.yz * 1.7 * far, grit = s3.yz * 6.0 * near;
  lsLean = lumps * uLies.x + grit * uLies.y + s1.yz * 0.3 * uLies.w;
  vec3 c = diffuseColor.rgb;
  // Broad patches, tufts and grit: no stretch of it all one colour.
  c *= 0.80 + 0.20 * n1 + 0.14 * n2 + 0.10 * n3;
  c = mix(c, c * vec3(1.13, 1.04, 0.78), smoothstep(0.45, 0.8, n1) * 0.7);
  if (uLies.z > 0.0) {
    // Ripples the wind has left, wandering, and dying out here and there.
    vec2 way = vec2(5.2, 11.5);
    float wave = dot(p, way) + 7.0 * n1 + 2.2 * n2;
    float lie = uLies.z * near * smoothstep(0.25, 0.6, n1 * 0.6 + n2 * 0.4);
    lsLean += (way + 2.2 * 1.7 * s2.yz) * cos(wave) * 0.034 * lie;
    c *= 1.0 + 0.055 * sin(wave) * lie;
  }
  float keep = 1.0 - smoothstep(0.1, 0.5, vBurn);
  vec2 uv = (vAt.xz + uHalf) / (2.0 * uHalf);
  vec2 rim = step(abs(vAt.xz), uHalf - 0.5);
  float inside = rim.x * rim.y;
  vec4 k = texture2D(uMap, uv) * inside * keep;
  // (More than the plain sum of it: a painter would lean on it, and the sun that's lighting the place takes some of it back.)
  lsShade = 1.0 - texture2D(uFoot, uv).r * inside;
  lsShade = 1.0 - lsShade * lsShade * lsShade;
  float ragged = (n2 - 0.5) * 0.26 + (n3 - 0.5) * 0.12;
  float till = smoothstep(0.44, 0.54, k.b + ragged * 0.6);
  if (till > 0.0) {
    float turn = p.x * 5.2 + sin(p.y * 0.4) * 0.5;
    float row = uKind.x * (0.5 + 0.5 * sin(turn));
    c = mix(c, uTill * (0.72 + 0.4 * n2 + 0.5 * row * row), till);
    lsLean = mix(lsLean, lumps * 0.16 + grit * 0.035 + vec2(uKind.x * cos(turn) * 0.75 * far, 0.0), till);
  }
  float sheet = smoothstep(0.44, uKind.y > 0.5 ? 0.5 : 0.62, k.a + ragged * 0.8);
  if (sheet > 0.0) {
    vec3 s = uSheet * (0.7 + 0.45 * n2 + 0.25 * n3);
    if (uKind.y > 0.5) {
      // Ice: clouded, crazed with white cracks, its edge a rim of snow.
      float a = abs(noise(p * 0.5 + 9.0 * n1, 1e4) - 0.5), b = abs(noise(p * 1.1 + 40.0, 1e4) - 0.5);
      float white = 1.0 - smoothstep(0.0, 0.12, k.a - 0.5);
      s = uSheet * (0.72 + 0.34 * n1) + 0.5 * (1.0 - smoothstep(0.0, 0.02, a)) + 0.3 * (1.0 - smoothstep(0.0, 0.025, b));
      s += 0.35 * white;
      lsIce = sheet * (1.0 - white);
    }
    c = mix(c, s, sheet);
    // (Smooth, but for a slow swell in it.)
    lsLean *= 1.0 - (uKind.y > 0.5 ? 0.86 : 0.3) * sheet;
  }
  float road = smoothstep(0.40, 0.56, k.r + ragged);
  if (road > 0.0) {
    // Trodden pale down the middle, with stones in it.
    vec3 bed = noiseSlope(p * 2.6, 1e4);
    float stones = smoothstep(0.78, 0.84, bed.x) * 0.6;
    vec3 r = uRoad * (0.74 + 0.22 * n2 + 0.2 * n3) * (0.86 + 0.22 * smoothstep(0.5, 0.95, k.r));
    r = mix(r, uStone * 1.05, stones);
    c = mix(c, r, road * 0.92);
    lsLean = mix(lsLean, lumps * 0.12 + grit * 0.025 + bed.yz * 2.6 * (0.035 + 0.2 * stones) * far, road);
  }
  float paved = smoothstep(0.46, 0.5, k.g + ragged * 0.8);
  if (paved > 0.0) {
    // Flags, laid in courses; some have gone.
    vec2 q = p * vec2(0.72, 1.0);
    float course = floor(q.y);
    q.x += 0.5 * mod(course, 2.0) + 0.23 * hash(vec2(course, 3.0));
    vec2 g = fract(q) - 0.5, f = abs(g);
    float id = hash(vec2(floor(q.x), course));
    float edge = max(f.x * 0.98, f.y) + (n3 - 0.5) * 0.05;
    float slab = 1.0 - smoothstep(0.42, 0.47, edge);
    vec3 s = mix(c * 0.62, uStone * (0.72 + 0.34 * id + 0.16 * n3), slab);
    float laid = paved * step(0.09, id);
    c = mix(c, s, laid);
    // Each settled its own way, and worn round at its edges.
    vec2 fall = f.x * 0.98 > f.y ? vec2(-sign(g.x), 0.0) : vec2(0.0, -sign(g.y));
    vec2 tip = (fract(id * vec2(37.0, 91.0)) - 0.5) * 0.17;
    lsLean = mix(lsLean, (tip + fall * smoothstep(0.34, 0.45, edge) * 0.6) * far + grit * 0.02, laid);
  }
  // Snow has a grain here and there that catches the light.
  if (uLies.w > 0.0 && near > 0.0) {
    vec2 g = floor(p * 15.0);
    float grain = hash(g);
    c += near * step(0.986, grain) * step(0.6, fract(grain * 511.0 + dot(normalize(vViewPosition), vec3(9.0, 7.0, 5.0)))) * 0.36 * (1.0 - sheet);
  }
  diffuseColor.rgb = c;
}`).replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
if (uBumps > 0.0) normal = normalize(normal - (viewMatrix * vec4(lsLean.x, 0.0, lsLean.y, 0.0)).xyz * uBumps * uKind.z);`)
      .replace('#include <lights_phong_fragment>', `diffuseColor.rgb *= mix(vec3(1.0), vec3(${UNDER}), lsShade);
#include <lights_phong_fragment>${glint('lsIce', 'vec3(0.5)', 90)}`)
      .replace('#include <opaque_fragment>', `{
  float rimmed = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.5);
  outgoingLight += uRim * rimmed * 0.5;
  // (In the ice's own blue, however low it's seen: it has to be told from the snow round it.)
  if (lsIce > 0.0) outgoingLight = mix(outgoingLight, lsRound(normal, normalize(vViewPosition)) * uSheet * (1.0 - 0.6 * lsShade), lsIce * (0.16 + 0.44 * rimmed));
}
#include <opaque_fragment>`);
    snowyGround(shader);
  };
  m.customProgramCacheKey = () => 'legendstale-ground';
  return m;
}

/** The sea, and whatever river or pool has let it in: pale and clear over a shallow bed, dark where it's deep, with a
    line of froth washing along its edge. The swell that shades it is what it's lit by too; it pales to the colour of the haze where
    you look along it, and here and there a wave throws the sun back at you. */
export function waterPaint(arena: Arena, map: GroundMap, look: GroundLook, clock: { value: number }): THREE.MeshPhongMaterial {
  const m = new THREE.MeshPhongMaterial({ color: '#ffffff', specular: '#8c8c8c', shininess: 140, transparent: true, opacity: 0.9 });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uHeights: { value: map.heights },
      uHalf: { value: v2(arena) },
      uShoal: { value: new THREE.Color(look.water[0]) },
      uDeep: { value: new THREE.Color(look.water[1]) },
      uFroth: { value: new THREE.Color(look.water[2]) },
      uClock: clock,
      uNet: { value: ripples() },
    });
    shader.vertexShader = 'varying vec3 vAt;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
    shader.fragmentShader = `uniform sampler2D uHeights;
uniform vec2 uHalf;
uniform vec3 uShoal, uDeep, uFroth;
uniform float uClock;
varying vec3 vAt;
${NOISE}${NOISE_SLOPE}${NET}
float lsRipple;
` + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
// (How the water leans; and how much of it's froth, which doesn't shine.)
vec2 lsLean;
float lsFroth;
{
  vec2 p = vAt.xz + 3000.0;
  float off = length(vViewPosition);
  vec3 sa = noiseSlope(p * 0.55 + vec2(uClock * 0.35, uClock * 0.16), 1e5), sb = noiseSlope(p * 1.3 - vec2(uClock * 0.28, -uClock * 0.4), 1e5);
  vec3 sc = noiseSlope(p * 3.4 + vec2(-uClock * 0.9, uClock * 0.7), 1e5);
  float a = sa.x, b = sb.x;
  lsLean = sa.yz * 0.1 + sb.yz * 0.11 * (1.0 - smoothstep(30.0, 90.0, off)) + sc.yz * 0.08 * (1.0 - smoothstep(12.0, 45.0, off));
  lsRipple = a * 0.6 + b * 0.4;
  vec2 uv = (vAt.xz + uHalf) / (2.0 * uHalf);
  vec2 inside = step(abs(vAt.xz), uHalf - 1.0);
  float bed = inside.x * inside.y > 0.5 ? (0.502 - texture2D(uHeights, uv).r) * 3.0 : 1.5;
  vec3 c = mix(uShoal, uDeep, smoothstep(0.02, 0.85, bed));
  c *= 0.84 + 0.34 * lsRipple;
  // (Where it's shallow you see down through it to the bed, and the sun's light going about on that.)
  float shoal = 1.0 - smoothstep(0.12, 0.9, bed);
  c += (uShoal * 0.8 + 0.12) * lsNet(p * 0.11 + lsLean * 0.12, uClock) * (0.1 + 0.9 * shoal) * (1.0 - smoothstep(25.0, 80.0, off));
  float wash = bed + 0.07 * sin(uClock * 1.3 + a * 9.0);
  float froth = (1.0 - smoothstep(0.03, 0.11, wash)) + 0.6 * smoothstep(0.02, 0.0, abs(wash - 0.2 - 0.05 * b));
  lsFroth = clamp(froth, 0.0, 1.0) * smoothstep(0.25, 0.6, b + 0.25);
  c = mix(c, uFroth, lsFroth);
  diffuseColor.rgb = c;
  diffuseColor.a = max(lsFroth, mix(0.42, 0.94, smoothstep(0.0, 0.7, bed)));
}`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal - (viewMatrix * vec4(lsLean.x, 0.0, lsLean.y, 0.0)).xyz);')
      .replace('#include <opaque_fragment>', `#ifdef USE_FOG
{
  float along = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 4.0);
  outgoingLight = mix(outgoingLight, fogColor, along * 0.34 * (1.0 - lsFroth));
  diffuseColor.a = mix(diffuseColor.a, 1.0, along * 0.6);
}
#endif
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'legendstale-water';
  return m;
}

/** What's round Magacia in place of a sea: cloud, all the way out. Soft heaps of it with a crease where they meet, pale on
    top and blue down between, going slowly by; and thin where it laps at the land. (The colours are a sea's: what's down
    between, the shade on it, and the tops.) */
export function cloudPaint(arena: Arena, map: GroundMap, look: GroundLook, clock: { value: number }): THREE.MeshPhongMaterial {
  const m = new THREE.MeshPhongMaterial({ color: '#ffffff', specular: '#000000', shininess: 1, transparent: true });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uHeights: { value: map.heights },
      uHalf: { value: v2(arena) },
      uLow: { value: new THREE.Color(look.water[1]) },
      uMid: { value: new THREE.Color(look.water[0]) },
      uTop: { value: new THREE.Color(look.water[2]) },
      uClock: clock,
    });
    shader.vertexShader = 'varying vec3 vAt;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
    shader.fragmentShader = `uniform sampler2D uHeights;
uniform vec2 uHalf;
uniform vec3 uLow, uMid, uTop;
uniform float uClock;
varying vec3 vAt;
${NOISE}${NOISE_SLOPE}
// A heap: how high it is there, and which way it falls.
vec3 lsHeap(vec2 p) { vec3 n = noiseSlope(p, 1e5); float k = 2.0 * n.x - 1.0; return vec3(abs(k), 2.0 * sign(k) * n.yz); }
` + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
vec2 lsLean;
{
  vec2 p = vAt.xz + 3000.0;
  float off = length(vViewPosition);
  vec3 a = lsHeap(p * 0.075 + vec2(uClock * 0.011, uClock * 0.006));
  vec3 b = lsHeap(p * 0.19 + a.yz * 0.12 - vec2(uClock * 0.012, -uClock * 0.018));
  float near = 1.0 - smoothstep(35.0, 110.0, off);
  vec3 c = lsHeap(p * 0.52 + b.yz * 0.1 + vec2(uClock * 0.03, 0.0)) * near;
  float h = a.x * 0.62 + b.x * 0.4 + c.x * 0.16;
  lsLean = a.yz * 0.34 + b.yz * 0.3 + c.yz * 0.16;
  vec2 uv = (vAt.xz + uHalf) / (2.0 * uHalf);
  vec2 inside = step(abs(vAt.xz), uHalf - 1.0);
  float bed = inside.x * inside.y > 0.5 ? (0.502 - texture2D(uHeights, uv).r) * 3.0 : 1.5;
  vec3 k = mix(uLow, uMid, smoothstep(0.02, 0.3, h));
  diffuseColor.rgb = mix(k, uTop, smoothstep(0.22, 0.62, h));
  diffuseColor.a = smoothstep(0.0, 0.5, bed + (h - 0.4) * 0.3);
}`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal - (viewMatrix * vec4(lsLean.x, 0.0, lsLean.y, 0.0)).xyz);');
  };
  m.customProgramCacheKey = () => 'legendstale-cloudsea';
  return m;
}

// ------------------------------------------------------------------------------------------------------------- grass

const TILE = 12;
const STEP = 1.12;
const ACROSS = Math.floor(TILE / STEP);
const EACH = ACROSS * ACROSS;
/** Tiles kept growing round you, and how far off its last blades stand. */
const TILES = 25;
const GRASS_FAR = 27;

/** Grass, laid in squares round you as you go: always the same grass in the same place. */
export class Grass {
  readonly mesh: THREE.InstancedMesh;
  private tiles: { key: number; i: number; j: number }[] = [];
  private uniforms = { uClock: { value: 0 }, uMe: { value: new THREE.Vector3() }, uFar: { value: GRASS_FAR }, uCut: { value: 0 }, uBare: { value: new THREE.Vector3() } };
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private v = new THREE.Vector3();
  private s = new THREE.Vector3();
  private up = new THREE.Vector3(0, 1, 0);
  private root = new THREE.Color();
  private tip: THREE.Color;
  private wheat: { x: number; z: number; r: number; in: (x: number, z: number) => number }[];

  constructor(private arena: Arena, private map: GroundMap, private look: GroundLook, private groundAt: (x: number, z: number, out: THREE.Color) => number) {
    this.tip = new THREE.Color(look.grass.tip);
    this.wheat = (arena.place?.fields ?? []).filter((f) => f.kind === 'wheat').map((f) => ({ x: f.x, z: f.z, r: Math.hypot(f.w, f.d), in: (x: number, z: number) => fieldDepth(f, x, z) }));
    // One tuft: six blades, each two tapering lengths, leaning out from its middle.
    const P: number[] = [];
    const K: number[] = [];
    for (let b = 0; b < 6; b++) {
      const a = (b / 6) * Math.PI * 2 + (b % 2) * 0.5;
      const out = 0.12 + (b % 3) * 0.13;
      const h = 0.72 + ((b * 5) % 6) * 0.056;
      const [cx, cz] = [Math.sin(a), Math.cos(a)];
      const w = 0.075;
      const pt = (k: number, s: number) => [cx * (out + 0.34 * k * k) + cz * w * s * (1 - k * 0.75), h * k, cz * (out + 0.34 * k * k) - cx * w * s * (1 - k * 0.75)];
      const quad = [pt(0, -1), pt(0, 1), pt(0.55, 1), pt(0, -1), pt(0.55, 1), pt(0.55, -1), pt(0.55, -1), pt(0.55, 1), [cx * (out + 0.36), h, cz * (out + 0.36)]];
      const ks = [0, 0, 0.55, 0, 0.55, 0.55, 0.55, 0.55, 1];
      quad.forEach((q, i) => (P.push(...q), K.push(ks[i])));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
    // (Lit as the ground is, so it belongs to it.)
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(K.flatMap(() => [0, 1, 0])), 3));
    geo.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(K), 1));
    // (Corners shared by the triangles that meet there: near half as many to work out, for the most numerous thing drawn.)
    const whole = mergeVertices(geo);
    const mat = new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide });
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms, { uTip: { value: this.tip } });
      shader.vertexShader = `attribute float aK;
uniform float uClock, uFar, uCut;
uniform vec3 uMe, uBare; // (uBare: gone under for now, round (x, z), z of it out)
varying float vK;
` + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
vK = aK;
{
  vec3 at = instanceMatrix[3].xyz;
  // It sinks away at the edge of what's grown, so none of it is seen to come or go.
  transformed *= 1.0 - smoothstep(uFar * 0.72, uFar, distance(at.xz, cameraPosition.xz));
  if (uBare.z > 0.0) transformed *= smoothstep(uBare.z - 0.5, uBare.z + 0.3, distance(at.xz, uBare.xy));
  // (Nor does it stand in the picture's way: least of all in a move's own shots, taken from down among it.)
  float away = distance(at.xz, cameraPosition.xz);
  transformed *= mix(smoothstep(0.8, 2.6, away), smoothstep(4.0, 9.0, away), uCut);
  transformed.y *= 1.0 - 0.45 * uCut;
  float gust = sin(uClock * 1.7 + at.x * 0.21 + at.z * 0.13) * 0.6 + sin(uClock * 3.1 + at.x * 0.7 - at.z * 0.5) * 0.4;
  vec2 lean = vec2(0.20, 0.10) * (0.7 + gust);
  vec2 off = at.xz - uMe.xz;
  float d = length(off);
  lean += off / max(d, 0.2) * 0.75 * (1.0 - smoothstep(0.4, 1.7, d)) * step(abs(at.y - uMe.y), 2.0);
  // (Turned into the tuft's own frame, which only spins about its foot.)
  vec2 ax = normalize(instanceMatrix[0].xz), az = normalize(instanceMatrix[2].xz);
  transformed.xz += vec2(dot(lean, ax), dot(lean, az)) * aK * aK;
}`);
      shader.fragmentShader = 'varying float vK;\nuniform vec3 uTip;\n' + shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb * 0.7, diffuseColor.rgb * 0.72 + uTip * 0.56, vK);')
        // (Both faces of a blade take the light alike.)
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
      snowyGrass(shader);
    };
    mat.customProgramCacheKey = () => 'legendstale-grass';
    this.mesh = new THREE.InstancedMesh(whole, mat, TILES * EACH);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(TILES * EACH * 3), 3);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.m.makeScale(0, 0, 0);
    for (let i = 0; i < TILES * EACH; i++) this.mesh.setMatrixAt(i, this.m);
    for (let i = 0; i < TILES; i++) this.tiles.push({ key: NaN, i: 0, j: 0 });
  }

  private sow(slot: number, ti: number, tj: number) {
    const g = this.look.grass;
    const at = slot * EACH;
    for (let n = 0; n < EACH; n++) {
      const seed = Math.sin((ti * 131 + n) * 12.9898 + (tj * 97 + n * 3) * 78.233) * 43758.5453;
      const r1 = seed - Math.floor(seed);
      const r2 = (r1 * 917.13) % 1;
      const r3 = (r1 * 5713.7) % 1;
      const x = ti * TILE + ((n % ACROSS) + 0.1 + r1 * 0.8) * STEP;
      const z = tj * TILE + (Math.floor(n / ACROSS) + 0.1 + r2 * 0.8) * STEP;
      const y = (this.arena.dock?.floor ?? this.arena.heightAt)(x, z);
      let tall = 0;
      let wide = 1;
      const edge = Math.abs(x) > this.arena.halfX - 1.5 || Math.abs(z) > this.arena.halfZ - 1.5;
      const wheat = this.wheat.some((f) => Math.hypot(f.x - x, f.z - z) < f.r && f.in(x, z) > 0.2);
      if (!edge && !this.map.standing(x, z)) {
        if (wheat) (tall = 1.35 + r3 * 0.35), (wide = 1.35);
        else if (g.reeds && y > -0.12 && y < 0.2) tall = r3 < 0.5 ? 1.3 + r2 : 0;
        else if (y > 0.12 && !this.map.bare(x, z)) {
          // Thick here, thin there.
          const patch = 0.5 + 0.5 * Math.sin(x * 0.16 + Math.sin(z * 0.11) * 2.2) * Math.cos(z * 0.13 - x * 0.05);
          if (r3 < g.much * (0.45 + 0.85 * patch)) tall = 0.78 * g.tall * (0.6 + 0.8 * patch + 0.35 * r2);
        }
      }
      const burnt = tall > 0 ? this.groundAt(x, z, this.root) : 0;
      if (tall <= 0 || burnt > 0.2) this.m.makeScale(0, 0, 0);
      else {
        this.m.compose(this.v.set(x, y - 0.04, z), this.q.setFromAxisAngle(this.up, r2 * 6.283), this.s.set(wide * (0.85 + r3 * 0.5), tall, wide * (0.85 + r3 * 0.5)));
        if (wheat) this.root.set('#d9a83e');
        this.root.multiplyScalar(0.86 + r1 * 0.28);
        this.root.toArray(this.mesh.instanceColor!.array as Float32Array, (at + n) * 3);
      }
      this.m.toArray(this.mesh.instanceMatrix.array as Float32Array, (at + n) * 16);
    }
    // (Only this square's share is sent to the graphics chip, not the whole meadow's.)
    this.mesh.instanceMatrix.addUpdateRange(at * 16, EACH * 16);
    this.mesh.instanceColor!.addUpdateRange(at * 3, EACH * 3);
    this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor!.needsUpdate = true;
  }

  /** (`all`: every square at once, before the picture's first shown; otherwise one a frame. `cut`: a move is playing.) */
  /** Nothing growing within `r` of here, for as long as that's said (Quicksand). */
  bare(x: number, z: number, r: number) {
    this.uniforms.uBare.value.set(x, z, r);
  }
  update(clock: number, eye: THREE.Vector3, me: { x: number; y: number; z: number }, all = false, cut = false) {
    this.uniforms.uCut.value = cut ? 1 : 0;
    this.uniforms.uClock.value = clock;
    this.uniforms.uMe.value.set(me.x, me.y, me.z);
    const near = (t: { i: number; j: number }) => Math.max(0, Math.abs((t.i + 0.5) * TILE - eye.x) - TILE / 2) ** 2 + Math.max(0, Math.abs((t.j + 0.5) * TILE - eye.z) - TILE / 2) ** 2;
    const ci = Math.floor(eye.x / TILE);
    const cj = Math.floor(eye.z / TILE);
    let wanted: { key: number; i: number; j: number; d: number }[] | null = null;
    for (let i = ci - 3; i <= ci + 3; i++) {
      for (let j = cj - 3; j <= cj + 3; j++) {
        const key = i * 1000 + j;
        const d = near({ i, j });
        if (d > GRASS_FAR * GRASS_FAR || this.tiles.some((t) => t.key === key)) continue;
        if (Math.abs(i * TILE + TILE / 2) > this.arena.halfX + TILE || Math.abs(j * TILE + TILE / 2) > this.arena.halfZ + TILE) continue;
        (wanted ??= []).push({ key, i, j, d });
      }
    }
    if (!wanted) return;
    wanted.sort((a, b) => a.d - b.d);
    for (const w of all ? wanted : wanted.slice(0, 1)) {
      // (In place of the square that's furthest off.)
      let slot = -1;
      let far = w.d;
      this.tiles.forEach((t, k) => {
        const d = Number.isNaN(t.key) ? 1e9 : near(t);
        if (d > far) (far = d), (slot = k);
      });
      if (slot < 0) return;
      this.tiles[slot] = { key: w.key, i: w.i, j: w.j };
      this.sow(slot, w.i, w.j);
    }
  }

  /** The ground there has changed: whatever's growing round it is sown again. */
  dig(x: number, z: number, r: number) {
    this.tiles.forEach((t, k) => {
      if (Number.isNaN(t.key)) return;
      if (x + r > t.i * TILE && x - r < (t.i + 1) * TILE && z + r > t.j * TILE && z - r < (t.j + 1) * TILE) this.sow(k, t.i, t.j);
    });
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
