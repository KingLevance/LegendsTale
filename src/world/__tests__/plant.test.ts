import { describe, expect, it } from '@jest/globals';
import { Footing, type Mood, type Want } from '../plant';

const STOOD: Mood = { going: false, quick: false, off: false };
const DT = 1 / 60;
const LEG = 0.5;
const feet = (x = 0, yaw = 0): Want[] => [-1, 1].map((s) => ({ x: x + s * 0.08 * Math.cos(yaw), z: -s * 0.08 * Math.sin(yaw), yaw, down: true }));
/** Where a foot is: where it's wanted, and how far off that it is. */
const at = (it: Footing, w: Want[], i: number) => [w[i].x + it.feet[i].x, w[i].z + it.feet[i].z];

describe('feet with weight on them', () => {
  it('stay where they were put, whatever the pose does over them', () => {
    const it0 = new Footing();
    it0.update(DT, 0, 0, LEG, feet(), STOOD);
    for (let i = 1; i < 60; i++) {
      // (Breathing, and shifting about a little.)
      const w = feet(0.01 * Math.sin(i / 6));
      it0.update(DT, 0, 0, LEG, w, STOOD);
      expect(at(it0, w, 0)[0]).toBeCloseTo(-0.08, 6);
      expect(at(it0, w, 1)[0]).toBeCloseTo(0.08, 6);
    }
  });

  it('go one at a time to where they’re wanted, and never along the ground', () => {
    const it0 = new Footing();
    it0.update(DT, 0, 0, LEG, feet(), STOOD);
    let was = [0, 1].map((k) => at(it0, feet(), k));
    let up = [0, 0];
    const w = feet(0.09, 0.5);
    let done = 0;
    for (let i = 1; i < 60; i++) {
      it0.update(DT, 0, 0, LEG, w, STOOD);
      const now = [0, 1].map((k) => at(it0, w, k));
      now.forEach((p, k) => {
        if (Math.hypot(p[0] - was[k][0], p[1] - was[k][1]) > 1e-6) [expect(Math.max(it0.feet[k].lift, up[k])).toBeGreaterThan(0), (done = i)];
      });
      // (He's never got both of them up at once: he isn't going anywhere.)
      if (it0.feet.every((f) => f.lift > 0.01)) expect(Math.min(...it0.feet.map((f) => f.lift))).toBeLessThan(0.07);
      was = now;
      up = it0.feet.map((f) => f.lift);
    }
    it0.feet.forEach((f) => expect(Math.hypot(f.x, f.z) + Math.abs(f.yaw)).toBeLessThan(1e-6));
    expect(done * DT).toBeLessThan(0.45);
  });

  it('are got right as he stops, and left alone after', () => {
    const it0 = new Footing();
    let x = 0;
    for (let i = 0; i < 30; i++) it0.update(DT, (x += 3 * DT), 0, LEG, feet(x), { ...STOOD, going: true });
    // (A little out, as he stops: he sees to it. The same again when he's been stood there a while: he doesn't.)
    const moved = (w: Want[], n: number) => {
      let up = 0;
      for (let i = 0; i < n; i++) {
        it0.update(DT, x, 0, LEG, w, STOOD);
        up = Math.max(up, ...it0.feet.map((f) => f.lift));
      }
      return up;
    };
    expect(moved(feet(x + 0.045), 40)).toBeGreaterThan(0.02);
    expect(moved(feet(x + 0.045 + 0.05), 60)).toBe(0);
  });

  it('come down with him wherever he lands, and don’t go back for where they were', () => {
    const it0 = new Footing();
    it0.update(DT, 0, 0, LEG, feet(), STOOD);
    for (let i = 0; i < 20; i++) it0.update(DT, i * 0.1, 0, LEG, feet(i * 0.1), { ...STOOD, off: true });
    expect(it0.own).toBe(0);
    let own = 0;
    for (let i = 0; i < 12; i++) {
      it0.update(DT, 1.9, 0, LEG, feet(1.9), STOOD);
      // (His own again by degrees: in one go, both legs changed between one frame and the next.)
      expect(it0.own - own).toBeLessThan(0.2);
      own = it0.own;
      it0.feet.forEach((f) => expect(Math.hypot(f.x, f.z)).toBeLessThan(1e-9));
    }
    expect(own).toBe(1);
  });
});
