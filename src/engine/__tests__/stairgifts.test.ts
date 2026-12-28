/* What there is to be won on the King's Stair: each of the hundred once, in order, and never lost or doubled however you
   go up; and what it all comes to. */
import { describe, expect, it } from '@jest/globals';
import { payFor, STAIR, startFrom, SUMMIT, TOP_GOLD } from '../climb';
import { OUTFITS, SPELLS, STAFFS } from '../content';
import { battleStats, newGame, reduce } from '../game';
import { BASE, grow } from '../levels';
import { deserialize, serialize } from '../saveFormat';
import { FORGED, forgedAt, forgedPower, GAINS, type GainId, gainsOf, giftAfter, giftAt, giftGold, type GiftRow, giftWords, isBig, isForged, LADDER, MARK_POWER, marksOf, nextAndBig, nextGifts, owedGifts, perksOf, PERKS_UP, powerOf, purseOf, rowAt, stepOf, titled, TITLES, titlesOf, TOP, TRAILS, trailsOf } from '../stairgifts';
import type { GameState, Hero, OutfitDef, OutfitId, StaffId } from '../types';

const start = (more: Partial<Hero> = {}): GameState => {
  const s = newGame(1, 'Aria', 'fire');
  return { ...s, hero: { ...s.hero, licensed: true, gold: 0, ...more } };
};
const won = (s: GameState, from: number, to: number) => {
  for (let step = from; step <= to; step++) s = reduce(s, { type: 'stepWon', step });
  return s;
};
const over = (s: GameState, from: number, to: number) => reduce(s, { type: 'contractFinished', result: { contract: STAIR, victory: false, kills: 0, loot: 0, climb: { from, to } } });
const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const kindOf = (r: GiftRow) => Object.keys(r)[0];

describe('what’s on the King’s Stair', () => {
  it('has something on every one of the first hundred steps, and only things there are', () => {
    expect([TOP, SUMMIT]).toEqual([100, 100]);
    for (const step of upTo(TOP)) {
      const row = rowAt(step)!;
      expect(row).toBe(LADDER[step]);
      if ('form' in row) expect(OUTFITS[row.form].from).toBe('stair');
      if ('staff' in row) for (const id of row.staff) expect(STAFFS[id]).toBeTruthy();
      if ('scroll' in row) for (const id of row.scroll) expect(SPELLS[id] && !SPELLS[id].archived).toBeTruthy();
      if ('forge' in row && row.forge !== 'all') for (const id of row.forge) expect(FORGED[id]).toBeGreaterThan(STAFFS[id].power);
      if ('gain' in row) expect(GAINS[row.gain]).toBeTruthy();
      if ('perk' in row) expect(PERKS_UP[row.perk]).toBeTruthy();
      if ('trail' in row) expect(TRAILS[row.trail]).toBeTruthy();
      if ('title' in row) expect(TITLES[row.title!]).toBeTruthy();
      // (Every fifth's a big one, and nothing else is.)
      expect([step, 'form' in row || 'staff' in row || 'forge' in row || step === 40 || step === 90]).toEqual([step, isBig(step)]);
    }
    // (And every form that's only to be had there, is; and every weapon has a step it's made over at.)
    for (const o of Object.values(OUTFITS)) if (o.from === 'stair') expect(rowAt(stepOf(o.id)!)).toMatchObject({ form: o.id });
    for (const id of Object.keys(STAFFS) as StaffId[]) expect(isBig(forgedAt(id))).toBe(true);
  });

  it('never has two alike in a row, or two that say the same', () => {
    const said = new Set<string>();
    for (const step of upTo(TOP)) {
      const row = LADDER[step];
      if (step > 1 && kindOf(row) === kindOf(LADDER[step - 1])) expect([step, isBig(step) || isBig(step - 1)]).toEqual([step, true]);
      const { name, kind, line } = giftWords(giftAt(start().hero, step)!);
      expect([name, kind, line].every(Boolean)).toBe(true);
      if (kindOf(row) !== 'purse') {
        expect([step, said.has(name)]).toEqual([step, false]);
        said.add(name);
      }
      expect(`${name} ${line}`).not.toMatch(/—|undefined|NaN/);
    }
    // (Two of the same gain are never one after the other, either.)
    const gains = upTo(TOP).flatMap((n) => ('gain' in LADDER[n] ? [(LADDER[n] as { gain: string }).gain] : []));
    for (let i = 1; i < gains.length; i++) expect(gains[i]).not.toBe(gains[i - 1]);
    // (And later ones of a sort are never worth less than earlier ones.)
    for (const id of Object.keys(GAINS)) {
      const by = upTo(TOP).flatMap((n) => { const r = LADDER[n]; return 'gain' in r && r.gain === id ? [r.by] : []; });
      expect(by).toEqual([...by].sort((a, b) => a - b));
    }
  });

  it('gives each of them the moment its step’s won, once', () => {
    let s = start();
    for (const step of upTo(TOP)) {
      expect(nextGifts(s.hero, 1)[0].step).toBe(step);
      s = won(s, step, step);
      expect(s.hero.gifts![step]).toBeTruthy();
      expect(Object.keys(s.hero.gifts!)).toHaveLength(step);
    }
    expect(s.hero.outfits).toEqual(expect.arrayContaining(['coldwarden', 'karrow', 'oldking', 'starself', 'kingsfear']));
    // Fallen on the next: kept, told of on the slip, and not had again.
    const end = over(s, 1, TOP);
    expect(end.lastPayout!.climb!.gifts).toEqual(upTo(TOP));
    expect(end.hero.newGifts).toBeUndefined();
    const again = over(won(end, 1, TOP), 1, TOP);
    expect(again.lastPayout!.climb!.gifts).toBeUndefined();
    for (const what of ['outfits', 'staffs', 'spells', 'gifts', 'forged'] as const) expect(again.hero[what]).toEqual(end.hero[what]);
    expect(new Set(end.hero.staffs).size).toBe(end.hero.staffs.length);
  });

  it('gives them at the end of the climb if it wasn’t told at the time', () => {
    const end = over(start(), 1, 10);
    expect(end.hero.outfits).toContain('coldwarden');
    expect(end.lastPayout!.climb!.gifts).toEqual(upTo(10));
  });

  it('owes a mage who’d been up there before for every step they’d won, whichever way they come for it', () => {
    const old = start({ stair: 57 });
    expect(owedGifts(old.hero)).toEqual(upTo(57));
    const taken = reduce(old, { type: 'claimStair' });
    expect(owedGifts(taken.hero)).toEqual([]);
    expect(taken.hero.newGifts).toBeUndefined();
    expect(taken.hero.outfits).toEqual(expect.arrayContaining(['coldwarden', 'karrow', 'oldking']));
    // (One line about it in the log, not fifty-seven.)
    expect(taken.log.length - old.log.length).toBe(1);
    expect(reduce(taken, { type: 'claimStair' })).toBe(taken);
    // (Or straight back up it, from part of the way.)
    expect(startFrom(57)).toBe(56);
    expect(Object.keys(won(old, 56, 56).hero.gifts!)).toHaveLength(57);
    expect(over(old, 56, 55).lastPayout!.climb!.gifts).toEqual(upTo(57));
  });

  it('gives gold for what’s had already, and says it will', () => {
    const all = 'staff' in LADDER[20] ? LADDER[20].staff : [];
    let s = start({ staffs: ['wand', ...all], outfits: ['wizard', 'coldwarden'], stair: 9, gifts: Object.fromEntries(upTo(9).map((n) => [n, 'x'])) });
    // (All but the last of them: it's the last.)
    expect(giftAt(start({ staffs: ['wand', ...all.slice(0, -1)] }).hero, 20)).toEqual({ step: 20, kind: 'staff', id: all[all.length - 1] });
    expect([giftAt(s.hero, 10)!.instead, giftAt(s.hero, 20)!.instead]).toEqual([giftGold(10), giftGold(20)]);
    s = won(s, 10, 10);
    expect(s.hero.gold).toBe(giftGold(10));
    expect(s.hero.outfits.filter((o) => o === 'coldwarden')).toHaveLength(1);
    // (Told as it was, ever after; and what was won isn't said to have been had already.)
    expect(giftAt(s.hero, 10)!.instead).toBe(giftGold(10));
    expect(giftAt(won(start(), 1, 10).hero, 10)!.instead).toBeUndefined();
  });

  it('says what’s next, and the next big one, all the way to the top and past it', () => {
    const next = (stair: number) => nextAndBig(start({ stair }).hero).map((g) => g.step);
    expect([next(0), next(4), next(5), next(98), next(99), next(100), next(105)]).toEqual([[1, 5], [5, 10], [6, 10], [99, 100], [100, 105], [105, 110], [110, 115]]);
    expect([rowAt(101), rowAt(105), rowAt(110), giftAfter(100)]).toEqual([null, { purse: true }, { mark: true }, 105]);
  });

  it('makes over a weapon they’ve got; and gives them one they haven’t, made over already', () => {
    const bow = (hero: Hero) => battleStats({ ...hero, gifts: undefined, loadout: { ...hero.loadout, staff: 'dawnbow' } }).power;
    const has = start({ staffs: ['wand', 'dawnbow'] });
    const hasnt = start();
    expect([giftAt(has.hero, 5)!.fresh, giftAt(hasnt.hero, 5)!.fresh]).toEqual([undefined, ['dawnbow']]);
    const [a, b] = [won(has, 1, 5), won(hasnt, 1, 5)];
    for (const s of [a, b]) {
      expect(s.hero.staffs).toEqual(['wand', 'dawnbow']);
      expect(isForged(s.hero, 'dawnbow')).toBe(true);
      expect(isForged(s.hero, 'wand')).toBe(false);
      expect(bow(s.hero) / bow(has.hero)).toBeCloseTo((100 + FORGED.dawnbow!) / (100 + STAFFS.dawnbow.power), 1);
    }
    // (The two at once, when they've only got the one of them; and then everything there is.)
    const two = won(start({ staffs: ['wand', 'dawnmirror'] }), 80, 80).hero;
    expect([isForged(two, 'dawnmirror'), isForged(two, 'heartstrings'), two.staffs.includes('heartstrings')]).toEqual([true, true, true]);
    // (And there's nothing left to make over that they'd been given made over already.)
    const last = upTo(TOP).filter((n) => 'forge' in LADDER[n]).pop()!;
    expect(LADDER[last]).toEqual({ forge: 'all' });
    const all = won(start(), last, last).hero;
    for (const s of Object.values(STAFFS)) expect(powerOf(all, s.id)).toBeGreaterThan(s.power);
    // (Up with the best there is, and no further.)
    for (const s of Object.values(STAFFS)) expect(forgedPower(s, true)).toBeLessThanOrEqual(60);
    // The King's Forge does something for the ones that were forged on the way up, too.
    for (const [id, p] of Object.entries(FORGED)) expect(powerOf(all, id as keyof typeof STAFFS)).toBeGreaterThan(p!);
  });

  it('adds up to no more than it’s meant to, and less than would spoil everything else', () => {
    const all = won(start(), 1, 200).hero;
    const g = gainsOf(all);
    for (const id of Object.keys(GAINS) as GainId[]) {
      expect(g[id]).toBeCloseTo(GAINS[id].most);
      const bare = upTo(TOP).reduce((n, s) => { const r = LADDER[s]; return n + ('gain' in r && r.gain === id ? r.by : 0); }, 0);
      expect(bare).toBeLessThanOrEqual(GAINS[id].most + 1e-9);
    }
    const of = (hero: Hero) => battleStats({ ...hero, level: 100, forged: undefined, loadout: { staff: 'archstaff', outfit: 'wizard', spells: [] } });
    const [now, before] = [of(all), of({ ...all, gifts: undefined })];
    const harm = now.power / before.power / (now.rate / before.rate);
    const lasts = now.maxHp / before.maxHp / (1 - now.guard!);
    expect(harm).toBeCloseTo(1.24, 1);
    expect(lasts).toBeCloseTo(1.39, 1);
    expect(perksOf(all)).toEqual({ head: 3, again: 4, wide: 1, life: 1, rest: 2, key: 1 });
  });

  it('gives you a trail and a title to go about in, and lets you say no', () => {
    const s = won(start(), 1, 14);
    expect(trailsOf(s.hero)).toEqual(['embers', 'snow']);
    expect(titlesOf(s.hero)).toEqual(['uninvited']);
    expect([s.hero.appearance!.trail, titled(s.hero)]).toEqual(['embers', 'Aria the Uninvited']);
    const plain = reduce(s, { type: 'setAppearance', appearance: { title: null, trail: null } });
    const on = won(plain, 15, 27).hero;
    expect([titled(on), on.appearance!.trail]).toEqual(['Aria', null]);
    expect(titled(won(plain, 100, 100).hero)).toBe('Aria Who Scared the King');
  });

  it('goes on past the top: gold and renown, and marks that make what’s from the Stair hit harder', () => {
    let s = won(start(), 1, 104);
    const { gold, renown } = s.hero;
    s = won(s, 105, 105);
    expect([s.hero.gold - gold, s.hero.renown - renown]).toEqual([purseOf(105).gold, purseOf(105).renown]);
    const wear = (st: GameState, outfit: OutfitId) => battleStats({ ...st.hero, renown: 0, loadout: { ...st.hero.loadout, outfit } }).power;
    const marked = won(s, 106, 120);
    expect(marksOf(marked.hero)).toBe(2);
    // (A share of what their level gives them, on the sum of the rest.)
    expect(wear(marked, 'oldking') - wear(s, 'oldking')).toBeCloseTo(2 * MARK_POWER * BASE.attack * grow(s.hero.level), -0.31);
    expect(wear(marked, 'wizard')).toBe(wear(s, 'wizard'));
  });

  it('goes to what they really have while they’re only trying everything out', () => {
    let s = reduce(start({ stair: 0 }), { type: 'testing', on: true });
    expect(giftAt(s.hero, 10)!.instead).toBeUndefined();
    s = won(s, 1, 10);
    s = reduce(s, { type: 'testing', on: false });
    expect(s.hero.outfits).toEqual(['wizard', 'coldwarden']);
    expect(s.hero.staffs).toEqual(['wand', 'dawnbow']);
    expect(Object.keys(s.hero.gifts!).map(Number)).toEqual(upTo(10));
  });

  it('is kept in a save, and an old one without any of it still opens', () => {
    const s = won(start(), 1, 120);
    const back = deserialize(serialize(s))!.hero;
    expect([back.gifts, back.forged, back.appearance]).toEqual([s.hero.gifts, s.hero.forged, s.hero.appearance]);
    const old = deserialize(serialize(start({ stair: 7 })))!;
    expect([old.hero.gifts, old.hero.forged]).toEqual([undefined, undefined]);
    expect(owedGifts(old.hero)).toEqual(upTo(7));
    expect(battleStats(old.hero)).toEqual(battleStats(start().hero));
  });

  it('still pays as it did', () => {
    const s = over(won(start({ stair: 9, outfits: ['wizard'], gifts: Object.fromEntries(upTo(9).map((n) => [n, 'x'])) }), 10, 10), 1, 10);
    expect(s.hero.gold).toBe(payFor(1, 10).gold + TOP_GOLD);
  });

  it('has a form for everything that’s better at it than the ones that were for it, and one that’s better than all of them', () => {
    const stats = ['hp', 'mana', 'defense', 'regen', 'speed', 'haste', 'power', 'leech', 'thorns'] as const;
    const of = (o: OutfitDef) => stats.map((k) => (o[k] as number | undefined) ?? 0);
    const last = OUTFITS.kingsfear;
    const stair = Object.values(OUTFITS).filter((o) => o.from === 'stair' && o !== last);
    const others = Object.values(OUTFITS).filter((o) => o.from !== 'stair');
    const most = (list: OutfitDef[], i: number) => Math.max(...list.map((o) => of(o)[i]));
    for (let i = 0; i < stats.length; i++) {
      expect([stats[i], most(stair, i) >= most(others, i)]).toEqual([stats[i], true]);
      expect([stats[i], of(last)[i] > most([...stair, ...others], i)]).toEqual([stats[i], true]);
    }
    for (const o of others) expect([o.id, stair.some((s) => of(s).every((n, i) => n >= of(o)[i]))]).toEqual([o.id, true]);
  });
});
