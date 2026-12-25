// What The Long Way Down is made of: the tower, every stone of it, going up and coming down (where each course of it is, and
// when, is in stairfall.ts); and the echoes on its steps. See cutaway.ts for what each kind's numbers mean.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from './art';
import { makeCharacter } from './characters';
import type { PropKind } from './cutaway';
import type { Look } from './props2';
import { likeness, terrain, veilMat } from './props3';
import { chance } from './props7';
import { litSteps } from './stairarms';
import { COURSE, COURSES, goneAt, landAt, spine, STEPS, struckAt, wall } from './stairfall';
import { between, REST, type Stance } from './stance';

export const lookForStair = (kind: PropKind): Look | null => (kind === 'stairtower' ? tower() : kind === 'stairecho' ? echo() : null);

const TAU = Math.PI * 2;
/** Stones to a row, rows to a course, and treads to a course (they stick out of the wall, and go up it round and round). */
const ROUND = 12;
const ROWS = 2;
const TREADS = 4;
const STONES = ROUND * ROWS * COURSES;
/** How far round each course's steps go. */
const TURN = 1.62;

const clamp = (k: number) => (k < 0 ? 0 : k > 1 ? 1 : k);

const tinted = (g: THREE.BufferGeometry, color: string) => {
  const c = new THREE.Color(color);
  const flat = g.index ? g.toNonIndexed() : g;
  const n = flat.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  flat.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return flat;
};
/** A dressed stone, one across, one tall and one deep, its corners taken off and its faces not quite true. */
const BLOCK = () => {
  const g = new THREE.BoxGeometry(1, 1, 1, 2, 2, 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const corner = (Math.abs(x) > 0.4 ? 1 : 0) + (Math.abs(y) > 0.4 ? 1 : 0) + (Math.abs(z) > 0.4 ? 1 : 0);
    const n = 1 - (corner > 1 ? 0.045 * corner : 0) + 0.05 * (chance(Math.round(x * 2) * 9 + Math.round(y * 2) * 3 + Math.round(z * 2) + 50, 3) - 0.5);
    p.setXYZ(i, x * n, y * n, z * n);
  }
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
};

/** One of its pieces: where it belongs, from the middle of its course's foot, and the way it's tumbled when that goes. */
interface Piece {
  i: number;
  /** Round the tower, out from its middle, and up its course. */
  a: number;
  r: number;
  y: number;
  sx: number;
  sy: number;
  sz: number;
  salt: number;
}

function tower(): Look {
  const g = new THREE.Group();
  const stoneMat = paint('#ffffff', { shininess: 22, specular: '#2a2620' });
  const slabMat = paint('#ffffff', { vertexColors: true, shininess: 70, specular: '#5a4c30' });
  const block = BLOCK();
  const blocks = new THREE.InstancedMesh(block, stoneMat, STONES + 1);
  const treads = new THREE.InstancedMesh(block, stoneMat, TREADS * COURSES);
  // (A floor to each, with a rim of brass: from outside, a ring round the tower for every step of it.)
  const slab = mergeGeometries([tinted(new THREE.CylinderGeometry(0.99, 0.99, 0.2, 28), '#cfc3a8'), tinted(new THREE.TorusGeometry(1.0, 0.055, 6, 32).rotateX(Math.PI / 2), '#e2b04a')])!;
  const slabs = new THREE.InstancedMesh(slab, slabMat, COURSES);
  const c = new THREE.Color();
  const pieces: Piece[] = [];
  for (let i = 0; i < COURSES; i++)
    for (let q = 0; q < ROWS; q++)
      for (let j = 0; j < ROUND; j++) {
        const n = pieces.length;
        const r = wall(i) - 0.36;
        pieces.push({ i, a: ((j + (q ? 0.5 : 0) + 0.06 * (chance(n, 1) - 0.5)) / ROUND) * TAU, r, y: (q + 0.5) * (COURSE / ROWS), sx: (TAU * (r + 0.32)) / ROUND - 0.05, sy: COURSE / ROWS - 0.05, sz: 0.74 + 0.08 * chance(n, 2), salt: n });
        c.set('#d9ccb0').lerp(new THREE.Color(chance(n, 4) > 0.5 ? '#f2e8d2' : '#a99a80'), chance(n, 5) * 0.75);
        blocks.setColorAt(n, c);
      }
  blocks.setColorAt(STONES, c.set('#efe3c8'));
  const steps: Piece[] = [];
  for (let i = 0; i < COURSES; i++)
    for (let q = 0; q < TREADS; q++) {
      const n = steps.length;
      steps.push({ i, a: i * TURN + (q / TREADS) * TURN, r: wall(i) + 0.42, y: ((q + 0.5) * COURSE) / TREADS, sx: 1.15, sy: 0.3, sz: 1.35, salt: 400 + n });
      treads.setColorAt(n, c.set('#f4ead4'));
    }
  const floors: Piece[] = Array.from({ length: COURSES }, (_, i) => ({ i, a: 0, r: 0, y: COURSE - 0.1, sx: wall(i), sy: 1, sz: wall(i), salt: 500 + i }));
  for (const m of [blocks, treads, slabs]) {
    m.frustumCulled = false;
    m.castShadow = true;
    m.receiveShadow = true;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    g.add(m);
  }
  const u = new Float32Array(COURSES + 1);
  const h = new Float32Array(COURSES + 1);
  const uL = new Float32Array(COURSES + 1);
  const hL = new Float32Array(COURSES + 1);
  // (Where each course was at the moment it struck the ground: its stones go from there.)
  const down = Array.from({ length: COURSES }, (_, i) => {
    spine(landAt(i), uL, hL);
    return { u: uL[i], h: hL[i], du: uL[i + 1] - uL[i], dh: hL[i + 1] - hL[i] };
  });
  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const Q1 = new THREE.Quaternion();
  const P = new THREE.Vector3();
  const S = new THREE.Vector3();
  const V = new THREE.Vector3();
  const AX = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);

  /** Where a piece is, `t` in, the tower's foot at (x,y,z) and falling the way (nx,nz) lies: into M. */
  const place = (p: Piece, t: number, x: number, y: number, z: number, nx: number, nz: number) => {
    const { i, salt } = p;
    // Up out of the ground, round, and into its place.
    const from = struckAt(i) + 0.02 + 0.16 * chance(salt, 11);
    const k = clamp((t - from) / 0.26);
    if (k <= 0) return void M.makeScale(0, 0, 0);
    const come = 1 - (1 - k) * (1 - k) * (1 - k);
    const a = p.a - (1 - come) * 1.5;
    const r = p.r + (1 - come) * 4.5;
    const yy = p.y - (1 - come) * (4 + 3 * chance(salt, 12));
    let s = 0.35 + 0.65 * come;
    // The tower's own ways: along the fall, up, and across.
    const w = r * Math.sin(a);
    const e = r * Math.cos(a);
    AX.set(nz, 0, -nx);
    Q.setFromAxisAngle(UP, a + Math.atan2(nx, nz));
    const land = landAt(i);
    const falls = i > 0;
    let cu: number;
    let ch: number;
    let du: number;
    let dh: number;
    if (falls && t >= land) {
      cu = down[i].u;
      ch = down[i].h;
      du = down[i].du;
      dh = down[i].dh;
    } else {
      cu = u[i];
      ch = h[i];
      du = u[i + 1] - u[i];
      dh = h[i + 1] - h[i];
    }
    const len = Math.hypot(du, dh) || 1;
    const sn = du / len;
    const cs = dh / len;
    // (`e` is the way it falls, `w` across that.)
    let along = cu + sn * yy + cs * e;
    let rise = ch + cs * yy - sn * e;
    let over = w;
    if (sn) Q.premultiply(Q1.setFromAxisAngle(AX, Math.atan2(sn, cs)));
    if (falls && t >= land) {
      // It's struck the ground, and come apart: out, and up, and down again to lie where it lies.
      const far = i / (COURSES - 1);
      const vu = (chance(salt, 13) - 0.35) * (3 + 5 * far);
      const vw = (w / Math.max(0.6, wall(i))) * (3 + 3.5 * far) * (0.5 + chance(salt, 14));
      const vy = Math.max(0, rise * 0.9) * 0.8 + (2 + 6.5 * far) * Math.pow(chance(salt, 15), 1.6);
      const G = 19;
      const lie = p.sy * 0.3;
      const tau = t - land;
      const need = Math.max(0, rise - lie);
      const stop = (vy + Math.sqrt(vy * vy + 2 * G * need)) / G;
      const f = Math.min(tau, stop);
      const slid = tau > stop ? 0.16 * (1 - Math.exp(-(tau - stop) * 7)) : 0;
      along += vu * (f + slid);
      over += vw * (f + slid);
      rise = tau >= stop ? lie : rise + vy * f - 0.5 * G * f * f;
      V.set(chance(salt, 16) - 0.5, chance(salt, 17) - 0.5, chance(salt, 18) - 0.5).normalize();
      Q.premultiply(Q1.setFromAxisAngle(V, (2 + 5 * chance(salt, 19)) * (f + slid)));
      const out = clamp((t - goneAt(i) - 0.22 * chance(salt, 20)) / 0.3);
      s *= 1 - out * out;
    } else if (!falls) {
      const out = clamp((t - goneAt(0) - 0.25 * chance(salt, 20)) / 0.35);
      s *= 1 - out * out;
    }
    P.set(x + nx * along + nz * over, 0, z + nz * along - nx * over);
    // (On the ground there, wherever that is, once it's down; till then, up from the tower's own foot.)
    const flat = falls ? clamp((t - land + 0.5) / 0.5) : 0;
    P.y = (flat > 0 ? y + (terrain.at(P.x, P.z) - y) * flat : y) + rise;
    S.set(p.sx * s, p.sy * s, p.sz * s);
    M.compose(P, Q, S);
  };
  return {
    obj: g,
    pose(pr) {
      const t = pr.h;
      spine(t, u, h);
      for (let n = 0; n < STONES; n++) {
        place(pieces[n], t, pr.x, pr.y, pr.z, pr.nx, pr.nz);
        blocks.setMatrixAt(n, M);
      }
      for (let n = 0; n < steps.length; n++) {
        place(steps[n], t, pr.x, pr.y, pr.z, pr.nx, pr.nz);
        treads.setMatrixAt(n, M);
      }
      for (let n = 0; n < COURSES; n++) {
        place(floors[n], t, pr.x, pr.y, pr.z, pr.nx, pr.nz);
        slabs.setMatrixAt(n, M);
      }
      // The last stone.
      Q.setFromAxisAngle(AX.set(Math.sin(pr.ny), 0, Math.cos(pr.ny)), pr.m);
      M.compose(P.set(pr.tx, pr.ty, pr.tz), Q, S.setScalar(pr.k));
      blocks.setMatrixAt(STONES, M);
      blocks.instanceMatrix.needsUpdate = treads.instanceMatrix.needsUpdate = slabs.instanceMatrix.needsUpdate = true;
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------

const TALL = 2.3;
/** Drawn right back and low; struck up over the head; run through with it; and stood easy, its foot by theirs. */
const DOES: Stance[] = (
  [
    { drop: 0.55, lean: 0.35, twist: -0.9, r: [-0.62, -0.62, -0.05], l: [0.06, -0.62, 0.52], rt: [-0.5, -0.35, -0.8], rf: [-0.55, 0, -0.35], lf: [0.45, 0, 0.5], nod: -0.2 },
    { drop: 0.02, lean: -0.3, twist: 0.6, r: [0.02, 0.78, 0.5], l: [0.34, 0.5, 0.6], rt: [0.3, 0.92, 0.2], rf: [-0.4, 0, -0.35], lf: [0.45, 0, 0.3], nod: -0.5 },
    { drop: 0.5, lean: 0.6, twist: 0.45, r: [-0.05, -0.2, 0.95], l: [0.2, -0.35, 0.7], rt: [0.02, 0.02, 1], rf: [-0.35, 0, -0.75], lf: [0.4, 0, 0.6], nod: -0.45 },
    { drop: 0.04, r: [-0.58, -0.4, 0.4], rt: [0, 1, 0.02], l: [0.32, -0.92, 0.05], rf: [-0.32, 0, 0.05], lf: [0.32, 0, -0.05], nod: 0.12 },
  ] as Partial<Stance>[]
).map((s) => ({ ...REST, ...s }));

function echo(): Look {
  const g = new THREE.Group();
  const uCol = { value: new THREE.Color('#fff3c4') };
  const uA = { value: 1 };
  const veil = veilMat();
  const likes = new Map<THREE.Material, THREE.Material>();
  const ch = makeCharacter('mage', { weapon: 'spear', staff: 'tenthstep', blade: '#a9d2ff', trim: '#e6b84a' });
  if (ch) {
    if (ch.steps) litSteps(ch.steps, STEPS);
    const meshes: THREE.Mesh[] = [];
    ch.root.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh);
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
  let last = -1;
  return {
    obj: g,
    pose(pr, t, _camera, cut) {
      if (!ch) return;
      const dx = pr.tx - pr.x;
      const dz = pr.tz - pr.z;
      uCol.value.set(pr.color);
      uA.value = pr.a;
      const dt = last < 0 || t < last || t - last > 0.25 ? 0 : t - last;
      const i = Math.min(DOES.length - 2, Math.max(0, Math.floor(pr.h)));
      ch.stance = between(DOES[i], DOES[i + 1], Math.min(1, pr.h - i));
      ch.root.position.set(pr.x, pr.y, pr.z);
      ch.root.rotation.y = Math.hypot(dx, dz) > 1e-2 ? Math.atan2(dx, dz) : cut.yaw;
      ch.root.scale.setScalar(pr.r / TALL);
      ch.locomote(0, false);
      ch.update(dt);
      last = t;
    },
  };
}
