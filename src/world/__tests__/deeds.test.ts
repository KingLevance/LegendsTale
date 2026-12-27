/* The small things people do: every one of them all of a piece, and out of any into any other without a jump. */
import { describe, expect, it } from '@jest/globals';
import { deedOf, type DeedId, DEEDS, Doing, FIDGETS, glanceAt, lasts, LISTENS, over, regard, setAt } from '../deeds';
import type { Sim } from '../sim';
import { blank, type Stance } from '../stance';

const IDS = Object.keys(DEEDS) as DeedId[];
const ONE = ['drop', 'lean', 'tip', 'twist', 'nod', 'look', 'sink', 'walk', 'rs', 'ls'] as const;
/** The most any of it's changed. (A hand that's being left to the clip isn't anywhere of its own: it counts by how much it's not.) */
const far = (a: Stance, b: Stance) =>
  Math.max(...ONE.map((k) => Math.abs(a[k] - b[k])), ...a.l.map((n, i) => Math.abs(n * (1 - a.ls) - b.l[i] * (1 - b.ls))), ...a.rf.map((n, i) => Math.abs(n * (1 - a.walk) - b.rf[i] * (1 - b.walk))));
const kept = (s: Stance): Stance => ({ ...s, r: [...s.r], l: [...s.l], rf: [...s.rf], lf: [...s.lf] });
const STANDS = blank({ drop: 0, walk: 1, rs: 1, ls: 1 });

describe('the small things', () => {
  for (const id of IDS)
    it(`${id}: begins and ends however they stood, and never jumps`, () => {
      const o = blank();
      let was = kept(setAt(id, 0, o));
      expect(far(was, STANDS)).toBeLessThan(1e-6);
      const long = Math.min(lasts(id), 14);
      for (let t = 1 / 60; t <= long; t += 1 / 60) {
        const now = kept(setAt(id, t, o));
        expect(far(was, now)).toBeLessThan(0.2);
        was = now;
      }
      if (lasts(id) < Infinity) expect(far(kept(setAt(id, lasts(id), o)), STANDS)).toBeLessThan(1e-6);
    });

  it('goes from any to any other, broken off anywhere, without a jump', () => {
    // (Everything as it's laid over how they stand, `k` of it.)
    const seen = (d: { pose: Stance; k: number } | null) => {
      const s = blank();
      if (!d) return kept(STANDS);
      for (const k of ONE) s[k] = STANDS[k] + (d.pose[k] - STANDS[k]) * d.k;
      return kept({ ...s, l: d.pose.l, rf: d.pose.rf });
    };
    for (const a of IDS)
      for (const b of [...IDS, null]) {
        const d = new Doing();
        d.start(a);
        let was = seen(null);
        for (let i = 0; i < 90; i++) {
          if (i === 37) d.start(b);
          const now = seen(d.update(1 / 60));
          expect(far({ ...was, l: STANDS.l, rf: STANDS.rf }, { ...now, l: STANDS.l, rf: STANDS.rf })).toBeLessThan(0.25);
          was = now;
        }
      }
  });

  it('stops of itself, and only what goes on goes on', () => {
    for (const id of [...FIDGETS, ...LISTENS]) expect(lasts(id)).toBeLessThan(6);
    const d = new Doing();
    d.start('nods');
    for (let i = 0; i < 200; i++) d.update(1 / 60);
    expect(d.id).toBeNull();
    expect(d.update(1 / 60)).toBeNull();
  });

  it('looks at whoever’s talking, as far as a neck goes', () => {
    expect(glanceAt(0, 0, 0, 1, 1)).toBeCloseTo(Math.PI / 4);
    expect(Math.abs(glanceAt(0, 0, 0, 0.1, -5))).toBeLessThan(1.2);
    expect(over(null, null)).toBeNull();
    const o = over(regard(0.5), null)!;
    expect(o.pose.look).toBeGreaterThan(0.3);
    expect(over(regard(0.5), { pose: blank({ look: 0 }), k: 1 })!.pose.look).toBeCloseTo(0);
  });

  it('knows what the story has you at', () => {
    const at = (council: Sim['council']) => deedOf({ council } as Sim);
    expect(at({ n: 0, who: 'you', view: 'slip', order: 'door' })).toBe('slip');
    expect(at({ n: 0, who: 'you', view: 'knock' })).toBe('knock');
    expect(at({ n: 0, who: 'you', view: 'paper' })).toBe('think');
    expect(at({ n: 2, who: 'you', view: 'paper', order: 'write' })).toBe('write');
    expect(at({ n: 0, who: 'arbiter', view: 'room' })).toBeNull();
  });
});
