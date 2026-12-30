import { describe, expect, it } from '@jest/globals';
import { CONTRACT_BY_ID, OUTFITS } from '../content';
import { atLevel } from '../harder';
import { enchantCost, enchanted, essenceClimbed, essenceWon, glowOf } from '../enchant';
import { battleStats, newGame, reduce } from '../game';
import type { GameState, OutfitDef, OutfitId } from '../types';

const rich = (more: Partial<GameState['hero']> = {}): GameState => {
  const s = newGame(7, 'Aria', 'fire');
  return { ...s, hero: { ...s.hero, gold: 90000, outfits: [...s.hero.outfits, 'warchief', 'kingsfear'], essence: { fire: 30, arcane: 30 }, ...more } };
};
const SUMS = ['hp', 'defense', 'power', 'mana', 'regen', 'speed', 'haste', 'leech', 'thorns'] as const;

describe('enchanting', () => {
  it('makes a form better at everything it does, every time, and never as good as the best', () => {
    for (const d of Object.values(OUTFITS) as OutfitDef[]) {
      let was = d;
      for (const n of [1, 2, 3]) {
        const is = enchanted(d, n);
        if (d.from === 'stair') expect(is).toBe(d);
        else expect(is.hp).toBeGreaterThan(was.hp);
        for (const s of SUMS) {
          expect(is[s]).toBeGreaterThanOrEqual(was[s]);
          expect(is[s]).toBeLessThanOrEqual(OUTFITS.kingsfear[s]);
        }
        was = is;
      }
    }
  });

  it('is worth about a rank a time', () => {
    const [low, high] = [enchanted(OUTFITS.knight, 3), OUTFITS.warchief];
    expect(low.power).toBeGreaterThan(high.power - 0.18);
    // (What ranks alone are worth, three of them up from the first.)
    expect(low.hp - OUTFITS.knight.hp).toBeGreaterThan(0.33);
  });

  it('costs gold and the right essence, once', () => {
    let s = rich();
    const cost = enchantCost(s.hero, 'warchief')!;
    expect(cost.of).toBe('fire');
    const before = battleStats({ ...s.hero, loadout: { ...s.hero.loadout, outfit: 'warchief' } });
    s = reduce(s, { type: 'enchant', id: 'warchief', to: 1 });
    expect(s.hero.enchanted).toEqual({ warchief: 1 });
    expect(s.hero.essence!.fire).toBe(30 - cost.essence);
    expect(s.hero.gold).toBe(90000 - cost.gold);
    expect(battleStats({ ...s.hero, loadout: { ...s.hero.loadout, outfit: 'warchief' } }).maxHp).toBeGreaterThan(before.maxHp);
    // (A second tap that thinks it's the first does nothing.)
    expect(reduce(s, { type: 'enchant', id: 'warchief', to: 1 })).toBe(s);
    s = reduce(reduce(s, { type: 'enchant', id: 'warchief', to: 2 }), { type: 'enchant', id: 'warchief', to: 3 });
    expect(s.hero.enchanted!.warchief).toBe(3);
    expect(enchantCost(s.hero, 'warchief')).toBeNull();
  });

  it('is refused without the means, or the form, or on what came off the Stair', () => {
    const poor = rich({ essence: { frost: 99 } });
    expect(reduce(poor, { type: 'enchant', id: 'warchief', to: 1 })).toBe(poor);
    const s = rich();
    for (const id of ['frostwolf', 'kingsfear'] as OutfitId[]) expect(reduce(s, { type: 'enchant', id, to: 1 })).toBe(s);
  });

  it('comes out of whoever was hardest to beat', () => {
    expect(essenceWon(CONTRACT_BY_ID.pit)).toEqual({ fire: 2 });
    expect(Object.keys(essenceWon(CONTRACT_BY_ID.crypt))).toEqual(['shadow']);
    expect(Object.keys(essenceWon(CONTRACT_BY_ID.pass))).toEqual(['arcane']);
    expect(essenceWon(CONTRACT_BY_ID.records)).toEqual({});
    // (One mage, and nobody with them: it's of whatever they were.)
    expect([undefined, 30, 100].map((l) => essenceWon(atLevel(CONTRACT_BY_ID.lantern, l)))).toEqual([{ frost: 3 }, { frost: 4 }, { frost: 7 }]);
    expect(essenceWon(CONTRACT_BY_ID.seat)).toEqual({ arcane: 3 });
    expect(Object.values(essenceClimbed(1, 10)).reduce((a, b) => a + b, 0)).toBe(10);
    const s = reduce(rich({ essence: undefined }), { type: 'contractFinished', result: { contract: 'pit', victory: true, kills: 3, loot: 0 } });
    expect(s.hero.essence).toEqual({ fire: 2 });
    expect(s.lastPayout!.essence).toEqual({ fire: 2 });
    const lost = reduce(rich({ essence: undefined }), { type: 'contractFinished', result: { contract: 'pit', victory: false, kills: 3, loot: 0 } });
    expect(lost.hero.essence).toBeUndefined();
  });

  it('is free while testing, and gone again after', () => {
    let s = reduce(rich({ enchanted: { warchief: 1 } }), { type: 'testing', on: true });
    s = reduce(s, { type: 'enchant', id: 'frostwolf', to: 1 });
    expect(s.hero.enchanted).toEqual({ warchief: 1, frostwolf: 1 });
    expect(s.hero.gold).toBe(90000);
    s = reduce(s, { type: 'testing', on: false });
    expect(s.hero.enchanted).toEqual({ warchief: 1 });
  });

  it('shows on them, unless they would sooner it did not', () => {
    const { hero } = rich({ enchanted: { warchief: 2 } });
    const held = { ...hero, loadout: { ...hero.loadout, outfit: 'warchief' as const } };
    expect(glowOf(hero)).toBeUndefined();
    expect(glowOf(held)?.n).toBe(2);
    expect(glowOf(reduce({ ...rich(), hero: held }, { type: 'setAppearance', appearance: { glow: false } }).hero)).toBeUndefined();
  });
});
