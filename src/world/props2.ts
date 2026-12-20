/* More props for the stage (see cutscene.ts): what the arms and the newer spells are drawn with. A chain of light, an
   arrow of it, a blade of force, a paper seal, a whirlwind, and the weapons themselves grown huge and made of light
   (the meshes are the hero's own, from the weapons pack). Each is posed afresh every frame from its CutProp. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { CutProp, PropKind } from './cutaway';
import { CardSprite } from './fxkit';
import { modelNow } from './models';

export interface Look {
  obj: THREE.Object3D;
  pose(pr: CutProp, t: number, camera: THREE.Camera, cut: { yaw: number }): void;
}
/** What cutscene.ts lends: its soft glowing material, and a way to stretch a mesh from one point to another. */
export interface Lent {
  softMat(rim: number, pow?: number): THREE.ShaderMaterial;
  setSoft(m: THREE.ShaderMaterial, color: THREE.ColorRepresentation, alpha: number): void;
  span(o: THREE.Object3D, x: number, y: number, z: number, tx: number, ty: number, tz: number, w: number): void;
}

const UP = new THREE.Vector3(0, 1, 0);
const WHITE = new THREE.Color('#ffffff');
const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const v3 = new THREE.Vector3();
const v4 = new THREE.Vector3();
const q1 = new THREE.Quaternion();
const q2 = new THREE.Quaternion();
const m4 = new THREE.Matrix4();
const one = new THREE.Vector3(1, 1, 1);

const LINKS = 56;
const LINK = new THREE.TorusGeometry(0.5, 0.15, 6, 12).scale(0.72, 1, 1);
const SHAFT = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).translate(0, 0.5, 0);
const HEAD = new THREE.ConeGeometry(1, 1, 4).translate(0, 0.5, 0);
const VANE = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
/** A crescent lying in the x-y plane, its horns back along -y, its belly forward along +y. */
const MOON = (() => {
  const s = new THREE.Shape();
  s.absarc(0, 0, 1, Math.PI * 0.08, Math.PI * 0.92, false);
  s.absarc(0, -0.62, 1.18, Math.PI * 0.82, Math.PI * 0.18, true);
  return new THREE.ShapeGeometry(s, 20);
})();
const SLIP = new THREE.PlaneGeometry(0.42, 1);
const INK = new THREE.PlaneGeometry(0.14, 0.72);
const FUNNEL = new THREE.CylinderGeometry(1, 0.16, 1, 20, 6, true).translate(0, 0.5, 0);

const isArm = (k: PropKind): k is 'scythe' | 'fist' | 'spear' | 'hammer' | 'dagger' => k === 'scythe' || k === 'fist' || k === 'spear' || k === 'hammer' || k === 'dagger';
/** Which piece of the weapons pack each great weapon is, and how long it is as modelled (so `r` can be its length). */
const PIECE = { scythe: 'scythe', fist: 'fistR', spear: 'spear', hammer: 'hammerGreat', dagger: 'dagger' } as const;

export function lookFor(kind: PropKind, lent: Lent): Look | null {
  if (kind === 'chain') return chain(lent);
  if (kind === 'arrow') return arrow(lent);
  if (kind === 'crescent') return crescent(lent);
  if (kind === 'seal') return seal(false);
  if (kind === 'tag') return seal(true);
  if (kind === 'twister') return twister(lent);
  if (kind === 'crag') return crag();
  if (isArm(kind)) return great(kind, lent);
  if (kind === 'beast') return beast(lent);
  if (kind === 'titan') return titan();
  if (kind === 'serpent') return serpent();
  if (kind === 'bow') return bigBow(lent);
  if (kind === 'planet') return planet();
  return null;
}

/** A chain from (x,y,z) to (tx,ty,tz): links `r` long, alternately turned, hanging slack by `h` and never quite still. */
function chain(lent: Lent): Look {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, fog: false });
  const links = new THREE.InstancedMesh(LINK, mat, LINKS);
  links.frustumCulled = false;
  const haloMat = lent.softMat(0, 0.7);
  const halo = new THREE.Mesh(SHAFT, haloMat);
  halo.renderOrder = 5;
  const glint = new CardSprite();
  g.add(links, halo, glint.mesh);
  const c = new THREE.Color();
  const hsl = { h: 0, s: 0, l: 0 };
  return {
    obj: g,
    pose(pr, t, camera) {
      const L = Math.hypot(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z);
      const n = Math.max(2, Math.min(LINKS, Math.round(L / (pr.r * 0.78))));
      const at = (k: number, out: THREE.Vector3) => {
        const sag = Math.sin(k * Math.PI) * pr.h;
        return out.set(pr.x + (pr.tx - pr.x) * k + Math.sin(t * 9 + k * 11) * sag * 0.25, pr.y + (pr.ty - pr.y) * k - sag + Math.sin(t * 13 + k * 7) * sag * 0.15, pr.z + (pr.tz - pr.z) * k + Math.cos(t * 8 + k * 9) * sag * 0.25);
      };
      for (let i = 0; i < n; i++) {
        at(i / n, v1);
        at((i + 1) / n, v2);
        v3.subVectors(v2, v1).normalize();
        q1.setFromUnitVectors(UP, v3);
        if (i % 2) q1.multiply(q2.setFromAxisAngle(UP, Math.PI / 2));
        m4.compose(v1.add(v2).multiplyScalar(0.5), q1, one.set(pr.r, pr.r, pr.r));
        links.setMatrixAt(i, m4);
      }
      links.count = n;
      links.instanceMatrix.needsUpdate = true;
      // (A chain of light is paled toward white; a dark one, a claw of shadow, stays dark in a glow of its own hue.)
      c.set(pr.color).getHSL(hsl);
      const dark = hsl.l < 0.2;
      mat.color.set(pr.color).lerp(WHITE, dark ? 0 : 0.45);
      mat.opacity = pr.a;
      if (dark) c.setHSL(hsl.h, 1, 0.45);
      lent.span(halo, pr.x, pr.y, pr.z, pr.tx, pr.ty, pr.tz, pr.r * (dark ? 1.6 : 0.9));
      lent.setSoft(haloMat, c, pr.a * (dark ? 0.8 : 0.5));
      glint.show('glint', pr.tx, pr.ty, pr.tz, pr.r * 5, c, pr.a * 0.9, camera, { rot: t * 4, hot: 1 });
    },
  };
}

/** An arrow of light: its point at (x,y,z), flying toward (tx,ty,tz), `h` long and `r` thick. */
function arrow(lent: Lent): Look {
  const g = new THREE.Group();
  const coreMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, fog: false });
  const core = new THREE.Mesh(SHAFT, coreMat);
  const head = new THREE.Mesh(HEAD, coreMat);
  const tailMat = lent.softMat(0, 1.1);
  const tail = new THREE.Mesh(SHAFT, tailMat);
  tail.renderOrder = 5;
  const vaneMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
  const vanes = [new THREE.Mesh(VANE, vaneMat), new THREE.Mesh(VANE, vaneMat)];
  const glint = new CardSprite();
  g.add(core, head, tail, ...vanes, glint.mesh);
  return {
    obj: g,
    pose(pr, t, camera) {
      const d = v1.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z);
      if (d.lengthSq() < 1e-6) d.set(0, 0, 1);
      d.normalize();
      const L = Math.max(0.05, pr.h);
      const bx = pr.x - d.x * L;
      const by = pr.y - d.y * L;
      const bz = pr.z - d.z * L;
      lent.span(core, bx, by, bz, pr.x, pr.y, pr.z, pr.r * 0.35);
      lent.span(head, pr.x - d.x * pr.r * 3, pr.y - d.y * pr.r * 3, pr.z - d.z * pr.r * 3, pr.x + d.x * pr.r, pr.y + d.y * pr.r, pr.z + d.z * pr.r, pr.r * 1.3);
      lent.span(tail, bx - d.x * L * 1.6, by - d.y * L * 1.6, bz - d.z * L * 1.6, pr.x, pr.y, pr.z, pr.r * 1.5);
      vanes.forEach((vn, i) => {
        lent.span(vn, bx, by, bz, bx + d.x * L * 0.3, by + d.y * L * 0.3, bz + d.z * L * 0.3, pr.r * 4);
        vn.rotateY(i * Math.PI * 0.5 + t * 14);
      });
      coreMat.color.set(pr.color).lerp(WHITE, 0.8);
      coreMat.opacity = pr.a;
      vaneMat.color.set(pr.color);
      vaneMat.opacity = pr.a * 0.7;
      lent.setSoft(tailMat, pr.color, pr.a * 0.6);
      glint.show('glint', pr.x, pr.y, pr.z, pr.r * 9, pr.color, pr.a * (0.7 + 0.3 * Math.sin(t * 40)), camera, { rot: t * 5, hot: 1 });
    },
  };
}

/** A blade of force flying belly-first toward (tx,ty,tz): `r` from horn to horn, standing upright by `h` (0: lying
    flat, as a sweep throws it; 1: on edge, as a downstroke does). */
function crescent(lent: Lent): Look {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, fog: false, side: THREE.DoubleSide, depthWrite: false });
  const edge = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, fog: false, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const moon = new THREE.Mesh(MOON, mat);
  const glow = new THREE.Mesh(MOON, edge);
  glow.renderOrder = 5;
  moon.renderOrder = 4;
  const wash = new CardSprite();
  g.add(moon, glow, wash.mesh);
  return {
    obj: g,
    pose(pr, t, camera) {
      const d = v1.set(pr.tx - pr.x, 0, pr.tz - pr.z);
      if (d.lengthSq() < 1e-6) d.set(0, 0, 1);
      d.normalize();
      // The shape lies in x-y with its belly along +y: laid flat with the belly along the way it flies, then stood up.
      q1.setFromAxisAngle(UP, Math.atan2(d.x, d.z));
      q2.setFromAxisAngle(v2.set(1, 0, 0), Math.PI / 2);
      q1.multiply(q2);
      q1.multiply(q2.setFromAxisAngle(v2.set(0, 1, 0), pr.h * Math.PI * 0.5));
      for (const m of [moon, glow]) {
        m.position.set(pr.x, pr.y, pr.z);
        m.quaternion.copy(q1);
      }
      moon.scale.setScalar(pr.r * 0.5);
      glow.scale.setScalar(pr.r * 0.5 * (1.14 + 0.05 * Math.sin(t * 30)));
      mat.color.set(pr.color).lerp(WHITE, 0.7);
      mat.opacity = pr.a * 0.95;
      edge.color.set(pr.color);
      edge.opacity = pr.a * 0.55;
      wash.show('light', pr.x, pr.y, pr.z, pr.r * 1.8, pr.color, pr.a * 0.45, camera, { hot: 0.4 });
    },
  };
}

/** A paper seal hanging in the air (or stuck on someone) at (x,y,z): `r` tall, turned to (tx,tz), its ink lit by `h`. */
function seal(thrown: boolean): Look {
  const g = new THREE.Group();
  const paper = new THREE.MeshBasicMaterial({ color: '#f3ead2', transparent: true, side: THREE.DoubleSide, fog: false });
  const ink = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, side: THREE.DoubleSide, fog: false });
  const slip = new THREE.Mesh(SLIP, paper);
  const front = new THREE.Mesh(INK, ink);
  const back = new THREE.Mesh(INK, ink);
  front.position.z = 0.01;
  back.position.z = -0.01;
  const tag = new THREE.Group();
  const leaf = new THREE.Group();
  leaf.add(slip, front, back);
  tag.add(leaf);
  tag.rotation.order = 'YXZ';
  const halo = new CardSprite();
  g.add(tag, halo.mesh);
  return {
    obj: g,
    pose(pr, t, camera) {
      tag.position.set(pr.x, pr.y, pr.z);
      tag.scale.setScalar(pr.r);
      const dx = pr.tx - pr.x;
      const dz = pr.tz - pr.z;
      const yaw = Math.abs(dx) + Math.abs(dz) > 1e-3 ? Math.atan2(dx, dz) : t * 2 + pr.x;
      if (thrown) {
        // Thrown, it flies as a card does: flat, its top end leading and riding a little high (so whoever threw it sees
        // its face and not only its edge), rocking about its length.
        tag.rotation.set(Math.PI / 2 - Math.atan2(pr.ty - pr.y, Math.hypot(dx, dz)) - 0.4, yaw, 0);
        leaf.rotation.y = Math.sin(t * 11 + pr.x) * 0.4;
      } else tag.rotation.set(Math.sin(t * 5 + pr.x) * 0.12, yaw, Math.sin(t * 4 + pr.z) * 0.1);
      paper.opacity = pr.a;
      ink.color.set(pr.color).lerp(WHITE, 0.5 * pr.h);
      ink.opacity = pr.a;
      halo.show('light', pr.x, pr.y, pr.z, pr.r * (1.6 + pr.h * 2.4), pr.color, pr.a * (0.25 + pr.h * 0.6), camera, { hot: 0.5 });
    },
  };
}

/** A whirlwind standing on (x,y,z): `r` across at its top, `h` tall, turning. */
function twister(lent: Lent): Look {
  const g = new THREE.Group();
  const mats = [lent.softMat(1, 1), lent.softMat(1, 1)];
  const cones = mats.map((m) => new THREE.Mesh(FUNNEL, m));
  cones.forEach((c) => (c.renderOrder = 4));
  const swirls = [0, 1, 2, 3, 4].map(() => new CardSprite(false, 5));
  g.add(...cones, ...swirls.map((s) => s.mesh));
  return {
    obj: g,
    pose(pr, t, camera) {
      cones.forEach((c, i) => {
        const lean = 0.12 * Math.sin(t * 2.2 + i * 2);
        c.position.set(pr.x + lean * pr.r, pr.y, pr.z + 0.1 * Math.cos(t * 1.7 + i) * pr.r);
        c.scale.set(pr.r * (i ? 0.62 : 1), pr.h * (i ? 0.92 : 1), pr.r * (i ? 0.62 : 1));
        c.rotation.set(lean * 0.5, t * (i ? -9 : 6), 0);
        lent.setSoft(mats[i], pr.color, pr.a * (i ? 0.75 : 0.55));
      });
      swirls.forEach((s, i) => {
        const k = (i + 0.5) / swirls.length;
        s.show('swirl', pr.x, pr.y + pr.h * k, pr.z, pr.r * 2.3 * (0.25 + 0.75 * k), pr.color, pr.a * 0.8, camera, { face: 'ground', rot: t * (7 - i) + i * 1.3, hot: 0.7 });
      });
    },
  };
}

const STONE = new THREE.ConeGeometry(1, 1, 5, 2).translate(0, 0.5, 0);
/** A spike of rock: dark stone, faceted, lit a little from within by what raised it. */
function crag(): Look {
  const mat = new THREE.MeshPhongMaterial({ color: '#6b5642', emissive: '#000000', emissiveIntensity: 0.35, specular: '#222222', shininess: 12, flatShading: true, transparent: true });
  const rock = new THREE.Mesh(STONE, mat);
  const g = new THREE.Group();
  g.add(rock);
  return {
    obj: g,
    pose(pr) {
      const dx = pr.tx - pr.x;
      const dz = pr.tz - pr.z;
      const lean = Math.hypot(dx, dz);
      v1.set(lean > 1e-3 ? (dx / lean) * 0.35 : 0, 1, lean > 1e-3 ? (dz / lean) * 0.35 : 0).normalize();
      rock.position.set(pr.x, pr.y - 0.2, pr.z);
      rock.quaternion.setFromUnitVectors(UP, v1).multiply(q2.setFromAxisAngle(UP, pr.x * 1.7 + pr.z));
      rock.scale.set(pr.r, Math.max(0.01, pr.h), pr.r);
      mat.emissive.set(pr.color);
      mat.opacity = pr.a;
    },
  };
}

/** One of the weapons, grown huge and made of light: its grip at (x,y,z), its length toward (tx,ty,tz), `r` long,
    turned about its own length by `h`. */
function great(kind: 'scythe' | 'fist' | 'spear' | 'hammer' | 'dagger', lent: Lent): Look {
  const g = new THREE.Group();
  const src = modelNow('weapons')?.scene.getObjectByName(PIECE[kind]) as THREE.Mesh | undefined;
  const geo = src?.isMesh ? src.geometry : new THREE.BoxGeometry(0.3, 2, 0.3).translate(0, 0.6, 0);
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  // (A fist is thrown knuckles first: they're at the far end of its own -x. The rest run up their y.)
  const long = kind === 'fist' ? bb.max.x - bb.min.x : bb.max.y - bb.min.y;
  const bodyMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, fog: false });
  const rimMat = lent.softMat(1, 1);
  const body = new THREE.Mesh(geo, bodyMat);
  const rim = new THREE.Mesh(geo, rimMat);
  rim.renderOrder = 5;
  const hold = new THREE.Group();
  hold.add(body, rim);
  // (A fist is turned in pose, below; set back along its length so it spans the same stretch, knuckles foremost.)
  if (kind === 'fist') hold.position.x = -(bb.min.x + bb.max.x);
  const wash = new CardSprite();
  const turn = new THREE.Group();
  turn.add(hold);
  g.add(turn, wash.mesh);
  return {
    obj: g,
    pose(pr, t, camera) {
      const d = v1.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z);
      if (d.lengthSq() < 1e-6) d.set(0, 1, 0);
      d.normalize();
      turn.position.set(pr.x, pr.y, pr.z);
      if (kind === 'fist') {
        // A fist flies as it was thrown: knuckles first, the back of the hand up (the way up, however it's going), fingers
        // curled under. (The model's -x is its knuckles, its y the back of its hand, as it's worn.) Steeply down, as
        // in a blow from above, the back of the hand faces the way it's going across the ground.
        const steep = Math.abs(d.y);
        v2.set(d.x, 0, d.z);
        if (v2.lengthSq() < 1e-6) v2.set(0, 0, 1);
        v2.normalize().multiplyScalar(steep).addScaledVector(UP, 1 - steep);
        v2.addScaledVector(d, -v2.dot(d)).normalize();
        m4.makeBasis(v3.copy(d).negate(), v2, v4.crossVectors(v2, d));
        turn.quaternion.setFromRotationMatrix(m4);
      } else turn.quaternion.setFromUnitVectors(UP, d).multiply(q2.setFromAxisAngle(UP, pr.h));
      const s = pr.r / long;
      turn.scale.setScalar(s);
      rim.scale.setScalar(1.05);
      bodyMat.color.set(pr.color).lerp(WHITE, 0.55 + 0.1 * Math.sin(t * 20));
      bodyMat.opacity = pr.a * 0.92;
      lent.setSoft(rimMat, pr.color, pr.a * 0.9);
      // (The light it stands in: less of it round the thin ones, which come by the half dozen.)
      const thin = kind === 'spear' || kind === 'dagger' ? 0.55 : 1;
      wash.show('light', pr.x + d.x * pr.r * 0.5, pr.y + d.y * pr.r * 0.5, pr.z + d.z * pr.r * 0.5, pr.r * 1.6 * thin, pr.color, pr.a * 0.4 * thin, camera, { hot: 0.4 });
    },
  };
}

/** The flame beast's body, one unit tall, facing +z, risen to the waist out of y = 0: a broad chest, arms down to the
    ground in front, a horned head with a mane of flame swept back off it. (Its lower jaw is apart, to open.) Built of
    rough shapes on purpose: it's seen through its own fire. */
const BEAST = (() => {
  const parts: THREE.BufferGeometry[] = [];
  const at = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) => parts.push(g.scale(sx, sy, sz).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz))).translate(x, y, z));
  at(new THREE.CylinderGeometry(0.24, 0.17, 0.42, 7).translate(0, 0.21, 0), 0, 0, 0);
  at(new THREE.SphereGeometry(0.24, 9, 7), 0, 0.47, 0.02, 0, 0, 1.25, 0.95, 0.9);
  at(new THREE.SphereGeometry(0.1, 7, 5), 0, 0.64, 0.08, 0, 0, 1, 1.1, 1);
  at(new THREE.SphereGeometry(0.17, 9, 7), 0, 0.8, 0.13, 0, 0, 1, 0.88, 1.12);
  at(new THREE.CylinderGeometry(0.07, 0.1, 0.24, 5), 0, 0.77, 0.33, Math.PI / 2 + 0.1);
  for (const s of [1, -1]) {
    // Horns, back and out; arms from the shoulder down to the ground, a little forward; three claws on each.
    at(new THREE.ConeGeometry(0.04, 0.34, 5).translate(0, 0.17, 0), s * 0.1, 0.9, 0.08, -0.85, -s * 0.55);
    at(new THREE.SphereGeometry(0.09, 7, 5), s * 0.27, 0.55, 0.04);
    at(new THREE.CylinderGeometry(0.075, 0.055, 0.56, 6).translate(0, -0.28, 0), s * 0.29, 0.55, 0.04, 0.35, s * 0.18);
    for (let k = -1; k <= 1; k++) at(new THREE.ConeGeometry(0.018, 0.09, 4).translate(0, 0.045, 0), s * 0.38 + k * 0.03, 0.05, 0.27, Math.PI / 2, 0);
    at(new THREE.SphereGeometry(0.03, 6, 4), s * 0.08, 0.84, 0.27);
  }
  for (let i = 0; i < 6; i++) at(new THREE.ConeGeometry(0.05 - i * 0.004, 0.26, 5).translate(0, 0.13, 0), 0, 0.88 - i * 0.07, 0.02 - i * 0.05, -1.25 - i * 0.08, (i % 2 ? 1 : -1) * 0.2);
  return mergeGeometries(parts.map((g) => g.toNonIndexed()))!;
})();
const JAW = new THREE.CylinderGeometry(0.05, 0.085, 0.24, 5).rotateX(Math.PI / 2).translate(0, -0.035, 0.14);
const EYE = new THREE.SphereGeometry(0.038, 6, 4);

/** A beast of flame: a glow at its edges, a hotter heart, eyes like coals, and a wash of light round it. */
function beast(lent: Lent): Look {
  const g = new THREE.Group();
  const rimMat = lent.softMat(1, 0.8);
  // (The heart is laid over the world, not added to it: against a bright sky an added glow is all but lost.)
  const heartMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7, depthWrite: false, fog: false });
  const DEEP = new THREE.Color('#5a0e00');
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#fff6c8', fog: false });
  const body = new THREE.Group();
  const shell = new THREE.Mesh(BEAST, rimMat);
  const heart = new THREE.Mesh(BEAST, heartMat);
  heart.scale.setScalar(0.94);
  heart.position.set(0, 0.02, 0.01);
  shell.renderOrder = heart.renderOrder = 5;
  const hinge = new THREE.Group();
  hinge.position.set(0, 0.71, 0.16);
  const jaw = new THREE.Mesh(JAW, rimMat);
  jaw.renderOrder = 5;
  hinge.add(jaw);
  const eyes = [1, -1].map((s) => {
    const e = new THREE.Mesh(EYE, eyeMat);
    e.position.set(s * 0.08, 0.845, 0.285);
    return e;
  });
  body.add(shell, heart, hinge, ...eyes);
  const wash = new CardSprite();
  g.add(body, wash.mesh);
  return {
    obj: g,
    pose(pr, t, camera, cut) {
      const dx = pr.tx - pr.x;
      const dz = pr.tz - pr.z;
      const yaw = dx * dx + dz * dz > 1e-4 ? Math.atan2(dx, dz) : cut.yaw;
      // (It never quite holds still: it breathes, and its fire licks up it.)
      const breathe = 1 + 0.03 * Math.sin(t * 3.1) + 0.015 * Math.sin(t * 11);
      body.position.set(pr.x, pr.y, pr.z);
      body.rotation.set(0.04 * Math.sin(t * 1.7), yaw, 0.03 * Math.sin(t * 2.3));
      body.scale.set(pr.r * breathe, pr.r * (2 - breathe), pr.r * breathe);
      hinge.rotation.x = 0.75 * pr.h;
      heartMat.color.set(pr.color).lerp(DEEP, 0.3 + 0.08 * Math.sin(t * 17));
      heartMat.opacity = pr.a * 0.72;
      lent.setSoft(rimMat, pr.color, pr.a);
      eyeMat.color.set('#fff6c8');
      eyeMat.transparent = pr.a < 1;
      eyeMat.opacity = pr.a;
      wash.show('light', pr.x, pr.y + pr.r * 0.55, pr.z, pr.r * 1.3, pr.color, pr.a * 0.18, camera, { hot: 0.3 });
    },
  };
}

/** The flame beast's shape in stone: a titan of rock, dark and faceted, its eyes burning and a glow in the cracks of it.
    It leans forward to look down at what it's looking at (toward (tx,ty,tz)). */
function titan(): Look {
  const g = new THREE.Group();
  const stone = new THREE.MeshLambertMaterial({ color: '#7a6a58', emissive: '#000000', flatShading: true, transparent: true });
  const glowMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.BackSide });
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#fff2c0', fog: false, transparent: true });
  const body = new THREE.Group();
  const shell = new THREE.Mesh(BEAST, stone);
  const rim = new THREE.Mesh(BEAST, glowMat);
  rim.scale.setScalar(1.04);
  rim.renderOrder = 4;
  const hinge = new THREE.Group();
  hinge.position.set(0, 0.71, 0.16);
  hinge.add(new THREE.Mesh(JAW, stone));
  const eyes = [1, -1].map((s) => {
    const e = new THREE.Mesh(EYE, eyeMat);
    e.position.set(s * 0.08, 0.845, 0.29);
    e.scale.setScalar(1.3);
    return e;
  });
  body.add(shell, rim, hinge, ...eyes);
  g.add(body);
  return {
    obj: g,
    pose(pr, t, _camera, cut) {
      const dx = pr.tx - pr.x;
      const dz = pr.tz - pr.z;
      const flat = Math.hypot(dx, dz);
      const yaw = flat > 1e-2 ? Math.atan2(dx, dz) : cut.yaw;
      const lean = flat > 1e-2 ? Math.max(0, Math.min(0.7, Math.atan2(pr.y + pr.r * 0.8 - pr.ty, flat) - 0.25)) : 0;
      body.position.set(pr.x, pr.y, pr.z);
      body.rotation.set(lean + 0.015 * Math.sin(t * 1.3), yaw, 0, 'YXZ');
      body.scale.setScalar(pr.r);
      hinge.rotation.x = 0.7 * pr.h;
      stone.emissive.set(pr.color).multiplyScalar(0.18 + 0.06 * Math.sin(t * 3));
      stone.opacity = pr.a;
      glowMat.color.set(pr.color);
      glowMat.opacity = pr.a * 0.35;
      eyeMat.opacity = pr.a;
    },
  };
}

const COILS = 30;
const BALL = new THREE.SphereGeometry(1, 10, 7);
const SNOUT = new THREE.ConeGeometry(0.55, 1.5, 6).rotateX(Math.PI / 2).translate(0, 0, 0.9);
const HORN = new THREE.ConeGeometry(0.16, 1.4, 5).translate(0, 0.7, 0);
/** A serpent dragon: a string of balls along an arc from tail to head, fattest just behind the head, and a head with a
    snout, horns swept back and eyes, all of it a deep heart in a bright skin. */
function serpent(): Look {
  const g = new THREE.Group();
  const heartMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, depthWrite: false, fog: false });
  const skinMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const hearts = new THREE.InstancedMesh(BALL, heartMat, COILS);
  const skins = new THREE.InstancedMesh(BALL, skinMat, COILS);
  hearts.frustumCulled = skins.frustumCulled = false;
  skins.renderOrder = 5;
  const head = new THREE.Group();
  const skull = new THREE.Mesh(BALL, heartMat);
  skull.scale.set(1, 0.8, 1.2);
  const snout = new THREE.Mesh(SNOUT, heartMat);
  const glow = new THREE.Mesh(BALL, skinMat);
  glow.scale.set(1.5, 1.2, 2.2);
  glow.position.z = 0.5;
  const horns = [1, -1].map((s) => {
    const h = new THREE.Mesh(HORN, skinMat);
    h.position.set(s * 0.45, 0.5, -0.2);
    h.rotation.set(-1.1, 0, -s * 0.4);
    return h;
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false, transparent: true });
  const eyes = [1, -1].map((s) => {
    const e = new THREE.Mesh(BALL, eyeMat);
    e.scale.setScalar(0.16);
    e.position.set(s * 0.42, 0.28, 0.55);
    return e;
  });
  head.add(skull, snout, glow, ...horns, ...eyes);
  g.add(hearts, skins, head);
  const at = (k: number, pr: CutProp, t: number, out: THREE.Vector3) => {
    // (A curve from tail to head thrown up `h` in the middle, and a wave running down it.)
    const u = 1 - k;
    const mx = (pr.x + pr.tx) / 2;
    const mz = (pr.z + pr.tz) / 2;
    const my = Math.max(pr.y, pr.ty) + pr.h;
    out.set(u * u * pr.x + 2 * u * k * mx + k * k * pr.tx, u * u * pr.y + 2 * u * k * my + k * k * pr.ty, u * u * pr.z + 2 * u * k * mz + k * k * pr.tz);
    const dx = pr.tx - pr.x;
    const dz = pr.tz - pr.z;
    const len = Math.hypot(dx, dz) || 1;
    const wave = Math.sin(k * 9 - t * 7) * pr.r * 1.4 * Math.sin(k * Math.PI);
    out.x += (dz / len) * wave;
    out.z -= (dx / len) * wave;
    out.y += Math.cos(k * 7 - t * 5) * pr.r * 0.6 * Math.sin(k * Math.PI);
    return out;
  };
  return {
    obj: g,
    pose(pr, t) {
      for (let i = 0; i < COILS; i++) {
        const k = i / (COILS - 1);
        at(k, pr, t, v1);
        const w = pr.r * (0.3 + 0.75 * Math.sin(Math.min(1, k * 1.15) * Math.PI * 0.5)) * (k > 0.93 ? 0.85 : 1);
        m4.compose(v1, q1.identity(), one.set(w, w, w));
        hearts.setMatrixAt(i, m4);
        m4.compose(v1, q1, one.set(w * 1.3, w * 1.3, w * 1.3));
        skins.setMatrixAt(i, m4);
      }
      hearts.instanceMatrix.needsUpdate = skins.instanceMatrix.needsUpdate = true;
      at(1, pr, t, v1);
      at(0.97, pr, t, v2);
      v3.subVectors(v1, v2).normalize();
      head.position.copy(v1);
      head.quaternion.setFromUnitVectors(v4.set(0, 0, 1), v3);
      head.scale.setScalar(pr.r * 1.35);
      heartMat.color.set(pr.color).lerp(WHITE, 0.2 + 0.1 * Math.sin(t * 13));
      heartMat.opacity = pr.a * 0.75;
      skinMat.color.set(pr.color).lerp(WHITE, 0.5);
      skinMat.opacity = pr.a * 0.4;
      eyeMat.opacity = pr.a;
    },
  };
}

/** The bow from the weapons pack grown huge and made of light: standing on end with its grip at (x,y,z), its belly
    toward (tx,tz). (As modelled it lies along x, its limbs swept back toward -z.) */
function bigBow(lent: Lent): Look {
  const g = new THREE.Group();
  const src = modelNow('weapons')?.scene.getObjectByName('bow') as THREE.Mesh | undefined;
  const geo = src?.isMesh ? src.geometry : new THREE.BoxGeometry(2, 0.1, 0.3);
  geo.computeBoundingBox();
  const long = geo.boundingBox!.max.x - geo.boundingBox!.min.x;
  const bodyMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, fog: false });
  const rimMat = lent.softMat(1, 1);
  const body = new THREE.Mesh(geo, bodyMat);
  const rim = new THREE.Mesh(geo, rimMat);
  rim.scale.setScalar(1.06);
  rim.renderOrder = 5;
  const turn = new THREE.Group();
  turn.add(body, rim);
  const wash = new CardSprite();
  g.add(turn, wash.mesh);
  return {
    obj: g,
    pose(pr, t, camera, cut) {
      const dx = pr.tx - pr.x;
      const dz = pr.tz - pr.z;
      const flat = Math.hypot(dx, dz);
      v1.set(flat > 1e-3 ? dx / flat : Math.sin(cut.yaw), 0, flat > 1e-3 ? dz / flat : Math.cos(cut.yaw));
      v2.crossVectors(v1, UP);
      m4.makeBasis(UP, v2, v1);
      turn.quaternion.setFromRotationMatrix(m4);
      turn.position.set(pr.x, pr.y, pr.z);
      turn.scale.setScalar(pr.r / long);
      bodyMat.color.set(pr.color).lerp(WHITE, 0.5 + 0.1 * Math.sin(t * 20));
      bodyMat.opacity = pr.a * 0.9;
      lent.setSoft(rimMat, pr.color, pr.a * 0.9);
      wash.show('light', pr.x, pr.y, pr.z, pr.r * 1.2, pr.color, pr.a * 0.3, camera, { hot: 0.4 });
    },
  };
}

const CHUNKS = 44;
const CHUNK = new THREE.DodecahedronGeometry(1, 0);
/** A lumpy ball of rock, its surface pushed in and out a little. */
const MOON_CORE = (() => {
  const geo = new THREE.IcosahedronGeometry(1, 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    v1.fromBufferAttribute(p, i);
    const n = Math.sin(v1.x * 7.1 + v1.y * 3.3) * Math.cos(v1.z * 5.7 - v1.y * 2.1);
    v1.multiplyScalar(1 + 0.12 * n);
    p.setXYZ(i, v1.x, v1.y, v1.z);
  }
  geo.computeVertexNormals();
  return geo;
})();
/** Where each chunk sits on the moon (spread evenly over it), and how big it is. */
const SPOTS = Array.from({ length: CHUNKS }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / CHUNKS;
  const rr = Math.sqrt(1 - y * y);
  const a = i * 2.39996;
  return { d: new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr), s: 0.22 + 0.2 * ((i * 7) % 5) / 4 };
});

/** A moon of rock pulled together out of the ground: a core that swells and chunks that fly up from below to settle on
    it, all of it turning slowly, light in the cracks. */
function planet(): Look {
  const g = new THREE.Group();
  const stone = new THREE.MeshLambertMaterial({ color: '#6e5e4c', emissive: '#000000', flatShading: true, transparent: true });
  const core = new THREE.Mesh(MOON_CORE, stone);
  const chunks = new THREE.InstancedMesh(CHUNK, stone, CHUNKS);
  chunks.frustumCulled = false;
  const glowMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.BackSide });
  const glow = new THREE.Mesh(MOON_CORE, glowMat);
  g.add(core, chunks, glow);
  const spin = new THREE.Quaternion();
  return {
    obj: g,
    pose(pr, t) {
      const h = Math.max(0, Math.min(1, pr.h));
      spin.setFromAxisAngle(v4.set(0.2, 1, 0.1).normalize(), t * 0.35);
      core.position.set(pr.x, pr.y, pr.z);
      core.quaternion.copy(spin);
      core.scale.setScalar(pr.r * (0.25 + 0.65 * h));
      glow.position.copy(core.position);
      glow.scale.setScalar(pr.r * (0.3 + 0.75 * h));
      SPOTS.forEach((sp, i) => {
        // (Each comes up from the ground below its place in its own time, and settles.)
        const k = Math.max(0, Math.min(1, (h - (i / CHUNKS) * 0.75) / 0.25));
        v2.copy(sp.d).applyQuaternion(spin);
        v1.set(pr.x + v2.x * pr.r, pr.y + v2.y * pr.r, pr.z + v2.z * pr.r);
        const e = 1 - (1 - k) * (1 - k);
        v3.set(pr.x + v2.x * pr.r * 2.5, pr.ty, pr.z + v2.z * pr.r * 2.5).lerp(v1, e);
        q1.setFromAxisAngle(v4.set(sp.d.z, sp.d.x, sp.d.y).normalize(), t * (k < 1 ? 4 : 0.35) + i);
        const s = k > 0 ? sp.s * pr.r : 0.0001;
        m4.compose(v3, q1, one.set(s, s * 0.8, s));
        chunks.setMatrixAt(i, m4);
      });
      chunks.instanceMatrix.needsUpdate = true;
      stone.emissive.set(pr.color).multiplyScalar(0.12 + 0.08 * Math.sin(t * 2.6));
      stone.opacity = pr.a;
      glowMat.color.set(pr.color);
      glowMat.opacity = pr.a * 0.3 * h;
    },
  };
}
