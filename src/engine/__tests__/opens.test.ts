/* When everything that's taught, sold or asked of you comes along (see opens.ts). */
import { describe, expect, it } from '@jest/globals';
import { CONTRACT_BY_ID, OUTFITS, SPELLS, STAFFS } from '../content';
import { newGame, reduce, spellLock } from '../game';
import { newlyOpen, opened, opensAt } from '../opens';
import { askedAt, QUEST_LIST } from '../quests';

const taught = Object.values(SPELLS).filter((s) => !s.archived && !s.secret && s.price > 0);
describe('what opens when', () => {
  it('has something new all the way to the King, and all of it there by him', () => {
    const king = CONTRACT_BY_ID.seat.level;
    expect(newlyOpen(king - 1, 100)).toEqual([]);
    // (Never three levels without, nor a whole armful at once.)
    for (let l = 2; l <= 44; l++) expect([l, newlyOpen(l - 1, l + 2).length > 0]).toEqual([l, true]);
    for (let l = 2; l <= king; l++) expect([l, newlyOpen(l - 1, l).length <= 6]).toEqual([l, true]);
    if (process.env.SEE) for (let l = 1; l <= king; l++) console.log(l, newlyOpen(l - 1, l).map((d) => d.name).join(', '), '|', QUEST_LIST.filter((q) => askedAt(q) === l).map((q) => q.id).join(', '));
  });

  it('goes up with how good a thing is, and what it costs, at every school', () => {
    for (const el of new Set(taught.map((s) => s.element))) {
      const all = taught.filter((s) => s.element === el).sort((a, b) => a.rank - b.rank || a.price - b.price).map(opensAt);
      all.forEach((l, i) => expect(l).toBeGreaterThanOrEqual(i ? all[i - 1] : 1));
      expect(all[all.length - 1]).toBeGreaterThan(28);
    }
    for (const d of [...Object.values(OUTFITS), ...Object.values(STAFFS)]) if (!d.rank) expect(opensAt(d)).toBe(1);
  });

  it('teaches and sells at that level, and not before; and takes nothing from whoever had got to it by renown', () => {
    const s = newGame(1, 'Aria', 'fire');
    const at = (level: number, rank?: number) => ({ ...s, hero: { ...s.hero, level, gold: 1e6, ...(rank && { rank }) } });
    const l = opensAt(SPELLS.meteor);
    expect(spellLock(at(l - 1).hero, 'meteor')).toBe(`level ${l}`);
    expect(reduce(at(l - 1), { type: 'buySpell', id: 'meteor' }).hero.spells).not.toContain('meteor');
    expect(reduce(at(l), { type: 'buySpell', id: 'meteor' }).hero.spells).toContain('meteor');
    expect(spellLock(at(1, SPELLS.meteor.rank).hero, 'meteor')).toBeNull();
    const form = opensAt(OUTFITS.regalia);
    expect([opened({ level: form - 1 }, OUTFITS.regalia), opened({ level: form }, OUTFITS.regalia)]).toEqual([false, true]);
  });

  it('has nobody asking you to go after something a long way past you', () => {
    for (const q of QUEST_LIST) {
      const first = q.steps.find((x) => x.kind === 'hunt');
      if (first?.kind === 'hunt') expect([q.id, CONTRACT_BY_ID[first.contract].level - askedAt(q) <= 5]).toEqual([q.id, true]);
    }
  });
});
