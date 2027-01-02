/* The look of things: chunky, rounded, brightly coloured figures and props in a soft toon shade. Everything here is
   built from smooth simple shapes so it stays light on a phone; swap any builder for a GLB model as real art arrives. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { ELEMENT_COLOR } from '../engine/content';
import { ELEMENTS } from '../engine/schools';
import type { Biome, UnitKind } from '../engine/types';
import { rng } from '../engine/rng';
import { buildNoticeBoard } from './noticeboard';
import { clearing } from './clearing';
import { glint, SHINE } from './shine';
import { snowy } from './snow';
import { ROOM, seatOf, surface } from './surface';
import { Arena, CELLS_DOOR, Obstacle, PORTAL_AT } from './arena';
import { buildCastleDoor } from './castledoor';
import { springWater } from './foliage';
import { buildCellsDoor } from './cellsdoor';
import { CASTLE } from './places';

/**
 * The game's paint: smooth and glossy, like a polished plastic toy. A soft highlight from the sun and a faint sheen at
 * the edges; no banding.
 */
export function paint(color: THREE.ColorRepresentation, extra: THREE.MeshPhongMaterialParameters = {}): THREE.MeshPhongMaterial {
  const m = new THREE.MeshPhongMaterial({ color, shininess: 18, specular: '#141414', ...extra });
  // (Whatever's asked for as glossy as this is metal, or ice, or a jewel; unless it's all but made of light.)
  plastic(m, false, m.shininess >= 90 && !(extra.emissive && m.emissiveIntensity > 0.5));
  // (And whatever of that's neither lit from inside, nor lacquered red, nor black glass, is metal, with a room in it.)
  if (m.userData.metal && !extra.emissive) {
    const { h, s, l } = m.color.getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace);
    m.userData.metal.value = (s > 0.4 && (h < 0.03 || h > 0.94)) || l < 0.1 || (l < 0.2 && s > 0.35) ? 0 : 1;
  }
  return m;
}

/** The colour of the glossy rim light, shared by every material: the scene tints it with the sky it's under. */
export const RIM_LIGHT = { value: new THREE.Color(0.18, 0.18, 0.18) };

/** A faint rim of light where a surface turns away from you, tinted by the sky: it rounds things off. */
/** (`people`: snow only dusts them; see snow.ts. And the colour can be taken out of them: `userData.fade`, 0 to 1; or, at -1,
    what's a bold blue made red and what's a bold red made blue: a shield, on somebody who's changed sides. What people are
    made of, and how it takes the light, is in surface.ts. `metal`: all of it's polished: see shine.ts.) */
export function plastic(m: THREE.MeshPhongMaterial, people = false, metal = false) {
  const uFade = { value: 0 };
  const seat = seatOf(m.name);
  const uMetal = { value: 0 };
  if (metal) m.userData.metal = uMetal;
  if (people) {
    m.userData.fade = uFade;
    m.userData.seat = seat;
  }
  const own = { value: 1 };
  m.userData.opens = own;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uRim = RIM_LIGHT;
    if (people) {
      shader.uniforms.uFade = uFade;
      shader.fragmentShader = 'uniform float uFade;\n' + shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.96, 1.0) * (0.13 + 0.62 * dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114))), max(uFade, 0.0));
  if (uFade < -0.5) {
    vec3 k = diffuseColor.rgb;
    if (k.b > 0.18 && k.r < 0.3 * k.b && k.g < 0.5 * k.b) diffuseColor.rgb = vec3(k.b, 0.28 * k.g, k.r);
    else if (k.r > 0.18 && k.b < 0.16 * k.r && k.g < 0.16 * k.r) diffuseColor.rgb = vec3(k.b, 3.5 * k.g, k.r);
  }`,
      );
    }
    shader.fragmentShader = 'uniform vec3 uRim;\n' + shader.fragmentShader;
    if (people) surface(shader, seat);
    else {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `{
  float rim = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.5);
  outgoingLight += uRim * rim;
}
#include <opaque_fragment>`,
      );
      if (metal) {
        shader.uniforms.uMetal = uMetal;
        shiny(shader);
      }
    }
    snowy(shader, people);
    clearing(shader, own);
  };
  m.customProgramCacheKey = () => (people ? 'legendstale-plastic-people' : metal ? 'legendstale-plastic-metal' : 'legendstale-plastic');
}

/** Polish it (see shine.ts); and what's steel or gold (`uMetal`) mirrors the same room as anybody's armour (see surface.ts). */
function shiny(shader: { fragmentShader: string }) {
  shader.fragmentShader = shader.fragmentShader
    .replace('void main() {', `uniform float uMetal;\n${SHINE}\n${ROOM}\nvoid main() {`)
    .replace('#include <lights_phong_fragment>', `#include <lights_phong_fragment>${glint('1.0', '0.06 + 0.34 * sqrt( material.diffuseColor )', 42)}
float arms = sfYellow(material.diffuseColor);
vec3 armed = material.diffuseColor;
material.specularColor = mix(material.specularColor, mix(vec3(0.9), vec3(1.0, 0.78, 0.42), arms), uMetal);
material.specularShininess += 13.0 * uMetal;
material.diffuseColor *= 1.0 - 0.7 * uMetal;`)
    .replace('#include <opaque_fragment>', `{
  vec3 n = normalize(normal), v = normalize(vViewPosition);
  if (uMetal > 0.5) outgoingLight += sfMirror(armed * 0.9, sfHammered(reflect(-v, n), vViewPosition), 1.0 - clamp(dot(n, v), 0.0, 1.0), arms, 0.0);
  else outgoingLight = mix(outgoingLight, outgoingLight * 0.62 + sqrt(armed) * lsRound(n, v) * 0.62, 0.75);
}
#include <opaque_fragment>`);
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

/** Where one piece of an obstacle is drawn: which instanced mesh, which copy in it, and its resting placement. (One of
    scenery.ts's herds can also thin a copy out to dots, and be told its colour.) */
export interface CoverPart {
  mesh: { setMatrixAt(i: number, m: THREE.Matrix4): void; instanceMatrix: { needsUpdate: boolean }; setFade?(i: number, k: number): void; setTint?(i: number, c: THREE.Color): void };
  index: number;
  base: THREE.Matrix4;
}

export interface Cover {
  group: THREE.Group;
  /** The pieces of each obstacle, to knock about and break. */
  parts: Map<Obstacle, CoverPart[]>;
  /** The colours an obstacle is made of (for its rubble). */
  colors: Map<Obstacle, string[]>;
  /** What's left where a building came down (out of sight till then). */
  wrecks?: Map<Obstacle, CoverPart>;
}

/** One mesh per kind of cover, drawn many times over (instanced), so seventy rocks and trees cost a few draw calls. */
export function buildObstacles(obstacles: Obstacle[], heightAt: (x: number, z: number) => number, biome: Biome | 'city', teams: [string, string] = ['#3f7fe0', '#d8433a']): Cover {
  const group = new THREE.Group();
  const parts = new Map<Obstacle, CoverPart[]>();
  const colors = new Map<Obstacle, string[]>();
  const snow = biome === 'snow';
  // Where a thing stands: on the lowest ground under it, so that on a slope none of it hangs in the air. (A trunk
  // is too slight to matter, and a crag is sunk deep as it is.)
  const footing = (o: Obstacle) => {
    const here = heightAt(o.x, o.z);
    if (o.kind === 'tree' || o.kind === 'cactus' || o.kind === 'crag') return here;
    const dx = Math.cos(o.rot) * o.r * 0.9;
    const dz = -Math.sin(o.rot) * o.r * 0.9;
    return Math.min(here, heightAt(o.x + dx, o.z + dz), heightAt(o.x - dx, o.z - dz), heightAt(o.x - dz, o.z + dx), heightAt(o.x + dz, o.z - dx));
  };
  const add = (kind: Obstacle['kind'], geo: THREE.BufferGeometry, m: THREE.MeshPhongMaterial, y: number, squash: [number, number, number] = [1, 1, 1]) => {
    const list = obstacles.filter((o) => o.kind === kind);
    if (!list.length) return null;
    const im = new THREE.InstancedMesh(geo, m, list.length);
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const color = '#' + m.color.getHexString();
    list.forEach((o, i) => {
      const mat = new THREE.Matrix4();
      q.setFromAxisAngle(up, o.rot);
      mat.compose(new THREE.Vector3(o.x, footing(o) + y * o.s, o.z), q, new THREE.Vector3(o.s * squash[0], o.s * squash[1], o.s * squash[2]));
      im.setMatrixAt(i, mat);
      parts.set(o, [...(parts.get(o) ?? []), { mesh: im, index: i, base: mat }]);
      colors.set(o, [...(colors.get(o) ?? []), color]);
    });
    im.castShadow = true;
    im.receiveShadow = true;
    im.frustumCulled = false; // its pieces move (wobble, topple), so its first bounds don't hold
    group.add(im);
    return im;
  };
  // Trees are a trunk and two stacked puffs of leaves; in the snow, firs: two skirts of needles, the upper one white.
  add('tree', new THREE.CylinderGeometry(0.25, 0.38, 2.2, 16), paint('#8a5a34', { shininess: 30 }), 1.1);
  if (snow) {
    add('tree', new THREE.ConeGeometry(1.75, 3, 14), paint('#5f9c80'), 3.1);
    add('tree', new THREE.ConeGeometry(1.2, 2.6, 14), paint('#f1f8ff'), 4.9);
  } else {
    add('tree', new THREE.SphereGeometry(1.7, 32, 20), paint('#4fb35a'), 3.3, [1, 0.85, 1]);
    add('tree', new THREE.SphereGeometry(1.15, 28, 18), paint('#6fcf6a'), 4.7);
  }
  // Crags: a great standing rock with a lesser one leaning on it, sunk well into the ground (so it sits on a slope).
  const stone = CRAG[biome === 'city' ? 'plains' : biome];
  add('crag', pebble(1.6, 3), paint(stone[0]), 4.6, [1.45, 4.2, 1.45]);
  add('crag', pebble(1.3, 2).translate(1.7, 0, 0.6), paint(stone[1]), 1.6, [1.25, 2.6, 1.25]);
  if (stone[2]) add('crag', pebble(1.25, 2).translate(0, 5.5, 0), paint(stone[2]), 4.6, [1.3, 1.45, 1.3]);
  // A camp's tents: canvas in the army's colour, a pole through the top with a pennant.
  const canvas = add('tent', new THREE.ConeGeometry(2.3, 3.2, 7), paint('#ffffff'), 1.6);
  if (canvas) {
    const c = new THREE.Color();
    obstacles.filter((o) => o.kind === 'tent').forEach((o, i) => canvas.setColorAt(i, c.set(teams[o.side ?? 0]).lerp(WHITE_CANVAS, 0.35)));
    add('tent', mergeGeometries([new THREE.CylinderGeometry(0.07, 0.07, 1.5, 6).translate(0, 0.75, 0), new THREE.BoxGeometry(0.9, 0.42, 0.04).translate(0.5, 1.25, 0)])!, paint('#f4ead2'), 3.1);
    // (Its door: a dark flap on the face that looks down the field, leaning as the canvas does.)
    add('tent', new THREE.CircleGeometry(0.8, 3, Math.PI / 2).translate(0, 0.4, 0).rotateX(-0.62).translate(0, 0, 2.3 * Math.cos(Math.PI / 7) + 0.03).rotateY(Math.PI / 7), paint('#2a2233'), 0);
  }
  add('rock', pebble(1.5), paint(biome === 'desert' ? '#c98a5e' : snow ? '#b9c6d6' : '#9aa1ad'), 0.6, [1, 0.75, 1]);
  add('wall', new RoundedBoxGeometry(3.6, 2, 0.9, 4, 0.28), paint(biome === 'desert' ? '#d9a877' : '#b3aca0'), 1);
  add('pillar', new THREE.CylinderGeometry(0.75, 0.9, 5, 24), paint('#cfc8ba'), 2.5);
  add('pillar', new RoundedBoxGeometry(2.1, 0.4, 2.1, 3, 0.12), paint('#bdb5a6'), 5.1);
  add('cactus', new THREE.CapsuleGeometry(0.5, 3, 8, 20), paint('#4fae6a'), 2);
  add('cactus', new THREE.CapsuleGeometry(0.28, 1, 8, 16).rotateZ(Math.PI / 2).translate(0.75, 0, 0), paint('#5fbe78'), 2.4);
  add('crystal', new THREE.OctahedronGeometry(1.1, 0), paint(snow ? '#9be4ff' : '#c79bff', { emissive: snow ? '#3aa8d8' : '#7a3fd0', emissiveIntensity: 0.7 }), 1.5, [0.8, 1.9, 0.8]);
  return { group, parts, colors };
}

const WHITE_CANVAS = new THREE.Color('#fff6e0');
/** A crag's stone, its lesser rock's, and (where it lies) the snow or moss on its head. */
const CRAG: Record<Biome, [string, string, string?]> = { plains: ['#8f978a', '#7d8a78', '#6fae5c'], desert: ['#cf8a55', '#b9713f'], snow: ['#a9bbd0', '#93a8c2', '#f4faff'], ruins: ['#8d8898', '#777284'] };

/** What grows and lies about on a battlefield between the cover: grass and flowers, dry scrub and bones, frost and
    drifts, weeds and broken stone. Nothing stops at it and nothing breaks it: it's two meshes, drawn many times over. */
const DRESSING: Record<Biome, { tufts: string[]; bits: string[]; bright?: string[] }> = {
  plains: { tufts: ['#5fae4a', '#8fd06a', '#4c9a44', '#a7dd72'], bits: ['#a9adb6', '#8f959f'], bright: ['#fff1a8', '#ffffff', '#ff9ad5', '#b5a8ff'] },
  desert: { tufts: ['#c9b27a', '#b89a5e', '#9aa565'], bits: ['#c98a5e', '#b6764a', '#f2ead8'] },
  snow: { tufts: ['#cfe6f5', '#a9cfe8', '#7fb39a'], bits: ['#ffffff', '#e4eef8', '#b9c6d6'] },
  ruins: { tufts: ['#7f9468', '#93a37c', '#6b8060'], bits: ['#b8b0a2', '#9c9488', '#c9c1b3'], bright: ['#d9c7ff'] },
};

export function buildDressing(arena: Arena): THREE.Group {
  const group = new THREE.Group();
  if (arena.kind !== 'battle' || arena.biome === 'city') return group;
  const look = DRESSING[arena.biome];
  const r = rng((arena.seed ?? 1) ^ 0x2f6b1d);
  const blade = (lean: number, turn: number, h: number) => new THREE.ConeGeometry(0.07, h, 3).translate(0, h / 2, 0).rotateZ(lean).rotateY(turn);
  const tuft = mergeGeometries([blade(0.1, 0, 0.6), blade(0.42, 2.1, 0.5), blade(-0.38, 4.2, 0.46), blade(0.3, 5.3, 0.36)])!;
  const bit = pebble(0.22, 1);
  const dummy = new THREE.Object3D();
  const c = new THREE.Color();
  const lay = (geo: THREE.BufferGeometry, n: number, patch: number, colors: string[], size: [number, number], squash: number, sink: number) => {
    const im = new THREE.InstancedMesh(geo, paint('#ffffff'), n);
    let k = 0;
    for (let tries = 0; k < n && tries < n * 6; tries++) {
      // (In patches: a handful close together, then open ground.)
      const px = (r() - 0.5) * (arena.halfX * 2 - 6);
      const pz = (r() - 0.5) * (arena.halfZ * 2 - 6);
      const color = colors[Math.floor(r() * colors.length)];
      for (let i = 0; i < patch && k < n; i++) {
        const x = px + (r() - 0.5) * patch * 0.9;
        const z = pz + (r() - 0.5) * patch * 0.9;
        const y = arena.heightAt(x, z);
        if (y < 0.12 || Math.abs(x) > arena.halfX - 1 || Math.abs(z) > arena.halfZ - 1) continue;
        const s = size[0] + r() * (size[1] - size[0]);
        dummy.position.set(x, y - sink * s, z);
        dummy.rotation.set(0, r() * Math.PI * 2, 0);
        dummy.scale.set(s, s * squash, s);
        dummy.updateMatrix();
        im.setMatrixAt(k, dummy.matrix);
        im.setColorAt(k, c.set(r() < 0.75 ? color : colors[Math.floor(r() * colors.length)]).multiplyScalar(0.85 + r() * 0.3));
        k++;
      }
    }
    im.count = k;
    im.receiveShadow = true;
    group.add(im);
  };
  // (Where a map has grass of its own, terrain.ts grows it.)
  if (!arena.place) lay(tuft, 560, 7, look.tufts, [0.8, 1.7], 1, 0.05);
  lay(bit, look.bright ? 190 : 300, 3, look.bits, [0.6, 2.2], 0.7, 0.25);
  if (look.bright) lay(bit, 150, 6, look.bright, [0.45, 0.8], 1, -0.35); // (flowers: low heads in the grass)
  return group;
}

/** What in Magacia isn't a model: the guild's board and its portal, and the fountain. */
export interface HubPortal {
  /** The channel cut round the inside of its stones, and the eight schools' gems set in them (lit one by one as it wakes). */
  seam: THREE.MeshPhongMaterial;
  gems: THREE.MeshPhongMaterial[];
}

/** The stones of it: sixteen, shouldered together in a ring, over two steps; every other one with a school's gem in it. */
export function gateStones(): HubPortal & { group: THREE.Group } {
  const group = new THREE.Group();
  const stone = paint('#d9d0c4');
  const trim = paint('#d8a94a', { shininess: 90 });
  const seam = paint('#8f5cff', { emissive: '#8f5cff', emissiveIntensity: 0.9 });
  const N = 16;
  const wedge = (a: number, wide: number, r0: number, r1: number, deep: number) => {
    const s = new THREE.Shape();
    s.absarc(0, 0, r1, a - wide, a + wide, false);
    s.absarc(0, 0, r0, a + wide, a - wide, true);
    return new THREE.ExtrudeGeometry(s, { depth: deep, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1, curveSegments: 3 }).translate(0, 0, -deep / 2);
  };
  const half = Math.PI / N;
  const [ring, keys]: THREE.BufferGeometry[][] = [[], []];
  // (Every other stone stands out a little: the ones with a gem.)
  for (let i = 0; i < N; i++) (i % 2 ? ring : keys).push(wedge(half * 2 * i + Math.PI / 2, half - 0.022, 1.64, i % 2 ? 2.08 : 2.2, i % 2 ? 0.46 : 0.6));
  group.add(part(mergeGeometries([...ring, ...keys]), stone, 0, 0, 0, true));
  group.add(part(new THREE.TorusGeometry(1.62, 0.055, 10, 64), seam));
  group.add(part(mergeGeometries([0.27, -0.27].map((z) => new THREE.TorusGeometry(1.7, 0.035, 8, 64).translate(0, 0, z))), trim));
  const gems = ELEMENTS.map((e, i) => {
    const m = paint(ELEMENT_COLOR[e], { emissive: ELEMENT_COLOR[e], emissiveIntensity: 0.35, shininess: 120 });
    const a = Math.PI / 2 - (i / 8) * Math.PI * 2;
    const g = new THREE.OctahedronGeometry(0.13, 0).scale(0.85, 1.25, 0.6).rotateZ(a - Math.PI / 2);
    group.add(part(mergeGeometries([0.34, -0.34].map((z) => g.clone().translate(Math.cos(a) * 1.93, Math.sin(a) * 1.93, z))), m));
    return m;
  });
  return { group, seam, gems };
}

export function buildHubProps(obstacles: Obstacle[], heightAt: (x: number, z: number) => number): { group: THREE.Group; spin: THREE.Object3D[]; portal: HubPortal | null } {
  const group = new THREE.Group();
  const spin: THREE.Object3D[] = [];
  let portal: HubPortal | null = null;
  const stone = paint('#e9e2d2');
  for (const o of obstacles) {
    const g = new THREE.Group();
    g.position.set(o.x, heightAt(o.x, o.z), o.z);
    g.rotation.y = o.rot;
    g.scale.setScalar(o.s);
    if (o.kind === 'board') {
      const board = buildNoticeBoard();
      g.add(board.group);
      spin.push(board.gem);
      // The portal that carries hired mages to the front (it wakes up when one steps through: see the scene).
      const gate = gateStones();
      gate.group.position.set(PORTAL_AT.x, PORTAL_AT.y, PORTAL_AT.z);
      g.add(gate.group, part(new RoundedBoxGeometry(4.2, 0.24, 2.4, 3, 0.08), stone, PORTAL_AT.x, 0.06, PORTAL_AT.z), part(new RoundedBoxGeometry(3.3, 0.26, 1.5, 3, 0.08), stone, PORTAL_AT.x, 0.24, PORTAL_AT.z));
      portal = gate;
    } else if (o.kind === 'fountain') {
      g.add(part(new THREE.CylinderGeometry(3.6, 3.9, 0.9, 48), stone, 0, 0.45, 0, true), part(new THREE.CircleGeometry(3.2, 48).rotateX(-Math.PI / 2), springWater(false), 0, 0.93, 0));
      g.add(part(new THREE.CylinderGeometry(0.5, 0.8, 2.2, 24), stone, 0, 1.4, 0, true));
      g.add(part(new THREE.CylinderGeometry(1.7, 1.2, 0.35, 32), stone, 0, 2.5, 0, true), part(new THREE.CircleGeometry(1.62, 32).rotateX(-Math.PI / 2), springWater(false), 0, 2.69, 0));
      // (Over the lip of the upper bowl, and out a little as it comes down.)
      g.add(part(new THREE.CylinderGeometry(1.72, 2.02, 1.78, 48, 6, true), springWater(true), 0, 1.81, 0));
      const gem = part(new THREE.OctahedronGeometry(0.75, 0).scale(1, 1.7, 1), paint('#ffe27a', { emissive: '#ffc93a', emissiveIntensity: 1 }), 0, 4.6, 0);
      g.add(gem);
      // Round the Concord's own, one for each of the eight schools.
      const eight = new THREE.Group();
      eight.position.y = 4.4;
      ELEMENTS.forEach((e, i) => {
        const a = (i / 8) * Math.PI * 2;
        eight.add(part(new THREE.OctahedronGeometry(0.3, 0).scale(1, 1.6, 1), paint(ELEMENT_COLOR[e], { emissive: ELEMENT_COLOR[e], emissiveIntensity: 0.7 }), Math.sin(a) * 2.1, Math.sin(a * 2) * 0.35, Math.cos(a) * 2.1));
      });
      g.add(eight);
      spin.push(gem, eight);
    } else continue;
    group.add(g);
  }
  // (A proper door on the castle.)
  const door = buildCastleDoor();
  door.group.position.set(0, heightAt(0, -CASTLE.door), -CASTLE.face);
  group.add(door.group);
  const cells = buildCellsDoor();
  cells.position.set(CELLS_DOOR.x, heightAt(CELLS_DOOR.x, CELLS_DOOR.z + 1), CELLS_DOOR.z);
  group.add(cells);
  return { group, spin, portal };
}
