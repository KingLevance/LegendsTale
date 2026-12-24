// The judge of Scales of Truth (spells8.ts): the model (made with Meshy, given its bones by scripts/rig-judge.py), moved
// here; and what it holds, made here so that they're free of it: scales that tip, and a sword of light.

import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CardSprite } from './fxkit';
import { modelNow } from './models';
import type { Look } from './props2';
import { LAID } from './props7';
import { JUDGE } from './scales';

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const NONE = new THREE.Quaternion();
const lerp3 = THREE.MathUtils.lerp;
const sm = (k: number) => k * k * (3 - 2 * k);
/** How it holds itself, by `k`: 0 at rest; 1 the sword upright before its face; 2 lifted to the sky; 3 drawn back, all of it
 *  wound up behind the blow; 4 brought down; 5 at rest again. `hand` is where its hand is from its shoulder, and `arm`
 *  how much of the arm's length that takes; `elbow` which way that goes; `blade` how far the blade leans on from upright, and
 *  `over` across to its other side. The rest are its body's: bent forward, turned (its sword side forward), its wings swept back. */
interface Held {
  hand: THREE.Vector3;
  arm: number;
  elbow: THREE.Vector3;
  blade: number;
  over: number;
  bend: number;
  turn: number;
  sweep: number;
  nod: number;
}
const held = (hand: [number, number, number], arm: number, elbow: [number, number, number], rest: Partial<Held> = {}): Held => ({ hand: new THREE.Vector3(...hand).normalize(), arm, elbow: new THREE.Vector3(...elbow).normalize(), blade: 0, over: 0, bend: 0, turn: 0, sweep: 0, nod: 0.16, ...rest });
const HOLDS: (Held | null)[] = [
  null,
  held([0.06, -0.34, 0.6], 0.74, [-0.8, -0.6, 0.1], { blade: 0.02, over: -0.07, bend: 0.03, turn: 0.1, nod: 0.1 }),
  held([-0.22, 1, 0.12], 0.98, [-1, 0.1, 0.1], { bend: -0.12, turn: -0.12, sweep: -0.1, nod: 0.02 }),
  held([-0.1, 1, -0.5], 0.86, [-1, 0.3, 0.1], { blade: -0.95, over: 0.3, bend: -0.3, turn: -0.5, sweep: -0.34, nod: 0.34 }),
  held([0.3, -0.42, 0.9], 0.98, [-0.7, -0.4, 0], { bend: 0.52, turn: 0.42, sweep: 0.5, nod: 0.2 }),
  null,
];
const EASY = held([0, -1, 0], 1, [-0.5, 0, -1]);

interface Figure {
  obj: THREE.Object3D;
  mat: THREE.MeshLambertMaterial;
  bones: Record<string, THREE.Bone>;
  /** Each bone as it stands: which way it lies in the figure's own space, and its parent's the other way round. */
  rest: Record<string, { lies: THREE.Quaternion; under: THREE.Quaternion }>;
  /** Its sword arm as it hangs: from the shoulder to the elbow, and from there to the hand. */
  arm: { upper: THREE.Vector3; fore: THREE.Vector3; a: number; b: number };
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
  // (Lit partly from within by its own colours, so it isn't lost against the sky or drowned by a spell's light.)
  const mat = new THREE.MeshLambertMaterial({ map, transparent: true, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.4 });
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.material = mat;
    m.frustumCulled = false;
  });
  obj.updateMatrixWorld(true);
  const rest: Figure['rest'] = {};
  for (const [name, b] of Object.entries(bones)) rest[name] = { lies: b.getWorldQuaternion(new THREE.Quaternion()), under: b.parent!.getWorldQuaternion(new THREE.Quaternion()).invert() };
  const [s, e, h] = ['armS', 'foreS', 'handS'].map((n) => bones[n].getWorldPosition(new THREE.Vector3()));
  const upper = e.clone().sub(s);
  const fore = h.clone().sub(e);
  const arm = { upper: upper.clone().normalize(), fore: fore.clone().normalize(), a: upper.length(), b: fore.length() };
  // (Modelled about its middle: its feet put at 0.)
  obj.position.y = JUDGE.tall / 2;
  return { obj, mat, bones, rest, arm };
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
const PLAIN = 'varying vec2 vAt; void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
/** How many places back the light that the blade leaves behind it goes, and how long that hangs there. */
const TRAIL = 72;
const HANGS = 0.5;

export function judge(): Look {
  const obj = new THREE.Group();
  const body = new THREE.Group();
  obj.add(body);
  let made: Figure | null = null;
  const gold = new THREE.MeshLambertMaterial({ ...GOLD, transparent: true });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.1, 6).translate(0, -0.05, 0), gold);
  const beam = new THREE.Mesh(beamGeometry(), gold);
  const panGeo = panGeometry();
  const pans = [new THREE.Mesh(panGeo, gold), new THREE.Mesh(panGeo, gold)];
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
  for (const c of heaps) obj.add(c.mesh);

  const own: Record<string, THREE.Quaternion> = {};
  const total: Record<string, THREE.Quaternion> = {};
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const w = new THREE.Vector3();
  const hand = new THREE.Vector3();
  const mid = new THREE.Vector3();
  const side = new THREE.Vector3();
  const face = new THREE.Vector3();
  const basis = new THREE.Matrix4();
  const q2 = new THREE.Quaternion();
  /** Turn a bone by `d` from how it stands (in the figure's own space; whatever it hangs from carries it besides). */
  const turn = (name: string, d: THREE.Quaternion) => {
    const b = made!.bones[name];
    const r = made!.rest[name];
    if (b && r) b.quaternion.copy(r.under).multiply(d).multiply(r.lies);
  };
  const spin = (name: string, ...by: [THREE.Vector3, number][]) => {
    const d = (own[name] ??= new THREE.Quaternion()).identity();
    for (const [axis, a] of by) d.multiply(q.setFromAxisAngle(axis, a));
    turn(name, d);
    return d;
  };

  return {
    obj,
    pose(pr, t, camera) {
      if (!made) {
        made = figure();
        if (made) body.add(made.obj);
      }
      const k = pr.r / JUDGE.tall;
      const yaw = Math.hypot(pr.tx - pr.x, pr.tz - pr.z) > 0.01 ? Math.atan2(pr.tx - pr.x, pr.tz - pr.z) : 0;
      body.position.set(pr.x, pr.y, pr.z);
      body.rotation.y = yaw;
      body.scale.setScalar(k);
      const a = pr.a;
      gold.opacity = core.uniforms.uA.value = a;
      color.value.set(pr.color);
      const n = Math.min(4, Math.floor(pr.k));
      const f = Math.min(1, pr.k - n);
      const [from, to] = [HOLDS[n] ?? EASY, HOLDS[n + 1] ?? EASY];
      const of = (what: 'bend' | 'turn' | 'sweep' | 'nod') => lerp3(from[what], to[what], f);
      const lift = Math.min(1, pr.k) * (pr.k > 4 ? 1 - f : 1);
      hand.set(-0.395, 1.04, 0.255);
      if (made) {
        made.mat.opacity = a;
        // Breathing: its wings never quite still, the tips a little behind.
        const open = 0.32 * pr.h + 0.05 * Math.sin(t * 1.1);
        const tip = 0.24 * pr.h + 0.06 * Math.sin(t * 1.1 - 0.7);
        const back = of('sweep');
        spin('wingS', [Y, -back], [Z, -open]);
        spin('wingH', [Y, back], [Z, open]);
        spin('wingS2', [Z, -tip]);
        spin('wingH2', [Z, tip]);
        const bow = 0.02 * Math.sin(t * 0.9) + of('bend');
        const about = of('turn');
        const chest = spin('chest', [Y, about], [X, bow]);
        // (Its head's bent to whoever it's looking down at, whatever its shoulders do.)
        spin('head', [X, of('nod') - bow * 0.45], [Y, -about * 0.8], [Z, 0.03 * Math.sin(t * 0.7)]);
        // Its sword arm: the hand put where it's wanted, and the elbow bent to suit.
        const { upper, fore, a: la, b: lb } = made.arm;
        const armS = (own.armS ??= new THREE.Quaternion()).copy(NONE);
        const foreS = (own.foreS ??= new THREE.Quaternion()).copy(NONE);
        if (lift > 0) {
          const hangs = v.copy(upper).multiplyScalar(la).addScaledVector(fore, lb);
          const full = la + lb;
          const [h0, h1] = [HOLDS[n] ? from.hand : w.copy(hangs).normalize(), HOLDS[n + 1] ? to.hand : w.copy(hangs).normalize()];
          const far = full * lerp3(HOLDS[n] ? from.arm : hangs.length() / full, HOLDS[n + 1] ? to.arm : hangs.length() / full, f);
          face.copy(h0).lerp(h1, f).normalize();
          mid.copy(from.elbow).lerp(to.elbow, f).addScaledVector(face, -mid.dot(face)).normalize();
          const along = (far * far + la * la - lb * lb) / (2 * far);
          mid.multiplyScalar(Math.sqrt(Math.max(0, la * la - along * along))).addScaledVector(face, along);
          armS.setFromUnitVectors(upper, w.copy(mid).normalize());
          q2.setFromUnitVectors(fore, w.copy(face).multiplyScalar(far).sub(mid).normalize());
          foreS.copy(armS).invert().multiply(q2);
        }
        turn('armS', armS);
        turn('foreS', foreS);
        // (What hangs from the arms goes on hanging.)
        const arm = (total.s ??= new THREE.Quaternion()).copy(chest).multiply(own.armS).multiply(own.foreS);
        turn('sleeveS', (own.sleeveS ??= new THREE.Quaternion()).copy(arm).slerp(NONE, 0.12).invert());
        const sway = spin('armH', [Y, -about * 0.75], [X, 0.02 * Math.sin(t * 0.9 + 1) - bow * 0.8]);
        turn('sleeveH', (own.sleeveH ??= new THREE.Quaternion()).copy(chest).multiply(sway).invert());
        obj.updateMatrixWorld(true);
        made.bones.handS?.getWorldPosition(hand);
        body.worldToLocal(hand);
        made.bones.handH?.getWorldPosition(w);
        body.worldToLocal(w);
      } else w.set(0.487, 1.455, 0.3);
      // The scales, hung from its hand: the beam tipped, the pans straight down whatever it does.
      const { half, dip, hang } = JUDGE;
      stem.position.set(w.x, w.y, w.z + 0.03);
      const by = w.y - 0.1;
      const bz = w.z + hang.z - 0.3;
      const tipped = pr.nx * dip;
      beam.position.set(w.x, by, bz);
      beam.rotation.z = -tipped;
      const load = [Math.max(0, -pr.nx), Math.max(0, pr.nx)];
      pans.forEach((p, i) => {
        const s = i ? 1 : -1;
        p.position.set(w.x + s * half * Math.cos(tipped), by - s * half * Math.sin(tipped), bz);
        p.rotation.z = 0.05 * Math.sin(t * 2.1 + i * 2);
        v.set(p.position.x, p.position.y - JUDGE.drop + 0.03, bz);
        body.localToWorld(v);
        heaps[i].show('light', v.x, v.y, v.z, pr.r * (0.12 + 0.2 * load[i]), i ? '#ffc93c' : '#ff4a3a', a * (0.55 + 0.45 * load[i]) * (1 - 0.75 * lift), camera, { hot: 0.35 + 0.4 * load[i] });
      });
      // The sword: `nz` of it there yet, `ny` long; brought down, its point goes to where it's sent.
      const long0 = 0.15 + pr.ny;
      const wide = (0.016 + 0.02 * pr.ny) * Math.min(1, 0.4 + pr.nz);
      sword.visible = glare.visible = pr.nz > 0.01;
      if (sword.visible) {
        sword.position.copy(hand);
        v.set(pr.tx, pr.ty, pr.tz);
        body.worldToLocal(v).sub(hand);
        const reach = v.length();
        const sent = Math.atan2(v.z, v.y);
        // (Its point comes after its hand, and then all at once.)
        const g = n === 3 ? f * f * (1.7 - 0.7 * f) : f;
        const lean = (i: number) => (i === 4 ? sent : (HOLDS[i]?.blade ?? 0.03));
        const across = (i: number) => (i === 4 ? v.x / Math.max(0.01, reach) : (HOLDS[i]?.over ?? 0));
        const ang = lerp3(lean(n), n === 4 ? sent : lean(n + 1), g);
        w.set(lerp3(across(n), across(n === 4 ? 4 : n + 1), g), Math.cos(ang), Math.sin(ang)).normalize();
        // (Turned so that its edge leads.)
        side.crossVectors(w, X).normalize();
        face.crossVectors(side, w);
        const edge = n >= 2 ? sm(n === 2 ? f : 1) : 0;
        side.multiplyScalar(edge).addScaledVector(face, 1 - edge).normalize();
        face.crossVectors(side, w).normalize();
        sword.quaternion.setFromRotationMatrix(basis.makeBasis(side, w, face));
        const long = (n === 3 ? lerp3(long0, reach * 1.03, f) : n === 4 ? reach * 1.03 : long0) * pr.nz;
        blade.scale.set(wide, long, wide);
        guard.scale.setScalar(wide * 0.8);
        core.uniforms.uT.value = t;
        core.uniforms.uLong.value = long / wide;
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
        if (n >= 3 && (!last || t - last.t > 0.004)) been.push({ h: body.localToWorld(hand.clone()), p: body.localToWorld(hand.clone().addScaledVector(w, long)), t });
      }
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
      obj.visible = a > 0.01;
    },
  };
}
