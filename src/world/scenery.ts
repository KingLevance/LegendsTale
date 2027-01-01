/* What stands on a battlefield, drawn: the pieces of its plan (places.ts) and its scattered cover, from one file of
   models (assets/models/p_places.glb, packed by scripts/pack-places.mjs). Each model is one instanced mesh, holding only
   those of its copies that are near enough to be seen, so a village costs a few dozen draw calls and no more.
   - Every map paints the same pieces its own way: snow on what faces up, sandstone for grey, its own leaves, and the
     armies' colours on their roofs and flags.
   - What stands between the camera and you thins out to a mesh of dots, and never shrinks or vanishes.
   - The great things show through the mist from further off than the ground does, so they rise up out of it. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Arena, Obstacle } from './arena';
import { Cover, CoverPart, plastic, RIM_LIGHT } from './art';
import { type Foot, plainShade, readShade, roundFoot, type Shade } from './contact';
import { modelNow } from './models';
import { LEAFY, leafPaint, leafy } from './foliage';
import { glaze, lampLight } from './panes';
import { glint, SHINE } from './shine';
import { snowy } from './snow';
import { changing } from './changing';
import type { Coat } from './places';
import { flat } from './quick';

/** How a map paints what stands on it. */
interface Paint {
  /** What takes the place of grey stone. */
  stone?: string;
  /** Leaves: one of these for each tree. */
  leaves: string[];
  /** How thick snow lies on what faces the sky (or sand, or ash: `lay`). */
  snow?: number;
  lay?: string;
  /** Everything else, pushed this way a little. */
  wash?: [string, number];
  /** What share of the windows have a light in them (three in four, if it doesn't say). */
  lit?: number;
}
const LIT = 0.74;
const PAINTS: Record<string, Paint> = {
  border: { leaves: ['#5f9e3a', '#7bb044', '#4f8d3c', '#93b84a', '#c0a03c'] },
  exam: { leaves: ['#d98a5a', '#e0a55c', '#c9b04a', '#8fae4a'], stone: '#d6c9b2' },
  bog: { leaves: ['#6d7f45', '#7f8a4a', '#5a7050', '#8c8449'], stone: '#8b9484', snow: 0.4, lay: '#68793f', wash: ['#6f7a60', 0.2] },
  dunes: { leaves: ['#6f9a3e', '#86a848'], stone: '#dba873', snow: 0.35, lay: '#efcb93', wash: ['#d9a46c', 0.14] },
  crypt: { leaves: ['#a4522c', '#b8702f', '#8a4a34'], stone: '#a59fae', wash: ['#6a5f7c', 0.14] },
  pass: { leaves: ['#3f7a5c', '#356b54', '#4c8763'], snow: 0.95, stone: '#97a3b4' },
  nest: { leaves: ['#41705f', '#507a68'], snow: 0.9, stone: '#8c9cb2', wash: ['#6d86a8', 0.16] },
  mind: { leaves: ['#b98f6a', '#a8a07c', '#94889c'], stone: '#c0bacb', wash: ['#b9b0cc', 0.18] },
  eskerfell: { leaves: ['#3f7a5c', '#356b54', '#41705f'], snow: 0.95, stone: '#8c9cb2', wash: ['#5b6c8c', 0.2], lit: 0 },
  elderhay: { leaves: ['#4f8d3c', '#6aa848', '#3f7a3a', '#7bb044'], stone: '#a7ab98', wash: ['#5f8f4a', 0.16] },
  recordhouse: { leaves: ['#4f7f45', '#5f8f4a', '#a8763a', '#3f6f48'], stone: '#a3a3a6' },
  kingshill: { leaves: ['#4f8d4c', '#c98a3c', '#7bb044', '#3f7a4c'], stone: '#d3cab8' },
  gate: { leaves: ['#9a5a30', '#84603a', '#7a6a44'], stone: '#9c938e', wash: ['#6b5148', 0.16] },
  sundering: { leaves: ['#6a5a78', '#7a5f6a'], stone: '#8d8299', wash: ['#5b4a78', 0.22] },
  // Magacia: pale stone, and blossom among the green.
  magacia: { leaves: ['#7bb044', '#f29bb8', '#5f9e3a', '#f7bccb', '#8fbf4a', '#efb04a'], stone: '#cfc3ae' },
};
/** What one piece may be painted as, whatever the map. */
const COATS: Record<Coat, Paint> = {
  ice: { leaves: ['#8fc4d6'], stone: '#a6daf6', snow: 0.95, wash: ['#9ad6f6', 0.45] },
  gloom: { leaves: ['#4a3a60'], stone: '#a294bd', wash: ['#7a62a4', 0.3] },
  gilt: { leaves: ['#f3e6b4'], stone: '#f1e8d3', wash: ['#fff0cf', 0.14] },
};
const SKY_SNOW = '#f4f9ff';

/** What comes down off the trees here, if anything does: their own colours, and in town the blossom. (Nothing in the snow.) */
export function fallsOf(arena: Arena): string[] | null {
  const id = arena.contract ?? 'border';
  const own = PAINTS[id];
  if (!own || own.snow || !arena.obstacles.some((o) => o.kind === 'tree')) return null;
  return arena.dock ? own.leaves.filter((c) => new THREE.Color(c).b > new THREE.Color(c).g) : own.leaves;
}

/** How much further than the ground the great things can be seen. */
const CLEAR = 0.7;

export const SCENERY_FADE = /* glsl */ `
float lsDots( vec2 p ) {
  vec2 q = floor( mod( p, 4.0 ) );
  return fract( dot( q, vec2( 0.25, 0.5 ) ) + floor( q.y * 0.5 ) * 0.125 + mod( q.x + q.y, 2.0 ) * 0.3125 ) * 0.94 + 0.03;
}`;

function material(clear: boolean, lit: { value: number }, leaves = false): THREE.MeshPhongMaterial {
  const m = new THREE.MeshPhongMaterial({ color: '#ffffff', vertexColors: true, shininess: 12, specular: '#101010', side: leaves ? THREE.DoubleSide : THREE.FrontSide });
  plastic(m);
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uRim = RIM_LIGHT;
    shader.vertexShader = 'attribute float aFade;\nattribute vec2 aFoot;\nvarying float vFade;\nvarying vec2 vFoot;\n' + shader.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>\n#ifdef USE_FOG\nvFogDepth *= ${clear ? CLEAR.toFixed(2) : '0.94'};\n#endif\nvFade = aFade;\nvFoot = aFoot;`);
    // (`aFoot`: how far up it is off the ground it stands on, for it to go dark close to: the corners alone are too far apart to
    // say so. And how polished it is.)
    shader.fragmentShader = `uniform vec3 uRim;\nvarying float vFade;\nvarying vec2 vFoot;\n${SCENERY_FADE}\n` + shader.fragmentShader
      .replace('void main() {', `${SHINE}\nvoid main() {`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif ( vFade > lsDots( gl_FragCoord.xy ) ) discard;')
      .replace('#include <lights_phong_fragment>', `diffuseColor.rgb *= 1.0 - vec3(0.58, 0.56, 0.48) * exp(-2.2 * max(vFoot.x, 0.0));
#include <lights_phong_fragment>${glint('max( vFoot.y, 0.0 )', '0.05 + 0.4 * sqrt( material.diffuseColor )', 46)}`)
      .replace('#include <opaque_fragment>', `{
  float rim = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.5);
  outgoingLight += uRim * rim;
  if (vFoot.y > 0.01) outgoingLight = mix(outgoingLight, outgoingLight * 0.62 + sqrt(material.diffuseColor) * lsRound(normalize(normal), normalize(vViewPosition)) * 0.62, vFoot.y * (0.45 + 0.55 * rim));
}
#include <opaque_fragment>`);
    if (leaves) leafPaint(shader);
    else lampLight(shader, lit);
    snowy(shader);
  };
  m.customProgramCacheKey = () => `legendstale-scenery-${clear}-${leaves}`;
  return m;
}

/** One model's copies: all of them kept here, and the near ones handed to the graphics. */
/** How near a thing has to be to cast a shadow. */
const SHADOWS = 34;

/** The last town's streets as they were put together (see `slices`), and what of it went into them: you come back to the same
    one after everything you do, and it's a good part of the work of raising it. */
let town: { plan: string; laid: Set<string>; slices: Map<string, THREE.BufferGeometry> } | null = null;

export class Herd {
  readonly mesh: THREE.InstancedMesh;
  /** (What rubble.ts asks for of whatever it moves: see CoverPart.) */
  readonly instanceMatrix = { needsUpdate: false };
  private all: Float32Array;
  private tint: Float32Array;
  private fades: Float32Array;
  private slot: Int32Array;
  private fadeAttr: THREE.InstancedBufferAttribute;
  private homes: { x: number; z: number }[] = [];
  /** How many are drawn, and of those (they come first) how many are near enough for their shadows to matter. */
  private shown = 0;
  private close = 0;

  constructor(geo: THREE.BufferGeometry, mat: THREE.Material, private n: number, private reach: number, private shadows: boolean) {
    this.mesh = new THREE.InstancedMesh(geo, mat, n);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = shadows;
    this.mesh.receiveShadow = true;
    this.mesh.count = 0;
    this.all = new Float32Array(n * 16);
    this.tint = new Float32Array(n * 3).fill(1);
    this.fades = new Float32Array(n);
    this.slot = new Int32Array(n).fill(-1);
    this.fadeAttr = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
    // (Only those close by cast a shadow: past that it can't be made out through the mist.)
    this.mesh.onBeforeShadow = () => void (this.mesh.count = this.close);
    this.mesh.onAfterShadow = () => void (this.mesh.count = this.shown);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
    geo.setAttribute('aFade', this.fadeAttr);
  }

  /** (Where it's judged near or far from, for good: it may topple, but it doesn't travel.) */
  home(i: number, x: number, z: number) {
    this.homes[i] = { x, z };
  }

  setMatrixAt(i: number, m: THREE.Matrix4) {
    m.toArray(this.all, i * 16);
    const s = this.slot[i];
    if (s < 0) return;
    m.toArray(this.mesh.instanceMatrix.array as Float32Array, s * 16);
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  setTint(i: number, c: THREE.Color) {
    c.toArray(this.tint, i * 3);
    const s = this.slot[i];
    if (s < 0) return;
    c.toArray(this.mesh.instanceColor!.array as Float32Array, s * 3);
    this.mesh.instanceColor!.needsUpdate = true;
  }

  /** 0 solid .. 1 gone, by way of dots. */
  setFade(i: number, k: number) {
    if (this.fades[i] === k) return;
    this.fades[i] = k;
    const s = this.slot[i];
    if (s < 0) return;
    this.fadeAttr.array[s] = k;
    this.fadeAttr.needsUpdate = true;
  }

  /** Choose which are near enough to draw. */
  gather(x: number, z: number, k: number) {
    const R = this.reach * k;
    const M = this.mesh.instanceMatrix.array as Float32Array;
    const C = this.mesh.instanceColor!.array as Float32Array;
    let c = 0;
    let same = true;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < this.n; i++) {
        const h = this.homes[i];
        const d = h ? (h.x - x) ** 2 + (h.z - z) ** 2 : 0;
        const close = d < SHADOWS * SHADOWS && d < R * R;
        if (pass === 0 ? !close : close) continue;
        const to = d < R * R ? c++ : -1;
        if (this.slot[i] !== to) same = false;
        this.slot[i] = to;
      }
      if (pass === 0) this.close = c;
    }
    // (None near enough: the shadows needn't so much as ask after it.)
    this.mesh.castShadow = this.shadows && this.close > 0;
    if (same && c === this.shown) return;
    this.shown = c;
    for (let i = 0; i < this.n; i++) {
      const s = this.slot[i];
      if (s < 0) continue;
      for (let j = 0; j < 16; j++) M[s * 16 + j] = this.all[i * 16 + j];
      for (let j = 0; j < 3; j++) C[s * 3 + j] = this.tint[i * 3 + j];
      this.fadeAttr.array[s] = this.fades[i];
    }
    this.mesh.count = c;
    this.mesh.visible = c > 0;
    this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor!.needsUpdate = this.fadeAttr.needsUpdate = true;
  }
}

const TMP = new THREE.Color();

/** Pieces with iron in them; and how polished it is. (Gold's told by its colour, whatever it's on.) */
const IRON = /^(cannon|shieldrack|rack|lantern|postlantern|torch|chest|keg|target|catapult)$/;

/** A model out of the file, painted for this map (and this army), or null if there's none of that name. */
function painted(name: string, k: number, p: Paint, team: THREE.Color): { geo: THREE.BufferGeometry; colors: string[] } | null {
  const raw = MADE[name]?.() ?? fromFile(name);
  if (!raw) return null;
  const pos = raw.getAttribute('position');
  const nor = raw.getAttribute('normal');
  const col = raw.getAttribute('color');
  const n = pos.count;
  const out = new Float32Array(n * 3);
  const foot = new Float32Array(n * 2);
  const iron = IRON.test(name);
  const stone = p.stone ? new THREE.Color(p.stone) : null;
  const snow = new THREE.Color(p.lay ?? SKY_SNOW);
  const wash = p.wash ? new THREE.Color(p.wash[0]) : null;
  const leaf = name.endsWith('.leaf');
  const rock = /^(rock|crag|cairn|menhir)/.test(name);
  const c = new THREE.Color();
  const sum = new THREE.Color(0, 0, 0);
  let mean = 0;
  if (leaf) for (let i = 0; i < n; i++) mean += (0.3 * col.getX(i) + 0.6 * col.getY(i) + 0.1 * col.getZ(i)) / n;
  const tree = new THREE.Color(p.leaves[0]);
  for (let i = 0; i < n; i++) {
    c.setRGB(col.getX(i), col.getY(i), col.getZ(i));
    const lum = 0.3 * c.r + 0.6 * c.g + 0.1 * c.b;
    const max = Math.max(c.r, c.g, c.b);
    const golden = max > 0.4 && c.g > 0.36 * c.r && c.g < 0.8 * c.r && c.b < 0.2 * c.r;
    // (How much of the sky is open to it: see scripts/shade-places.mjs. In a nation's colour it's kept under a half.)
    const a = col.itemSize === 4 ? col.getW(i) : 1;
    const open = a < 0.5 ? a / 0.45 : (a - 0.55) / 0.45;
    if (leaf) {
      // (Each tree's own colour is put on it as it's placed; in the snow it's put on here, under the white.)
      c.setScalar(Math.min(1.5, lum / (mean || 1)));
      if (p.snow) c.multiply(tree);
    } else if (a < 0.5) {
      c.copy(team).multiplyScalar(0.35 + 1.15 * max);
    } else {
      const sat = max > 0 ? (max - Math.min(c.r, c.g, c.b)) / max : 0;
      if (stone && (sat < 0.42 || rock)) c.lerp(TMP.copy(stone).multiplyScalar(Math.min(1.5, 0.3 + lum * 2.1)), rock ? 0.9 : 0.75 * (1 - Math.max(0, sat - 0.25) / 0.17 * 0.6));
      if (wash) c.lerp(TMP.copy(wash).multiplyScalar(0.4 + lum * 1.6), p.wash![1]);
    }
    const up = nor.getY(i);
    if (p.snow) {
      const s = Math.min(1, Math.max(0, (up - 0.42) / 0.3));
      c.lerp(snow, s * p.snow);
    }
    // Darker toward its foot, as if the ground were close (it is), and wherever less of the sky gets in: under its eaves, in
    // its doorways, deep among its leaves.
    const y = pos.getY(i) * k;
    const low = Math.min(1, Math.max(0, y / 1.6));
    c.multiplyScalar(0.82 + 0.18 * low * (2 - low));
    const shut = 1 - Math.min(1, Math.max(0, open));
    c.setRGB(c.r * (1 - 0.6 * shut), c.g * (1 - 0.58 * shut), c.b * (1 - 0.5 * shut));
    foot[i * 2] = y;
    foot[i * 2 + 1] = p === COATS.ice ? 0.9 : leaf ? 0 : golden ? 0.8 : iron && max - Math.min(c.r, c.g, c.b) < 0.3 * max ? 0.7 : 0;
    out[i * 3] = c.r;
    out[i * 3 + 1] = c.g;
    out[i * 3 + 2] = c.b;
    sum.r += c.r / n;
    sum.g += c.g / n;
    sum.b += c.b / n;
  }
  glaze(name, pos, nor, out, foot);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', pos);
  geo.setAttribute('normal', nor);
  geo.setAttribute('color', new THREE.BufferAttribute(out, 3));
  geo.setAttribute('aFoot', new THREE.BufferAttribute(foot, 2));
  if (raw.index) geo.setIndex(raw.index);
  if (leaf && !p.snow) sum.multiply(tree);
  return { geo, colors: ['#' + sum.getHexString(), '#' + sum.clone().multiplyScalar(0.7).getHexString()] };
}

/** One piece by itself, painted and at its proper size in metres, for a room to be furnished with (or null). */
export function piece(name: string, k: number, dye?: string, coat?: Coat): THREE.BufferGeometry | null {
  const p = coat ? COATS[coat] : PAINTS.magacia;
  const g = painted(name, k, p, new THREE.Color(dye ?? '#7b4fd0'))?.geo;
  if (!g) return null;
  if (name.endsWith('.leaf') && !p.snow) {
    const c = g.getAttribute('color');
    const t = new THREE.Color(p.leaves[0]);
    for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * t.r, c.getY(i) * t.g, c.getZ(i) * t.b);
  }
  const out = (g.index ? g.toNonIndexed() : g.clone()).scale(k, k, k);
  for (const a of Object.keys(out.attributes)) if (!['position', 'normal', 'color'].includes(a)) out.deleteAttribute(a);
  return out;
}

/** (The file keeps its corners as small whole numbers, scaled by the piece's own node: here they're made plain.) */
const FILED = new Map<string, THREE.BufferGeometry | null>();
function fromFile(name: string): THREE.BufferGeometry | null {
  if (FILED.has(name)) return FILED.get(name)!;
  const root = modelNow('places')?.scene;
  // (three takes the dot out of a node's name.)
  const mesh = root?.getObjectByName(name.replace('.', '')) as THREE.Mesh | undefined;
  if (!root || !mesh?.geometry) {
    if (root) FILED.set(name, null);
    return null;
  }
  root.updateMatrixWorld(true);
  const src = mesh.geometry;
  const plain = (key: string, size: number) => {
    const a = src.getAttribute(key);
    if (a.itemSize >= size) return new THREE.BufferAttribute(flat(a, size), size);
    const [f, has] = [new Float32Array(a.count * size).fill(1), flat(a)];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) f[i * size + k] = has[i * a.itemSize + k];
    return new THREE.BufferAttribute(f, size);
  };
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', plain('position', 3).applyMatrix4(mesh.matrixWorld));
  geo.setAttribute('normal', plain('normal', 3));
  geo.setAttribute('color', plain('color', 4));
  if (src.index) geo.setIndex(src.index.clone());
  FILED.set(name, geo);
  return geo;
}

/** The shade a model lays on the ground about it: its own picture of it, if it came with one, or as a block of its size would (none, if
    nothing of it comes near the ground). `k`: how many metres to one of its units. */
const SHADES = new Map<string, Shade | null>();
function shadeOf(name: string, k: number): Shade | null {
  const key = MADE[name] ? `${name}:${k.toFixed(1)}` : name;
  if (SHADES.has(key)) return SHADES.get(key)!;
  const kept = MADE[name] ? undefined : (modelNow('places')?.scene.getObjectByName(name.replace('.', ''))?.userData.shade as Parameters<typeof readShade>[0] | undefined);
  let s = kept ? readShade(kept) : null;
  if (!kept) {
    // (Of what's within a stride of the ground, the breadth; of all of it, the height.)
    const pos = (MADE[name]?.() ?? fromFile(name))?.getAttribute('position');
    let [x, z, y] = [0, 0, 0];
    for (let i = 0; i < (pos?.count ?? 0); i++) {
      y = Math.max(y, pos!.getY(i));
      if (pos!.getY(i) * k > 0.5) continue;
      x = Math.max(x, Math.abs(pos!.getX(i)));
      z = Math.max(z, Math.abs(pos!.getZ(i)));
    }
    if (x > 0 && z > 0) s = plainShade(x, z, y);
  }
  SHADES.set(key, s);
  return s;
}

/** A shape in one colour (and lighter or darker with height). */
function shade(geo: THREE.BufferGeometry, color: string, low = 1): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  const c = new THREE.Color(color);
  const pos = g.getAttribute('position');
  const out = new Float32Array(pos.count * 4);
  for (let i = 0; i < pos.count; i++) {
    const k = low + (1 - low) * ((pos.getY(i) - min.y) / (max.y - min.y || 1));
    out.set([c.r * k, c.g * k, c.b * k, 1], i * 4);
  }
  g.setAttribute('color', new THREE.BufferAttribute(out, 4));
  return g;
}

const block = (w: number, h: number, d: number, x: number, y: number, z: number, c: string, low = 1) => shade(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), c, low);
/** The lid of a king's tomb, its foot at nought: `TOMB_RIM` up, it's shut. */
export const TOMB_RIM = 0.82;
export const tombLid = () =>
  mergeGeometries([block(1.28, 0.14, 2.5, 0, 0, 0, '#b4aea2'), block(0.86, 0.1, 2.06, 0, 0.14, 0, '#a29c90'), ...[0.42, 0.24].map((r, i) => shade(new THREE.CylinderGeometry(r, r, 0.05 + i * 0.03, 20).translate(0, 0.26, -0.5), i ? '#a29c90' : '#d9a83a')), block(0.5, 0.05, 0.08, 0, 0.24, 0.35, '#d9a83a'), block(0.36, 0.05, 0.08, 0, 0.24, 0.55, '#d9a83a')])!;

/** The few pieces no pack has. */
const made = new Map<string, THREE.BufferGeometry>();
const once = (name: string, make: () => THREE.BufferGeometry) => () => {
  if (!made.has(name)) made.set(name, make());
  return made.get(name)!;
};
const bims = changing(shade);
const MADE: Record<string, () => THREE.BufferGeometry> = {
  // Bim's changing room, and what stands about outside it.
  changing: once('changing', () => mergeGeometries(bims.room())!),
  folding: once('folding', () => mergeGeometries(bims.folding())!),
  trunk: once('trunk', () => mergeGeometries(bims.trunk())!),
  hatstand: once('hatstand', () => mergeGeometries(bims.hatstand())!),
  // A date palm: a leaning, ringed trunk, and a crown of fronds that arch over and hang.
  palm: once('palm', () => {
    const bits: THREE.BufferGeometry[] = [];
    const at = (k: number) => new THREE.Vector3(0.9 * k * k, 5.6 * k, 0);
    for (let i = 0; i < 7; i++) {
      const a = at(i / 7);
      const b = at((i + 1) / 7);
      const g = new THREE.CylinderGeometry(0.2 - i * 0.012, 0.27 - i * 0.016, a.distanceTo(b) * 1.04, 7);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()));
      g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, 0);
      bits.push(shade(g, i % 2 ? '#8a6238' : '#7a5530', 0.8));
    }
    for (let i = 0; i < 3; i++) bits.push(shade(new THREE.SphereGeometry(0.2, 7, 5).translate(0.9 + Math.cos(i * 2.1) * 0.25, 5.35, Math.sin(i * 2.1) * 0.25), '#b0702a'));
    return mergeGeometries(bits)!;
  }),
  'palm.leaf': once('palm.leaf', () => {
    const bits: THREE.BufferGeometry[] = [];
    for (let f = 0; f < 10; f++) {
      const turn = (f / 10) * Math.PI * 2 + (f % 2) * 0.2;
      const up = f % 2 ? 0.9 : 0.35;
      const P: number[] = [];
      const rib = (k: number) => [2.9 * k * (1 - 0.18 * k), up * 1.5 * k - 2.5 * k * k, 0.42 * Math.sin(Math.PI * Math.min(1, k * 0.86 + 0.1))];
      for (let i = 0; i < 6; i++) {
        const [x0, y0, w0] = rib(i / 6);
        const [x1, y1, w1] = i === 5 ? [2.45, up * 1.5 - 2.6, 0] : rib((i + 1) / 6);
        for (const s of [-1, 1]) {
          const quad = [x0, y0, 0, x1, y1, 0, x1, y1 - w1 * 0.45, w1 * s, x0, y0, 0, x1, y1 - w1 * 0.45, w1 * s, x0, y0 - w0 * 0.45, w0 * s];
          P.push(...quad);
          for (let q = 0; q < 18; q += 9) P.push(...quad.slice(q + 6, q + 9), ...quad.slice(q + 3, q + 6), ...quad.slice(q, q + 3)); // (its underside)
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
      bits.push(shade(g.rotateY(turn).translate(0.9, 5.6, 0), '#7aa84a', 0.6));
    }
    return mergeGeometries(bits)!;
  }),
  // A needle of stone, its tip gilded, bands cut round it.
  obelisk: once('obelisk', () => {
    const box = (r0: number, r1: number, h: number, y: number, c: string, low = 1) => shade(new THREE.CylinderGeometry(r1, r0, h, 4, 1).rotateY(Math.PI / 4).translate(0, y + h / 2, 0), c, low);
    return mergeGeometries([box(0.82, 0.78, 0.3, 0, '#8a8680'), box(0.62, 0.58, 0.2, 0.3, '#77736c'), box(0.5, 0.33, 2.5, 0.5, '#a5a098', 0.8), box(0.47, 0.46, 0.08, 1.2, '#6d6961'), box(0.41, 0.405, 0.08, 2.1, '#6d6961'), box(0.34, 0.0, 0.5, 3, '#e8b23c')])!;
  }),
  // A king's tomb, of cut stone, and nobody in it. (Its lid's another thing: see `tombLid`.)
  tomb: once('tomb', () =>
    mergeGeometries([
      block(1.5, 0.16, 2.7, 0, 0, 0, '#7d786f'),
      ...[-1, 1].flatMap((k) => [block(0.17, 0.66, 2.36, 0.5 * k, 0.16, 0, '#a5a098', 0.7), block(0.83, 0.66, 0.17, 0, 0.16, 1.095 * k, '#a5a098', 0.7), block(0.05, 0.1, 2.2, 0.6 * k, 0.5, 0, '#d9a83a')]),
      block(0.83, 0.02, 2.02, 0, 0.17, 0, '#15130f'),
    ])!,
  ),
  // Flags on a string, from one lamp to the next.
  bunting: once('bunting', () => {
    const bits: THREE.BufferGeometry[] = [];
    const W = 6.84;
    const at = (k: number) => new THREE.Vector3((k - 0.5) * W, 2.7 - 0.6 * 4 * k * (1 - k), 0);
    const colors = ['#e2502c', '#f0c24a', '#3dc795', '#3fa9ee', '#8f63e0', '#f3ead4'];
    for (let i = 0; i < 14; i++) {
      const [a, b] = [at(i / 14), at((i + 1) / 14)];
      const g = new THREE.CylinderGeometry(0.018, 0.018, a.distanceTo(b), 3);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, 0);
      bits.push(shade(g, '#6a5140'));
      const [x, y] = [(a.x + b.x) / 2, (a.y + b.y) / 2];
      const f = new THREE.BufferGeometry();
      f.setAttribute('position', new THREE.BufferAttribute(new Float32Array([x - 0.17, y, 0.01, x, y - 0.44, 0.01, x + 0.17, y, 0.01, x + 0.17, y, -0.01, x, y - 0.44, -0.01, x - 0.17, y, -0.01]), 3));
      f.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(12), 2));
      bits.push(shade(f, colors[i % colors.length], 0.85));
    }
    return mergeGeometries(bits)!;
  }),
  // A pole with ribbons streaming off the top of it.
  streamers: once('streamers', () => {
    const bits = [shade(new THREE.CylinderGeometry(0.06, 0.09, 5, 7).translate(0, 2.5, 0), '#8a6238'), shade(new THREE.SphereGeometry(0.16, 8, 6).translate(0, 5.05, 0), '#f0c24a')];
    ['#3dc795', '#f3ead4', '#f0c24a'].forEach((c, n) => {
      const P: number[] = [];
      const at = (k: number, up: number) => [0.08 + 2.3 * k, 4.85 - n * 0.42 - 0.5 * k * k + 0.16 * Math.sin(k * 7 + n * 2) - up * (0.3 - 0.16 * k), 0.34 * Math.sin(k * 5 + n) * k];
      for (let i = 0; i < 8; i++) {
        const q = [at(i / 8, 0), at(i / 8, 1), at((i + 1) / 8, 1), at((i + 1) / 8, 0)];
        for (const o of [[0, 1, 2, 0, 2, 3], [2, 1, 0, 3, 2, 0]]) for (const j of o) P.push(...q[j]);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
      bits.push(shade(g, c, 0.85));
    });
    return mergeGeometries(bits)!;
  }),
  // A plank bridge with a rail down each side, laid along the road (z).
  bridge: once('bridge', () => {
    const bits: THREE.BufferGeometry[] = [];
    const [L, W] = [15, 7.4];
    for (let i = 0; i < 20; i++) bits.push(shade(new THREE.BoxGeometry(W + ((i * 7) % 5) * 0.09, 0.2, L / 20 - 0.07).translate((((i * 3) % 4) - 1.5) * 0.06, 0, (i + 0.5) * (L / 20) - L / 2), i % 3 ? '#9a6c40' : '#86592f'));
    for (const k of [-1, 1]) {
      for (let i = 0; i < 5; i++) bits.push(shade(new THREE.BoxGeometry(0.34, 2.6, 0.34).translate(k * (W / 2 - 0.1), 0.35, (i / 4 - 0.5) * (L - 0.6)), '#6d4826'), shade(new THREE.BoxGeometry(0.46, 0.16, 0.46).translate(k * (W / 2 - 0.1), 1.7, (i / 4 - 0.5) * (L - 0.6)), '#86592f'));
      for (const y of [0.75, 1.35]) bits.push(shade(new THREE.BoxGeometry(0.16, 0.2, L - 0.5).translate(k * (W / 2 - 0.1), y, 0), '#8a5d34'));
    }
    return mergeGeometries(bits)!;
  }),
  // A bed of flowers.
  flowers: once('flowers', () => {
    const bits: THREE.BufferGeometry[] = [];
    const colors = ['#ff8fb0', '#ffd45e', '#fff6ea', '#b58cff', '#ff7a5c'];
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4;
      const d = 0.16 * Math.sqrt(i) * 1.5;
      const [x, z, h] = [Math.sin(a) * d * 1.3, Math.cos(a) * d * 0.8, 0.3 + ((i * 7) % 5) * 0.05];
      bits.push(shade(new THREE.ConeGeometry(0.1, h, 3, 1, true).translate(x, h / 2, z), '#5f9e3a', 0.7), shade(new THREE.OctahedronGeometry(0.135, 0).scale(1, 0.7, 1).translate(x, h + 0.03, z), colors[i % 5]));
    }
    return mergeGeometries(bits)!;
  }),
  // Books, stacked by someone in a hurry.
  books: once('books', () => {
    const bits: THREE.BufferGeometry[] = [];
    ['#7b4fd0', '#c9503f', '#2f7f8f', '#d8a23c', '#3f6fbf', '#8a3f6a'].forEach((c, i) => {
      const [w, h, d] = [0.8 - (i % 3) * 0.08, 0.15 + (i % 2) * 0.05, 0.56];
      const put = (g: THREE.BufferGeometry) => g.rotateY(((i * 37) % 10) * 0.09 - 0.4).translate(0, 0.1 + i * 0.185, 0);
      bits.push(shade(put(new THREE.BoxGeometry(w, h, d)), c), shade(put(new THREE.BoxGeometry(w - 0.05, h - 0.06, d).translate(0.04, 0, 0.02)), '#fff3d8'));
    });
    return mergeGeometries(bits)!;
  }),
  // A piece of land that never came down: grass on it, a tree, and somebody's tower.
  isle: once('isle', () => {
    const bits: THREE.BufferGeometry[] = [];
    const rock = new THREE.ConeGeometry(7, 11, 9, 5).rotateX(Math.PI).translate(0, -5.6, 0);
    const p = rock.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const k = 1 + 0.2 * Math.sin(x * 1.7 + y * 2.3) * Math.cos(z * 1.9 - y);
      p.setXYZ(i, x * k, y + 0.5 * Math.sin(x + z), z * k);
    }
    bits.push(shade(rock, '#a08a78', 0.6), shade(new THREE.CylinderGeometry(7.2, 6.4, 1.1, 11).translate(0, 0, 0), '#7bb04a', 0.8));
    bits.push(shade(new THREE.CylinderGeometry(1.5, 1.8, 7, 10).translate(-1.4, 3.8, 0), '#e6dcc6', 0.8), shade(new THREE.CylinderGeometry(2, 1.7, 0.7, 10).translate(-1.4, 7.4, 0), '#b99a6c'), shade(new THREE.ConeGeometry(2.3, 4, 10).translate(-1.4, 9.7, 0), '#7a55b8', 0.8));
    bits.push(shade(new THREE.BoxGeometry(0.7, 1, 0.1).translate(-1.4, 5, 1.62), '#ffe08a'), shade(new THREE.CylinderGeometry(0.22, 0.3, 2.2, 6).translate(3.4, 1.5, 1), '#7a5530'), shade(new THREE.IcosahedronGeometry(1.7, 1).translate(3.4, 3.6, 1), '#f29bb8', 0.75), shade(new THREE.IcosahedronGeometry(1.2, 1).translate(1.9, 1.2, -3.6), '#5f9e3a', 0.75));
    return mergeGeometries(bits)!;
  }),
  // A sheep's worth of nothing: an arch's feet are drawn by the arch.
  archfoot: once('archfoot', () => shade(new THREE.BoxGeometry(0.01, 0.01, 0.01), '#808080')),
};

/** What a kind of cover is drawn as when no plan says: its model, and how wide that is, in its own units. */
const STAND_IN: Partial<Record<Obstacle['kind'], [string, number][]>> = {
  crag: [['crag', 0.86], ['cragB', 0.86], ['cragC', 0.88]],
  tent: [['yurt', 0.72]],
  wall: [['wallslope', 2], ['wallbroken', 2]],
  pillar: [['column', 0.75]],
};
/** What's left where a building or a wall came down. */
const WRECK: Partial<Record<Obstacle['kind'], [string, number]>> = { building: ['ruin', 0.72], rampart: ['rubble', 1.9] };

/** Lightly built and low things needn't be drawn as far off as a church. */
const reachOf = (h: number) => (h > 5 ? 112 : h > 2.2 ? 84 : h > 1 ? 56 : 38);

export class Scenery implements Cover {
  readonly group = new THREE.Group();
  readonly parts = new Map<Obstacle, CoverPart[]>();
  readonly colors = new Map<Obstacle, string[]>();
  readonly wrecks = new Map<Obstacle, CoverPart>();
  /** What of the field's cover this has no model for (it's drawn as it always was: see buildObstacles). */
  readonly left: Obstacle[] = [];
  /** Where each thing meets the ground, and the shade it lays there (see contact.ts). */
  readonly feet: Foot[] = [];
  private herds: Herd[] = [];
  private lit = { value: LIT };
  private mats = [material(false, this.lit), material(true, this.lit), material(false, this.lit, true)];
  private at = { x: 1e9, z: 1e9 };
  private sails: { part: CoverPart; o: Obstacle; spin: number }[] = [];
  private decor: { herd: Herd; i: number; x: number; z: number; r: number; big: number; fade: number }[] = [];
  private m = new THREE.Matrix4();
  private m2 = new THREE.Matrix4();

  constructor(arena: Arena, teams: [string, string]) {
    const own = PAINTS[arena.contract ?? 'border'] ?? PAINTS.border;
    this.lit.value = own.lit ?? LIT;
    const grey = new THREE.Color('#9b8f82');
    const team = teams.map((t) => new THREE.Color(t).lerp(grey, 0.12));
    interface Want {
      o?: Obstacle;
      m: THREE.Matrix4;
      part: 'whole' | 'wreck' | 'sails' | 'decor';
      x: number;
      z: number;
      r: number;
      h: number;
    }
    const wants = new Map<string, { name: string; side: number; k: number; dye?: string; coat?: Coat; list: Want[] }>();
    const ask = (name: string, side: number, k: number, w: Want, dye?: string, coat?: Coat) => {
      const key = `${name}|${side}|${dye ?? ''}|${coat ?? ''}`;
      const e = wants.get(key) ?? { name, side, k, dye, coat, list: [] };
      e.list.push(w);
      wants.set(key, e);
    };
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const stand = (x: number, y: number, z: number, rot: number, s: number, sy = s) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(up, rot), new THREE.Vector3(s, sy, s));
    let pick = 0;
    for (const o of arena.obstacles) {
      if (o.of) continue;
      let name = o.model;
      let k = (o.k ?? 1) * o.s;
      if (!name) {
        const of = STAND_IN[o.kind];
        if (of) {
          const [n, half] = of[pick++ % of.length];
          name = n;
          k = o.r / half;
          if (o.kind === 'wall') k = (o.s * 1.9) / half;
        }
      }
      if (!name || !(MADE[name] ?? fromFile(name))) {
        this.left.push(o);
        // (The notice board stands on two thin posts.)
        if (o.kind !== 'board') this.feet.push(roundFoot(o));
        continue;
      }
      // It stands on the lowest ground under it, so that on a slope none of it hangs in the air.
      let g = arena.heightAt(o.x, o.z);
      if (o.kind !== 'tree') {
        const e = o.r * 0.85;
        for (const [a, b] of [[e, 0], [-e, 0], [0, e], [0, -e]]) g = Math.min(g, arena.heightAt(o.x + a, o.z + b));
        for (const m of o.parts ?? []) g = Math.min(g, arena.heightAt(m.x, m.z));
        g = Math.max(g, arena.heightAt(o.x, o.z) - o.h * 0.25);
      }
      const sink = o.kind === 'crag' || o.kind === 'rock' ? 0.12 * o.h : 0.05;
      const side = o.side ?? (o.kind === 'tent' ? 0 : -1);
      const w = (part: Want['part'], m: THREE.Matrix4): Want => ({ o, m, part, x: o.x, z: o.z, r: o.r, h: o.h });
      ask(name, side, k, w('whole', stand(o.x, g - sink, o.z, o.rot, k)), o.color, o.coat);
      if (MADE[`${name}.leaf`] || fromFile(`${name}.leaf`)) ask(`${name}.leaf`, side, k, w('whole', stand(o.x, g - sink, o.z, o.rot, k)), undefined, o.coat);
      if (name === 'windmill') ask('sails', side, k, w('sails', stand(o.x, g - sink, o.z, o.rot, k).multiply(this.m.makeTranslation(0, 0.96, 0.385))));
      const shade = shadeOf(name, k);
      if (shade) this.feet.push({ shade, x: o.x, z: o.z, rot: o.rot, k, o });
      const wreck = WRECK[o.kind];
      const ruin = wreck && !arena.walk && shadeOf(wreck[0], 1);
      if (ruin) this.feet.push({ shade: ruin, x: o.x, z: o.z, rot: o.rot, k: (o.r / wreck[1]) * (o.kind === 'rampart' ? 1.5 : 1), o, wreck: true });
      if (wreck) ask(wreck[0], -1, o.r / wreck[1], w('wreck', stand(o.x, g - 0.1, o.z, o.rot, (o.r / wreck[1]) * (o.kind === 'rampart' ? 1.5 : 1), (o.r / wreck[1]) * (o.kind === 'rampart' ? 0.55 : 0.85))));
    }
    for (const d of arena.place?.decor ?? []) {
      const g = d.level ? 0 : arena.heightAt(d.x, d.z);
      if (!d.level && g < 0.02) continue;
      const shade = (d.y ?? 0) < 0.6 && !d.level ? shadeOf(d.m, d.s) : null;
      if (shade) this.feet.push({ shade, x: d.x, z: d.z, rot: d.rot, k: d.s });
      ask(d.m, d.side ?? -1, d.s, { m: stand(d.x, g + (d.y ?? 0), d.z, d.rot, d.s), part: 'decor', x: d.x, z: d.z, r: 1, h: 1 }, d.dye, d.coat);
    }
    const c = new THREE.Color();
    // In town nothing breaks, and there's hardly two buildings alike: they're drawn a slice of the town at a time.
    const slices = new Map<string, THREE.BufferGeometry[]>();
    const plan = arena.dock ? JSON.stringify([own, [...wants].map(([key, { k, list }]) => [key, k, list.map((w) => [w.part, ...w.m.elements])])]) : '';
    const again = plan && town?.plan === plan ? town : null;
    const laid = again?.laid ?? new Set<string>();
    for (const [want, { name, side, k, dye, coat, list }] of wants) {
      if (again && laid.has(want)) continue;
      const p = coat ? COATS[coat] : own;
      const made = painted(name, k, p, dye ? new THREE.Color(dye) : team[side < 0 ? 0 : side]);
      if (!made) continue;
      made.geo.computeBoundingBox();
      const tall = made.geo.boundingBox!.max.y * k;
      const great = tall > 5 && !name.startsWith('tree');
      // (And so nothing's ever a wreck.)
      if (arena.walk && list[0].part === 'wreck') continue;
      const tufted = LEAFY.test(name);
      if (arena.walk && !tufted && (great || (tall < 1.3 && list.length < 8)) && list.every((w) => w.part !== 'sails')) {
        laid.add(want);
        for (const w of list) {
          const g = (made.geo.index ? made.geo.toNonIndexed() : made.geo.clone()).applyMatrix4(w.m);
          for (const at of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'aFoot'].includes(at)) g.deleteAttribute(at);
          const C = g.getAttribute('color');
          const v = 0.9 + 0.2 * (Math.abs(Math.sin(w.x * 12.9898 + w.z * 78.233) * 43758.5453) % 1);
          const own = C.array;
          const F = g.getAttribute('aFoot');
          // (A window's corners aren't a colour: it's only which ones are lit that's this building's own.)
          for (let i = 0; i < own.length; i += 3) {
            if (F.getY((i / 3) | 0) < -0.5) own[i + 2] += v * 31.7;
            else for (let k = 0; k < 3; k++) own[i + k] *= v;
          }
          const key = `${great ? 1 : 0}${Math.floor((Math.atan2(w.x, w.z) / Math.PI + 1) * 4.999)}${Math.hypot(w.x, w.z) > 54 ? 'far' : ''}`;
          slices.set(key, [...(slices.get(key) ?? []), g]);
        }
        continue;
      }
      // (Moss and sand are laid on things just as snow is, and aren't white.)
      const herd = new Herd(tufted ? leafy(made.geo, /^(fir|pine)/.test(name), !!p.snow && !p.lay) : made.geo, this.mats[tufted ? 2 : great ? 1 : 0], list.length, reachOf(tall), tall > 1.1);
      const leaf = name.endsWith('.leaf');
      list.forEach((w, i) => {
        const part: CoverPart = { mesh: herd, index: i, base: w.m };
        herd.home(i, w.x, w.z);
        herd.setMatrixAt(i, w.part === 'wreck' ? this.m.makeScale(0, 0, 0) : w.m);
        // (No two quite alike.)
        const odd = Math.abs(Math.sin(w.x * 12.9898 + w.z * 78.233) * 43758.5453) % 1;
        c.setScalar(0.9 + 0.2 * odd);
        if (leaf && !p.snow) c.multiply(TMP.set(p.leaves[Math.floor(odd * 97) % p.leaves.length]));
        herd.setTint(i, c);
        if (w.part === 'wreck') this.wrecks.set(w.o!, part);
        else if (w.part === 'decor') {
          // (How wide it stands, if it's tall enough to be in the camera's way.)
          const geo = herd.mesh.geometry;
          if (!geo.boundingBox) geo.computeBoundingBox();
          const box = geo.boundingBox!;
          const s = w.m.getMaxScaleOnAxis();
          this.decor.push({ herd, i, x: w.x, z: w.z, r: w.r, big: box.max.y * s > 1.3 ? (Math.max(box.max.x, box.max.z) * s + 0.6) : 0, fade: 0 });
        }
        else {
          this.parts.set(w.o!, [...(this.parts.get(w.o!) ?? []), part]);
          this.colors.set(w.o!, [...(this.colors.get(w.o!) ?? []), ...(leaf ? [made.colors[0]] : made.colors)]);
          if (w.part === 'sails') this.sails.push({ part, o: w.o!, spin: 0 });
        }
      });
      this.herds.push(herd);
      this.group.add(herd.mesh);
    }
    const streets = again?.slices ?? new Map([...slices].map(([key, list]) => [key, mergeGeometries(list)!]));
    if (plan && !again) town = { plan, laid, slices: streets };
    for (const [key, geo] of streets) {
      const herd = new Herd(geo, this.mats[+key[0]], 1, 1e4, key[0] === '1' && !key.endsWith('far')); // (the outer streets are too far off for a shadow to be seen)
      if (!geo.boundingSphere) geo.computeBoundingSphere();
      herd.mesh.boundingSphere = geo.boundingSphere!.clone();
      herd.mesh.frustumCulled = true;
      herd.setMatrixAt(0, this.m.identity());
      herd.setTint(0, c.setScalar(1));
      this.herds.push(herd);
      this.group.add(herd.mesh);
    }
  }

  /** `look`: how much of the usual reach to draw to (less when the phone is struggling). */
  /** (x, z) is the camera, and `to` what it's looking at. */
  update(dt: number, x: number, z: number, to: { x: number; z: number }, look = 1) {
    // What's lying about thins out when it's between the two (as standing cover does: see rubble.ts).
    const ex = to.x - x;
    const ez = to.z - z;
    const el = Math.hypot(ex, ez) || 1;
    for (const d of this.decor) {
      if (!d.big) continue;
      const ox = d.x - x;
      const oz = d.z - z;
      const along = (ox * ex + oz * ez) / el;
      const near = along > -d.big && along < el + d.big * 0.5 && Math.abs(ox * ez - oz * ex) / el < d.big;
      if (!near && !d.fade) continue;
      d.fade += ((near ? 0.86 : 0) - d.fade) * Math.min(1, dt * 10);
      if (!near && d.fade < 0.01) d.fade = 0;
      d.herd.setFade(d.i, d.fade);
    }
    if (Math.hypot(x - this.at.x, z - this.at.z) > 3) {
      this.at = { x, z };
      for (const h of this.herds) h.gather(x, z, look);
    }
    for (const s of this.sails) {
      if (s.o.broken || (s.o.x - x) ** 2 + (s.o.z - z) ** 2 > 7200) continue;
      s.spin += dt * 0.7;
      s.part.mesh.setMatrixAt(s.part.index, this.m.copy(s.part.base).multiply(this.m2.makeRotationZ(s.spin)));
    }
  }

  /** The ground has been blown out from under whatever lay here. */
  dig(x: number, z: number, r: number) {
    for (const d of this.decor) if (Math.hypot(d.x - x, d.z - z) < r + d.r * 0.5) d.herd.setMatrixAt(d.i, this.m.makeScale(0, 0, 0));
  }

  /** Somebody's to be seen there: nothing that's only lying about is left near that's big enough to hide them. */
  clear(x: number, z: number, r: number) {
    for (const d of this.decor) if (d.big && Math.hypot(d.x - x, d.z - z) < r + d.big) d.herd.setMatrixAt(d.i, this.m.makeScale(0, 0, 0));
  }

  dispose() {
    this.mats.forEach((m) => m.dispose());
  }
}
