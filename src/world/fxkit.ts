/* Textured effects, for every spell and special move: flat cards showing a tile of an effects atlas (a ring, a magic
   circle, a crescent, a flare, a fork of lightning...) or playing a flipbook (a hit spark, an explosion, a blast of
   flame, a flame burning), tinted, growing, turning and fading. Each faces the camera, lies flat on the ground, stands
   upright facing a heading, or stands on its base turned to the camera. Added as light (or, for smoke, laid over), so
   a burst of them reads as one great flare. A pool of cards, reused, and drawn all together: every card showing the
   same sheet goes to the phone in one go, however many there are. What has hard edges (circles, rings, crescents, stars,
   lightning) isn't a picture at all but drawn by the shader, so it's sharp at any size: see sigil.ts. Smoke, flame and
   blasts are pictures, given finer billows by the shader when they're blown up: see billow.ts. */
import * as THREE from 'three';
import { BILLOW, feelOf, grain } from './billow';
import { FX_ATLAS_JPEG, FX_BOOM, FX_HIT, FX_TILE } from './fxAtlas';
import { FX2_ATLAS_JPEG, FX2_COLS, FX2_ROWS, FX2_TILE, FX_BLAST, FX_FIRE } from './fxAtlas2';
import { FX3_ATLAS_JPEG, FX3_TILE } from './fxAtlas3';
import { decodeJpeg, type Picture, unpack } from './jpeg';
import { Drape, uneven } from './lie';
import { PLATE_JPEG } from './plateAtlas';
import { DRAW, DRAWN, isDrawn } from './sigil';

export type FxTile = keyof typeof FX_TILE | keyof typeof FX2_TILE | keyof typeof FX3_TILE;
export type Flipbook = 'hit' | 'boom' | 'blast' | 'fire';
const BOOKS = { hit: FX_HIT, boom: FX_BOOM, blast: FX_BLAST, fire: FX_FIRE };
/** The pictures: the atlases and the flipbooks. */
type Sheet = 'atlas' | 'atlas2' | 'atlas3' | 'plates' | Flipbook;
/** What a card's drawn with: one of those, or the shader's own pen, for what has hard edges (see sigil.ts). Smoke is always
    a picture. */
type Source = Sheet | 'drawn';
const sourceOf = (tile: FxTile | undefined, b: Flipbook | undefined, smoke: boolean): Source => (!b && !smoke && tile && isDrawn(tile) ? 'drawn' : sheetOf(tile, b));
const SHEETS: Sheet[] = ['atlas', 'atlas2', 'atlas3', 'plates', 'hit', 'boom', 'blast', 'fire'];
const JPEG: Record<Sheet, string> = { atlas: FX_ATLAS_JPEG, atlas2: FX2_ATLAS_JPEG, atlas3: FX3_ATLAS_JPEG, plates: PLATE_JPEG, hit: FX_HIT.jpeg, boom: FX_BOOM.jpeg, blast: FX_BLAST.jpeg, fire: FX_FIRE.jpeg };
const sheetOf = (tile: FxTile | undefined, b: Flipbook | undefined): Sheet => b ?? (tile === undefined ? 'atlas' : tile in FX2_TILE ? 'atlas2' : tile in FX3_TILE ? 'atlas3' : 'atlas');

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function fromBase64(text: string): Uint8Array {
  const lookup = new Uint8Array(128);
  for (let i = 0; i < B64.length; i++) lookup[B64.charCodeAt(i)] = i;
  const clean = text.replace(/=+$/, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let o = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const n = (lookup[clean.charCodeAt(i)] << 18) | (lookup[clean.charCodeAt(i + 1)] << 12) | (lookup[clean.charCodeAt(i + 2)] << 6) | lookup[clean.charCodeAt(i + 3)];
    if (o < out.length) out[o++] = (n >> 16) & 255;
    if (o < out.length) out[o++] = (n >> 8) & 255;
    if (o < out.length) out[o++] = n & 255;
  }
  return out;
}

const decoded = new Map<string, THREE.DataTexture>();
/** A JPEG (base64) as a texture, decoded in JavaScript the first time it's asked for (a phone's 3D view has no image
    decoder). Rows run top down, as decoded: a card reads its tile the right way up (see `rectOf`). */
function texture(key: string, jpeg: string): THREE.DataTexture {
  const hit = decoded.get(key);
  if (hit) return hit;
  try {
    return picture(key, decodeJpeg(fromBase64(jpeg)));
  } catch {
    // (No texture: the cards are dark, added as light, which is to say not seen.)
    return picture(key, { width: 1, height: 1, data: new Uint8Array([0, 0, 0, 255]) });
  }
}
function picture(key: string, { width, height, data }: Picture): THREE.DataTexture {
  const t = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  decoded.set(key, t);
  return t;
}
const sheet = (s: Sheet) => texture(s, JPEG[s]);

/** The same behind the game, a sliver to a frame, so they're there by the time they're wanted. */
export async function warmFxQuietly(): Promise<void> {
  const now = () => (globalThis as { performance?: { now?: () => number } }).performance?.now?.() ?? Date.now();
  for (const s of SHEETS) {
    if (decoded.has(s)) continue;
    const work = unpack(fromBase64(JPEG[s]));
    for (let since = now(); !decoded.has(s); ) {
      const r = work.next();
      if (r.done) picture(s, r.value);
      else if (now() - since > 3) {
        await new Promise<void>((go) => requestAnimationFrame(() => go()));
        since = now();
      }
    }
  }
}

/** Decode every effect picture now (while a fight loads) rather than in the middle of the first spell. */
export function warmFx(): THREE.Texture[] {
  return [...SHEETS.map(sheet), grain()];
}

/** The thrown slash's picture, for the look that draws it with a shader of its own (see slash.ts). */
export const sliceMap = () => sheet('atlas3');
/** The letters and badges over your enemies' heads (see plate.ts). */
export const plateMap = () => sheet('plates');

/** Where a tile (or a flipbook's frame) sits in its texture: u, v of its top-left corner and its width and height. */
function rectOf(tile: FxTile | undefined, b: Flipbook | undefined, frame: number, out: THREE.Vector4) {
  if (b) {
    const f = BOOKS[b];
    const i = Math.max(0, Math.min(f.frames - 1, Math.floor(frame)));
    return out.set((i % f.cols) / f.cols, Math.floor(i / f.cols) / f.rows, 1 / f.cols, 1 / f.rows);
  }
  const t = tile ?? 'light';
  if (t in FX2_TILE) {
    const i = FX2_TILE[t as keyof typeof FX2_TILE];
    return out.set((i % FX2_COLS) / FX2_COLS, Math.floor(i / FX2_COLS) / FX2_ROWS, 1 / FX2_COLS, 1 / FX2_ROWS);
  }
  if (t in FX3_TILE) return out.set(0, 0, 1, 1); // (one to a sheet)
  const i = FX_TILE[t as keyof typeof FX_TILE];
  return out.set((i % 4) / 4, Math.floor(i / 4) / 4, 0.25, 0.25);
}

/** The rest of what a picture's drawn with (see billow.ts): the corner of the frame after this one into `next`, and what it
    is, how long in, a number of its own and how far on toward that frame into `how`. */
function howOf(tile: FxTile | undefined, b: Flipbook | undefined, frame: number, t: number, own: number, next: THREE.Vector4, how: THREE.Vector4) {
  // (A flame burns round and round; the rest end on their last.)
  rectOf(tile, b, b === 'fire' ? (Math.floor(frame) + 1) % BOOKS.fire.frames : frame + 1, next);
  how.set(feelOf(b ?? tile ?? ''), t, own, b ? Math.max(0, frame) % 1 : 0);
}
const sizeOf = (s: Sheet) => {
  const { width, height } = sheet(s).image as { width: number; height: number };
  return new THREE.Vector2(width, height);
};

const VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
// What a card puts on the screen. As light alone it is added to what's behind (a glow, a spark); with `body` it also
// covers what's behind, with a dark edge and a bright heart of its own: a flame that stays its own colour against a
// bright sky instead of washing out to white. (Drawn premultiplied, so the one material does both.)
const LIT = `
vec4 lit(float c, vec3 tint, vec3 col, float alpha, float body) {
  vec3 add = col * 1.6 * c * alpha;
  vec3 deep = tint * tint * 0.85;
  vec3 ramp = mix(deep, tint * 1.15, smoothstep(0.12, 0.5, c));
  ramp = mix(ramp, mix(tint, vec3(1.0), 0.8) * 1.35, smoothstep(0.55, 0.95, c));
  float cover = smoothstep(0.03, 0.4, c) * alpha;
  return vec4(mix(add, ramp * cover, body), cover * body);
}`;
// The same card with no picture: the shader draws what's on it. (`uDraw`: what, how long in, its style, and how many times
// taller than wide it is.)
const DRAWN_FRAG = `
uniform vec4 uDraw;
uniform vec3 uColor;
uniform float uAlpha;
uniform float uHot;
uniform float uBody;
varying vec2 vUv;
${DRAW}
${LIT}
void main() {
  float c = drawn(uDraw.x, vUv * 2.0 - 1.0, uDraw.y, uDraw.z, uDraw.w);
  if (c <= 0.0) discard;
  gl_FragColor = lit(c, uColor, mix(uColor, vec3(1.0), clamp(c * c * c * uHot, 0.0, 1.0)), uAlpha, uBody);
}`;
// Grey on black: the grey is how much light (or smoke) there is. Bright parts burn toward white.
const FRAG = `
uniform sampler2D map;
uniform vec2 uSheet;
uniform vec4 uRect;
uniform vec4 uNext;
uniform vec4 uHow;
uniform vec3 uColor;
uniform float uAlpha;
uniform float uHot;
uniform float uBody;
uniform float uSmoke;
varying vec2 vUv;
${BILLOW}
${LIT}
void main() {
  float c = billow(map, uSheet, uRect, uNext.xy, uHow, vUv);
  vec3 col = mix(uColor, vec3(1.0), clamp(pow(c, 3.0) * uHot, 0.0, 1.0));
  float a = c * uAlpha;
  if (uSmoke > 0.5) gl_FragColor = vec4(uColor * (0.55 + 0.45 * c), a);
  else gl_FragColor = lit(c, uColor, col, uAlpha, uBody);
}`;
// The same, for many cards drawn at once: each card's place, tile, colour and heat come with it.
const MANY_VERT = `
attribute vec4 aRect;
attribute vec4 aColor;
attribute vec2 aHot;
attribute vec4 aHow;
attribute vec2 aNext;
varying vec4 vHow;
varying vec2 vNext;
varying vec2 vUv;
varying vec4 vRect;
varying vec4 vColor;
varying vec2 vHot;
void main() {
  vUv = uv;
  vRect = aRect;
  vColor = aColor;
  vHot = aHot;
  vHow = aHow;
  vNext = aNext;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
}`;
const MANY_FRAG = `
uniform sampler2D map;
uniform vec2 uSheet;
uniform float uSmoke;
varying vec4 vHow;
varying vec2 vNext;
varying vec2 vUv;
varying vec4 vRect;
varying vec4 vColor;
varying vec2 vHot;
${BILLOW}
${LIT}
void main() {
  float c = billow(map, uSheet, vRect, vNext, vHow, vUv);
  vec3 col = mix(vColor.rgb, vec3(1.0), clamp(pow(c, 3.0) * vHot.x, 0.0, 1.0));
  float a = c * vColor.a;
  if (uSmoke > 0.5) gl_FragColor = vec4(vColor.rgb * (0.55 + 0.45 * c), a);
  else gl_FragColor = lit(c, vColor.rgb, col, vColor.a, vHot.y);
}`;

// (And many of those at once.)
const MANY_DRAWN_FRAG = `
varying vec2 vUv;
varying vec4 vRect;
varying vec4 vColor;
varying vec2 vHot;
${DRAW}
${LIT}
void main() {
  float c = drawn(floor(vRect.x + 0.5), vUv * 2.0 - 1.0, vRect.y, vRect.z, vRect.w);
  if (c <= 0.0) discard;
  gl_FragColor = lit(c, vColor.rgb, mix(vColor.rgb, vec3(1.0), clamp(c * c * c * vHot.x, 0.0, 1.0)), vColor.a, vHot.y);
}`;

export interface Card {
  /** A tile of an atlas, or a flipbook (played once over its life, or round and round: see `loop`). */
  tile?: FxTile;
  book?: Flipbook;
  x: number;
  y: number;
  z: number;
  /** Across, at the start; and at the end, as a share of that (eased out: fast then settling; steadily, if `even`). */
  size: number;
  grow?: number;
  even?: boolean;
  /** Wider than tall (a slash), as a share; taller than wide (a pillar). */
  stretch?: number;
  tall?: number;
  life: number;
  delay?: number;
  color: string;
  /** How strong at its height (fading in over the first tenth, then out), and how far its bright parts go white. */
  alpha?: number;
  hot?: number;
  /** How much it covers what's behind as well as lighting it, 0 to 1 (see LIT): fire and blasts do by default. */
  body?: number;
  /** Faces the camera (the default), lies flat on the ground, stands upright facing `yaw`, or stands on its base at
      (x, y, z) turned toward the camera (a flame, a pillar). */
  face?: 'camera' | 'ground' | 'yaw' | 'stand';
  yaw?: number;
  /** Turned (radians), and turning (radians a second). */
  rot?: number;
  spin?: number;
  /** Drifting (units a second). */
  vx?: number;
  vy?: number;
  vz?: number;
  /** Laid over the world (smoke, dust) rather than added as light. */
  smoke?: boolean;
  /** Held at full strength till this share of its life, then gone (a flash that cuts out rather than fading). */
  hold?: number;
  /** A flipbook played round and round at this many frames a second (a fire that burns as long as the card lasts),
      starting `phase` frames in. */
  loop?: number;
  phase?: number;
}

const QUAD = new THREE.PlaneGeometry(1, 1);
/** Smoke is laid over the world; light is drawn premultiplied (added, or covering, as each card asks). */
const blend = (smoke: boolean): THREE.ShaderMaterialParameters =>
  smoke ? { blending: THREE.NormalBlending } : { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
/** Flames and blasts have a body of their own unless told otherwise. */
const bodyOf = (book?: Flipbook) => (book === 'fire' || book === 'blast' ? 0.85 : 0);
/** How many cards showing one sheet can be drawn at once (more than that are not seen). */
const BATCH = 200;
/** How many cards can be bent over the ground at once. */
const LAID = 16;
/** (By how much, for as long as `polygonOffset` is on.) */
const NEARER = { polygonOffsetFactor: -2, polygonOffsetUnits: -2 };

interface Batch {
  mesh: THREE.InstancedMesh;
  rect: THREE.InstancedBufferAttribute;
  color: THREE.InstancedBufferAttribute;
  hot: THREE.InstancedBufferAttribute;
  how: THREE.InstancedBufferAttribute;
  next: THREE.InstancedBufferAttribute;
  n: number;
}

function batch(s: Source, smoke: boolean): Batch {
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = QUAD.index;
  geo.setAttribute('position', QUAD.attributes.position);
  geo.setAttribute('uv', QUAD.attributes.uv);
  const attr = (size: number) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(BATCH * size), size);
    a.setUsage(THREE.DynamicDrawUsage);
    return a;
  };
  const rect = attr(4);
  const color = attr(4);
  const hot = attr(2);
  const how = attr(4);
  const next = attr(2);
  geo.setAttribute('aRect', rect);
  geo.setAttribute('aColor', color);
  geo.setAttribute('aHot', hot);
  geo.setAttribute('aHow', how);
  geo.setAttribute('aNext', next);
  const mat = new THREE.ShaderMaterial({
    uniforms: s === 'drawn' ? {} : { map: { value: sheet(s) }, uSheet: { value: sizeOf(s) }, uGrain: { value: grain() }, uSmoke: { value: smoke ? 1 : 0 } },
    vertexShader: MANY_VERT,
    fragmentShader: s === 'drawn' ? MANY_DRAWN_FRAG : MANY_FRAG,
    transparent: true,
    depthWrite: false,
    ...blend(smoke),
    side: THREE.DoubleSide,
    fog: false,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, BATCH);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.renderOrder = smoke ? 3 : 5;
  mesh.count = 0;
  mesh.visible = false;
  return { mesh, rect, color, hot, how, next, n: 0 };
}

export class FxCards {
  readonly group = new THREE.Group();
  private cards: (Card | null)[] = [];
  private ages: Float32Array;
  private next = 0;
  private live = 0;
  private batches = new Map<string, Batch>();
  private rect = new THREE.Vector4();
  private nextRect = new THREE.Vector4();
  private how = new THREE.Vector4();
  private m = new THREE.Matrix4();
  private pos = new THREE.Vector3();
  private scale = new THREE.Vector3();
  private col = new THREE.Color();
  private q = new THREE.Quaternion();
  private spinQ = new THREE.Quaternion();
  private zAxis = new THREE.Vector3(0, 0, 1);
  private flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  private up = new THREE.Vector3(0, 1, 0);
  /** Cards on ground that isn't level, each bent over it (see lie.ts): so many at once, the rest laid flat. */
  private laid: CardSprite[] = [];
  private laidN = 0;

  /** `later`: none of its pictures made till one's shown (behind the title, where nobody's casting). */
  constructor(size = 140, later = false) {
    for (let i = 0; i < size; i++) this.cards.push(null);
    this.ages = new Float32Array(size);
    // Every sheet's batch made (and its picture decoded) now, while the world loads, rather than in the middle of a
    // spell. Smoke is only ever a tile.
    if (later) return;
    for (let i = 0; i < 6; i++) this.sheet();
    for (const s of [...SHEETS, 'drawn'] as const) this.batch(s, false);
    this.batch('atlas', true);
    this.batch('atlas2', true);
  }

  private batch(s: Source, smoke: boolean): Batch {
    const key = `${s}:${smoke ? 1 : 0}`;
    let b = this.batches.get(key);
    if (!b) {
      this.batches.set(key, (b = batch(s, smoke)));
      this.group.add(b.mesh);
    }
    return b;
  }

  private sheet(): CardSprite {
    const s = new CardSprite(false, 4);
    this.laid.push(s);
    this.group.add(s.mesh);
    return s;
  }

  /** How many cards are showing (for the readout). */
  get count() {
    return this.live;
  }

  add(card: Card) {
    // A free place, looking on from the last one filled; the oldest goes if they're all in use.
    const n = this.cards.length;
    let at = -1;
    for (let i = 0; i < n; i++) {
      const j = (this.next + i) % n;
      if (!this.cards[j]) {
        at = j;
        break;
      }
    }
    if (at < 0) at = this.next;
    this.next = (at + 1) % n;
    this.cards[at] = card;
    this.ages[at] = 0;
  }

  update(dt: number, camera: THREE.Camera) {
    for (const b of this.batches.values()) b.n = 0;
    let live = 0;
    this.laidN = 0;
    for (let i = 0; i < this.cards.length; i++) {
      const c = this.cards[i];
      if (!c) continue;
      const age = (this.ages[i] += dt);
      const t = age - (c.delay ?? 0);
      if (t >= c.life) {
        this.cards[i] = null;
        continue;
      }
      live++;
      if (t < 0) continue;
      const b = this.batch(sourceOf(c.tile, c.book, !!c.smoke), !!c.smoke && !c.book);
      if (b.n >= BATCH) continue;
      const k = t / c.life;
      const ease = c.even ? k : 1 - (1 - k) * (1 - k) * (1 - k);
      const size = c.size * (1 + ((c.grow ?? 1) - 1) * ease);
      const hold = c.hold ?? 0;
      const fade = k < 0.08 && (!c.book || c.loop) ? k / 0.08 : k < hold ? 1 : Math.pow(1 - (k - hold) / (1 - hold), 1.4);
      const w = size * (c.stretch ?? 1);
      const h = size * (c.tall ?? 1);
      const x = c.x + (c.vx ?? 0) * t;
      let y = c.y + (c.vy ?? 0) * t;
      const z = c.z + (c.vz ?? 0) * t;
      const turn = (c.rot ?? 0) + (c.spin ?? 0) * t;
      if (c.face === 'ground' && this.laidN < LAID && !c.book && !c.smoke && uneven(x, y, z, Math.max(w, h))) {
        const s = this.laid[this.laidN] ?? this.sheet();
        this.laidN++;
        s.show(c.tile ?? 'light', x, y, z, size, c.color, (c.alpha ?? 1) * fade, camera, { hot: c.hot, body: c.body, face: 'ground', rot: turn, stretch: c.stretch, tall: c.tall, t });
        continue;
      }
      if (c.face === 'ground') this.q.copy(this.flat);
      else if (c.face === 'yaw') this.q.setFromAxisAngle(this.up, c.yaw ?? 0);
      else if (c.face === 'stand') {
        this.q.setFromAxisAngle(this.up, Math.atan2(camera.position.x - x, camera.position.z - z));
        y += h / 2;
      } else this.q.copy(camera.quaternion);
      if (turn) this.q.multiply(this.spinQ.setFromAxisAngle(this.zAxis, turn));
      this.m.compose(this.pos.set(x, y, z), this.q, this.scale.set(w, h, 1));
      const n = b.n++;
      this.m.toArray(b.mesh.instanceMatrix.array, n * 16);
      const frame = c.book ? (c.loop ? ((c.phase ?? 0) + t * c.loop) % BOOKS[c.book].frames : k * BOOKS[c.book].frames) : 0;
      // (Drawn: what, how long it's been there, a style of its own, and its shape.)
      if (b === this.batches.get('drawn:0')) this.rect.set(DRAWN[c.tile as keyof typeof DRAWN], t, c.tile === 'column' ? Math.abs(c.x * 3.1 + c.z * 1.7) % 40 : 0, h / w);
      else {
        rectOf(c.tile, c.book, frame, this.rect);
        howOf(c.tile, c.book, frame, t, (i * 0.618) % 1, this.nextRect, this.how);
        this.how.toArray(b.how.array, n * 4);
        b.next.array[n * 2] = this.nextRect.x;
        b.next.array[n * 2 + 1] = this.nextRect.y;
      }
      this.rect.toArray(b.rect.array, n * 4);
      this.col.set(c.color);
      const ca = b.color.array;
      ca[n * 4] = this.col.r;
      ca[n * 4 + 1] = this.col.g;
      ca[n * 4 + 2] = this.col.b;
      ca[n * 4 + 3] = (c.alpha ?? 1) * fade;
      b.hot.array[n * 2] = c.hot ?? 0.6;
      b.hot.array[n * 2 + 1] = c.body ?? bodyOf(c.book);
    }
    this.live = live;
    for (let i = this.laidN; i < this.laid.length; i++) this.laid[i].hide();
    for (const b of this.batches.values()) {
      b.mesh.visible = b.n > 0;
      b.mesh.count = b.n;
      if (!b.n) continue;
      // (Only as much as is in use is sent to the phone.)
      for (const [a, size] of [
        [b.mesh.instanceMatrix, 16],
        [b.rect, 4],
        [b.color, 4],
        [b.hot, 2],
        [b.how, 4],
        [b.next, 2],
      ] as const) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, b.n * size);
        a.needsUpdate = true;
      }
    }
  }

  clear() {
    this.cards.fill(null);
    this.live = 0;
    for (const b of this.batches.values()) {
      b.n = 0;
      b.mesh.count = 0;
      b.mesh.visible = false;
    }
  }

  dispose() {
    for (const b of this.batches.values()) {
      (b.mesh.material as THREE.Material).dispose();
      b.mesh.geometry.dispose();
    }
  }
}

/** One card held and posed by hand each frame (for the props of a special move: a sun's glow, a turning magic circle):
    the same look as the pooled cards, but it lasts as long as it's shown. */
export class CardSprite {
  readonly mesh: THREE.Mesh;
  private mat: THREE.ShaderMaterial;
  private drape: Drape | null = null;
  /** The one with no picture, made if it's ever shown something that's drawn. */
  private pen: THREE.ShaderMaterial | null = null;
  private rect = new THREE.Vector4();
  private static made = 0;
  private own = (CardSprite.made++ * 0.618) % 1;
  private static q = new THREE.Quaternion();
  private static spinQ = new THREE.Quaternion();
  private static zAxis = new THREE.Vector3(0, 0, 1);
  private static yAxis = new THREE.Vector3(0, 1, 0);
  private static flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);

  /** (`drawn`: it shows what the shader draws, so that's what is readied before a fight.) */
  constructor(
    private smoke = false,
    renderOrder = 5,
    drawn = false,
  ) {
    this.mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: sheet('atlas') }, uSheet: { value: sizeOf('atlas') }, uGrain: { value: grain() }, uRect: { value: new THREE.Vector4() }, uNext: { value: new THREE.Vector4() }, uHow: { value: new THREE.Vector4() }, uColor: { value: new THREE.Color() }, uAlpha: { value: 0 }, uHot: { value: 0.6 }, uBody: { value: 0 }, uSmoke: { value: smoke ? 1 : 0 } },
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      ...blend(smoke),
      ...NEARER,
      side: THREE.DoubleSide,
      fog: false,
    });
    this.mesh = new THREE.Mesh(QUAD, drawn ? this.drawn() : this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = renderOrder;
    this.mesh.visible = false;
  }

  private drawn() {
    return (this.pen ??= new THREE.ShaderMaterial({
      uniforms: { uDraw: { value: new THREE.Vector4() }, uColor: { value: new THREE.Color() }, uAlpha: { value: 0 }, uHot: { value: 0.6 }, uBody: { value: 0 } },
      vertexShader: VERT,
      fragmentShader: DRAWN_FRAG,
      transparent: true,
      depthWrite: false,
      ...blend(false),
      ...NEARER,
      side: THREE.DoubleSide,
      fog: false,
    }));
  }

  /** (`t`, `style`: for what's drawn by the shader, how long in it is, for the parts that turn, and which of its kind.) */
  show(
    tile: FxTile,
    x: number,
    y: number,
    z: number,
    size: number,
    color: THREE.ColorRepresentation,
    alpha: number,
    camera: THREE.Camera,
    o: { hot?: number; body?: number; face?: 'camera' | 'ground' | 'yaw'; yaw?: number; rot?: number; stretch?: number; tall?: number; book?: Flipbook; frame?: number; t?: number; style?: number } = {},
  ) {
    const m = this.mesh;
    m.visible = alpha > 0.003 && size > 0.001;
    if (!m.visible) return;
    const pen = sourceOf(tile, o.book, this.smoke) === 'drawn';
    const mat = pen ? this.drawn() : this.mat;
    m.material = mat;
    const u = mat.uniforms;
    (u.uColor.value as THREE.Color).set(color);
    u.uAlpha.value = alpha;
    u.uHot.value = o.hot ?? 0.6;
    u.uBody.value = o.body ?? bodyOf(o.book);
    if (pen) (u.uDraw.value as THREE.Vector4).set(DRAWN[tile as keyof typeof DRAWN], o.t ?? 0, o.style ?? 0, (o.tall ?? 1) / (o.stretch ?? 1));
    else {
      const { width, height } = (u.map.value = sheet(sheetOf(tile, o.book))).image as { width: number; height: number };
      (u.uSheet.value as THREE.Vector2).set(width, height);
      howOf(tile, o.book, o.frame ?? 0, o.t ?? (performance.now() * 0.001) % 500, this.own, u.uNext.value as THREE.Vector4, u.uHow.value as THREE.Vector4);
      (u.uRect.value as THREE.Vector4).copy(rectOf(tile, o.book, o.frame ?? 0, this.rect));
    }
    m.position.set(x, y, z);
    m.scale.set(size * (o.stretch ?? 1), size * (o.tall ?? 1), 1);
    const bent = o.face === 'ground' && uneven(x, y, z, Math.max(m.scale.x, m.scale.y));
    m.geometry = bent ? (this.drape ??= new Drape()).over(x, y, z, m.scale.x, m.scale.y, o.rot ?? 0) : QUAD;
    // (Drawn a hair nearer than it is, so a crease in the ground doesn't come through it.)
    mat.polygonOffset = bent;
    const q = CardSprite.q;
    if (o.face === 'ground') q.copy(CardSprite.flat);
    else if (o.face === 'yaw') q.setFromAxisAngle(CardSprite.yAxis, o.yaw ?? 0);
    else q.copy(camera.quaternion);
    m.quaternion.copy(q).multiply(CardSprite.spinQ.setFromAxisAngle(CardSprite.zAxis, o.rot ?? 0));
  }

  hide() {
    this.mesh.visible = false;
  }

  dispose() {
    this.mat.dispose();
    this.pen?.dispose();
    this.drape?.dispose();
  }
}
