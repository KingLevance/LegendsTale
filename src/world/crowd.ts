/* A war of hundreds, drawn for a phone. Only the fighters nearest you are whole animated figures. The next ring out are
   "stamps": the same models, every soldier of a kind drawn together in one go, and each of them moved to wherever his own
   place in his kind's drill has him (learnt once, when the battle loads: see drill.ts). Beyond them, out to where the mist
   swallows everything, the same again with most of the detail left out (see `thinned`): no dearer than a peg. (Pegs in their
   side's colours are what they were once, and on a phone drawing as little as it could, a whole army round you was pegs. They're
   only for a model that hasn't loaded. And after that they were frozen, in one of four poses that took turns: from the middle
   of a field that was a flicker, and not a stride.) */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { UNITS } from '../engine/content';
import type { UnitKind } from '../engine/types';
import type { Character } from './characters';
import { faceOf, fadeOf, sideOf } from './coats';
import { type Body, bodyOf, type Drill, drilled, type Habits, learn, lent, limbsOf, lit, thinned } from './drill';
import { flat } from './quick';
import type { Sim, Team } from './sim';

/** Every figure a place will need near you, for `full` whole ones at once: how many of each kind and side to have made
    behind the loading screen. A figure and its kind's stamps made as they come into view are up to half a second's
    stall for each kind: in a fight that's a company arriving, and in Magacia it was walking anywhere near the training
    yard, whose dummies are first seen from the plaza. */
export function stockOf(sim: Sim, full: number): { key: string; kind: UnitKind; team: Team; scale: number; n: number }[] {
  const count = new Map<string, { kind: UnitKind; team: Team; scale: number; n: number }>();
  // (Whoever comes later on in a fight, made now all the same: the exam's constructs, conjured a few at a time; the
  // Warlord at the bottom of a raid, or what's being hunted; and the raiders at Hollin.)
  const b = sim.battle;
  const later: [UnitKind, number][] = b?.exam ? [['soldier', 5], ['archer', 1], ['brute', 1]] : b?.climb ? [] : b?.cause ? [['soldier', 5], [b.cause.path === 'uphold' ? 'archer' : 'mage', 2], ['brute', 1]] : b?.night?.kind === 'embers' ? [['soldier', 5], ['mage', 2], ['brute', 1]] : b && (b.hunt || b.waves > 1) ? [['boss', 1]] : [];
  for (const [kind, n] of later) count.set(`${kind}:1`, { kind, team: 1, scale: (kind === 'boss' && b?.contract.hunt?.scale) || UNITS[kind].scale, n });
  for (const u of sim.units) {
    if (u.rook || u.look) continue;
    const key = `${u.def.kind}:${sideOf(u)}`;
    const c = count.get(key);
    if (c) c.n++;
    else count.set(key, { kind: u.def.kind, team: sideOf(u), scale: u.def.scale, n: 1 });
  }
  const total = sim.units.length || 1;
  return [...count].map(([key, c]) => ({ key, ...c, n: Math.min(c.n, Math.ceil((full * c.n) / total) + 4) }));
}

/** No more than this many of one kind and side near to at once (any more are drawn as those further off are). */
const STAMP_MAX = 48;
/** Nor of those further off (any more are drawn as plain shapes). */
const FAR_MAX = 256;
const PAWN_MAX = 512;
/** How fine the detail is on those further off, in metres (a tenth of the triangles, and from there it can't be told). */
const LESS = 0.24;
const BLOB_MAX = 400;

interface Stamp {
  meshes: THREE.InstancedMesh[];
  /** Which two rows of the drill each of them's between, and how far from the one to the other. */
  rows: THREE.InstancedBufferAttribute;
  n: number;
  max: number;
  /** Whether they've faces to tell them apart by. */
  faces: boolean;
}

/** A figure's poses with most of the detail left out: corners within `cell` metres of each other are made one, and the
    slivers between them dropped. Only those that stay together (`other`: the same figure in a pose unlike the first) and
    have the same paint, so an arm at his side isn't webbed to it. */
export function lighten(poses: THREE.BufferGeometry[], other: number, cell: number): THREE.BufferGeometry[] {
  const [a, b] = [poses[0].attributes.position.array, poses[other].attributes.position.array];
  const uv = poses[0].attributes.uv.array;
  const count = a.length / 3;
  const into = new Uint32Array(count);
  const seen = new Map<string, number>();
  const at = (v: number, size: number) => Math.round(v / size);
  for (let i = 0; i < count; i++) {
    const o = i * 3;
    const key = `${at(a[o], cell)},${at(a[o + 1], cell)},${at(a[o + 2], cell)},${at(b[o], cell * 3.6)},${at(b[o + 1], cell * 3.6)},${at(b[o + 2], cell * 3.6)},${Math.floor(uv[i * 2] * 8)},${Math.floor(uv[i * 2 + 1] * 4)}`;
    let k = seen.get(key);
    if (k === undefined) seen.set(key, (k = seen.size));
    into[i] = k;
  }
  const n = seen.size;
  const share = new Float32Array(n);
  for (let i = 0; i < count; i++) share[into[i]]++;
  const old = poses[0].index!.array;
  const index: number[] = [];
  const had = new Set<string>();
  for (let i = 0; i < old.length; i += 3) {
    const [p, q, r] = [into[old[i]], into[old[i + 1]], into[old[i + 2]]];
    if (p === q || q === r || r === p) continue;
    const key = p < q && p < r ? `${p},${q},${r}` : q < r ? `${q},${r},${p}` : `${r},${p},${q}`;
    if (had.has(key)) continue;
    had.add(key);
    index.push(p, q, r);
  }
  const order = new THREE.BufferAttribute(Uint16Array.from(index), 1);
  // (Each corner in the middle of those it stands for.)
  const mean = (from: ArrayLike<number>, size: number) => {
    const out = new Float32Array(n * size);
    for (let i = 0; i < count; i++) for (let k = 0; k < size; k++) out[into[i] * size + k] += from[i * size + k] / share[into[i]];
    return new THREE.BufferAttribute(out, size);
  };
  const paint = mean(uv, 2);
  const color = poses[0].attributes.color;
  const tint = color && mean(color.array, 3);
  return poses.map((g) => {
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', mean(g.attributes.position.array, 3));
    out.setAttribute('normal', mean(g.attributes.normal.array, 3));
    out.normalizeNormals();
    out.setAttribute('uv', paint);
    if (tint) out.setAttribute('color', tint);
    out.setIndex(order);
    return out;
  });
}

/** A part of a figure read out into plain numbers: all of it but where its corners are is the same in every pose. */
interface Part {
  pos: Float32Array;
  nor: Float32Array;
  /** The four bones each corner follows (where each one's matrix begins, sixteen numbers to a bone), and by how much. */
  si: Uint16Array | null;
  sw: Float32Array | null;
  uv: THREE.BufferAttribute;
  color: THREE.BufferAttribute | null;
  index: THREE.BufferAttribute;
}
function partOf(m: THREE.SkinnedMesh, mat: THREE.MeshPhongMaterial): Part {
  const { position, normal, uv, color, skinIndex, skinWeight } = m.geometry.attributes;
  const count = position.count;
  // (Coloured by its corners as well as painted: a soldier with his sword and shield folded in. A plain part takes its
  // paint's own colour, too.)
  let c: Float32Array | null = null;
  if (!mat.map || mat.vertexColors) {
    const tint = mat.map ? [1, 1, 1] : [mat.color.r, mat.color.g, mat.color.b];
    const own = mat.vertexColors && color ? flat(color, 3) : null;
    c = new Float32Array(count * 3);
    for (let i = 0; i < c.length; i++) c[i] = tint[i % 3] * (own ? own[i] : 1);
  }
  const index = m.geometry.index;
  return {
    pos: flat(position, 3),
    nor: flat(normal, 3),
    si: m.isSkinnedMesh ? Uint16Array.from(flat(skinIndex, 4), (k) => k * 16) : null,
    sw: m.isSkinnedMesh ? flat(skinWeight, 4) : null,
    uv: new THREE.BufferAttribute(uv ? flat(uv, 2) : new Float32Array(count * 2), 2),
    color: c && new THREE.BufferAttribute(c, 3),
    index: index ? index.clone() : new THREE.BufferAttribute(Uint32Array.from({ length: count }, (_, i) => i), 1),
  };
}

/** A figure as it stands right now, as plain unmoving geometry: its skin worked out here, once, instead of by the phone
    for every soldier every frame. Parts with a painted skin keep it; the plain-coloured parts are folded into one.
    `parts`: what's been read of it already, for its other poses. */
export function freeze(ch: Pick<Character, 'root'>, plain: THREE.Material, parts: Map<THREE.Object3D, Part>): [THREE.BufferGeometry, THREE.Material][] {
  ch.root.position.set(0, 0, 0);
  ch.root.rotation.set(0, 0, 0);
  ch.root.updateMatrixWorld(true);
  const painted = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const flat: THREE.BufferGeometry[] = [];
  ch.root.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (!m.isMesh || !m.visible) return;
    const mat = m.material as THREE.MeshPhongMaterial;
    if (!mat.color || mat.transparent) return; // (glows and the like: not from this far off)
    let part = parts.get(m);
    if (!part) parts.set(m, (part = partOf(m, mat)));
    const { pos, nor, si, sw } = part;
    const p = new Float32Array(pos.length);
    const n = new Float32Array(pos.length);
    // Where each bone carries a point of the model to, all the way out into the world, worked out once a bone (not
    // four times a point, which is seconds of a phone's time for a company of soldiers).
    let bones: Float64Array | null = null;
    if (m.isSkinnedMesh) {
      const sk = m.skeleton;
      bones = new Float64Array(sk.bones.length * 16);
      const out = new THREE.Matrix4().multiplyMatrices(m.matrixWorld, m.bindMatrixInverse);
      const t = new THREE.Matrix4();
      for (let k = 0; k < sk.bones.length; k++) {
        t.multiplyMatrices(out, sk.bones[k].matrixWorld).multiply(sk.boneInverses[k]).multiply(m.bindMatrix);
        bones.set(t.elements, k * 16);
      }
    }
    const e = new Float64Array(16);
    if (!bones) e.set(m.matrixWorld.elements);
    for (let o = 0, w = 0; o < pos.length; o += 3, w += 4) {
      // (Corners come in runs that follow the same bones by the same shares: what carries them is worked out once a run.)
      if (bones && si && sw && !(w && si[w] === si[w - 4] && sw[w] === sw[w - 4] && si[w + 1] === si[w - 3] && sw[w + 1] === sw[w - 3] && si[w + 2] === si[w - 2] && sw[w + 2] === sw[w - 2] && si[w + 3] === si[w - 1] && sw[w + 3] === sw[w - 1])) {
        // (A point follows up to four bones, each by its share.)
        e.fill(0);
        for (let k = w; k < w + 4; k++) {
          const share = sw[k];
          if (share === 0) continue;
          const at = si[k];
          for (let j = 0; j < 15; j += 4) {
            e[j] += share * bones[at + j];
            e[j + 1] += share * bones[at + j + 1];
            e[j + 2] += share * bones[at + j + 2];
          }
        }
      }
      const x = pos[o];
      const y = pos[o + 1];
      const z = pos[o + 2];
      p[o] = e[0] * x + e[4] * y + e[8] * z + e[12];
      p[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      p[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      const nx = nor[o];
      const ny = nor[o + 1];
      const nz = nor[o + 2];
      const ax = e[0] * nx + e[4] * ny + e[8] * nz;
      const ay = e[1] * nx + e[5] * ny + e[9] * nz;
      const az = e[2] * nx + e[6] * ny + e[10] * nz;
      const len = Math.sqrt(ax * ax + ay * ay + az * az) || 1;
      n[o] = ax / len;
      n[o + 1] = ay / len;
      n[o + 2] = az / len;
    }
    // (Corners shared by the triangles that meet there, as they are in the model: a third as many for the phone to work
    // out as with every triangle given its own.)
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
    g.setAttribute('uv', part.uv);
    if (part.color) g.setAttribute('color', part.color);
    g.setIndex(part.index);
    if (!mat.map) flat.push(g);
    else if (painted.has(mat)) painted.get(mat)!.push(g);
    else painted.set(mat, [g]);
  });
  const out: [THREE.BufferGeometry, THREE.Material][] = [];
  const join = (list: THREE.BufferGeometry[], mat: THREE.Material) => {
    const g = list.length > 1 ? mergeGeometries(list, false) : list[0];
    if (list.length > 1) list.forEach((x) => x.dispose());
    if (g) out.push([g, mat]);
  };
  for (const [mat, list] of painted) join(list, mat);
  if (flat.length) join(flat, plain);
  return out;
}

/** What each part `freeze` comes back with is painted with, in the same order; and what the figure's made of, told apart from
    any other by its pictures, its colours and how many corners there are to each piece. */
function madeOf(ch: Pick<Character, 'root'>, plain: THREE.Material): { paints: THREE.Material[]; of: string } {
  const painted = new Set<THREE.Material>();
  let some = false;
  let of = '';
  ch.root.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (!m.isMesh || !m.visible) return;
    const mat = m.material as THREE.MeshPhongMaterial;
    if (!mat.color || mat.transparent) return;
    of += `|${m.geometry.attributes.position.count},${mat.map?.uuid ?? mat.color.toArray().join()}`;
    if (mat.map) painted.add(mat);
    else some = true;
  });
  return { paints: some ? [...painted, plain] : [...painted], of };
}

/** A soldier's shapes, near and far, a part to each paint; and his drill. Kept from one place to the next, for the last few kinds there
    were: the same men drill in the yard every time you're back, and the same armies are met again. */
type Cast = { near: THREE.BufferGeometry[]; far: THREE.BufferGeometry[]; drill: Drill };
const casts = new Map<string, Cast>();
/** (A megabyte or so each: enough for the yard and the last fight.) */
const CASTS = 10;

/** A round soft-edged spot, dark in the middle. */
function blobTexture(): THREE.DataTexture {
  const n = 32;
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const d = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2);
      const a = Math.max(0, 1 - d);
      const i = (y * n + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = Math.round(255 * Math.min(1, a * a * 1.6));
    }
  const t = new THREE.DataTexture(data, n, n);
  t.needsUpdate = true;
  return t;
}

export class Crowd {
  private stamps = new Map<string, Stamp | null>();
  private drills = new Map<string, Drill>();
  /** ...and who of each kind learnt it first. */
  private learnt = new Map<string, { drill: Drill; body: Body }>();
  private pawns: THREE.InstancedMesh;
  private pawnCount = 0;
  /** A soft dark spot under every soldier: a shadow for each of them, drawn in one go (a real one each would cost the
      phone a second drawing of every figure). */
  private blobs: THREE.InstancedMesh;
  private blobCount = 0;
  private plains: THREE.Material[] = [];
  private dummy = new THREE.Object3D();
  /** The same with most of the detail left out, for those further off. */
  private light = new Map<string, Stamp>();
  /** Those whose model wasn't there when it was wanted, and how many frames since it was last asked for. */
  private waiting = new Map<string, number>();

  constructor(
    private scene: THREE.Scene,
    /** Yours, theirs and neither's: those deep in the mist, everybody's cloth, and the glow on them. */
    private tints: THREE.Color[],
    private dyes: THREE.Color[],
    /** A figure of this kind and side to learn it all from (null while its model isn't there yet). */
    private make: (kind: string, team: number) => Character | null,
    /** How that kind stands, and its blows. */
    private habits: (kind: string) => Habits,
    private hues: THREE.Color[],
    private hueLevel: number,
    /** How the plain-coloured parts take the light: as the whole figures do (handed in, so this needn't reach for the art). */
    private finish?: (plain: THREE.MeshPhongMaterial) => void,
  ) {
    const body = new THREE.CapsuleGeometry(0.36, 0.42, 3, 8).translate(0, 0.72, 0);
    const head = new THREE.SphereGeometry(0.4, 10, 8).translate(0, 1.52, 0);
    const held = new THREE.BoxGeometry(0.09, 1.25, 0.09).rotateX(0.5).translate(0.46, 1.15, 0.28);
    const geo = mergeGeometries([body, head, held], false)!;
    [body, head, held].forEach((g) => g.dispose());
    this.pawns = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: '#ffffff' }), PAWN_MAX);
    // (Coloured from the start: the first colour given to it changes its shader, and that was a stall of its own the
    // first time an army was seen deep in the mist.)
    this.pawns.setColorAt(0, tints[0]);
    this.pawns.count = 0;
    this.pawns.frustumCulled = false;
    this.pawns.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(this.pawns);
    const tex = blobTexture();
    const blob = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.blobs = new THREE.InstancedMesh(blob, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, color: '#000000', opacity: 0.38, polygonOffset: true, polygonOffsetFactor: -2 }), BLOB_MAX);
    this.blobs.count = 0;
    this.blobs.frustumCulled = false;
    this.blobs.renderOrder = -1;
    this.blobs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(this.blobs);
  }

  /** A shadow under someone standing at (x, y, z), this wide. */
  blob(x: number, y: number, z: number, size: number, slope?: [number, number]) {
    if (this.blobCount >= BLOB_MAX) return;
    const d = this.dummy;
    d.position.set(x, y + 0.05, z);
    // (Laid to the ground's own slope there, so it doesn't cut into a bank.)
    if (slope) d.rotation.set(-Math.atan(slope[1]), 0, Math.atan(slope[0]));
    else d.rotation.set(0, 0, 0);
    d.scale.setScalar(size);
    d.updateMatrix();
    this.blobs.setMatrixAt(this.blobCount++, d.matrix);
  }

  /** Work out a kind and side's shapes now, and its drill (rather than the first time one is wanted, mid-battle). */
  prepare(kind: string, team: number) {
    this.stampsOf(kind, team);
  }

  /** What one kind and side knows how to do (null: it isn't here yet). */
  drill(kind: string, team: number): Drill | null {
    return this.stampsOf(kind, team) ? this.drills.get(`${kind}:${team}`)! : null;
  }

  /** One kind and side, near to, made the first time one is wanted. */
  private stampsOf(kind: string, team: number): Stamp | null {
    const key = `${kind}:${team}`;
    const have = this.stamps.get(key);
    if (have !== undefined) return have;
    // (Its model may still be on its way: ask again every second or so.)
    if ((this.waiting.get(key) ?? 0) > 0) return null;
    const ch = this.make(kind, team);
    if (!ch || !ch.animated) {
      this.waiting.set(key, 60);
      return null;
    }
    let made: Stamp | null = null;
    try {
      // (The plain-coloured parts glow their side's colour, as the whole figures do.)
      const plain = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 8, emissive: this.hues[team], emissiveIntensity: this.hueLevel });
      this.finish?.(plain);
      this.plains.push(plain);
      const { paints, of } = madeOf(ch, plain);
      const who = key + of;
      const cast = casts.get(who) ?? this.cast(ch, kind, plain);
      // (The last used at the end; the longest unused goes.)
      casts.delete(who);
      casts.set(who, cast);
      if (casts.size > CASTS) casts.delete(casts.keys().next().value!);
      for (const p of paints) drilled(p, cast.drill.picture);
      this.drills.set(key, cast.drill);
      made = this.rank(cast.near, paints, STAMP_MAX);
      this.light.set(key, this.rank(cast.far, paints, FAR_MAX));
    } catch (e) {
      console.warn(`no drilling ${key}`, e);
      made = null; // (a model built some way this can't read: plain shapes will do)
    }
    this.stamps.set(key, made);
    return made;
  }

  /** Room for so many of these at once. */
  private rank(parts: THREE.BufferGeometry[], paints: THREE.Material[], max: number): Stamp {
    const rows = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const meshes: THREE.InstancedMesh[] = [];
    parts.forEach((from, k) => {
      if (!from.index!.count) return; // (a pair of eyes: there's nothing left of them from there)
      // (The same corners as everybody else's, and his own rows.)
      const g = new THREE.BufferGeometry();
      for (const name in from.attributes) g.setAttribute(name, from.attributes[name]);
      g.setIndex(from.index);
      g.setAttribute('aMove', rows);
      // (Its bounds given, not measured from every corner: they're only wanted to sort what's drawn.)
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.2, 0), 2.5);
      const mesh = new THREE.InstancedMesh(g, paints[k], max);
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.scene.add(mesh);
      meshes.push(mesh);
    });
    return { meshes, rows, n: 0, max, faces: paints.some((p) => !!p.userData.face) };
  }

  /** A figure's shapes, and all it knows. */
  private cast(ch: Character, kind: string, plain: THREE.Material): Cast {
    const body: Body = bodyOf(ch, plain);
    const near = body.shapes.map((s) => s.geo);
    const limbs = limbsOf(body);
    // (If the other side has the same, it's learnt already.)
    const same = this.learnt.get(kind);
    const drill = (same && lent(same.drill, same.body, body)) ?? learn(ch, body, this.habits(kind));
    if (!same) this.learnt.set(kind, { drill, body });
    return { near, far: near.map((g) => thinned(g, limbs, LESS)), drill };
  }

  /** The same soldiers in another coat: the shapes are shared, and only the paint's their own. */
  private coated(near: boolean, kind: string, team: number, coat: number): Stamp | null | undefined {
    const from = near ? this.stampsOf(kind, team) : this.light.get(`${kind}:${team}`);
    if (coat === team || !from) return from;
    const all: Map<string, Stamp | null> = near ? this.stamps : this.light;
    const key = `${kind}:${team}:${coat}`;
    const had = all.get(key);
    if (had) return had;
    const made = this.rank(from.meshes.map((m) => m.geometry), from.meshes.map((m) => this.recoat(m.material as THREE.MeshPhongMaterial, team, coat)), from.max);
    all.set(key, made);
    return made;
  }
  private coats = new Map<string, THREE.Material>();
  private recoat(mat: THREE.MeshPhongMaterial, team: number, coat: number): THREE.Material {
    const key = `${mat.uuid}:${coat}`;
    const had = this.coats.get(key);
    if (had) return had;
    const m = mat.clone();
    // (A copy leaves these behind. Kept the same, it's the same shader, and there's none to be made in the middle of a fight.)
    const uDye = { value: this.dyes[coat] };
    const uFade = { value: fadeOf(team, coat) };
    m.onBeforeCompile = (shader, renderer) => {
      mat.onBeforeCompile(shader, renderer);
      if (shader.uniforms.uDye) shader.uniforms.uDye = uDye;
      if (shader.uniforms.uFade) shader.uniforms.uFade = uFade;
    };
    m.customProgramCacheKey = () => mat.customProgramCacheKey();
    m.emissive.copy(this.hues[coat]);
    this.coats.set(key, m);
    this.plains.push(m);
    return m;
  }

  begin() {
    this.pawnCount = 0;
    this.blobCount = 0;
    for (const s of this.drawn()) s.n = 0;
    for (const [key, n] of this.waiting) if (n > 0) this.waiting.set(key, n - 1);
  }

  private *drawn() {
    for (const s of this.stamps.values()) if (s) yield s;
    yield* this.light.values();
  }

  private place(x: number, y: number, z: number, yaw: number, lean: number, scale: number) {
    const d = this.dummy;
    d.position.set(x, y, z);
    d.rotation.set(lean, yaw, 0, 'YXZ');
    d.scale.setScalar(scale);
    d.updateMatrix();
    return d.matrix;
  }

  /** One of the middle ring, as a copy of its model (`near`), or one further off, as a lighter one; `row`: where he is in his drill; `flash`: how
      white he is from being struck, to 1.
      False if there's none to be had (draw a plain shape). */
  stamp(near: boolean, kind: string, team: number, row: { a: number; b: number; k: number }, x: number, y: number, z: number, yaw: number, scale: number, coat = team, flash = 0, uid = 0): boolean {
    const full = near ? this.coated(true, kind, team, coat) : null;
    const s = full && full.n < full.max ? full : this.stampsOf(kind, team) && this.coated(false, kind, team, coat);
    if (!s || s.n >= s.max) return false;
    const m = this.place(x, y, z, yaw, 0, scale);
    for (const mesh of s.meshes) mesh.setMatrixAt(s.n, m);
    const rows = s.rows.array as Float32Array;
    const o = s.n++ * 3;
    rows[o] = row.a;
    rows[o + 1] = lit(row.b, flash);
    // (Short of one, or he'd be somebody else: see `drilled`.)
    rows[o + 2] = s.faces ? faceOf(uid) + Math.min(0.999, row.k) : row.k;
    return true;
  }

  /** One of those deep in the mist: a plain shape in the colour of his coat. */
  pawn(coat: number, x: number, y: number, z: number, yaw: number, lean: number, scale: number) {
    if (this.pawnCount >= PAWN_MAX) return;
    this.pawns.setMatrixAt(this.pawnCount, this.place(x, y, z, yaw, lean, scale * 1.12));
    this.pawns.setColorAt(this.pawnCount, this.tints[coat]);
    this.pawnCount++;
  }

  end() {
    this.pawns.count = this.pawnCount;
    this.pawns.visible = this.pawnCount > 0;
    this.blobs.count = this.blobCount;
    this.blobs.visible = this.blobCount > 0;
    if (this.blobCount) this.blobs.instanceMatrix.needsUpdate = true;
    this.pawns.instanceMatrix.needsUpdate = true;
    if (this.pawns.instanceColor) this.pawns.instanceColor.needsUpdate = true;
    for (const s of this.drawn()) {
      for (const mesh of s.meshes) {
        mesh.count = s.n;
        mesh.visible = s.n > 0; // (no draw at all for a kind there's nobody of)
      }
      if (!s.n) continue;
      // (And only as many as there are: there's room for a good many more.)
      for (const a of [s.rows, ...s.meshes.map((m) => m.instanceMatrix)]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, s.n * a.itemSize);
        a.needsUpdate = true;
      }
    }
  }

  /** How many are drawn each way just now (for checking). */
  counts() {
    let stamps = 0;
    let light = 0;
    for (const s of this.stamps.values()) stamps += s?.n ?? 0;
    for (const s of this.light.values()) light += s.n;
    return { stamps, light, pawns: this.pawnCount };
  }

  dispose() {
    this.plains.forEach((m) => m.dispose());
    // (The pictures are kept for the next place, and only what the phone has of them let go.)
    for (const d of this.drills.values()) d.picture.dispose();
  }
}
