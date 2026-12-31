/* The arms of a walk and a run. The clips they come with move the legs well, but run with both hands held out at the
   sides, hardly moving. So the arms are made here, once for each model, the first time any of them's wanted: the figure is stood through
   the clip, its arms swung against its legs (left foot forward, right hand forward), and where that puts the bones is
   written back into the clip. Nothing's left to work out while the game runs, however many are running. */
import * as THREE from 'three';
import { Poser } from './poser';
import { FROM_HIPS, FROM_WAIST, REST, type Stance, type Three, UPHEAD } from './stance';

/** Where a hand is from its shoulder (arm's lengths; x: out to its own side) at the back of the swing, by the hip, and
 *  at the front; and how far the shoulders turn with it. */
interface Swing {
  back: Three;
  mid: Three;
  front: Three;
  twist: number;
  /** How much of a run's lean there is in it (see `FORWARD` in stance.ts). */
  leans?: number;
  /** Which way his chest's to be, and his head, round to the left of whatever he's watching (radians): the rest of him's a long way
      round from it, and it's as far as a back goes to bring them to it. */
  faces?: [number, number];
}
const SWINGS: Record<string, Swing> = {
  Walking_A: { back: [0.26, -0.86, -0.36], mid: [0.25, -0.95, 0.04], front: [0.15, -0.82, 0.44], twist: 0.09 },
  Jogging: { back: [0.32, -0.62, -0.4], mid: [0.27, -0.78, 0.1], front: [0.2, -0.52, 0.54], twist: 0.15, leans: 0.6 },
  // (Elbows bent to a right angle, near enough: fists from the hip to the chest, and never up in front of the face.)
  Running_A: { back: [0.34, -0.5, -0.44], mid: [0.28, -0.7, 0.14], front: [0.2, -0.38, 0.62], twist: 0.19, leans: 1 },
  // (Aside, or backing off: up off the hips and a little in front of him, and not swung so much as carried.)
  Running_Strafe_Left: { back: [0.34, -0.7, 0.02], mid: [0.33, -0.7, 0.2], front: [0.29, -0.62, 0.38], twist: 0.07, faces: [0.42, 0.14] },
  Running_Strafe_Right: { back: [0.34, -0.7, 0.02], mid: [0.33, -0.7, 0.2], front: [0.29, -0.62, 0.38], twist: 0.07, faces: [-0.42, -0.14] },
  Left_Run: { back: [0.32, -0.62, -0.12], mid: [0.3, -0.68, 0.18], front: [0.24, -0.5, 0.5], twist: 0.1, faces: [0.42, 0.14] },
  Right_Run: { back: [0.32, -0.62, -0.12], mid: [0.3, -0.68, 0.18], front: [0.24, -0.5, 0.5], twist: 0.1, faces: [-0.42, -0.14] },
  Back_Run: { back: [0.34, -0.66, -0.2], mid: [0.32, -0.68, 0.14], front: [0.26, -0.54, 0.42], twist: 0.08 },
  Backpedal: { back: [0.32, -0.76, -0.12], mid: [0.3, -0.78, 0.12], front: [0.26, -0.7, 0.34], twist: 0.06 },
};
/** Those that go the way he faces. */
const AHEAD = new Set(['Walking_A', 'Jogging', 'Running_A']);
/** Standing: the clip's arms were held out round a barrel of a body with hardly an arm's length to it, and on anybody else they
 *  stick out from the sides like a scarecrow's. They hang, a little bent and a little to the front, with a breath in them. */
const AT_EASE: Swing = { back: [0.19, -0.935, 0.07], mid: [0.2, -0.925, 0.11], front: [0.215, -0.91, 0.15], twist: 0 };
/** Off the ground: out for balance, and bent, rather than straight out from the shoulder like a signpost's. */
const ALOFT: Swing = { back: [0.62, -0.52, 0.1], mid: [0.64, -0.48, 0.14], front: [0.66, -0.44, 0.18], twist: 0 };
const STILL: Record<string, Swing> = { Idle: AT_EASE, Jump_Idle: ALOFT };
/** How much of it the right does (there's something in it, as a rule). */
const RIGHT = 0.85;
const FRAMES = 16;
/** Where in each of these clips the left foot's furthest forward (radians, of a whole turn a stride). It's the same for
 *  every figure, near enough: they have the clips in common. */
export const STRIDE: Record<string, number> = {};
const BONES = ['spine', 'chest', 'upperarml', 'lowerarml', 'upperarmr', 'lowerarmr', 'head'];

/** The hand's place, `f` from the back of the swing (-1) to the front (1), dipping past the hip. */
export function handAt(s: Swing, f: number, side: number): Three {
  const [b, m, n] = [(f * (f - 1)) / 2, 1 - f * f, (f * (f + 1)) / 2];
  const v = [0, 1, 2].map((i) => b * s.back[i] + m * s.mid[i] + n * s.front[i]);
  return [v[0] * side, v[1], v[2]];
}

/** Whether this clip's one that has arms put to it. */
export const swings = (name: string) => name in SWINGS || name in STILL;
/** ...and it, in its two halves, with arms put to it as this figure has them. (It's left standing as it was. Null: it hasn't got arms, or
    feet.) */
export function swingArms(scene: THREE.Object3D, name: string, up: THREE.AnimationClip, low: THREE.AnimationClip): THREE.AnimationClip | null {
  const feet = ['footl', 'footr'].map((n) => scene.getObjectByName(n));
  const bones = BONES.map((n) => scene.getObjectByName(n));
  if (feet.some((o) => !o) || bones.some((o) => !o)) return null;
  const was: { o: THREE.Object3D; p: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3 }[] = [];
  scene.traverse((o) => was.push({ o, p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() }));
  const v = new THREE.Vector3();
  const [chest, head] = ['chest', 'head'].map((n) => scene.getObjectByName(n));
  /** Which way one of them's facing. */
  const faced = (o?: THREE.Object3D) => (o ? Math.atan2(v.setFromMatrixColumn(o.matrixWorld, 2).x, v.z) : 0);
  const still = name in STILL;
  const swing = SWINGS[name] ?? STILL[name];
  const mixer = new THREE.AnimationMixer(scene);
  mixer.clipAction(up).play();
  mixer.clipAction(low).play();
  const long = up.duration;
  // Which foot's in front, through the stride: evened out to one smooth swing.
  let [sin, cos] = [0, 0];
  for (let i = 0; i < FRAMES; i++) {
    mixer.setTime((i / FRAMES) * long);
    scene.updateMatrixWorld(true);
    const [l, r] = feet.map((o) => v.setFromMatrixPosition(o!.matrixWorld).z);
    const a = (i / FRAMES) * Math.PI * 2;
    sin += (l - r) * Math.sin(a);
    cos += (l - r) * Math.cos(a);
  }
  const size = Math.hypot(sin, cos) || 1;
  if (AHEAD.has(name)) STRIDE[name] ??= Math.atan2(sin, cos);
  const poser = new Poser(scene, scene);
  const values = BONES.map(() => [] as number[]);
  const times: number[] = [];
  for (let i = 0; i <= FRAMES; i++) {
    const a = ((i % FRAMES) / FRAMES) * Math.PI * 2;
    const f = still ? Math.sin(a) : (sin * Math.sin(a) + cos * Math.cos(a)) / size;
    times.push((i / FRAMES) * long);
    mixer.setTime(((i % FRAMES) / FRAMES) * long);
    const stance: Stance = { ...REST, drop: 0, walk: 1, pump: 1, twist: swing.twist * f, look: -swing.twist * f, lean: FROM_WAIST * (swing.leans ?? 0), nod: -UPHEAD * (FROM_HIPS + FROM_WAIST) * (swing.leans ?? 0), r: handAt(swing, f * RIGHT, -1), l: handAt(swing, still ? f : -f, 1) };
    if (swing.faces) {
      scene.updateMatrixWorld(true);
      stance.twist += swing.faces[0] - faced(chest);
      stance.look = swing.faces[1] - faced(head) - stance.twist;
    }
    poser.apply(stance);
    bones.forEach((o, j) => {
      // (The short way round from the last: else it'd spin between them.)
      const q = o!.quaternion;
      const n = values[j].length;
      const turned = n && values[j][n - 4] * q.x + values[j][n - 3] * q.y + values[j][n - 2] * q.z + values[j][n - 1] * q.w < 0 ? -1 : 1;
      values[j].push(q.x * turned, q.y * turned, q.z * turned, q.w * turned);
    });
    poser.undo();
  }
  mixer.stopAllAction();
  mixer.uncacheRoot(scene);
  const names = new Set(BONES.map((b) => `${b}.quaternion`));
  const out = new THREE.AnimationClip(up.name, long, [...up.tracks.filter((t) => !names.has(t.name)), ...BONES.map((b, j) => new THREE.QuaternionKeyframeTrack(`${b}.quaternion`, times, values[j]))]);
  for (const { o, p, q, s } of was) {
    o.position.copy(p);
    o.quaternion.copy(q);
    o.scale.copy(s);
  }
  scene.updateMatrixWorld(true);
  return out;
}
