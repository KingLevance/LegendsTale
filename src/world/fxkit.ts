/* Textured effects for the special moves: flat cards showing a tile of the effects atlas (a ring, a magic circle, a
   crescent, a flare...) or playing a flipbook (a hit spark, an explosion), tinted, growing, turning and fading. Each
   faces the camera, lies flat on the ground, or stands upright facing a heading. Added as light (or, for smoke, laid
   over), so a burst of them reads as one great flare. A pool of cards, reused. */
import { decode as decodeJpeg } from 'jpeg-js';
import * as THREE from 'three';
import { FX_ATLAS_JPEG, FX_BOOM, FX_HIT, FX_TILE, FxTile } from './fxAtlas';

export type { FxTile };
export type Flipbook = 'hit' | 'boom';
const BOOKS = { hit: FX_HIT, boom: FX_BOOM };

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
  let w = 1;
  let h = 1;
  let data: Uint8Array = new Uint8Array([0, 0, 0, 255]);
  try {
    const img = decodeJpeg(fromBase64(jpeg), { useTArray: true, formatAsRGBA: true });
    w = img.width;
    h = img.height;
    data = img.data as Uint8Array;
  } catch {
    // (No texture: the cards are dark, added as light, which is to say not seen.)
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  decoded.set(key, t);
  return t;
}
const atlas = () => texture('atlas', FX_ATLAS_JPEG);
const book = (b: Flipbook) => texture(b, BOOKS[b].jpeg);

/** Decode every effect picture now (while a fight loads) rather than in the middle of the first special move. */
export function warmFx(): THREE.Texture[] {
  return [atlas(), ...(Object.keys(BOOKS) as Flipbook[]).map(book)];
}

/** Where a tile (or a flipbook's frame) sits in its texture: u, v of its top-left corner and its width and height. */
function rectOf(tile: FxTile | undefined, b: Flipbook | undefined, frame: number, out: THREE.Vector4) {
  if (b) {
    const f = BOOKS[b];
    const i = Math.max(0, Math.min(f.frames - 1, Math.floor(frame)));
    return out.set((i % f.cols) / f.cols, Math.floor(i / f.cols) / f.rows, 1 / f.cols, 1 / f.rows);
  }
  const i = FX_TILE[tile ?? 'light'];
  return out.set((i % 4) / 4, Math.floor(i / 4) / 4, 0.25, 0.25);
}

const VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
// Grey on black: the grey is how much light (or smoke) there is. Bright parts burn toward white.
const FRAG = `
uniform sampler2D map;
uniform vec4 uRect;
uniform vec3 uColor;
uniform float uAlpha;
uniform float uHot;
uniform float uSmoke;
varying vec2 vUv;
void main() {
  vec2 uv = vec2(uRect.x + vUv.x * uRect.z, uRect.y + (1.0 - vUv.y) * uRect.w);
  float c = texture2D(map, uv).r;
  vec3 col = mix(uColor, vec3(1.0), clamp(pow(c, 3.0) * uHot, 0.0, 1.0));
  float a = c * uAlpha;
  if (uSmoke > 0.5) gl_FragColor = vec4(uColor * (0.55 + 0.45 * c), a);
  else gl_FragColor = vec4(col * 1.6, a);
}`;

export interface Card {
  /** A tile of the atlas, or a flipbook played once over its life. */
  tile?: FxTile;
  book?: Flipbook;
  x: number;
  y: number;
  z: number;
  /** Across, at the start; and at the end, as a share of that (eased out: fast then settling). */
  size: number;
  grow?: number;
  /** Wider than tall (a slash), as a share. */
  stretch?: number;
  life: number;
  delay?: number;
  color: string;
  /** How strong at its height (fading in over the first tenth, then out), and how far its bright parts go white. */
  alpha?: number;
  hot?: number;
  /** Faces the camera (the default), lies flat on the ground, or stands upright facing `yaw`. */
  face?: 'camera' | 'ground' | 'yaw';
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
}

interface Slot {
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  card: Card | null;
  t: number;
}

const QUAD = new THREE.PlaneGeometry(1, 1);

export class FxCards {
  readonly group = new THREE.Group();
  private slots: Slot[] = [];
  private next = 0;
  private rect = new THREE.Vector4();
  private q = new THREE.Quaternion();
  private spinQ = new THREE.Quaternion();
  private zAxis = new THREE.Vector3(0, 0, 1);
  private flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  private up = new THREE.Vector3(0, 1, 0);

  constructor(size = 140) {
    for (let i = 0; i < size; i++) {
      const mat = new THREE.ShaderMaterial({
        uniforms: { map: { value: null }, uRect: { value: new THREE.Vector4() }, uColor: { value: new THREE.Color() }, uAlpha: { value: 0 }, uHot: { value: 0.6 }, uSmoke: { value: 0 } },
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        fog: false,
      });
      const mesh = new THREE.Mesh(QUAD, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      mesh.renderOrder = 5;
      this.group.add(mesh);
      this.slots.push({ mesh, mat, card: null, t: 0 });
    }
    // Decoded now, while the world loads, rather than in the middle of a move.
    atlas();
    book('hit');
    book('boom');
  }

  add(card: Card) {
    // The oldest goes if they're all in use.
    let slot = this.slots.find((s) => !s.card);
    if (!slot) {
      slot = this.slots[this.next];
      this.next = (this.next + 1) % this.slots.length;
    }
    slot.card = card;
    slot.t = 0;
    const m = slot.mat;
    m.uniforms.map.value = card.book ? book(card.book) : atlas();
    (m.uniforms.uColor.value as THREE.Color).set(card.color);
    m.uniforms.uHot.value = card.hot ?? 0.6;
    m.uniforms.uSmoke.value = card.smoke ? 1 : 0;
    m.blending = card.smoke ? THREE.NormalBlending : THREE.AdditiveBlending;
    // A card on the ground sits just above it, and is drawn after what's on it.
    slot.mesh.renderOrder = card.face === 'ground' ? 4 : card.smoke ? 3 : 5;
  }

  update(dt: number, camera: THREE.Camera) {
    for (const s of this.slots) {
      const c = s.card;
      if (!c) continue;
      s.t += dt;
      const t = s.t - (c.delay ?? 0);
      if (t >= c.life) {
        s.card = null;
        s.mesh.visible = false;
        continue;
      }
      s.mesh.visible = t >= 0;
      if (t < 0) continue;
      const k = t / c.life;
      const ease = 1 - (1 - k) * (1 - k) * (1 - k);
      const size = c.size * (1 + ((c.grow ?? 1) - 1) * ease);
      const hold = c.hold ?? 0;
      const fade = k < 0.08 && !c.book ? k / 0.08 : k < hold ? 1 : Math.pow(1 - (k - hold) / (1 - hold), 1.4);
      s.mat.uniforms.uAlpha.value = (c.alpha ?? 1) * fade;
      s.mat.uniforms.uRect.value.copy(rectOf(c.tile, c.book, c.book ? k * BOOKS[c.book].frames : 0, this.rect));
      const m = s.mesh;
      m.position.set(c.x + (c.vx ?? 0) * t, c.y + (c.vy ?? 0) * t, c.z + (c.vz ?? 0) * t);
      m.scale.set(size * (c.stretch ?? 1), size, 1);
      const turn = (c.rot ?? 0) + (c.spin ?? 0) * t;
      if (c.face === 'ground') this.q.copy(this.flat);
      else if (c.face === 'yaw') this.q.setFromAxisAngle(this.up, c.yaw ?? 0);
      else this.q.copy(camera.quaternion);
      m.quaternion.copy(this.q).multiply(this.spinQ.setFromAxisAngle(this.zAxis, turn));
    }
  }

  clear() {
    for (const s of this.slots) {
      s.card = null;
      s.mesh.visible = false;
    }
  }

  dispose() {
    for (const s of this.slots) s.mat.dispose();
  }
}

/** One card held and posed by hand each frame (for the props of a special move: a sun's glow, a turning magic circle):
    the same look as the pooled cards, but it lasts as long as it's shown. */
export class CardSprite {
  readonly mesh: THREE.Mesh;
  private mat: THREE.ShaderMaterial;
  private rect = new THREE.Vector4();
  private static q = new THREE.Quaternion();
  private static spinQ = new THREE.Quaternion();
  private static zAxis = new THREE.Vector3(0, 0, 1);
  private static yAxis = new THREE.Vector3(0, 1, 0);
  private static flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);

  constructor(smoke = false, renderOrder = 5) {
    this.mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: atlas() }, uRect: { value: new THREE.Vector4() }, uColor: { value: new THREE.Color() }, uAlpha: { value: 0 }, uHot: { value: 0.6 }, uSmoke: { value: smoke ? 1 : 0 } },
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      blending: smoke ? THREE.NormalBlending : THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      fog: false,
    });
    this.mesh = new THREE.Mesh(QUAD, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = renderOrder;
    this.mesh.visible = false;
  }

  show(
    tile: FxTile,
    x: number,
    y: number,
    z: number,
    size: number,
    color: THREE.ColorRepresentation,
    alpha: number,
    camera: THREE.Camera,
    o: { hot?: number; face?: 'camera' | 'ground' | 'yaw'; yaw?: number; rot?: number; stretch?: number; book?: Flipbook; frame?: number } = {},
  ) {
    const m = this.mesh;
    m.visible = alpha > 0.003 && size > 0.001;
    if (!m.visible) return;
    const u = this.mat.uniforms;
    u.map.value = o.book ? book(o.book) : atlas();
    (u.uColor.value as THREE.Color).set(color);
    u.uAlpha.value = alpha;
    u.uHot.value = o.hot ?? 0.6;
    (u.uRect.value as THREE.Vector4).copy(rectOf(tile, o.book, o.frame ?? 0, this.rect));
    m.position.set(x, y, z);
    m.scale.set(size * (o.stretch ?? 1), size, 1);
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
  }
}
