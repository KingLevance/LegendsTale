/* Three great summons modelled whole (made with Meshy, then cleaned in Blender: see assets/models/CREDITS.md): the stone
   colossus, the storm's drake and the archer of light. (The phoenix is in phoenix.ts.) Each loads in the background; until
   it has, the prop draws its simple shape as before. Each is animated here: the archer by its own skeleton, the drake by
   laying its whole body along the line the spell gives it, the colossus by leaning. */
import * as THREE from 'three';
import { colossusBend } from './colossus';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { modelNow, ModelName } from './models';
import { unpack } from './unpack';

/** A model's one mesh, its geometry baked into place (a copy), and its texture. */
export function solid(name: ModelName): { geo: THREE.BufferGeometry; map: THREE.Texture | null } | null {
  const gltf = modelNow(name);
  if (!gltf) return null;
  gltf.scene.updateMatrixWorld(true);
  let src: THREE.Mesh | null = null;
  gltf.scene.traverse((o) => {
    if (!src && (o as THREE.Mesh).isMesh) src = o as THREE.Mesh;
  });
  if (!src) return null;
  const m = src as THREE.Mesh;
  const geo = unpack(m.geometry.clone()).applyMatrix4(m.matrixWorld);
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
// The archer: its own skeleton, posed by hand to stand, or to draw on someone and loose.

/** The bow, in its own mesh's measure (it stands along y): the string's two ends; where the string crosses the arrow and
    where the arrow rests on the bow, both on a level with the hand (`y` is set from the hand). */
const BOW = { low: new THREE.Vector3(-26.5, 14, 27.5), high: new THREE.Vector3(-26.8, 165, 28.5), string: new THREE.Vector3(-27, 0, 27.4), rest: new THREE.Vector3(-43.5, 0, 42.5) };
/** Its eyes: in the shadow of the hood, on the face itself (its height 1, facing +z). */
const ARCHER_EYES = [new THREE.Vector3(-0.0105, 0.846, 0.088), new THREE.Vector3(0.0205, 0.846, 0.088)];

export interface Archer {
  obj: THREE.Object3D;
  mat: THREE.MeshLambertMaterial;
  /** Height as modelled. */
  tall: number;
  /** Take aim at a point in the world (its place, turn and size already set), by `w` (0 stands, 1 aims): side-on, bow
      arm out, the drawing hand by its chin. `draw`: how far the string is drawn (0 to 1); `loose`: how far the hand
      has sprung back from it, having let go. All that follows is where things are once it has. */
  aim(at: THREE.Vector3, w: number, draw: number, loose: number): void;
  eyes: THREE.Vector3[];
  /** The string's two ends, and the point of it in the drawing hand (the arrow's nock). */
  low: THREE.Vector3;
  high: THREE.Vector3;
  nock: THREE.Vector3;
  /** Where the arrow crosses the bow: from the nock through this is the way it points. */
  rest: THREE.Vector3;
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
  const bow = root.getObjectByName('Bow') as THREE.Mesh | undefined;
  const { Spine02, Spine01, Spine, Head, LeftArm, LeftForeArm, LeftHand, RightArm, RightForeArm, RightHand } = bones;
  if (!bow || !Spine02 || !Spine01 || !Spine || !Head || !LeftArm || !LeftForeArm || !LeftHand || !RightArm || !RightForeArm || !RightHand) return null;
  // Its string is carved straight: taken out, so one that bends to the hand can be drawn in its place.
  const geo = bow.geometry.clone();
  const at = geo.attributes.position;
  const onString = (k: number) => Math.hypot(at.getX(k) - BOW.string.x, at.getZ(k) - BOW.string.z) < 2.4 && at.getY(k) > BOW.low.y && at.getY(k) < BOW.high.y;
  if (geo.index) {
    const was = geo.index.array;
    const kept: number[] = [];
    for (let k = 0; k < was.length; k += 3) if (!(onString(was[k]) && onString(was[k + 1]) && onString(was[k + 2]))) kept.push(was[k], was[k + 1], was[k + 2]);
    geo.setIndex(kept);
    bow.geometry = geo;
  }
  // What's needed of it stood at rest: how each bone lies, the face on the head, the bow in the hand.
  root.updateMatrixWorld(true);
  const moved = [Spine02, Spine01, Spine, Head, LeftArm, LeftForeArm, LeftHand, RightArm, RightForeArm, RightHand];
  const stood = moved.map((b) => b.quaternion.clone());
  const headLies = Head.getWorldQuaternion(new THREE.Quaternion());
  const eyesOnHead = ARCHER_EYES.map((e) => Head.worldToLocal(e.clone().multiplyScalar(tall)));
  const bowInHand = RightHand.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(bow.getWorldQuaternion(new THREE.Quaternion()));
  const wrist = bow.worldToLocal(RightHand.getWorldPosition(new THREE.Vector3()));
  const restL = BOW.rest.clone().setY(wrist.y + 8);
  const stringL = BOW.string.clone().setY(wrist.y + 8);
  const brace = restL.distanceTo(stringL);
  // (How the bow lies in its own measure: across it, up it, and out toward what it's aimed at.)
  const UPY = new THREE.Vector3(0, 1, 0);
  const outL = restL.clone().sub(stringL).normalize();
  const basis = new THREE.Matrix4();
  const bowLies = new THREE.Quaternion().setFromRotationMatrix(basis.makeBasis(new THREE.Vector3().crossVectors(UPY, outL), UPY, outL)).invert();

  const qa = new THREE.Quaternion();
  const qw = new THREE.Quaternion();
  const qp = new THREE.Quaternion();
  const qAim = new THREE.Quaternion();
  const va = new THREE.Vector3();
  const vb = new THREE.Vector3();
  const d = new THREE.Vector3();
  const r = new THREE.Vector3();
  const u = new THREE.Vector3();
  const anchor = new THREE.Vector3();
  const goal = new THREE.Vector3();
  const S = new THREE.Vector3();
  const E = new THREE.Vector3();
  const H = new THREE.Vector3();
  const to = new THREE.Vector3();
  const hint = new THREE.Vector3();
  const setWorld = (bone: THREE.Bone, q: THREE.Quaternion) => {
    bone.parent!.getWorldQuaternion(qp);
    bone.quaternion.copy(qp.invert().multiply(q));
    bone.updateWorldMatrix(false, true);
  };
  const turn = (bone: THREE.Bone, axis: THREE.Vector3, angle: number) => {
    bone.getWorldQuaternion(qw).premultiply(qa.setFromAxisAngle(axis, angle));
    setWorld(bone, qw);
  };
  const point = (bone: THREE.Bone, child: THREE.Object3D, dir: THREE.Vector3) => {
    bone.getWorldPosition(va);
    child.getWorldPosition(vb);
    qa.setFromUnitVectors(vb.sub(va).normalize(), dir.normalize());
    bone.getWorldQuaternion(qw).premultiply(qa);
    setWorld(bone, qw);
  };
  /** Bend an arm so its hand is at `g`, the elbow out toward `h`. */
  const arm = (up: THREE.Bone, fore: THREE.Bone, hand: THREE.Bone, g: THREE.Vector3, h: THREE.Vector3) => {
    up.getWorldPosition(S);
    fore.getWorldPosition(E);
    hand.getWorldPosition(H);
    const L1 = S.distanceTo(E);
    const L2 = E.distanceTo(H);
    to.subVectors(g, S);
    const far = Math.max(1.05 * Math.abs(L1 - L2), Math.min(0.995 * (L1 + L2), to.length()));
    to.normalize();
    h.addScaledVector(to, -h.dot(to)).normalize();
    const along = (L1 * L1 - L2 * L2 + far * far) / (2 * far);
    const off = Math.sqrt(Math.max(0, L1 * L1 - along * along));
    const hx = S.x + to.x * far;
    const hy = S.y + to.y * far;
    const hz = S.z + to.z * far;
    point(up, fore, E.copy(to).multiplyScalar(along).addScaledVector(h, off));
    fore.getWorldPosition(E);
    point(fore, hand, H.set(hx - E.x, hy - E.y, hz - E.z));
  };
  const reachOf = (up: THREE.Bone, fore: THREE.Bone, hand: THREE.Bone) => up.getWorldPosition(S).distanceTo(fore.getWorldPosition(E)) + E.distanceTo(hand.getWorldPosition(H));

  const eyes = [new THREE.Vector3(), new THREE.Vector3()];
  const low = new THREE.Vector3();
  const high = new THREE.Vector3();
  const nock = new THREE.Vector3();
  const rest = new THREE.Vector3();
  return {
    obj: root,
    mat,
    tall,
    eyes,
    low,
    high,
    nock,
    rest,
    aim(target, w, draw, loose) {
      moved.forEach((b, i) => b.quaternion.copy(stood[i]));
      root.updateWorldMatrix(true, true);
      const size = root.scale.x * tall;
      const unit = bow.getWorldScale(va).x;
      let pulled = 0;
      if (w > 0) {
        Head.getWorldPosition(H);
        d.subVectors(target, H).normalize();
        r.set(d.z, 0, -d.x).normalize(); // (its left)
        // Side-on, the bow shoulder toward them, and leaning down into the shot; the head turned to look along it.
        const down = Math.asin(Math.max(-1, Math.min(1, -d.y)));
        for (const b of [Spine02, Spine01, Spine]) {
          turn(b, UPY, 0.9 / 3);
          turn(b, r, (0.4 * down) / 3);
        }
        u.crossVectors(d, r);
        qAim.setFromRotationMatrix(basis.makeBasis(r, u, d));
        setWorld(Head, qw.copy(qAim).multiply(headLies));
        // The hand's anchor: just off the chin, on the bow's side, clear in front of the face. From there the arrow's
        // one straight line: hand, bow, and the one it's meant for.
        Head.getWorldPosition(anchor).addScaledVector(r, -0.05 * size).addScaledVector(u, -0.075 * size).addScaledVector(d, 0.04 * size);
        d.subVectors(target, anchor).normalize();
        r.set(d.z, 0, -d.x).normalize();
        u.crossVectors(d, r);
        qAim.setFromRotationMatrix(basis.makeBasis(r, u, d)).multiply(bowLies);
        // The bow held out as far as that arm goes, square to the line.
        const span = 0.97 * reachOf(RightArm, RightForeArm, RightHand);
        RightArm.getWorldPosition(S);
        to.subVectors(wrist, restL).multiplyScalar(unit).applyQuaternion(qAim);
        let out = 0.36 * size;
        for (let i = 0; i < 16; i++, out -= 0.01 * size) if (goal.copy(anchor).addScaledVector(d, out).add(to).distanceTo(S) <= span) break;
        const full = out - brace * unit;
        pulled = Math.max(0, full * draw);
        arm(RightArm, RightForeArm, RightHand, goal, hint.set(0, -1, 0).addScaledVector(r, -0.7));
        setWorld(RightHand, qw.copy(qAim).multiply(qa.copy(bowInHand).invert()));
        // The other hand's fingers on the string, the elbow back behind it; let go, it springs back past the chin.
        goal.copy(anchor).addScaledVector(d, loose > 0 ? -0.07 * size * loose : full * (1 - draw)).addScaledVector(d, -0.035 * size).addScaledVector(r, 0.02 * size);
        arm(LeftArm, LeftForeArm, LeftHand, goal, hint.copy(d).multiplyScalar(-1).addScaledVector(r, 0.5).addScaledVector(UPY, 0.3));
        if (w < 1) {
          moved.forEach((b, i) => b.quaternion.copy(qa.copy(stood[i]).slerp(b.quaternion, w)));
          root.updateWorldMatrix(false, true);
        }
      }
      bow.updateWorldMatrix(true, false);
      bow.localToWorld(low.copy(BOW.low));
      bow.localToWorld(high.copy(BOW.high));
      bow.localToWorld(rest.copy(restL));
      bow.localToWorld(nock.copy(stringL));
      nock.addScaledVector(va.subVectors(rest, nock).normalize(), -pulled);
      eyes.forEach((e, i) => Head.localToWorld(e.copy(eyesOnHead[i])));
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// The storm's drake: every point of it knows where it lies along its spine (0 tail, 1 head) and how far up, aside and
// along from there, in units of its own thickness (worked out in Blender: scripts/meshy-prep.py, and then
// scripts/straighten-drake.py). Here it's laid along any line, its head kept its own size and the rest stretched to fit.

export interface Drake {
  obj: THREE.Mesh;
  mat: THREE.MeshLambertMaterial;
  /** Lay it along `pts` (tail to head), `r` thick, alive at `t`: rolling as it goes, its legs paddling, its fins, tail
   *  and whiskers trailing after it. */
  /** (`backs`: which way its back is at each of `pts`, if that's known: 97 of them, evenly along it.) */
  lay(pts: THREE.Vector3[], r: number, t: number, backs?: THREE.Vector3[]): number;
  /** Points along the crest of its back, tail to head, where it burns. */
  fire: THREE.Vector3[];
}

const DRAKE_FIRE = 13;

/** A serpent laid along a line: the storm's drake (as long, tail to neck, as 42 of its thicknesses: scripts/straighten-drake.py),
 *  or the wyrm of water (26). Its head is one hard piece carried on the end of the line, straight on from the neck. */
export function makeDrake(water = false): Drake | null {
  const DRAKE_LEN = water ? 26 : 42.16;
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
    lay(pts, r0, t, backs) {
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
        if (backs) U[i].copy(backs[i]);
        U[i].addScaledVector(T[i], -U[i].dot(T[i]));
        if (U[i].lengthSq() < 1e-3) U[i].set(1, 0, 0).addScaledVector(T[i], -T[i].x);
        U[i].normalize();
        S[i].crossVectors(T[i], U[i]);
      }
      // (Rolling a little from side to side, the roll running back along it.)
      for (let i = 0; i <= SEG; i++) {
        const roll = 0.14 * Math.sin((i / SEG) * 8 - t * 2.8);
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
          const w = Math.abs(ss) - (water ? 1.2 : 1.5);
          if (w > 0) uu += 0.22 * Math.min(2, w) * Math.sin(t * 4.2 - w * 1.3);
        } else if (water) {
          // (No legs to it: only the fin down its back ripples, more toward its edge.)
          if (uu > 1) ss += 0.35 * (uu - 1) * Math.sin(t * 4.2 + s01 * 34);
        } else {
          // Its legs, paddling slowly, more toward the claws (the two of a pair by turns); its crest, rippling (but for
          // the mane, which is the skull's).
          const low = -uu - 1.1;
          if (low > 0) tt += 0.4 * ((low * low) / (low + 0.7)) * Math.sin(t * 2.6 + s01 * 9) * Math.max(-1, Math.min(1, ss * 1.6));
          else if (uu > 1.1) ss += 0.16 * (uu - 1.1) * Math.min(1, (1 - s01) * 14) * Math.sin(t * 3.6 + s01 * 30);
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
