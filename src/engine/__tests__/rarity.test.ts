import { describe, expect, it } from '@jest/globals';
import { OUTFITS, SPELLS, STAFFS } from '../content';
import { gearRarity, inOrder, rarityOf, tagOf } from '../rarity';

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
    expect(tagOf('gravemoon', 200)).toMatchObject({ amount: '3,800', of: 'damage', reach: 'Everyone within 16 m' });
  });

  it('puts them in order, and leaves nobody out', () => {
    for (const by of ['school', 'rarity', 'damage'] as const) expect(new Set(inOrder(all, by)).size).toBe(all.length);
    const stars = inOrder(all, 'rarity').map((s) => rarityOf(s).stars);
    expect(stars).toEqual([...stars].sort((a, b) => b - a));
    expect(inOrder(all, 'damage').at(-1)!.kind).toMatch(/heal|ward|raise|blast|gather|wings/);
  });
});

describe('how rare a weapon or a form is', () => {
  it('goes by what it takes to get it, and only what’s somebody’s own is Mythic', () => {
    for (const d of [...Object.values(STAFFS), ...Object.values(OUTFITS)]) expect(gearRarity(d).stars).toBe(d.rank + 1);
    const mythic = Object.values(OUTFITS).filter((o) => gearRarity(o).name === 'Mythic');
    expect(mythic.map((o) => o.id)).toEqual(expect.arrayContaining(['kingsfear', 'starself', 'oldking', 'karrow', 'coldwarden']));
    for (const o of mythic) expect(['won', 'stair', 'found', 'quest']).toContain(o.from);
    for (const d of Object.values(OUTFITS)) if (d.from === 'shop') expect(gearRarity(d).stars).toBeLessThan(6);
  });
});
