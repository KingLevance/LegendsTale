/* How a whole army moves, learnt once and done by all of them. A figure of each kind is put through everything a soldier does
   (standing, every way of going, its blows, a flinch, a fall) while the loading screen's up, and where each of its bones was is
   written down, a row to a moment, in a small picture. Then however many of them there are, they're one shape drawn in one go, and
   each is only told which row of it he's at: the phone moves his skin to it (see `drilled`), the same sum it does for a whole
   figure.
     Bones, and not the corners themselves: six hundred moments of a body's corners are forty megabytes, and of its bones are one.
   What he's doing when is in ranks.ts; drawing them is crowd.ts. */
import * as THREE from 'three';
import { STRIDE } from './armswing';
import type { Character } from './characters';
import { CUTS, type CutName, cocked, LETTING_GO } from './cuts';
import { type Aside, type GaitName, GAITS, isGait, paceOf, SIDELONG } from './gait';
import { flat } from './quick';
import { type Fallen, falling, RISES, rising } from './falls';
import { lunging } from './footwork';
import { ROLL_TIME, rolledOver, rolling } from './roll';
import { kneeling, tending } from './stance';

/** One thing they know how to do: which rows it is, and when in it each of them is. */
export interface Move {
  at: number;
  n: number;
  /** Seconds, done as learnt. */
  time: number;
  /** Round and round; how far through the clip it was begun (0..1). */
  loop: boolean;
  from: number;
  /** When each row is, if they aren't all as far apart (seconds). */
  when?: Float32Array;
  /** When a blow lands, and how far through its own clip that is; and from when on he can be held, drawn back, till there's only just
      time (0: he can't). */
  hit: number;
  hitAt: number;
  held: number;
  /** When he's done with it, if he's wanted elsewhere (0: not till the end of it). */
  off: number;
  /** Going anywhere: metres a second, at that; and how far through it his left foot's furthest forward (0..1). */
  covers: number;
  lead: number;
}
export interface Drill {
  moves: Map<string, Move>;
  /** Three numbers of four to a bone, that many bones to a row. */
  rows: Float32Array;
  bones: number;
  count: number;
  picture: THREE.DataTexture;
  /** How long in the leg, to most people. */
  reach: number;
}
/** A blow: the clip, and how far through it (0 to 1) it lands; or a cut of his own (see cuts.ts), which knows. */
export type Blow = { clip: string; at: number } | CutName;
/** What one kind has of its own: how it stands with somebody to fight, and its blows (the plain ones, the quick second, the heavy
    one, the answer: see `swing` in sim.ts). */
export interface Habits {
  guard?: string;
  blows: Blow[][];
}

/** What the rest are called. (Those that are somebody's clip, or a cut, go by its name: a whole figure's where it is in one, and so's he.) */
export const DOES = { roll: '#roll', kneel: '#kneel', tend: '#tend', rise: '#rise', back: '#back', crumple: '#crumple', spun: '#spun', ahead: '#ahead', away: '#away', left: '#left', right: '#right' } as const;
export const REELS = ['foe.reel0', 'foe.reel1', 'foe.reel2'] as const;
export const CAUGHT = 'foe.caught';
/** Seconds from drawing back to landing, as learnt. */
const WINDS = 0.5;
export const CHEERS = 0.9;
/** How long a hop aside is (the sim's `dodge`), and how high. */
export const HOP = 0.3;
export const HOPS = 0.34;
/** How long he takes to go down and lie still, whichever way he goes. */
export const FALLS = 0.8;
/** A roll: how high up him he turns over about, and how much lower to the ground he is curled up than he is tall (a man of 1). */
const ROLL_MID = 0.72;
const ROLL_LOW = 0.52;
/** Head over heels, `k` of the way through it: turned this far about his middle, near enough, and his feet so far up and ahead of where they'd
    be. (Curled up, his back goes along the ground: he doesn't fly.) */
export function tumbling(k: number) {
  const turn = rolledOver(k);
  return { turn, up: ROLL_MID * (1 - Math.cos(turn)) - (ROLL_LOW * (0.5 - 0.5 * Math.cos(turn)) + 0.18 * Math.max(0, -Math.sin(turn))), ahead: -ROLL_MID * Math.sin(turn) };
}

// ---------------------------------------------------------------------------------------------------------------------
// The body.

/** Where a bone sits on the one above it, when he's only standing there. */
interface Place {
  off: THREE.Vector3;
  turn: THREE.Quaternion;
  on: Place | null;
}
/** What carries a part of him: a bone, or a thing that's hung on one; and what's done to a corner before it's carried. */
interface Joint extends Place {
  o: THREE.Object3D;
  first: THREE.Matrix4;
}
/** One kind of figure, as one shape for each paint there is on it, tied to a list of joints they all share. */
export interface Body {
  shapes: { geo: THREE.BufferGeometry; paint: THREE.Material }[];
  joints: Joint[];
}

const M = new THREE.Matrix4();

const placeOf = (o: THREE.Object3D): Place => ({ off: o.position.clone(), turn: o.quaternion.clone(), on: (o.parent as THREE.Bone | null)?.isBone ? placeOf(o.parent!) : null });

/** A figure read out as the army's drawn: where each corner is at rest, in metres with its feet on the ground (the same as its paint's
    told for a whole figure: see `settle` in surface.ts), and which joints it follows. Parts with a picture keep their own paint; the
    plain-coloured ones are all in `plain`. */
export function bodyOf(ch: Pick<Character, 'root'>, plain: THREE.Material): Body {
  const joints: Joint[] = [];
  const known = new Map<THREE.Object3D, number>();
  const parts = new Map<THREE.Material, THREE.SkinnedMesh[]>();
  const loose: THREE.SkinnedMesh[] = [];
  ch.root.updateMatrixWorld(true);
  // (How it stands at rest: whichever part of it's been measured knows.)
  const rest = new THREE.Matrix4();
  let told = false;
  ch.root.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (!m.isMesh || !m.visible) return;
    const mat = m.material as THREE.MeshPhongMaterial;
    if (!mat.color || mat.transparent) return; // (glows and the like: not from this far off)
    const at = (mat.userData.seat as { stand: { value: THREE.Vector3 } } | undefined)?.stand.value;
    if (at && at.z > 0 && m.isSkinnedMesh && !told) {
      told = true;
      rest.makeScale(at.z, at.z, at.z).multiply(M.makeTranslation(-at.x, -at.y, 0));
    }
    if (!mat.map) loose.push(m);
    else if (parts.has(mat)) parts.get(mat)!.push(m);
    else parts.set(mat, [m]);
  });
  const back = rest.clone().invert();
  const shapes = [...parts].map(([paint, list]) => ({ geo: join(list), paint }));
  if (loose.length) shapes.push({ geo: join(loose), paint: plain });
  return { shapes, joints };

  function joint(o: THREE.Object3D, first: () => THREE.Matrix4) {
    let k = known.get(o);
    if (k === undefined) {
      known.set(o, (k = joints.length));
      joints.push({ o, first: first(), ...placeOf(o) });
    }
    return k;
  }
  function join(list: THREE.SkinnedMesh[]): THREE.BufferGeometry {
    const found = list.map((m) => corners(m.geometry));
    const n = found.reduce((k, f) => k + f.keep.length, 0);
    const [pos, nor, pic, tints] = [3, 3, 2, 3].map((k) => new Float32Array(n * k));
    const [who, much] = [new Uint8Array(n * 4), new Uint8Array(n * 4)];
    const index = new Uint16Array(found.reduce((k, f) => k + f.index.length, 0));
    let [o, at] = [0, 0];
    let coloured = false;
    list.forEach((m, x) => {
      const { keep, index: ix } = found[x];
      const mat = m.material as THREE.MeshPhongMaterial;
      const { position, normal, uv, color, skinIndex, skinWeight } = m.geometry.attributes;
      const [p, q, t] = [flat(position, 3), flat(normal, 3), uv ? flat(uv, 2) : null];
      // (Coloured by its corners as well as painted: a soldier with his sword and shield folded in. A plain part takes its paint's own
      // colour, too.)
      const own = mat.vertexColors && color ? flat(color, 3) : null;
      const tint = mat.map ? [1, 1, 1] : [mat.color.r, mat.color.g, mat.color.b];
      coloured ||= !!own || !mat.map;
      const e = new THREE.Matrix4();
      let si: Float32Array | null = null;
      let sw: Float32Array | null = null;
      let tied = 0;
      if (m.isSkinnedMesh) {
        e.multiplyMatrices(rest, m.bindMatrix);
        [si, sw] = [flat(skinIndex, 4), flat(skinWeight, 4)];
      } else {
        // (Hung on him, and nothing but: as it hangs now.)
        e.copy(m.matrixWorld);
        tied = joint(m, () => m.matrixWorld.clone().invert());
      }
      const [a, b, c, , d, f, g, , h, i, j, , x0, y0, z0] = e.elements;
      for (let k = 0; k < ix.length; k++) index[at++] = o + ix[k];
      for (let k = 0; k < keep.length; k++, o++) {
        const v = keep[k];
        const [x, y, z] = [p[v * 3], p[v * 3 + 1], p[v * 3 + 2]];
        pos[o * 3] = a * x + d * y + h * z + x0;
        pos[o * 3 + 1] = b * x + f * y + i * z + y0;
        pos[o * 3 + 2] = c * x + g * y + j * z + z0;
        const [nx, ny, nz] = [q[v * 3], q[v * 3 + 1], q[v * 3 + 2]];
        const [u, w, r] = [a * nx + d * ny + h * nz, b * nx + f * ny + i * nz, c * nx + g * ny + j * nz];
        const long = Math.sqrt(u * u + w * w + r * r) || 1;
        nor[o * 3] = u / long;
        nor[o * 3 + 1] = w / long;
        nor[o * 3 + 2] = r / long;
        if (t) {
          pic[o * 2] = t[v * 2];
          pic[o * 2 + 1] = t[v * 2 + 1];
        }
        for (let l = 0; l < 3; l++) tints[o * 3 + l] = tint[l] * (own ? own[v * 3 + l] : 1);
        const s = o * 4;
        if (!si || !sw) {
          who[s] = tied;
          much[s] = 255;
          continue;
        }
        let sum = 0;
        let most = 0;
        for (let l = 0; l < 4; l++) {
          const share = Math.round(sw[v * 4 + l] * 255);
          if (!share) continue;
          much[s + l] = share;
          sum += share;
          if (share > much[s + most]) most = l;
          const bone = si[v * 4 + l];
          who[s + l] = joint(m.skeleton.bones[bone], () => new THREE.Matrix4().multiplyMatrices(m.skeleton.boneInverses[bone], back));
        }
        // (They come to one, or he's drawn a little smaller there: whatever's over goes to whichever has the most.)
        much[s + most] += 255 - sum;
      }
    });
    return shaped(pos, nor, pic, coloured ? tints : null, who, much, index);
  }
}

/** Which of a shape's corners are all there really are. (The models come with every triangle given three of its own, which for a whole figure
    is neither here nor there; but a phone works out every one it's given, and here that's for thirty men.) They're the same one if they're
    in the same place, face the same way, and have the same paint. */
function corners(geo: THREE.BufferGeometry): { keep: number[]; index: Uint16Array } {
  const { position, normal, uv, color } = geo.attributes;
  const bits = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, size: number) => {
    const f = flat(a, size);
    return new Int32Array(f.buffer, f.byteOffset, f.length);
  };
  const [p, q] = [bits(position, 3), bits(normal, 3)];
  const t = uv ? bits(uv, 2) : null;
  const c = color ? bits(color, 3) : null;
  const all = position.count;
  let size = 1024;
  while (size < all) size *= 2;
  const table = new Int32Array(size).fill(-1);
  const into = new Uint16Array(all);
  const keep: number[] = [];
  for (let v = 0; v < all; v++) {
    const [a, b] = [v * 3, v * 2];
    let hash = Math.imul(p[a] ^ (p[a + 1] >>> 7), 73856093) ^ Math.imul(p[a + 2] ^ (q[a] >>> 9), 19349663) ^ Math.imul(t ? t[b] ^ (t[b + 1] >>> 5) : 0, 83492791);
    hash ^= hash >>> 15;
    for (let at = hash & (size - 1); ; at = (at + 1) & (size - 1)) {
      const k = table[at];
      if (k < 0) {
        table[at] = into[v] = keep.length;
        keep.push(v);
        break;
      }
      const w = keep[k];
      const d = w * 3;
      if (p[a] !== p[d] || p[a + 1] !== p[d + 1] || p[a + 2] !== p[d + 2] || q[a] !== q[d] || q[a + 1] !== q[d + 1] || q[a + 2] !== q[d + 2]) continue;
      if (t && (t[b] !== t[w * 2] || t[b + 1] !== t[w * 2 + 1])) continue;
      if (c && (c[a] !== c[d] || c[a + 1] !== c[d + 1] || c[a + 2] !== c[d + 2])) continue;
      into[v] = k;
      break;
    }
  }
  const old = geo.index;
  return { keep, index: old ? Uint16Array.from({ length: old.count }, (_, i) => into[old.getX(i)]) : into };
}
function shaped(pos: Float32Array, nor: Float32Array, uv: Float32Array, color: Float32Array | null, who: Uint8Array, much: Uint8Array, index: Uint16Array): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (color) g.setAttribute('color', new THREE.BufferAttribute(color, 3));
  g.setAttribute('aWho', new THREE.BufferAttribute(who, 4));
  g.setAttribute('aMuch', new THREE.BufferAttribute(much, 4, true));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  return g;
}

/** The same with most of the detail left out, for those further off: corners within `cell` metres of each other, at rest, are made one,
    and the slivers between them dropped. Only those with the same paint, on the same limb (his knees are together, at rest, and he has to
    be able to part them). Each limb's gone over from the middle of it outwards, and the thinner it is the finer: whichever side of its
    middle a corner's on it stays there, so there's always an arm left, or a staff, however thin. (Each corner in the middle of those it
    stands for, and tied to what they were tied to; but its paint's that of whichever of them there's most to be seen of. The middle of a
    red shield and its gold rim is orange.) */
export function thinned(geo: THREE.BufferGeometry, limbs: number[], cell: number): THREE.BufferGeometry {
  const { position, normal, uv, color, aWho, aMuch } = geo.attributes;
  const [pos, pic, who, much] = [position.array, uv.array, aWho.array, aMuch.array];
  const count = position.count;
  const on = new Uint8Array(count);
  const limb = new Map<number, number[]>();
  for (let i = 0; i < count; i++) {
    let first = i * 4;
    for (let k = i * 4 + 1; k < i * 4 + 4; k++) if (much[k] > much[first]) first = k;
    on[i] = limbs[who[first]];
    if (limb.has(on[i])) limb.get(on[i])!.push(i);
    else limb.set(on[i], [i]);
  }
  // Which place each comes to; and there, which of the paints that meet in it. (The one place for all of them, or he'd come apart at
  // the seams.)
  const into = new Int32Array(count);
  const place = new Int32Array(count);
  const places = new Map<string, number>();
  const seen = new Map<string, number>();
  for (const [which, all] of limb) {
    const along = [0, 1, 2].map((k) => Float32Array.from(all, (i) => pos[i * 3 + k]).sort());
    const middle = along.map((a) => a[a.length >> 1]);
    const across = along.map((a) => a[a.length - 1] - a[0]).sort((x, y) => x - y)[1];
    const size = Math.min(cell, Math.max(cell * 0.6, across * 0.5)) + 1e-4;
    const at = (i: number, k: number) => Math.floor((pos[i * 3 + k] - middle[k]) / size);
    for (const i of all) {
      const here = `${which},${at(i, 0)},${at(i, 1)},${at(i, 2)}`;
      if (!places.has(here)) places.set(here, places.size);
      place[i] = places.get(here)!;
      const key = `${place[i]},${Math.floor(pic[i * 2] * 8)},${Math.floor(pic[i * 2 + 1] * 4)}`;
      if (!seen.has(key)) seen.set(key, seen.size);
      into[i] = seen.get(key)!;
    }
  }
  const n = seen.size;
  const spot = new Int32Array(n);
  for (let i = 0; i < count; i++) spot[into[i]] = place[i];
  const old = geo.index!.array;
  /** How much there is to be seen of each: how big the triangles are that meet there. */
  const shown = new Float32Array(count);
  for (let i = 0; i < old.length; i += 3) {
    const [a, b, c] = [old[i] * 3, old[i + 1] * 3, old[i + 2] * 3];
    const [ux, uy, uz, vx, vy, vz] = [pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2], pos[c] - pos[a], pos[c + 1] - pos[a + 1], pos[c + 2] - pos[a + 2]];
    const [x, y, z] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const size = Math.sqrt(x * x + y * y + z * z) + 1e-9;
    for (let k = 0; k < 3; k++) shown[old[i + k]] += size;
  }
  const best = new Int32Array(n).fill(-1);
  for (let i = 0; i < count; i++) if (best[into[i]] < 0 || shown[i] > shown[best[into[i]]]) best[into[i]] = i;
  const most = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => Float32Array.from({ length: n * a.itemSize }, (_, i) => a.array[best[Math.floor(i / a.itemSize)] * a.itemSize + (i % a.itemSize)]);
  const turned = new Float32Array(n * 3);
  for (let i = 0; i < count; i++) for (let k = 0; k < 3; k++) turned[into[i] * 3 + k] += normal.array[i * 3 + k];
  const middles = new Float32Array(places.size * 4);
  const tied = Array.from({ length: places.size }, () => new Map<number, number>());
  for (let i = 0; i < count; i++) {
    const o = place[i] * 4;
    for (let k = 0; k < 3; k++) middles[o + k] += pos[i * 3 + k];
    middles[o + 3]++;
    const t = tied[place[i]];
    for (let k = i * 4; k < i * 4 + 4; k++) if (much[k]) t.set(who[k], (t.get(who[k]) ?? 0) + much[k]);
  }
  const pos2 = Float32Array.from({ length: n * 3 }, (_, i) => middles[spot[Math.floor(i / 3)] * 4 + (i % 3)] / middles[spot[Math.floor(i / 3)] * 4 + 3]);
  const fours = tied.map((all) => {
    const four = [...all].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = four.reduce((t, [, k]) => t + k, 0);
    const out = four.map(([j, k]) => [j, Math.round((k / sum) * 255)]);
    out[0][1] += 255 - out.reduce((t, [, k]) => t + k, 0);
    return out;
  });
  const [who2, much2] = [new Uint8Array(n * 4), new Uint8Array(n * 4)];
  for (let i = 0; i < n; i++) fours[spot[i]].forEach(([j, k], x) => ([who2[i * 4 + x], much2[i * 4 + x]] = [j, k]));
  const index: number[] = [];
  const had = new Set<number>();
  for (let i = 0; i < old.length; i += 3) {
    const [p, q, r] = [into[old[i]], into[old[i + 1]], into[old[i + 2]]];
    if (spot[p] === spot[q] || spot[q] === spot[r] || spot[r] === spot[p]) continue;
    // (Whichever of the three it starts from, it's the same one.)
    const [a, b, c] = p < q && p < r ? [p, q, r] : q < r ? [q, r, p] : [r, p, q];
    const key = (a * n + b) * n + c;
    if (had.has(key)) continue;
    had.add(key);
    index.push(a, b, c);
  }
  const g = shaped(pos2, turned, most(uv), color ? most(color) : null, who2, much2, Uint16Array.from(index));
  g.normalizeNormals();
  return g;
}
/** Which limb each joint's in: his trunk, his head, and each arm and leg of him. */
export const limbsOf = (body: Body): number[] =>
  body.joints.map(({ o }) => {
    for (let b: THREE.Object3D | null = o; b; b = b.parent) {
      const n = /^(head|upperleg|upperarm|lowerarm|lowerleg|handslot|foot)(l|r)?$/.exec(b.name);
      if (n) return 1 + ['head', 'upperleg', 'upperarm', 'lowerarm', 'lowerleg', 'handslot', 'foot'].indexOf(n[1]) * 2 + (n[2] === 'r' ? 1 : 0);
    }
    return 0;
  });

// ---------------------------------------------------------------------------------------------------------------------
// What he does.

/** How long a loop's end is eased into its beginning, as a share of it. (The clip comes round again; but how he breathes and shifts his
    weight is his own, and doesn't.) */
const SEAM = 0.2;
/** Rows to a stride, to his standing about, and to a blow: close together while it's on its way, or an arm that goes half round
    in one would be cut short on the way. */
const STRIDES = 16;
const STANDS = 24;
const STOOD = 3.2;
const BLOW = [0, 0.1, 0.2, 0.28, 0.33, 0.37, 0.4, 0.425, 0.45, 0.475, 0.5, 0.525, 0.55, 0.575, 0.6, 0.64, 0.7, 0.78, 0.88, 1];

/** The same drill, for the other side's men of the kind: another model, but on the same bones, and it does just what this one does. So
    there's no learning it over again, only what's between the two skins to be put right. (Null: they aren't the same after all.) */
export function lent(d: Drill, from: Body, to: Body): Drill | null {
  const between: [k: number, f: number[], on: number, off: THREE.Vector3][] = [];
  for (const j of to.joints) {
    const k = from.joints.findIndex((i) => i.o.name === j.o.name);
    const i = from.joints[k];
    if (!i || !(j.o as THREE.Bone).isBone || !(i.o as THREE.Bone).isBone) return null;
    // (A coat-tail's hung from a little further out on one than on the other. Anything else, and it's not the same man's bones.)
    for (let [a, b] = [i, j] as [Place, Place]; ; ) {
      if (Math.abs(a.turn.dot(b.turn)) < 0.9999 || (a.off.distanceTo(b.off) > (b === j ? 0.12 : 0.001))) return null;
      if (!a.on || !b.on) {
        if (a.on || b.on) return null;
        break;
      }
      [a, b] = [a.on, b.on];
    }
    const off = j.off.clone().sub(i.off);
    const on = off.length() > 0.001 ? from.joints.findIndex((l) => l.o.name === j.o.parent?.name) : 0;
    if (on < 0) return null;
    between.push([k, M.copy(i.first).invert().multiply(j.first).toArray(), on, off.applyMatrix3(new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().copy(from.joints[on].first).invert()))]);
  }
  const [was, wide] = [d.bones * 12, between.length * 12];
  const rows = new Float32Array(d.count * wide);
  for (let n = 0, o = 0; n < d.count; n++)
    for (const [k, f, on, { x, y, z }] of between)
      for (let r = 0; r < 3; r++) {
        // (So much further out, whichever way what it's hung from is turned.)
        const p = n * was + on * 12 + r * 4;
        const q = n * was + k * 12 + r * 4;
        const [a, b, c] = [d.rows[q], d.rows[q + 1], d.rows[q + 2]];
        rows[o++] = a * f[0] + b * f[1] + c * f[2];
        rows[o++] = a * f[4] + b * f[5] + c * f[6];
        rows[o++] = a * f[8] + b * f[9] + c * f[10];
        rows[o++] = a * f[12] + b * f[13] + c * f[14] + d.rows[q + 3] + x * d.rows[p] + y * d.rows[p + 1] + z * d.rows[p + 2];
      }
  return { ...d, rows, bones: between.length, picture: pictured(rows, between.length, d.count) };
}
function pictured(rows: Float32Array, bones: number, count: number) {
  const picture = new THREE.DataTexture(rows, bones * 3, count, THREE.RGBAFormat, THREE.FloatType);
  picture.needsUpdate = true;
  return picture;
}

/** Everything a kind does, learnt from a figure of it. */
export function learn(ch: Character, body: Body, way: Habits): Drill {
  const { joints } = body;
  const moves = new Map<string, Move>();
  const wide = joints.length * 12;
  let rows = new Float32Array(wide * 512);
  let count = 0;
  const { root } = ch;
  /** How far he's gone; and how he's set down on the spot he's got to. */
  let [gx, gz] = [0, 0];
  const set = (tilt = 0, turn = 0, up = 0, along = 0) => {
    root.rotation.set(tilt, turn, 0, 'YXZ');
    root.position.set(gx + Math.sin(turn) * along, up, gz + Math.cos(turn) * along);
  };
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  const step = (dt: number, vx = 0, vz = 0) => {
    // (Really gone along: how he leans and breathes is told from it.)
    gx += vx * dt;
    gz += vz * dt;
    root.position.x += vx * dt;
    root.position.z += vz * dt;
    ch.update(dt);
  };
  const note = () => {
    if ((count + 1) * wide > rows.length) {
      const more = new Float32Array(rows.length * 2);
      more.set(rows);
      rows = more;
    }
    root.updateMatrixWorld(true);
    let o = count++ * wide;
    for (const { o: bone, first } of joints) {
      const e = bone.matrixWorld.elements;
      const f = first.elements;
      // (The one after the other; and only what there is of it that isn't nothing and one.)
      for (let r = 0; r < 3; r++) {
        const [a, b, c] = [e[r], e[r + 4], e[r + 8]];
        rows[o++] = a * f[0] + b * f[1] + c * f[2];
        rows[o++] = a * f[4] + b * f[5] + c * f[6];
        rows[o++] = a * f[8] + b * f[9] + c * f[10];
        rows[o++] = a * f[12] + b * f[13] + c * f[14] + e[r + 12] - (r === 0 ? gx : r === 2 ? gz : 0);
      }
    }
  };
  const add = (name: string, at: number, more: Partial<Move>) => void moves.set(name, { at, n: count - at, time: 1, loop: false, from: 0, hit: 0, hitAt: 0, held: 0, off: 0, covers: 0, lead: 0, ...more });
  const idle = way.guard ?? 'Idle';
  /** On his feet, and with nothing left in him of whatever he was last at. */
  const settle = (clip: string, n = 2, speed = 0, dir?: Aside, vx = 0, vz = 0) => {
    ch.stance = ch.dash = null;
    // (Only going anywhere are his feet kept where they're put, and his toes bent, as close to: it's twice the work, and standing there it
    // can't be told.)
    ch.far = !speed && !ch.acted;
    set();
    ch.take(clip, 0);
    for (let i = 0; i < n; i++) {
      ch.locomote(speed, false, { dir, idle });
      step(0.08, vx, vz);
    }
  };
  /** Gone round, its end eased into its beginning. */
  const round = (name: string, n: number, time: number, go: (dt: number) => void, more: Partial<Move> = {}) => {
    const at = count;
    const over = Math.round(n * SEAM);
    const from = ch.where().u;
    for (let i = 0; i < n + over; i++) {
      note();
      go(time / n);
    }
    for (let i = 0; i < over; i++) {
      const k = i / over;
      const s = k * k * (3 - 2 * k);
      const [a, b] = [(at + i) * wide, (at + n + i) * wide];
      for (let j = 0; j < wide; j++) rows[a + j] = rows[b + j] + (rows[a + j] - rows[b + j]) * s;
    }
    count = at + n;
    add(name, at, { time, loop: true, from, ...more });
  };
  /** Once through. (`pose`: how he's to be had at each moment of it, 0..1.) */
  const once = (name: string, n: number, time: number, pose?: (k: number) => void, more: Partial<Move> = {}) => {
    const at = count;
    for (let i = 0; i <= n; i++) {
      pose?.(i / n);
      step(i ? time / n : 0.001);
      note();
    }
    add(name, at, { time, ...more });
  };
  const still = (name: string) => {
    for (let i = 0; i < 6; i++) step(0.08);
    note();
    add(name, count - 1, {});
  };

  for (const clip of way.guard ? ['Idle', way.guard] : ['Idle']) {
    settle(clip, 10);
    // (As many times round as comes to about as long as a breath.)
    const before = ch.where().u;
    step(0.01);
    const once = 0.01 / Math.max(1e-4, (ch.where().u - before + 1) % 1);
    const times = Math.max(1, Math.round(STOOD / once));
    round(clip, STANDS, once * times, step, { from: 0 });
  }
  // (`reach`: a tall one's stroll is another's jog, and he's to be learnt at a pace he'd go at.)
  const k = Math.sqrt(ch.reach);
  const pace = (g: GaitName, least: number, most: number) => Math.min(most * k, Math.max(least * k, ch.covers(g)));
  const going: [GaitName, number, Aside?][] = [['Walking_A', pace('Walking_A', 0.8, 1.7)], ['Jogging', pace('Jogging', 2.2, 3.7)], ['Running_A', pace('Running_A', 4.4, 6)]];
  for (const dir of ['back', 'left', 'right'] as const) going.push([SIDELONG[dir][0], pace(SIDELONG[dir][0], 1, 2.8), dir], [SIDELONG[dir][1], pace(SIDELONG[dir][1], 3.4, 5), dir]);
  for (const [clip, speed, dir] of going) {
    const [vx, vz] = dir === 'back' ? [0, -speed] : dir ? [dir === 'left' ? speed : -speed, 0] : [0, speed];
    settle(clip, 6, speed, dir, vx, vz);
    const covers = ch.covers(clip);
    round(clip, STRIDES, GAITS[clip].time / paceOf(clip, speed, covers), (dt) => step(dt, vx, vz), { covers });
  }
  // (Where each has his left foot forward is only known once it's been made ready: see armswing.ts.)
  for (const [clip, m] of moves) if (isGait(clip)) Object.assign(m, { time: GAITS[clip].time, lead: (STRIDE[clip] ?? 0) / (Math.PI * 2) });

  for (const blow of [...way.blows.flat(), ...REELS, CAUGHT] as Blow[]) {
    const clip = typeof blow === 'string' ? blow : blow.clip;
    if (moves.has(clip)) continue;
    settle(idle);
    let time: number;
    let when: number[];
    let more: Partial<Move>;
    if (typeof blow === 'string') {
      const c = CUTS[blow];
      const lasts = (c.off ?? c.line[c.line.length - 1][0]) + (c.ease ?? LETTING_GO);
      const struck = clip === CAUGHT || clip.startsWith('foe.reel');
      const hit = struck ? 0 : WINDS;
      ch.cut(blow, struck ? undefined : WINDS, 1, !struck);
      if (struck) ch.jolt(clip === CAUGHT ? -0.6 : -1.1, clip === CAUGHT ? 0 : clip === REELS[1] ? 0.6 : -0.6);
      time = hit + lasts - (struck ? 0 : c.hit);
      const held = struck ? 0 : WINDS - (c.hit - cocked(c));
      const off = (c.off ?? lasts) + time - lasts;
      // (Drawn back; then, close together, all of its coming down and a little past it; and then what's left.)
      when = struck ? [0, 0.03, 0.06, 0.1, 0.15, 0.2, 0.26, 0.34, 0.42, 0.5] : [0, 0.15, 0.3, 0.5, 0.75].map((k) => k * held);
      for (let t = held; !struck && t < hit + 0.07; t += 0.026) when.push(t);
      const last = when[when.length - 1];
      for (let i = 1; i <= 6 && !struck; i++) when.push(last + ((time - last) * i) / 6);
      more = { hit, hitAt: struck ? 0 : c.hit / lasts, held, off };
    } else {
      time = ch.strike(clip, WINDS, blow.at, true);
      if (!time) continue;
      when = BLOW.map((u) => (u < 0.5 ? u * 2 * WINDS : WINDS + (u - 0.5) * 2 * (time - WINDS)));
      more = { hit: WINDS, hitAt: blow.at, off: WINDS + 0.3 };
    }
    const at = count;
    when.forEach((t, i) => {
      step(i ? t - when[i - 1] : 0.001);
      note();
    });
    add(clip, at, { time, when: Float32Array.from(when), ...more });
  }
  // (All the rest of how he goes over is in how he's set: as far as the clips know he's standing.)
  const falls = (name: string, n: number, time: number, at: (k: number) => Fallen) => {
    settle(idle);
    ch.whole('Idle', 1, true);
    once(name, n, time, (k) => {
      const f = at(k);
      set(f.tilt, f.turn, f.up, f.along);
      ch.raised = f.up;
      ch.stance = f.stance;
    });
  };
  for (const way of ['back', 'crumple', 'spun'] as const) falls(DOES[way], 20, FALLS, (k) => falling(way, k * FALLS, ch.acted));
  falls(DOES.rise, 14, RISES, (k) => rising(k, ch.acted));
  settle(idle);
  ch.whole('Lie_Idle', 1, true);
  still('Lie_Idle');
  ch.whole('Lie_StandUp', RISES, true);
  once('Lie_StandUp', 12, RISES);
  for (const lies of ['Blocking', 'Sit_Floor_Idle', 'Death_A']) {
    settle(idle);
    ch.whole(lies, 0.3, true);
    still(lies);
  }
  settle(idle);
  ch.gesture('Cheer', CHEERS);
  once('Cheer', 14, CHEERS);
  for (const [name, ahead, left] of [[DOES.ahead, 1, 0], [DOES.away, -1, 0], [DOES.left, 0, 1], [DOES.right, 0, -1]] as const) {
    settle(idle);
    once(name, 7, HOP, (k) => {
      set(0, 0, HOPS * Math.sin(Math.PI * k));
      ch.dash = lunging(ahead, left, k);
    });
  }
  settle(idle);
  once(DOES.roll, 20, ROLL_TIME, (k) => {
    const { turn, up, ahead } = tumbling(k);
    set(turn, 0, up, ahead);
    ch.stance = rolling(k);
  });
  settle(idle);
  ch.stance = kneeling(1);
  still(DOES.kneel);
  {
    let t = 0;
    const time = (Math.PI * 2) / 1.3;
    const go = (dt: number) => {
      ch.stance = tending(1, (t += dt));
      step(dt);
    };
    for (let i = 0; i < 5; i++) go(0.08);
    round(DOES.tend, 14, time, go, { from: 0 });
  }
  ch.stance = null;
  rows = rows.slice(0, count * wide);
  return { moves, rows, bones: joints.length, count, picture: pictured(rows, joints.length, count), reach: ch.reach };
}

/** Which two rows he's between, `t` into a move (seconds; or, going round, how many times round: 1 is once), and how far from the one to the
    other: written to `out`. */
export function rowAt(m: Move, t: number, out: { a: number; b: number; k: number }) {
  let f: number;
  if (m.loop) {
    const u = t - m.from;
    f = (u - Math.floor(u)) * m.n;
  } else if (m.when) {
    const { when } = m;
    let i = 0;
    while (i < m.n - 2 && t >= when[i + 1]) i++;
    f = i + Math.min(1, Math.max(0, (t - when[i]) / (when[i + 1] - when[i])));
  } else f = Math.min(1, Math.max(0, t / m.time)) * (m.n - 1);
  const a = Math.min(m.n - 1, Math.floor(f));
  out.a = m.at + a;
  out.b = m.at + (a + 1 < m.n ? a + 1 : m.loop ? 0 : a);
  out.k = f - a;
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------
// And drawn.

const CARRIED = /* glsl */ `
attribute vec4 aWho, aMuch;
attribute vec3 aMove;
varying float vStruck;
uniform highp sampler2D uDrill;
vec4 dX = vec4( 0.0 ), dY = vec4( 0.0 ), dZ = vec4( 0.0 );
void carry( float who, float much ) {
	if ( much <= 0.0 ) return;
	int c = int( who + 0.5 ) * 3;
	int r = int( aMove.x + 0.5 );
	float k = much * ( 1.0 - aMove.z );
	dX += k * texelFetch( uDrill, ivec2( c, r ), 0 );
	dY += k * texelFetch( uDrill, ivec2( c + 1, r ), 0 );
	dZ += k * texelFetch( uDrill, ivec2( c + 2, r ), 0 );
	if ( aMove.z <= 0.0 ) return;
	r = int( aMove.y + 0.5 );
	k = much * aMove.z;
	dX += k * texelFetch( uDrill, ivec2( c, r ), 0 );
	dY += k * texelFetch( uDrill, ivec2( c + 1, r ), 0 );
	dZ += k * texelFetch( uDrill, ivec2( c + 2, r ), 0 );
}
void main() {
	carry( aWho.x, aMuch.x );
	carry( aWho.y, aMuch.y );
	carry( aWho.z, aMuch.z );
	carry( aWho.w, aMuch.w );
	vStruck = fract( aMove.y ) * 2.0;`;

/** How a soldier who's been struck lights up, from no light (0) to all of it: told by what's over from the number of his second row, which is
    a whole one and is rounded to one (see above). So there's nothing more to send for it than there ever was. */
export const lit = (row: number, k: number) => (k > 0 ? row + 0.45 * Math.min(1, k) : row);

type Shader = { uniforms: Record<string, { value: unknown }>; vertexShader: string; fragmentShader: string };
/** A paint made over for an army: the same one, on somebody who's wherever his row of the picture has him. (`position` is left as it is, at
    rest: what the paint does by where it is on him mustn't crawl about as he moves.) */
export function drilled(mat: THREE.Material, picture: THREE.DataTexture) {
  const own = mat.onBeforeCompile;
  const key = mat.customProgramCacheKey();
  mat.onBeforeCompile = (shader, renderer) => {
    own.call(mat, shader, renderer);
    const s = shader as unknown as Shader;
    s.uniforms.uDrill = { value: picture };
    s.vertexShader = s.vertexShader
      .replace('void main() {', CARRIED)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3( dot( dX.xyz, normal ), dot( dY.xyz, normal ), dot( dZ.xyz, normal ) );')
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3( dot( dX, vec4( position, 1.0 ) ), dot( dY, vec4( position, 1.0 ) ), dot( dZ, vec4( position, 1.0 ) ) );');
    // (Which of the four faces is his is sent along with how far he is from the one row to the other, which is never more than one.)
    if (mat.userData.face) s.vertexShader = s.vertexShader.replaceAll('aMove.z', 'fract( aMove.z )').replace('float face = uFace;', 'float face = floor( aMove.z );');
    // (As the near ones are, in scene.ts.)
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', 'varying float vStruck;\nvoid main() {')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance = mix( totalEmissiveRadiance, vec3( 0.85 ), vStruck );');
  };
  mat.customProgramCacheKey = () => `${key}-drilled`;
}
