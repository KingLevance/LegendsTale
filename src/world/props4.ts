// Props for moves that are choreography first: the stroke a blade leaves behind it (a ribbon that follows the path of
// the swing rather than a card stamped in the air), afterimages of the one moving too fast to follow, the Pyre
// Lion and the Pyre Phoenix. See cutaway.ts for what each kind's numbers mean.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeCharacter } from './characters';
import type { PropKind } from './cutaway';
import { CardSprite } from './fxkit';
import { kingSword } from './gear';
import type { Lent, Look } from './props2';
import { makePhoenix, type Phoenix } from './meshy';
import { modelNow } from './models';
import { likeness, veilMat } from './props3';
import { featherMat, leafGeometry, setFeather, sweptGeometry } from './organic';
import { lookFor5 } from './props5';
import { between, REST, type Stance } from './stance';

const v1 = new THREE.Vector3();
const u = new THREE.Vector3();
const n = new THREE.Vector3();
const w = new THREE.Vector3();
const rd = new THREE.Vector3();
const c1 = new THREE.Color();
const c2 = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0);

export function lookFor4(kind: PropKind, lent: Lent): Look | null {
  if (kind === 'ribbon') return ribbonLook();
  if (kind === 'echo') return echo();
  if (kind === 'kingecho') return echo(true);
  if (kind === 'lion') return lion(lent);
  if (kind === 'phoenix') return phoenix(lent);
  if (kind === 'moon') return moon(lent);
  return lookFor5(kind, lent);
}

// ---------------------------------------------------------------------------------------------------------------------
// The stroke of a blade.

const R_SEGS = 56;
/** Across the stroke, flat in its plane: from its soft inner edge out to its hard outer one (how far in, how bright,
    how white). Then a second, narrower band standing on it, so it has body seen edge on. */
const FLAT: [number, number, number][] = [
  [1, 0, 0],
  [0.62, 0.7, 0],
  [0.2, 1, 1],
  [0, 0.95, 0.35],
];
const EDGE: [number, number, number][] = [
  [-1, 0, 0],
  [0, 0.75, 1],
  [1, 0, 0],
];
const PER = FLAT.length + EDGE.length;

function ribbonLook(): Look {
  const count = (R_SEGS + 1) * PER;
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 4);
  const idx: number[] = [];
  for (let i = 0; i < R_SEGS; i++) {
    const a = i * PER;
    const b = a + PER;
    for (let j = 0; j < FLAT.length - 1; j++) idx.push(a + j, b + j, a + j + 1, a + j + 1, b + j, b + j + 1);
    for (let j = FLAT.length; j < PER - 1; j++) idx.push(a + j, b + j, a + j + 1, a + j + 1, b + j, b + j + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
  geo.setIndex(idx);
  // (Its light, added; and under that its body, laid over the world, so it still reads against a bright sky.)
  const lit = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const bodyMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const body = new THREE.Mesh(geo, bodyMat);
  const glow = new THREE.Mesh(geo, lit);
  body.frustumCulled = glow.frustumCulled = false;
  body.renderOrder = 5;
  glow.renderOrder = 6;
  const g = new THREE.Group();
  g.add(body, glow);
  return {
    obj: g,
    pose(pr) {
      u.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z);
      const R0 = u.length() || 1;
      u.divideScalar(R0);
      n.set(pr.nx, pr.ny, pr.nz);
      n.addScaledVector(u, -n.dot(u));
      if (n.lengthSq() < 1e-4) n.copy(Math.abs(u.y) < 0.9 ? UP : v1.set(1, 0, 0)).addScaledVector(u, -(Math.abs(u.y) < 0.9 ? u.y : u.x));
      n.normalize();
      w.crossVectors(n, u);
      const dir = pr.h < 0 ? -1 : 1;
      const sweep = Math.abs(pr.h);
      c1.set(pr.color);
      c2.set(pr.color).lerp(c1.clone().set('#ffffff'), 0.85);
      let o = 0;
      let q = 0;
      for (let i = 0; i <= R_SEGS; i++) {
        const t = i / R_SEGS;
        const th = sweep * t;
        const ang = -dir * th;
        const R = Math.max(0.05, R0 * (1 + pr.m * th));
        rd.copy(u).multiplyScalar(Math.cos(ang)).addScaledVector(w, Math.sin(ang));
        const cx = pr.x + rd.x * R - n.x * pr.k * th;
        const cy = pr.y + rd.y * R - n.y * pr.k * th;
        const cz = pr.z + rd.z * R - n.z * pr.k * th;
        // (A point at its head, thinning toward the tail, its inner edge ragged like a brush's.)
        const W = pr.r * Math.min(1, t / 0.05 + 0.15) * (1 - 0.7 * t) * (0.82 + 0.18 * Math.sin(t * 33 + pr.x));
        const fade = Math.pow(1 - t, 1.25) * pr.a;
        for (const [inn, a, hot] of FLAT) {
          pos[o++] = cx - rd.x * W * inn;
          pos[o++] = cy - rd.y * W * inn;
          pos[o++] = cz - rd.z * W * inn;
          col[q++] = c1.r + (c2.r - c1.r) * hot;
          col[q++] = c1.g + (c2.g - c1.g) * hot;
          col[q++] = c1.b + (c2.b - c1.b) * hot;
          col[q++] = a * fade;
        }
        for (const [side, a, hot] of EDGE) {
          pos[o++] = cx - rd.x * W * 0.2 + n.x * W * 0.3 * side;
          pos[o++] = cy - rd.y * W * 0.2 + n.y * W * 0.3 * side;
          pos[o++] = cz - rd.z * W * 0.2 + n.z * W * 0.3 * side;
          col[q++] = c1.r + (c2.r - c1.r) * hot;
          col[q++] = c1.g + (c2.g - c1.g) * hot;
          col[q++] = c1.b + (c2.b - c1.b) * hot;
          col[q++] = a * fade;
        }
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
      bodyMat.color.set(pr.color).multiplyScalar(0.55);
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// An afterimage.

/** What the afterimage is caught doing, by the prop's `h`. */
const POSES: ([string, number] | null)[] = [null, ['Unarmed_Melee_Attack_Punch_A', 0.3], ['Unarmed_Melee_Attack_Punch_B', 0.3], ['Unarmed_Melee_Attack_Kick', 0.36], ['2H_Melee_Attack_Spin', 0.4], ['Dodge_Forward', 0.3]];
/** A king's: cuts, a chop, a spin; and his sword held up. */
const KING_POSES: ([string, number] | null)[] = [null, ['1H_Melee_Attack_Slice_Diagonal', 0.5], ['1H_Melee_Attack_Slice_Horizontal', 0.5], ['1H_Melee_Attack_Chop', 0.5], ['2H_Melee_Attack_Spin', 0.5], null, ['Spellcast_Raise', 0.9]];
const FIGURE_TALL = 2.3;
/** The first of them, as tall as a tower: getting up, his sword out before him; it over his head; drawn right back; and
    brought down; and down on one knee, the point of it in the ground. (`m`: 1 to 5, and between.) */
const GIANT: Partial<Stance>[] = [
  { drop: 0.35, lean: 0.35, r: [-0.05, -0.2, 0.85], l: [0.12, -0.28, 0.82], rt: [0, 0.75, 0.6], rf: [-0.55, 0, -0.2], lf: [0.5, 0, 0.3], nod: 0.25 },
  { drop: 0.1, lean: -0.12, r: [-0.14, 0.95, 0.12], l: [0.16, 0.92, 0.14], rt: [0, 1, -0.05], rf: [-0.5, 0, -0.25], lf: [0.5, 0, 0.3], nod: 0.25 },
  { drop: 0.2, lean: -0.32, r: [-0.14, 0.95, -0.02], l: [0.16, 0.92, 0], rt: [0, 0.85, -0.6], rf: [-0.5, 0, -0.35], lf: [0.5, 0, 0.35], nod: 0.35 },
  { drop: 0.6, lean: 0.75, r: [-0.02, -0.3, 0.9], l: [0.04, -0.36, 0.88], rt: [0, -0.18, 1], rf: [-0.6, 0, -0.5], lf: [0.5, 0, 0.55], nod: -0.2 },
  { drop: 0.7, lean: 0.28, r: [0.06, -0.12, 0.8], l: [-0.02, -0.2, 0.8], rt: [0, -1, 0.12], rf: [-0.42, 0, -0.6], lf: [0.4, 0, 0.45], nod: 0.55 },
];

/** The nine kings' sword, once it's been made. */
let SWORD: ReturnType<typeof kingSword> | null = null;

function echo(king = false): Look {
  const g = new THREE.Group();
  const uCol = { value: new THREE.Color('#b06aff') };
  const uA = { value: 1 };
  const veil = veilMat();
  const likes = new Map<THREE.Material, THREE.Material>();
  const ch = makeCharacter('mage', king ? { weapon: 'sword', staff: 'ninecrown', headwear: 'crown' } : { weapon: 'none' });
  if (ch) {
    const meshes: THREE.Mesh[] = [];
    ch.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) meshes.push(m);
      else if ((o as THREE.Points).isPoints || (o as THREE.Sprite).isSprite || (o as THREE.Light).isLight) o.visible = false;
    });
    for (const m of meshes) {
      const was = m.material as THREE.Material;
      if (!likes.has(was)) likes.set(was, likeness(was, uCol, uA));
      m.material = likes.get(was)!;
      m.castShadow = m.receiveShadow = false;
      m.frustumCulled = false;
      m.renderOrder = 4;
      const under = m.clone(false) as THREE.Mesh;
      under.material = veil;
      under.renderOrder = 3;
      under.frustumCulled = false;
      m.parent?.add(under);
    }
    g.add(ch.root);
  }
  let pose = -1;
  let last = -1;
  // (The great one's sword comes to be real: made the first time it's asked for, laid over the ghost of it in his hand.)
  let real: { g: THREE.Group; mats: THREE.MeshPhongMaterial[] } | null = null;
  const steel = (k: number, named: boolean) => {
    if (!real) {
      if (k <= 0) return;
      // (Cut once, and the same for all of them; the paint is each one's own, as they come and go one by one.)
      SWORD ??= kingSword('#fff6d8');
      const paint = new Map<THREE.Material, THREE.MeshPhongMaterial>();
      const solid = SWORD.solid.map((o) => {
        const like = o.material as THREE.MeshPhongMaterial;
        if (!paint.has(like)) paint.set(like, like.clone());
        const m = o.clone();
        m.material = paint.get(like)!;
        return m;
      });
      const mats = [...paint.values()];
      for (const m of mats) Object.assign(m, { transparent: true, fog: false });
      real = { g: new THREE.Group(), mats };
      // (Nine of them at once: only the first has the names to show.)
      real.g.add(...solid);
      if (named) real.g.add(...SWORD.names.map((o) => o.clone()));
      real.g.scale.set(1.12, 1.01, 1.12);
      (ch?.root.getObjectByName('kinghilt') ?? g).add(real.g);
    }
    real.g.visible = k > 0.01;
    for (const m of real.mats) {
      m.opacity = k;
      m.emissive.copy(m.color).lerp(uCol.value, 0.4).multiplyScalar(0.75);
    }
  };
  return {
    obj: g,
    pose(pr, t, _camera, cut) {
      if (!ch) return;
      const dx = pr.tx - pr.x;
      const dz = pr.tz - pr.z;
      const yaw = Math.hypot(dx, dz) > 1e-2 ? Math.atan2(dx, dz) : cut.yaw;
      uCol.value.set(pr.color);
      uA.value = pr.a;
      const fresh = last < 0 || t < last || t - last > 0.25;
      const dt = fresh ? 0 : t - last;
      if (fresh) pose = -1;
      const want = Math.round(pr.h);
      if (want !== pose) {
        pose = want;
        const d = (king ? KING_POSES : POSES)[want];
        if (d) ch.whole(d[0], d[1], true);
        else ch.release();
      }
      if (king) {
        const most = GIANT.length - 1;
        const i = Math.min(most, Math.floor(pr.m - 1));
        ch.stance = pr.m < 1 ? null : between({ ...REST, ...GIANT[i] }, { ...REST, ...GIANT[Math.min(most, i + 1)] }, pr.m - 1 - i);
        steel(pr.m < 1 ? 0 : pr.k, !pr.nx);
      }
      ch.root.position.set(pr.x, pr.y, pr.z);
      ch.root.rotation.y = yaw;
      ch.root.scale.setScalar(pr.r / FIGURE_TALL);
      ch.locomote(0, false);
      ch.update(dt);
      last = t;
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// The Pyre Lion.

const put = (geo: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
  const g = geo.scale(sx, sy, sz).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz))).translate(x, y, z);
  return g.index ? g.toNonIndexed() : g;
};
const ball = (r: number) => new THREE.SphereGeometry(r, 12, 9);
const cone = (r: number, h: number, sides = 6) => new THREE.ConeGeometry(r, h, sides).translate(0, h / 2, 0);

/** Its body, standing 1 tall at the shoulder and looking along +z: a deep chest, a lean belly, haunches, four legs
    planted wide, the forelegs out ahead of it. */
const LION_BODY = mergeGeometries([
  put(ball(0.5), 0, 0.72, 0.38, 0, 0, 0, 1, 1.02, 1.15),
  put(ball(0.4), 0, 0.66, -0.35, 0, 0, 0, 0.9, 0.9, 1.5),
  put(ball(0.42), 0, 0.68, -0.95, 0, 0, 0, 1, 1, 1),
  ...[1, -1].flatMap((s) => [
    put(ball(0.2), s * 0.42, 0.52, 0.62, 0, 0, 0, 1, 1.9, 1.1),
    put(ball(0.15), s * 0.46, 0.2, 0.78, 0.25, 0, 0, 1, 1.9, 1),
    put(ball(0.2), s * 0.47, 0.06, 0.95, 0, 0, 0, 1, 0.55, 1.5),
    put(ball(0.24), s * 0.4, 0.5, -1.02, 0, 0, 0, 1, 1.7, 1.2),
    put(ball(0.15), s * 0.43, 0.2, -1.12, -0.3, 0, 0, 1, 1.9, 1),
    put(ball(0.19), s * 0.44, 0.06, -1.0, 0, 0, 0, 1, 0.55, 1.5),
  ]),
])!;
/** A four-sided wedge along +y: `r0` across at its root, `r1` at its tip, `len` long (a ridge along its top once it's
    laid forward). */
const wedge = (r0: number, r1: number, len: number) => new THREE.CylinderGeometry(r1, r0, len, 4).translate(0, len / 2, 0);
const FWD = Math.PI / 2;
/** Its head, about the neck's end: a low skull, a long ridged muzzle, brows drawn down over the eyes, ears laid back,
    the upper jaw. */
const LION_SKULL = mergeGeometries([
  put(ball(0.36), 0, 0, 0, 0, 0, 0, 1.05, 0.9, 1),
  put(wedge(0.27, 0.085, 0.56), 0, -0.03, 0.18, FWD, 0, 0, 1, 1, 0.62),
  ...[1, -1].flatMap((s) => [
    put(ball(0.13), s * 0.21, 0.2, 0.2, 0.25, 0, s * 0.5, 1.7, 0.5, 1.25),
    put(ball(0.12), s * 0.24, -0.1, 0.14, 0, 0, 0, 1, 0.8, 1.4),
    put(cone(0.12, 0.62, 4), s * 0.26, 0.2, -0.08, -0.55, 0, -s * 0.32),
    put(cone(0.09, 0.36, 4), s * 0.36, -0.08, -0.02, -0.5, 0, -s * 1.35),
  ]),
])!;
const LION_JAW = mergeGeometries([put(wedge(0.2, 0.06, 0.52), 0, 0.02, 0.06, FWD, 0, 0, 1, 1, 0.4)])!;
/** What's white-hot in its face: the teeth (upper and lower) and the eyes. */
const LION_TEETH_UP = mergeGeometries([
  ...[1, -1].flatMap((s) => [
    put(cone(0.045, 0.25, 4), s * 0.075, -0.06, 0.66, Math.PI, 0, 0),
    put(cone(0.026, 0.13, 4), s * 0.11, -0.09, 0.53, Math.PI, 0, 0),
    put(cone(0.026, 0.12, 4), s * 0.14, -0.11, 0.42, Math.PI, 0, 0),
    put(cone(0.024, 0.1, 4), s * 0.16, -0.13, 0.31, Math.PI, 0, 0),
  ]),
])!;
const LION_TEETH_DOWN = mergeGeometries([
  ...[1, -1].flatMap((s) => [put(cone(0.04, 0.19, 4), s * 0.06, 0.03, 0.5), put(cone(0.024, 0.1, 4), s * 0.09, 0.05, 0.38), put(cone(0.024, 0.09, 4), s * 0.11, 0.06, 0.27)]),
])!;
const LION_EYES = mergeGeometries([1, -1].map((s) => put(ball(0.075), s * 0.2, 0.09, 0.29, 0, s * 0.5, s * 0.45, 1.8, 0.6, 0.6)))!;
/** The dark of its face: round each eye and the slit in it, a stripe down the brow, the nose, the roof of its mouth,
    and the marks swept back along each cheek. */
const LION_MARKS = mergeGeometries([
  put(ball(0.06), 0, 0.03, 0.74, 0, 0, 0, 1.2, 0.8, 0.8),
  put(ball(0.05), 0, 0.22, 0.22, 0, 0, 0, 0.7, 1, 2.6),
  put(ball(0.15), 0, -0.17, 0.4, 0, 0, 0, 0.85, 0.3, 1.7),
  ...[1, -1].flatMap((s) => [
    put(ball(0.1), s * 0.21, 0.08, 0.255, 0, s * 0.5, s * 0.45, 1.9, 0.8, 0.6),
    put(ball(0.03), s * 0.185, 0.09, 0.335, 0, 0, s * 0.2, 0.45, 1.5, 0.5),
    put(ball(0.04), s * 0.31, 0.0, 0.14, 0, 0, s * 0.6, 2.6, 0.5, 1),
    put(ball(0.035), s * 0.32, -0.1, 0.1, 0, 0, s * 0.75, 2.4, 0.5, 1),
  ]),
])!;
const MANE = 46;
const TAIL_FLAMES = 14;
const FLAME = new THREE.ConeGeometry(0.5, 1, 5).translate(0, 0.5, 0);

function lion(lent: Lent): Look {
  const g = new THREE.Group();
  // (Fire with a hide: lit from within, its edges burning brighter, so the shape of it reads in the dark.)
  const hide = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#000000', transparent: true, fog: false });
  const rimMat = lent.softMat(1.1, 1.6);
  const hot = new THREE.MeshBasicMaterial({ color: '#fff6d0', transparent: true, fog: false });
  const inkMat = new THREE.MeshBasicMaterial({ color: '#2a0600', transparent: true, fog: false });
  const maneMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, fog: false });
  const maneGlow = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0.5 });
  const root = new THREE.Group();
  const body = new THREE.Mesh(LION_BODY, hide);
  const bodyRim = new THREE.Mesh(LION_BODY, rimMat);
  bodyRim.scale.setScalar(1.03);
  const neck = new THREE.Group();
  neck.position.set(0, 1.0, 0.78);
  const skull = new THREE.Mesh(LION_SKULL, hide);
  const skullRim = new THREE.Mesh(LION_SKULL, rimMat);
  skullRim.scale.setScalar(1.04);
  const hinge = new THREE.Group();
  hinge.position.set(0, -0.2, 0.08);
  hinge.add(new THREE.Mesh(LION_JAW, hide), new THREE.Mesh(LION_TEETH_DOWN, hot));
  const mane = new THREE.InstancedMesh(FLAME, maneMat, MANE);
  const maneLit = new THREE.InstancedMesh(FLAME, maneGlow, MANE);
  const tail = new THREE.InstancedMesh(FLAME, maneMat, TAIL_FLAMES);
  mane.frustumCulled = maneLit.frustumCulled = tail.frustumCulled = false;
  neck.add(skull, skullRim, new THREE.Mesh(LION_TEETH_UP, hot), new THREE.Mesh(LION_EYES, hot), new THREE.Mesh(LION_MARKS, inkMat), hinge, mane, maneLit);
  root.add(body, bodyRim, neck, tail);
  for (const m of [body, bodyRim, skull, skullRim, mane, maneLit, tail]) m.renderOrder = 4;
  const glint = [new CardSprite(), new CardSprite()];
  const wash = new CardSprite();
  g.add(root, wash.mesh, glint[0].mesh, glint[1].mesh);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const sc = new THREE.Vector3();
  const at = new THREE.Vector3();
  const out = new THREE.Vector3();
  const tint = new THREE.Color();
  return {
    obj: g,
    pose(pr, t, camera, cut) {
      const dx = pr.tx - pr.x;
      const dz = pr.tz - pr.z;
      const yaw = dx * dx + dz * dz > 1e-4 ? Math.atan2(dx, dz) : cut.yaw;
      const breathe = 1 + 0.025 * Math.sin(t * 2.6);
      root.position.set(pr.x, pr.y, pr.z);
      root.rotation.set(0, yaw, 0);
      root.scale.set(pr.r * breathe, pr.r * (2 - breathe), pr.r);
      neck.rotation.set(-0.55 * pr.k + 0.03 * Math.sin(t * 1.9), 0.04 * Math.sin(t * 1.3), 0);
      hinge.rotation.x = 0.85 * pr.h;
      tint.set(pr.color);
      hide.color.copy(tint).multiplyScalar(0.5);
      hide.emissive.copy(tint).multiplyScalar(0.62);
      hide.opacity = hot.opacity = inkMat.opacity = pr.a;
      lent.setSoft(rimMat, c1.set(pr.color).lerp(c2.set('#fff0b0'), 0.4), pr.a * 0.8);
      maneMat.color.copy(tint).lerp(c2.set('#ffe070'), 0.35 + 0.15 * Math.sin(t * 9));
      maneMat.opacity = pr.a;
      maneGlow.color.copy(tint);
      maneGlow.opacity = pr.a * 0.45;
      // The mane: tongues of flame standing out all round the head, in three rings, each licking on its own beat.
      for (let i = 0; i < MANE; i++) {
        const ring = i % 3;
        const a = (i / MANE) * Math.PI * 2 + ring * 0.21;
        // (None across the face: the ring is open at the bottom, under the jaw.)
        const lick = 0.75 + 0.25 * Math.sin(t * (7 + (i % 5)) + i * 1.7);
        const len = (0.5 + ring * 0.22 + 0.16 * Math.sin(i * 2.3)) * lick * (Math.cos(a) < -0.75 ? 0.55 : 1);
        out.set(Math.sin(a), Math.cos(a), -0.42 - ring * 0.2).normalize();
        at.set(Math.sin(a) * 0.3, Math.cos(a) * 0.28, -0.05 - ring * 0.13);
        q.setFromUnitVectors(UP, out);
        sc.set(0.2 - ring * 0.03, len, 0.2 - ring * 0.03);
        m4.compose(at, q, sc);
        mane.setMatrixAt(i, m4);
        sc.multiplyScalar(1.25);
        m4.compose(at, q, sc);
        maneLit.setMatrixAt(i, m4);
      }
      mane.instanceMatrix.needsUpdate = maneLit.instanceMatrix.needsUpdate = true;
      // The tail: a whip of fire thrown up behind it, swaying.
      for (let i = 0; i < TAIL_FLAMES; i++) {
        const k = i / (TAIL_FLAMES - 1);
        const sway = Math.sin(t * 2.2 + k * 3) * 0.3 * k;
        at.set(sway, 0.85 + k * 1.25 - k * k * 0.3, -1.25 - k * 1.2 + k * k * 0.5);
        out.set(sway * 0.5, 0.75 - k * 0.2, -0.6 + k * 0.9).normalize();
        q.setFromUnitVectors(UP, out);
        const s = 0.22 + 0.34 * Math.sin(k * Math.PI) + (i === TAIL_FLAMES - 1 ? 0.12 : 0);
        sc.set(s, 0.7 + 0.3 * Math.sin(t * 8 + i), s);
        m4.compose(at, q, sc);
        tail.setMatrixAt(i, m4);
      }
      tail.instanceMatrix.needsUpdate = true;
      // Its eyes burn through everything.
      g.updateMatrixWorld(true);
      for (let i = 0; i < 2; i++) {
        v1.set((i ? 1 : -1) * 0.2, 0.09, 0.36);
        neck.localToWorld(v1);
        glint[i].show('light', v1.x, v1.y, v1.z, pr.r * 0.22, '#ffe890', pr.a * 0.35, camera, { hot: 0.6 });
      }
      wash.show('light', pr.x, pr.y + pr.r * 0.8, pr.z, pr.r * 4, pr.color, pr.a * 0.2, camera, { hot: 0.3 });
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// The Pyre Phoenix.

/** Its body, 1 long from tail root to breast, looking along +z: one smooth surface from the root of the tail through a
    deep breast and a long neck to its head, ending where the beak begins. */
const PHX_BODY = sweptGeometry(
  [
    [0, 0.02, -0.52],
    [0, 0, -0.3],
    [0, 0.02, -0.05],
    [0, 0.07, 0.2],
    [0, 0.17, 0.37],
    [0, 0.32, 0.48],
    [0, 0.46, 0.57],
    [0, 0.54, 0.66],
    [0, 0.535, 0.76],
    [0, 0.51, 0.83],
  ],
  [0.05, 0.19, 0.26, 0.27, 0.19, 0.12, 0.1, 0.12, 0.09, 0.035],
  40,
  14,
  0.92,
);
/** The beak (upper, then lower, hinged), hooked; and its eyes. */
const PHX_BEAK = new THREE.ConeGeometry(0.045, 0.22, 10).translate(0, 0.11, 0).rotateX(FWD + 0.35);
const PHX_JAW = new THREE.ConeGeometry(0.03, 0.15, 8).translate(0, 0.075, 0).rotateX(FWD + 0.5);
const PHX_EYES = mergeGeometries([1, -1].map((s) => put(ball(0.022), s * 0.07, 0.56, 0.72, 0, s * 0.4, 0, 1.6, 0.7, 0.8)))!;
/** The leading edge of a wing, out along +x from the shoulder: a long tapering bone the feathers hang from. */
const PHX_BONE = sweptGeometry(
  [
    [0, 0, 0],
    [0.55, 0.06, 0.06],
    [1.1, 0.03, 0.02],
    [1.75, -0.04, -0.12],
  ],
  [0.075, 0.06, 0.045, 0.012],
  20,
  8,
  0.7,
);
const FEATHER = leafGeometry(0.3, 10, 0.1);
/** Each wing's feathers: coverts along the bone, secondaries under them, primaries fanned from the hand. */
const COVERTS = 10;
const SECONDARIES = 11;
const PRIMARIES = 9;
const WING_F = COVERTS + SECONDARIES + PRIMARIES;
const PHX_TAIL = 11;
const CREST = 5;

function phoenix(lent: Lent): Look {
  const g = new THREE.Group();
  const hide = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#000000', transparent: true, fog: false });
  const rimMat = lent.softMat(1.1, 1.6);
  const hot = new THREE.MeshBasicMaterial({ color: '#fff6d0', transparent: true, fog: false });
  const plume = featherMat();
  const plumeGlow = featherMat(true);
  const root = new THREE.Group();
  const body = new THREE.Mesh(PHX_BODY, hide);
  const bodyRim = new THREE.Mesh(PHX_BODY, rimMat);
  bodyRim.scale.setScalar(1.06);
  const beak = new THREE.Mesh(PHX_BEAK, hot);
  beak.position.set(0, 0.52, 0.8);
  const hinge = new THREE.Group();
  hinge.position.set(0, 0.5, 0.79);
  hinge.add(new THREE.Mesh(PHX_JAW, hot));
  const crest = new THREE.InstancedMesh(FEATHER, plume, CREST);
  root.add(body, bodyRim, beak, hinge, new THREE.Mesh(PHX_EYES, hot), crest);
  const wings: THREE.Group[] = [];
  const feathers: THREE.InstancedMesh[] = [];
  for (const s of [1, -1]) {
    const w = new THREE.Group();
    w.position.set(s * 0.16, 0.16, 0.14);
    w.scale.x = s;
    const f = new THREE.InstancedMesh(FEATHER, plume, WING_F);
    const fg = new THREE.InstancedMesh(FEATHER, plumeGlow, WING_F);
    w.add(new THREE.Mesh(PHX_BONE, hide), new THREE.Mesh(PHX_BONE, rimMat), f, fg);
    wings.push(w);
    feathers.push(f, fg);
    root.add(w);
  }
  const tail = new THREE.InstancedMesh(FEATHER, plume, PHX_TAIL);
  const tailGlow = new THREE.InstancedMesh(FEATHER, plumeGlow, PHX_TAIL);
  root.add(tail, tailGlow);
  for (const m of [crest, tail, tailGlow, ...feathers]) m.frustumCulled = false;
  root.traverse((o) => (o.renderOrder = 4));
  const glint = [new CardSprite(), new CardSprite()];
  const wash = new CardSprite();
  g.add(root, wash.mesh, glint[0].mesh, glint[1].mesh);
  const m4 = new THREE.Matrix4();
  const sc = new THREE.Vector3();
  const at = new THREE.Vector3();
  const fy = new THREE.Vector3();
  const fz = new THREE.Vector3();
  const fx = new THREE.Vector3();
  const tint = new THREE.Color();
  /** Lay feather `i` of `mesh` from its quill at (x,y,z) along (dx,dy,dz), its face turned to (ux,uy,uz). */
  const feather = (mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, dx: number, dy: number, dz: number, ux: number, uy: number, uz: number, len: number, wide: number) => {
    fy.set(dx, dy, dz).normalize();
    fz.set(ux, uy, uz).addScaledVector(fy, -fy.dot(fz.set(ux, uy, uz))).normalize();
    fx.crossVectors(fy, fz);
    m4.makeBasis(fx, fy, fz);
    m4.scale(sc.set(len * wide, len, len));
    m4.setPosition(at.set(x, y, z));
    mesh.setMatrixAt(i, m4);
  };
  // The phoenix modelled whole, once it has loaded: it takes the place of the shape of feathers.
  let whole: Phoenix | null = null;
  let halo: THREE.Mesh | null = null;
  const flames: CardSprite[] = [];
  return {
    obj: g,
    pose(pr, t, camera, cut) {
      const dx = pr.tx - pr.x;
      const dz = pr.tz - pr.z;
      const yaw = dx * dx + dz * dz > 1e-4 ? Math.atan2(dx, dz) : cut.yaw;
      const beat = Math.sin(t * 3.4);
      if (!whole && modelNow('mPhoenix')) {
        whole = makePhoenix();
        if (whole) {
          for (const o of root.children) o.visible = false;
          whole.obj.renderOrder = 4;
          // A soft glow round it, the same shape a little larger: it shines.
          halo = new THREE.Mesh(whole.obj.geometry, rimMat);
          rimMat.uniforms.uPush.value = 0.022;
          halo.renderOrder = 5;
          halo.frustumCulled = false;
          root.add(whole.obj, halo);
          for (let i = 0; i < whole.fire.length; i++) {
            const f = new CardSprite();
            flames.push(f);
            g.add(f.mesh);
          }
        }
      }
      if (whole) {
        root.position.set(pr.x, pr.y - beat * 0.05 * pr.r, pr.z);
        // (Never quite still: it rolls and pitches a little on the air.)
        // (Its nose the way it's going, up or down, and leaning into a turn to its right by `m`.)
        root.rotation.set(-0.08 + 0.05 * Math.sin(t * 1.3) - Math.atan2(pr.ty - pr.y, Math.hypot(dx, dz) || 1), yaw, 0.05 * Math.sin(t * 0.9) - pr.m, 'YXZ');
        root.scale.setScalar(pr.r);
        // Its wings: raised and spread by `k`, beating slow and deep.
        whole.flap(t * 3.4, 0.55 * (1 - 0.35 * pr.k), 0.1 + 0.3 * pr.k, 0.08 - 0.06 * pr.k);
        whole.mat.opacity = pr.a;
        whole.mat.color.set('#ffe2b0');
        whole.mat.emissive.set('#ffb050').lerp(c1.set(pr.color), 0.3).multiplyScalar(0.62 + 0.1 * Math.sin(t * 7));
        lent.setSoft(rimMat, c1.set(pr.color).lerp(c2.set('#ffd070'), 0.3), pr.a * 0.4);
        g.updateMatrixWorld(true);
        // Flames riding its wing edges and tail, flickering.
        whole.fire.forEach((p, i) => {
          v1.copy(p);
          root.localToWorld(v1);
          const fl = 0.75 + 0.25 * Math.sin(t * 13 + i * 2.1);
          flames[i].show('flame', v1.x, v1.y + pr.r * 0.08, v1.z, pr.r * (i % 3 ? 0.32 : 0.45) * fl, i % 2 ? '#ffb040' : '#ff6a20', pr.a * 0.85, camera, { hot: 0.9, face: 'camera' });
        });
        for (let i = 0; i < 2; i++) {
          v1.set((i ? 1 : -1) * 0.05, whole.head.y + 0.02, whole.head.z - 0.08);
          root.localToWorld(v1);
          glint[i].show('light', v1.x, v1.y, v1.z, pr.r * 0.08, '#ffe890', pr.a * 0.45, camera, { hot: 0.6 });
        }
        wash.show('light', pr.x, pr.y, pr.z, pr.r * 4.5, pr.color, pr.a * 0.22, camera, { hot: 0.3 });
        return;
      }
      root.position.set(pr.x, pr.y - beat * 0.05 * pr.r, pr.z);
      root.rotation.set(-0.08, yaw, 0);
      root.scale.setScalar(pr.r);
      // The wings: raised and spread by `k`, beating slow and deep.
      const lift = 0.1 + 0.4 * pr.k + beat * 0.36 * (1 - 0.5 * pr.k);
      wings[0].rotation.z = lift;
      wings[1].rotation.z = lift;
      hinge.rotation.x = 0.7 * pr.h;
      tint.set(pr.color);
      hide.color.copy(tint).multiplyScalar(0.6);
      hide.emissive.copy(tint).multiplyScalar(0.75);
      hide.opacity = hot.opacity = pr.a;
      lent.setSoft(rimMat, c1.set(pr.color).lerp(c2.set('#fff0b0'), 0.45), pr.a * 0.9);
      c2.copy(tint).lerp(c1.set('#ff2a10'), 0.45);
      setFeather(plume, '#fff3c4', c2, pr.a, t);
      setFeather(plumeGlow, '#fff3c4', c2, pr.a * 0.35, t + 0.4);
      // Each wing, in its own frame (out along +x, back along -z, up +y): its feathers, rippling as it beats.
      const spread = 0.6 + 0.4 * pr.k;
      for (let s = 0; s < 2; s++) {
        const f = feathers[s * 2];
        const fg = feathers[s * 2 + 1];
        for (let i = 0; i < WING_F; i++) {
          let x: number, y: number, z: number, ddx: number, ddz: number, len: number, wide: number;
          if (i < COVERTS) {
            const u = i / (COVERTS - 1);
            x = 0.08 + u * 1.25;
            y = 0.035;
            z = 0.03;
            ddx = 0.15 + 0.2 * u;
            ddz = -1;
            len = 0.32 + 0.06 * Math.sin(u * 3);
            wide = 1.25;
          } else if (i < COVERTS + SECONDARIES) {
            const u = (i - COVERTS) / (SECONDARIES - 1);
            x = 0.06 + u * 1.08;
            y = 0;
            z = 0;
            ddx = 0.1 + 0.35 * u;
            ddz = -1;
            len = 0.62 + 0.18 * u;
            wide = 1.1;
          } else {
            const u = (i - COVERTS - SECONDARIES) / (PRIMARIES - 1);
            const a = (0.35 + 1.0 * u) * spread;
            x = 1.12 + u * 0.62;
            y = -0.02 - 0.03 * u;
            z = -0.02 - 0.08 * u;
            ddx = Math.sin(a);
            ddz = -Math.cos(a);
            len = 0.85 + 0.45 * u;
            wide = 0.85;
          }
          const ripple = 0.08 * Math.sin(t * 3.4 - x * 2.2);
          feather(f, i, x, y, z, ddx, -0.06 + ripple, ddz, 0, 1, 0.05, len, wide);
          feather(fg, i, x, y, z, ddx, -0.06 + ripple, ddz, 0, 1, 0.05, len * 1.12, wide * 1.3);
        }
        f.instanceMatrix.needsUpdate = fg.instanceMatrix.needsUpdate = true;
      }
      // The tail: long feathers fanned out behind and down, the middle ones longest, swaying.
      for (let i = 0; i < PHX_TAIL; i++) {
        const u = i / (PHX_TAIL - 1) - 0.5;
        const sway = Math.sin(t * 2.1 + i * 0.7) * 0.12;
        const a = u * (0.9 + 0.3 * pr.k) + sway;
        const len = 1.25 + 0.75 * (1 - Math.abs(u) * 2) + 0.1 * Math.sin(t * 3 + i);
        feather(tail, i, u * 0.08, -0.01, -0.48, Math.sin(a), -0.28 + 0.1 * Math.sin(t * 1.7 + i), -Math.cos(a), 0, 1, 0, len, 0.75);
        feather(tailGlow, i, u * 0.08, -0.01, -0.48, Math.sin(a), -0.28 + 0.1 * Math.sin(t * 1.7 + i), -Math.cos(a), 0, 1, 0, len * 1.1, 1);
      }
      tail.instanceMatrix.needsUpdate = tailGlow.instanceMatrix.needsUpdate = true;
      // A crest thrown back from its head.
      for (let i = 0; i < CREST; i++) {
        const u = i / (CREST - 1) - 0.5;
        feather(crest, i, u * 0.05, 0.6, 0.64, u * 0.6, 0.75 + 0.05 * Math.sin(t * 5 + i), -1, 1, 0, 0, 0.32 + 0.12 * (1 - Math.abs(u) * 2), 0.7);
      }
      crest.instanceMatrix.needsUpdate = true;
      // Its eyes burn through everything.
      g.updateMatrixWorld(true);
      for (let i = 0; i < 2; i++) {
        v1.set((i ? 1 : -1) * 0.07, 0.56, 0.73);
        root.localToWorld(v1);
        glint[i].show('light', v1.x, v1.y, v1.z, pr.r * 0.1, '#ffe890', pr.a * 0.45, camera, { hot: 0.6 });
      }
      wash.show('light', pr.x, pr.y, pr.z, pr.r * 4.5, pr.color, pr.a * 0.22, camera, { hot: 0.3 });
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// A burning moon.

/** A ball whose every facet has its own brightness (so tinted, it's mottled like a coal), a fifth of them near black. */
const COAL = (() => {
  const geo = new THREE.IcosahedronGeometry(1, 3).toNonIndexed();
  const n = geo.attributes.position.count;
  const col = new Float32Array(n * 3);
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) & 0xffff) / 0xffff;
  for (let i = 0; i < n; i += 3) {
    const r = rand();
    const b = r < 0.2 ? 0.12 : 0.55 + 0.45 * rand();
    for (let k = 0; k < 3; k++) col[(i + k) * 3] = col[(i + k) * 3 + 1] = col[(i + k) * 3 + 2] = b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
})();
const NIGHT_BALL = new THREE.SphereGeometry(1, 24, 16);

function moon(lent: Lent): Look {
  const g = new THREE.Group();
  const coalMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, fog: false });
  const coal = new THREE.Mesh(COAL, coalMat);
  const nightMat = new THREE.MeshBasicMaterial({ color: '#0a0406', transparent: true, fog: false });
  const night = new THREE.Mesh(NIGHT_BALL, nightMat);
  const haloMat = lent.softMat(1, 1.8);
  const halo = new THREE.Mesh(NIGHT_BALL, haloMat);
  const glowMat = new THREE.MeshBasicMaterial({ color: '#fff6d2', transparent: true, depthWrite: false, fog: false });
  const hotBall = new THREE.Mesh(NIGHT_BALL, glowMat);
  hotBall.renderOrder = 3.5;
  coal.renderOrder = 3;
  night.renderOrder = 4;
  halo.renderOrder = 5;
  const glow = new CardSprite();
  const corona = new CardSprite();
  g.add(glow.mesh, corona.mesh, coal, hotBall, night, halo);
  const hotC = new THREE.Color('#fff0b8');
  return {
    obj: g,
    pose(pr, t, camera) {
      const R = pr.r * 0.5;
      // (`m`: its glare turned down, up to 1, for a shot from right under it.)
      const lit = 1 - 0.9 * clamp(pr.m);
      coal.position.set(pr.x, pr.y, pr.z);
      coal.rotation.set(t * 0.13, t * 0.21, 0);
      // (While it's a ball of night the fire is only its heart, growing till it fills it.)
      coal.scale.setScalar(R * (1 - 0.82 * pr.k));
      coalMat.color.set(pr.color).lerp(hotC, clamp(pr.h)).multiplyScalar(1 + 0.25 * pr.h);
      coalMat.opacity = pr.a;
      // (White-hot, its mottling is lost in the glare.)
      const glare = clamp((pr.h - 0.3) / 0.6);
      hotBall.visible = glare > 0.01;
      hotBall.position.copy(coal.position);
      hotBall.scale.setScalar(R * (1 - 0.82 * pr.k) * 1.01);
      glowMat.opacity = pr.a * glare * 0.93;
      night.visible = pr.k > 0.02;
      night.position.copy(coal.position);
      night.scale.setScalar(R);
      nightMat.opacity = pr.a * Math.min(1, pr.k * 1.6) * 0.92;
      halo.position.copy(coal.position);
      halo.scale.setScalar(R * 1.06);
      lent.setSoft(haloMat, c1.set(pr.color).lerp(hotC, pr.h * 0.6), pr.a * lit * (0.35 + 0.5 * (1 - pr.k)));
      c1.set(pr.color);
      glow.show('light', pr.x, pr.y, pr.z, pr.r * 2.6, c1, pr.a * lit * (1 - pr.k) * 0.75, camera, { hot: 0.3 + 0.5 * pr.h });
      corona.show('ragged', pr.x, pr.y, pr.z, pr.r * 1.7, c1, pr.a * lit * (1 - pr.k) * 0.6, camera, { rot: t * 0.5, hot: 0.5 });
    },
  };
}
const clamp = (k: number) => (k < 0 ? 0 : k > 1 ? 1 : k);
