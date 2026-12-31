/* Every blow and cast that's made in code (see cuts.ts, swings.ts, casts.ts): no jumps, and a cut with a sword starts behind one shoulder and ends behind the other. */
import { describe, expect, it } from '@jest/globals';
import { HAIR, HAIR_COLORS, HAIRED, OUTFITS } from '../../engine/content';
import { RISING } from '../../engine/story';
import { CUTS, cutAt, type CutName, roundAt } from '../cuts';
import type { Three } from '../stance';

const names = Object.keys(CUTS) as CutName[];
const end = (n: CutName) => CUTS[n].line[CUTS[n].line.length - 1][0];
const dot = (a: Three, b: Three) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const apart = (a: Three, b: Three) => Math.acos(Math.min(1, Math.max(-1, dot(a, b))));

describe('a cut with a sword', () => {
  it('goes on from place to place without a jump, the blade always pointed somewhere', () => {
    for (const n of names)
      for (let t = 0; t < end(n) + 0.2; t += 1 / 240) {
        const [a, b] = [cutAt(CUTS[n], t), cutAt(CUTS[n], t + 1 / 240)];
        // (With nothing in the hand to point, or the clip's arms doing it, there's no way it points: all through it, or not at all.)
        const points = CUTS[n].line.some(([, p]) => p.rt);
        expect(Math.hypot(...a.rt)).toBeCloseTo(points ? 1 : 0, 5);
        if (points) expect([n, apart(a.rt, b.rt) < 0.5]).toEqual([n, true]);
        // (It was a fifth of its length, when a hand went from one side of him to the other straight through its own shoulder. Round the
        // outside of it is further, in the same time: a quarter as far again at the worst, which is the quickest of the daggers.)
        expect([n, Math.hypot(a.r[0] - b.r[0], a.r[1] - b.r[1], a.r[2] - b.r[2]) < 0.24]).toEqual([n, true]);
      }
  });

  it('takes a hand round its shoulder, and not through it', () => {
    for (const n of names) {
      const { line } = CUTS[n];
      for (let i = 1; i < line.length; i++) {
        const [[t0], [t1]] = [line[i - 1], line[i]];
        if (t1 - t0 < 1e-3) continue;
        for (const w of ['r', 'l'] as const) {
          const far = [t0, t1].map((t) => Math.hypot(...cutAt(CUTS[n], t + (t === t0 ? 1e-6 : -1e-6))[w]));
          for (let k = 0.1; k < 1; k += 0.1) expect([n, i, w, Math.hypot(...cutAt(CUTS[n], t0 + (t1 - t0) * k)[w]) > Math.min(...far) * 0.6]).toEqual([n, i, w, true]);
        }
      }
    }
  });

  it('sweeps right through: most of a half turn or more, and it’s in front of you as the blow lands', () => {
    for (const n of ['sword0', 'sword1', 'heavy.sword', 'dash.sword'] as const) {
      const c = CUTS[n];
      let swept = 0;
      for (let t = 0; t < end(n); t += 1 / 240) swept += apart(cutAt(c, t).rt, cutAt(c, t + 1 / 240).rt);
      expect(swept).toBeGreaterThan(Math.PI * 0.85);
      expect(cutAt(c, c.hit).rt[2]).toBeGreaterThan(0.1);
      // (Drawn back at the start, and out behind at the end of it.)
      expect(cutAt(c, 0).rt[2]).toBeLessThan(-0.3);
      expect(cutAt(c, end(n)).rt[2]).toBeLessThan(-0.3);
    }
  });

  it('ends where the next one starts, and turns right round once in the third', () => {
    expect(apart(cutAt(CUTS.sword0, 0.5).rt, cutAt(CUTS.sword1, 0).rt)).toBeLessThan(0.01);
    expect(roundAt(CUTS.sword2, 0)).toBe(0);
    expect(roundAt(CUTS.sword2, 0.4399)).toBeCloseTo(Math.PI * 2, 1);
    expect(roundAt(CUTS.sword2, 0.6)).toBe(0);
    expect(roundAt(CUTS.sword0, 0.14)).toBe(0);
  });
});

describe('how people look', () => {
  it('has a name for every way of wearing hair, and only for forms there are', () => {
    for (const [id, h] of Object.entries(HAIR)) expect([h.id, h.name.length > 0]).toEqual([id, true]);
    for (const id of HAIRED) expect(OUTFITS[id]).toBeDefined();
    expect(new Set(HAIR_COLORS.map((c) => c.color)).size).toBe(HAIR_COLORS.length);
  });

  it('says who the thirty-one children are before they matter', () => {
    const said = RISING.pass.after.join(' ');
    expect(said).toContain('only one who got out');
    expect(said).toContain('Thirty-one little kids live there');
  });
});
