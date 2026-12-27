/* Every weapon's blows and every spell's cast, as the body does them (swings.ts, casts.ts): nobody left out, each landing when its
   script says it does, each blow of a chain begun where the last one was left; the gaits made in code (gait.ts) with their feet
   planted; and what's done between one way of going and the next (footwork.ts). */
import { describe, expect, it } from '@jest/globals';
import type { WeaponKind } from '../../engine/types';
import { CASTS } from '../casts';
import { CUTS, cutAt, type CutName, isCut } from '../cuts';
import { Footwork, type Going } from '../footwork';
import { footAt, GAITS } from '../gait';
import { blank, NUMS, type Stance, toward, REST, WAYS } from '../stance';

const names = Object.keys(CUTS) as CutName[];
const reach = (s: Stance, n: 'r' | 'l') => Math.hypot(...s[n]);

/** Seconds after it's begun that each does its harm (arms.ts, arms2.ts and the rest). The body meets these, and may not move them. */
const LANDS: Partial<Record<WeaponKind, { chain: number[]; heavy: number; dash: number }>> = {
  gauntlets: { chain: [0.08, 0.08, 0.1, 0.14], heavy: 0.12, dash: 0.12 },
  daggers: { chain: [0.07, 0.07, 0.12], heavy: 0.72, dash: 0.1 },
  fans: { chain: [0.1, 0.1, 0.15], heavy: 0.14, dash: 0.08 },
  chains: { chain: [0.14, 0.14, 0.2], heavy: 0.2, dash: 0.12 },
  bow: { chain: [0.14, 0.14, 0.18], heavy: 0, dash: 0.02 },
  talismans: { chain: [0.12, 0.12, 0.12], heavy: 0.12, dash: 0.1 },
  spear: { chain: [0.12, 0.12, 0.2], heavy: 0.1, dash: 0.1 },
  scythe: { chain: [0.16, 0.16, 0.24], heavy: 0.2, dash: 0.1 },
  hammer: { chain: [0.3, 0.22, 0.42], heavy: 0.16, dash: 0.14 },
  cannon: { chain: [0.14, 0.14, 0.32], heavy: 0, dash: 0.02 },
  axe: { chain: [0.24, 0.28, 0.42], heavy: 0.16, dash: 0.13 },
  flail: { chain: [0.23, 0.23, 0.36], heavy: 0.2, dash: 0.13 },
  drum: { chain: [0.12, 0.12, 0.26], heavy: 0.12, dash: 0.1 },
  mirror: { chain: [0.12, 0.12, 0.16], heavy: 0.08, dash: 0.1 },
  strings: { chain: [0.13, 0.14, 0.16], heavy: 0.2, dash: 0.12 },
};

describe('every blow there is', () => {
  it('has the body to it, for each weapon and each way of striking', () => {
    for (const [kind, l] of Object.entries(LANDS)) {
      for (let i = 0; i < l.chain.length; i++) expect([`${kind}${i}`, isCut(`${kind}${i}`)]).toEqual([`${kind}${i}`, true]);
      for (const way of ['charge', 'heavy', 'air', 'dash']) expect([way, kind, isCut(`${way}.${kind}`)]).toEqual([way, kind, true]);
    }
  });
  it('lands when it does its harm, and not a frame out', () => {
    for (const [kind, l] of Object.entries(LANDS)) {
      l.chain.forEach((at, i) => expect([kind, i, Math.abs(CUTS[`${kind}${i}` as CutName].hit - at) <= 0.021]).toEqual([kind, i, true]));
      expect([kind, 'dash', Math.abs(CUTS[`dash.${kind}` as CutName].hit - l.dash) <= 0.021]).toEqual([kind, 'dash', true]);
    }
  });
  it('goes on from where the last of the chain was left', () => {
    for (const kind of ['hammer', 'axe', 'scythe', 'flail'] as const)
      for (const i of [0, 1] as const) {
        const [a, b] = [CUTS[`${kind}${i}`], CUTS[`${kind}${i + 1}` as CutName]];
        const [p, q] = [cutAt(a, a.off!), cutAt(b, 0)];
        expect([kind, i, Math.hypot(p.r[0] - q.r[0], p.r[1] - q.r[1], p.r[2] - q.r[2]) < 0.35]).toEqual([kind, i, true]);
      }
  });
  it('asks nothing of a body it hasn’t got', () => {
    for (const n of names)
      for (let t = 0; t < 1.6; t += 1 / 60) {
        const s = cutAt(CUTS[n], t);
        for (const k of NUMS) expect([n, k, Number.isFinite(s[k])]).toEqual([n, k, true]);
        for (const w of WAYS) expect([n, w, s[w].every(Number.isFinite)]).toEqual([n, w, true]);
        expect([n, reach(s, 'r') < 1.3, reach(s, 'l') < 1.3]).toEqual([n, true, true]);
        // (Down on his haunches, at the very lowest; and a foot's never under the ground he's on.)
        expect([n, s.drop < 0.75]).toEqual([n, true]);
        if (s.hang < 0.01) expect([n, s.rf[1] > -0.03 && s.lf[1] > -0.03]).toEqual([n, true]);
      }
  });
  it('is over in good time, and a spell’s is drawn back for only as long as there is', () => {
    for (const n of Object.keys(CASTS) as (keyof typeof CASTS)[]) {
      const c = CASTS[n];
      for (let i = 1; i < c.line.length; i++) expect([n, c.line[i][0] > c.line[i - 1][0]]).toEqual([n, true]);
      if (n !== 'charge.staff') expect([n, c.off! >= c.hit && c.off! <= 2]).toEqual([n, true]);
    }
  });
});

describe('a gait made in code', () => {
  it('sets each foot down and leaves it there while the body goes over it', () => {
    for (const g of Object.values(GAITS)) {
      const pace = (g.behind - g.ahead) / g.duty;
      for (let u = 0.01; u < g.duty - 0.02; u += 0.01) {
        const [a, b] = [footAt(g, u), footAt(g, u + 0.01)];
        expect(a[1]).toBe(0);
        expect((b[0] - a[0]) / 0.01).toBeCloseTo(pace, 5);
      }
    }
  });
  it('comes round to where it began, with no jump on the way', () => {
    for (const g of Object.values(GAITS))
      for (let i = 0; i < 240; i++) {
        const [a, b] = [footAt(g, i / 240), footAt(g, (i + 1) / 240)];
        expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThan(0.045);
        expect(Math.abs(a[2] - b[2])).toBeLessThan(0.06);
      }
  });
});

describe('the feet, between one way of going and the next', () => {
  const STEP = 1 / 60;
  const run = (feet: Footwork, g: Going, frames: number, each: (g: Going, i: number) => void, base = 1) => {
    let was: Stance | null = null;
    let most = 0;
    let deepest = 0;
    let asked = 0;
    for (let i = 0; i < frames; i++) {
      each(g, i);
      feet.update(STEP, g, 1, true, 0);
      const s = toward(blank(), REST, REST, 0);
      s.walk = base;
      s.drop = 0;
      if (feet.lay(s, true, true)) asked++;
      if (was) most = Math.max(most, Math.abs(was.walk - s.walk), Math.abs(was.lean - s.lean), Math.abs(was.drop - s.drop));
      deepest = Math.max(deepest, s.drop * (1 - s.walk) + s.sink);
      was = s;
    }
    return { most, deepest, asked };
  };
  const still = (): Going => ({ ahead: 0, left: 0, up: 0, ground: true, turning: 0 });

  it('do nothing while he stands, or runs on', () => {
    expect(run(new Footwork(), still(), 60, () => {}).asked).toBe(0);
    expect(run(new Footwork(), { ...still(), ahead: 8 }, 60, () => {}).asked).toBe(0);
  });
  it('pull up out of a run, and are let go of the moment he’s off again', () => {
    const feet = new Footwork();
    const g = { ...still(), ahead: 8 };
    run(feet, g, 30, () => {});
    const stop = run(feet, g, 30, (q) => (q.ahead *= 0.7));
    expect(stop.asked).toBeGreaterThan(10);
    expect(stop.most).toBeLessThan(0.6);
    const again = new Footwork();
    const h = { ...still(), ahead: 8 };
    run(again, h, 30, () => {});
    run(again, h, 6, (q) => (q.ahead = 0));
    run(again, h, 20, (q) => (q.ahead = 8));
    expect(run(again, h, 1, () => {}).deepest).toBeLessThan(0.03);
  });
  it('bend for a landing, the more the further he’s come down', () => {
    const from = (v: number) => {
      const feet = new Footwork();
      const g = { ...still(), ground: false, up: 5 };
      run(feet, g, 20, (q) => (q.up = Math.max(-v, q.up - 1)));
      return run(feet, g, 14, (q) => ([q.ground, q.up] = [true, 0])).deepest;
    };
    expect(from(14)).toBeGreaterThan(from(5) + 0.05);
    expect(from(14)).toBeLessThan(0.75);
  });
  it('step round when he turns on the spot, and not when he’s carried', () => {
    expect(run(new Footwork(), still(), 40, (q) => (q.turning = 5)).asked).toBeGreaterThan(20);
    const feet = new Footwork();
    run(feet, { ...still(), ahead: 8 }, 30, () => {});
    feet.settle();
    expect(run(feet, still(), 30, () => {}).asked).toBe(0);
  });
});
