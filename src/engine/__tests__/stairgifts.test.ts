/* What there is to be won on the King's Stair: each of them once, in order, and never lost or doubled however you go up. */
import { describe, expect, it } from '@jest/globals';
import { payFor, STAIR, startFrom, TOP_GOLD } from '../climb';
import { OUTFITS, SPELLS, STAFFS } from '../content';
import { battleStats, newGame, reduce } from '../game';
import { deserialize, serialize } from '../saveFormat';
import { giftAfter, giftAt, giftGold, giftWords, LADDER, MARK_POWER, marksOf, nextGifts, owedGifts, purseOf, rowAt, stepOf } from '../stairgifts';
import type { GameState, Hero, OutfitDef, OutfitId } from '../types';

const start = (more: Partial<Hero> = {}): GameState => {
  const s = newGame(1, 'Aria', 'fire');
  return { ...s, hero: { ...s.hero, licensed: true, gold: 0, ...more } };
};
const won = (s: GameState, from: number, to: number) => {
  for (let step = from; step <= to; step++) s = reduce(s, { type: 'stepWon', step });
  return s;
};
const over = (s: GameState, from: number, to: number) => reduce(s, { type: 'contractFinished', result: { contract: STAIR, victory: false, kills: 0, loot: 0, climb: { from, to } } });
const STEPS_WITH = [3, 5, 8, 10, 13, 15, 18, 20, 25, 30, 35, 40, 45];

describe('what’s on the King’s Stair', () => {
  it('has only things there are, on the steps it says, and always something further up', () => {
    const at: number[] = [];
    for (let s = giftAfter(0); s <= 45; s = giftAfter(s)) at.push(s);
    expect(at).toEqual(STEPS_WITH);
    for (const row of Object.values(LADDER)) {
      if ('form' in row) expect(OUTFITS[row.form].from).toBe('stair');
      if ('staff' in row) for (const id of row.staff) expect(STAFFS[id]).toBeTruthy();
      if ('scroll' in row) for (const id of row.scroll) expect(SPELLS[id] && !SPELLS[id].archived).toBeTruthy();
    }
    // (And every form that's only to be had there, is.)
    for (const o of Object.values(OUTFITS)) if (o.from === 'stair') expect(rowAt(stepOf(o.id)!)).toEqual({ form: o.id });
    expect([rowAt(25), rowAt(30), rowAt(31), rowAt(4)]).toEqual([{ purse: true }, { mark: true }, null, null]);
    for (const s of STEPS_WITH) for (const word of Object.values(giftWords(giftAt(start().hero, s)!))) expect(word).toBeTruthy();
  });

  it('gives each of them the moment its step’s won, once', () => {
    let s = start();
    const first = giftAt(s.hero, 3)!.id;
    s = won(s, 1, 2);
    expect(s.hero.gifts).toBeUndefined();
    s = won(s, 3, 3);
    expect(s.hero.spells).toContain(first);
    s = won(s, 4, 20);
    expect(Object.keys(s.hero.gifts!).map(Number)).toEqual([3, 5, 8, 10, 13, 15, 18, 20]);
    expect(s.hero.outfits).toEqual(expect.arrayContaining(['coldwarden', 'karrow', 'oldking', 'starself']));
    expect(s.hero.newGifts).toEqual([3, 5, 8, 10, 13, 15, 18, 20]);
    expect(s.hero.gold).toBe(0);
    // Fallen on the next: kept, told of on the slip, and not had again.
    const end = over(s, 1, 20);
    expect(end.lastPayout!.climb!.gifts).toEqual([3, 5, 8, 10, 13, 15, 18, 20]);
    expect(end.hero.newGifts).toBeUndefined();
    const again = over(won(end, 1, 20), 1, 20);
    expect(again.lastPayout!.climb!.gifts).toBeUndefined();
    for (const what of ['outfits', 'staffs', 'spells', 'gifts'] as const) expect(again.hero[what]).toEqual(end.hero[what]);
  });

  it('gives them at the end of the climb if it wasn’t told at the time', () => {
    const end = over(start(), 1, 5);
    expect(end.hero.outfits).toContain('coldwarden');
    expect(end.lastPayout!.climb!.gifts).toEqual([3, 5]);
  });

  it('owes a mage who’d been up there before for every step they’d won, whichever way they come for it', () => {
    const old = start({ stair: 12 });
    expect(owedGifts(old.hero)).toEqual([3, 5, 8, 10]);
    const taken = reduce(old, { type: 'claimStair' });
    expect(owedGifts(taken.hero)).toEqual([]);
    expect(taken.hero.newGifts).toBeUndefined();
    expect(taken.hero.outfits).toEqual(expect.arrayContaining(['coldwarden', 'karrow']));
    expect(reduce(taken, { type: 'claimStair' })).toBe(taken);
    // (Or straight back up it, from part of the way.)
    expect(startFrom(12)).toBe(11);
    const up = won(old, 11, 11);
    expect(Object.keys(up.hero.gifts!).map(Number)).toEqual([3, 5, 8, 10]);
    expect(Object.keys(won(up, 12, 13).hero.gifts!).map(Number)).toEqual([3, 5, 8, 10, 13]);
    expect(over(old, 11, 10).lastPayout!.climb!.gifts).toEqual([3, 5, 8, 10]);
  });

  it('gives gold for what’s had already, and says it will', () => {
    const all = 'staff' in LADDER[8] ? LADDER[8].staff : [];
    let s = start({ staffs: ['wand', ...all], outfits: ['wizard', 'coldwarden'] });
    // (All but the last of them: it's the last.)
    expect(giftAt(start({ staffs: ['wand', ...all.slice(0, -1)] }).hero, 8)).toEqual({ step: 8, kind: 'staff', id: all[all.length - 1] });
    expect([giftAt(s.hero, 5)!.instead, giftAt(s.hero, 8)!.instead]).toEqual([giftGold(5), giftGold(8)]);
    s = won(s, 1, 8);
    expect(s.hero.gold).toBe(giftGold(5) + giftGold(8));
    expect(s.hero.outfits.filter((o) => o === 'coldwarden')).toHaveLength(1);
    // (Told as it was, ever after; and what was won isn't said to have been had already.)
    expect(giftAt(s.hero, 8)!.instead).toBe(giftGold(8));
    expect(giftAt(s.hero, 3)!.instead).toBeUndefined();
  });

  it('says what’s next', () => {
    const next = (stair: number, more: Partial<Hero> = {}) => nextGifts(start({ stair, ...more }).hero, 3).map((g) => g.step);
    expect([next(0), next(9), next(10), next(25)]).toEqual([[3, 5, 8], [10, 13, 15], [13, 15, 18], [30, 35, 40]]);
    // (Part of the way up a climb that's not over, too.)
    expect(nextGifts(won(start(), 1, 5).hero, 1)[0]).toMatchObject({ step: 8, kind: 'staff' });
  });

  it('goes on past the table: gold and renown, and marks that make what’s from the Stair hit harder', () => {
    let s = won(start(), 1, 24);
    const { gold, renown } = s.hero;
    s = won(s, 25, 25);
    expect([s.hero.gold - gold, s.hero.renown - renown]).toEqual([purseOf(25).gold, purseOf(25).renown]);
    const wear = (st: GameState, outfit: OutfitId) => battleStats({ ...st.hero, renown: 0, loadout: { ...st.hero.loadout, outfit } }).power;
    const marked = won(s, 26, 40);
    expect(marksOf(marked.hero)).toBe(2);
    expect(wear(marked, 'oldking') / wear(s, 'oldking')).toBeCloseTo(1 + 2 * MARK_POWER, 2);
    expect(wear(marked, 'wizard')).toBe(wear(s, 'wizard'));
  });

  it('goes to what they really have while they’re only trying everything out', () => {
    let s = reduce(start({ stair: 0 }), { type: 'testing', on: true });
    expect(giftAt(s.hero, 5)!.instead).toBeUndefined();
    s = won(s, 1, 5);
    s = reduce(s, { type: 'testing', on: false });
    expect(s.hero.outfits).toEqual(['wizard', 'coldwarden']);
    expect(Object.keys(s.hero.gifts!).map(Number)).toEqual([3, 5]);
  });

  it('is kept in a save, and an old one without any of it still opens', () => {
    const s = won(start(), 1, 30);
    expect(deserialize(serialize(s))!.hero.gifts).toEqual(s.hero.gifts);
    const old = deserialize(serialize(start({ stair: 7 })))!;
    expect(old.hero.gifts).toBeUndefined();
    expect(owedGifts(old.hero)).toEqual([3, 5]);
  });

  it('still pays as it did', () => {
    const s = over(won(start({ stair: 9, gifts: { 3: 'x', 5: 'x', 8: 'x' } }), 10, 10), 1, 10);
    expect(s.hero.gold).toBe(payFor(1, 10).gold + TOP_GOLD);
  });

  it('has a form for everything that’s better at it than the ones that were for it', () => {
    const stats = ['hp', 'mana', 'ward', 'regen', 'speed', 'haste', 'power', 'leech', 'thorns'] as const;
    const of = (o: OutfitDef) => stats.map((k) => (o[k] as number | undefined) ?? 0);
    const stair = Object.values(OUTFITS).filter((o) => o.from === 'stair');
    const most = (list: OutfitDef[], i: number) => Math.max(...list.map((o) => of(o)[i]));
    const others = Object.values(OUTFITS).filter((o) => o.from !== 'stair');
    for (let i = 0; i < stats.length; i++) expect([stats[i], most(stair, i) >= most(others, i)]).toEqual([stats[i], true]);
    for (const o of others) expect([o.id, stair.some((s) => of(s).every((n, i) => n >= of(o)[i]))]).toEqual([o.id, true]);
  });
});
