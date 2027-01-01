/* A figure that does as it's told and no more: enough of a Character (characters.ts) for an army to be drilled from. Whatever it's asked
   for it goes through a bone at a time, by the clock, so there's no doubt where it ought to be. */
import type * as THREE from 'three';
import type { Character } from '../characters';
import { type GaitName, GAITS, isGait } from '../gait';

/** Seconds to each thing it does that isn't a way of going. */
export const TAKES = 2;
export const COVERS = (g: GaitName) => ({ Walking_A: 1.2, Jogging: 3, Running_A: 5.5 })[g as string] ?? 2.5;

export function puppet({ root, bones }: { root: THREE.Object3D; bones: THREE.Object3D[] }) {
  let [clip, u] = ['Idle', 0];
  const pose = () => {
    const a = Math.sin(u * Math.PI * 2);
    bones[1].rotation.set(0.6 * a, 0.2, clip.length * 0.05);
    bones[2].rotation.z = 0.5 * Math.cos(u * Math.PI * 2);
  };
  const start = (c: string) => ([clip, u] = [c, 0]);
  const ch = {
    root,
    animated: true,
    reach: 1,
    stance: null,
    dash: null,
    raised: 0,
    far: false,
    covers: COVERS,
    where: () => ({ clip, u }),
    take: (c: string, at: number) => void ([clip, u] = [c, at]),
    locomote: () => {},
    whole: start,
    gesture: start,
    cut: start,
    strike: (c: string) => (start(c), 1.2),
    jolt: () => {},
    release: () => {},
    update(dt: number) {
      u += dt / (isGait(clip) ? GAITS[clip].time : TAKES);
      if (u > 1) u -= Math.floor(u);
      pose();
    },
  };
  return ch as unknown as Character;
}
