/* Every suit's cut for one body: a knight's for a man's, a druid's for a woman's. This cuts it over again for the other, as it's loaded:
   her shoulders, her chest, her waist and hips in the knight's plate, with her own hands, head and face; and his in the druid's robes.
   The two bodies are made alike, corner for corner, so it's known where each place on his goes to on hers, and everything round about
   goes with it (assets/models/twins.glb; made by scripts/twins.py). Cloth, skin, plates and all go through the one change together,
   so what was outside something else still is. */
import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';

/** His that are cut for her too, and hers for him. (Not the Pixie or the Morningstar: they're a fairy's, and nothing else. And the big orcs are only themselves.) */
export const FOR_HER = [
  'suitRanger', 'suitKnight', 'suitDuelist', 'suitWayfarer', 'suitNinja', 'suitCorsair', 'suitHighwayman', 'suitSandblade', 'suitPaladin', 'suitVampire', 'suitBlackIron', 'suitRegalia', 'suitHartKnight',
  'suitForgehand', 'suitToySoldier', 'suitStormSkald', 'suitThunderguard', 'suitBearLord', 'suitCinderhelm', 'suitPaleKing', 'suitWildheart', 'suitThornling', 'suitSkywarden', 'suitStitched', 'suitDread', 'suitKing',
] as const;
export const FOR_HIM = [
  'suitDruid', 'suitCleric', 'suitMagpie', 'suitTidecaller', 'suitThicket', 'suitLorekeeper', 'suitRoseKnight', 'suitGalerunner', 'suitFirstfire', 'suitStarhorn', 'suitHellkin',
  'suitWitch', 'suitStormWitch', 'suitMoondancer', 'suitSeraph',
] as const;
export type TwinName = `${(typeof FOR_HER)[number]}Hers` | `${(typeof FOR_HIM)[number]}His`;
/** A cut-over suit's own first self, and whose body it's been cut for. */
export const TWINS = Object.fromEntries([
  ...FOR_HER.map((of) => [`${of}Hers`, { of, hers: true }]),
  ...FOR_HIM.map((of) => [`${of}His`, { of, hers: false }]),
]) as Record<TwinName, { of: (typeof FOR_HER)[number] | (typeof FOR_HIM)[number]; hers: boolean }>;
export const isTwin = (name: string): name is TwinName => name in TWINS;
/** A suit as it's cut for a woman, or a man: itself, if it's theirs already, or if there's only the one of it. */
export const cutFor = <N extends string>(name: N, hers: boolean): N | TwinName => {
  const other = `${name}${hers ? 'Hers' : 'His'}`;
  return isTwin(other) ? other : name;
};
/** What it was cut from: itself, if it wasn't. (Its paint and its dyes are the same.) */
export const cutFrom = <N extends string>(name: N): N => (isTwin(name) ? (TWINS[name].of as string as N) : name);

/** What they've got over their mouths isn't a mask, in these: it's a beard, and it's his. */
const BEARDED = new Set<string>(['suitForgehand', 'suitStormSkald', 'suitBearLord', 'suitCinderhelm', 'suitWildheart']);

/** Cloth the colour of a skin, that's plainly cloth on him and mightn't be on her (or the other way): where it is in the picture, and what it's dyed with. */
type Dye = [area: [number, number, number, number], dye: [number, number, number]];
const DYED: Partial<Record<string, Dye[]>> = {
  // (A shirt and its tails in a green no skin is, and brown wound round it.)
  suitSandblade: [[[0.55, 2 / 3, 0.793, 0.767], [0.2, 0.46, 0.5]], [[0.793, 2 / 3, 0.8555, 0.767], [0.52, 0.31, 0.22]]],
  // (The bark round its middle, in moss.)
  suitThornling: [[[0.748, 2 / 3, 0.86, 0.7214], [0.42, 0.58, 0.34]]],
  // (The cowl over its shoulders, in slate.)
  suitSkywarden: [[[0.621, 0.7669, 0.7422, 0.8217], [0.42, 0.6, 1]]],
  // (His shirt, where the jerkin's open on it, in navy.)
  suitMagpie: [[[0, 0.8066, 0.1504, 0.8893], [0.3, 0.37, 0.54]]],
  // (...and his under the furs, in moss.)
  suitFirstfire: [[[0, 0.8066, 0.2003, 0.9271], [0.4, 0.5, 0.36]]],
};

/** Stitches on a brow that her fringe comes down over: nothing that's worn on the face is hers from this high up. */
const FRINGED: Partial<Record<string, number>> = { suitStitched: 2.3 };

/** Frocks, that hang on him as a robe does: so many times as long from the waist down, and so much of their width at the hem. */
const STRAIGHTENED: Partial<Record<string, [number, number]>> = { suitWitch: [1.5, 0.74], suitStormWitch: [1.4, 0.74], suitMoondancer: [1, 0.74] };
/** Where his waist is, and how far under it a frock's had all its width taken in. */
const WAIST = 1.4;
const IN = 0.55;

/** Where in the picture a body's own are: its skin and its face; and its mouth, its eyes, its lashes and its brows. (Nobody's clothes are in those.) */
const OWN: [number, number, number, number][] = [[0, 0, 0.5, 2 / 3], [0.75, 5 / 12, 1, 0.5], [0.5, 0.5, 1, 2 / 3]];

/** How far each place in a grid of them moves, and how that changes as you go along, up and out from there. */
interface Change {
  x: Axis;
  y: Axis;
  z: Axis;
  /** Twelve to a place: the move, and how each part of it changes along x, y and z. */
  by: Float32Array;
}
interface Axis {
  at: number[];
  /** Which gap a place is in, by so many steps along. */
  gap: Uint8Array;
  step: number;
}
const FINE = 256;
function axis(at: number[]): Axis {
  const step = (at[at.length - 1] - at[0]) / FINE;
  const gap = new Uint8Array(FINE + 1);
  for (let i = 0, k = 0; i <= FINE; i++) {
    while (k < at.length - 2 && at[k + 1] <= at[0] + i * step) k++;
    gap[i] = k;
  }
  return { at, gap, step };
}

const changes = new WeakMap<THREE.Object3D, Change>();
function* changeOf(way: THREE.Object3D): Generator<void, Change> {
  let c = changes.get(way);
  if (c) return c;
  const told = way.userData as { x: number[]; y: number[]; z: number[]; by: number };
  const raw = (way as THREE.Mesh).geometry.attributes._move.array;
  const k = raw instanceof Int16Array ? told.by / 32767 : told.by;
  const [nx, ny, nz] = [told.x.length, told.y.length, told.z.length];
  const by = new Float32Array(nx * ny * nz * 12);
  for (let i = 0, o = 0; o < by.length; i += 3, o += 12) for (let e = 0; e < 3; e++) by[o + e] = raw[i + e] * k;
  yield;
  const sides = [[told.x, ny * nz * 12, nx], [told.y, nz * 12, ny], [told.z, 12, nz]] as const;
  for (let x = 0, o = 0; x < nx; x++) {
    if (x % 2) yield;
    for (let y = 0; y < ny; y++)
      for (let z = 0; z < nz; z++, o += 12)
        for (let s = 0; s < 3; s++) {
          const [at, far, n] = sides[s];
          const i = s === 0 ? x : s === 1 ? y : z;
          const a = i > 0 ? 1 : 0;
          const b = i < n - 1 ? 1 : 0;
          const long = 1 / (at[i + b] - at[i - a]);
          for (let e = 0; e < 3; e++) by[o + 3 + s * 3 + e] = (by[o + b * far + e] - by[o - a * far + e]) * long;
        }
  }
  c = { x: axis(told.x), y: axis(told.y), z: axis(told.z), by };
  changes.set(way, c);
  return c;
}

const near = new Float32Array(12);
let along = 0;
/** Which gap a place is in, and (in `along`) how far over it. */
function part(a: Axis, v: number): number {
  const { at } = a;
  const last = at.length - 1;
  const u = v <= at[0] ? at[0] : v >= at[last] ? at[last] : v;
  let k = a.gap[Math.floor((u - at[0]) / a.step)];
  if (k < last - 1 && u > at[k + 1]) k++;
  along = (u - at[k]) / (at[k + 1] - at[k]);
  return k;
}
/** The change at a place (on his left side: his right's the same the other way round). */
function changeAt(c: Change, x: number, y: number, z: number) {
  const i = part(c.x, x);
  const fx = along;
  const j = part(c.y, y);
  const fy = along;
  const k = part(c.z, z);
  const fz = along;
  const nz = c.z.at.length * 12;
  const ny = c.y.at.length * nz;
  const o = i * ny + j * nz + k * 12;
  const { by } = c;
  const a = (1 - fx) * (1 - fy) * (1 - fz);
  const b = (1 - fx) * (1 - fy) * fz;
  const d = (1 - fx) * fy * (1 - fz);
  const e = (1 - fx) * fy * fz;
  const f = fx * (1 - fy) * (1 - fz);
  const g = fx * (1 - fy) * fz;
  const h = fx * fy * (1 - fz);
  const l = fx * fy * fz;
  for (let q = o, n = 0; n < 12; q++, n++) near[n] = by[q] * a + by[q + 12] * b + by[q + nz] * d + by[q + nz + 12] * e + by[q + ny] * f + by[q + ny + 12] * g + by[q + ny + nz] * h + by[q + ny + nz + 12] * l;
}

/** So many corners are cut before whoever's waiting is let have a look in. */
const AT_ONCE = 600;
/** All of a piece of it through the change: where its corners are, and which way they face. */
function* recut(g: THREE.BufferGeometry, c: Change) {
  const p = g.attributes.position.array as Float32Array;
  const n = g.attributes.normal.array as Float32Array;
  for (let i = 0; i < p.length; i += 3) {
    if (i % (AT_ONCE * 3) === 0) yield;
    const s = p[i] < 0 ? -1 : 1;
    changeAt(c, p[i] * s, p[i + 1], p[i + 2]);
    p[i] += near[0] * s;
    p[i + 1] += near[1];
    p[i + 2] += near[2];
    // (What's square to it stays square to it. The change is small, so that's as near as makes no matter.)
    const x = n[i] * s;
    const y = n[i + 1];
    const z = n[i + 2];
    const u = x - near[3] * x - near[4] * y - near[5] * z;
    const v = y - near[6] * x - near[7] * y - near[8] * z;
    const w = z - near[9] * x - near[10] * y - near[11] * z;
    const k = 1 / (Math.sqrt(u * u + v * v + w * w) || 1);
    n[i] = u * k * s;
    n[i + 1] = v * k;
    n[i + 2] = w * k;
  }
}

/** A skirt let down and taken in. (Each length of it's hung again on whichever of its joints are beside it now.) */
function straighten(m: THREE.SkinnedMesh, long: number, slim: number) {
  const { position, skinIndex, skinWeight } = m.geometry.attributes;
  const p = position.array as Float32Array;
  const j = skinIndex.array;
  const w = skinWeight.array as Float32Array;
  const spot = new THREE.Vector3();
  // (By joint: which string it's on, and how far down that.)
  const at = m.skeleton.bones.map((b) => (/^tail\d+$/.test(b.name) ? [b.name.slice(4, -1), +b.name.slice(-1), spot.setFromMatrixPosition(b.matrixWorld).y] as const : null));
  const which = new Map(at.map((a, i) => [a ? `${a[0]}${a[1]}` : i, i]));
  const find = (string: string, k: number) => which.get(`${string}${k}`)!;
  for (let i = 0, o = 0; i < p.length; i += 3, o += 4) {
    let share = 0;
    let most = -1;
    for (let e = o; e < o + 4; e++) if (at[j[e]]) {
      share += w[e];
      if (most < 0 || w[e] > w[most]) most = e;
    }
    const down = WAIST - p[i + 1];
    if (share < 0.05 || down <= 0) continue;
    const take = 1 - (1 - slim) * share * Math.min(1, down / IN);
    p[i] *= take;
    p[i + 2] *= take;
    if (long === 1) continue;
    p[i + 1] -= down * (long - 1) * share;
    const string = at[j[most]]![0];
    let k = 0;
    while (k < 2 && p[i + 1] < at[find(string, k + 1)]![2]) k++;
    const [a, b] = [find(string, k), find(string, k + 1)];
    const t = Math.min(1, Math.max(0, (at[a]![2] - p[i + 1]) / (at[a]![2] - at[b]![2])));
    // (What it has of the hips it keeps, as it's that much nearer to them.)
    let hips = -1;
    for (let e = o; e < o + 4; e++) if (!at[j[e]] && w[e] > 0 && (hips < 0 || w[e] > w[hips])) hips = e;
    const keep = hips < 0 ? 0 : 1 - share;
    const on = hips < 0 ? 0 : j[hips];
    j[o] = a;
    j[o + 1] = b;
    j[o + 2] = on;
    j[o + 3] = 0;
    w[o] = (1 - keep) * (1 - t);
    w[o + 1] = (1 - keep) * t;
    w[o + 2] = keep;
    w[o + 3] = 0;
  }
}

/** The picture of his clothes, with her own skin and face in it. */
function repaint(from: THREE.Texture, body: THREE.Texture, dyed: Dye[] = []): THREE.Texture {
  const a = from.image as { data: Uint8Array; width: number; height: number };
  const b = body.image as { data: Uint8Array; width: number; height: number };
  // (As they come off the page: one that isn't the same size, or is the browser's own, is left as it is.)
  if (!a.data || !b.data || a.width !== b.width || a.height !== b.height) return from;
  const data = new Uint8Array(a.data);
  for (const [u0, v0, u1, v1] of OWN)
    for (let y = Math.round(v0 * a.height); y < Math.round(v1 * a.height); y++) {
      const row = y * a.width;
      data.set(b.data.subarray((row + Math.round(u0 * a.width)) * 4, (row + Math.round(u1 * a.width)) * 4), (row + Math.round(u0 * a.width)) * 4);
    }
  for (const [[u0, v0, u1, v1], dye] of dyed) {
    for (let y = Math.round(v0 * a.height); y < Math.round(v1 * a.height); y++)
      for (let x = Math.round(u0 * a.width); x < Math.round(u1 * a.width); x++) for (let e = 0; e < 3; e++) data[(y * a.width + x) * 4 + e] *= dye[e];
  }
  const to = new THREE.DataTexture(data, a.width, a.height, THREE.RGBAFormat);
  to.flipY = from.flipY;
  to.colorSpace = from.colorSpace;
  to.magFilter = from.magFilter;
  to.minFilter = from.minFilter;
  to.generateMipmaps = from.generateMipmaps;
  to.anisotropy = from.anisotropy;
  to.needsUpdate = true;
  return to;
}

/** Every corner round the edge of a neck, where a head's cut off it: on a side that only one of its faces has. */
const necks = new WeakMap<THREE.BufferGeometry, number[]>();
function neckOf(g: THREE.BufferGeometry, under: number): number[] {
  const had = necks.get(g);
  if (had) return had;
  const p = g.attributes.position.array;
  const ids = new Map<string, number>();
  const idOf = (i: number) => {
    const k = `${Math.round(p[i * 3] * 5000)},${Math.round(p[i * 3 + 1] * 5000)},${Math.round(p[i * 3 + 2] * 5000)}`;
    const n = ids.get(k);
    if (n === undefined) ids.set(k, i);
    return n ?? i;
  };
  const sides = new Map<number, number>();
  const ix = g.index!.array;
  for (let t = 0; t < ix.length; t += 3) {
    if (Math.min(p[ix[t] * 3 + 1], p[ix[t + 1] * 3 + 1], p[ix[t + 2] * 3 + 1]) > under) continue;
    const of = [idOf(ix[t]), idOf(ix[t + 1]), idOf(ix[t + 2])];
    for (let e = 0; e < 3; e++) {
      const a = of[e];
      const b = of[(e + 1) % 3];
      const k = a < b ? a * 65536 + b : b * 65536 + a;
      sides.set(k, (sides.get(k) ?? 0) + 1);
    }
  }
  const on = new Set<number>();
  for (const [k, n] of sides) if (n === 1) on.add(Math.floor(k / 65536)).add(k % 65536);
  const all = [...on].filter((i) => p[i * 3 + 1] < under);
  necks.set(g, all);
  return all;
}

/** A suit, cut over for the other body. (What's given's used up: nobody else should have it. `to` is that body, as it comes, and `ways` what's in twins.glb.
    It's done a bit at a time, so that it can be behind the game: see `aside` in models.ts.) */
export function* cutOver(name: TwinName, suit: GLTF, to: GLTF, ways: GLTF): Generator<void, GLTF> {
  const { of, hers } = TWINS[name];
  const change = yield* changeOf(ways.scene.getObjectByName(hers ? 'hers' : 'his')!);
  const pieces: THREE.SkinnedMesh[] = [];
  suit.scene.updateMatrixWorld(true);
  to.scene.updateMatrixWorld(true);
  suit.scene.traverse((o) => (o as THREE.SkinnedMesh).isSkinnedMesh && pieces.push(o as THREE.SkinnedMesh));
  const body = pieces.find((m) => /_Body$/.test(m.name))!;
  const { bones } = body.skeleton;

  // Her joints where his were. (A skirt's go along with the cloth that hangs on them, and so do any that are only the suit's own.)
  const rest = new Map<string, THREE.Object3D>();
  to.scene.traverse((o) => (o as THREE.Bone).isBone && !/^tail/.test(o.name) && rest.set(o.name, o));
  const spot = new THREE.Vector3();
  const only = bones.filter((b) => !rest.has(b.name)).map((b) => {
    spot.setFromMatrixPosition(b.matrixWorld);
    const s = spot.x < 0 ? -1 : 1;
    changeAt(change, spot.x * s, spot.y, spot.z);
    return [b, new THREE.Vector3(spot.x + near[0] * s, spot.y + near[1], spot.z + near[2])] as const;
  });
  for (const b of bones) {
    const at = rest.get(b.name);
    if (!at) continue;
    b.position.copy(at.position);
    b.quaternion.copy(at.quaternion);
  }
  suit.scene.updateMatrixWorld(true);
  for (const [b, at] of only) {
    b.position.copy(b.parent!.worldToLocal(at));
    b.updateMatrixWorld(true);
  }
  suit.scene.updateMatrixWorld(true);
  const lie = bones.map((b) => b.matrixWorld.clone().invert());

  const own = to.scene.getObjectByName('Mannequin_Head') as THREE.SkinnedMesh;
  const neck = own.geometry.attributes.position.array;
  yield;
  const round = neckOf(own.geometry, rest.get('head')!.matrixWorld.elements[13] + 0.06);
  yield;
  const map = (body.material as THREE.MeshStandardMaterial).map!;
  const paint = repaint(map, (own.material as THREE.MeshStandardMaterial).map!, DYED[of]);
  const seen = new Set<THREE.BufferGeometry>();
  for (const m of pieces) {
    m.skeleton.boneInverses = m.skeleton.bones.map((b) => lie[bones.indexOf(b)]);
    const s = m.material as THREE.MeshStandardMaterial;
    if (s.map === map) s.map = paint;
    // His head's off, and his hair and beard; and hers on. (Her hair's put on her as anybody's is: see MADE_WHOLE in characters.ts.)
    if (/_(Hair|Tucked)$/.test(m.name) || (BEARDED.has(of) && /_Mask$/.test(m.name))) {
      m.removeFromParent();
      continue;
    }
    if (/_Head$/.test(m.name)) {
      const g = new THREE.BufferGeometry();
      for (const [k, a] of Object.entries(own.geometry.attributes)) g.setAttribute(k, a);
      g.setIndex(own.geometry.index);
      m.geometry = g;
      continue;
    }
    if (seen.has(m.geometry)) continue;
    seen.add(m.geometry);
    const high = hers && /_Mask$/.test(m.name) ? FRINGED[of] : undefined;
    if (high !== undefined) {
      // (Shut up to a point, and not only left out: her hair keeps clear of whatever's there.)
      const { position: p } = m.geometry.attributes;
      let low = 0;
      while (p.getY(low) >= high) low++;
      for (let i = 0; i < p.count; i++) if (p.getY(i) >= high) p.setXYZ(i, p.getX(low), p.getY(low), p.getZ(low));
    }
    yield* recut(m.geometry, change);
    yield;
    const straight = hers ? undefined : STRAIGHTENED[of];
    if (straight) straighten(m, ...straight);
    // (Her neck meets her head all the way round, to a hair.)
    if (m === body && round.length) {
      const p = m.geometry.attributes.position.array;
      const uv = m.geometry.attributes.uv.array;
      const low = Math.min(...round.map((i) => neck[i * 3 + 1])) - 0.03;
      for (let i = 0, v = 0; i < p.length; i += 3, v += 2) {
        if (p[i + 1] < low || uv[v] > 0.5 || uv[v + 1] > 1 / 3) continue;
        let best = 0.02 * 0.02;
        let to1 = -1;
        for (const k of round) {
          const d = (neck[k * 3] - p[i]) ** 2 + (neck[k * 3 + 1] - p[i + 1]) ** 2 + (neck[k * 3 + 2] - p[i + 2]) ** 2;
          if (d < best) [best, to1] = [d, k];
        }
        if (to1 >= 0) for (let e = 0; e < 3; e++) p[i + e] = neck[to1 * 3 + e];
      }
    }
  }
  return suit;
}
