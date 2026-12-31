import { describe, expect, it } from '@jest/globals';
import * as THREE from 'three';
import { evened, evenly, Handover } from '../handover';

const X = new THREE.Vector3(1, 0, 0);
const about = (a: number) => new THREE.Quaternion().setFromAxisAngle(X, a);
const clip = (name: string, bone: string, times: number[], angles: number[]) => new THREE.AnimationClip(name, times[times.length - 1], [new THREE.QuaternionKeyframeTrack(`${bone}.quaternion`, times, angles.flatMap((a) => about(a).toArray()))]);

describe('one blow on top of another', () => {
  it('is gone over to by the one way about, with no jump in it, though the two are all but opposite', () => {
    // (An arm held back; and one that starts just this side of opposite to it, and swings through to the other.)
    const arm = new THREE.Bone();
    const over = new Handover([arm], undefined);
    arm.quaternion.copy(about(0));
    over.ask(0.3);
    const was = arm.quaternion.clone();
    let most = 0;
    for (let i = 1; i <= 24; i++) {
      over.before();
      arm.quaternion.copy(about(Math.PI * (0.9 + 0.02 * i)));
      over.after(1 / 60);
      most = Math.max(most, arm.quaternion.angleTo(was));
      was.copy(arm.quaternion);
    }
    expect(most).toBeLessThan(0.75);
    expect(arm.quaternion.angleTo(about(Math.PI * 1.38))).toBeLessThan(1e-6);
  });

  it('puts back what the clips had, for whichever of them they’ve no call to set again', () => {
    const arm = new THREE.Bone();
    const over = new Handover([arm], undefined);
    arm.quaternion.copy(about(1));
    over.ask(0.3);
    over.before();
    arm.quaternion.copy(about(0));
    // (Held still by its clip from then on: nobody writes to it.)
    for (let i = 0; i < 30; i++) {
      if (i) over.before();
      over.after(1 / 60);
    }
    expect(arm.quaternion.angleTo(about(0))).toBeLessThan(1e-6);
  });

  it('with little time for it, goes as far in one frame as in the next', () => {
    // (Drawn back slowly, struck in a twentieth of it, and followed through; and turned right round on his root meanwhile.)
    const top = clip('blow', 'upperarmr', [0, 0.5, 0.55, 1.1], [0, 0.4, 2.4, 2.8]);
    const rest = clip('blow', 'root', [0, 0.5, 0.55, 1.1], [0, 0, 1, 1]);
    const way = evenly(top, rest);
    const read = [top, rest].map((c) => new THREE.QuaternionLinearInterpolant(c.tracks[0].times, c.tracks[0].values, 4, new Float32Array(4)));
    const at = (t: number) => read.map((r) => new THREE.Quaternion().fromArray(r.evaluate(t) as Float32Array));
    const furthest = (time: (u: number) => number) => {
      let most = 0;
      for (let i = 1; i <= 12; i++) most = Math.max(most, at(time((i - 1) / 12)).reduce((n, q, k) => n + q.angleTo(at(time(i / 12))[k]), 0));
      return most;
    };
    expect(furthest((u) => u * 1.1)).toBeGreaterThan(1.5);
    expect(furthest((u) => evened(way, u) * 1.1)).toBeLessThan(0.6);
    expect(evened(way, 0)).toBe(0);
    expect(evened(way, 1)).toBe(1);
  });
});
