/* The look of things: chunky, rounded, brightly coloured figures and props in a soft toon shade. Everything here is
   built from smooth simple shapes so it stays light on a phone; swap any builder for a GLB model as real art arrives. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Biome, UnitKind } from '../engine/types';
import { Obstacle, PORTAL_AT } from './arena';

/**
 * The game's paint: smooth and glossy, like a polished plastic toy. A soft highlight from the sun and a faint sheen at
 * the edges; no banding.
 */
export function paint(color: THREE.ColorRepresentation, extra: THREE.MeshPhongMaterialParameters = {}): THREE.MeshPhongMaterial {
  const m = new THREE.MeshPhongMaterial({ color, shininess: 18, specular: '#141414', ...extra });
  plastic(m);
  return m;
}

/** The colour of the glossy rim light, shared by every material: the scene tints it with the sky it's under. */
export const RIM_LIGHT = { value: new THREE.Color(0.18, 0.18, 0.18) };

/** A faint rim of light where a surface turns away from you, tinted by the sky: it rounds things off. */
export function plastic(m: THREE.MeshPhongMaterial) {
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uRim = RIM_LIGHT;
    shader.fragmentShader = 'uniform vec3 uRim;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `{
  float rim = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.5);
  outgoingLight += uRim * rim;
}
#include <opaque_fragment>`,
    );
  };
  m.customProgramCacheKey = () => 'legendstale-plastic';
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

/** How a place looks and is lit: its ground, its sky, and the time of day. */
export interface Palette {
  /** The sky straight up, and at the horizon (distant ground fades into this too). */
  skyTop: string;
  horizon: string;
  fog: [number, number];
  /** Battlefields: a mist that closes in the view (its colour, and where it starts and where nothing shows through),
      in place of `fog`; the sky's horizon goes the same colour, so the far side of the field melts into it. */
  mist?: { color: string; near: number; far: number };
  groundA: string;
  groundB: string;
  sun: string;
  sunPower: number;
  /** Where the sun is: compass degrees (0 is behind where you start, looking out over the field) and height in degrees. */
  sunAt: [number, number];
  /** Light from the sky above and bounced off the ground below: this is the colour shadows take. */
  skyLight: string;
  groundLight: string;
  ambient: number;
  /** A soft second light from the other side, so the shaded side of things still has shape. */
  fill: string;
  fillPower: number;
  /** The rim of gloss on everything, picked up from the sky. */
  rim: string;
  exposure: number;
}

export const PALETTES: Record<Biome | 'city', Palette> = {
  // Magacia: a warm, golden afternoon.
  city: { skyTop: '#3d86ea', horizon: '#ffe2bd', fog: [90, 260], groundA: '#efdcb4', groundB: '#d4c0ec', sun: '#ffd49a', sunPower: 3.5, sunAt: [55, 36], skyLight: '#c8d3ee', groundLight: '#c9a77a', ambient: 0.8, fill: '#b0c4f5', fillPower: 0.3, rim: '#3e3a3a', exposure: 1.0 },
  // The plains: a bright, clear day.
  plains: { skyTop: '#2f80e4', horizon: '#d6ecff', fog: [60, 200], mist: { color: '#dbe7ee', near: 6, far: 56 }, groundA: '#7fc25a', groundB: '#a8d468', sun: '#fff0d4', sunPower: 3.0, sunAt: [40, 47], skyLight: '#a8ccf5', groundLight: '#6f9a44', ambient: 0.85, fill: '#a4c4ff', fillPower: 0.3, rim: '#34404c', exposure: 0.97 },
  // The desert: hot, low, orange sun.
  desert: { skyTop: '#4a8ed8', horizon: '#ffe0b8', fog: [60, 200], mist: { color: '#efdcc6', near: 8, far: 62 }, groundA: '#efcb8f', groundB: '#e0aa70', sun: '#ffe4bd', sunPower: 3.1, sunAt: [70, 38], skyLight: '#bcd4ff', groundLight: '#c79c6c', ambient: 0.85, fill: '#a7b6ff', fillPower: 0.3, rim: '#4a3a30', exposure: 0.95 },
  // The snow: a crisp morning with a low pink sun and blue shadows.
  snow: { skyTop: '#4d86d4', horizon: '#f2e2ec', fog: [55, 190], mist: { color: '#e6ecf5', near: 4, far: 48 }, groundA: '#eef4fb', groundB: '#c7dbef', sun: '#ffdcc2', sunPower: 2.9, sunAt: [30, 22], skyLight: '#98bdf0', groundLight: '#d6e2f2', ambient: 0.75, fill: '#7ea4e6', fillPower: 0.4, rim: '#3c4a64', exposure: 0.95 },
  // The ruins: dusk, a red sun low across the stones, and a violet sky.
  ruins: { skyTop: '#3a3a86', horizon: '#ffb08c', fog: [50, 180], mist: { color: '#cdb6c4', near: 5, far: 52 }, groundA: '#a7b08c', groundB: '#86929f', sun: '#ffb98a', sunPower: 3.0, sunAt: [100, 21], skyLight: '#a69ee0', groundLight: '#77725a', ambient: 1.05, fill: '#8f98ff', fillPower: 0.45, rim: '#4a3c66', exposure: 1.08 },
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
  tint: THREE.MeshPhongMaterial;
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
  const tint = paint(robe);
  const trim = paint('#ffe27a');
  const skinM = paint(skin);
  body.add(part(g.body, tint, 0, 0.62, 0, true), part(g.head, skinM, 0, 1.42, 0, true));
  for (const s of [-1, 1]) body.add(part(g.eye, black, 0.15 * s, 1.47, 0.37), part(g.foot, paint('#5a4030'), 0.2 * s, 0.12, 0.05));
  const hat = part(g.hat, tint, 0, 2.2, -0.04);
  hat.rotation.x = -0.14;
  body.add(hat, part(g.brim, tint, 0, 1.74, 0), part(new THREE.TorusGeometry(0.42, 0.05, 5, 14).rotateX(Math.PI / 2), trim, 0, 1.8, 0));
  body.add(part(g.hand, skinM, -0.5, 0.75, 0.1));
  const arm = new THREE.Group();
  arm.position.set(0.5, 0.95, 0.05);
  const orb = part(g.orb, glow(orbColor), 0, 0.95, 0);
  arm.add(part(g.hand, skinM, 0, 0, 0), part(g.stick, paint('#8a5a34'), 0, 0.1, 0), orb);
  body.add(arm);
  root.add(body);
  return { root, body, arm, tint, orb };
}

/** A soldier of some nation: tabard and helmet in its colour, armed by kind. */
export function soldierRig(g: FigureGeo, kind: UnitKind, color: string, uid: number): Rig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const tint = paint(color);
  const steel = paint('#c9d2de');
  const skinM = paint(SKIN[uid % SKIN.length]);
  body.add(part(g.body, tint, 0, 0.62, 0, true), part(g.head, skinM, 0, 1.42, 0, true), part(g.helmet, kind === 'archer' ? tint : steel, 0, 1.5, 0));
  for (const s of [-1, 1]) body.add(part(g.eye, black, 0.15 * s, 1.4, 0.37), part(g.foot, paint('#4a4a58'), 0.2 * s, 0.12, 0.05));
  if (kind !== 'archer') body.add(part(g.plume, tint, 0, 2.0, 0));
  const arm = new THREE.Group();
  arm.position.set(0.5, 0.95, 0.05);
  arm.add(part(g.hand, skinM));
  if (kind === 'archer') {
    const bow = part(g.bow, paint('#8a5a34'), 0, 0, 0.12);
    bow.rotation.set(0, Math.PI / 2, Math.PI / 2);
    arm.add(bow);
    body.add(part(g.hand, skinM, -0.5, 0.75, 0.1));
  } else {
    arm.add(kind === 'brute' ? part(g.club, paint('#6b4a2f'), 0, 0.55, 0) : part(g.blade, steel, 0, 0.5, 0));
    const shield = part(g.shield, tint, -0.52, 0.8, 0.22);
    shield.rotation.x = Math.PI / 2;
    body.add(shield, part(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 8).rotateX(Math.PI / 2), paint('#ffe27a'), -0.52, 0.8, 0.25));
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
  const tint = paint(MONSTER_COLOR[kind] ?? '#8e5bd6');
  const blob = part(g.blob, tint, 0, 0.62, 0, true);
  blob.scale.set(1, kind === 'spitter' ? 1.25 : 0.95, 1);
  body.add(blob);
  const eyeY = kind === 'spitter' ? 0.95 : 0.78;
  for (const s of [-1, 1]) {
    body.add(part(g.bigEye, white, 0.22 * s, eyeY, 0.48), part(g.pupil, black, 0.23 * s, eyeY, 0.6));
    const horn = part(g.horn, paint('#f4ead2'), 0.3 * s, kind === 'spitter' ? 1.35 : 1.15, 0);
    horn.rotation.z = -0.4 * s;
    body.add(horn, part(g.foot, tint, 0.25 * s, 0.1, 0.1));
  }
  const mouth = part(g.mouth, glow(kind === 'spitter' ? '#2a5a2a' : '#3a1530'), 0, kind === 'spitter' ? 0.6 : 0.45, 0.42);
  mouth.scale.set(1, kind === 'spitter' ? 0.9 : 0.45, 0.5);
  body.add(mouth);
  if (kind === 'boss') body.add(part(g.crown, paint('#ffd24a', { side: THREE.DoubleSide }), 0, 1.28, 0));
  // Monsters have no weapon arm, but the rig wants one to swing.
  const arm = new THREE.Group();
  body.add(arm);
  root.add(body);
  return { root, body, arm, tint };
}

/** A smooth, slightly lumpy boulder (the same lumps every time). */
export function pebble(radius: number, detail = 4): THREE.BufferGeometry {
  const base = new THREE.IcosahedronGeometry(radius, detail);
  base.deleteAttribute('normal');
  base.deleteAttribute('uv');
  const geo = mergeVertices(base);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    const bump = 1 + 0.09 * Math.sin(v.x * 4.1 + 1.3) * Math.cos(v.z * 3.7) + 0.06 * Math.sin(v.y * 5.3 + v.x * 2.1) - 0.12 * Math.max(0, -v.y);
    pos.setXYZ(i, v.x * radius * bump, v.y * radius * bump, v.z * radius * bump);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Where one piece of an obstacle is drawn: which instanced mesh, which copy in it, and its resting placement. */
export interface CoverPart {
  mesh: THREE.InstancedMesh;
  index: number;
  base: THREE.Matrix4;
}

export interface Cover {
  group: THREE.Group;
  /** The pieces of each obstacle, to knock about and break. */
  parts: Map<Obstacle, CoverPart[]>;
  /** The colours an obstacle is made of (for its rubble). */
  colors: Map<Obstacle, string[]>;
}

/** One mesh per kind of cover, drawn many times over (instanced), so seventy rocks and trees cost a few draw calls. */
export function buildObstacles(obstacles: Obstacle[], heightAt: (x: number, z: number) => number, biome: Biome | 'city'): Cover {
  const group = new THREE.Group();
  const parts = new Map<Obstacle, CoverPart[]>();
  const colors = new Map<Obstacle, string[]>();
  const snow = biome === 'snow';
  const add = (kind: Obstacle['kind'], geo: THREE.BufferGeometry, m: THREE.MeshPhongMaterial, y: number, squash: [number, number, number] = [1, 1, 1]) => {
    const list = obstacles.filter((o) => o.kind === kind);
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, m, list.length);
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const color = '#' + m.color.getHexString();
    list.forEach((o, i) => {
      const mat = new THREE.Matrix4();
      q.setFromAxisAngle(up, o.rot);
      mat.compose(new THREE.Vector3(o.x, heightAt(o.x, o.z) + y * o.s, o.z), q, new THREE.Vector3(o.s * squash[0], o.s * squash[1], o.s * squash[2]));
      im.setMatrixAt(i, mat);
      parts.set(o, [...(parts.get(o) ?? []), { mesh: im, index: i, base: mat }]);
      colors.set(o, [...(colors.get(o) ?? []), color]);
    });
    im.castShadow = true;
    im.receiveShadow = true;
    im.frustumCulled = false; // its pieces move (wobble, topple), so its first bounds don't hold
    group.add(im);
  };
  // Trees are a trunk and two stacked puffs of leaves.
  add('tree', new THREE.CylinderGeometry(0.25, 0.38, 2.2, 16), paint('#8a5a34', { shininess: 30 }), 1.1);
  add('tree', new THREE.SphereGeometry(1.7, 32, 20), paint(snow ? '#e8f4ff' : '#4fb35a'), 3.3, [1, 0.85, 1]);
  add('tree', new THREE.SphereGeometry(1.15, 28, 18), paint(snow ? '#ffffff' : '#6fcf6a'), 4.7);
  add('rock', pebble(1.5), paint(biome === 'desert' ? '#c98a5e' : snow ? '#b9c6d6' : '#9aa1ad'), 0.6, [1, 0.75, 1]);
  add('wall', new RoundedBoxGeometry(3.6, 2, 0.9, 4, 0.28), paint(biome === 'desert' ? '#d9a877' : '#b3aca0'), 1);
  add('pillar', new THREE.CylinderGeometry(0.75, 0.9, 5, 24), paint('#cfc8ba'), 2.5);
  add('pillar', new RoundedBoxGeometry(2.1, 0.4, 2.1, 3, 0.12), paint('#bdb5a6'), 5.1);
  add('cactus', new THREE.CapsuleGeometry(0.5, 3, 8, 20), paint('#4fae6a'), 2);
  add('cactus', new THREE.CapsuleGeometry(0.28, 1, 8, 16).rotateZ(Math.PI / 2).translate(0.75, 0, 0), paint('#5fbe78'), 2.4);
  add('crystal', new THREE.OctahedronGeometry(1.1, 0), paint(snow ? '#9be4ff' : '#c79bff', { emissive: snow ? '#3aa8d8' : '#7a3fd0', emissiveIntensity: 0.7 }), 1.5, [0.8, 1.9, 0.8]);
  return { group, parts, colors };
}

// A portal's face: a disc of slowly turning spiral light that spins faster (and burns brighter) as `uPower` rises.

export function portalMaterial(color: string, core = '#ffffff'): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPower: { value: 0 }, uColor: { value: new THREE.Color(color) }, uCore: { value: new THREE.Color(core) }, uOpacity: { value: 1 } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime, uPower, uOpacity;
      uniform vec3 uColor, uCore;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float a = atan(p.y, p.x);
        float spiral = sin(a * 3.0 + r * 11.0 - uTime * (2.5 + uPower * 10.0));
        float band = smoothstep(0.1, 1.0, spiral);
        vec3 col = mix(uColor, uCore, clamp((1.0 - r) * (0.5 + uPower * 0.6) + band * 0.3, 0.0, 1.0));
        float alpha = (0.5 + 0.35 * band) * smoothstep(1.0, 0.82, r) + (1.0 - r) * uPower * 0.5;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0) * uOpacity);
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

/** Magacia's buildings: stalls with striped tents, the guild board and its portal, the fountain, crooked houses. */
export interface HubPortal {
  ring: THREE.MeshPhongMaterial;
  face: THREE.ShaderMaterial;
  disc: THREE.Mesh;
}

export function buildHubProps(obstacles: Obstacle[]): { group: THREE.Group; spin: THREE.Object3D[]; portal: HubPortal | null } {
  const group = new THREE.Group();
  const spin: THREE.Object3D[] = [];
  let portal: HubPortal | null = null;
  const wood = paint('#9a6a3c');
  const stone = paint('#e9e2d2');
  for (const o of obstacles) {
    const g = new THREE.Group();
    g.position.set(o.x, 0, o.z);
    g.rotation.y = o.rot;
    g.scale.setScalar(o.s);
    const roof = paint(o.color ?? '#d8433a');
    if (o.kind === 'stall') {
      g.add(part(new RoundedBoxGeometry(5, 1.1, 1.6, 3, 0.2), wood, 0, 0.55, 1.4, true));
      for (const sx of [-2.4, 2.4]) for (const sz of [-1.6, 1.8]) g.add(part(new THREE.CylinderGeometry(0.1, 0.1, 3.4, 12), wood, sx, 1.7, sz));
      const tent = part(new THREE.ConeGeometry(4.2, 1.8, 4), roof, 0, 4.2, 0.1, true);
      tent.rotation.y = Math.PI / 4;
      g.add(tent, part(new THREE.BoxGeometry(5.2, 0.5, 0.1), paint('#fff6e0'), 0, 3.3, 2.1));
      g.add(part(new RoundedBoxGeometry(5, 3, 0.3, 3, 0.1), roof, 0, 1.6, -1.7, true));
    } else if (o.kind === 'board') {
      for (const sx of [-2.6, 2.6]) g.add(part(new THREE.CylinderGeometry(0.16, 0.16, 4.4, 12), wood, sx, 2.2, 0));
      g.add(part(new RoundedBoxGeometry(5.6, 2.8, 0.25, 3, 0.1), wood, 0, 2.6, 0, true));
      const paper = paint('#fff3d0');
      [-1.8, -0.6, 0.6, 1.8].forEach((px, i) => g.add(part(new THREE.BoxGeometry(0.9, 1.2, 0.05), paper, px, 2.7 + (i % 2) * 0.3, 0.16)));
      g.add(part(new THREE.ConeGeometry(3.4, 0.9, 4).rotateY(Math.PI / 4), roof, 0, 4.5, 0));
      // The portal that carries hired mages to the front (it wakes up when one steps through: see the scene).
      const ringMat = paint('#7b4fd0', { emissive: '#7b4fd0', emissiveIntensity: 0.9 });
      const face = portalMaterial('#9b6bff', '#f3e8ff');
      const ring = part(new THREE.TorusGeometry(1.7, 0.22, 16, 48), ringMat, PORTAL_AT.x, PORTAL_AT.y, PORTAL_AT.z);
      const disc = part(new THREE.CircleGeometry(1.55, 48), face, PORTAL_AT.x, PORTAL_AT.y, PORTAL_AT.z);
      disc.renderOrder = 2;
      g.add(ring, disc, part(new RoundedBoxGeometry(3.2, 0.3, 1.2, 3, 0.1), stone, PORTAL_AT.x, 0.15, PORTAL_AT.z));
      portal = { ring: ringMat, face, disc };
    } else if (o.kind === 'fountain') {
      g.add(part(new THREE.CylinderGeometry(3.6, 3.9, 0.9, 48), stone, 0, 0.45, 0, true), part(new THREE.CylinderGeometry(3.2, 3.2, 0.1, 48), glow('#6fd3ff', 0.85), 0, 0.92, 0));
      g.add(part(new THREE.CylinderGeometry(0.5, 0.8, 2.2, 24), stone, 0, 1.4, 0, true));
      const gem = part(new THREE.OctahedronGeometry(0.9, 0), paint('#ffe27a', { emissive: '#ffc93a', emissiveIntensity: 1 }), 0, 3.6, 0);
      gem.scale.y = 1.5;
      g.add(gem);
      spin.push(gem);
    } else if (o.kind === 'house' || o.kind === 'tower') {
      const tower = o.kind === 'tower';
      const h = tower ? 11 : 5.5;
      const wall = paint(tower ? '#d9d2ee' : '#f6ecd6');
      g.add(tower ? part(new THREE.CylinderGeometry(2.4, 2.9, h, 32), wall, 0, h / 2, 0, true) : part(new RoundedBoxGeometry(6.4, h, 5.4, 4, 0.35), wall, 0, h / 2, 0, true));
      const cap = tower ? part(new THREE.ConeGeometry(3.4, 5, 32), roof, 0, h + 2.5, 0, true) : part(new THREE.ConeGeometry(5.4, 3.6, 4).rotateY(Math.PI / 4), roof, 0, h + 1.8, 0, true);
      cap.rotation.z = tower ? 0.06 : 0;
      g.add(cap);
      const lit = glow('#ffe9a0');
      const n = tower ? 3 : 2;
      for (let i = 0; i < n; i++) g.add(part(new THREE.BoxGeometry(0.9, 1.2, 0.1), lit, tower ? 0 : (i - 0.5) * 2.6, tower ? 3 + i * 2.8 : 3.2, tower ? 2.75 - i * 0.14 : 2.72));
      if (!tower) g.add(part(new THREE.BoxGeometry(1.3, 2.2, 0.1), wood, 0, 1.1, 2.72));
    } else continue;
    group.add(g);
  }
  return { group, spin, portal };
}
