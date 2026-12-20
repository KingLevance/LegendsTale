// Props for the Demon Sword's moves: a rip in the air, the hands of shadow that pull it open, the black sun seen
// through it, the great blade drawn out of it, and a world breaking like glass. See cutaway.ts for what each kind's
// numbers mean.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { PropKind } from './cutaway';
import { CardSprite } from './fxkit';
import type { Lent, Look } from './props2';

const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const v3 = new THREE.Vector3();
const fw = new THREE.Vector3();
const sd = new THREE.Vector3();
const nm = new THREE.Vector3();
const c1 = new THREE.Color();
const q1 = new THREE.Quaternion();
const m4 = new THREE.Matrix4();
const sc = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** A number in 0..1 that's always the same for the same `i` and `salt`. */
const hash = (i: number, salt = 0) => {
  const s = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export function lookFor5(kind: PropKind, lent: Lent): Look | null {
  if (kind === 'tear') return tear();
  if (kind === 'eclipse') return eclipse();
  if (kind === 'claw') return claw();
  if (kind === 'greatblade') return greatblade(lent);
  if (kind === 'shards') return shards();
  return null;
}

// ---------------------------------------------------------------------------------------------------------------------
// A rip in the air.

const T_N = 72;
const BAR = new THREE.PlaneGeometry(1, 1);

function tear(): Look {
  const g = new THREE.Group();
  // The dark through it: a fan from its middle out to its edge.
  const fillGeo = new THREE.BufferGeometry();
  const fillPos = new Float32Array((T_N + 1) * 3);
  const fillIdx: number[] = [];
  for (let i = 0; i < T_N; i++) fillIdx.push(0, 1 + i, 1 + ((i + 1) % T_N));
  fillGeo.setAttribute('position', new THREE.BufferAttribute(fillPos, 3));
  fillGeo.setIndex(fillIdx);
  const fillMat = new THREE.MeshBasicMaterial({ color: '#070002', transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const fill = new THREE.Mesh(fillGeo, fillMat);
  // Its burning edge: a band outward from the rim (white at the rim, its colour beyond, gone at the outside), and a
  // thinner one inward.
  const edgeGeo = new THREE.BufferGeometry();
  const edgePos = new Float32Array(T_N * 3 * 3);
  const edgeCol = new Float32Array(T_N * 3 * 4);
  const edgeIdx: number[] = [];
  for (let i = 0; i < T_N; i++) {
    const a = i * 3;
    const b = ((i + 1) % T_N) * 3;
    edgeIdx.push(a, b, a + 1, b, b + 1, a + 1, a, a + 2, b, b, a + 2, b + 2);
  }
  edgeGeo.setAttribute('position', new THREE.BufferAttribute(edgePos, 3));
  edgeGeo.setAttribute('color', new THREE.BufferAttribute(edgeCol, 4));
  edgeGeo.setIndex(edgeIdx);
  const edgeMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
  const edge = new THREE.Mesh(edgeGeo, edgeMat);
  fill.frustumCulled = edge.frustumCulled = false;
  fill.renderOrder = 1;
  edge.renderOrder = 2;
  // (Shut, it's a line of light.)
  const slitMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
  const slitGlow = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
  const slit = new THREE.Mesh(BAR, slitMat);
  const slit2 = new THREE.Mesh(BAR, slitGlow);
  slit.renderOrder = slit2.renderOrder = 3;
  const flat = new THREE.Group();
  flat.add(fill, edge, slit2, slit);
  // What's seen through it: a black sun ringed in red.
  const ring = new CardSprite(false, 7);
  const haze = new CardSprite(false, 6);
  const wash = new CardSprite(false, 0);
  g.add(wash.mesh, flat, haze.mesh, ring.mesh);
  return {
    obj: g,
    pose(pr, t, camera) {
      const open = clamp(pr.h);
      const L = pr.r * 0.5;
      const W = pr.r * (0.006 + 0.3 * open);
      const jag = pr.m;
      flat.position.set(pr.x, pr.y, pr.z);
      flat.quaternion.copy(camera.quaternion);
      flat.rotateZ(-pr.k);
      c1.set(pr.color);
      const glow = pr.r * (0.03 + 0.035 * open) * (1 + 0.25 * Math.sin(t * 31));
      for (let i = 0; i < T_N; i++) {
        const s = (i / T_N) * Math.PI * 2;
        const sn = Math.sin(s);
        // (Pointed at both ends; torn, its edge is all teeth, and never still.)
        const tooth = jag * open * ((hash(i, 1) - 0.5) * 0.5 + (hash(i, 2) > 0.8 ? 0.45 : 0) + 0.08 * Math.sin(t * 9 + i * 2.3));
        const x = Math.sign(sn) * Math.pow(Math.abs(sn), 1.25) * W * (1 + tooth);
        const y = Math.cos(s) * L * (1 + tooth * 0.25);
        const len = Math.hypot(x, y) || 1;
        const ox = (x / len) * glow * (1 + 2.2 * jag * open * hash(i, 3));
        const oy = (y / len) * glow * (1 + 2.2 * jag * open * hash(i, 3));
        fillPos[(1 + i) * 3] = x;
        fillPos[(1 + i) * 3 + 1] = y;
        const e = i * 9;
        edgePos[e] = x;
        edgePos[e + 1] = y;
        edgePos[e + 3] = x + ox;
        edgePos[e + 4] = y + oy;
        edgePos[e + 6] = x - ox * 0.35;
        edgePos[e + 7] = y - oy * 0.35;
        const k = i * 12;
        const flick = 0.75 + 0.25 * Math.sin(t * 23 + i * 1.9);
        edgeCol[k] = edgeCol[k + 1] = edgeCol[k + 2] = 1;
        edgeCol[k] = 1;
        edgeCol[k + 1] = 0.82 + 0.18 * c1.g;
        edgeCol[k + 2] = 0.8 + 0.2 * c1.b;
        edgeCol[k + 3] = pr.a * flick;
        edgeCol[k + 4] = c1.r;
        edgeCol[k + 5] = c1.g;
        edgeCol[k + 6] = c1.b;
        edgeCol[k + 7] = 0;
        edgeCol[k + 8] = c1.r;
        edgeCol[k + 9] = c1.g;
        edgeCol[k + 10] = c1.b;
        edgeCol[k + 11] = 0;
      }
      fillGeo.attributes.position.needsUpdate = true;
      edgeGeo.attributes.position.needsUpdate = true;
      edgeGeo.attributes.color.needsUpdate = true;
      fillMat.opacity = pr.a;
      edgeMat.opacity = 1;
      const shut = clamp(1 - open * 5) * pr.a;
      slit.visible = slit2.visible = shut > 0.01;
      slit.scale.set(pr.r * 0.022, pr.r * 1.02, 1);
      slit2.scale.set(pr.r * 0.09, pr.r * 1.08, 1);
      slitMat.opacity = shut;
      slitGlow.color.copy(c1);
      slitGlow.opacity = shut * 0.6;
      // (The sun shows once the gap is wide enough to hold it.)
      const near = clamp((60 - pr.r) / 30);
      const sun = clamp((open - 0.3) / 0.4) * pr.a * near;
      const size = W * 1.15;
      ring.show('ring', pr.x, pr.y, pr.z, size, '#ff2a30', sun, camera, { hot: 0.9 });
      haze.show('light', pr.x, pr.y, pr.z, size * 1.5, pr.color, sun * 0.4, camera, { hot: 0.2 });
      wash.show('light', pr.x, pr.y, pr.z, pr.r * (0.5 + 0.9 * open), pr.color, pr.a * 0.55 * near, camera, { hot: 0.4 });
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// The black sun.

const DISC = new THREE.CircleGeometry(0.5, 40);

function eclipse(): Look {
  const g = new THREE.Group();
  const discMat = new THREE.MeshBasicMaterial({ color: '#050001', transparent: true, depthWrite: false, fog: false });
  const disc = new THREE.Mesh(DISC, discMat);
  disc.renderOrder = 3;
  const barMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const bar = new THREE.Mesh(BAR, barMat);
  const barGlow = new THREE.Mesh(BAR, barMat);
  bar.renderOrder = barGlow.renderOrder = 2;
  bar.frustumCulled = barGlow.frustumCulled = disc.frustumCulled = false;
  const glow = new CardSprite(false, 2);
  const corona = new CardSprite(false, 2);
  const ring = new CardSprite(false, 4);
  const ring2 = new CardSprite(false, 4);
  g.add(glow.mesh, corona.mesh, bar, barGlow, disc, ring.mesh, ring2.mesh);
  return {
    obj: g,
    pose(pr, t, camera) {
      const beat = 1 + 0.02 * Math.sin(t * 2.4);
      // (`m` set: no sun, only the horizon.)
      const sunA = pr.m > 0 ? 0 : pr.a;
      disc.visible = sunA > 0.003;
      disc.position.set(pr.x, pr.y, pr.z);
      disc.quaternion.copy(camera.quaternion);
      disc.scale.setScalar(pr.r * 0.97);
      discMat.opacity = sunA;
      glow.show('light', pr.x, pr.y, pr.z, pr.r * 3.2 * beat, pr.color, sunA * 0.5, camera, { hot: 0.2 });
      corona.show('ragged', pr.x, pr.y, pr.z, pr.r * 1.75 * beat, pr.color, sunA * 0.55, camera, { rot: t * 0.15, hot: 0.45 });
      ring.show('ring', pr.x, pr.y, pr.z, pr.r * 1.07, '#ff3038', sunA, camera, { hot: 1 });
      ring2.show('thickRing', pr.x, pr.y, pr.z, pr.r * 1.1, pr.color, sunA * 0.6, camera, { hot: 0.5 });
      // The line of the horizon under it, from one side of the world to the other.
      bar.visible = barGlow.visible = pr.k > 0.01;
      if (bar.visible) {
        const y = pr.y - pr.h;
        bar.position.set(pr.x, y, pr.z);
        bar.quaternion.copy(camera.quaternion);
        bar.scale.set(pr.r * pr.k, pr.r * 0.012, 1);
        barGlow.position.copy(bar.position);
        barGlow.quaternion.copy(bar.quaternion);
        barGlow.scale.set(pr.r * pr.k, pr.r * 0.07, 1);
        barMat.color.set(pr.color).multiplyScalar(0.55 * pr.a);
      }
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// A hand of shadow on an arm of black strands.

const STRANDS = 11;
const C_SEGS = 14;
const STRAND = new THREE.CylinderGeometry(0.5, 0.5, 1, 5, 1, true).translate(0, 0.5, 0);
const bit = (geo: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
  const g = geo.scale(sx, sy, sz).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz))).translate(x, y, z);
  return g.index ? g.toNonIndexed() : g;
};
/** The hand, 1 long from wrist to fingertip, reaching along +y, its palm toward +z: a narrow palm, and five long
    fingers bent to hook, each ending in a talon. */
const HAND = (() => {
  const parts: THREE.BufferGeometry[] = [bit(new THREE.SphereGeometry(0.2, 8, 6), 0, 0.2, 0, 0, 0, 0, 1.1, 1.2, 0.5)];
  const finger = (x: number, y: number, splay: number, len: number) => {
    // (Three joints, each bent further in toward the palm.)
    let px = x;
    let py = y;
    let pz = 0;
    let bend = -0.15;
    for (let j = 0; j < 3; j++) {
      const l = len * [0.42, 0.34, 0.36][j];
      const r0 = 0.05 - j * 0.012;
      const geo = j === 2 ? new THREE.ConeGeometry(r0, l, 5).translate(0, l / 2, 0) : new THREE.CylinderGeometry(r0 * 0.8, r0, l, 5).translate(0, l / 2, 0);
      parts.push(bit(geo, px, py, pz, bend, 0, -splay));
      const dy = Math.cos(bend) * l;
      const dz = Math.sin(bend) * l;
      px += Math.sin(splay) * dy;
      py += Math.cos(splay) * dy;
      pz += dz;
      bend += 0.62;
    }
  };
  finger(-0.17, 0.3, -0.42, 0.62);
  finger(-0.07, 0.38, -0.14, 0.76);
  finger(0.03, 0.4, 0.05, 0.8);
  finger(0.12, 0.37, 0.24, 0.72);
  finger(0.2, 0.18, 0.85, 0.5);
  return mergeGeometries(parts)!;
})();

function claw(): Look {
  const g = new THREE.Group();
  const dark = new THREE.MeshLambertMaterial({ color: '#150609', emissive: '#0c0204', transparent: true, fog: false });
  const arm = new THREE.InstancedMesh(STRAND, dark, STRANDS * C_SEGS);
  arm.frustumCulled = false;
  const hand = new THREE.Mesh(HAND, dark);
  const grip = new CardSprite(false, 6);
  g.add(arm, hand, grip.mesh);
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= C_SEGS; i++) pts.push(new THREE.Vector3());
  return {
    obj: g,
    pose(pr, t, camera) {
      const side = pr.m < 0 ? -1 : 1;
      // The way it comes: up and out from the root, over, and down onto what it takes hold of.
      v1.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z);
      const reach = v1.length() || 1;
      fw.copy(v1).divideScalar(reach);
      sd.crossVectors(fw, UP);
      if (sd.lengthSq() < 1e-4) sd.set(1, 0, 0);
      sd.normalize().multiplyScalar(side);
      nm.set(pr.nx, pr.ny, pr.nz);
      if (nm.lengthSq() < 1e-4) nm.set(0, -1, 0);
      nm.normalize();
      const size = pr.r;
      // (The wrist: back from the grip, away from the palm.)
      const wx = pr.tx - nm.x * size * 0.45 - fw.x * size * 0.45;
      const wy = pr.ty - nm.y * size * 0.45 - fw.y * size * 0.45;
      const wz = pr.tz - nm.z * size * 0.45 - fw.z * size * 0.45;
      const ax = pr.x + fw.x * reach * 0.3 + sd.x * reach * 0.22;
      const ay = pr.y + pr.h + fw.y * reach * 0.3;
      const az = pr.z + fw.z * reach * 0.3 + sd.z * reach * 0.22;
      const bx = wx - fw.x * reach * 0.3 - nm.x * size * 0.9;
      const by = wy + pr.h * 0.6 - nm.y * size * 0.9;
      const bz = wz - fw.z * reach * 0.3 - nm.z * size * 0.9;
      let n = 0;
      for (let s = 0; s < STRANDS; s++) {
        // (Most run together in a rope; a few hang loose from it.)
        const loose = s >= STRANDS - 3;
        const spread = loose ? 0.5 + 0.5 * hash(s, 4) : 0.2;
        const ph = hash(s, 5) * 6.28;
        for (let i = 0; i <= C_SEGS; i++) {
          const k = i / C_SEGS;
          const a = (1 - k) ** 3;
          const b = 3 * (1 - k) ** 2 * k;
          const c = 3 * (1 - k) * k * k;
          const d = k ** 3;
          const fat = Math.sin(k * Math.PI) * size * spread;
          const wob = ph + k * (loose ? 5 : 9) + t * (loose ? 1.3 : 0.6);
          pts[i].set(
            a * pr.x + b * ax + c * bx + d * wx + (sd.x * Math.cos(wob) + UP.x * Math.sin(wob)) * fat,
            a * pr.y + b * ay + c * by + d * wy + Math.sin(wob) * fat - (loose ? Math.sin(k * Math.PI) * size * 0.9 : 0),
            a * pr.z + b * az + c * bz + d * wz + sd.z * Math.cos(wob) * fat,
          );
        }
        const thick = size * (loose ? 0.035 : 0.17) * (loose ? 1 : 0.7 + 0.5 * hash(s, 6));
        for (let i = 0; i < C_SEGS; i++) {
          v2.subVectors(pts[i + 1], pts[i]);
          const l = v2.length() || 0.001;
          q1.setFromUnitVectors(UP, v2.divideScalar(l));
          sc.set(thick, l * 1.06, thick);
          m4.compose(pts[i], q1, sc);
          arm.setMatrixAt(n++, m4);
        }
      }
      arm.instanceMatrix.needsUpdate = true;
      // The hand: reaching the way the arm ends, its palm toward what it holds.
      v2.set(pr.tx - wx, pr.ty - wy, pr.tz - wz).normalize();
      v3.copy(nm).addScaledVector(v2, -nm.dot(v2)).normalize();
      v1.crossVectors(v2, v3);
      m4.makeBasis(v1, v2, v3);
      hand.quaternion.setFromRotationMatrix(m4);
      hand.position.set(wx, wy, wz);
      hand.scale.set(size * side, size, size);
      dark.opacity = pr.a;
      grip.show('light', pr.tx, pr.ty, pr.tz, size * 1.5, pr.color, pr.a * pr.k * 0.8, camera, { hot: 0.6 });
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// The great blade.

/** 1 long from pommel to point along +y, about 0.16 across the blade: a grip, a guard of crystal thorns, and a broad
    blade whose edges are all barbs, like a feather of glass. */
const GREATBLADE = (() => {
  const parts: THREE.BufferGeometry[] = [];
  parts.push(bit(new THREE.CylinderGeometry(0.012, 0.012, 0.13, 6), 0, 0.065, 0));
  parts.push(bit(new THREE.OctahedronGeometry(0.03), 0, 0.0, 0));
  for (const s of [1, -1]) {
    parts.push(bit(new THREE.ConeGeometry(0.022, 0.13, 4).translate(0, 0.065, 0), 0, 0.14, 0, 0, 0, -s * 1.15));
    parts.push(bit(new THREE.ConeGeometry(0.016, 0.09, 4).translate(0, 0.045, 0), 0, 0.15, 0, 0, 0, -s * 0.55));
  }
  // The blade: a long diamond, flat.
  parts.push(bit(new THREE.CylinderGeometry(0.004, 0.075, 0.84, 4).translate(0, 0.42, 0), 0, 0.15, 0, 0, 0, 0, 1, 1, 0.22));
  // Its barbs: up both edges, swept toward the point, smaller as they go.
  const BARBS = 9;
  for (let i = 0; i < BARBS; i++) {
    const k = i / (BARBS - 1);
    const y = 0.2 + k * 0.62;
    const w = 0.07 * (1 - k * 0.85);
    const len = 0.17 * (1 - k * 0.55) * (0.8 + 0.4 * hash(i, 7));
    for (const s of [1, -1]) parts.push(bit(new THREE.ConeGeometry(0.02 * (1 - k * 0.5), len, 4).translate(0, len / 2, 0), s * w * 0.6, y, 0, 0, 0, -s * (0.5 + 0.2 * hash(i + (s > 0 ? 0 : 20), 8)), 1, 1, 0.35));
  }
  return mergeGeometries(parts)!;
})();

function greatblade(lent: Lent): Look {
  const g = new THREE.Group();
  const body = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#000000', transparent: true, fog: false, flatShading: true });
  const rim = lent.softMat(1.2, 1.4);
  const hold = new THREE.Group();
  const blade = new THREE.Mesh(GREATBLADE, body);
  const halo = new THREE.Mesh(GREATBLADE, rim);
  halo.scale.set(1.5, 1.01, 2.6);
  blade.renderOrder = halo.renderOrder = 4;
  hold.add(blade, halo);
  const wash = new CardSprite();
  g.add(hold, wash.mesh);
  return {
    obj: g,
    pose(pr, t, camera) {
      v1.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z);
      const len = v1.length() || 0.001;
      hold.position.set(pr.x, pr.y, pr.z);
      hold.quaternion.setFromUnitVectors(UP, v1.divideScalar(len));
      hold.rotateY(pr.h);
      // (`r` is how broad it is beside how long: 1 is its own proportions.)
      hold.scale.set(len * pr.r, len, len * pr.r);
      c1.set(pr.color);
      body.color.copy(c1).multiplyScalar(0.35);
      body.emissive.copy(c1).multiplyScalar(0.55 + 0.12 * Math.sin(t * 17));
      body.opacity = pr.a;
      lent.setSoft(rim, pr.color, pr.a * 0.55);
      wash.show('light', pr.x + v1.x * len * 0.55, pr.y + v1.y * len * 0.55, pr.z + v1.z * len * 0.55, len * 1.1, pr.color, pr.a * 0.3, camera, { hot: 0.3 });
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// The world breaking like glass.

const SHARDS = 64;
const SHARD = (() => {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.3, 0, 0.6, -0.15, 0, 0.05, 0.55, 0]), 3));
  geo.computeVertexNormals();
  return geo;
})();

function shards(): Look {
  const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const mesh = new THREE.InstancedMesh(SHARD, mat, SHARDS);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  const tint = new THREE.Color();
  const e = new THREE.Euler();
  return {
    obj: mesh,
    pose(pr, t, camera) {
      const fly = pr.h;
      for (let i = 0; i < SHARDS; i++) {
        // (Each starts somewhere on a shell round the middle and is thrown out from it, turning as it goes; a few come
        // straight at the lens.)
        const a = hash(i, 1) * Math.PI * 2;
        const up = hash(i, 2) * 1.5 - 0.35;
        const far = pr.r * (0.35 + 0.65 * hash(i, 3)) * (0.4 + 1.6 * fly * (0.5 + hash(i, 4)));
        v1.set(Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up)).multiplyScalar(far).add(v2.set(pr.x, pr.y, pr.z));
        e.set(hash(i, 5) * 6 + t * (1 + 3 * hash(i, 6)), hash(i, 7) * 6 + t * (0.6 + 2 * hash(i, 8)), hash(i, 9) * 6);
        q1.setFromEuler(e);
        const s = pr.r * (0.03 + 0.08 * hash(i, 10)) * (hash(i, 11) > 0.85 ? 1.8 : 1);
        sc.set(s, s, s);
        m4.compose(v1, q1, sc);
        mesh.setMatrixAt(i, m4);
        // (Catching the light as it turns: now white, now the colour of what's behind the world.)
        v3.set(0, 0, 1).applyQuaternion(q1);
        const lit = Math.abs(v3.dot(v2.subVectors(camera.position, v1).normalize()));
        tint.set(pr.color).multiplyScalar(0.3).lerp(c1.set('#ffffff'), Math.pow(lit, 7));
        mesh.setColorAt(i, tint);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mat.opacity = pr.a;
    },
  };
}
