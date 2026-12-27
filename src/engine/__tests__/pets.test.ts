/* The pets: what they eat, and what it does for them. */
import { describe, expect, it } from '@jest/globals';
import { newGame, reduce } from '../game';
import { feed, growing, PET_KINDS, petAge, petWith, plusSnacks, snackAt, SNACKS, snacksFrom } from '../pets';
import { PET_QUESTS } from '../petquests';
import type { Hero } from '../types';

const base = newGame(3, 'Aria', 'fire').hero;
const eats = (h: Hero, k: (typeof PET_KINDS)[number], n: number) => {
  for (let i = 0; i < n; i++) h = { ...h, ...feed({ ...h, snacks: { biscuit: 1 } }, k, 'biscuit') };
  return h;
};

describe('pets', () => {
  it('grow on what they’re fed, and stop when they’re grown', () => {
    for (const k of PET_KINDS) {
      let h: Hero = { ...base, pets: { [k]: 0 } };
      const teen = growing(k, 0)!;
      expect([petAge(h, k), teen.next]).toEqual(['baby', 'teen']);
      h = eats(h, k, teen.left - 1);
      expect(petAge(h, k)).toBe('baby');
      h = eats(h, k, 1);
      expect(petAge(h, k)).toBe('teen');
      h = eats(h, k, growing(k, h.pets![k]!)!.left);
      expect([petAge(h, k), growing(k, h.pets![k]!)]).toEqual(['adult', null]);
      // (And don't eat what'd be wasted on them.)
      const full = reduce({ ...newGame(3, 'Aria', 'fire'), hero: { ...h, snacks: { cake: 1 } } }, { type: 'feed', id: k, snack: 'cake' });
      expect(full.hero.snacks?.cake).toBe(1);
    }
  });
  it('are only fed what you’ve got, and only brought if they’re yours', () => {
    const s = { ...newGame(3, 'Aria', 'fire'), hero: { ...base, pets: { emberbear: 0 }, snacks: { tart: 1 } } };
    const fed = reduce(s, { type: 'feed', id: 'emberbear', snack: 'tart' });
    expect([fed.hero.pets!.emberbear, fed.hero.snacks!.tart]).toEqual([SNACKS.tart.worth, 0]);
    expect(reduce(fed, { type: 'feed', id: 'emberbear', snack: 'tart' }).hero.pets!.emberbear).toBe(SNACKS.tart.worth);
    expect(petWith(reduce(s, { type: 'pet', id: 'emberbear' }).hero)).toEqual({ kind: 'emberbear', age: 'baby' });
    expect(petWith(reduce(s, { type: 'pet', id: 'skyray' }).hero)).toBeNull();
    expect(petWith(base)).toBeNull();
  });
  it('win a snack for every step of the Stair, as many as the pay slip says', () => {
    let s = newGame(3, 'Aria', 'fire');
    for (let step = 1; step <= 10; step++) s = reduce(s, { type: 'stepWon', step });
    expect(s.hero.snacks).toEqual(snacksFrom(1, 10));
    expect(plusSnacks(snacksFrom(1, 4), snacksFrom(5, 10))).toEqual(snacksFrom(1, 10));
    expect([1, 5, 10].map(snackAt)).toEqual(['biscuit', 'tart', 'cake']);
  });
  it('have a quest each, one of them to a school', () => {
    const got = Object.values(PET_QUESTS).map((q) => q.steps.at(-1)!).map((s) => (s.kind === 'meet' ? s.pet : null));
    expect([...got].sort()).toEqual([...PET_KINDS].sort());
    for (const q of Object.values(PET_QUESTS)) expect(JSON.stringify(q)).not.toMatch(/[^\\]'|—/);
  });
});
