/* The snow creatures' bodies (scripts/rig-snow.py gave them their bones; snowway.ts says how each moves): bent here, every
   turn of a bone given in the creature's own terms (forward, to its left), its feet put where they stand and its legs bent
   to reach them, so that it goes over the ground and not along it. */
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { modelNow, type ModelName } from './models';
import { NOISE } from './noise';
import type { SnowKind } from './snowfield';
import { DOWN, LINES, MAN, type Pose, Score, STRIDE, WOLF } from './snowway';

const MODEL: Record<SnowKind, ModelName> = { snowman: 'mSnowman', snowwolf: 'mSnowwolf', yeti: 'mYeti', mammoth: 'mMammoth' };
/** About what each tips over (its height 1). */
const MIDDLE: Record<SnowKind, number> = { snowman: 0.3, snowwolf: 0.42, yeti: 0.4, mammoth: 0.3 };
const TAU = Math.PI * 2;

interface Joint {
  bone: THREE.Bone;
  up: Joint | null;
  /** Where it is at rest; from what it hangs on; which way it lies, and what it hangs on, the other way round. */
  at: THREE.Vector3;
  off: THREE.Vector3;
  lies: THREE.Quaternion;
  under: THREE.Quaternion;
  /** Now: turned from rest by this much, and where. */
  d: THREE.Quaternion;
  p: THREE.Vector3;
}
interface Limb {
  a: Joint;
  b: Joint;
  c: Joint;
  la: number;
  lb: number;
  /** Which way it bends at rest, and each half's lie as a turn (of its own length, and of the plane it bends in). */
  pole: THREE.Vector3;
  ra: THREE.Quaternion;
  rb: THREE.Quaternion;
}

const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const v3 = new THREE.Vector3();
const n1 = new THREE.Vector3();
const e1 = new THREE.Euler();
const q1 = new THREE.Quaternion();
const q2 = new THREE.Quaternion();
const m1 = new THREE.Matrix4();
/** The turn that takes (x, y) to (along, across). */
function lie(along: THREE.Vector3, across: THREE.Vector3, out: THREE.Quaternion) {
  v3.crossVectors(along, across);
  return out.setFromRotationMatrix(m1.makeBasis(along, across, v3));
}

/** Where a foot is in a round of its legs: `u` of the way through its own (0..1), down for `down` of that. Its place ahead
    of where it stands, in strides, and how high it's lifted (0..1). */
function footfall(u: number, down: number, out: { z: number; up: number; roll: number }) {
  if (u < down) {
    out.z = down * (0.5 - u / down);
    out.up = 0;
    out.roll = 0;
  } else {
    const k = (u - down) / (1 - down);
    // (Picked up behind, swung through quick, and reaching a moment before it's set down.)
    const s = k * k * (3 - 2 * k);
    out.z = down * (s * 1.12 - 0.5 - 0.12 * k * k * k);
    out.up = Math.sin(Math.PI * Math.min(1, k * 1.05)) ** 0.9;
    out.roll = Math.cos(Math.PI * k);
  }
  return out;
}
const fall = { z: 0, up: 0, roll: 0 };
const fract = (x: number) => x - Math.floor(x);

export class Kin {
  /** Its feet at 0, facing +z, one unit tall. */
  readonly obj = new THREE.Group();
  readonly mat: THREE.MeshLambertMaterial;
  readonly own = { uT: { value: 0 }, uGone: { value: 0 }, uFloor: { value: -1e4 }, uFlash: { value: 0 }, uLit: { value: 0.3 } };
  private tip = new THREE.Group();
  private joints: Record<string, Joint> = {};
  private limbs: Record<string, Limb> = {};
  private score: Score;
  /** Where its snout, or the top of its head, is now (its own measure): for its breath. */
  readonly face = new THREE.Vector3();

  static make(kind: SnowKind): Kin | null {
    const gltf = modelNow(MODEL[kind]);
    return gltf ? new Kin(kind, gltf.scene) : null;
  }

  private constructor(readonly kind: SnowKind, scene: THREE.Object3D) {
    this.score = new Score(LINES[kind]);
    const model = cloneSkinned(scene);
    let map: THREE.Texture | null = null;
    model.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) map = map ?? (m.material as THREE.MeshStandardMaterial).map ?? null;
    });
    const { own } = this;
    this.mat = new THREE.MeshLambertMaterial({ map, emissiveMap: map, emissive: '#ffffff' });
    this.mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, own);
      s.vertexShader = 'uniform float uGone, uFloor;\nvarying vec3 vKin;\nvarying vec3 vRest;\n' + s.vertexShader.replace(
        '#include <project_vertex>',
        `vRest = position;
  vec4 kinAt = modelMatrix * vec4(transformed, 1.0);
  // (Gone back to snow, it slides down off itself.)
  float let = max(0.0, uGone * 1.3 - 0.3 * (0.5 + 0.5 * sin(position.x * 17.0 + position.z * 23.0 + position.y * 9.0)));
  kinAt.y = max(min(kinAt.y, uFloor), kinAt.y - let * let * (kinAt.y - uFloor) * 0.55);
  vKin = kinAt.xyz;
  vec4 mvPosition = viewMatrix * kinAt;
  gl_Position = projectionMatrix * mvPosition;`,
      );
      s.fragmentShader = `uniform float uT, uGone, uFlash, uLit;
varying vec3 vKin;
varying vec3 vRest;
${NOISE.replace(/\bnoise\b/g, 'kNoise').replace(/\bhash\b/g, 'kHash')}
` + s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `vec4 emissiveColor = texture2D(emissiveMap, vEmissiveMapUv);
  totalEmissiveRadiance = emissiveColor.rgb * uLit;
  // Light comes round the edges of snow.
  float edge = 1.0 - abs(dot(normalize(vViewPosition), normal));
  totalEmissiveRadiance += vec3(0.5, 0.72, 1.0) * edge * edge * edge * 0.55;
  if (uGone > 0.0) {
    vec2 kp = vRest.xz * 14.0 + vRest.y * vec2(9.0, -11.0);
    float g = kNoise(kp + 90.0, 4096.0) * 0.55 + kNoise(kp * 3.1 + 40.0, 4096.0) * 0.45 - uGone * 1.12;
    if (g < 0.0) discard;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.96, 1.0), smoothstep(0.0, 0.35, uGone) * 0.8);
    totalEmissiveRadiance += vec3(0.5, 0.65, 0.8) * exp(-g * 12.0);
  }
  totalEmissiveRadiance += vec3(uFlash);`,
      );
    };
    this.mat.customProgramCacheKey = () => 'legendstale-kin';
    const bones: THREE.Bone[] = [];
    model.traverse((o) => {
      if ((o as THREE.Bone).isBone) bones.push(o as THREE.Bone);
      const m = o as THREE.SkinnedMesh;
      if (!m.isMesh) return;
      m.material = this.mat;
      m.frustumCulled = false;
      m.castShadow = true;
      m.receiveShadow = false;
    });
    this.tip.position.y = MIDDLE[kind];
    model.position.y -= MIDDLE[kind];
    this.tip.add(model);
    this.obj.add(this.tip);
    // How it stands, before it's ever bent.
    model.updateMatrixWorld(true);
    this.obj.updateMatrixWorld(true);
    for (const bone of bones) {
      const up = (bone.parent as THREE.Bone).isBone ? this.joints[bone.parent!.name] : null;
      const at = bone.getWorldPosition(new THREE.Vector3());
      this.joints[bone.name] = {
        bone, up, at,
        off: up ? at.clone().sub(up.at) : at.clone(),
        lies: bone.getWorldQuaternion(new THREE.Quaternion()),
        under: bone.parent!.getWorldQuaternion(new THREE.Quaternion()).invert(),
        d: new THREE.Quaternion(), p: at.clone(),
      };
    }
    const sides = [['L', 1], ['R', -1]] as const;
    for (const [s, k] of sides) {
      if (kind === 'snowman' || kind === 'yeti') this.limb('arm' + s, 'fore' + s, 'hand' + s, new THREE.Vector3(k * 0.7, -0.5, -0.8));
      if (kind === 'yeti') this.limb('leg' + s, 'shin' + s, 'foot' + s, new THREE.Vector3(k * 0.25, 0, 1));
      if (kind === 'snowwolf' || kind === 'mammoth') {
        const wolf = kind === 'snowwolf';
        this.limb('fup' + s, 'flow' + s, 'fpaw' + s, new THREE.Vector3(0, 0, wolf ? -1 : 1));
        this.limb('hup' + s, 'hlow' + s, 'hpaw' + s, new THREE.Vector3(0, 0, 1));
      }
    }
  }

  private limb(a: string, b: string, c: string, pole: THREE.Vector3) {
    const [ja, jb, jc] = [this.joints[a], this.joints[b], this.joints[c]];
    // (The plane it bends in: that of its own rest, unless it's all but straight.)
    const along = jc.at.clone().sub(ja.at).normalize();
    const bend = jb.at.clone().sub(ja.at);
    bend.addScaledVector(along, -bend.dot(along));
    if (bend.length() < 0.012) bend.copy(pole).addScaledVector(along, -pole.dot(along));
    bend.normalize();
    const n = new THREE.Vector3().crossVectors(along, bend).normalize();
    const da = jb.at.clone().sub(ja.at);
    const db = jc.at.clone().sub(jb.at);
    this.limbs[a] = { a: ja, b: jb, c: jc, la: da.length(), lb: db.length(), pole, ra: lie(da.clone().normalize(), n, new THREE.Quaternion()).clone().invert(), rb: lie(db.clone().normalize(), n, new THREE.Quaternion()).clone().invert() };
  }

  /** Turn a bone from how what it's on carries it, about its own place. */
  private turn(name: string, x: number, y: number, z: number, swell = 1) {
    const j = this.joints[name];
    if (!j) return;
    q1.setFromEuler(e1.set(x, y, z, 'YXZ'));
    if (j.up) {
      j.d.copy(j.up.d).multiply(q1);
      j.p.copy(j.off).applyQuaternion(j.up.d).add(j.up.p);
    } else j.d.copy(q1);
    j.bone.quaternion.copy(j.under).multiply(q1).multiply(j.lies);
    j.bone.scale.setScalar(swell);
  }
  /** Lay a bone so (its turn from rest, in the creature's own terms). */
  private set(j: Joint, d: THREE.Quaternion) {
    j.d.copy(d);
    q2.copy(j.up!.d).invert().multiply(d);
    j.bone.quaternion.copy(j.under).multiply(q2).multiply(j.lies);
  }
  /** Bend a limb to reach `to`, its joint out toward `pole`. */
  private reach(name: string, to: THREE.Vector3, pole: THREE.Vector3) {
    const l = this.limbs[name];
    const { a, b, c } = l;
    a.p.copy(a.off).applyQuaternion(a.up!.d).add(a.up!.p);
    const u = v1.subVectors(to, a.p);
    const far = Math.max(Math.abs(l.la - l.lb) + 0.004, Math.min((l.la + l.lb) * 0.998, u.length()));
    u.normalize();
    n1.crossVectors(u, pole).normalize();
    const out = v2.crossVectors(n1, u);
    const along = (l.la * l.la - l.lb * l.lb + far * far) / (2 * far);
    const h = Math.sqrt(Math.max(0, l.la * l.la - along * along));
    b.p.copy(a.p).addScaledVector(u, along).addScaledVector(out, h);
    c.p.copy(a.p).addScaledVector(u, far);
    const da = v1.subVectors(b.p, a.p).normalize();
    this.set(a, lie(da, n1, q1).multiply(l.ra));
    const db = v1.subVectors(c.p, b.p).normalize();
    this.set(b, lie(db, n1, q1).multiply(l.rb));
  }

  /** Bend it as it is at `t` of its timetable, having gone `gone` (in its own heights) on its feet; its head, once it's off, at `head`
      (its own measure). */
  pose(t: number, gone: number, clock: number, head: THREE.Vector3 | null, spin: number) {
    const { score: s, kind, joints: J } = this;
    const g = (n: keyof Pose) => s.get(n, t);
    const o = (n: keyof Pose, i: number) => s.of(n, i, t);
    const run = g('run');
    const tall = g('tall');
    const breath = Math.sin(clock * 2.1);
    const wide = 1 / Math.sqrt(1 + tall);
    this.obj.scale.set(wide, 1 + tall, wide);
    const phase = kind === 'snowman' ? 0 : gone / STRIDE[kind];
    const turn = phase * TAU;
    // The round of its going, in its trunk: a run folds and flings it, a walk rolls it from foot to foot.
    const [gallop, walk] = kind === 'snowwolf' ? [run, 0] : [0, run];
    this.tip.rotation.set(o('tip', 0) + gallop * 0.11 * Math.sin(turn + 0.6), o('tip', 1), o('tip', 2) + walk * 0.035 * Math.sin(turn));
    // (A tip's about its middle; on its feet, a beast that rears does it about its hind ones.)
    const rear = kind === 'mammoth' ? Math.min(0, o('tip', 0)) : 0;
    const hind = kind === 'mammoth' ? -0.2 : 0;
    this.tip.position.set(0, MIDDLE[kind], hind);
    this.tip.children[0].position.z = -hind;
    const hips = J.hips;
    const y = g('y') + gallop * 0.05 * Math.sin(turn * 1 + 2.2) + walk * 0.012 * Math.sin(turn * 2) + 0.003 * breath;
    hips.p.copy(hips.at);
    hips.p.y += y;
    // (Handed to the bone through whatever its rig is laid in.)
    hips.bone.position.copy(hips.bone.userData.at ?? (hips.bone.userData.at = hips.bone.position.clone())).add(v1.set(0, y, 0).applyQuaternion(hips.under).divideScalar(hips.bone.userData.unit ?? (hips.bone.userData.unit = hips.bone.parent!.getWorldScale(v2).x / this.obj.getWorldScale(v3).x || 1)));
    this.turn('hips', o('hips', 0) - gallop * 0.2 * Math.sin(turn + 1.4), o('hips', 1) + walk * 0.05 * Math.sin(turn), o('hips', 2));
    this.turn('spine', o('spine', 0) + gallop * 0.3 * Math.sin(turn + 1.4), o('spine', 1), o('spine', 2));
    const shook = kind === 'snowwolf' ? shaking(t) : 0;
    this.turn('chest', o('chest', 0) + gallop * 0.12 * Math.sin(turn + 0.8) + 0.012 * breath, o('chest', 1) - walk * 0.08 * Math.sin(turn), o('chest', 2) + shook * 0.22, 1);
    this.turn('neck', o('neck', 0) - gallop * 0.2 * Math.sin(turn + 0.9), o('neck', 1), o('neck', 2) + shook * 0.2);
    this.turn('head', o('head', 0) - gallop * 0.1 * Math.sin(turn + 0.5) + walk * 0.05 * Math.sin(turn * 2 + 1) - 0.01 * breath, o('head', 1) + walk * 0.03 * Math.sin(turn), o('head', 2) + shook * -0.45);
    this.turn('jaw', g('jaw'), 0, 0);

    // What trails: a tail, a trunk, each length of it a little after the last.
    const [tx, ty] = [o('tail', 0), o('tail', 1)];
    const curl = g('curl');
    if (kind === 'snowwolf')
      for (let i = 1; i <= 3; i++) this.turn('tail' + i, (i === 1 ? tx : curl) + gallop * 0.22 * Math.sin(turn - i * 0.8), ty * (i === 1 ? 0.6 : 0.35) + 0.1 * Math.sin(clock * 1.7 - i * 0.9) * (1 - gallop) + shook * 0.35, 0);
    if (kind === 'mammoth')
      for (let i = 1; i <= 5; i++) this.turn('trunk' + i, (i === 1 ? tx * 0.75 : tx * 0.3) + (i > 2 ? curl : curl * 0.25) * 0.62 + 0.035 * Math.sin(clock * 1.3 - i * 0.7) + walk * 0.07 * Math.sin(turn * 2 - i * 0.6), ty * 0.3 + 0.05 * Math.sin(clock * 0.9 - i * 0.8) + walk * 0.05 * Math.sin(turn - i * 0.6), 0);

    // Arms: a hand where it's said, from the shoulder or on the ground.
    if (kind === 'snowman' || kind === 'yeti')
      for (const [side, k] of SIDES) {
        const lt = side === 'L';
        const l = this.limbs['arm' + side];
        const L = l.la + l.lb;
        const at = v3.copy(l.a.off).applyQuaternion(l.a.up!.d).add(l.a.up!.p);
        const n = lt ? 'l' : 'r';
        const to = to1.set(k * o(n, 0), o(n, 1), o(n, 2)).multiplyScalar(L).applyQuaternion(l.a.up!.d).add(at);
        const held = g(lt ? 'gl' : 'gr');
        if (held > 0) {
          const p = lt ? 'pl' : 'pr';
          to.lerp(v2.set(k * o(p, 0), o(p, 1) + 0.06, o(p, 2)), held);
        }
        const pole = pole1.copy(l.pole).applyQuaternion(l.a.up!.d);
        this.reach('arm' + side, to, pole);
        const h = lt ? 'hl' : 'hr';
        this.turn('hand' + side, o(h, 0), o(h, 1), o(h, 2));
      }
    if (kind === 'snowman') this.offHead(t, g('off'), head, spin);
    // Legs: feet where they stand, whatever's done over them.
    if (kind === 'yeti')
      for (const [side, k] of SIDES) this.foot('leg' + side, side === 'L' ? 'fl' : 'fr', k, t, run, fract(phase + (side === 'L' ? 0 : 0.5)), 0.1, 0.5, rear);
    if (kind === 'snowwolf')
      for (const [side, k] of SIDES) {
        const lt = side === 'L';
        this.foot('fup' + side, lt ? 'fl' : 'fr', k, t, run, fract(phase + (lt ? 0.5 : 0.62)), 0.2, 1.1, rear);
        this.foot('hup' + side, lt ? 'bl' : 'br', k, t, run, fract(phase + (lt ? 0 : 0.1)), 0.16, 0.9, rear);
      }
    if (kind === 'mammoth')
      for (const [side, k] of SIDES) {
        const lt = side === 'L';
        this.foot('fup' + side, lt ? 'fl' : 'fr', k, t, run, fract(phase + (lt ? 0.25 : 0.75)), 0.07, 0.35, 0);
        this.foot('hup' + side, lt ? 'bl' : 'br', k, t, run, fract(phase + (lt ? 0 : 0.5)), 0.05, 0.3, rear);
      }
    const snout = kind === 'snowwolf' ? v1.set(0, -0.06, 0.25) : kind === 'mammoth' ? v1.set(0, 0.1, 0.25) : v1.set(0, 0.1, 0.12);
    this.face.copy(snout).applyQuaternion(J.head.d).add(J.head.p);
  }

  /** A foot: set down where it stands, or going round with the others by `run`. */
  private foot(limb: string, step: 'fl' | 'fr' | 'bl' | 'br', side: number, t: number, run: number, u: number, high: number, flick: number, rear: number) {
    const l = this.limbs[limb];
    const f = footfall(u, DOWN[this.kind as 'yeti'], fall);
    const stride = STRIDE[this.kind as 'yeti'];
    const s = this.score;
    const lift = Math.max(0, s.of(step, 1, t));
    // (On its hind legs, its hind feet stay flat to the ground while all the rest of it goes over: undone here.)
    const to = to1.copy(l.c.at);
    to.x += side * s.of(step, 0, t);
    to.y += s.of(step, 1, t) + run * f.up * high;
    to.z += s.of(step, 2, t) + run * f.z * stride;
    if (rear < 0) {
      const [c, n] = [Math.cos(-rear), Math.sin(-rear)];
      const [y, z] = [to.y - MIDDLE[this.kind], to.z + 0.2];
      to.y = y * c - z * n + MIDDLE[this.kind];
      to.z = y * n + z * c - 0.2;
    }
    this.reach(limb, to, l.pole);
    q1.setFromEuler(e1.set(run * f.up * flick * f.roll + lift * (limb[0] === 'h' ? 2.2 : 1.6) - rear, 0, 0));
    this.set(l.c, q1);
  }

  /** The snowman's head, off its neck: on the palm of its hand, and then (`at`) away on its own. */
  private offHead(t: number, off: number, at: THREE.Vector3 | null, spin: number) {
    const h = this.joints.head;
    const rest: THREE.Vector3 = h.bone.userData.at ?? (h.bone.userData.at = h.bone.position.clone());
    h.bone.position.copy(rest);
    if (off < 0.5) return;
    const neck = v2.copy(h.off).applyQuaternion(h.up!.d).add(h.up!.p);
    const to = v3.copy(neck);
    if (t < MAN.bowl + 0.12) {
      const palm = this.joints.handR;
      to.lerp(v1.set(0, 0.07, 0.02).add(palm.p), ease((t - MAN.lift - 0.03) / 0.3));
    }
    if (at) to.lerp(at, ease((t - MAN.bowl) / 0.12));
    // (Where it is from its neck, as its chest lies; and turning over as it goes.)
    v1.copy(to).sub(neck).applyQuaternion(q2.copy(h.up!.d).invert());
    h.bone.position.add(v1.applyQuaternion(h.under));
    if (at) this.set(h, q1.setFromAxisAngle(v2.set(1, 0, 0), spin));
  }

  dispose() {
    this.mat.dispose();
  }
}
const ease = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const SIDES = [['L', 1], ['R', -1]] as const;
const to1 = new THREE.Vector3();
const pole1 = new THREE.Vector3();

/** The wolf shaking the snow off its back. */
function shaking(t: number): number {
  const k = (t - WOLF.shake) / 0.62;
  return k <= 0 || k >= 1 ? 0 : Math.sin(k * TAU * 4.5) * Math.sin(Math.PI * k);
}
