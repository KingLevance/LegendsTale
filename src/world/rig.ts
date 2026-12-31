/* The figures' build, made into the models themselves. The models come chibi (big head, short legs); the game wants
   them taller and leaner. That used to be done by scaling bones as they stood (a thigh drawn out lengthwise and pinched
   across), but a bone's scale carries on into everything hung from it, at whatever angle that is turned: bend the knee
   and the shin, and the foot below it, were sheared flat; raise an arm and the hand and what it held were skewed. Here
   instead, once a model, its rest pose is rebuilt to the new build: each part of the mesh drawn out along its own bone
   and narrowed across it, and the bones set the new lengths apart, every one of them unscaled. The clips only turn the
   bones, so whatever they do, nothing shears. */
import * as THREE from 'three';
import { flat } from './quick';

export interface Build {
  legs: number;
  torso: number;
  head: number;
  width?: number;
}

/** How a bone's part of the mesh is reshaped about its joint: `along` the bone, and `across` it. */
interface Shape {
  along: number;
  across: number;
}

/** By bone (names as the loader gives them, without their dots), and the bone each one's length runs to. */
function shapes(b: Build): Map<string, Shape & { to?: string }> {
  const w = b.width ?? 1;
  // (Arms long enough to hang to the thigh on the longer body, and a touch slimmer; hands and feet as they were.)
  const arm = 1 + (b.torso - 1) * 1.1;
  const limb = (1 + w) / 2;
  const m = new Map<string, Shape & { to?: string }>([
    ['hips', { along: 1, across: w, to: 'spine' }],
    ['spine', { along: b.torso, across: w, to: 'chest' }],
    ['chest', { along: b.torso, across: w, to: 'head' }],
    ['head', { along: b.head, across: b.head }],
  ]);
  for (const s of ['l', 'r']) {
    m.set(`upperleg${s}`, { along: b.legs, across: w, to: `lowerleg${s}` });
    m.set(`lowerleg${s}`, { along: b.legs, across: w, to: `foot${s}` });
    m.set(`upperarm${s}`, { along: arm, across: limb, to: `lowerarm${s}` });
    m.set(`lowerarm${s}`, { along: arm, across: limb, to: `wrist${s}` });
  }
  return m;
}

const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const m1 = new THREE.Matrix4();

/** What the rebuild does to every point tied to the same bones by the same shares, in the mesh's own terms: to where it
    is, and to which way the surface there faces. */
interface Way {
  /** Which bones (four, packed in one number, and which of them it's out past the end of), and how much of it is each one's. */
  to: number;
  a: number;
  b: number;
  c: number;
  d: number;
  point: number[];
  facing: number[];
}
/** (As it was: nothing moved.) */
const ASIDE = new THREE.Matrix4().elements;
function wayOf(ties: number[][], rest: THREE.Matrix4[], carry: (b: THREE.Object3D, past: boolean) => THREE.Matrix4, bones: THREE.Bone[], bind: THREE.Matrix4, unshapeOf: (b: THREE.Object3D) => THREE.Matrix4 | undefined): Pick<Way, 'point' | 'facing'> {
  /** Matrices put together, each by its bone's share. */
  const mix = (of: (k: number, past: boolean) => THREE.Matrix4 | undefined) => {
    const out = new THREE.Matrix4().multiplyScalar(0);
    const sum = out.elements;
    for (let t = 0; t < ties.length; t++) {
      const w = ties[t][1];
      const e = of(ties[t][0], !!ties[t][2])?.elements ?? ASIDE;
      for (let i = 0; i < 16; i++) sum[i] += e[i] * w;
    }
    // (The shares may come to a hair more or less than one.)
    out.elements[15] = 1;
    return out;
  };
  const all = ties.reduce((n, t) => n + t[1], 0) || 1;
  // Where skinning puts such a point at rest, in the world...
  const M = mix((k) => rest[k]);
  for (let i = 0; i < 15; i++) M.elements[i] /= all;
  M.multiply(bind);
  // ...carried by each bone's reshaping, by its share; and back into the mesh's own terms (the same matrix, which stays
  // the same at rest: see below).
  const back = M.clone().invert();
  const point = back.clone().multiply(mix((k, past) => carry(bones[k], past))).multiply(M);
  // (A surface's facing goes by the inverse: drawn out one way, it faces more across it.)
  const turn = new THREE.Matrix3().setFromMatrix4(mix((k) => unshapeOf(bones[k])));
  const facing = new THREE.Matrix3().getNormalMatrix(back).multiply(turn).multiply(new THREE.Matrix3().getNormalMatrix(M));
  return { point: point.elements, facing: facing.elements };
}

/** Rebuild `scene`'s rest pose to this build (once: it changes the scene's own geometry and bones). Returns, by bone,
    how far each one's rest place moved in its parent's terms: clips that set a bone's place (some set the shoulders'
    and the hips' joints) are moved on by as much. */
export function rebuild(scene: THREE.Object3D, build: Build): Map<string, THREE.Vector3> {
  const moved = new Map<string, THREE.Vector3>();
  const table = shapes(build);
  if (build.legs === 1 && build.torso === 1 && build.head === 1 && (build.width ?? 1) === 1) return moved;
  scene.updateMatrixWorld(true);
  // Every bone, parents first, with its joint and its reshaping, both in the world (the scene at rest).
  const bones: THREE.Bone[] = [];
  scene.traverse((o) => {
    if ((o as THREE.Bone).isBone) bones.push(o as THREE.Bone);
  });
  const joint = new Map<THREE.Object3D, THREE.Vector3>();
  for (const b of bones) joint.set(b, new THREE.Vector3().setFromMatrixPosition(b.matrixWorld));
  const reshape = new Map<THREE.Object3D, THREE.Matrix4>();
  for (const b of bones) {
    const sh = table.get(b.name);
    if (!sh) continue;
    // Along the bone, toward the joint it runs to (or upright, for the head, the same every way).
    const to = sh.to ? bones.find((o) => o.name === sh.to) : undefined;
    const d = to ? v1.subVectors(joint.get(to)!, joint.get(b)!).normalize() : v1.set(0, 1, 0);
    // across·I + (along − across)·d dᵀ
    const k = sh.along - sh.across;
    const e = [sh.across + k * d.x * d.x, k * d.x * d.y, k * d.x * d.z, k * d.y * d.x, sh.across + k * d.y * d.y, k * d.y * d.z, k * d.z * d.x, k * d.z * d.y, sh.across + k * d.z * d.z];
    reshape.set(b, new THREE.Matrix4().set(e[0], e[1], e[2], 0, e[3], e[4], e[5], 0, e[6], e[7], e[8], 0, 0, 0, 0, 1));
  }
  const shapeOf = (b: THREE.Object3D) => reshape.get(b);
  const undone = new Map([...reshape].map(([b, m]) => [b, m.clone().invert()]));
  const unshapeOf = (b: THREE.Object3D) => undone.get(b);
  // The new joints: each where its parent's reshaping carries it from the parent's joint.
  const fresh = new Map<THREE.Object3D, THREE.Vector3>();
  for (const b of bones) {
    const p = b.parent;
    if (!p || !fresh.has(p)) {
      fresh.set(b, joint.get(b)!.clone());
      continue;
    }
    const off = v2.subVectors(joint.get(b)!, joint.get(p)!);
    const S = shapeOf(p);
    if (S) off.applyMatrix4(S);
    fresh.set(b, fresh.get(p)!.clone().add(off));
  }
  const place = (b: THREE.Object3D, p: THREE.Vector3) => {
    const S = shapeOf(b);
    v2.subVectors(p, joint.get(b)!);
    if (S) v2.applyMatrix4(S);
    return p.copy(fresh.get(b)!).add(v2);
  };

  /** The same, as a matrix. (Kept: every way of being tied to a bone asks after it. And so is the bone's reshaping undone.) */
  const carried = new Map<THREE.Object3D, THREE.Matrix4>();
  // A heel's partly the shin's, and the heel of a hand's the forearm's: drawn out with them it came down through the ground, by as much
  // as an inch or two of boot. Past its end a bone draws nothing out. It only narrows it, as it does the rest.
  const ends = new Map<THREE.Object3D, { from: THREE.Vector3; way: THREE.Vector3; carry: THREE.Matrix4 }>();
  for (const b of bones) {
    const sh = table.get(b.name);
    const to = sh?.to && /^lower/.test(b.name) ? bones.find((o) => o.name === sh.to) : undefined;
    if (!sh || !to) continue;
    const from = joint.get(to)!;
    const way = new THREE.Vector3().subVectors(from, joint.get(b)!).normalize();
    const { x, y, z } = way;
    const [a, k] = [sh.across, 1 - sh.across];
    const S = new THREE.Matrix4().set(a + k * x * x, k * x * y, k * x * z, 0, k * y * x, a + k * y * y, k * y * z, 0, k * z * x, k * z * y, a + k * z * z, 0, 0, 0, 0, 1);
    ends.set(b, { from, way, carry: new THREE.Matrix4().makeTranslation(fresh.get(to)!).multiply(S).multiply(m1.makeTranslation(v1.copy(from).negate())) });
  }
  const carry = (b: THREE.Object3D, past = false) => {
    const has = past ? ends.get(b)!.carry : carried.get(b);
    if (has) return has;
    const out = new THREE.Matrix4().makeTranslation(fresh.get(b)!);
    const S = shapeOf(b);
    if (S) out.multiply(S);
    carried.set(b, out.multiply(m1.makeTranslation(v1.copy(joint.get(b)!).negate())));
    return out;
  };

  // The meshes: every point where its bones' reshaping carries it, by its weights.
  const skins: THREE.SkinnedMesh[] = [];
  scene.traverse((o) => {
    if ((o as THREE.SkinnedMesh).isSkinnedMesh) skins.push(o as THREE.SkinnedMesh);
  });
  // What each bone's skinning matrix (its place now, by the inverse of its place at binding) is at rest: kept so, by
  // giving each its inverse anew once it has moved.
  const atRest = (sk: THREE.Skeleton, i: number) => new THREE.Matrix4().multiplyMatrices(sk.bones[i].matrixWorld, sk.boneInverses[i]);
  const geos = new Set<THREE.BufferGeometry>();
  for (const mesh of skins) {
    const g = mesh.geometry;
    if (geos.has(g)) continue;
    geos.add(g);
    const sk = mesh.skeleton;
    const rest = sk.bones.map((_, i) => atRest(sk, i));
    // (A model packed small keeps its points as fractions of its own size, and one drawn out past that is cut off there:
    // the black knight's cape had its hem folded up flat. So, in plain numbers.)
    for (const k of ['position', 'normal']) {
      const was = g.attributes[k];
      if (!was || was.array instanceof Float32Array) continue;
      g.setAttribute(k, new THREE.BufferAttribute(flat(was, 3), 3));
    }
    const pos = g.attributes.position as THREE.BufferAttribute;
    const nor = g.attributes.normal as THREE.BufferAttribute | undefined;
    const [si, sw] = [flat(g.attributes.skinIndex, 4), flat(g.attributes.skinWeight, 4, Float64Array)];
    // Points tied alike (all of a hat's, most of a forearm's) are carried alike, so what carries them is worked out once
    // for each way of being tied and used for every point that is. Done point by point, it was half of the time it took
    // to open the game on a phone, with every townsperson's own head of hair to be made up.
    const ways = new Map<number, Way[]>();
    let way: Way | undefined;
    const p = pos.array as Float32Array;
    const ending = sk.bones.map((b) => ends.get(b));
    const binds = rest.map((m) => m.clone().multiply(mesh.bindMatrix));
    /** Whether a point's out past the end of the bone one of its shares is tied to. */
    const past = (bone: number, i: number) => {
      const end = ending[bone]!;
      return v1.fromArray(p, i * 3).applyMatrix4(binds[bone]).sub(end.from).dot(end.way) > 0;
    };
    const n = nor?.array as Float32Array | undefined;
    for (let i = 0; i < pos.count; i++) {
      const at = i * 4;
      const a = sw[at];
      const b = sw[at + 1];
      const c = sw[at + 2];
      const d = sw[at + 3];
      let over = 0;
      for (let k = 0; k < 4; k++) if (sw[at + k] && ending[si[at + k]] && past(si[at + k], i)) over += 1 << k;
      const to = ((((((si[at] << 7) | (b && si[at + 1])) << 7) | (c && si[at + 2])) << 7) | (d && si[at + 3])) + over * 2 ** 28;
      if (!way || way.to !== to || way.a !== a || way.b !== b || way.c !== c || way.d !== d) {
        let like = ways.get(to);
        if (!like) ways.set(to, (like = []));
        way = like.find((w) => w.a === a && w.b === b && w.c === c && w.d === d);
        if (!way) {
          const ties = [0, 1, 2, 3].map((k) => [si[at + k], sw[at + k], (over >> k) & 1]).filter((t) => t[1] !== 0);
          like.push((way = { to, a, b, c, d, ...wayOf(ties, rest, carry, sk.bones, mesh.bindMatrix, unshapeOf) }));
        }
      }
      const e = way.point;
      const o = i * 3;
      let x = p[o];
      let y = p[o + 1];
      let z = p[o + 2];
      p[o] = e[0] * x + e[4] * y + e[8] * z + e[12];
      p[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      p[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      if (!n) continue;
      const f = way.facing;
      x = n[o];
      y = n[o + 1];
      z = n[o + 2];
      const nx = f[0] * x + f[3] * y + f[6] * z;
      const ny = f[1] * x + f[4] * y + f[7] * z;
      const nz = f[2] * x + f[5] * y + f[8] * z;
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      n[o] = nx / l;
      n[o + 1] = ny / l;
      n[o + 2] = nz / l;
    }
    pos.needsUpdate = true;
    if (nor) nor.needsUpdate = true;
    g.computeBoundingSphere();
  }

  // Pieces hung rigidly from a bone (a hat): moved with it, and grown or shrunk with it where it grows the same every
  // way (the head).
  const rigid: { o: THREE.Object3D; at: THREE.Vector3 }[] = [];
  for (const b of bones)
    for (const c of b.children)
      if (!(c as THREE.Bone).isBone && !(c as THREE.SkinnedMesh).isSkinnedMesh) rigid.push({ o: c, at: place(b, new THREE.Vector3().setFromMatrixPosition(c.matrixWorld)) });

  // The bones' new places, parents first, and the skins' inverses to match (so that at rest each skinning matrix is
  // what it was, and the points just written stand where they were reshaped to).
  const kept = new Map<THREE.Skeleton, THREE.Matrix4[]>();
  for (const mesh of skins) if (!kept.has(mesh.skeleton)) kept.set(mesh.skeleton, mesh.skeleton.bones.map((_, i) => atRest(mesh.skeleton, i)));
  for (const b of bones) {
    const was = b.position.clone();
    b.parent!.updateMatrixWorld(true);
    b.position.copy(fresh.get(b)!).applyMatrix4(m1.copy(b.parent!.matrixWorld).invert());
    b.updateMatrixWorld(true);
    if (was.distanceToSquared(b.position) > 1e-12) moved.set(b.name, b.position.clone().sub(was));
  }
  scene.updateMatrixWorld(true);
  for (const [sk, rest] of kept) sk.boneInverses = sk.bones.map((bone, i) => new THREE.Matrix4().copy(bone.matrixWorld).invert().multiply(rest[i]));
  for (const { o, at } of rigid) {
    const b = o.parent!;
    o.position.copy(at).applyMatrix4(m1.copy(b.matrixWorld).invert());
    const sh = table.get(b.name);
    if (sh && sh.along === sh.across) o.scale.multiplyScalar(sh.along);
  }
  scene.updateMatrixWorld(true);
  return moved;
}

/** A leg's thigh, shin and foot. */
export type Leg = [THREE.Object3D, THREE.Object3D, THREE.Object3D];

const a1 = new THREE.Vector3();

/** How far to raise the hips this frame so that the feet are as high as the clips have them. In any one clip they are already;
    half-way from one to another they're not (a knee half as bent as in the one and half as bent as in the other doesn't leave
    the foot half-way between), and the whole figure bobbed into the ground and out as it went from running to standing. `soles`:
    what carries how high each ankle's to be (see `refit` in refit.ts), the left's in x and the right's in y. */
export function legLift(hips: THREE.Object3D, legs: Leg[], soles: THREE.Object3D): number {
  const least = Math.min(soles.position.x, soles.position.y);
  let sum = 0;
  let all = 0;
  legs.forEach(([thigh, shin, foot], i) => {
    const y = a1.copy(foot.position).applyQuaternion(shin.quaternion).add(shin.position).applyQuaternion(thigh.quaternion).add(thigh.position).applyQuaternion(hips.quaternion).y + hips.position.y;
    const want = i ? soles.position.y : soles.position.x;
    // (By whichever's on the ground; by both, if they are.)
    const k = Math.exp((least - want) / (0.12 * shin.position.length()));
    sum += (want - y) * k;
    all += k;
  });
  return sum / all;
}
