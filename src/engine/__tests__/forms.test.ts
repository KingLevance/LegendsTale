import { describe, expect, it } from '@jest/globals';
import { OUTFITS } from '../content';
import { bimSays, canLayer, lessonFor, lessonGoal, STARTERS } from '../forms';
import { newGame, reduce } from '../game';
import { trackedGoal } from '../goal';
import type { GameState } from '../types';

const start = (): GameState => reduce(newGame(3, 'Aria', 'fire'), { type: 'licensed', passed: true });

describe('changing shape', () => {
  it('is taught in two goes, with a dummy to try it on in between', () => {
    expect(lessonFor(newGame(3, 'Aria', 'fire').hero)).toBeNull(); // (not before they've a license)
    // (They're sent to see their room before they're sent to Bim.)
    let s = reduce(start(), { type: 'housed' });
    expect(lessonFor(s.hero)).toBe('first');
    expect(trackedGoal(s.hero)?.who).toBe('bim');
    // Only from the three he starts people on, and not without picking.
    expect(reduce(s, { type: 'lesson' })).toBe(s);
    expect(reduce(s, { type: 'lesson', pick: 'warchief' })).toBe(s);
    s = reduce(s, { type: 'lesson', pick: 'witch' });
    expect(s.hero).toMatchObject({ shaping: 1, outfits: ['wizard', 'witch'], loadout: { outfit: 'witch' }, gold: start().hero.gold });
    expect([lessonFor(s.hero), trackedGoal(s.hero)?.who, canLayer(s.hero)]).toEqual([null, 'yard', false]);
    s = reduce(s, { type: 'lesson' });
    expect([lessonFor(s.hero), trackedGoal(s.hero)?.who]).toEqual(['second', 'bim']);
    s = reduce(s, { type: 'lesson' });
    expect([lessonFor(s.hero), lessonGoal(s.hero), canLayer(s.hero)]).toEqual([null, null, true]);
    expect(reduce(s, { type: 'lesson' })).toBe(s);
  });

  it('shows you as your new shape, whatever look you had on over the last', () => {
    let s = reduce(start(), { type: 'setAppearance', appearance: { outfit: 'wizard', skin: '#8d5a3a' } });
    expect(canLayer(s.hero)).toBe(true); // (they were doing it already)
    s = reduce(s, { type: 'lesson', pick: 'duelist' });
    expect(s.hero.appearance).toMatchObject({ outfit: null, skin: '#8d5a3a' });
  });

  it('keeps what’s learned while testing, and starts everyone on something that’s free to anybody', () => {
    let s = reduce(reduce(start(), { type: 'testing', on: true }), { type: 'lesson', pick: 'wayfarer' });
    expect(s.hero.loadout.outfit).toBe('wayfarer');
    s = reduce(s, { type: 'testing', on: false });
    expect(s.hero).toMatchObject({ shaping: 1, outfits: ['wizard', 'wayfarer'] });
    for (const id of STARTERS) expect(OUTFITS[id]).toMatchObject({ from: 'shop', rank: 0 });
  });

  it('has Bim know who the King was only once everybody does', () => {
    const { hero } = start();
    expect(bimSays(hero)).not.toContain('Nine kings');
    expect(bimSays({ ...hero, story: { clues: [], met: 0, beaten: 0, ending: 'sit' } as never })).not.toContain('Nine kings');
    // (And that there's a better class of shape about, once there's somewhere to get one.)
    const after = { ...hero, story: { clues: [], met: 0, beaten: 0, ending: 'overthrow' } as never };
    expect(bimSays({ ...after, stair: 1 })).toContain('King’s Stair');
    expect(bimSays({ ...after, stair: 5, outfits: ['wizard', 'knight', 'coldwarden'] })).toContain('from me');
    expect(bimSays({ ...after, stair: 2 })).toContain('Nine kings');
  });

  it('gives you a reason to change out of the ones you start on: every rank of form makes your magic stronger', () => {
    const all = Object.values(OUTFITS);
    const most = (rank: number) => Math.max(...all.filter((o) => o.rank === rank).map((o) => o.power));
    const least = (rank: number) => Math.min(...all.filter((o) => o.rank === rank).map((o) => o.power));
    expect(most(0)).toBe(0);
    for (let r = 1; r <= 4; r++) expect(least(r)).toBeGreaterThan(least(r - 1) + 0.02);
    for (let r = 1; r <= 5; r++) expect(most(r)).toBeGreaterThan(most(r - 1));
  });
});
