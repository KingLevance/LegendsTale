import { describe, expect, it } from '@jest/globals';
import { heroStats, newGame, reduce, xpToNext } from '../game';
import { deserialize, serialize } from '../saveFormat';

describe('game rules', () => {
  it('starts a hero at level 1 with full health', () => {
    const s = newGame(1, ' Aria ', 'warrior');
    expect(s.hero.name).toBe('Aria');
    expect(s.hero.level).toBe(1);
    expect(s.hero.hp).toBe(heroStats(s.hero).maxHp);
  });

  it('gives XP and gold for a kill, and levels up', () => {
    let s = newGame(1, 'Aria', 'mage');
    const before = s;
    s = reduce(s, { type: 'enemyDefeated', enemy: 'bandit' });
    expect(before.hero.kills).toBe(0); // never mutates
    expect(s.hero.kills).toBe(1);
    expect(s.hero.gold).toBe(15);
    for (let i = 0; i < 5; i++) s = reduce(s, { type: 'enemyDefeated', enemy: 'bandit' });
    expect(s.hero.level).toBeGreaterThan(1);
    expect(s.hero.xp).toBeLessThan(xpToNext(s.hero.level));
  });

  it('falling costs half your gold and restores health', () => {
    let s = newGame(1, 'Aria', 'ranger');
    s = { ...s, hero: { ...s.hero, gold: 40 } };
    s = reduce(s, { type: 'heroHit', damage: 9999 });
    expect(s.hero.gold).toBe(20);
    expect(s.hero.hp).toBe(heroStats(s.hero).maxHp);
  });

  it('round-trips a save and rejects junk', () => {
    const s = reduce(newGame(7, 'Aria', 'warrior'), { type: 'newDay' });
    expect(deserialize(serialize(s))).toEqual(s);
    expect(deserialize('not json')).toBeNull();
    expect(deserialize('{"version":99}')).toBeNull();
    expect(deserialize(null)).toBeNull();
  });
});
