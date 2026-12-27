// The judge of Scales of Truth (spells8.ts). Its head, its breast and its fists are carved (made with Meshy, cut down to those by
// scripts/rig-judge.py); all the rest of it is made and moved here, so that it's loose: its wings are feathers (plumage.ts), and
// its robe, its sleeves, its hair and its ribbons cloth (robe.ts). From its hands hang the pans of its scales; round its head are
// the twelve hours it weighs you for; and it has a sword of light.

import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CardSprite } from './fxkit';
import { modelNow } from './models';
import type { Look } from './props2';
import { LAID } from './props7';
import { AGAINST, BONE, DROP, follow, FOR, held, HIPS, holds, loose, RISE, SHOULDER } from './judgement';
import { type Lit, plumage } from './plumage';
import { drapery, type Worn } from './robe';
import { JUDGE, WEIGHING } from './scales';

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const NONE = new THREE.Quaternion();
const lerp3 = THREE.MathUtils.lerp;
const clamp = THREE.MathUtils.clamp;
const smooth = (a: number, b: number, v: number) => THREE.MathUtils.smoothstep(v, a, b);

const BONES = ['waist', 'chest', 'neck', 'head', 'handH', 'handS'] as const;
type Name = (typeof BONES)[number];
interface Figure {
  obj: THREE.Object3D;
  mat: THREE.MeshLambertMaterial;
  bones: Record<Name, THREE.Bone>;
  /** Each bone as it stands: which way it lies in the figure's own space, and its parent's the other way round; and the way back
   *  from where it stands. */
  rest: Record<Name, { lies: THREE.Quaternion; under: THREE.Quaternion; undo: THREE.Matrix4 }>;
}

function figure(lit: Lit): Figure | null {
  const gltf = modelNow('mJudge');
  if (!gltf) return null;
  const obj = cloneSkinned(gltf.scene);
  let map: THREE.Texture | null = null;
  const bones = {} as Figure['bones'];
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) map = map ?? (m.material as THREE.MeshStandardMaterial).map ?? null;
    if ((o as THREE.Bone).isBone) bones[o.name as Name] = o as THREE.Bone;
  });
  const mat = new THREE.MeshLambertMaterial({ map, transparent: true, side: THREE.DoubleSide, forceSinglePass: true, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.4 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, lit);
    // (Its throat was painted black, for the shadow of its chin; which from below looks like a beard. It's as pale as its face.)
    s.vertexShader = `varying vec3 vCarved;\n${s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCarved = position;')}`;
    s.fragmentShader = `uniform float uT, uPower; uniform vec3 uGlow; varying vec3 vCarved;\n${s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
  float throat = smoothstep(0.49, 0.515, vCarved.y) * smoothstep(0.66, 0.63, vCarved.y) * smoothstep(0.09, 0.075, abs(vCarved.x));
  throat *= smoothstep(0.3, 0.12, max(diffuseColor.r, diffuseColor.g));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.4, 0.31, 0.22), throat);
  // (And above its blindfold it's hair, not brow: what's combed back over that is in robe.ts.)
  float crown = smoothstep(0.785, 0.8, vCarved.y) * smoothstep(0.12, 0.3, max(diffuseColor.r, diffuseColor.g));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.52, 0.35, 0.13) * (0.82 + 0.28 * sin(vCarved.x * 230.0 + sin(vCarved.z * 40.0))), crown);`).replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
  float rim = 1.0 - abs(dot(normalize(vViewPosition), normal));
  totalEmissiveRadiance += uGlow * rim * rim * (0.34 + 0.45 * uPower);`,
    )}`;
  };
  mat.customProgramCacheKey = () => 'judge-carved';
  obj.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (!m.isMesh) return;
    m.material = mat;
    m.frustumCulled = false;
  });
  // (Modelled about its middle: its feet put at 0.)
  obj.position.y = JUDGE.tall / 2;
  obj.updateMatrixWorld(true);
  const rest = {} as Figure['rest'];
  for (const name of BONES) {
    const b = bones[name];
    rest[name] = { lies: b.getWorldQuaternion(new THREE.Quaternion()), under: b.parent!.getWorldQuaternion(new THREE.Quaternion()).invert(), undo: b.matrixWorld.clone().invert() };
  }
  return { obj, mat, bones, rest };
}

const GOLD = { color: '#f0b848', emissive: '#a86a14' };
const FAIR = new THREE.Color('#ffc545');
const FOUL = new THREE.Color('#ff2a1c');
/** How far across a pan is, from its middle. */
const PAN = 0.17;
/** How near the middle of it a pan can swing. */
const ROOM = 0.35;
/** A pan on its three chains, hung from 0. */
function panGeometry() {
  const r = PAN;
  const parts: THREE.BufferGeometry[] = [new THREE.LatheGeometry([[0, -0.085], [0.07, -0.076], [0.13, -0.046], [r, 0], [r + 0.02, 0.01], [r + 0.016, 0.024], [r - 0.012, 0.01], [0.115, -0.03], [0, -0.06]].map(([x, y]) => new THREE.Vector2(x, y)), 20).translate(0, -DROP, 0)];
  const long = Math.hypot(r, DROP);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    const chain = new THREE.Quaternion().setFromUnitVectors(Y, new THREE.Vector3(-Math.sin(a) * r, DROP, -Math.cos(a) * r).normalize());
    // (Bead by bead, so it catches the light all the way up.)
    for (let j = 0; j < 9; j++) parts.push(new THREE.OctahedronGeometry(1).scale(0.011, long / 17, 0.011).translate(0, ((j + 0.5) / 9 - 0.5) * long, 0).applyQuaternion(chain).translate((Math.sin(a) * r) / 2, -DROP / 2, (Math.cos(a) * r) / 2));
  }
  parts.push(new THREE.TorusGeometry(0.03, 0.009, 5, 10));
  return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)))!;
}
/** A blade along +y, one long and one from its middle to its edge, a ridge down it. `uv`: across (0 the ridge, 1 the edge), and along. */
function bladeGeometry() {
  const at: [number, number][] = [[0, 0.62], [0.02, 0.62], [0.045, 1], [0.1, 0.82], [0.5, 0.74], [0.8, 0.86], [0.88, 0.8], [0.95, 0.42], [1, 0]];
  const pos: number[] = [];
  const uv: number[] = [];
  const put = (i: number, side: number, front: number) => {
    const [y, w] = at[i];
    pos.push(side * w, y, side ? 0 : front * 0.3 * w);
    uv.push(Math.abs(side), y);
  };
  for (let i = 0; i + 1 < at.length; i++) for (const s of [-1, 1]) for (const f of [-1, 1]) for (const [j, k] of [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]]) put(i + j, k ? s : 0, f);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
/** Its hilt: a grip, a ball at the end of it, and a guard like a pair of raised wings. */
function hiltGeometry() {
  const parts: THREE.BufferGeometry[] = [new THREE.CylinderGeometry(0.2, 0.24, 2.6, 8).translate(0, -1.3, 0), new THREE.SphereGeometry(0.42, 10, 8).translate(0, -2.8, 0), new THREE.OctahedronGeometry(0.62).scale(1, 1.3, 0.7)];
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) parts.push(new THREE.ConeGeometry(0.3 - i * 0.05, 3.1 - i * 0.75, 6).translate(0, (3.1 - i * 0.75) / 2, 0).rotateZ(-s * (1.36 - i * 0.24)).translate(0, i * 0.16, 0));
  return mergeGeometries(parts.map((g) => g.toNonIndexed()))!;
}
const PLAIN = 'varying vec2 vAt; void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
/** How many places back the light that the blade leaves behind it goes, and how long that hangs there. */
const TRAIL = 72;
const HANGS = 0.5;
const BEEN = 40;

export function judge(): Look {
  const obj = new THREE.Group();
  // (`body` turns to whoever it's facing; `lean` is all of it, tipped about its middle.)
  const body = new THREE.Group();
  const lean = new THREE.Group();
  lean.position.y = HIPS;
  body.add(lean);
  obj.add(body);
  let made: Figure | null = null;
  const lit: Lit = { uT: { value: 0 }, uGlow: { value: FAIR.clone() }, uPower: { value: 0 } };
  const wings = plumage(lit);
  const robe = drapery(lit);
  obj.add(wings.mesh, robe.mesh);
  const gold = new THREE.MeshLambertMaterial({ ...GOLD, transparent: true, side: THREE.DoubleSide, forceSinglePass: true });
  const panGeo = panGeometry();
  const color = { value: new THREE.Color(GOLD.color) };
  // White-hot down the ridge and its own colour at the edge, with writing cut down the middle of it.
  const core = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: { uA: { value: 1 }, uT: { value: 0 }, uLong: { value: 20 }, uC: color },
    vertexShader: PLAIN,
    fragmentShader: `uniform float uA, uT, uLong; uniform vec3 uC; varying vec2 vAt;
float bit(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
void main() {
  float e = vAt.x;
  vec3 c = mix(vec3(1.0, 0.985, 0.93), mix(uC, vec3(1.0), 0.25), smoothstep(0.42, 0.98, e));
  float along = vAt.y * uLong * 0.8;
  vec2 cell = vec2(e * 6.0, fract(along) * 6.0);
  float word = floor(along);
  float ink = step(0.42, bit(floor(cell) + word * 7.0)) * step(cell.x, 2.2) * step(0.8, cell.y) * step(cell.y, 5.2);
  ink *= step(0.07, vAt.y) * step(vAt.y, 0.84);
  float run = 0.65 + 0.35 * sin(along * 1.3 - uT * 7.0);
  c = mix(c, uC * vec3(0.8, 0.5, 0.32), ink * run * 0.85);
  gl_FragColor = vec4(c, uA);
}`,
  });
  // The light it gives off, always broadside to the lens; and the sheet it leaves hanging in the air where it's been.
  const sheen = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: { uA: { value: 0 }, uC: color },
    vertexShader: PLAIN,
    fragmentShader: `uniform float uA; uniform vec3 uC; varying vec2 vAt;
void main() {
  float d = max(0.0, 1.0 - abs(vAt.x * 2.0 - 1.0));
  float g = d * d * (0.4 + 0.6 * d) * smoothstep(0.0, 0.08, vAt.y) * (1.0 - smoothstep(0.86, 1.0, vAt.y)) * uA;
  gl_FragColor = vec4(uC * g, g * 0.35);
}`,
  });
  const hung = new Float32Array((TRAIL + 1) * 6);
  const worn = new Float32Array((TRAIL + 1) * 4);
  for (let i = 0; i <= TRAIL; i++) worn[i * 4 + 2] = 1;
  const sheet = new THREE.BufferGeometry();
  sheet.setAttribute('position', new THREE.BufferAttribute(hung, 3).setUsage(THREE.DynamicDrawUsage));
  sheet.setAttribute('uv', new THREE.BufferAttribute(worn, 2).setUsage(THREE.DynamicDrawUsage));
  sheet.setIndex(Array.from({ length: TRAIL }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3]).flat());
  const swept = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: { uA: { value: 0 }, uC: color },
    vertexShader: PLAIN,
    fragmentShader: `uniform float uA; uniform vec3 uC; varying vec2 vAt;
void main() {
  float old = clamp(vAt.y, 0.0, 1.0);
  float out1 = vAt.x;
  float thread = 0.72 + 0.28 * sin(out1 * 90.0 + sin(out1 * 23.0) * 3.0);
  float g = (1.0 - old) * (1.0 - old) * smoothstep(0.12, 0.85, out1) * thread;
  float rim = smoothstep(0.93, 0.975, out1) * (1.0 - smoothstep(0.985, 1.0, out1)) * (1.0 - old);
  vec3 c = uC * g * 0.5 + vec3(1.0, 0.96, 0.84) * (rim * 0.9 + pow(1.0 - old, 26.0) * smoothstep(0.1, 0.5, out1) * 0.5);
  gl_FragColor = vec4(c * uA, clamp(g * 0.5 + rim, 0.0, 1.0) * uA);
}`,
  });
  const wake = new THREE.Mesh(sheet, swept);
  wake.renderOrder = 5;
  obj.add(wake);
  /** Where the blade has been: its root, its point, and when (the oldest first; the same few used over and over). */
  const been: { h: THREE.Vector3; p: THREE.Vector3; t: number }[] = [];
  const spare = Array.from({ length: BEEN }, () => ({ h: new THREE.Vector3(), p: new THREE.Vector3(), t: 0 }));
  const forget = (n: number) => {
    for (let i = 0; i < n; i++) spare.push(been.shift()!);
  };
  const sword = new THREE.Group();
  sword.name = 'sword';
  const guard = new THREE.Mesh(hiltGeometry(), gold);
  const blade = new THREE.Mesh(bladeGeometry(), core);
  const glare = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), sheen);
  glare.renderOrder = 6;
  sword.add(guard, blade);
  body.add(sword, glare);
  // The pans, what's heaped in each of them, and the light of that. (The +x one first, and always so below.)
  const pileGeo = new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2);
  const pans = [0, 1].map((i) => {
    const pan = new THREE.Mesh(panGeo, gold);
    pan.name = 'pan';
    const pile = new THREE.Mesh(pileGeo, new THREE.MeshBasicMaterial({ color: i ? '#ff5a3c' : '#ffe28a', transparent: true, fog: false }));
    pan.add(pile);
    pile.position.y = -DROP - 0.012;
    obj.add(pan);
    return { pan, pile, light: new CardSprite(), at: new THREE.Vector3(), was: new THREE.Vector3(), hook: new THREE.Vector3() };
  });
  for (const p of pans) obj.add(p.light.mesh);
  for (const m of [guard, blade, glare, wake, ...pans.flatMap((p) => [p.pan, p.pile])]) m.frustumCulled = false;
  // Behind its head: a ring, and the twelve hours round it, that go out one by one; and rays.
  const hours = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: { uA: { value: 0 }, uLeft: { value: 0 }, uRays: { value: 0 }, uT: lit.uT, uGlow: lit.uGlow },
    vertexShader: 'varying vec2 vAt; void main() { vAt = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uA, uLeft, uRays, uT; uniform vec3 uGlow; varying vec2 vAt;
void main() {
  float d = length(vAt);
  float a = atan(vAt.x, vAt.y) / 6.2832;
  a = a < 0.0 ? a + 1.0 : a;
  float soft = max(0.0, 1.0 - d);
  float ring = smoothstep(0.018, 0.006, abs(d - 0.36)) + 0.55 * smoothstep(0.012, 0.003, abs(d - 0.565)) + 0.35 * smoothstep(0.09, 0.0, abs(d - 0.36));
  // (Twelve blades, the first at the top; the last of them going down as its second runs out.)
  float one = a * 12.0;
  float n = floor(one);
  float x = abs(fract(one) - 0.5) * d;
  float on = clamp(uLeft - n, 0.0, 1.0);
  float r = (d - 0.4) / 0.13;
  float mark = step(0.0, r) * step(r, 1.0) * smoothstep(0.075, 0.045, x * (0.75 + 0.9 * r));
  float spin = 0.5 + 0.5 * sin(a * 6.2832 * 16.0 + uT * 0.5);
  float rays = pow(spin, 5.0) * soft * soft * smoothstep(0.3, 0.42, d) + pow(0.5 + 0.5 * sin(a * 6.2832 * 9.0 - uT * 0.32), 9.0) * soft * smoothstep(0.3, 0.45, d);
  float haze = soft * soft * (0.4 + 0.5 * soft);
  vec3 c = uGlow * (ring * 0.95 + mark * (0.1 + 1.1 * on) + rays * (0.16 + 1.1 * uRays) + haze * (0.42 + 0.3 * uRays)) + vec3(1.0, 0.95, 0.82) * (mark * on * 0.55 + ring * 0.25 + rays * uRays * 0.3);
  gl_FragColor = vec4(c * uA, clamp(ring * 0.8 + mark * (0.15 + 0.7 * on) + haze * 0.25, 0.0, 1.0) * uA);
}`,
  });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), hours);
  halo.renderOrder = 4;
  halo.frustumCulled = false;
  halo.matrixAutoUpdate = false;
  obj.add(halo);
  // And all round it, from behind, faintly.
  const haze = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: { uA: { value: 0 }, uGlow: lit.uGlow },
    vertexShader: 'varying vec2 vAt; void main() { vAt = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uA; uniform vec3 uGlow; varying vec2 vAt; void main() { float d = max(0.0, 1.0 - length(vAt)); float g = d * d * (0.55 + 0.75 * d); gl_FragColor = vec4(mix(uGlow, vec3(1.0, 0.86, 0.6), 0.3) * g * uA, g * uA * 0.4); }',
  });
  const aura = new THREE.Mesh(halo.geometry, haze);
  aura.renderOrder = -1;
  aura.frustumCulled = false;
  obj.add(aura);

  const q = new THREE.Quaternion();
  const q2 = new THREE.Quaternion();
  const m4 = new THREE.Matrix4();
  const v = new THREE.Vector3();
  const w = new THREE.Vector3();
  const hand = new THREE.Vector3();
  const edge = { at: new THREE.Vector3(), to: new THREE.Vector3() };
  const mid = new THREE.Vector3();
  /** The middle of it, from its belt up to the top of its head: where that starts, and which way it goes. */
  const core0 = new THREE.Vector3();
  const spine = new THREE.Vector3();
  const side = new THREE.Vector3();
  const face = new THREE.Vector3();
  const basis = new THREE.Matrix4();
  const now = held();
  const wing = [0, 0, 0];
  const mixed = new THREE.Color();
  const [soon, soon2] = [held(), held()];
  const turned: Record<string, THREE.Quaternion> = {};
  /** A turn of its own for a bone: over to the side, then bent, then turned. */
  const by = (name: string, bend: number, about: number, over: number) => (turned[name] ??= new THREE.Quaternion()).setFromAxisAngle(Y, about).multiply(q.setFromAxisAngle(X, bend)).multiply(q.setFromAxisAngle(Z, over));
  /** Turn a bone by `d` from how it stands (in the figure's own space; whatever it hangs from carries it besides). */
  const turn = (name: Name, d: THREE.Quaternion) => {
    const r = made!.rest[name];
    made!.bones[name].quaternion.copy(r.under).multiply(d).multiply(r.lies);
  };
  /** What carries each part of it, from its own measure to the world. */
  const carries: Record<'waist' | 'chest' | 'head', THREE.Matrix4> = { waist: new THREE.Matrix4(), chest: new THREE.Matrix4(), head: new THREE.Matrix4() };
  const arms = [0, 1].map(() => [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]);
  const attire: Worn = { waist: carries.waist, chest: carries.chest, head: carries.head, arms, yaw: 0, stream: 0, floor: 0, edge: null };
  /** Which way each forearm goes as it's carved, into the fist. */
  const FIST = [new THREE.Vector3(0.45, 0.6, 0.66).normalize(), new THREE.Vector3(-0.62, -0.55, 0.55).normalize()];
  const CUFF = [new THREE.Vector3(0.45, 1.42, 0.27), new THREE.Vector3(-0.35, 1.075, 0.21)];

  // What comes after the rest by its own weight: its chest after its waist, its neck after that and its head last, each three
  // turns as `holds` has them; each hand, when something's thrown into the pan it holds; and all of it, turning.
  const facing = loose();
  const late = [0, 1, 2].map(() => [loose(), loose(), loose()]);
  const [LAG, SETTLE] = [[9, 7.5, 6], [0.42, 0.42, 0.45]];
  const trail = (which: number, to: number[], dt: number, anew: boolean, i: number) => {
    const l = late[which][i];
    if (anew) [l.at, l.v] = [to[i], 0];
    return follow(l, to[i], dt, LAG[which], SETTLE[which]);
  };
  const jolt = [loose(), loose()];
  const start = loose();
  const flare = loose();
  const load = [0, 0];
  const was = { t: -99, k: -1, yaw: 0, at: new THREE.Vector3() };
  const go = new THREE.Vector3();
  /** Which way the blade's going to cut, and which way its edge is. */
  const lead = new THREE.Vector3();
  const palm2 = new THREE.Vector3();
  const keen = new THREE.Vector3(0, 0, 1);

  return {
    obj,
    pose(pr, t, camera) {
      if (!made) {
        made = figure(lit);
        if (made) {
          made.obj.position.y -= HIPS;
          lean.add(made.obj);
        }
      }
      const k = pr.r / JUDGE.tall;
      const what = Math.round(pr.k);
      const weighing = what === 0;
      holds(what, pr.m, pr.nx, now);
      // (Seen afresh, or stepped into another scene: everything's where it belongs, and still.)
      const since = t - was.t;
      const jumped = Math.hypot(pr.x - was.at.x, pr.y - was.at.y, pr.z - was.at.z) > k * 1.2;
      let yaw = Math.hypot(pr.tx - pr.x, pr.tz - pr.z) > 0.01 ? Math.atan2(pr.tx - pr.x, pr.tz - pr.z) : was.yaw;
      const round = !weighing && Math.cos(yaw - was.yaw) < 0.3;
      const anew = since < 0 || since > 0.3 || was.k !== what || jumped || round;
      const dt = anew ? 0 : Math.min(since, 0.1);
      if (anew) forget(been.length);
      if (anew) {
        facing.at = yaw;
        facing.v = 0;
        for (const l of [...jolt, start, flare]) l.at = l.v = 0;
      } else if (weighing) {
        // (Weighing you, it comes round to you as something that size would.)
        yaw = follow(facing, facing.at + Math.atan2(Math.sin(yaw - facing.at), Math.cos(yaw - facing.at)), dt, 3.2, 0.9);
      }
      // How fast it's going, the way it faces, in its own measure.
      go.set(0, 0, 0);
      if (dt > 0) go.set(pr.x, pr.y, pr.z).sub(was.at).multiplyScalar(1 / (dt * k)).applyAxisAngle(Y, -yaw).clampLength(0, 12);
      was.t = t;
      was.k = what;
      was.yaw = yaw;
      was.at.set(pr.x, pr.y, pr.z);

      // Something's gone into one of its pans: that hand's dragged down, its head goes round to it, and its feathers start up.
      if (weighing) {
        for (const i of [0, 1]) {
          const more = (i ? pr.nz : pr.ny) - load[i];
          if (!anew && more > 0.004) {
            const hard = Math.min(1, 0.22 + more * 1.5);
            jolt[i].v -= 2.6 * hard;
            jolt[1 - i].v += 0.9 * hard;
            start.v += (i ? -1 : 1) * 3.4 * hard;
            flare.v += 5 * hard;
          }
        }
        load[0] = pr.ny;
        load[1] = pr.nz;
      } else load[0] = load[1] = 1;
      const tugs = [follow(jolt[0], 0, dt, 9, 0.24), follow(jolt[1], 0, dt, 9, 0.24)];
      const started = clamp(follow(start, 0, dt, 5, 0.6), -0.6, 0.6);
      const flared = clamp(follow(flare, 0, dt, 7, 0.4), -0.5, 0.8);

      body.position.set(pr.x, pr.y, pr.z);
      body.rotation.y = yaw;
      body.scale.setScalar(k);
      // (Drifting to keep up with you, it leans into it.)
      const pitch = now.lean[0] + (weighing ? clamp(go.z * 0.2, -0.3, 0.3) : 0);
      const roll = now.lean[2] + (weighing ? clamp(-go.x * 0.35, -0.3, 0.3) + (tugs[0] - tugs[1]) * 0.5 : 0);
      lean.quaternion.copy(by('all', pitch, now.lean[1], roll));
      const a = pr.a;
      gold.opacity = core.uniforms.uA.value = a;
      color.value.set(pr.color);

      // --- Its light: gold while you're ahead of it, and red when you're not.
      lit.uT.value = t;
      const fair = what === 2 || what === 1 ? 1 : what === 3 ? 0 : clamp(0.62 + pr.nx * 1.5, 0, 1);
      const toFair = anew ? 1 : 1 - Math.exp(-dt * 5);
      mixed.copy(FOUL).lerp(FAIR, fair);
      lit.uGlow.value.lerp(mixed, toFair);
      const strong = weighing ? 0.3 + 0.35 * Math.abs(pr.nx) + 0.3 * smooth(8.6, 11, pr.m) + flared * 0.6 : what === 1 ? smooth(RISE.burst, RISE.burst + 0.3, pr.m) * 0.7 : 0.4 + (what === 2 ? 0.3 : 0.5) * pr.nz;
      lit.uPower.value = clamp(strong, 0, 1.2);

      if (!made) return;
      made.mat.opacity = wings.mat.opacity = robe.mat.opacity = a;
      // --- Its back: from the waist, on up through its shoulders, its neck and its head, each a little after the last.
      const drag0 = clamp(-go.z * 0.035, -0.16, 0.16);
      const drag1 = clamp(go.x * 0.035, -0.16, 0.16);
      const waist = by('waist', now.back[0] * 0.45, now.back[1] * 0.42, now.back[2] * 0.6);
      turn('waist', waist);
      const chest = by('chest', trail(0, now.back, dt, anew, 0) * 0.55 + drag0, trail(0, now.back, dt, anew, 1) * 0.58, trail(0, now.back, dt, anew, 2) * 0.4 + drag1);
      turn('chest', chest);
      // (Its neck and its head share the turn between them; and it keeps to what it's looking at, whatever its shoulders do.)
      const steady = turned.steady ??= new THREE.Quaternion();
      steady.copy(lean.quaternion).multiply(waist).multiply(chest).invert().slerp(NONE, 0.5);
      q2.identity().slerp(steady, 0.45);
      turn('neck', q2.multiply(by('neck', trail(1, now.head, dt, anew, 0) * 0.42 + drag0, (trail(1, now.head, dt, anew, 1) + started) * 0.4, trail(1, now.head, dt, anew, 2) * 0.5 + drag1)));
      q2.identity().slerp(steady, 0.55);
      turn('head', q2.multiply(by('head', trail(2, now.head, dt, anew, 0) * 0.58 + Math.abs(started) * 0.2, (trail(2, now.head, dt, anew, 1) + started) * 0.6, trail(2, now.head, dt, anew, 2) * 0.5)));
      obj.updateMatrixWorld(true);
      for (const n of ['waist', 'chest', 'head'] as const) carries[n].multiplyMatrices(made.bones[n].matrixWorld, made.rest[n].undo);

      // --- Its arms: each hand put where it's wanted (as if its body were still), and its shoulders carry that.
      for (let i = 0; i < 2; i++) {
        const sg = i ? -1 : 1;
        const to = i ? now.s : now.h;
        const [from, bend, end] = arms[i];
        from.set(sg * SHOULDER.x, SHOULDER.y, SHOULDER.z);
        face.set(to[0], to[1] + (weighing ? tugs[i] : 0), to[2]).sub(from);
        const far = clamp(face.length(), 0.14, BONE * 2 * 0.985);
        face.normalize();
        // (Its elbow goes out, down, and back.)
        side.set(sg * 0.55, -0.8, -0.42);
        side.addScaledVector(face, -side.dot(face)).normalize();
        const half = far / 2;
        bend.copy(from).addScaledVector(face, half).addScaledVector(side, Math.sqrt(Math.max(0, BONE * BONE - half * half)));
        end.copy(from).addScaledVector(face, far);
        // Its fist, along the forearm.
        q2.setFromUnitVectors(FIST[i], v.copy(end).sub(bend).normalize());
        const bone = made.bones[i ? 'handS' : 'handH'];
        const r = made.rest[i ? 'handS' : 'handH'];
        m4.makeRotationFromQuaternion(q2).setPosition(end).multiply(basis.makeTranslation(-CUFF[i].x, -CUFF[i].y, -CUFF[i].z));
        m4.premultiply(carries.chest);
        basis.copy(r.undo).invert();
        m4.multiply(basis);
        basis.copy(bone.parent!.matrixWorld).invert();
        m4.premultiply(basis).decompose(bone.position, bone.quaternion, bone.scale);
        bone.updateMatrixWorld(true);
        // (The knuckles, where a pan hangs or the hilt goes through: a little past the wrist.)
        pans[i].hook.copy(end).addScaledVector(v, 0.075).applyMatrix4(carries.chest);
        for (const p of arms[i]) p.applyMatrix4(carries.chest);
      }

      // --- The pans, swinging on their chains.
      const broke = what === 2 ? FOR.tip + 0.12 : what === 3 ? AGAINST.tip + 0.12 : 99;
      const drawn = what === 2 ? 1 - smooth(FOR.draw + 0.1, FOR.drawn - 0.15, pr.m) : what === 3 ? 1 - smooth(AGAINST.dim, AGAINST.out - 0.1, pr.m) : 1;
      core0.set(0, 0.95, 0.06).applyMatrix4(carries.chest).divideScalar(k);
      spine.set(0, 1.82, 0.1).applyMatrix4(carries.chest).divideScalar(k).sub(core0);
      const tallness = spine.length();
      spine.divideScalar(tallness);
      for (let i = 0; i < 2; i++) {
        const p = pans[i];
        const kept = (what === 2) === (i === 0);
        const out1 = now.hung[i];
        const size = what < 2 ? 1 : kept ? drawn : pr.m > broke ? 0 : 1;
        const shown = out1 > 0.03 && size > 0.02;
        p.pan.visible = p.pile.visible = shown;
        p.light.mesh.visible = false;
        v.copy(p.hook).divideScalar(k);
        const long = DROP * Math.max(0.05, out1);
        if (anew || !shown) {
          p.at.copy(v).addScaledVector(Y, -long);
          p.was.copy(p.at);
        } else {
          const steps = Math.max(1, Math.ceil(dt * 70));
          const h = dt / steps;
          const keeps = Math.exp(-1.3 * h);
          for (let s = 0; s < steps; s++) {
            w.copy(p.at).sub(p.was).multiplyScalar(keeps);
            p.was.copy(p.at);
            p.at.add(w);
            p.at.y -= 7 * h * h;
            p.at.sub(v).setLength(long).add(v);
            // (And it never swings in through its breast, or its face.)
            mid.copy(p.at).sub(core0);
            const on = clamp(mid.dot(spine), 0, tallness);
            mid.addScaledVector(spine, -on);
            const near = mid.length() || 1;
            if (near < ROOM) p.at.addScaledVector(mid, (ROOM - near) / near).sub(v).setLength(long).add(v);
          }
        }
        if (!shown) continue;
        // (It hangs true to its chains, turning a little.)
        side.copy(v).sub(p.at).normalize();
        q.setFromUnitVectors(Y, side).multiply(q2.setFromAxisAngle(Y, 0.5 * Math.sin(t * 0.9 + i * 2)));
        p.pan.position.copy(p.hook);
        p.pan.quaternion.copy(q);
        p.pan.scale.set(k * size, k * Math.max(0.05, out1) * size, k * size);
        const heap = what === 1 ? 0 : what === 0 ? 1 - Math.exp(-load[i] * 1.1) : kept ? 1.15 : 0.35;
        p.pile.visible = heap > 0.02;
        const beat = 1 + 0.06 * Math.sin(t * 9 + i * 2);
        p.pile.scale.set(PAN * (0.45 + 0.5 * heap), PAN * (0.1 + 1.15 * heap) * beat, PAN * (0.45 + 0.5 * heap));
        (p.pile.material as THREE.MeshBasicMaterial).opacity = a * 0.92;
        v.copy(p.at).multiplyScalar(k);
        const bright = heap * size;
        p.light.show('light', v.x, v.y + pr.r * 0.03 * heap, v.z, pr.r * (0.1 + 0.34 * bright), i ? '#ff4a30' : '#ffc93c', a * (0.25 + 0.6 * bright), camera, { hot: 0.25 + 0.35 * bright });
      }
      // The sword: `nz` of it there yet, `ny` long; brought down, its point goes to where it's sent.
      const long0 = 0.15 + pr.ny;
      const wide = (0.016 + 0.02 * pr.ny) * Math.min(1, 0.4 + pr.nz);
      const armed = what > 1 ? pr.nz : 0;
      sword.visible = glare.visible = armed > 0.01;
      if (sword.visible) {
        body.worldToLocal(hand.copy(pans[what === 3 ? 1 : 0].hook));
        sword.position.copy(hand);
        v.set(pr.tx, pr.ty, pr.tz);
        body.worldToLocal(v).sub(hand);
        const far = v.length() * 1.03;
        w.set(now.blade[0], now.blade[1], now.blade[2]).normalize().lerp(v.normalize(), now.sent[0]).normalize();
        // (Its edge to whatever's before it, never its flat; and turned, ahead of a cut, to lie along the way of it.)
        lead.set(0, 0, 0);
        if (now.sent[0] < 1 && what === 2) for (let i = 0; i < 5; i++) {
          const b0 = holds(what, pr.m + i * 0.07, pr.nx, soon).blade;
          const b1 = holds(what, pr.m + i * 0.07 + 0.05, pr.nx, soon2).blade;
          mid.set(b0[0], b0[1], b0[2]).normalize();
          palm2.set(b1[0], b1[1], b1[2]).normalize().sub(mid).multiplyScalar(20);
          const rate = palm2.length();
          if (rate > 1.2) lead.addScaledVector(palm2, ((palm2.z + 0.2 * palm2.y < 0 ? -1 : 1) * Math.min(1, (rate - 1.2) / 4)) / rate);
        }
        side.copy(Z).multiplyScalar(0.35).addScaledVector(lead, 1);
        side.addScaledVector(w, -side.dot(w));
        // (Point straight at them: its edge down.)
        if (side.lengthSq() < 0.02) side.set(0, -1, 0).addScaledVector(w, w.y);
        side.normalize();
        if (anew) keen.copy(side);
        else keen.lerp(side, 1 - Math.exp(-dt * 16));
        side.copy(keen).addScaledVector(w, -keen.dot(w)).normalize();
        face.crossVectors(side, w).normalize();
        sword.quaternion.setFromRotationMatrix(basis.makeBasis(side, w, face));
        const long = lerp3(long0, far, now.sent[0]) * pr.nz;
        blade.scale.set(wide, long, wide);
        guard.scale.setScalar(wide * 0.8);
        core.uniforms.uT.value = t;
        core.uniforms.uLong.value = long / wide;
        // (Where it is in the world, for the robe to keep out of its way.)
        edge.at.copy(hand);
        body.localToWorld(edge.at);
        edge.to.copy(hand).addScaledVector(w, long);
        body.localToWorld(edge.to);
        // The glow about it, turned to the lens.
        v.copy(camera.position);
        body.worldToLocal(v).sub(hand);
        side.crossVectors(w, v).normalize();
        glare.position.copy(hand);
        glare.quaternion.setFromRotationMatrix(basis.makeBasis(side, w, face.crossVectors(side, w)));
        glare.scale.set(wide * 9, long * 1.05, 1);
        sheen.uniforms.uA.value = a * pr.nz * (0.36 + 0.1 * Math.min(3, pr.ny) + 0.06 * Math.sin(t * 17));
        // Where it's been.
        body.updateMatrixWorld();
        const last = been[been.length - 1];
        if (last && (t < last.t || t - last.t > 0.3)) forget(been.length);
        if (pr.nz > 0.6 && (!last || t - last.t > 0.004)) {
          if (!spare.length) forget(1);
          const one = spare.pop()!;
          body.localToWorld(one.h.copy(hand));
          body.localToWorld(one.p.copy(hand).addScaledVector(w, long));
          one.t = t;
          been.push(one);
        }
      }
      while (been.length && t - been[0].t > HANGS) forget(1);
      // --- Its wings, and all it wears.
      wing[0] = now.wing[0] + flared * 0.7 + clamp(-go.y * 0.07, -0.25, 0.35);
      wing[1] = Math.min(1.05, now.wing[1] + flared * 0.3);
      wing[2] = now.wing[2];
      wings.step(carries.chest, k, wing, weighing ? clamp(go.x * 0.3, -0.35, 0.35) + roll * 0.5 : 0, dt, t, anew);
      attire.yaw = yaw + now.lean[1];
      attire.stream = now.stream[0];
      attire.floor = pr.h;
      attire.edge = sword.visible ? edge : null;
      robe.step(attire, k, dt, t, anew, camera.position);
      wake.visible = been.length > 1;
      if (wake.visible) {
        // (Carried round between one place and the next, so it's a curve however few there are.)
        const each = Math.max(1, Math.min(6, Math.floor(TRAIL / (been.length - 1))));
        const count = Math.min(TRAIL, (been.length - 1) * each);
        for (let i = 0; i <= TRAIL; i++) {
          const at = Math.max(0, been.length - 1 - Math.min(i, count) / each);
          const i0 = Math.min(been.length - 2, Math.floor(at));
          const [b0, b1, u] = [been[i0], been[i0 + 1], at - i0];
          mid.copy(b0.h).lerp(b1.h, u);
          v.copy(b0.p).sub(b0.h);
          side.copy(b1.p).sub(b1.h);
          const len = lerp3(v.length(), side.length(), u);
          v.normalize().lerp(side.normalize(), u).normalize().multiplyScalar(len).add(mid);
          mid.toArray(hung, i * 6);
          v.toArray(hung, i * 6 + 3);
          worn[i * 4] = 0;
          worn[i * 4 + 2] = 1;
          worn[i * 4 + 1] = worn[i * 4 + 3] = Math.min(1, (t - lerp3(b0.t, b1.t, u)) / HANGS);
        }
        sheet.attributes.position.needsUpdate = sheet.attributes.uv.needsUpdate = true;
        swept.uniforms.uA.value = a;
      }
      // The hours behind its head.
      const flash = 1 + 0.05 * Math.sin(t * 2) + 0.35 * armed + 0.3 * Math.max(0, flared);
      m4.makeTranslation(0, 1.735, -0.13).multiply(basis.makeScale(1.02 * flash, 1.02 * flash, 1));
      halo.matrix.multiplyMatrices(carries.head, m4);
      halo.matrixWorldNeedsUpdate = true;
      hours.uniforms.uLeft.value = weighing ? WEIGHING - pr.m : what === 1 ? 12 * smooth(RISE.hours, RISE.wide - 0.05, pr.m) : 12;
      hours.uniforms.uRays.value = weighing ? 0.25 * flared + 0.4 * smooth(8.6, 11, pr.m) : armed;
      hours.uniforms.uA.value = a * (what === 1 ? smooth(RISE.burst, RISE.burst + 0.35, pr.m) : 1);
      v.copy(camera.position).sub(aura.position.set(pr.x, pr.y + pr.r * 0.6, pr.z)).normalize();
      aura.position.addScaledVector(v, -pr.r * 0.5);
      aura.quaternion.copy(camera.quaternion);
      aura.scale.set(pr.r * 2.3, pr.r * 2.2, 1);
      haze.uniforms.uA.value = a * (0.34 + 0.05 * Math.sin(t * 1.6) + 0.3 * lit.uPower.value);
      obj.visible = a > 0.01;
    },
  };
}
