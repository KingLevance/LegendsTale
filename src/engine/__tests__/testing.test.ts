/* Playtesting with everything there is, and going back. */
import { describe, expect, it } from '@jest/globals';
import { KINGS_SPELL } from '../after';
import { OUTFITS, SPELLS, STAFFS } from '../content';
import { newGame, reduce } from '../game';
import { PET_KINDS, petAge, petsOf } from '../pets';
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
  it('has every pet too, at any age, and gives them back their own as it was', () => {
    const base = start();
    const was = { ...base, hero: { ...base.hero, pets: { umbercat: 4 }, pet: 'umbercat' as const, snacks: { biscuit: 2 } } };
    let s = reduce(was, { type: 'testing', on: true });
    expect(PET_KINDS.map((k) => petAge(s.hero, k))).toEqual(PET_KINDS.map(() => 'adult'));
    s = reduce(reduce(s, { type: 'pet', id: 'windsprite' }), { type: 'petAge', id: 'windsprite', age: 'baby' });
    s = reduce(s, { type: 'feed', id: 'windsprite', snack: 'cake' });
    expect([s.hero.pet, s.hero.pets?.windsprite]).toEqual(['windsprite', 8]);
    // (Something else going on, and a night's sleep, and it's all still so.)
    s = deserialize(serialize(reduce(s, { type: 'quest', id: 'wind', step: 0 })))!;
    expect([s.hero.pet, s.hero.pets?.windsprite, s.hero.pets?.umbercat]).toEqual(['windsprite', 8, 40]);
    const off = reduce(s, { type: 'testing', on: false }).hero;
    expect([off.pets, off.pet, off.snacks]).toEqual([{ umbercat: 4 }, 'umbercat', { biscuit: 2 }]);
    expect(reduce(was, { type: 'petAge', id: 'umbercat', age: 'adult' }).hero.pets).toEqual({ umbercat: 4 });
  });
  it('has them where it was turned on before there were any', () => {
    for (const mine of [{}, { pets: { emberbear: 1 }, pet: 'emberbear' as const }]) {
      const on = reduce(start(), { type: 'testing', on: true });
      const { pets: _p, pet: _q, snacks: _s, ...kept } = on.hero.kept!;
      const old = { ...on, hero: { ...on.hero, pets: undefined, pet: undefined, snacks: undefined, ...mine, kept } };
      let s = deserialize(serialize(old))!;
      expect(petsOf(s.hero)).toHaveLength(PET_KINDS.length);
      s = deserialize(serialize(s))!;
      expect(reduce(s, { type: 'testing', on: false }).hero.pets).toEqual(mine.pets);
    }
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
