import { describe, expect, it } from '@jest/globals';
import { birdPose, leapAt, PB, R, saddle, wayAt } from '../phoenixway';

// Pyre Beast's leap: the caster goes over the phoenix and comes down behind its neck, never through it.
describe('the leap on to the phoenix', () => {
  const landing = (from: number, side: number) => {
    const w = wayAt(PB.aboard, from, 0, side);
    const s = saddle(PB.aboard, 0, w.climb, w.lean, R);
    return { d: w.d + s.z, y: w.h + s.y };
  };

  it.each([[-3, 1], [-13, 1], [-13, -1], [-22, -1]])('clears its head and neck (from %d, side %d)', (from, side) => {
    const down = landing(from, side);
    for (let t = PB.leap; t < PB.aboard; t += 1 / 60) {
      const w = wayAt(t, from, 0, side);
      const j = leapAt(t, down.y);
      const ahead = from + (down.d - from) * j.along - w.d; // (the caster, on from its middle)
      // Its beak, head down, is 6.8 on from its middle; the top of its head, so, is 1.1 over it at most as it comes to them (measured off the model).
      if (ahead > 7.3 || ahead < -1) continue;
      expect(birdPose(0, t).crane).toBeLessThan(0.35);
      expect(j.high).toBeGreaterThan(w.h + 1.1);
    }
  });

  it('comes down where the ride begins', () => {
    const down = landing(-13, 1);
    expect(leapAt(PB.leap, down.y)).toEqual({ along: 0, high: 0 });
    expect(leapAt(PB.aboard, down.y).along).toBeCloseTo(1, 6);
    expect(leapAt(PB.aboard, down.y).high).toBeCloseTo(down.y, 6);
  });
});
