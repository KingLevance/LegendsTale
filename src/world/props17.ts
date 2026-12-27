// The judge of Scales of Truth (spells8.ts): the model (made with Meshy, given its bones by scripts/rig-judge.py), moved
// here; and what it holds, made here so that they're free of it: scales that tip, and a sword of light.

import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CardSprite } from './fxkit';
import { modelNow } from './models';
import type { Look } from './props2';
import { LAID } from './props7';
import { follow, holds, type Loose, loose } from './judgement';
import { hangRobe, lightCloth } from './robe';
import { JUDGE } from './scales';

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const NONE = new THREE.Quaternion();
const lerp3 = THREE.MathUtils.lerp;
const clamp = THREE.MathUtils.clamp;

interface Figure {
  obj: THREE.Object3D;
  mat: THREE.MeshLambertMaterial;
  time: { value: number };
  robe: ReturnType<typeof hangRobe>;
  bones: Record<string, THREE.Bone>;
  /** Each bone as it stands: which way it lies in the figure's own space, and its parent's the other way round. */
  rest: Record<string, { lies: THREE.Quaternion; under: THREE.Quaternion }>;
  /** Each arm as modelled: where its shoulder is, and from there to the elbow, and on to the hand. */
  arms: Record<'S' | 'H', Arm>;
}

interface Arm {
  from: THREE.Vector3;
  upper: THREE.Vector3;
  fore: THREE.Vector3;
  a: number;
  b: number;
}

function figure(): Figure | null {
  const gltf = modelNow('mJudge');
  if (!gltf) return null;
  const obj = cloneSkinned(gltf.scene);
  let map: THREE.Texture | null = null;
  const bones: Figure['bones'] = {};
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) map = map ?? (m.material as THREE.MeshStandardMaterial).map ?? null;
    if ((o as THREE.Bone).isBone) bones[o.name] = o as THREE.Bone;
  });
  const { mat, time } = lightCloth(map);
  let robe: Figure['robe'] | null = null;
  obj.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (!m.isMesh) return;
    robe = hangRobe(m);
    m.material = mat;
    m.frustumCulled = false;
  });
  obj.updateMatrixWorld(true);
  const rest: Figure['rest'] = {};
  for (const [name, b] of Object.entries(bones)) rest[name] = { lies: b.getWorldQuaternion(new THREE.Quaternion()), under: b.parent!.getWorldQuaternion(new THREE.Quaternion()).invert() };
  const limb = (side: 'S' | 'H'): Arm => {
    const [s, e, h] = ['arm', 'fore', 'hand'].map((n) => bones[n + side].getWorldPosition(new THREE.Vector3()));
    const upper = e.clone().sub(s);
    const fore = h.clone().sub(e);
    return { from: s.setY(s.y + JUDGE.tall / 2), a: upper.length(), b: fore.length(), upper: upper.normalize(), fore: fore.normalize() };
  };
  const arms = { S: limb('S'), H: limb('H') };
  // (Modelled about its middle: its feet put at 0.)
  obj.position.y = JUDGE.tall / 2;
  return robe && { obj, mat, time, robe, bones, rest, arms };
}

const GOLD = { color: '#e8b040', emissive: '#8a5a10' };
/** A pan on its three chains, hung from 0. */
function panGeometry() {
  const { drop } = JUDGE;
  const r = 0.135;
  const parts: THREE.BufferGeometry[] = [new THREE.LatheGeometry([[0, -0.075], [0.06, -0.066], [0.105, -0.04], [r, 0], [r + 0.012, 0.006], [r - 0.01, 0.006], [0.09, -0.028], [0, -0.05]].map(([x, y]) => new THREE.Vector2(x, y)), 20).translate(0, -drop, 0)];
  const long = Math.hypot(r, drop);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    parts.push(new THREE.CylinderGeometry(0.0055, 0.0055, long, 4).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, new THREE.Vector3(-Math.sin(a) * r, drop, -Math.cos(a) * r).normalize())).translate((Math.sin(a) * r) / 2, -drop / 2, (Math.cos(a) * r) / 2));
  }
  return mergeGeometries(parts.map((g) => g.toNonIndexed()))!;
}
function beamGeometry() {
  const { half } = JUDGE;
  const parts: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    parts.push(new THREE.CylinderGeometry(0.009, 0.018, half, 8).rotateZ((-s * Math.PI) / 2).translate((s * half) / 2, 0, 0));
    parts.push(new THREE.SphereGeometry(0.019, 8, 6).translate(s * half, 0, 0));
  }
  parts.push(new THREE.SphereGeometry(0.034, 12, 8));
  return mergeGeometries(parts.map((g) => g.toNonIndexed()))!;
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
/** Where it leans from; and how much greater its wings are than they were modelled. */
const HIPS = 0.83;
const WINGS = 1.18;
const PLAIN = 'varying vec2 vAt; void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
/** How many places back the light that the blade leaves behind it goes, and how long that hangs there. */
const TRAIL = 72;
const HANGS = 0.5;

export function judge(): Look {
  const obj = new THREE.Group();
  // (`body` turns to whoever it's facing; `lean` is all of it, tipped about its hips.)
  const body = new THREE.Group();
  const lean = new THREE.Group();
  lean.position.y = HIPS;
  body.add(lean);
  obj.add(body);
  let made: Figure | null = null;
  const gold = new THREE.MeshLambertMaterial({ ...GOLD, transparent: true });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.1, 6).translate(0, -0.05, 0), gold);
  const beam = new THREE.Mesh(beamGeometry(), gold);
  const panGeo = panGeometry();
  const pans = [new THREE.Mesh(panGeo, gold), new THREE.Mesh(panGeo, gold)];
  for (const p of pans) p.name = 'pan';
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
  /** Where the blade has been: its root, its point, and when. */
  const been: { h: THREE.Vector3; p: THREE.Vector3; t: number }[] = [];
  const sword = new THREE.Group();
  sword.name = 'sword';
  const guard = new THREE.Mesh(hiltGeometry(), gold);
  const blade = new THREE.Mesh(bladeGeometry(), core);
  const glare = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), sheen);
  glare.renderOrder = 6;
  sword.add(guard, blade);
  body.add(stem, beam, ...pans, sword, glare);
  for (const m of [stem, beam, ...pans, guard, blade, glare, wake]) m.frustumCulled = false;
  const heaps = [new CardSprite(), new CardSprite()];
  // The light behind its head: smooth all the way out (seen close to, against plain sky).
  const glow = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: { uA: { value: 0 } },
    vertexShader: 'varying vec2 vAt; void main() { vAt = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uA; varying vec2 vAt; void main() { float d = max(0.0, 1.0 - length(vAt)); float g = d * d * (0.55 + 0.75 * d); gl_FragColor = vec4(vec3(1.0, 0.82, 0.46) * g * uA, g * uA * 0.55); }',
  });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glow);
  halo.position.set(0, 1.76, -0.14);
  halo.renderOrder = 4;
  body.add(halo);
  // And all round it, from behind, faintly.
  const haze = glow.clone();
  const aura = new THREE.Mesh(halo.geometry, haze);
  aura.renderOrder = -1;
  aura.frustumCulled = false;
  obj.add(aura);
  for (const c of heaps) obj.add(c.mesh);

  const q = new THREE.Quaternion();
  const q2 = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const w = new THREE.Vector3();
  const hand = new THREE.Vector3();
  const edge = { at: new THREE.Vector3(), to: new THREE.Vector3() };
  const palm = new THREE.Vector3();
  const mid = new THREE.Vector3();
  const side = new THREE.Vector3();
  const face = new THREE.Vector3();
  const basis = new THREE.Matrix4();
  const turned: Record<string, THREE.Quaternion> = {};
  /** A turn of its own for a bone: about each axis in turn, the last of them first. */
  const by = (name: string, ...axes: [THREE.Vector3, number][]) => {
    const d = (turned[name] ??= new THREE.Quaternion()).identity();
    for (const [axis, a] of axes) d.multiply(q.setFromAxisAngle(axis, a));
    return d;
  };
  /** Turn a bone by `d` from how it stands (in the figure's own space; whatever it hangs from carries it besides). */
  const turn = (name: string, d: THREE.Quaternion) => {
    const b = made!.bones[name];
    const r = made!.rest[name];
    if (b && r) b.quaternion.copy(r.under).multiply(d).multiply(r.lies);
    return d;
  };
  /** An arm bent so its hand's at `at` (its body still), its elbow out to `pole`. */
  const reach = (n: 'S' | 'H', at: number[], pole: THREE.Vector3) => {
    const { from, upper, fore, a: la, b: lb } = made!.arms[n];
    face.set(at[0], at[1], at[2]).sub(from);
    const far = clamp(face.length(), 0.12, (la + lb) * 0.985);
    face.normalize();
    mid.copy(pole).addScaledVector(face, -pole.dot(face)).normalize();
    const along = (far * far + la * la - lb * lb) / (2 * far);
    mid.multiplyScalar(Math.sqrt(Math.max(0, la * la - along * along))).addScaledVector(face, along);
    const arm = by('arm' + n).setFromUnitVectors(upper, w.copy(mid).normalize());
    q2.setFromUnitVectors(fore, w.copy(face).multiplyScalar(far).sub(mid).normalize());
    turn('fore' + n, by('fore' + n).copy(arm).invert().multiply(q2));
    turn('arm' + n, arm);
  };

  // What hangs from it, and comes after it by its own weight: its sleeves, and the scales (and its robe: robe.ts). And
  // where it was, to tell how fast all of it is going.
  const hangs = { S: { x: loose(), z: loose() }, H: { x: loose(), z: loose() } };
  const swing = { x: loose(), z: loose() };
  const facing = loose();
  // Its chest comes after its waist, and its head after that: each three turns, as `holds` has them.
  const late = { chest: [loose(), loose(), loose()], head: [loose(), loose(), loose()] };
  const trail = (l: Loose[], to: number[], dt: number, anew: boolean, quick: number, damp: number) =>
    l.map((one, i) => {
      if (anew) [one.at, one.v] = [to[i], 0];
      return follow(one, to[i], dt, quick, damp);
    });
  const all = [hangs.S, hangs.H, swing].flatMap((l) => [l.x, l.z]);
  const was = { t: -99, k: -1, yaw: 0, at: new THREE.Vector3(), S: new THREE.Vector3(), H: new THREE.Vector3() };
  const go = new THREE.Vector3();
  const speed = { S: new THREE.Vector3(), H: new THREE.Vector3() };
  /** Which way the blade's going to cut, and which way its edge is. */
  const lead = new THREE.Vector3();
  const palm2 = new THREE.Vector3();
  const keen = new THREE.Vector3(0, 0, 1);

  return {
    obj,
    pose(pr, t, camera) {
      if (!made) {
        made = figure();
        if (made) {
          made.obj.position.y -= HIPS;
          lean.add(made.obj);
          obj.add(made.robe.group);
        }
      }
      const k = pr.r / JUDGE.tall;
      const what = Math.round(pr.k);
      const now = holds(what, pr.m, pr.nx);
      // (Seen afresh, or stepped into another scene: everything's where it belongs, and still.)
      const since = t - was.t;
      const anew = since < 0 || since > 0.3 || was.k !== what;
      const dt = anew ? 0 : Math.min(since, 0.1);
      let yaw = Math.hypot(pr.tx - pr.x, pr.tz - pr.z) > 0.01 ? Math.atan2(pr.tx - pr.x, pr.tz - pr.z) : was.yaw;
      if (anew) {
        for (const l of all) l.at = l.v = 0;
        facing.at = yaw;
        facing.v = 0;
      } else if (what === 0) {
        // (Weighing you, it comes round to you as something that size would.)
        yaw = follow(facing, facing.at + Math.atan2(Math.sin(yaw - facing.at), Math.cos(yaw - facing.at)), dt, 3.2, 0.9);
      }
      // How fast it's going, the way it faces, in its own measure.
      go.set(0, 0, 0);
      if (dt > 0) go.set(pr.x, pr.y, pr.z).sub(was.at).multiplyScalar(1 / (dt * k)).applyAxisAngle(Y, -yaw).clampLength(0, 12);
      was.t = t;
      was.k = what;
      was.yaw = yaw + now.lean[2];
      was.at.set(pr.x, pr.y, pr.z);

      body.position.set(pr.x, pr.y, pr.z);
      body.rotation.y = yaw;
      body.scale.setScalar(k);
      // (Drifting to keep up with you, it leans into it.)
      const pitch = now.lean[0] + (what === 0 ? clamp(go.z * 0.2, -0.3, 0.3) : 0);
      const roll = now.lean[1] + (what === 0 ? clamp(-go.x * 0.2, -0.3, 0.3) : 0);
      lean.quaternion.copy(by('all', [Y, now.lean[2]], [X, pitch], [Z, roll]));
      const a = pr.a;
      gold.opacity = core.uniforms.uA.value = a;
      color.value.set(pr.color);
      hand.set(-0.395, 1.04, 0.255);
      palm.set(0.487, 1.455, 0.3);
      halo.position.set(0, 1.76, -0.14);
      if (made) {
        made.mat.opacity = a;
        // Its back: from the waist, and on up through its shoulders.
        const [bend, about, over] = now.back;
        const [bend1, about1, over1] = trail(late.chest, now.back, dt, anew, 9, 0.42);
        // (Carried along, its shoulders are left behind a little.)
        const drag = [clamp(-go.z * 0.035, -0.16, 0.16), clamp(go.x * 0.035, -0.16, 0.16)];
        const waist = turn('waist', by('waist', [Y, about * 0.42], [X, bend * 0.45], [Z, over * 0.5 + now.hip]));
        const chest = turn('chest', by('chest', [Y, about1 * 0.58], [X, bend1 * 0.55 + drag[0]], [Z, over1 * 0.5 - now.hip * 1.7 + drag[1]]));
        const back = by('back').copy(waist).multiply(chest);
        // Its head keeps to what it's looking at, whatever its shoulders do.
        const [nod, turned1, aside] = trail(late.head, now.head, dt, anew, 7.5, 0.5);
        const steady = by('steady').copy(lean.quaternion).multiply(back).invert().slerp(NONE, 0.45);
        turn('head', by('head').copy(steady).multiply(by('look', [Y, turned1], [X, nod], [Z, aside])));
        // Its wings, each joint of them a little after the last.
        for (let i = 0; i < 3; i++) {
          const [up, round] = i ? holds(what, pr.m, pr.nx, i * 0.05).wing : now.wing;
          const raise = up * [0.36, 1, 0.95][i] + clamp(-go.y * [0.05, 0.1, 0.12][i], -0.3, 0.5) * (1 - Math.max(0, round));
          const fold = round * (round > 0 ? [0.16, 1.16, 1.16][i] : [0.55, 0.3, 0.25][i]);
          const n = i ? String(i + 1) : '';
          turn('wingS' + n, by('wingS' + n, [Y, fold], [Z, -raise]));
          turn('wingH' + n, by('wingH' + n, [Y, -fold], [Z, raise]));
        }
        for (const n of ['wingS', 'wingH']) made.bones[n]?.scale.setScalar(WINGS);
        // Its arms: each hand put where it's wanted.
        reach('S', now.s, side.set(-0.55, -0.75, -0.35).normalize());
        // (Held out wide, that elbow goes behind it, clear of the pan that hangs there.)
        reach('H', now.h, side.set(0.45, -0.85, -0.2 - 9 * Math.max(0, now.h[0] - 0.5)).normalize());
        // (And its sleeves hang from them.)
        for (const n of ['S', 'H'] as const) {
          const l = hangs[n];
          const x = follow(l.x, clamp(speed[n].z * 0.12, -0.7, 0.7), dt, 8, 0.35);
          const z = follow(l.z, clamp(-speed[n].x * 0.12, -0.7, 0.7), dt, 8, 0.35);
          const arm = by('held').copy(lean.quaternion).multiply(back).multiply(turned['arm' + n]).multiply(turned['fore' + n]);
          turn('sleeve' + n, by('sleeve' + n).copy(arm).invert().multiply(by('sway', [X, x], [Z, z])));
          turn(`sleeve${n}2`, by(`sleeve${n}2`, [X, x * 0.7], [Z, z * 0.7]));
        }
        obj.updateMatrixWorld(true);
        made.time.value = t;
        made.robe.silk.opacity = a;
        const place = (bone: string, to: THREE.Vector3) => {
          made!.bones[bone]?.getWorldPosition(to);
          return body.worldToLocal(to);
        };
        place('handS', hand);
        place('handH', palm);
        place('head', halo.position).add(v.set(0, 0.26, -0.13).applyQuaternion(lean.quaternion).applyQuaternion(q.copy(back).slerp(NONE, 0.5)));
        for (const [n, at] of [['S', hand], ['H', palm]] as const) {
          speed[n].set(0, 0, 0);
          if (dt > 0) speed[n].copy(at).sub(was[n]).multiplyScalar(1 / dt).add(go).clampLength(0, 8);
          was[n].copy(at);
        }
      }
      // The scales, let down out of its hand on their chains, the beam tipped; and they swing when it moves them.
      const { half, dip, hang, drop } = JUDGE;
      const out1 = now.hung;
      const sx = follow(swing.x, clamp(speed.H.z * 0.13, -0.32, 0.32), dt, 6.5, 0.16);
      const sz = follow(swing.z, clamp(-speed.H.x * 0.13, -0.32, 0.32), dt, 6.5, 0.16);
      const bx = palm.x;
      const by1 = palm.y - 0.1 * Math.min(1, out1);
      const bz = palm.z + hang.z - 0.3;
      const tipped = pr.nx * dip;
      const shown = out1 > 0.02;
      stem.visible = beam.visible = shown;
      stem.position.set(palm.x, palm.y, palm.z + 0.03);
      stem.scale.y = Math.max(0.05, Math.min(1, out1));
      beam.position.set(bx, by1, bz);
      beam.scale.setScalar(Math.max(0.05, Math.min(1, out1 * 1.6)));
      beam.rotation.z = -tipped + sz * 0.35;
      const load = [Math.max(0, -pr.nx), Math.max(0, pr.nx)];
      pans.forEach((p, i) => {
        const s = (i ? 1 : -1) * beam.scale.x;
        const tip1 = -beam.rotation.z;
        p.visible = shown;
        p.position.set(bx + s * half * Math.cos(tip1), by1 - s * half * Math.sin(tip1), bz);
        p.scale.set(1, Math.max(0.05, out1), 1);
        p.rotation.set(sx * (1 + 0.15 * i), 0, sz + 0.03 * Math.sin(t * 2.1 + i * 2));
        v.set(0, 0.03 - drop * out1, 0).applyEuler(p.rotation).add(p.position);
        body.localToWorld(v);
        heaps[i].show('light', v.x, v.y, v.z, pr.r * (0.12 + 0.2 * load[i]), i ? '#ffc93c' : '#ff4a3a', shown ? a * (0.55 + 0.45 * load[i]) * (1 - 0.75 * pr.nz) : 0, camera, { hot: 0.35 + 0.4 * load[i] });
      });
      // The sword: `nz` of it there yet, `ny` long; brought down, its point goes to where it's sent.
      const long0 = 0.15 + pr.ny;
      const wide = (0.016 + 0.02 * pr.ny) * Math.min(1, 0.4 + pr.nz);
      sword.visible = glare.visible = pr.nz > 0.01;
      if (sword.visible) {
        sword.position.copy(hand);
        v.set(pr.tx, pr.ty, pr.tz);
        body.worldToLocal(v).sub(hand);
        const far = v.length() * 1.03;
        w.set(now.blade[0], now.blade[1], now.blade[2]).normalize().lerp(v.normalize(), now.sent).normalize();
        // (Its edge to whatever's before it, never its flat; and turned, ahead of a cut, to lie along the way of it.)
        lead.set(0, 0, 0);
        if (now.sent < 1) for (let i = 0; i < 5; i++) {
          const [b0, b1] = [holds(what, pr.m + i * 0.07, pr.nx).blade, holds(what, pr.m + i * 0.07 + 0.05, pr.nx).blade];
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
        const long = lerp3(long0, far, now.sent) * pr.nz;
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
        if (last && (t < last.t || t - last.t > 0.3)) been.length = 0;
        if (pr.nz > 0.6 && (!last || t - last.t > 0.004)) been.push({ h: body.localToWorld(hand.clone()), p: body.localToWorld(hand.clone().addScaledVector(w, long)), t });
      }
      made?.robe.step(made.obj.matrixWorld, k, yaw + now.lean[2], what < 2 ? pr.ty : -1e4, dt, t, anew, sword.visible ? edge : null);
      while (been.length && t - been[0].t > HANGS) been.shift();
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
      // A light behind its head.
      halo.scale.setScalar(1 + 0.35 * pr.nz + 0.03 * Math.sin(t * 2));
      glow.uniforms.uA.value = a * (0.55 + 0.45 * pr.nz);
      v.copy(camera.position).sub(aura.position.set(pr.x, pr.y + pr.r * 0.56, pr.z)).normalize();
      aura.position.addScaledVector(v, -pr.r * 0.45);
      aura.quaternion.copy(camera.quaternion);
      aura.scale.set(pr.r * 1.75, pr.r * 2, 1);
      haze.uniforms.uA.value = a * (0.42 + 0.05 * Math.sin(t * 1.6) + 0.15 * pr.nz);
      obj.visible = a > 0.01;
    },
  };
}
