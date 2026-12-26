import { describe, expect, it } from '@jest/globals';
import { SPELLS } from '../content';
import { inOrder, rarityOf, tagOf } from '../rarity';

const all = Object.values(SPELLS).filter((s) => !s.archived);

describe('which spell is which', () => {
  it('has a rarity, a name and something to say for every spell there is', () => {
    for (const s of all) {
      const t = tagOf(s.id, 60);
      expect(t.name).toBe(s.name);
      expect(t.amount).not.toMatch(/NaN|undefined|^0/);
      // (It goes under a button: a word or a number, no more.)
      expect(t.amount.length).toBeLessThan(11);
    }
    expect([rarityOf(SPELLS.firebolt).name, rarityOf(SPELLS.gravemoon).name, rarityOf(SPELLS.longwaydown).name]).toEqual(['Common', 'Legendary', 'Mythic']);
    expect(tagOf('gravemoon', 200)).toMatchObject({ amount: '1,400', of: 'damage', reach: 'Everyone within 16 m' });
  });

  it('puts them in order, and leaves nobody out', () => {
    for (const by of ['school', 'rarity', 'damage'] as const) expect(new Set(inOrder(all, by)).size).toBe(all.length);
    const stars = inOrder(all, 'rarity').map((s) => rarityOf(s).stars);
    expect(stars).toEqual([...stars].sort((a, b) => b - a));
    expect(inOrder(all, 'damage').at(-1)!.kind).toMatch(/heal|ward|raise|blast|gather|wings/);
  });
});
