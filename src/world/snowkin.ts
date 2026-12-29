/* The snow creatures' bodies (scripts/rig-snow.py gave them their bones; snowway.ts says how each moves): bent here, every
   turn of a bone given in the creature's own terms (forward, to its left), its feet put where they stand and its legs bent
   to reach them, so that it goes over the ground and not along it. */
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { treadAt } from './krampusway';
import { modelNow, type ModelName } from './models';
import { NOISE } from './noise';
import { eyes, HIS } from './props31';
import type { SnowKind } from './snowfield';
import { DOWN, LINES, LOOSE, MAN, type Pose, Score, shineAt, SPRUNG, STRIDE, TUSKS, WOLF } from './snowway';

const MODEL: Record<SnowKind, ModelName> = { snowman: 'mSnowman', snowwolf: 'mSnowwolf', yeti: 'mYeti', mammoth: 'mMammoth', krampus: 'mKrampus' };
/** About what each tips over (its height 1). */
const MIDDLE: Record<SnowKind, number> = { snowman: 0.3, snowwolf: 0.42, yeti: 0.4, mammoth: 0.3, krampus: 0.5 };
const TAU = Math.PI * 2;
/** Where the northern lights come into each, and how dark its coat goes round them; and which way its coat hangs (see the shader). */
const HEART: Record<SnowKind, [number, number, number]> = { snowman: [0, 0.42, 0.05], snowwolf: [0, 0.68, 0.42], yeti: [0, 0.6, 0.12], mammoth: [0, 0.7, 0.55], krampus: [0, 0.7, 0] };
const DEEP: Record<SnowKind, number> = { snowman: 0.42, snowwolf: 1, yeti: 0.86, mammoth: 0.8, krampus: 1 };
/** How blue its paint is to be taken for ice, that the lights fill: from this, to this. (The yeti's blue all over.) */
const ICY: Record<SnowKind, [number, number]> = { snowman: [0.12, 0.3], snowwolf: [0.03, 0.16], yeti: [0.24, 0.46], mammoth: [0.2, 0.42], krampus: [0.03, 0.16] };
/** How much light comes round the edges of it: all of it, for snow. (On a black coat, it's a wet shine.) */
const RIM: Record<SnowKind, number> = { snowman: 0.55, snowwolf: 0.55, yeti: 0.55, mammoth: 0.55, krampus: 0.07 };
const HANGS: Record<SnowKind, number> = { snowman: 3, snowwolf: 0, yeti: 1, mammoth: 2, krampus: 4 };
/** How each length of a back is hung on the one before: how hard it's pulled to where it should be, and how soon it's still. */
const HUNG_ON: Partial<Record<SnowKind, Record<string, [number, number]>>> = {
  snowman: { chest: [190, 8.5], head: [150, 6.2] },
  yeti: { spine: [260, 17], chest: [210, 13], head: [120, 7.8] },
  mammoth: { spine: [130, 12], chest: [95, 9.5], head: [62, 6.2] },
  krampus: { hips: [400, 23], spine: [330, 17.5], chest: [270, 13], head: [135, 7.4] },
};
/** The points of Old Winter's tusks, at rest. */
const TIPS = [new THREE.Vector3(0.1, 0.51, 0.81), new THREE.Vector3(-0.1, 0.51, 0.81)];
/** Where Krampus's eyes are, at rest: his own measure. */
const EYES = [new THREE.Vector3(0.0215, 0.8395, 0.1), new THREE.Vector3(-0.0215, 0.8395, 0.1)];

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
  /** Where its first bone hangs, at rest, in what it hangs on; and how big that's measured. */
  hung: THREE.Vector3;
  unit: number;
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
  readonly own = { uRim: { value: 0.55 }, uT: { value: 0 }, uGone: { value: 0 }, uFloor: { value: -1e4 }, uFlash: { value: 0 }, uLit: { value: 0.3 }, uFur: { value: 0 }, uFlow: { value: 0 }, uBreath: { value: 0 }, uSpirit: { value: 0 }, uGhost: { value: 0 }, uHackle: { value: 0 }, uEyes: { value: 0 }, uHeart: { value: new THREE.Vector3() }, uDeep: { value: 1 }, uIcy: { value: new THREE.Vector2() }, uHangs: { value: 0 }, uSway: { value: new THREE.Vector3() }, uFlap: { value: 0 }, uWave: { value: new THREE.Vector2() } };
  private tip = new THREE.Group();
  private joints: Record<string, Joint> = {};
  private limbs: Record<string, Limb> = {};
  private score: Score;
  /** What it does of itself (the wolf): bent the way it's turning, and its weight left behind when it's thrown up or drops.
      Worked out from where it's been: see `carry`. */
  private was = { at: -1, x: 0, y: 0, z: 0, yaw: 0, bend: 0, bendV: 0, sink: 0, sinkV: 0, pace: 0, rush: 0, dt: 0 };
  /** Its tail: hung on springs, each length of it off the last (up and down, then side to side; where it is, and how fast it's going). */
  private tail = Array.from({ length: 3 }, () => [0, 0, 0, 0]);
  /** Where its snout, or the top of its head, is now (its own measure): for its breath. */
  readonly face = new THREE.Vector3();
  /** How much of a wind there is in its coat, besides that of its going. */
  private wind = 0;
  /** (Krampus.) His coat: each side of it and the tails behind, on springs (in and out from him, and to the side; where it is, and how fast it's going). */
  private coat = Array.from({ length: 3 }, () => [0, 0, 0, 0]);
  private look: ReturnType<typeof eyes> | null = null;

  static make(kind: SnowKind): Kin | null {
    const gltf = modelNow(MODEL[kind]);
    return gltf ? new Kin(kind, gltf.scene) : null;
  }

  private constructor(readonly kind: SnowKind, scene: THREE.Object3D) {
    this.score = new Score(LINES[kind], kind === 'snowwolf' ? LOOSE : SPRUNG[kind]);
    this.own.uHeart.value.set(...HEART[kind]);
    this.own.uDeep.value = DEEP[kind];
    this.own.uIcy.value.set(...ICY[kind]);
    this.own.uHangs.value = HANGS[kind];
    this.own.uRim.value = RIM[kind];
    const model = cloneSkinned(scene);
    let map: THREE.Texture | null = null;
    model.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) map = map ?? (m.material as THREE.MeshStandardMaterial).map ?? null;
    });
    const { own } = this;
    this.mat = new THREE.MeshLambertMaterial({ map, emissiveMap: map, emissive: '#ffffff', transparent: kind === 'snowwolf' });
    this.mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, own);
      s.vertexShader = 'uniform float uGone, uFloor, uFur, uFlow, uBreath, uHackle, uHangs, uFlap;\nuniform vec3 uSway;\nvarying vec3 vKin;\nvarying vec3 vRest;\n' + s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
  if (uHangs > 0.5) {
    // What hangs off it comes after it: the yeti's cuffs, beard and cape, Old Winter's skirts and ears; and the snowman, who's
    // three balls of snow and no bones, all of him.
    vec3 p = position;
    float ax = abs(p.x), hang = 0.0, soft = 0.0;
    if (uHangs < 1.5) {
      float cuff = smoothstep(0.36, 0.43, ax) * smoothstep(0.44, 0.26, p.y) * smoothstep(0.17, 0.23, p.y);
      float beard = smoothstep(0.68, 0.57, p.y) * smoothstep(0.5, 0.54, p.y) * smoothstep(0.13, 0.2, p.z);
      float cape = 0.6 * smoothstep(0.72, 0.6, p.y) * smoothstep(0.5, 0.56, p.y) * smoothstep(0.26, 0.38, ax);
      float seat = 0.6 * smoothstep(0.36, 0.22, p.y) * smoothstep(0.1, 0.17, p.y) * smoothstep(0.34, 0.28, ax);
      hang = max(max(cuff, beard), max(cape, seat));
      soft = smoothstep(0.12, 0.3, p.y) * (1.0 - smoothstep(0.08, 0.14, p.z) * smoothstep(0.6, 0.65, p.y) * smoothstep(0.13, 0.09, ax));
    } else if (uHangs < 2.5) {
      hang = smoothstep(0.15, 0.25, ax) * smoothstep(0.56, 0.26, p.y) * smoothstep(0.1, 0.2, p.y) * smoothstep(0.42, 0.34, p.z);
      soft = 0.7 * smoothstep(0.2, 0.32, p.y) * smoothstep(0.62, 0.52, p.y) * smoothstep(0.42, 0.34, p.z);
      float ear = smoothstep(0.135, 0.21, ax) * smoothstep(0.56, 0.62, p.y) * smoothstep(0.78, 0.72, p.y) * smoothstep(0.32, 0.36, p.z) * smoothstep(0.52, 0.46, p.z);
      transformed += ear * vec3(sign(p.x) * uFlap * 0.1, 0.04 * uSway.y, -0.1 * uFlap + 0.08 * uSway.z);
    } else if (uHangs > 3.5) {
      // Krampus: the ruff round his neck and down his front, his beard, and the fur at his shoulders and his elbows.
      float ruff = smoothstep(0.7, 0.79, p.y) * smoothstep(0.86, 0.8, p.y) * smoothstep(0.03, 0.1, length(p.xz * vec2(0.8, 1.0))) * smoothstep(0.2, 0.1, ax);
      float beard = smoothstep(0.05, 0.01, ax) * smoothstep(0.82, 0.75, p.y) * smoothstep(0.7, 0.735, p.y) * smoothstep(0.06, 0.11, p.z);
      float tuft = smoothstep(0.17, 0.27, ax) * smoothstep(0.5, 0.58, p.y) * smoothstep(0.76, 0.66, p.y) * smoothstep(0.0, -0.06, p.z);
      hang = max(0.034 * ruff, max(0.09 * beard, 0.045 * tuft));
      soft = 0.0;
    } else {
      transformed.xz += uSway.xz * p.y * p.y * 0.3;
      transformed.xz *= 1.0 - 0.14 * uSway.y * sin(p.y * 8.5 - 1.2);
    }
    transformed += hang * uSway * vec3(0.17, 0.12, 0.17);
    transformed += (soft + 1.6 * hang) * uFur * vec3(sin(p.y * 23.0 + p.z * 15.0 + uFlow), 0.5 * sin(p.x * 21.0 + p.z * 17.0 + uFlow * 1.13), sin(p.x * 19.0 + p.y * 13.0 + uFlow * 0.8));
  } else if (uFur > 0.0) {
    // A coat, over a body: it runs along it in the wind of its going, its ribs fill, and the ruff stands up.
    float face = smoothstep(0.54, 0.64, position.z) * smoothstep(0.58, 0.68, position.y);
    float soft = smoothstep(0.1, 0.32, position.y) * (1.0 - face);
    float ends1 = 1.0 + 1.6 * smoothstep(-0.3, -0.6, position.z) + 0.8 * smoothstep(0.1, 0.3, position.z);
    transformed += soft * uFur * 1.3 * ends1 * vec3(sin(position.z * 9.0 + uFlow * 0.55 + position.y * 5.0), 0.7 * sin(position.y * 8.0 + uFlow * 0.6 + position.x * 6.0), 0.0);
    transformed += soft * uFur * vec3(sin(position.z * 25.0 + uFlow + position.y * 9.0), 0.6 * sin(position.z * 21.0 + uFlow * 1.13 + position.x * 11.0), 0.0);
    float ribs = smoothstep(0.38, 0.5, position.y) * smoothstep(-0.14, 0.06, position.z) * smoothstep(0.42, 0.26, position.z);
    transformed.x += position.x * ribs * uBreath;
    vec3 off = position - vec3(0.0, 0.70, 0.40);
    transformed += normalize(off + vec3(0.0, 0.0, -0.12)) * uHackle * smoothstep(0.08, 0.2, length(off)) * smoothstep(0.16, 0.26, position.z) * smoothstep(0.5, 0.66, position.y) * (1.0 - face);
  }`,
      ).replace(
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
      s.fragmentShader = `uniform float uT, uGone, uFlash, uLit, uSpirit, uGhost, uEyes, uDeep, uRim;
uniform vec3 uHeart;
uniform vec2 uWave, uIcy;
varying vec3 vKin;
varying vec3 vRest;
${NOISE.replace(/\bnoise\b/g, 'kNoise').replace(/\bhash\b/g, 'kHash')}
` + s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `vec4 emissiveColor = texture2D(emissiveMap, vEmissiveMapUv);
  totalEmissiveRadiance = emissiveColor.rgb * uLit;
  // Light comes round the edges of snow.
  float edge = 1.0 - abs(dot(normalize(vViewPosition), normal));
  totalEmissiveRadiance += vec3(0.5, 0.72, 1.0) * edge * edge * edge * uRim;
  // The northern lights: in the wolf they come in at its throat, and run back through its coat; its ruff's ice, and full of
  // them; and its feet are only the snow blowing by. (The others have theirs from where their hearts are.)
  vec3 lights = vec3(0.0);
  if (uSpirit > 0.0) {
    vec3 q = vRest;
    float in1 = smoothstep(0.0, 0.35, uSpirit * 1.55 - length(q - uHeart));
    float f1 = kNoise(vec2(q.z * 4.0 + uT * 1.1, q.y * 5.0 + q.x * 3.0 - uT * 0.3) + 40.0, 4096.0);
    float f2 = kNoise(vec2(q.z * 11.0 + uT * 2.1, q.y * 13.0 - q.x * 6.0 - uT * 0.5) + 90.0, 4096.0);
    float band = smoothstep(0.42, 0.78, f1 * 0.68 + f2 * 0.32);
    float hue = kNoise(vec2(q.z * 2.2 + uT * 0.45, q.y * 2.6 + 7.0) + 20.0, 4096.0);
    lights = mix(vec3(0.08, 0.95, 0.62), vec3(0.16, 0.5, 1.0), smoothstep(0.3, 0.55, hue));
    lights = mix(lights, vec3(0.6, 0.22, 1.0), smoothstep(0.52, 0.75, hue));
    float ice = smoothstep(uIcy.x, uIcy.y, diffuseColor.b - diffuseColor.r);
    float pulse = 0.75 + 0.25 * sin(uT * 3.0 - q.z * 6.0);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.26, 0.38, 0.66), in1 * 0.85 * uDeep);
    totalEmissiveRadiance = mix(totalEmissiveRadiance, emissiveColor.rgb * vec3(0.07, 0.15, 0.34), in1 * 0.9 * uDeep);
    totalEmissiveRadiance += in1 * (lights * (band * band * 0.5 + edge * edge * edge * 1.3) * (0.35 + 0.65 * emissiveColor.g) + ice * pulse * mix(lights, vec3(0.4, 0.85, 1.0), 0.4) * emissiveColor.g * 0.5);
    // A wave of it, going out through all of it from a blow.
    float ring = (length(q - uHeart) - uWave.x) * 8.0;
    totalEmissiveRadiance += lights * uWave.y * (exp(-ring * ring) + 0.3 * exp(-uWave.x * 5.0)) * (0.35 + 0.65 * emissiveColor.g);
    diffuseColor.a *= mix(1.0, smoothstep(0.0, 0.2, q.y + (f2 - 0.5) * 0.16 + 0.02), in1 * 0.9);
    if (uGhost > 0.0) lights *= 0.06 + band * band * 0.26 + edge * edge * 0.95 + ice * 0.14;
  }
  if (uGone > 0.0) {
    vec2 kp = vRest.xz * 14.0 + vRest.y * vec2(9.0, -11.0);
    float g = kNoise(kp + 90.0, 4096.0) * 0.55 + kNoise(kp * 3.1 + 40.0, 4096.0) * 0.45 - uGone * 1.12;
    if (g < 0.0) discard;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.96, 1.0), smoothstep(0.0, 0.35, uGone) * 0.8);
    totalEmissiveRadiance += vec3(0.5, 0.65, 0.8) * exp(-g * 12.0);
  }
  if (uEyes > 0.0) {
    // (Krampus: the whites of his eyes, which are painted ice blue and are the only thing on his face that is.)
    float eye1 = step(0.815, vRest.y) * step(vRest.y, 0.865) * step(0.06, vRest.z) * step(abs(vRest.x), 0.05) * smoothstep(0.08, 0.2, emissiveColor.b - emissiveColor.r) * smoothstep(0.3, 0.55, emissiveColor.b);
    totalEmissiveRadiance += vec3(0.35, 1.1, 1.5) * eye1 * uEyes;
  }
  totalEmissiveRadiance += vec3(uFlash);`,
      ).replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  if (uGhost > 0.0) gl_FragColor = vec4(lights * diffuseColor.a * uGhost, 1.0);');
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
    if (kind === 'krampus') {
      this.look = eyes();
      this.obj.add(this.look.obj);
    }
    const sides = [['L', 1], ['R', -1]] as const;
    for (const [s, k] of sides) {
      if (kind === 'snowman' || kind === 'yeti' || kind === 'krampus') this.limb('arm' + s, 'fore' + s, 'hand' + s, new THREE.Vector3(k * 0.7, -0.5, -0.8));
      if (kind === 'yeti' || kind === 'krampus') this.limb('leg' + s, 'shin' + s, 'foot' + s, new THREE.Vector3(k * 0.25, 0, 1));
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
    const unit = ja.bone.parent!.getWorldScale(new THREE.Vector3()).x;
    this.limbs[a] = { a: ja, b: jb, c: jc, hung: ja.bone.position.clone(), unit, la: da.length(), lb: db.length(), pole, ra: lie(da.clone().normalize(), n, new THREE.Quaternion()).clone().invert(), rb: lie(db.clone().normalize(), n, new THREE.Quaternion()).clone().invert() };
  }

  /** Those that hang on springs: what each length of the back is doing, and how fast. */
  private hung: Record<string, number[]> = {};
  /** `turn`, by way of its spring (if it's hung on one). */
  private follow(name: string, x: number, y: number, z: number) {
    const on = HUNG_ON[this.kind]?.[name];
    if (!on) return this.turn(name, x, y, z);
    const h = this.spring(name, x, y, z, on[0], on[1]);
    this.turn(name, h[0], h[1], h[2]);
  }
  private spring(name: string, x: number, y: number, z: number, k: number, d: number): number[] {
    const h = (this.hung[name] ??= [x, y, z, 0, 0, 0]);
    const { dt } = this.was;
    if (dt < 0) [h[0], h[1], h[2], h[3], h[4], h[5]] = [x, y, z, 0, 0, 0];
    const n = Math.ceil(Math.max(0, dt) / 0.012);
    for (let i = 0; i < n; i++) {
      const s = dt / n;
      h[3] += ((x - h[0]) * k - h[3] * d) * s;
      h[4] += ((y - h[1]) * k - h[4] * d) * s;
      h[5] += ((z - h[2]) * k - h[5] * d) * s;
      h[0] += h[3] * s;
      h[1] += h[4] * s;
      h[2] += h[5] * s;
    }
    return h;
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
  private reach(name: string, to: THREE.Vector3, pole: THREE.Vector3, slid = 0) {
    const l = this.limbs[name];
    const { a, b, c } = l;
    a.p.copy(a.off);
    // (A shoulder's not hung on a peg: it goes some way with the paw.)
    if (this.kind === 'snowwolf') shrug.set(0, 0, slid);
    if (this.kind === 'snowwolf' || (this.kind === 'krampus' && name[0] === 'a')) {
      a.p.add(shrug);
      a.bone.position.copy(l.hung).add(v1.copy(shrug).divideScalar(l.unit).applyQuaternion(a.under));
    }
    a.p.applyQuaternion(a.up!.d).add(a.up!.p);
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

  /** Its weight, a moment behind it: how bent it is to the way it's turning (its left, +), and how far it's sunk into itself. */
  private carry(clock: number): typeof this.was {
    const w = this.was;
    const e = this.obj.matrixWorld.elements;
    const size = Math.hypot(e[8], e[9], e[10]) || 1;
    const [x, y, z, yaw] = [e[12] / size, e[13] / size, e[14] / size, Math.atan2(e[8], e[10])];
    const dt = clock - w.at;
    const gone = Math.hypot(x - w.x, z - w.z);
    w.dt = dt < 0 || dt > 0.3 || gone > 1.5 ? -1 : dt;
    if (w.dt < 0) Object.assign(w, { bend: 0, bendV: 0, sink: 0, sinkV: 0, pace: -1, rush: 0 });
    else if (dt > 0) {
      const turned = ((((yaw - w.yaw + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
      const bend = Math.max(-0.7, Math.min(0.7, (turned / dt) * 0.09));
      const sink = Math.max(-0.45, Math.min(0.45, ((y - w.y) / dt) * 0.09));
      // (In small steps: a slow phone's frame is longer than a spring like this can be taken in.)
      const n = Math.ceil(dt / 0.012);
      for (let i = 0; i < n; i++) {
        const h = dt / n;
        w.bendV += ((bend - w.bend) * 150 - w.bendV * 14) * h;
        w.bend += w.bendV * h;
        w.sinkV += ((sink - w.sink) * 130 - w.sinkV * 11) * h;
        w.sink += w.sinkV * h;
      }
      // (And how it's gathering way, +, or pulling up, -.)
      const pace = ((x - w.x) * Math.sin(yaw) + (z - w.z) * Math.cos(yaw)) / dt;
      if (w.pace < 0) w.pace = Math.max(0, pace);
      w.pace += (pace - w.pace) * Math.min(1, dt * 6);
      w.rush += (Math.max(-1, Math.min(1, (pace - w.pace) * 0.22)) - w.rush) * Math.min(1, dt * 14);
      this.own.uFlow.value += dt * (5 + 9 * Math.min(3, gone / dt));
      this.own.uFur.value += (0.007 + 0.014 * Math.min(1, gone / dt / 1.5 + Math.abs(w.sink) * 2 + this.wind) - this.own.uFur.value) * Math.min(1, dt * 8);
    }
    return Object.assign(w, { at: clock, x, y, z, yaw });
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
    // (Between one place and another there's hardly any of him: drawn up into a line, and that's gone.)
    this.obj.scale.set(wide * (1 - 0.95 * this.slip), (1 + tall) * (1 + 0.22 * this.slip), wide * (1 - 0.6 * this.slip));
    const phase = kind === 'snowman' ? 0 : gone / STRIDE[kind];
    const turn = phase * TAU;
    // The round of its going, in its trunk: a run folds and flings it, a walk rolls it from foot to foot.
    const wolf = kind === 'snowwolf';
    const [gallop, walk] = wolf ? [run, 0] : [0, run];
    // (Crying out, all of it goes into it: it rocks, and its throat shakes.)
    const cry = wolf ? Math.min(1, Math.max(0, -o('head', 0) - 0.3) * 4) : 0;
    this.wind = cry;
    const him = kind === 'krampus';
    const { bend, sink, rush } = this.carry(clock);
    // (Nothing of how he was moving comes with him, from one place to another.)
    if (him && this.slip > 0.9) this.was.dt = -1;
    // He's never quite still: his weight goes from hoof to hoof, and his shoulders go round after it. And he walks with all of him.
    const easy = him ? 1 - 0.7 * Math.min(1, run) : 0;
    // (On one, and then quite quickly on the other; the higher up him, the later it gets there.)
    const lean = (late: number) => {
      const k = 2.4 * Math.sin((clock - late) * 1.75) + 0.5 * Math.sin((clock - late) * 0.83);
      return k / Math.sqrt(1 + k * k);
    };
    const [roll, roll1, roll2] = him ? [lean(0), lean(0.16), lean(0.34)] : [0, 0, 0];
    const gait = him ? 1.9 : 1;
    this.tip.rotation.set(o('tip', 0) + gallop * 0.1 * Math.sin(turn + 0.6), o('tip', 1), o('tip', 2) + walk * 0.035 * gait * Math.sin(turn) - bend * 0.3);
    // (A tip's about its middle; on its feet, a beast that rears does it about its hind ones.)
    const rear = kind === 'mammoth' ? Math.min(0, o('tip', 0)) : 0;
    const hind = kind === 'mammoth' ? -0.2 : 0;
    this.tip.position.set(0, MIDDLE[kind], hind);
    this.tip.children[0].position.z = -hind;
    const hips = J.hips;
    // (His weight comes down with each hoof, quicker than he's got up again.)
    const tread = him ? treadAt(t) : null;
    // (Lowest just after it's down.)
    const trod = turn * 2 - 0.94;
    const plod = him ? -walk * 0.026 * Math.cos(trod - 0.35 * (1 - Math.cos(trod))) : walk * 0.012 * gait * Math.sin(turn * 2);
    const y = g('y') + gallop * 0.06 * Math.sin(turn * 1 + 2.2) + plod + (0.003 + 0.004 * easy) * breath - (tread?.sink ?? 0);
    const [aside, ahead] = him ? this.spring('go', o('go', 0) + 0.03 * easy * roll + 0.016 * walk * Math.sin(turn), o('go', 1) - rush * 0.03, 0, 260, 17) : NOWHERE;
    hips.p.copy(hips.at);
    hips.p.add(v1.set(aside, y, ahead));
    // (Handed to the bone through whatever its rig is laid in.)
    hips.bone.position.copy(hips.bone.userData.at ?? (hips.bone.userData.at = hips.bone.position.clone())).add(v1.set(aside, y, ahead).applyQuaternion(hips.under).divideScalar(hips.bone.userData.unit ?? (hips.bone.userData.unit = hips.bone.parent!.getWorldScale(v2).x / this.obj.getWorldScale(v3).x || 1)));
    this.follow('hips', o('hips', 0) - gallop * 0.34 * Math.sin(turn + 1.4), o('hips', 1) + 0.09 * easy * roll + walk * 0.05 * gait * Math.sin(turn) - bend * 0.5, o('hips', 2) + 0.085 * easy * roll + shaking(t, 0.13) * 0.14);
    this.follow('spine', o('spine', 0) + gallop * 0.5 * Math.sin(turn + 1.4) + sink * 0.25 - rush * 0.16, o('spine', 1) - 0.09 * easy * roll1 + bend * 0.4, o('spine', 2) - easy * (0.085 * roll + 0.05 * roll1) + shaking(t, 0.08) * 0.2);
    this.follow('chest', o('chest', 0) + gallop * 0.16 * Math.sin(turn + 0.8) + (0.012 + 0.02 * easy) * breath - cry * 0.07 * Math.sin(clock * 3.1), o('chest', 1) + cry * 0.05 * Math.sin(clock * 2.2) - walk * 0.08 * gait * Math.sin(turn) + bend * 0.35 - 0.06 * easy * roll1, o('chest', 2) - 0.045 * easy * roll1 + shaking(t, 0.04) * 0.26);
    this.turn('neck', o('neck', 0) - gallop * 0.34 * Math.sin(turn + 0.95) + sink * 0.35 - rush * 0.22 + cry * (0.07 * Math.sin(clock * 3.1 - 0.9) + 0.018 * Math.sin(clock * 27)), o('neck', 1) + bend * 0.45 + cry * 0.08 * Math.sin(clock * 2.2 - 0.6), o('neck', 2) - shaking(t, 0.02) * 0.4);
    this.follow('head', o('head', 0) - gallop * 0.1 * Math.sin(turn + 0.5) + walk * 0.05 * Math.sin(turn * 2 + 1) - 0.01 * breath - rush * 0.12 - 0.02 * easy * Math.sin(clock * 2.1 - 0.9) + cry * 0.05 * Math.sin(clock * 3.1 - 1.7), o('head', 1) + walk * 0.03 * Math.sin(turn) + bend * 0.25 + 0.08 * easy * roll2, o('head', 2) + 0.07 * easy * roll2 - shaking(t) * 0.55);
    this.turn('jaw', g('jaw'), 0, 0);

    // What trails: a tail, a trunk, each length of it a little after the last.
    const [tx, ty] = [o('tail', 0), o('tail', 1)];
    const curl = g('curl');
    if (wolf) {
      for (let i = 1; i <= 3; i++) {
        const T = this.tail[i - 1];
        const x = (i === 1 ? tx : curl) + gallop * 0.3 * Math.sin(turn - i * 0.8) - sink * 0.9 - rush * 0.5;
        const y = ty * (i === 1 ? 0.6 : 0.4) + 0.15 * Math.sin(clock * 2.3 - i * 0.9) * (1 - gallop) - bend * 0.8 + shaking(t, 0.13 + i * 0.04) * 0.5;
        if (this.was.dt < 0) T.splice(0, 4, x, y, 0, 0);
        const n = Math.ceil(Math.max(0, this.was.dt) / 0.012);
        for (let j = 0; j < n; j++) {
          const h = this.was.dt / n;
          // (Looser toward the end of it, and dragged by the length before.)
          const [k, d] = [150 - 32 * i, 13 - 2.4 * i];
          const drag = i > 1 ? this.tail[i - 2] : null;
          T[2] += ((x - T[0]) * k - T[2] * d - (drag ? drag[2] * 3 : 0)) * h;
          T[3] += ((y - T[1]) * k - T[3] * d - (drag ? drag[3] * 3 : 0)) * h;
          T[0] = Math.max(-1.1, Math.min(1.1, T[0] + T[2] * h));
          T[1] = Math.max(-1.1, Math.min(1.1, T[1] + T[3] * h));
        }
        this.turn('tail' + i, T[0], T[1], 0);
      }
      this.own.uHackle.value = 0.035 * g('hackle');
      this.own.uBreath.value = 0.05 * Math.sin(clock * 3.4) + 0.14 * Math.max(0, -o('head', 0));
    }
    if (kind === 'mammoth')
      for (let i = 1; i <= 5; i++) this.turn('trunk' + i, (i === 1 ? tx * 0.75 : tx * 0.3) + (i > 2 ? curl : curl * 0.25) * 0.62 + 0.035 * Math.sin(clock * 1.3 - i * 0.7) + walk * 0.07 * Math.sin(turn * 2 - i * 0.6), ty * 0.3 + 0.05 * Math.sin(clock * 0.9 - i * 0.8) + walk * 0.05 * Math.sin(turn - i * 0.6), 0);

    // Arms: a hand where it's said, from the shoulder or on the ground.
    if (kind === 'snowman' || kind === 'yeti' || him)
      for (const [side, k] of SIDES) {
        const lt = side === 'L';
        const l = this.limbs['arm' + side];
        const L = l.la + l.lb;
        let drags = 0;
        const at = v3.copy(l.a.off).applyQuaternion(l.a.up!.d).add(l.a.up!.p);
        const n = lt ? 'l' : 'r';
        // (Krampus's go with his legs, but for the one that's holding his sack.)
        const swing = him ? run * (lt ? 1 : 1 - g('hold')) * -k * Math.sin(turn + 0.3) : 0;
        to1.set(k * o(n, 0), o(n, 1) + 0.12 * Math.abs(swing), o(n, 2) + 0.42 * swing);
        if (him) {
          // (His arms come after the rest of him: up as he drops, back as he goes, and past where they were thrown.)
          const A = this.spring(side, to1.x + k * 0.02 * easy * Math.sin(clock * 2.1 - 0.7), to1.y - sink * 0.55 + 0.03 * easy * Math.sin(clock * 2.1 - 0.5), to1.z - rush * 0.35 + 0.05 * easy * (Math.sin(clock * 2.1 - 1.1) - k * roll2), 470, 20);
          to1.set(A[0], A[1], A[2]);
          // (Up and round with the arm, a shoulder; and his hand drags after his wrist.)
          const up = Math.max(0, Math.min(1, (A[1] + 0.65) / 1.5));
          shrug.set(k * 0.012 * up, 0.042 * up * up * (3 - 2 * up) + 0.006 * easy * breath - 0.012 * easy * k * roll1, Math.max(-0.006, Math.min(0.03, 0.03 * A[2]))).applyQuaternion(l.a.up!.d);
          drags = this.spring('wrist' + side, Math.max(-0.6, Math.min(0.6, 0.045 * (A[5] * Math.max(0, -A[1]) + A[4] * Math.max(0, A[2])))), 0, 0, 260, 12)[0];
        }
        const to = to1.multiplyScalar(L).applyQuaternion(l.a.up!.d).add(at);
        if (him && !lt) to.y += this.aim;
        const held = g(lt ? 'gl' : 'gr');
        if (held > 0) {
          const p = lt ? 'pl' : 'pr';
          to.lerp(v2.set(k * o(p, 0), o(p, 1) + 0.06, o(p, 2)), held);
        }
        const pole = pole1.copy(l.pole).applyQuaternion(l.a.up!.d);
        if (him && !lt) pole.addScaledVector(v1.set(-o('er', 0), o('er', 1), o('er', 2)).applyQuaternion(l.a.up!.d), 4);
        this.reach('arm' + side, to, pole);
        const h = lt ? 'hl' : 'hr';
        this.turn('hand' + side, o(h, 0) + drags, o(h, 1), o(h, 2));
      }
    if (HUNG_ON[kind] && !him) this.trail(t, turn, walk, clock, o('tip', 0), g('y'));
    if (kind === 'snowman') this.offHead(t, g('off'), head, spin);
    // Legs: feet where they stand, whatever's done over them.
    if (kind === 'yeti' || him)
      for (const [side, k] of SIDES) this.foot('leg' + side, side === 'L' ? 'fl' : 'fr', k, t, run, fract(phase + (side === 'L' ? 0 : 0.5)), him ? 0.085 : 0.1, him ? 0.8 : 0.5, rear, tread?.[side === 'L' ? 'l' : 'r']);
    if (him) this.drape(t, turn, run, g('flare'), clock);
    if (wolf)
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

  /** (Those on springs.) Whatever hangs off it, a while after the rest; its ears; and the light in it. */
  private trail(t: number, turn: number, walk: number, clock: number, tip: number, y: number) {
    const { was: w, own, last } = this;
    const by = (now: number, then: number, k: number) => (w.dt > 0 ? Math.max(-1, Math.min(1, ((now - then) / w.dt) * k)) : 0);
    const [rolled, rose] = [by(tip, last.tip, 0.35), by(y, last.y, 0.5)];
    if (w.dt !== 0) Object.assign(last, { tip, y });
    const heavy = this.kind === 'mammoth';
    const S = this.spring('sway', -w.bend * 1.6 - walk * 0.4 * Math.cos(turn) + 0.05 * Math.sin(clock * 1.7), -w.sink * 1.6 - rose + walk * 0.4 * Math.sin(turn * 2), -w.rush - 0.3 * Math.min(1, Math.max(0, w.pace)) - rolled, heavy ? 46 : 74, heavy ? 3.6 : 5);
    own.uSway.value.set(S[0], S[1], S[2]).clampScalar(-1.1, 1.1);
    if (heavy) {
      // (They fan, slowly; go back against its head as it comes on; and stand right out when it cries.)
      const cry = Math.min(1, Math.max(0, -this.score.of('head', 0, t) * 2.4));
      own.uFlap.value = this.spring('ears', 0.35 * Math.max(0, Math.sin(clock * 1.9)) ** 3 + cry * (0.8 + 0.25 * Math.sin(clock * 9)) - 0.2 * walk + 0.35 * walk * Math.sin(turn * 2 + 0.8), 0, 0, 90, 6)[0];
      if (own.uGhost.value === 0) {
        this.obj.updateMatrixWorld(true);
        TIPS.forEach((v, i) => {
          const to = this.tip.children[0].localToWorld(v1.copy(v).sub(this.joints.head.at).applyQuaternion(this.joints.head.d).add(this.joints.head.p));
          Object.assign(i ? TUSKS.r : TUSKS.l, { x: to.x, y: to.y, z: to.z });
        });
        TUSKS.seen = true;
      }
    }
    if (own.uGhost.value > 0) return;
    const { spirit, wave, force } = shineAt(this.kind, t);
    own.uSpirit.value = spirit;
    own.uWave.value.set(wave, force);
  }
  private last = { tip: 0, y: 0 };

  /** A foot: set down where it stands, or going round with the others by `run`. */
  private foot(limb: string, step: 'fl' | 'fr' | 'bl' | 'br', side: number, t: number, run: number, u: number, high: number, flick: number, rear: number, tread: [number, number] = NOWHERE) {
    const l = this.limbs[limb];
    const f = footfall(u, DOWN[this.kind as 'yeti'], fall);
    const stride = STRIDE[this.kind as 'yeti'];
    const s = this.score;
    const lift = Math.max(0, s.of(step, 1, t));
    // (On its hind legs, its hind feet stay flat to the ground while all the rest of it goes over: undone here.)
    const to = to1.copy(l.c.at);
    to.x += side * s.of(step, 0, t);
    to.y += s.of(step, 1, t) + run * f.up * high + tread[0];
    to.z += s.of(step, 2, t) + run * f.z * stride + tread[1];
    if (rear < 0) {
      const [c, n] = [Math.cos(-rear), Math.sin(-rear)];
      const [y, z] = [to.y - MIDDLE[this.kind], to.z + 0.2];
      to.y = y * c - z * n + MIDDLE[this.kind];
      to.z = y * n + z * c - 0.2;
    }
    this.reach(limb, to, l.pole, Math.max(-0.06, Math.min(0.06, (to.z - l.c.at.z) * 0.2)));
    q1.setFromEuler(e1.set(run * f.up * flick * f.roll + lift * (limb[0] === 'h' ? 2.2 : 1.6) - rear, 0, 0));
    this.set(l.c, q1);
  }

  /** His coat, after him: it hangs, it's flung out behind when he goes and up when he drops, and his knees push it. And where
      his hands are, for what's in them; and his eyes. */
  private drape(t: number, turn: number, run: number, flare: number, clock: number) {
    const { was: w, score: s } = this;
    const going = Math.max(-1, Math.min(1.4, w.pace * 0.55)) + w.rush * 0.8;
    for (const [i, name] of (['coatL', 'coatR', 'tailcoat'] as const).entries()) {
      const side = i === 0 ? 1 : i === 1 ? -1 : 0;
      const C = this.coat[i];
      const knee = i < 2 ? Math.max(0, s.of(i === 0 ? 'fl' : 'fr', 2, t) * 2.2 + s.of(i === 0 ? 'fl' : 'fr', 1, t) * 2.5 + run * 0.32 * side * Math.sin(turn + 0.3)) : 0;
      const lift = Math.max(0, -w.sink) * 1.5 + flare * (0.55 + 0.12 * Math.sin(clock * 5 + i * 2)) + 0.04 * Math.sin(clock * 2.2 + i * 1.7);
      // (+: back.)
      const x = i < 2 ? 0.45 * going + 0.25 * lift - knee : 0.75 * going + 0.8 * lift;
      const y = side * (0.55 * lift + 0.12 * Math.abs(going)) - w.bend * 0.9;
      if (w.dt < 0) C.splice(0, 4, x, y, 0, 0);
      const n = Math.ceil(Math.max(0, w.dt) / 0.012);
      for (let j = 0; j < n; j++) {
        const h = w.dt / n;
        C[2] += ((x - C[0]) * 105 - C[2] * 8.5) * h;
        C[3] += ((y - C[1]) * 95 - C[3] * 8) * h;
        C[0] = Math.max(-0.95, Math.min(1.25, C[0] + C[2] * h));
        C[1] = Math.max(-0.9, Math.min(0.9, C[1] + C[3] * h));
      }
      this.turn(name, C[0], 0, C[1]);
    }
    // (The fur on him goes after his shoulders, and past them.)
    const [c, h] = [this.hung.chest ?? STILL, this.hung.head ?? STILL];
    const S = this.spring('sway', -0.16 * (c[4] + 0.5 * h[4]) + 0.13 * c[5] - w.bend, -1.5 * w.sink + 0.05 * Math.abs(c[4]), -w.rush - 0.16 * c[3] - 0.3 * Math.max(0, Math.min(2, w.pace)), 88, 5.2);
    this.own.uSway.value.set(S[0], S[1], S[2]).clampScalar(-1, 1);
    const J = this.joints;
    this.obj.updateMatrixWorld(true);
    const { l, r } = HIS;
    this.tip.children[0].localToWorld(l.set(0.02, -0.05, 0.02).applyQuaternion(J.handL.d).add(J.handL.p));
    this.tip.children[0].localToWorld(r.set(-0.02, -0.05, 0.02).applyQuaternion(J.handR.d).add(J.handR.p));
    const { look } = this;
    if (!look) return;
    look.at.forEach((v, i) => this.tip.children[0].localToWorld(v.copy(EYES[i]).sub(J.head.at).applyQuaternion(J.head.d).add(J.head.p)));
    look.own.uT.value = clock;
    look.own.uA.value = this.own.uEyes.value;
    look.obj.visible = this.own.uEyes.value > 0.01;
  }
  /** Krampus: how bright his eyes are, how big he is, and how much of him's gone between one place and another; and how far up from where it's
      thrown his right fist has to go, for what it's meant for (his own heights). */
  him(glow: number, size: number, step: number, aim: number) {
    this.aim = aim;
    this.own.uEyes.value = glow * (1 - step);
    this.own.uFlash.value = 0.9 * step;
    if (this.look) this.look.own.uR.value = size;
    this.slip = step;
  }
  private slip = 0;
  private aim = 0;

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

  /** The wolf (and the ghosts of others of its kind): how much of the northern lights is in it; and, if it's but a ghost, how much of that there is (0: it's no ghost). */
  lights(spirit: number, ghost: number) {
    this.own.uSpirit.value = spirit;
    this.own.uGhost.value = ghost;
    const { mat } = this;
    if (mat.blending === THREE.AdditiveBlending !== ghost > 0) {
      mat.blending = ghost > 0 ? THREE.AdditiveBlending : THREE.NormalBlending;
      mat.depthWrite = ghost === 0;
      mat.transparent = ghost > 0 || this.kind === 'snowwolf';
      mat.needsUpdate = true;
    }
    if (this.casts !== (ghost === 0)) {
      this.casts = ghost === 0;
      this.obj.traverse((o) => (o.castShadow = this.casts));
    }
  }
  private casts = true;

  dispose() {
    this.mat.dispose();
    this.look?.obj.geometry.dispose();
    this.look?.obj.material.dispose();
  }
}
const ease = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const SIDES = [['L', 1], ['R', -1]] as const;
const to1 = new THREE.Vector3();
/** Where a shoulder's gone, from where it is at rest. */
const shrug = new THREE.Vector3();
const pole1 = new THREE.Vector3();
const NOWHERE: [number, number] = [0, 0];
const STILL = [0, 0, 0, 0, 0, 0];

/** The wolf shaking the snow off its back: it starts at its nose, and gets to the rest of it `late`. */
function shaking(t: number, late = 0): number {
  const k = (t - WOLF.shake - late) / 0.72;
  return k <= 0 || k >= 1 ? 0 : Math.sin(k * TAU * 4.5) * Math.sin(Math.PI * k);
}
