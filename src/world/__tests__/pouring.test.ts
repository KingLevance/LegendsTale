/* How anybody in the last push of it stands (see pouring.ts). */
import { describe, expect, it } from '@jest/globals';
import { STAFFS } from '../../engine/content';
import { DRAWN, DRIVEN, emptyHanded, type Hold, holdOf, pouring } from '../pouring';
import type { Stance } from '../stance';

const HOLDS: Hold[] = ['pole', 'blade', 'wand', 'palms'];
const at = (hold: Hold, t: number, k = 0.5, more = {}) => pouring(hold, { c: { t, k, ...more } }, 3) as Stance;

describe('the last push', () => {
  it('draws it back, drives it out, and holds it there', () => {
    for (const h of HOLDS) {
      const [drawn, out] = [at(h, DRAWN - 0.02), at(h, DRIVEN + 0.3)];
      expect(out.r[2] - drawn.r[2]).toBeGreaterThan(0.5);
      expect(out.lean).toBeGreaterThan(drawn.lean + 0.1);
      // (Braced: one foot well out in front of the other, and the knees bent.)
      expect(out.lf[2] - out.rf[2]).toBeGreaterThan(0.8);
      expect(out.drop).toBeGreaterThan(0.2);
    }
  });

  it('leans into it as it goes their way, is bent back as it doesn’t, and shoves with every press', () => {
    for (const h of HOLDS) {
      const [behind, even, ahead] = [0.15, 0.5, 0.85].map((k) => at(h, 3, k));
      expect(ahead.lean).toBeGreaterThan(even.lean + 0.1);
      expect(even.lean).toBeGreaterThan(behind.lean + 0.2);
      expect(ahead.r[2]).toBeGreaterThan(behind.r[2] + 0.2);
      expect(at(h, 3, 0.5, { press: 1 }).r[2]).toBeGreaterThan(even.r[2] + 0.04);
      // (What's good for you isn't for whoever's on the other end of it.)
      const them = pouring(h, { c: { t: 3, k: 0.85, press: 1 }, foe: true }, 3);
      expect(them.lean).toBeCloseTo(behind.lean, 1);
    }
  });

  it('never jumps', () => {
    for (const h of HOLDS) {
      let was = { ...at(h, 0), r: [...at(h, 0).r] };
      for (let t = 1 / 60; t < 3; t += 1 / 60) {
        const s = pouring(h, { c: { t, k: 0.5 } }, t);
        expect(Math.hypot(s.r[0] - was.r[0], s.r[1] - was.r[1], s.r[2] - was.r[2])).toBeLessThan(0.36);
        expect(Math.abs(s.lean - was.lean)).toBeLessThan(0.12);
        was = { ...s, r: [...s.r] };
      }
    }
  });

  it('is let go with whatever each weapon can be pointed with, or else with nothing in the hands', () => {
    const holds = Object.fromEntries(Object.values(STAFFS).map((s) => [s.id, holdOf(s.kind, s.id)]));
    expect([holds.wand, holds.oakstaff, holds.reaper, holds.demonblade, holds.dawnbow, holds.wornbook]).toEqual(['wand', 'pole', 'pole', 'blade', 'palms', 'palms']);
    for (const s of Object.values(STAFFS)) if (emptyHanded(s.kind, s.id)) expect(holds[s.id]).toBe('palms');
    expect([emptyHanded('bow'), emptyHanded('gauntlets'), emptyHanded('grimoire')]).toEqual([true, false, false]);
  });
});
