/* The look of things: chunky, rounded, brightly coloured figures and props in a soft toon shade. Everything here is
   built from simple shapes so it stays light on a phone; swap any builder for a GLB model as real art arrives. */
import * as THREE from 'three';
import type { Biome, UnitKind } from '../engine/types';
import type { Obstacle } from './arena';

/** A three-step light ramp gives the flat, cartoon shading. */
let ramp: THREE.DataTexture | null = null;
export function toonRamp(): THREE.DataTexture {
  if (ramp) return ramp;
  const steps = [150, 205, 255];
  const data = new Uint8Array(steps.length * 4);
  steps.forEach((v, i) => data.set([v, v, v, 255], i * 4));
  ramp = new THREE.DataTexture(data, steps.length, 1, THREE.RGBAFormat);
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
  ramp.needsUpdate = true;
  return ramp;
}

export function toon(color: THREE.ColorRepresentation, extra: THREE.MeshToonMaterialParameters = {}): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({ color, gradientMap: toonRamp(), ...extra });
}

export function glow(color: THREE.ColorRepresentation, opacity = 1): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
}

export function part(geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, cast = false): THREE.Mesh {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = cast;
  o.receiveShadow = false;
  return o;
}

export interface Palette {
  sky: string;
  fog: [number, number];
  groundA: string;
  groundB: string;
  sun: string;
  sunPower: number;
  ambient: number;
}

export const PALETTES: Record<Biome | 'city', Palette> = {
  city: { sky: '#86cdfd', fog: [70, 190], groundA: '#efe2c0', groundB: '#d9c6f0', sun: '#fff3d6', sunPower: 2.3, ambient: 1.25 },
  plains: { sky: '#8ed3ff', fog: [60, 170], groundA: '#86d65f', groundB: '#b4e36c', sun: '#fff6dc', sunPower: 2.4, ambient: 1.2 },
  desert: { sky: '#ffdca6', fog: [55, 160], groundA: '#f3c77c', groundB: '#e8a25e', sun: '#ffe9c0', sunPower: 2.6, ambient: 1.25 },
  snow: { sky: '#d5ecff', fog: [50, 150], groundA: '#f4f9ff', groundB: '#cfe4f6', sun: '#ffffff', sunPower: 2.1, ambient: 1.4 },
  ruins: { sky: '#bdb6e6', fog: [50, 150], groundA: '#a3ad8e', groundB: '#8794a0', sun: '#ffe6d0', sunPower: 2.0, ambient: 1.15 },
};

/** Geometry shared by every figure, made once per scene. */
export function figureGeometry() {
  return {
    body: new THREE.CapsuleGeometry(0.4, 0.35, 4, 12),
    head: new THREE.SphereGeometry(0.42, 16, 12),
    hand: new THREE.SphereGeometry(0.14, 8, 6),
    foot: new THREE.SphereGeometry(0.19, 8, 6),
    eye: new THREE.SphereGeometry(0.07, 6, 5),
    hat: new THREE.ConeGeometry(0.44, 0.95, 12),
    brim: new THREE.CylinderGeometry(0.7, 0.7, 0.07, 16),
    helmet: new THREE.SphereGeometry(0.46, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
    plume: new THREE.SphereGeometry(0.14, 8, 6),
    stick: new THREE.CylinderGeometry(0.05, 0.05, 1.7, 6),
    orb: new THREE.SphereGeometry(0.17, 10, 8),
    blade: new THREE.BoxGeometry(0.1, 0.9, 0.05),
    club: new THREE.CylinderGeometry(0.2, 0.09, 1.1, 8),
    bow: new THREE.TorusGeometry(0.45, 0.04, 5, 10, Math.PI),
    shield: new THREE.CylinderGeometry(0.4, 0.4, 0.08, 12),
    blob: new THREE.SphereGeometry(0.6, 16, 12),
    horn: new THREE.ConeGeometry(0.13, 0.42, 6),
    bigEye: new THREE.SphereGeometry(0.15, 8, 6),
    pupil: new THREE.SphereGeometry(0.07, 6, 5),
    mouth: new THREE.SphereGeometry(0.26, 10, 8),
    crown: new THREE.CylinderGeometry(0.34, 0.28, 0.24, 6, 1, true),
  };
}
export type FigureGeo = ReturnType<typeof figureGeometry>;

export interface Rig {
  root: THREE.Group;
  /** Everything that bobs and leans. */
  body: THREE.Group;
  /** The weapon arm, swung from the shoulder. */
  arm: THREE.Group;
  /** Flashes when hit. */
  tint: THREE.MeshToonMaterial;
  /** Wizards: the glowing end of the staff. */
  orb?: THREE.Mesh;
}

const SKIN = ['#ffd9b5', '#f1c08f', '#c98d5e', '#8d5a3b'];
const black = glow('#1c1c28');
const white = glow('#ffffff');

/** A wizard: robe, big round head, pointy hat, a staff with a glowing tip. */
export function wizardRig(g: FigureGeo, robe: string, orbColor: string, skin = SKIN[0]): Rig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const tint = toon(robe);
  const trim = toon('#ffe27a');
  const skinM = toon(skin);
  body.add(part(g.body, tint, 0, 0.62, 0, true), part(g.head, skinM, 0, 1.42, 0, true));
  for (const s of [-1, 1]) body.add(part(g.eye, black, 0.15 * s, 1.47, 0.37), part(g.foot, toon('#5a4030'), 0.2 * s, 0.12, 0.05));
  const hat = part(g.hat, tint, 0, 2.2, -0.04);
  hat.rotation.x = -0.14;
  body.add(hat, part(g.brim, tint, 0, 1.74, 0), part(new THREE.TorusGeometry(0.42, 0.05, 5, 14).rotateX(Math.PI / 2), trim, 0, 1.8, 0));
  body.add(part(g.hand, skinM, -0.5, 0.75, 0.1));
  const arm = new THREE.Group();
  arm.position.set(0.5, 0.95, 0.05);
  const orb = part(g.orb, glow(orbColor), 0, 0.95, 0);
  arm.add(part(g.hand, skinM, 0, 0, 0), part(g.stick, toon('#8a5a34'), 0, 0.1, 0), orb);
  body.add(arm);
  root.add(body);
  return { root, body, arm, tint, orb };
}

/** A soldier of some nation: tabard and helmet in its colour, armed by kind. */
export function soldierRig(g: FigureGeo, kind: UnitKind, color: string, uid: number): Rig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const tint = toon(color);
  const steel = toon('#c9d2de');
  const skinM = toon(SKIN[uid % SKIN.length]);
  body.add(part(g.body, tint, 0, 0.62, 0, true), part(g.head, skinM, 0, 1.42, 0, true), part(g.helmet, kind === 'archer' ? tint : steel, 0, 1.5, 0));
  for (const s of [-1, 1]) body.add(part(g.eye, black, 0.15 * s, 1.4, 0.37), part(g.foot, toon('#4a4a58'), 0.2 * s, 0.12, 0.05));
  if (kind !== 'archer') body.add(part(g.plume, tint, 0, 2.0, 0));
  const arm = new THREE.Group();
  arm.position.set(0.5, 0.95, 0.05);
  arm.add(part(g.hand, skinM));
  if (kind === 'archer') {
    const bow = part(g.bow, toon('#8a5a34'), 0, 0, 0.12);
    bow.rotation.set(0, Math.PI / 2, Math.PI / 2);
    arm.add(bow);
    body.add(part(g.hand, skinM, -0.5, 0.75, 0.1));
  } else {
    arm.add(kind === 'brute' ? part(g.club, toon('#6b4a2f'), 0, 0.55, 0) : part(g.blade, steel, 0, 0.5, 0));
    const shield = part(g.shield, tint, -0.52, 0.8, 0.22);
    shield.rotation.x = Math.PI / 2;
    body.add(shield, part(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 8).rotateX(Math.PI / 2), toon('#ffe27a'), -0.52, 0.8, 0.25));
  }
  body.add(arm);
  root.add(body);
  return { root, body, arm, tint };
}

const MONSTER_COLOR: Partial<Record<UnitKind, string>> = { fiend: '#8e5bd6', spitter: '#5fbf6a', boss: '#d8573a' };

/** A monster: a round body with horns, big eyes and a mouth. The boss wears a crown. */
export function monsterRig(g: FigureGeo, kind: UnitKind): Rig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const tint = toon(MONSTER_COLOR[kind] ?? '#8e5bd6');
  const blob = part(g.blob, tint, 0, 0.62, 0, true);
  blob.scale.set(1, kind === 'spitter' ? 1.25 : 0.95, 1);
  body.add(blob);
  const eyeY = kind === 'spitter' ? 0.95 : 0.78;
  for (const s of [-1, 1]) {
    body.add(part(g.bigEye, white, 0.22 * s, eyeY, 0.48), part(g.pupil, black, 0.23 * s, eyeY, 0.6));
    const horn = part(g.horn, toon('#f4ead2'), 0.3 * s, kind === 'spitter' ? 1.35 : 1.15, 0);
    horn.rotation.z = -0.4 * s;
    body.add(horn, part(g.foot, tint, 0.25 * s, 0.1, 0.1));
  }
  const mouth = part(g.mouth, glow(kind === 'spitter' ? '#2a5a2a' : '#3a1530'), 0, kind === 'spitter' ? 0.6 : 0.45, 0.42);
  mouth.scale.set(1, kind === 'spitter' ? 0.9 : 0.45, 0.5);
  body.add(mouth);
  if (kind === 'boss') body.add(part(g.crown, toon('#ffd24a', { side: THREE.DoubleSide }), 0, 1.28, 0));
  // Monsters have no weapon arm, but the rig wants one to swing.
  const arm = new THREE.Group();
  body.add(arm);
  root.add(body);
  return { root, body, arm, tint };
}

/** One mesh per kind of cover, drawn many times over (instanced), so seventy rocks and trees cost a few draw calls. */
export function buildObstacles(obstacles: Obstacle[], heightAt: (x: number, z: number) => number, biome: Biome | 'city'): THREE.Group {
  const group = new THREE.Group();
  const snow = biome === 'snow';
  const add = (kind: Obstacle['kind'], geo: THREE.BufferGeometry, m: THREE.Material, y: number, squash: [number, number, number] = [1, 1, 1]) => {
    const list = obstacles.filter((o) => o.kind === kind);
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, m, list.length);
    const mat = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    list.forEach((o, i) => {
      q.setFromAxisAngle(up, o.rot);
      mat.compose(new THREE.Vector3(o.x, heightAt(o.x, o.z) + y * o.s, o.z), q, new THREE.Vector3(o.s * squash[0], o.s * squash[1], o.s * squash[2]));
      im.setMatrixAt(i, mat);
    });
    im.castShadow = true;
    im.receiveShadow = true;
    group.add(im);
  };
  // Trees are a trunk and two stacked puffs of leaves.
  add('tree', new THREE.CylinderGeometry(0.25, 0.38, 2.2, 7), toon('#8a5a34'), 1.1);
  add('tree', new THREE.SphereGeometry(1.7, 10, 8), toon(snow ? '#e8f4ff' : '#4fb35a'), 3.3, [1, 0.85, 1]);
  add('tree', new THREE.SphereGeometry(1.15, 10, 8), toon(snow ? '#ffffff' : '#6fcf6a'), 4.7);
  add('rock', new THREE.DodecahedronGeometry(1.5, 1), toon(biome === 'desert' ? '#c98a5e' : snow ? '#b9c6d6' : '#9aa1ad'), 0.6, [1, 0.75, 1]);
  add('wall', new THREE.BoxGeometry(3.6, 2, 0.9), toon(biome === 'desert' ? '#d9a877' : '#b3aca0'), 1);
  add('pillar', new THREE.CylinderGeometry(0.75, 0.9, 5, 10), toon('#cfc8ba'), 2.5);
  add('pillar', new THREE.BoxGeometry(2.1, 0.4, 2.1), toon('#bdb5a6'), 5.1);
  add('cactus', new THREE.CapsuleGeometry(0.5, 3, 4, 10), toon('#4fae6a'), 2);
  add('cactus', new THREE.CapsuleGeometry(0.28, 1, 4, 8).rotateZ(Math.PI / 2).translate(0.75, 0, 0), toon('#5fbe78'), 2.4);
  add('crystal', new THREE.OctahedronGeometry(1.1, 0), toon(snow ? '#9be4ff' : '#c79bff', { emissive: snow ? '#3aa8d8' : '#7a3fd0', emissiveIntensity: 0.7 }), 1.5, [0.8, 1.9, 0.8]);
  return group;
}

/** Magacia's buildings: stalls with striped tents, the guild board and its portal, the fountain, crooked houses. */
export function buildHubProps(obstacles: Obstacle[]): { group: THREE.Group; spin: THREE.Object3D[] } {
  const group = new THREE.Group();
  const spin: THREE.Object3D[] = [];
  const wood = toon('#9a6a3c');
  const stone = toon('#e9e2d2');
  for (const o of obstacles) {
    const g = new THREE.Group();
    g.position.set(o.x, 0, o.z);
    g.rotation.y = o.rot;
    g.scale.setScalar(o.s);
    const roof = toon(o.color ?? '#d8433a');
    if (o.kind === 'stall') {
      g.add(part(new THREE.BoxGeometry(5, 1.1, 1.6), wood, 0, 0.55, 1.4, true));
      for (const sx of [-2.4, 2.4]) for (const sz of [-1.6, 1.8]) g.add(part(new THREE.CylinderGeometry(0.1, 0.1, 3.4, 6), wood, sx, 1.7, sz));
      const tent = part(new THREE.ConeGeometry(4.2, 1.8, 4), roof, 0, 4.2, 0.1, true);
      tent.rotation.y = Math.PI / 4;
      g.add(tent, part(new THREE.BoxGeometry(5.2, 0.5, 0.1), toon('#fff6e0'), 0, 3.3, 2.1));
      g.add(part(new THREE.BoxGeometry(5, 3, 0.3), roof, 0, 1.6, -1.7, true));
    } else if (o.kind === 'board') {
      for (const sx of [-2.6, 2.6]) g.add(part(new THREE.CylinderGeometry(0.16, 0.16, 4.4, 6), wood, sx, 2.2, 0));
      g.add(part(new THREE.BoxGeometry(5.6, 2.8, 0.25), wood, 0, 2.6, 0, true));
      const paper = toon('#fff3d0');
      [-1.8, -0.6, 0.6, 1.8].forEach((px, i) => g.add(part(new THREE.BoxGeometry(0.9, 1.2, 0.05), paper, px, 2.7 + (i % 2) * 0.3, 0.16)));
      g.add(part(new THREE.ConeGeometry(3.4, 0.9, 4).rotateY(Math.PI / 4), roof, 0, 4.5, 0));
      // The portal that carries hired mages to the front.
      const ring = part(new THREE.TorusGeometry(1.7, 0.22, 8, 24), toon('#7b4fd0', { emissive: '#7b4fd0', emissiveIntensity: 0.9 }), 5.2, 2.1, 1.2);
      const disc = part(new THREE.CircleGeometry(1.55, 24), new THREE.MeshBasicMaterial({ color: '#b98cff', transparent: true, opacity: 0.65, side: THREE.DoubleSide }), 5.2, 2.1, 1.2);
      g.add(ring, disc, part(new THREE.BoxGeometry(3.2, 0.3, 1.2), stone, 5.2, 0.15, 1.2));
      spin.push(disc);
    } else if (o.kind === 'fountain') {
      g.add(part(new THREE.CylinderGeometry(3.6, 3.9, 0.9, 20), stone, 0, 0.45, 0, true), part(new THREE.CylinderGeometry(3.2, 3.2, 0.1, 20), glow('#6fd3ff', 0.85), 0, 0.92, 0));
      g.add(part(new THREE.CylinderGeometry(0.5, 0.8, 2.2, 10), stone, 0, 1.4, 0, true));
      const gem = part(new THREE.OctahedronGeometry(0.9, 0), toon('#ffe27a', { emissive: '#ffc93a', emissiveIntensity: 1 }), 0, 3.6, 0);
      gem.scale.y = 1.5;
      g.add(gem);
      spin.push(gem);
    } else if (o.kind === 'house' || o.kind === 'tower') {
      const tower = o.kind === 'tower';
      const h = tower ? 11 : 5.5;
      const wall = toon(tower ? '#d9d2ee' : '#f6ecd6');
      g.add(tower ? part(new THREE.CylinderGeometry(2.4, 2.9, h, 12), wall, 0, h / 2, 0, true) : part(new THREE.BoxGeometry(6.4, h, 5.4), wall, 0, h / 2, 0, true));
      const cap = tower ? part(new THREE.ConeGeometry(3.4, 5, 12), roof, 0, h + 2.5, 0, true) : part(new THREE.ConeGeometry(5.4, 3.6, 4).rotateY(Math.PI / 4), roof, 0, h + 1.8, 0, true);
      cap.rotation.z = tower ? 0.06 : 0;
      g.add(cap);
      const lit = glow('#ffe9a0');
      const n = tower ? 3 : 2;
      for (let i = 0; i < n; i++) g.add(part(new THREE.BoxGeometry(0.9, 1.2, 0.1), lit, tower ? 0 : (i - 0.5) * 2.6, tower ? 3 + i * 2.8 : 3.2, tower ? 2.75 - i * 0.14 : 2.72));
      if (!tower) g.add(part(new THREE.BoxGeometry(1.3, 2.2, 0.1), wood, 0, 1.1, 2.72));
    } else continue;
    group.add(g);
  }
  return { group, spin };
}
