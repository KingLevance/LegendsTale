import { describe, expect, it } from '@jest/globals';
import { Footing, type Mood, type Want } from '../plant';

const STOOD: Mood = { going: false, quick: false, off: false };
const DT = 1 / 60;
const LEG = 0.5;
const feet = (x = 0, yaw = 0): Want[] => [-1, 1].map((s) => ({ x: x + s * 0.08 * Math.cos(yaw), z: -s * 0.08 * Math.sin(yaw), yaw, down: true, high: 0 }));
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

  it('come down where they were hanging as he lands, and not where he’d have them stood', () => {
    const it0 = new Footing();
    const hung = feet().map((w, i) => ({ ...w, z: i ? 0.2 : -0.1, down: false, high: 0.2 }));
    for (let i = 0; i < 10; i++) it0.update(DT, 0, 0, LEG, hung, { ...STOOD, off: true });
    it0.update(DT, 0, 0, LEG, feet(), STOOD);
    expect([0, 1].map((k) => at(it0, feet(), k)[1])).toEqual([expect.closeTo(-0.1, 2), expect.closeTo(0.2, 2)]);
  });

  it('don’t both hang in the air when he pulls up, nor go along the ground when he has', () => {
    // (At a run, with neither of them down: one ahead of him and one behind.)
    const it0 = new Footing();
    let [x, v] = [0, 6];
    const flying = (at: number): Want[] => feet(at).map((w, i) => ({ ...w, x: w.x + (i ? 0.15 : -0.25), down: false, high: i ? 0.1 : 0.25 }));
    for (let i = 0; i < 20; i++) it0.update(DT, (x += v * DT), 0, LEG, flying(x), { ...STOOD, going: true, runs: true });
    let [up, slid, still] = [0, 0, 0];
    let was: number[][] = [];
    for (let i = 0; i < 50; i++) {
      v = v < 0.3 ? 0 : v * 0.7;
      x += v * DT;
      const going = v > 0;
      // (The one pose gives way to the other over a tenth of a second and a bit.)
      if (!going) still++;
      const k = Math.max(0, 1 - still / 9);
      const w = feet(x).map((f, j) => ({ ...f, x: f.x + (flying(x)[j].x - f.x) * k, high: flying(x)[j].high * k, down: flying(x)[j].high * k < 0.03 }));
      it0.update(DT, x, 0, LEG, w, { ...STOOD, going, runs: going });
      const high = it0.feet.map((f, k) => w[k].high * (1 - f.sits) + f.lift);
      if (Math.min(...high) > 0.03) up++;
      const now = [0, 1].map((k) => at(it0, w, k));
      if (!v) now.forEach((p, k) => (slid += high[k] >= 0.03 ? 0 : Math.hypot(p[0] - was[k][0], p[1] - was[k][1])));
      was = now;
    }
    expect(up * DT).toBeLessThan(0.15);
    expect(slid / LEG).toBeLessThan(0.06);
    expect(it0.feet.every((f, k) => Math.abs(at(it0, feet(x), k)[0] - feet(x)[k].x) < 0.05 * LEG && f.lift === 0)).toBe(true);
  });

  // (In a cinematic he's slid thirty yards in a second, or spun round four times: his feet used to go like a sewing machine's.)
  it('are under him, both, if a script has him facing the other way from one frame to the next', () => {
    const it0 = new Footing();
    for (let i = 0; i < 30; i++) it0.update(DT, 0, 0, LEG, feet(), { ...STOOD, quick: true, faces: 0 });
    for (let i = 0; i < 6; i++) {
      it0.update(DT, 0, 0, LEG, feet(0, Math.PI), { ...STOOD, quick: true, faces: Math.PI });
      for (const f of it0.feet) expect(Math.abs(f.yaw) + Math.hypot(f.x, f.z)).toBeLessThan(1e-6);
    }
  });

  it('don’t step after him when he’s thrown about: slid along, or spun on the spot', () => {
    for (const [by, turn] of [[25, 0], [0, 26]]) {
      const it0 = new Footing();
      it0.update(DT, 0, 0, LEG, feet(), { ...STOOD, faces: 0 });
      let steps = 0;
      let high = 0;
      for (let i = 1; i <= 40; i++) {
        const [x, faces] = [by * DT * i, turn * DT * i];
        it0.update(DT, x, 0, LEG, feet(x, Math.atan2(Math.sin(faces), Math.cos(faces))), { ...STOOD, quick: true, faces });
        const now = Math.max(...it0.feet.map((f) => f.lift));
        if (i > 14 && now > 0.02 && high <= 0.02) steps++;
        high = now;
      }
      expect(steps).toBe(0);
    }
  });

  it('are never left dragging behind somebody who goes on at the one pace, having been put down there', () => {
    const it0 = new Footing();
    const WALKS: Mood = { going: true, quick: false, off: false };
    // (As a walk has them: down and going back under her, then up and forward; the one half a stride from the other.)
    const walk = (z: number, t: number): Want[] =>
      [0, 0.5].map((half, i) => {
        const u = (((t + half) % 1) + 1) % 1;
        const down = u < 0.6;
        return { x: i ? 0.08 : -0.08, z: z + (down ? 0.3 - u : -0.3 + ((u - 0.6) / 0.4) * 0.6), yaw: 0, down, high: down ? 0 : 0.2 };
      });
    let z = 0;
    let t = 0;
    const on = () => {
      z += 1.4 * DT;
      t += 1.4 * DT;
      const w = walk(z, t);
      it0.update(DT, 0, z, LEG, w, WALKS);
      return w;
    };
    for (let i = 0; i < 90; i++) on();
    z += 30;
    for (let i = 0; i < 60; i++) on();
    for (let i = 0; i < 180; i++) {
      const w = on();
      for (const k of [0, 1]) expect(at(it0, w, k)[1] - z).toBeGreaterThan(-0.42);
    }
  });
});
