/* Gaits made in code, for the ways of going there's no good clip for. The clips that came with the figures have a stroll and
   a sprint and nothing between (a man closing in on you was sprinting in slow motion), and their walk backward covers a
   third of the ground it's made to: everybody backing off slid. Here a stride's made from the ground up: each foot is set
   down, stays where it is while the body goes over it, and is picked up and carried through to the next. As the arms are
   (see armswing.ts), it's worked out once for each model as it's got ready and written into clips: however many are going,
   there's nothing left to work out while the game runs. */
import * as THREE from 'three';
import { type Leg, legLift } from './rig';
import { Poser } from './poser';
import { REST, type Stance } from './stance';

export interface Gait {
  /** Seconds a stride (both feet), played as made. */
  time: number;
  /** How much of it each foot's on the ground; how far ahead of the hips it comes down, and behind them it leaves (leg's lengths). */
  duty: number;
  ahead: number;
  behind: number;
  /** How high a foot's picked up; how far apart they go; how far its heel comes up as it pushes off, and how it's held as it comes down. */
  lift: number;
  apart: number;
  push: number;
  land: number;
  /** The hips: how low, how much lower as the weight's taken, and how far they turn with the leading leg. */
  drop: number;
  bob: number;
  hip: number;
}
export type GaitName = 'Jogging' | 'Backpedal';
export const GAITS: Record<GaitName, Gait> = {
  // Weight forward, each foot well down: how anybody covers a few yards with something in their hands.
  Jogging: { time: 0.62, duty: 0.36, ahead: 0.42, behind: -0.68, lift: 0.34, apart: 0.16, push: 0.95, land: -0.12, drop: 0.12, bob: 0.05, hip: 0.14 },
  // Up on the balls of the feet, knees bent, reaching back for the ground.
  Backpedal: { time: 0.52, duty: 0.4, ahead: -0.52, behind: 0.34, lift: 0.22, apart: 0.24, push: 0.12, land: 0.6, drop: 0.14, bob: 0.03, hip: 0.1 },
};

const smooth = (k: number) => k * k * (3 - 2 * k);
/** Where one foot is, `u` of the way through its stride (0: it comes down): along the ground, up off it, and how it's bent. */
export function footAt(g: Gait, u: number): [along: number, up: number, bend: number] {
  u -= Math.floor(u);
  if (u < g.duty) {
    // On the ground: it goes back under him just as fast as he's going on. The heel comes up toward the end of that.
    const k = u / g.duty;
    const bend = g.land * (1 - smooth(Math.min(1, k / 0.25))) + g.push * smooth(Math.max(0, (k - 0.55) / 0.45));
    return [g.ahead + (g.behind - g.ahead) * k, 0, bend];
  }
  // Through the air: leaving as it was going, and coming down as the ground's going (so it neither drags nor stamps).
  const s = (u - g.duty) / (1 - g.duty);
  const run = ((g.behind - g.ahead) * (1 - g.duty)) / g.duty;
  const [s2, s3] = [s * s, s * s * s];
  const along = (2 * s3 - 3 * s2 + 1) * g.behind + (s3 - 2 * s2 + s) * run + (3 * s2 - 2 * s3) * g.ahead + (s3 - s2) * run;
  // (Up quickly behind him, the heel first; and the toes up as it reaches.)
  const up = g.lift * Math.sin(Math.PI * Math.pow(s, 0.85));
  return [along, up, g.push * (1 - smooth(Math.min(1, s / 0.6))) + g.land * smooth(Math.max(0, (s - 0.5) / 0.5))];
}

/** The legs and hips of a gait, `a` through the stride (radians; 0: the left foot comes down). */
export function striding(g: Gait, a: number): Stance {
  const u = a / (Math.PI * 2);
  const [lz, ly, lb] = footAt(g, u);
  const [rz, ry, rb] = footAt(g, u + 0.5);
  // (The hips are lowest as each foot takes the weight, half-way through its time on the ground.)
  const low = Math.cos(4 * Math.PI * (u - g.duty * 0.45));
  const lead = Math.cos(a - Math.PI * g.duty * 0.3) * Math.sign(g.ahead - g.behind);
  return {
    ...REST,
    drop: g.drop + g.bob * low,
    hip: -g.hip * lead,
    lf: [g.apart, ly, lz],
    rf: [-g.apart, ry, rz],
    lb,
    rb,
    rs: 1,
    ls: 1,
  };
}

/** How fast a leg this long goes over the ground in it, played as made. */
export const groundOf = (g: Gait, leg: number) => (Math.abs(g.ahead - g.behind) * leg) / (g.duty * g.time);

const FRAMES = 20;
const BONES = ['hips', 'upperlegl', 'lowerlegl', 'footl', 'upperlegr', 'lowerlegr', 'footr'];
/** Make these gaits' clips for this figure, in their two halves. (The upper half's the run's: the arms are put to it after,
    with the run's own.) `legs`: where its longer legs have been moved (see rig.ts), so the hips are given as the clips give them. */
export function makeGaits(scene: THREE.Object3D, upper: Map<string, THREE.AnimationClip>, lower: Map<string, THREE.AnimationClip>, moved: Map<string, THREE.Vector3>) {
  const bones = BONES.map((n) => scene.getObjectByName(n));
  const [stand, run, idle] = [lower.get('Idle'), upper.get('Running_A'), upper.get('Idle')];
  if (bones.some((o) => !o) || !stand || !run || !idle) return;
  const was: { o: THREE.Object3D; p: THREE.Vector3; q: THREE.Quaternion }[] = [];
  scene.traverse((o) => was.push({ o, p: o.position.clone(), q: o.quaternion.clone() }));
  const hips = bones[0]!;
  const NONE = new THREE.Vector3();
  const legs = [0, 1].map((s) => ({ bones: bones.slice(1 + s * 3, 4 + s * 3), moved: BONES.slice(1 + s * 3, 4 + s * 3).map((n) => moved.get(n) ?? NONE) })) as unknown as Leg[];
  const mixer = new THREE.AnimationMixer(scene);
  mixer.clipAction(stand).play();
  mixer.setTime(0);
  // (Stood at its full height, as it'll be drawn: the clips set the hips for shorter legs.)
  hips.position.y += moved.size ? legLift(hips, legs) : 0;
  const poser = new Poser(scene, scene);
  for (const [name, g] of Object.entries(GAITS)) {
    const values = BONES.map(() => [] as number[]);
    const place: number[] = [];
    const times: number[] = [];
    for (let i = 0; i <= FRAMES; i++) {
      times.push((i / FRAMES) * g.time);
      poser.apply(striding(g, ((i % FRAMES) / FRAMES) * Math.PI * 2));
      bones.forEach((o, j) => {
        const q = o!.quaternion;
        const n = values[j].length;
        const turned = n && values[j][n - 4] * q.x + values[j][n - 3] * q.y + values[j][n - 2] * q.z + values[j][n - 1] * q.w < 0 ? -1 : 1;
        values[j].push(q.x * turned, q.y * turned, q.z * turned, q.w * turned);
      });
      place.push(hips.position.x, hips.position.y - (moved.size ? legLift(hips, legs) : 0), hips.position.z);
      poser.undo();
    }
    lower.set(name, new THREE.AnimationClip(`${name}#low`, g.time, [new THREE.VectorKeyframeTrack('hips.position', times, place), ...BONES.map((b, j) => new THREE.QuaternionKeyframeTrack(`${b}.quaternion`, times, values[j]))]));
    // (Backward it's a man on his guard, not one running.)
    const top = name === 'Backpedal' ? idle : run;
    const k = g.time / top.duration;
    upper.set(name, new THREE.AnimationClip(`${name}#up`, g.time, top.tracks.map((t) => {
      const c = t.clone();
      for (let i = 0; i < c.times.length; i++) c.times[i] *= k;
      return c;
    })));
  }
  mixer.stopAllAction();
  mixer.uncacheRoot(scene);
  for (const { o, p, q } of was) {
    o.position.copy(p);
    o.quaternion.copy(q);
  }
  scene.updateMatrixWorld(true);
}
