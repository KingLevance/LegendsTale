/* More props for the stage (see cutscene.ts): what the arms and the newer spells are drawn with. A chain of light, an
   arrow of it, a blade of force, a paper seal, a whirlwind, and the weapons themselves grown huge and made of light
   (the meshes are the hero's own, from the weapons pack). Each is posed afresh every frame from its CutProp. */
import { lookForPortal } from './portals';
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { CutProp, PropOwner, PropKind } from './cutaway';
import { CardSprite } from './fxkit';
import { colossusAt } from './colossus';
import { makeColossus, type Colossus, COLOSSUS_EYE } from './meshy';
import { modelNow } from './models';
import { lookFor12 } from './props12';
import { lookFor13 } from './props13';
import { lookFor15 } from './props15';
import { lookFor16 } from './props16';
import { judge } from './props17';
import { lookFor14 } from './props14';
import { lookForParasite } from './parasiteview';
import { lookFor18 } from './props18';
import { lookFor26 } from './props26';
import { lookFor27 } from './props27';
import { lookFor28 } from './props28';
import { lookFor29 } from './props29';
import { lookFor30 } from './props30';
import { lookForBlow } from './blowfx';
import { lookFor31 } from './props31';
import { lookFor32 } from './props32';
import { lookFor33 } from './props33';
import { lookFor34 } from './props34';
import { lookFor35 } from './props35';
import { lookForReaper } from './reaperprops';
import { lookFor36 } from './props36';
import { lookFor37 } from './props37';
import { lookFor19 } from './props19';
import { lookFor20 } from './props20';
import { lookFor21 } from './props21';
import { lookFor22 } from './props22';
import { lookFor23 } from './props23';
import { lookForFrost } from './frostprops';
import { lookForIron } from './ironprops';
import { lookForWood } from './woodprops';
import { lookFor24 } from './props24';
import { lookFor25 } from './props25';
import { lookFor3 } from './props3';
import { lookForStair } from './tower';
import { lookForShade } from './shadeprops';
import { lookForLight } from './lightstair';
import { lookForStair as lookForEcho } from './stairprops';

export interface Look {
  obj: THREE.Object3D;
  pose(pr: CutProp, t: number, camera: THREE.Camera, cut: PropOwner): void;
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
/** A fletching: a feather swept back from the shaft on both sides (along +y, across x), not a square. */
const VANE = new THREE.ShapeGeometry(
  new THREE.Shape([
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.5, 0.3),
    new THREE.Vector2(0.42, 0.8),
    new THREE.Vector2(0, 1),
    new THREE.Vector2(-0.42, 0.8),
    new THREE.Vector2(-0.5, 0.3),
  ]),
);
/** A crescent lying in the x-y plane, its horns back along -y, its belly forward along +y. */
const MOON = (() => {
  const s = new THREE.Shape();
  s.absarc(0, 0, 1, Math.PI * 0.08, Math.PI * 0.92, false);
  s.absarc(0, -0.62, 1.18, Math.PI * 0.82, Math.PI * 0.18, true);
  return new THREE.ShapeGeometry(s, 20);
})();
const SLIP = new THREE.PlaneGeometry(0.42, 1);
const INK = new THREE.PlaneGeometry(0.14, 0.72);

const isArm = (k: PropKind): k is 'scythe' | 'fist' | 'spear' | 'hammer' | 'dagger' => k === 'scythe' || k === 'fist' || k === 'spear' || k === 'hammer' || k === 'dagger';
/** Which piece of the weapons pack each great weapon is, and how long it is as modelled (so `r` can be its length). */
const PIECE = { scythe: 'scythe', fist: 'fistR', spear: 'spear', hammer: 'hammerGreat', dagger: 'dagger' } as const;

export function lookFor(kind: PropKind, lent: Lent): Look | null {
  if (kind === 'portal') return lookForPortal();
  if (kind === 'chain') return chain(lent);
  if (kind === 'shackles') return shackles();
  if (kind === 'arrow') return arrow(lent);
  if (kind === 'crescent') return crescent(lent);
  if (kind === 'seal') return seal(false);
  if (kind === 'tag') return seal(true);
  if (kind === 'twister') return twister(lent);
  if (kind === 'crag' || kind === 'spire' || kind === 'breath') return lookFor12(kind);
  if (kind === 'kettle' || kind === 'glass' || kind === 'cross' || kind === 'crownblade') return lookFor14(kind);
  if (kind === 'oak' || kind === 'root') return lookFor13(kind);
  if (kind === 'grudge') return lookFor16(kind);
  if (kind === 'locusts') return lookFor18(kind);
  if (kind === 'parasite') return lookForParasite(kind);
  if (kind === 'blackbolt' || kind === 'pall' || kind === 'hush') return lookFor26(kind);
  if (kind === 'ink' || kind === 'nightsnake') return lookFor28(kind);
  if (kind === 'greateye' || kind === 'manyeyes') return lookFor32(kind);
  if (kind === 'adrift' || kind === 'cleft') return lookFor27(kind);
  if (kind === 'skyfire' || kind === 'blackfire' || kind === 'wildfire' || kind === 'skyash') return lookFor19(kind);
  if (kind === 'glasssky' || kind === 'panes' || kind === 'flatmoon') return lookFor20(kind);
  if (kind === 'rend' || kind === 'titanhand') return lookFor21(kind);
  if (kind === 'totality' || kind === 'sunsword') return lookFor22(kind);
  if (kind === 'icebreak' || kind === 'pyrespire' || kind === 'cutsky') return lookFor33(kind);
  if (kind === 'tollscythe') return lookFor34(kind);
  if (kind === 'stillbolt' || kind === 'corona' || kind === 'starflakes' || kind === 'greatstar' || kind === 'fieldgiant') return lookFor35(kind);
  if (kind === 'choirsky' || kind === 'choir' || kind === 'songring' || kind === 'glassblade' || kind === 'bladerain' || kind === 'bladestream' || kind === 'golddust') return lookFor37(kind);
  if (kind === 'reaper') return lookForReaper(kind);
  if (kind === 'paperdragon' || kind === 'paperfire' || kind === 'cardletter' || kind === 'snowglobe' || kind === 'shadowscreen' || kind === 'herd' || kind === 'well' || kind === 'ballroom') return lookFor36(kind);
  if (kind === 'sea' || kind === 'voltsea' || kind === 'icesea' || kind === 'nightsky' || kind === 'wyrm' || kind === 'surge' || kind === 'waterball' || kind === 'downpour') return lookFor23(kind);
  if (kind === 'snowkin' || kind === 'drift' || kind === 'snowball' || kind === 'snowstar' || kind === 'snowburst') return lookFor24(kind);
  if (kind === 'northlight' || kind === 'northtrail') return lookFor29(kind);
  if (kind === 'quicksand') return lookFor30(kind);
  if (kind === 'swipe' || kind === 'gust') return lookForBlow(kind);
  if (kind === 'sack' || kind === 'coal' || kind === 'snowarm') return lookFor31(kind);
  if (kind === 'phoenix' || kind === 'firebird' || kind === 'emberdusk' || kind === 'cloudsea' || kind === 'quills' || kind === 'stoop' || kind === 'firewall') return lookFor25(kind);
  if (kind === 'kingtower' || kind === 'kingsteps' || kind === 'kingtop' || kind === 'stairsky' || kind === 'echostone') return lookForStair(kind);
  if (kind === 'stairecho') return lookForEcho(kind);
  if (kind === 'lightstair' || kind === 'loosestep' || kind === 'steplance') return lookForLight(kind);
  if (kind === 'clansman' || kind === 'clanranks' || kind === 'iceaxe') return lookForFrost(kind);
  if (kind === 'ironball' || kind === 'irontide' || kind === 'ironchain' || kind === 'irontake') return lookForIron(kind);
  if (kind === 'greatwood' || kind === 'undergrowth') return lookForWood(kind);
  if (kind === 'shade' || kind === 'lowsun') return lookForShade(kind);
  if (kind === 'judge') return judge();
  const wet = lookFor15(kind);
  if (wet) return wet;
  if (isArm(kind)) return great(kind, lent);
  if (kind === 'beast') return beast(lent);
  if (kind === 'titan') return titan();
  if (kind === 'bow') return bigBow(lent);
  if (kind === 'planet') return planet();
  return lookFor3(kind, lent);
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

const SHACKLE_LINKS = 90;

/** Someone bound where they stand, their feet at (x,y,z), `r` their size: chains up out of the ground on four sides,
    drawn tight (`h`: 0 still in the ground, 1 fast) to two bands of chain round their body. */
function shackles(): Look {
  const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, fog: false });
  const links = new THREE.InstancedMesh(LINK, mat, SHACKLE_LINKS);
  links.frustumCulled = false;
  let n = 0;
  /** A run of links from v1 to v2, `s` big. */
  const link = (s: number) => {
    if (n >= SHACKLE_LINKS) return;
    v3.subVectors(v2, v1).normalize();
    q1.setFromUnitVectors(UP, v3);
    if (n % 2) q1.multiply(q2.setFromAxisAngle(UP, Math.PI / 2));
    m4.compose(v1.add(v2).multiplyScalar(0.5), q1, one.set(s, s, s));
    links.setMatrixAt(n++, m4);
  };
  return {
    obj: links,
    pose(pr, t) {
      n = 0;
      const S = pr.r;
      const s = 0.17 * S;
      const gap = s * 0.78;
      const wide = 0.62 * S; // how far round the body the bands sit
      const shake = Math.sin(t * 31 + pr.x) * 0.02 * S;
      // Up from the ground to the lower band.
      for (let c = 0; c < 4; c++) {
        const a = pr.nx + (c / 4) * Math.PI * 2;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const x0 = ca * 1.9 * S;
        const x1 = ca * wide;
        const z0 = sa * 1.9 * S;
        const z1 = sa * wide;
        const top = 0.95 * S + shake;
        const m = Math.floor(Math.hypot(x0 - x1, top, z0 - z1) / gap);
        for (let i = 0; i < m * pr.h; i++) {
          const k0 = i / m;
          const k1 = (i + 1) / m;
          v1.set(pr.x + x0 + (x1 - x0) * k0, pr.y + top * k0, pr.z + z0 + (z1 - z0) * k0);
          v2.set(pr.x + x0 + (x1 - x0) * k1, pr.y + top * k1, pr.z + z0 + (z1 - z0) * k1);
          link(s);
        }
      }
      // The bands, once they've reached it.
      if (pr.h > 0.95) for (let b = 0; b < 2; b++) {
        const m = Math.round((Math.PI * 2 * wide) / gap);
        const y = (0.95 + b * 0.32) * S + shake;
        for (let i = 0; i < m; i++) {
          const a0 = (i / m) * Math.PI * 2;
          const a1 = ((i + 1) / m) * Math.PI * 2;
          const tip = (b ? 0.12 : -0.08) * S;
          v1.set(pr.x + Math.cos(a0) * wide, pr.y + y + Math.cos(a0) * tip, pr.z + Math.sin(a0) * wide);
          v2.set(pr.x + Math.cos(a1) * wide, pr.y + y + Math.cos(a1) * tip, pr.z + Math.sin(a1) * wide);
          link(s);
        }
      }
      links.count = n;
      links.instanceMatrix.needsUpdate = true;
      mat.color.set(pr.color).lerp(WHITE, 0.45 + 0.25 * Math.max(0, Math.sin(t * 17 + pr.x * 3)));
      mat.opacity = pr.a;
    },
  };
}

/** An arrow of light: its point at (x,y,z), flying toward (tx,ty,tz), `h` long and `r` thick. `m` 1: still on the
    string, with no trail behind it. */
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
      lent.span(tail, bx - d.x * L * 1.2, by - d.y * L * 1.2, bz - d.z * L * 1.2, bx + d.x * L * 0.6, by + d.y * L * 0.6, bz + d.z * L * 0.6, pr.r * 1.1);
      // (Two fletchings crossed at the nock, held still: spinning, they read as a flickering block.)
      vanes.forEach((vn, i) => {
        lent.span(vn, bx, by, bz, bx + d.x * L * 0.22, by + d.y * L * 0.22, bz + d.z * L * 0.22, pr.r * 2.4);
        vn.rotateY(i * Math.PI * 0.5 + Math.PI * 0.25);
      });
      coreMat.color.set(pr.color).lerp(WHITE, 0.8);
      coreMat.opacity = pr.a;
      vaneMat.color.set(pr.color);
      vaneMat.opacity = pr.a * 0.45;
      tail.visible = pr.m < 1;
      lent.setSoft(tailMat, pr.color, pr.a * 0.4 * (1 - pr.m));
      glint.show('glint', pr.x, pr.y, pr.z, pr.r * 5, pr.color, pr.a * 0.8, camera, { rot: t * 2, hot: 1 });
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
      // (`m`: a solid blade of its colour and no haze about it, its leading edge tipped up so that whoever threw it sees
      // the breadth of it from behind.)
      q2.setFromAxisAngle(v2.set(1, 0, 0), Math.PI / 2 - pr.m * 0.7);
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
      edge.opacity = pr.a * (pr.m > 0 ? 0.95 : 0.55);
      const solid = pr.m > 0 ? THREE.NormalBlending : THREE.AdditiveBlending;
      if (edge.blending !== solid) edge.blending = solid;
      // (Then the white heart goes over the red, narrower.)
      glow.renderOrder = pr.m > 0 ? 3 : 5;
      if (pr.m > 0) {
        glow.scale.multiplyScalar(1.12);
        mat.color.set(pr.color).lerp(WHITE, 0.85);
      }
      wash.show('light', pr.x, pr.y, pr.z, pr.r * 1.8, pr.color, pr.a * 0.45 * (1 - pr.m), camera, { hot: 0.4 });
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
/** A whirlwind's funnel: an open tube, thin at the ground and flaring up in a curve (not a straight cone), many rings
    tall so it can bend. */
const TWIST = (() => {
  const geo = new THREE.CylinderGeometry(1, 1, 1, 36, 40, true).translate(0, 0.5, 0);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const r = 0.1 + 0.9 * Math.pow(y, 1.7);
    p.setXYZ(i, p.getX(i) * r, y, p.getZ(i) * r);
  }
  geo.computeVertexNormals();
  return geo;
})();
const TWIST_VERT = `
uniform float uTime;
uniform float uSway;
varying vec2 vUv;
varying float vY;
varying float vEdge;
void main() {
  vec3 p = position;
  float y = p.y;
  // The spine wanders: the top swings round while the foot stays put.
  float w = uSway * pow(y, 1.4);
  p.x += w * sin(uTime * 1.3 + y * 3.0);
  p.z += w * cos(uTime * 1.1 + y * 2.6);
  vUv = uv;
  vY = y;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vec3 n = normalize(normalMatrix * normal);
  vEdge = abs(dot(n, normalize(-mv.xyz)));
  gl_Position = projectionMatrix * mv;
}`;
const TWIST_FRAG = `
uniform float uTime;
uniform float uSpeed;
uniform float uAlpha;
uniform vec3 uColor;
varying vec2 vUv;
varying float vY;
varying float vEdge;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  // Bands of wind wound round it in a spiral, racing round and climbing; broken up so it never reads as a solid.
  float u = vUv.x * 6.0 + vY * 4.0 - uTime * uSpeed;
  vec2 q = vec2(u, vY * 5.0 - uTime * 1.5);
  float n = noise(q) * 0.6 + noise(q * 2.3 + 7.0) * 0.3 + noise(q * 5.1 + 3.0) * 0.1;
  float band = smoothstep(0.3, 0.72, n);
  // Thickest seen edge-on (the walls of it), thin through the middle; faded at the foot and the top.
  float wall = mix(0.5, 1.0, pow(1.0 - vEdge, 1.2));
  float fade = smoothstep(0.0, 0.08, vY) * (1.0 - smoothstep(0.75, 1.0, vY));
  float a = (0.28 + 0.72 * band) * wall * fade * uAlpha;
  vec3 col = mix(uColor, vec3(1.0), band * 0.45 + (1.0 - vEdge) * 0.2);
  gl_FragColor = vec4(col * a, a);
}`;
const twistMat = (speed: number) =>
  new THREE.ShaderMaterial({
    vertexShader: TWIST_VERT,
    fragmentShader: TWIST_FRAG,
    uniforms: { uTime: { value: 0 }, uSpeed: { value: speed }, uSway: { value: 0.22 }, uAlpha: { value: 1 }, uColor: { value: new THREE.Color() } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    fog: false,
  });

/** A whirlwind: three walls of spiralling wind (a wide pale outer one, a quicker inner one, a fast bright core), dust
    churning round its foot, and bits of the ground carried up round it on a widening helix. */
function twister(_lent: Lent): Look {
  const g = new THREE.Group();
  const layers = [
    { m: twistMat(2.2), w: 1, h: 1, a: 0.62 },
    { m: twistMat(3.6), w: 0.66, h: 0.94, a: 0.75 },
    { m: twistMat(6), w: 0.3, h: 0.85, a: 0.7 },
  ];
  const walls = layers.map((l) => {
    const m = new THREE.Mesh(TWIST, l.m);
    m.renderOrder = 4;
    return m;
  });
  const dust = [0, 1, 2, 3, 4, 5].map(() => new CardSprite(true, 4));
  const bits = Array.from({ length: 10 }, () => new CardSprite(false, 5));
  g.add(...walls, ...dust.map((s) => s.mesh), ...bits.map((s) => s.mesh));
  return {
    obj: g,
    pose(pr, t, camera) {
      const r = pr.r;
      const h = Math.max(0.01, pr.h);
      walls.forEach((w, i) => {
        const l = layers[i];
        w.position.set(pr.x, pr.y, pr.z);
        w.scale.set(r * l.w, h * l.h, r * l.w);
        w.rotation.y = t * (i % 2 ? -0.6 : 0.4);
        const u = l.m.uniforms;
        u.uTime.value = t + i * 3.1;
        u.uAlpha.value = pr.a * l.a;
        u.uSway.value = 0.22 / l.w * Math.min(1, h / (r * 3));
        (u.uColor.value as THREE.Color).set(pr.color);
      });
      // Dust thrown round the foot, turning.
      dust.forEach((s, i) => {
        const a = t * 2.4 + (i / dust.length) * Math.PI * 2;
        const d = r * (0.35 + 0.15 * Math.sin(t * 3 + i));
        s.show('puff', pr.x + Math.cos(a) * d, pr.y + r * 0.15, pr.z + Math.sin(a) * d, r * 0.9, '#d8d2c4', pr.a * 0.45, camera, { face: 'camera', rot: t + i, hot: 0.1 });
      });
      // Bits of the ground carried up round it.
      bits.forEach((s, i) => {
        const k = (t * 0.35 + i / bits.length) % 1;
        const a = t * (3 + (i % 3)) + i * 2.1;
        const rad = r * (0.15 + 0.9 * Math.pow(k, 1.7)) * 1.05;
        s.show('debris', pr.x + Math.cos(a) * rad, pr.y + h * k * 0.9, pr.z + Math.sin(a) * rad, 0.25 + 0.2 * (i % 3), '#5a4a3a', pr.a * Math.sin(k * Math.PI), camera, { face: 'camera', rot: t * 6 + i, hot: 0, body: 1 });
      });
    },
  };
}

/** One of the weapons, grown huge and made of light: its grip at (x,y,z), its length toward (tx,ty,tz), `r` long,
    turned about its own length by `h`. */
const EMBERS = new THREE.Color();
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
  // (`m` 2: a fist of stone with a fire in it, and not one made of light: its faces shaded, so its knuckles can be read.)
  let solid: THREE.BufferGeometry | null = null;
  if (kind === 'fist') {
    solid = (geo.index ? geo.toNonIndexed() : geo.clone()) as THREE.BufferGeometry;
    solid.computeVertexNormals();
    const n = solid.attributes.normal;
    const p = solid.attributes.position;
    const shade = new Float32Array(n.count * 3);
    for (let i = 0; i < n.count; i++) {
      const f = Math.floor(i / 3) * 3;
      const k = 0.52 + 0.4 * Math.max(0, n.getY(i) * 0.75 + n.getZ(i) * 0.45 - n.getX(i) * 0.35) + 0.13 * ((Math.abs(Math.sin(p.getX(f) * 91 + p.getY(f) * 57 + p.getZ(f) * 73)) * 437) % 1);
      shade[i * 3] = k;
      shade[i * 3 + 1] = k;
      shade[i * 3 + 2] = k;
    }
    solid.setAttribute('color', new THREE.BufferAttribute(shade, 3));
  }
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
      } else if (pr.m === 1) {
        // Swung edge first: the blade (the model's -x, off the top of the haft) aimed the way (nx,ny,nz) it's going.
        v2.set(pr.nx, pr.ny, pr.nz).addScaledVector(d, -(pr.nx * d.x + pr.ny * d.y + pr.nz * d.z));
        if (v2.lengthSq() < 1e-6) v2.set(1, 0, 0).addScaledVector(d, -d.x);
        v2.normalize().negate();
        m4.makeBasis(v2, d, v4.crossVectors(v2, d));
        turn.quaternion.setFromRotationMatrix(m4);
      } else turn.quaternion.setFromUnitVectors(UP, d).multiply(q2.setFromAxisAngle(UP, pr.h));
      const s = pr.r / long;
      turn.scale.setScalar(s);
      rim.scale.setScalar(1.05);
      const stone = solid !== null && pr.m === 2;
      if (bodyMat.vertexColors !== stone) {
        bodyMat.vertexColors = stone;
        bodyMat.needsUpdate = true;
        body.geometry = stone ? solid! : geo;
      }
      if (stone) bodyMat.color.set('#c79a7c').lerp(EMBERS.set(pr.color), 0.22 + 0.06 * Math.sin(t * 9));
      // (`k`: how far it keeps to its own colour, and out of the light.)
      else bodyMat.color.set(pr.color).lerp(WHITE, (0.55 + 0.1 * Math.sin(t * 20)) * (1 - 0.85 * pr.k));
      bodyMat.opacity = pr.a * (stone ? 1 : 0.92);
      lent.setSoft(rimMat, pr.color, pr.a * (stone ? 0.55 : 0.9));
      // (The light it stands in: less of it round the thin ones, which come by the half dozen.)
      const thin = (kind === 'spear' || kind === 'dagger' || pr.m === 2 ? 0.55 : 1) * (1 - 0.6 * pr.k);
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

/** A boulder, lumpy and weathered, the same every time for the same seed: a ball of radius 1 pushed in and out by a
    few waves of noise, with smooth shading (so it reads as worn stone, not cut facets), and its colour darkened down
    in its hollows. */
function boulder(seed: number, detail = 3, rough = 0.16): THREE.BufferGeometry {
  const base = new THREE.IcosahedronGeometry(1, detail);
  base.deleteAttribute('normal');
  base.deleteAttribute('uv');
  const geo = mergeVertices(base);
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  const a = seed * 1.7;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    const n =
      Math.sin(v.x * 3.1 + a) * Math.sin(v.y * 2.7 + a * 0.6) * Math.sin(v.z * 3.3 + a * 1.3) +
      0.5 * Math.sin(v.x * 6.3 + v.z * 4.1 + a * 2.1) * Math.sin(v.y * 7.1 + a) +
      0.25 * Math.sin(v.x * 13 + v.y * 11 + v.z * 9 + a * 3);
    const k = 1 + rough * n;
    pos.setXYZ(i, v.x * k, v.y * k, v.z * k);
    const shade = 0.72 + 0.28 * Math.max(0, Math.min(1, 0.5 + n * 0.8));
    col.set([shade, shade * 0.97, shade * 0.93], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return geo;
}

/** The titan of stone, one unit tall, facing +z, risen to the waist out of y = 0: a body heaped up of great weathered
    boulders: a broad chest, heavy shoulders with slabs on them, arms down to fists on the ground before it, a squat
    head sunk between the shoulders under an overhanging brow, ridges of rock along its back. (Its eye and jaw are
    separate, see titan(): the eye sits in a socket in the face, at (0, 0.87, 0.29).) */
const TITAN = (() => {
  const parts: THREE.BufferGeometry[] = [];
  let seed = 1;
  const rock = (x: number, y: number, z: number, sx: number, sy: number, sz: number, rx = 0, ry = 0, rz = 0, detail = 3, rough = 0.16) =>
    parts.push(boulder(seed++, detail, rough).scale(sx, sy, sz).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz))).translate(x, y, z));
  // The waist, rising out of the ground; the chest, broad and leaning forward; the shoulders.
  rock(0, 0.12, 0, 0.3, 0.24, 0.24);
  rock(0, 0.44, 0.03, 0.34, 0.27, 0.24, 0.2);
  rock(0, 0.62, -0.02, 0.24, 0.12, 0.2);
  for (const s of [1, -1]) {
    rock(s * 0.33, 0.6, 0, 0.17, 0.15, 0.17, 0, 0, s * 0.3);
    // A slab laid over each shoulder.
    rock(s * 0.36, 0.71, -0.02, 0.15, 0.05, 0.13, 0, 0.3 * s, s * 0.35, 2, 0.1);
    // Upper arm hanging and a little out; forearm forward to a fist resting on the ground.
    rock(s * 0.45, 0.4, 0.04, 0.11, 0.18, 0.11, 0.15, 0, s * 0.12);
    rock(s * 0.47, 0.17, 0.17, 0.11, 0.16, 0.11, 0.7, 0, s * 0.05);
    rock(s * 0.46, 0.03, 0.3, 0.14, 0.11, 0.15, 0, 0, 0, 3, 0.2);
    // Ridges of rock along the back, swept back.
    for (let j = 0; j < 3; j++) rock(s * (0.09 + j * 0.06), 0.66 - j * 0.12, -0.2 + j * 0.02, 0.05, 0.16 - j * 0.03, 0.05, -0.7, 0, s * (0.25 + j * 0.15), 2, 0.12);
  }
  // The head: squat, sunk between the shoulders; the brow heavy over the eye, the cheeks either side of it.
  rock(0, 0.8, 0.12, 0.19, 0.16, 0.18, 0, 0, 0, 3, 0.1);
  rock(0, 0.935, 0.2, 0.2, 0.055, 0.12, 0.15, 0, 0, 2, 0.12);
  for (const s of [1, -1]) rock(s * 0.12, 0.83, 0.22, 0.07, 0.07, 0.08, 0, 0, 0, 2, 0.12);
  const geo = mergeGeometries(parts)!;
  geo.computeBoundingSphere();
  return geo;
})();
const EYE = new THREE.SphereGeometry(0.038, 6, 4);
const BALL = new THREE.SphereGeometry(1, 16, 12);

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
    It faces (tx,tz); `h`: how far it's bent over (see colossus.ts). `m` above 0: its hands go round what it's charging,
    that big, at (nx,ny,nz); below 0: its right arm goes up and down after its fist there. */
function titan(): Look {
  const g = new THREE.Group();
  const stone = new THREE.MeshLambertMaterial({ color: '#7a6c5e', emissive: '#000000', vertexColors: true, transparent: true });
  const glowMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.BackSide });
  const socketMat = new THREE.MeshBasicMaterial({ color: '#120804', fog: false, transparent: true });
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#ffe6a8', fog: false, transparent: true });
  const pupilMat = new THREE.MeshBasicMaterial({ color: '#1a0604', fog: false, transparent: true });
  const haloMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const body = new THREE.Group();
  const shell = new THREE.Mesh(TITAN, stone);
  const rim = new THREE.Mesh(TITAN, glowMat);
  rim.scale.setScalar(1.03);
  rim.renderOrder = 4;
  const hinge = new THREE.Group();
  hinge.position.set(0, 0.71, 0.16);
  hinge.add(new THREE.Mesh(JAW, stone));
  // One great eye under the brow, set in a dark socket sunk into the face: a glowing slit while shut, opening wide and
  // round, a dark slit pupil.
  const socket = new THREE.Mesh(BALL, socketMat);
  socket.position.set(0, 0.87, 0.255);
  socket.scale.set(0.095, 0.08, 0.06);
  const eye = new THREE.Mesh(BALL, eyeMat);
  eye.position.set(0, 0.87, 0.27);
  const pupil = new THREE.Mesh(BALL, pupilMat);
  pupil.position.set(0, 0.87, 0.312);
  const halo = new THREE.Mesh(BALL, haloMat);
  halo.position.set(0, 0.87, 0.29);
  halo.renderOrder = 5;
  // (No glowing hull round it: offset off a lumpy body, it washed the whole titan in its colour.)
  rim.visible = false;
  // (The model has two eyes: the second burns once it's loaded.)
  const eye2 = new THREE.Mesh(BALL, eyeMat);
  const halo2 = new THREE.Mesh(BALL, haloMat);
  halo2.renderOrder = 5;
  eye2.visible = halo2.visible = false;
  body.add(shell, rim, hinge, socket, eye, pupil, halo, eye2, halo2);
  g.add(body);
  // The colossus modelled whole, once it has loaded: it takes the place of the rough stone (its eye still burns).
  let whole: Colossus | null = null;
  let lastT = -1;
  let leftIn = 0;
  let rightIn = 0;
  const orb = new THREE.Vector3();
  const side = new THREE.Vector3();
  const handL = new THREE.Vector3();
  const handR = new THREE.Vector3();
  const sm3 = (x: number) => x * x * (3 - 2 * x);
  return {
    obj: g,
    pose(pr, t, _camera, cut) {
      if (!whole && modelNow('mColossus')) {
        whole = makeColossus();
        if (whole) {
          body.add(whole.obj);
          shell.visible = hinge.visible = socket.visible = false;
        }
      }
      if (whole) {
        whole.mat.opacity = pr.a;
        // (Its own grey stone and moss, lit a little from within so the spell's red light doesn't drown it.)
        whole.mat.emissive.set('#ffffff').lerp(glowMat.color.set(pr.color), 0.1).multiplyScalar(0.4 + 0.03 * Math.sin(t * 3));
      }
      const dx = pr.tx - pr.x;
      const dz = pr.tz - pr.z;
      const flat = Math.hypot(dx, dz);
      const yaw = flat > 1e-2 ? Math.atan2(dx, dz) : cut.yaw;
      body.position.set(pr.x, pr.y, pr.z);
      // (The rough stone can only lean; the figure itself bends.)
      body.rotation.set(whole ? 0 : pr.h * 0.4, yaw, 0, 'YXZ');
      body.scale.setScalar(pr.r);
      stone.emissive.set(pr.color).multiplyScalar(0.03 + 0.015 * Math.sin(t * 3));
      stone.opacity = pr.a;
      glowMat.color.set(pr.color);
      glowMat.opacity = pr.a * 0.35;
      // pr.k: how open the eye is (0 shut, 1 wide).
      const open = Math.max(0.04, Math.min(1, pr.k));
      // (A single glowing orb in its socket: a slit pupil across it read as teeth.)
      eye.scale.set(0.062, 0.062 * open, 0.05);
      pupil.visible = false;
      socketMat.opacity = pr.a;
      halo.scale.set(0.1, 0.02 + 0.06 * open, 0.03);
      eyeMat.opacity = pr.a;
      pupilMat.opacity = pr.a * Math.min(1, open * 2);
      haloMat.color.set(pr.color);
      haloMat.opacity = pr.a * (0.15 + 0.25 * open) * (0.9 + 0.1 * Math.sin(t * 9));
      if (whole) {
        // Its hands round what it's charging (`m`: how big that is, at (nx,ny,nz)), one each side of it.
        const dt = lastT < 0 || t < lastT ? 0 : Math.min(0.1, t - lastT);
        lastT = t;
        const ease = dt === 0 ? 1 : 1 - Math.exp(-dt * 5);
        leftIn += ((pr.m > 0 ? 1 : 0) - leftIn) * ease;
        rightIn += ((pr.m !== 0 ? 1 : 0) - rightIn) * ease;
        whole.bend(pr.h);
        if (pr.m > 0) {
          orb.set(pr.nx, pr.ny, pr.nz);
          side.set(Math.cos(yaw), 0, -Math.sin(yaw));
          // One hand each side, outside its glow, rocking over and under it as they work it.
          const rr = Math.min(pr.r * 0.26, pr.m * 1.5 + pr.r * 0.09);
          const a = 0.55 * Math.sin(t * 2.6);
          handL.copy(orb).addScaledVector(side, Math.cos(a) * rr);
          handL.y += Math.sin(a) * rr;
          handR.copy(orb).addScaledVector(side, -Math.cos(a) * rr);
          handR.y -= Math.sin(a) * rr;
        } else if (pr.m < 0) handR.set(pr.nx, pr.ny, pr.nz);
        whole.reach(handL, handR, sm3(leftIn), sm3(rightIn));
        // Its two eyes, small and round, where they are on the model's face.
        const E = COLOSSUS_EYE;
        const at = colossusAt(pr.h, E.y, E.z);
        eye.position.set(E.x, at.y, at.z);
        eye2.position.set(-E.x, at.y, at.z);
        halo.position.set(E.x, at.y, at.z + 0.005);
        halo2.position.set(-E.x, at.y, at.z + 0.005);
        const er = 0.009 * (0.35 + 0.65 * open);
        eye.scale.set(er, er, er * 0.7);
        eye2.scale.copy(eye.scale);
        halo.scale.setScalar(0.014 * open + 0.004);
        halo2.scale.copy(halo.scale);
        eye2.visible = halo2.visible = true;
      }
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
  const stone = new THREE.MeshLambertMaterial({ color: '#77706a', emissive: '#000000', flatShading: true, transparent: true });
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
