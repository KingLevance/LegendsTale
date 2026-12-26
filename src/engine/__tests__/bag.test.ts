import { describe, expect, it } from '@jest/globals';
import { bagDue } from '../bag';
import { SPELLS, STAFFS } from '../content';
import { newGame, reduce } from '../game';
import { following, trackedGoal } from '../goal';
import type { GameState } from '../types';

const start = (over = {}): GameState => {
  const s = newGame(5, 'Aria', 'fire');
  return { ...s, hero: { ...s.hero, licensed: true, housed: true, shaping: 3, outfits: ['wizard', 'witch'], ...over } };
};
const win = (s: GameState, contract = 'bog', victory = true) => reduce(s, { type: 'contractFinished', result: { contract, victory, kills: 3, loot: 0 } });

describe('being shown how to change what you carry', () => {
  it('the first win turns up a weapon, and sends you to your inventory', () => {
    let s = win(start(), 'bog', false);
    expect([s.hero.staffs, bagDue(s.hero)]).toEqual([['wand'], []]);
    s = win(s);
    expect(s.lastPayout!.dropId).toBe('wornbook');
    expect(s.hero.staffs).toEqual(['wand', 'wornbook']);
    expect(s.hero.loadout.staff).toBe('wand');
    expect(bagDue(s.hero)).toEqual(['staff', 'outfit']);
    expect([trackedGoal(s.hero)!.who, following(s.hero).ids]).toEqual(['bag', []]);
    s = reduce(reduce(s, { type: 'bag', part: 'staff' }), { type: 'bag', part: 'outfit' });
    expect(bagDue(s.hero)).toEqual([]);
    expect(trackedGoal(s.hero)?.who).not.toBe('bag');
    // The next one's only another weapon.
    s = reduce({ ...s, hero: { ...s.hero, gold: 9999 } }, { type: 'buyStaff', id: 'oakstaff' });
    expect(s.hero.staffs).toHaveLength(3);
    expect(bagDue(s.hero)).toEqual([]);
  });

  it('a second spell does the same, whoever it’s from', () => {
    const id = Object.values(SPELLS).find((d) => d.rank === 0 && !d.archived && d.element === 'storm')!.id;
    const bought = reduce(start({ gold: 9999 }), { type: 'buySpell', id });
    expect([bagDue(bought.hero), bought.hero.loadout.spells.includes(id)]).toEqual([['spells', 'outfit'], true]);
    expect(bagDue(reduce(start(), { type: 'foundScroll', id }).hero)).toEqual(['spells', 'outfit']);
  });

  it('leaves alone anybody who had two before, or is only trying everything out', () => {
    const old = start({ staffs: ['wand', 'oakstaff'], spells: ['firebolt', 'frostshard'], completed: { bog: 2 }, gold: 9999 });
    expect(bagDue(win(old).hero)).toEqual([]);
    const all = reduce(start(), { type: 'testing', on: true });
    expect(all.hero.staffs.length).toBeGreaterThan(Object.keys(STAFFS).length - 3);
    expect(bagDue(all.hero)).toEqual([]);
    expect(bagDue(reduce(all, { type: 'testing', on: false }).hero)).toEqual([]);
  });

  it('a spell in the spoils goes on your buttons, as one from a teacher does', () => {
    let s = start({ staffs: ['wand', 'oakstaff'], completed: { bog: 1 } });
    let found = 0;
    for (let i = 0; i < 80; i++) {
      const was = s.hero.spells;
      s = win(s);
      const fresh = s.hero.spells.filter((id) => !was.includes(id));
      found += fresh.length;
      expect(fresh.every((id) => s.hero.loadout.spells.includes(id))).toBe(true);
    }
    expect(found).toBeGreaterThan(0);
  });
});
