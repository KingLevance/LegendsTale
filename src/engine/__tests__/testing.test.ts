/* Playtesting with everything there is, and going back. */
import { describe, expect, it } from '@jest/globals';
import { KINGS_SPELL } from '../after';
import { OUTFITS, SPELLS, STAFFS } from '../content';
import { newGame, reduce } from '../game';
import { deserialize, serialize } from '../saveFormat';
import type { SpellId, StaffId } from '../types';

const start = () => {
  const s = newGame(3, 'Aria', 'fire');
  return { ...s, hero: { ...s.hero, licensed: true, renown: 5000 } };
};
const every = Object.values(SPELLS).filter((s) => !s.archived).length;

describe('testing', () => {
  it('has every weapon, outfit and spell to try, for nothing, and goes back to just what they had', () => {
    const was = start();
    let s = reduce(was, { type: 'testing', on: true });
    expect([s.hero.staffs.length, s.hero.outfits.length, s.hero.spells.length, s.hero.gold]).toEqual([Object.keys(STAFFS).length, Object.keys(OUTFITS).length, every, was.hero.gold]);
    expect(s.hero.spells).toContain(KINGS_SPELL);
    const staff = Object.keys(STAFFS).find((id) => !was.hero.staffs.includes(id as StaffId)) as StaffId;
    s = reduce(reduce(s, { type: 'equipStaff', id: staff }), { type: 'toggleSpell', id: KINGS_SPELL });
    expect([s.hero.loadout.staff, s.hero.loadout.spells.includes(KINGS_SPELL)]).toEqual([staff, true]);
    s = deserialize(serialize(s))!;
    expect(s.hero.spells).toHaveLength(every);
    expect(reduce(s, { type: 'testing', on: false }).hero).toEqual(was.hero);
  });
  it('keeps what they come by while it’s on', () => {
    const was = start();
    const id = Object.values(SPELLS).find((d) => !d.archived && !d.secret && d.price > 0 && !was.hero.spells.includes(d.id))!.id as SpellId;
    let s = reduce(was, { type: 'testing', on: true });
    s = reduce(s, { type: 'foundScroll', id });
    s = reduce(s, { type: 'quest', id: 'wind', step: 0 });
    s = reduce(s, { type: 'contractFinished', result: { contract: 'border', victory: true, kills: 5, loot: 10 } });
    expect(s.hero.spells).toHaveLength(every);
    expect(new Set(s.hero.loadout.spells).size).toBe(s.hero.loadout.spells.length);
    const off = reduce(s, { type: 'testing', on: false }).hero;
    expect(off.kept).toBeUndefined();
    expect(off.spells).toContain(id);
    expect(off.loadout.spells).toContain(id);
    expect(off.spells.length).toBeLessThan(every);
    expect([off.quests?.wind, off.completed.border, off.gold > was.hero.gold]).toEqual([1, 1, true]);
  });
});
