/* The four great summons modelled whole (made with Meshy, then cleaned in Blender: see assets/models/CREDITS.md): the
   stone colossus, the storm's drake, the archer of light and the phoenix. Each loads in the background; until it has, the
   prop draws its simple shape as before. Each is animated here: the archer by its own skeleton, the phoenix by bending
   its wings, the drake by laying its whole body along the line the spell gives it, the colossus by leaning. */
import * as THREE from 'three';
import { colossusBend } from './colossus';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { modelNow, ModelName } from './models';

/** A model's one mesh, its geometry baked into place (a copy), and its texture. */
function solid(name: ModelName): { geo: THREE.BufferGeometry; map: THREE.Texture | null } | null {
  const gltf = modelNow(name);
  if (!gltf) return null;
  gltf.scene.updateMatrixWorld(true);
  let src: THREE.Mesh | null = null;
  gltf.scene.traverse((o) => {
    if (!src && (o as THREE.Mesh).isMesh) src = o as THREE.Mesh;
  });
  if (!src) return null;
  const m = src as THREE.Mesh;
  const geo = m.geometry.clone().applyMatrix4(m.matrixWorld);
  const map = (m.material as THREE.MeshStandardMaterial).map ?? null;
  return { geo, map };
}

const skin = (map: THREE.Texture | null) => new THREE.MeshLambertMaterial({ map, color: '#ffffff', emissive: '#000000', transparent: true });
/** Lit partly from within by its own colours: the spell's coloured lights (red, blue) shouldn't drown what it looks like. */
const selfLit = (map: THREE.Texture | null) => {
  const m = skin(map);
  m.emissiveMap = map;
  m.emissive.set('#ffffff').multiplyScalar(0.45);
  return m;
};

// ---------------------------------------------------------------------------------------------------------------------
// The colossus: one unit tall, its feet at 0, facing +z.

/** Where the colossus's two eyes are on the model (one unit tall, facing +z; the other at -x). */
export const COLOSSUS_EYE = { x: 0.0233, y: 0.914, z: 0.172 };

export interface Colossus {
  /** One unit tall, its feet at 0, facing +z. */
  obj: THREE.Object3D;
  mat: THREE.MeshLambertMaterial;
  /** The front of its face, as rigged (where its eye burns). */
  face: THREE.Object3D | null;
  /** Bent at the waist and knees by `b` (see colossus.ts). Say it before `reach`. */
  bend(b: number): void;
  /** Its hands toward these two points in the world, each by its own weight (0 at rest, 1 there). */
  reach(left: THREE.Vector3, right: THREE.Vector3, wl: number, wr: number): void;
}

export function makeColossus(): Colossus | null {
  const gltf = modelNow('mColossus');
  if (!gltf) return null;
  const model = cloneSkinned(gltf.scene);
  let map: THREE.Texture | null = null;
  model.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) map = map ?? (m.material as THREE.MeshStandardMaterial).map ?? null;
  });
  const mat = selfLit(map);
  model.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    // (The rigging service leaves a little ball of its own in the file.)
    if (/ico/i.test(m.name)) m.visible = false;
    m.material = mat;
    m.frustumCulled = false;
  });
  const bones: Record<string, THREE.Bone> = {};
  model.traverse((o) => {
    if ((o as THREE.Bone).isBone) bones[o.name] = o as THREE.Bone;
  });
  model.updateMatrixWorld(true);
  const box = new THREE.Box3();
  model.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && m.visible) box.expandByObject(m);
  });
  const tall = box.max.y - box.min.y;
  const obj = new THREE.Group();
  model.scale.setScalar(1 / tall);
  model.position.set(-(box.min.x + box.max.x) / (2 * tall), -box.min.y / tall, -(box.min.z + box.max.z) / (2 * tall));
  obj.add(model);
  const arms = (['Left', 'Right'] as const).map((side) => ({ up: bones[side + 'Arm'], fore: bones[side + 'ForeArm'], hand: bones[side + 'Hand'], side: side === 'Left' ? 1 : -1 }));
  const rest = new Map<THREE.Bone, THREE.Quaternion>();
  for (const a of arms) for (const b of [a.up, a.fore]) if (b) rest.set(b, b.quaternion.clone());
  const qa = new THREE.Quaternion();
  const qw = new THREE.Quaternion();
  const qp = new THREE.Quaternion();
  const S = new THREE.Vector3();
  const E = new THREE.Vector3();
  const H = new THREE.Vector3();
  const u = new THREE.Vector3();
  const b = new THREE.Vector3();
  const d1 = new THREE.Vector3();
  const d2 = new THREE.Vector3();
  const out = new THREE.Vector3();
  const want = new THREE.Vector3();
  /** Turn `bone` so its child lies along `dir` (in the world). */
  const aim = (bone: THREE.Bone, child: THREE.Object3D, dir: THREE.Vector3) => {
    bone.updateWorldMatrix(true, true);
    bone.getWorldPosition(d1);
    child.getWorldPosition(d2);
    qa.setFromUnitVectors(d2.sub(d1).normalize(), dir.normalize());
    bone.getWorldQuaternion(qw).premultiply(qa);
    bone.parent!.getWorldQuaternion(qp);
    bone.quaternion.copy(qp.invert().multiply(qw));
  };
  // The bend: its trunk turned joint by joint, its feet kept where they stand by its knees.
  const trunk = (['Hips', 'Spine02', 'Spine01', 'Spine', 'neck'] as const).map((n) => bones[n]);
  const legs = (['Left', 'Right'] as const).map((s) => ({ up: bones[s + 'UpLeg'], fore: bones[s + 'Leg'], hand: bones[s + 'Foot'], at: new THREE.Vector3(), flat: new THREE.Quaternion() }));
  obj.updateMatrixWorld(true);
  for (const l of legs) {
    l.hand?.getWorldPosition(l.at);
    l.hand?.getWorldQuaternion(l.flat);
  }
  const stood = [...trunk, ...legs.flatMap((l) => [l.up, l.fore, l.hand])].filter(Boolean).map((bone) => ({ bone, q: bone.quaternion.clone(), p: bone.position.clone() }));
  /** Turn a bone about the figure's own left-to-right line (+: forward). */
  const nod = (bone: THREE.Bone | undefined, angle: number) => {
    if (!bone) return;
    bone.updateWorldMatrix(true, false);
    qa.setFromAxisAngle(out.set(1, 0, 0).transformDirection(obj.matrixWorld), angle);
    bone.getWorldQuaternion(qw).premultiply(qa);
    bone.parent!.getWorldQuaternion(qp);
    bone.quaternion.copy(qp.invert().multiply(qw));
  };
  let bent = 0;
  return {
    obj,
    mat,
    face: bones.headfront ?? bones.Head ?? null,
    bend(k) {
      if (k === 0 && bent === 0) return;
      bent = k;
      for (const s of stood) {
        s.bone.quaternion.copy(s.q);
        s.bone.position.copy(s.p);
      }
      if (k === 0) return;
      const to = colossusBend(k);
      obj.updateWorldMatrix(true, true);
      const hips = trunk[0];
      if (hips) {
        obj.worldToLocal(hips.getWorldPosition(H));
        H.y += to.y;
        H.z += to.z;
        hips.position.copy(hips.parent!.worldToLocal(obj.localToWorld(H)));
      }
      nod(trunk[0], to.hips);
      for (let i = 1; i < 4; i++) nod(trunk[i], to.back);
      nod(trunk[4], to.neck);
      for (const l of legs) {
        if (!l.up || !l.fore || !l.hand) continue;
        l.up.updateWorldMatrix(true, true);
        l.up.getWorldPosition(S);
        l.fore.getWorldPosition(E);
        l.hand.getWorldPosition(H);
        const L1 = S.distanceTo(E);
        const L2 = E.distanceTo(H);
        obj.localToWorld(want.copy(l.at));
        u.subVectors(want, S);
        const d = Math.min(0.995 * (L1 + L2), u.length());
        u.normalize();
        // (The knee forward.)
        b.set(0, 0, 1).transformDirection(obj.matrixWorld);
        b.addScaledVector(u, -b.dot(u)).normalize();
        const along = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
        E.copy(S).addScaledVector(u, along).addScaledVector(b, Math.sqrt(Math.max(0, L1 * L1 - along * along)));
        H.copy(S).addScaledVector(u, d);
        aim(l.up, l.fore, want.subVectors(E, S));
        aim(l.fore, l.hand, want.subVectors(H, E));
        // (The foot flat, as it stood.)
        l.fore.updateWorldMatrix(true, false);
        obj.getWorldQuaternion(qw).multiply(l.flat);
        l.hand.quaternion.copy(l.fore.getWorldQuaternion(qp).invert().multiply(qw));
      }
    },
    reach(left, right, wl, wr) {
      for (const [bone, q] of rest) bone.quaternion.copy(q);
      arms.forEach((a, i) => {
        const w = i === 0 ? wl : wr;
        if (w <= 0.001 || !a.up || !a.fore || !a.hand) return;
        obj.updateWorldMatrix(true, true);
        a.up.getWorldPosition(S);
        a.fore.getWorldPosition(E);
        a.hand.getWorldPosition(H);
        const L1 = S.distanceTo(E);
        const L2 = E.distanceTo(H);
        const T = i === 0 ? left : right;
        u.subVectors(T, S);
        const d = Math.max(0.2 * (L1 + L2), Math.min(0.98 * (L1 + L2), u.length()));
        u.normalize();
        // The elbow: bent out to the side and down, as far as the arm's two lengths make it.
        out.set(a.side, 0, 0).transformDirection(obj.matrixWorld);
        b.set(0, -1, 0).addScaledVector(out, 0.8);
        b.addScaledVector(u, -b.dot(u)).normalize();
        const along = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
        const h = Math.sqrt(Math.max(0, L1 * L1 - along * along));
        E.copy(S).addScaledVector(u, along).addScaledVector(b, h);
        const restUp = rest.get(a.up)!;
        const restFore = rest.get(a.fore)!;
        aim(a.up, a.fore, want.subVectors(E, S));
        a.up.quaternion.copy(restUp.clone().slerp(a.up.quaternion, w));
        a.up.updateWorldMatrix(true, true);
        a.fore.getWorldPosition(E);
        H.copy(S).addScaledVector(u, d);
        aim(a.fore, a.hand, want.subVectors(H, E));
        a.fore.quaternion.copy(restFore.clone().slerp(a.fore.quaternion, w));
      });
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// The archer: its own skeleton, posed by hand (stand, draw, loose, raise).

const AIMS: Record<string, string> = { RightArm: 'RightForeArm', RightForeArm: 'RightHand', LeftArm: 'LeftForeArm', LeftForeArm: 'LeftHand' };
type Dirs = Partial<Record<keyof typeof AIMS | string, [number, number, number]>>;
/** Which way each bone points in each pose (its own forward +z; the bow in its right hand, held out to the left of us). */
const POSES: (Dirs | null)[] = [
  null,
  { RightArm: [-0.25, 0.08, 1], RightForeArm: [-0.1, 0.1, 1], LeftArm: [0.5, 0.1, -0.5], LeftForeArm: [-0.6, 0.05, 0.75] },
  { RightArm: [-0.25, 0.08, 1], RightForeArm: [-0.1, 0.1, 1], LeftArm: [0.8, 0.2, -0.55], LeftForeArm: [0.3, 0.2, -0.9] },
  { LeftArm: [0.25, 1, 0.2], LeftForeArm: [0.1, 1, 0.15] },
];

export interface Archer {
  obj: THREE.Object3D;
  mat: THREE.MeshLambertMaterial;
  /** Height as modelled. */
  tall: number;
  head: THREE.Object3D | null;
  /** The front of its face (under the hood), as rigged. */
  face: THREE.Object3D | null;
  /** Ease toward pose `h` (dt: seconds since the last frame; 0 to snap). */
  pose(h: number, dt: number): void;
}

export function makeArcher(): Archer | null {
  const gltf = modelNow('mSpiritarcher');
  if (!gltf) return null;
  const root = cloneSkinned(gltf.scene);
  let map: THREE.Texture | null = null;
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) map = map ?? (m.material as THREE.MeshStandardMaterial).map ?? null;
  });
  const mat = skin(map);
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      m.material = mat;
      m.frustumCulled = false;
      m.castShadow = m.receiveShadow = false;
    }
  });
  const bones: Record<string, THREE.Bone> = {};
  root.traverse((o) => {
    if ((o as THREE.Bone).isBone) bones[o.name] = o as THREE.Bone;
  });
  const box = new THREE.Box3().setFromObject(root);
  const tall = box.max.y - box.min.y;
  const rest = new Map<THREE.Bone, THREE.Quaternion>();
  for (const b of Object.values(bones)) rest.set(b, b.quaternion.clone());
  // Each pose worked out once, here (the model stood still, unturned): the local turn of each bone it moves.
  const qa = new THREE.Quaternion();
  const qw = new THREE.Quaternion();
  const qp = new THREE.Quaternion();
  const va = new THREE.Vector3();
  const vb = new THREE.Vector3();
  const aim = (bone: THREE.Bone, child: THREE.Object3D, dir: THREE.Vector3) => {
    bone.updateWorldMatrix(true, true);
    bone.getWorldPosition(va);
    child.getWorldPosition(vb);
    qa.setFromUnitVectors(vb.sub(va).normalize(), dir);
    bone.getWorldQuaternion(qw).premultiply(qa);
    bone.parent!.getWorldQuaternion(qp);
    bone.quaternion.copy(qp.invert().multiply(qw));
    bone.updateWorldMatrix(false, true);
  };
  const bow = root.getObjectByName('Bow');
  const bowRest = new THREE.Quaternion();
  root.updateMatrixWorld(true);
  bow?.getWorldQuaternion(bowRest);
  const moved = Object.keys(AIMS).concat('RightHand').filter((n) => bones[n]);
  const targets = POSES.map((p) => {
    for (const [b, q] of rest) b.quaternion.copy(q);
    root.updateMatrixWorld(true);
    if (p)
      for (const n of Object.keys(AIMS)) {
        const d = p[n];
        if (d && bones[n] && bones[AIMS[n]]) aim(bones[n], bones[AIMS[n]], va.set(d[0], d[1], d[2]).normalize().clone());
      }
    // Keep the bow upright in the hand, whatever the arm does (turned as the hand is, it leant over).
    const hand = bones.RightHand;
    if (p && hand && bow) {
      bow.getWorldQuaternion(qw);
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(qw.multiply(bowRest.clone().invert()));
      qa.setFromUnitVectors(up.normalize(), va.set(0, 1, 0.12).normalize());
      hand.getWorldQuaternion(qw).premultiply(qa);
      hand.parent!.getWorldQuaternion(qp);
      hand.quaternion.copy(qp.invert().multiply(qw));
    }
    return moved.map((n) => bones[n].quaternion.clone());
  });
  for (const [b, q] of rest) b.quaternion.copy(q);
  return {
    obj: root,
    mat,
    tall,
    head: bones.Head ?? null,
    face: bones.headfront ?? null,
    pose(h, dt) {
      const want = targets[Math.max(0, Math.min(targets.length - 1, Math.round(h)))] ?? targets[0];
      const k = dt <= 0 ? 1 : 1 - Math.exp(-dt * 14);
      moved.forEach((n, i) => bones[n].quaternion.slerp(want[i], k));
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// The phoenix: flying level along +z, 4 wide; its wings beat by bending them where they leave the body.

export interface Phoenix {
  obj: THREE.Mesh;
  mat: THREE.MeshLambertMaterial;
  /** Where its head is. */
  head: THREE.Vector3;
  /** Points on its wings' edges and its tail (as they are now, after `flap`), for flames to ride. */
  fire: THREE.Vector3[];
  /** Beat its wings: `phase` through the beat (radians), `amp` how deep, `lift` how high they're held, `sweep` how far
      swept back. The beat runs out along each wing, the tips lagging (so the wing bends, not a board on a hinge), the
      body rises and falls against it, and the tail sways. */
  flap(phase: number, amp: number, lift: number, sweep: number): void;
}

const PITCH = 1.0;
const SPAN = 4;
const BODY_HALF = 0.28;

export function makePhoenix(): Phoenix | null {
  const s = solid('mPhoenix');
  if (!s) return null;
  const { geo } = s;
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const c = bb.getCenter(new THREE.Vector3());
  const k = SPAN / (bb.max.x - bb.min.x);
  // As modelled it stands up, its wings spread: tipped forward, so it flies level, head first.
  // (Raised so its back is where a rider stands.)
  geo.translate(-c.x, -c.y, -c.z).scale(k, k, k).rotateX(PITCH).translate(0, 0.28, 0);
  geo.computeBoundingBox();
  const zMin = geo.boundingBox!.min.z;
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const rest = Float32Array.from(pos.array as Float32Array);
  const head = new THREE.Vector3(0, 0, -1e9);
  for (let i = 0; i < pos.count; i++) if (Math.abs(rest[i * 3]) < 0.15 && rest[i * 3 + 2] > head.z) head.set(rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]);
  // Where the flames ride: along each wing's trailing edge out to its tip, and down its tail.
  const picks: number[] = [];
  for (const sg of [-1, 1])
    for (let b = 0; b < 7; b++) {
      const x0 = 0.45 + b * 0.22;
      let best = -1;
      for (let i = 0; i < pos.count; i++) {
        const x = rest[i * 3] * sg;
        if (x > x0 && x < x0 + 0.22 && (best < 0 || rest[i * 3 + 2] < rest[best * 3 + 2])) best = i;
      }
      if (best >= 0) picks.push(best);
    }
  for (let b = 0; b < 6; b++) {
    const z0 = zMin + b * 0.18;
    let best = -1;
    for (let i = 0; i < pos.count; i++) if (rest[i * 3 + 2] > z0 && rest[i * 3 + 2] < z0 + 0.18 && (best < 0 || Math.abs(rest[i * 3]) < Math.abs(rest[best * 3]))) best = i;
    if (best >= 0) picks.push(best);
  }
  const fire = picks.map(() => new THREE.Vector3());
  const mat = skin(s.map);
  // It burns: its own colours lit from within, not a painted bird under the sky's light.
  mat.emissiveMap = s.map;
  const obj = new THREE.Mesh(geo, mat);
  obj.frustumCulled = false;
  return {
    obj,
    mat,
    head,
    fire,
    flap(phase, amp, lift, sweep) {
      const arr = pos.array as Float32Array;
      const bob = -0.06 * Math.sin(phase) * amp;
      for (let i = 0; i < pos.count; i++) {
        const x = rest[i * 3];
        let y = rest[i * 3 + 1] + bob;
        let z = rest[i * 3 + 2];
        const ax = Math.abs(x);
        const w = Math.min(1, Math.max(0, (ax - BODY_HALF) / 0.45));
        let ox = x;
        if (w > 0) {
          const sg = x < 0 ? -1 : 1;
          let lx = ax - BODY_HALF;
          const sa = sweep * w * (0.6 + 0.4 * Math.min(1, lx));
          const nz = lx * Math.sin(sa) + z * Math.cos(sa);
          lx = lx * Math.cos(sa) - z * Math.sin(sa);
          z = nz;
          // (The tips a little behind the shoulders, and bending further: a wave out along the wing.)
          const fa = w * (lift + amp * Math.sin(phase - lx * 0.55)) * (0.75 + 0.25 * Math.min(1.6, lx));
          const ny = y * Math.cos(fa) + lx * Math.sin(fa);
          lx = lx * Math.cos(fa) - y * Math.sin(fa);
          y = ny;
          ox = sg * (BODY_HALF + lx);
        } else if (z < -0.35) {
          // The tail: swaying side to side and lifting, more toward its end.
          const d = -0.35 - z;
          ox = x + 0.12 * d * Math.sin(phase * 0.5 - d * 1.6);
          y += 0.08 * d * Math.sin(phase - d * 2);
        } else if (z > 0.25) y += 0.03 * Math.sin(phase + 0.8); // the head, nodding with the beat
        arr[i * 3] = ox;
        arr[i * 3 + 1] = y;
        arr[i * 3 + 2] = z;
      }
      picks.forEach((p, n) => fire[n].set(arr[p * 3], arr[p * 3 + 1], arr[p * 3 + 2]));
      pos.needsUpdate = true;
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// The storm's drake: every point of it knows where it lies along its spine (0 tail, 1 head) and how far up, aside and
// along from there, in units of its own thickness (worked out in Blender: scripts/meshy-prep.py). Here it's laid
// along any line, its head kept its own size and the rest stretched to fit.

export interface Drake {
  obj: THREE.Mesh;
  mat: THREE.MeshLambertMaterial;
  /** Lay it along `pts` (tail to head), `r` thick, alive at `t`: rolling as it goes, its legs paddling, its fins, tail
   *  and whiskers trailing after it. */
  lay(pts: THREE.Vector3[], r: number, t: number): number;
  /** Points along the crest of its back, tail to head, where it burns. */
  fire: THREE.Vector3[];
}

const DRAKE_FIRE = 13;

/** A serpent laid along a line: the storm's drake (as long, tail to neck, as 40 of its thicknesses),
 *  or the wyrm of water (26). Its head is one hard piece carried on the end of the line, straight on from the neck. */
export function makeDrake(water = false): Drake | null {
  const DRAKE_LEN = water ? 26 : 40;
  const s = solid(water ? 'mWaterwyrm' : 'mStormdrake');
  if (!s) return null;
  const { geo } = s;
  const at = (n: string) => (geo.getAttribute(n) ?? geo.getAttribute(n.toUpperCase())) as THREE.BufferAttribute | undefined;
  const sp = at('_spine');
  const al = at('_along');
  const nr = at('_nrm');
  if (!sp || !al) return null;
  const n = sp.count;
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const nor = geo.attributes.normal as THREE.BufferAttribute;
  const mat = selfLit(s.map);
  mat.fog = false; // (its light carries: not lost in the haze at the top of a leap)
  // (Its fins are a single sheet: seen from behind, they'd show holes.)
  mat.side = THREE.DoubleSide;
  const obj = new THREE.Mesh(geo, mat);
  obj.frustumCulled = false;
  const SEG = 96;
  const P = Array.from({ length: SEG + 1 }, () => new THREE.Vector3());
  const T = Array.from({ length: SEG + 1 }, () => new THREE.Vector3());
  const U = Array.from({ length: SEG + 1 }, () => new THREE.Vector3());
  const S = Array.from({ length: SEG + 1 }, () => new THREE.Vector3());
  const cum = new Float32Array(SEG + 1);
  const up = new THREE.Vector3(0, 1, 0);
  const a = new THREE.Vector3();
  const fire = Array.from({ length: DRAKE_FIRE }, () => new THREE.Vector3());
  return {
    obj,
    mat,
    fire,
    lay(pts, r0, t) {
      // The line, resampled evenly along its length, with a frame at each point: along it, up (as near the sky's as it
      // can be), and aside.
      const m = pts.length - 1;
      const len = new Float32Array(m + 1);
      for (let i = 1; i <= m; i++) len[i] = len[i - 1] + pts[i].distanceTo(pts[i - 1]);
      const L = len[m] || 1;
      // (Thinner, if the line is shorter than it: squeezed to fit, it had bunched into a lump with a huge head.)
      const r = Math.min(r0, L / (DRAKE_LEN * 0.85));
      let j = 0;
      for (let i = 0; i <= SEG; i++) {
        const d = (i / SEG) * L;
        while (j < m - 1 && len[j + 1] < d) j++;
        const f = (d - len[j]) / (len[j + 1] - len[j] || 1);
        P[i].lerpVectors(pts[j], pts[j + 1], f);
        cum[i] = d;
      }
      for (let i = 0; i <= SEG; i++) {
        T[i].subVectors(P[Math.min(SEG, i + 1)], P[Math.max(0, i - 1)]).normalize();
        // (Its back is carried along from the piece before, drawn gently toward the sky: taken from the sky alone, it
        // spun round wherever the body stood on end, and wrung it like a cloth.)
        if (i) U[i].copy(U[i - 1]).addScaledVector(up, 0.1);
        // (Standing on end at the start: its back away from where it's going, so it comes up on top as it arches over.)
        else U[i].set(pts[0].x - pts[m].x, 0, pts[0].z - pts[m].z).normalize().multiplyScalar(T[i].y).add(up);
        U[i].addScaledVector(T[i], -U[i].dot(T[i]));
        if (U[i].lengthSq() < 1e-3) U[i].set(1, 0, 0).addScaledVector(T[i], -T[i].x);
        U[i].normalize();
        S[i].crossVectors(T[i], U[i]);
      }
      // (Rolling a little from side to side, the roll running back along it.)
      for (let i = 0; i <= SEG; i++) {
        const roll = 0.3 * Math.sin((i / SEG) * 8 - t * 2.8);
        a.copy(U[i]).multiplyScalar(Math.cos(roll)).addScaledVector(S[i], Math.sin(roll));
        S[i].multiplyScalar(Math.cos(roll)).addScaledVector(U[i], -Math.sin(roll));
        U[i].copy(a);
      }
      for (let i = 0; i < fire.length; i++) {
        const j = Math.round((0.05 + 0.95 * (i / (fire.length - 1))) * SEG);
        fire[i].copy(P[j]).addScaledVector(U[j], r * 0.9);
      }
      const p = pos.array as Float32Array;
      const q = nor.array as Float32Array;
      for (let v = 0; v < n; v++) {
        const x = Math.max(0, Math.min(SEG - 1e-4, sp.getX(v) * SEG));
        const i = Math.floor(x);
        const f = x - i;
        const s01 = sp.getX(v);
        let uu = sp.getY(v);
        let ss = sp.getZ(v);
        let tt = al.getX(v);
        if (s01 > 0.999) {
          // The head's whiskers and frills, trailing.
          const w = Math.abs(ss) - 1.5;
          if (w > 0) uu += 0.22 * Math.min(2, w) * Math.sin(t * 4.2 - w * 1.3);
        } else {
          // Its legs, paddling (the two of a pair by turns); its crest, rippling; its tail, sweeping.
          if (uu < -1.2) tt += 0.45 * Math.min(2, -1.2 - uu) * Math.sin(t * 3.4 + s01 * 9 + (ss > 0 ? Math.PI : 0));
          else if (uu > 1.2) ss += 0.3 * Math.min(2, uu - 1.2) * Math.sin(t * 5 + s01 * 26);
          if (s01 < 0.16) ss += (0.16 - s01) * 9 * Math.sin(t * 3 + s01 * 12);
        }
        uu *= r;
        ss *= r;
        tt *= r;
        a.lerpVectors(P[i], P[i + 1], f);
        const tx = T[i].x + (T[i + 1].x - T[i].x) * f;
        const ty = T[i].y + (T[i + 1].y - T[i].y) * f;
        const tz = T[i].z + (T[i + 1].z - T[i].z) * f;
        const ux = U[i].x + (U[i + 1].x - U[i].x) * f;
        const uy = U[i].y + (U[i + 1].y - U[i].y) * f;
        const uz = U[i].z + (U[i + 1].z - U[i].z) * f;
        const sx = S[i].x + (S[i + 1].x - S[i].x) * f;
        const sy = S[i].y + (S[i + 1].y - S[i].y) * f;
        const sz = S[i].z + (S[i + 1].z - S[i].z) * f;
        p[v * 3] = a.x + ux * uu + sx * ss + tx * tt;
        p[v * 3 + 1] = a.y + uy * uu + sy * ss + ty * tt;
        p[v * 3 + 2] = a.z + uz * uu + sz * ss + tz * tt;
        if (nr) {
          const nu = nr.getX(v);
          const ns = nr.getY(v);
          const nt = nr.getZ(v);
          q[v * 3] = ux * nu + sx * ns + tx * nt;
          q[v * 3 + 1] = uy * nu + sy * ns + ty * nt;
          q[v * 3 + 2] = uz * nu + sz * ns + tz * nt;
        }
      }
      pos.needsUpdate = true;
      if (nr) nor.needsUpdate = true;
      return r;
    },
  };
}
