/* Going down and getting up: all of a piece, onto the ground and not through it, and on his feet at the end. */
import { describe, expect, it } from '@jest/globals';
import { falling, type Fallen, LANDS, rising, type FallWay } from '../falls';

const WAYS: FallWay[] = ['back', 'crumple', 'spun'];
const kept = (f: Fallen) => ({ ...f, stance: { ...f.stance, r: [...f.stance.r], l: [...f.stance.l] } });
const jump = (p: ReturnType<typeof kept>, q: ReturnType<typeof kept>) => ({
  over: Math.abs(p.tilt - q.tilt),
  about: Math.abs(p.turn - q.turn),
  moved: Math.hypot(p.up - q.up, p.along - q.along),
  hand: Math.max(...p.stance.r.map((n, i) => Math.abs(n - q.stance.r[i])), ...p.stance.l.map((n, i) => Math.abs(n - q.stance.l[i]))),
});

describe('falls', () => {
  for (const way of WAYS)
    it(`${way}: goes over without a jump in it, and ends flat on the ground`, () => {
      let was = kept(falling(way, 0));
      // (He starts as he stood: upright, where he was, and as the clips have him.)
      expect(Math.abs(was.tilt) + Math.abs(was.up) + Math.abs(was.along)).toBeLessThan(1e-6);
      expect(was.stance.walk).toBe(1);
      for (let t = 1 / 240; t < 1.5; t += 1 / 240) {
        const now = kept(falling(way, t));
        const d = jump(was, now);
        expect(d.over).toBeLessThan(0.12);
        expect(d.about).toBeLessThan(0.12);
        expect(d.moved).toBeLessThan(0.05);
        expect(d.hand).toBeLessThan(0.12);
        expect(now.up).toBeGreaterThanOrEqual(-1e-6);
        was = now;
      }
      expect(Math.abs(was.tilt)).toBeCloseTo(Math.PI / 2, 2);
      expect(LANDS[way]).toBeLessThan(0.6);
    });

  it('gets up from just how he lay, without a jump, and ends on his feet as the clips have him', () => {
    let was = kept(falling('back', 1.4));
    for (let k = 0; k <= 1; k += 1 / 150) {
      const now = kept(rising(k));
      const d = jump(was, now);
      expect(d.over).toBeLessThan(0.12);
      expect(d.moved).toBeLessThan(0.05);
      expect(d.hand).toBeLessThan(0.12);
      was = now;
    }
    was = kept(rising(1));
    expect(Math.abs(was.tilt) + Math.abs(was.up) + Math.abs(was.along)).toBeLessThan(1e-6);
    expect(was.stance.walk).toBeCloseTo(1, 5);
  });
});
