/* Sky fishing: what comes up, what it costs, and who's told about it. */
import { describe, expect, it } from '@jest/globals';
import { SPELLS } from '../content';
import { BAIT_IDS, BAITS, bottled, type Catch, catchWords, dockGoal, JUNK, MEET_REED, MOST, odds, powerOf, reedSays, ROD_IDS, rollCatch, RODS, sellsAt, skillOf, TIN, TOP_SKILL, waitFor, xpOf } from '../fishing';
import { newGame, reduce, xpToNext } from '../game';
import { following, trackedGoal } from '../goal';
import { rng } from '../rng';
import { deserialize, serialize } from '../saveFormat';
import type { GameState, Hero } from '../types';

const start = (over: Partial<Hero> = {}): GameState => {
  const s = newGame(1, 'Aria', 'fire');
  return { ...s, hero: { ...s.hero, licensed: true, housed: true, pets: { emberbear: 0 }, pet: 'emberbear', petroom: { emberbear: 'baby' }, gold: 10000, ...over } };
};
const ready = (over: Partial<Hero> = {}) => reduce(start(over), { type: 'firstRod' });
/** Somebody who's been at it for as long as there is to be. */
const old = (over: Partial<Hero> = {}): GameState => {
  const s = ready(over);
  return { ...s, hero: { ...s.hero, fishing: { ...s.hero.fishing!, skill: 9999 } } };
};

describe('what comes up', () => {
  it('is something for the pets the first time, whatever the dice say', () => {
    for (let n = 0; n < 50; n++) expect(rollCatch(ready().hero, rng(n))).toEqual({ kind: 'snack', snack: 'biscuit' });
  });
  it('is better with more luck, and never a sure thing', () => {
    for (let k = 1; k < MOST; k++) {
      const [a, b] = [odds(k), odds(k + 1)];
      for (const good of ['tart', 'cake', 'scroll'] as const) expect(b[good]).toBeGreaterThan(a[good]);
      expect(b.junk).toBeLessThan(a.junk);
      for (const n of Object.values(b)) expect(n).toBeGreaterThan(0);
    }
  });
  it('never has the same dud, or a bottle, twice running', () => {
    const random = rng(4);
    const { hero } = ready();
    const seasoned = { ...hero, fishing: { ...hero.fishing!, caught: 9 } };
    let last: Catch | null = null;
    let scrolls = 0;
    for (let n = 0; n < 6000; n++) {
      const c = rollCatch(seasoned, random, last);
      if (last?.kind === 'junk' && c.kind === 'junk') expect(c.junk).not.toBe(last.junk);
      if (last?.kind === 'scroll') expect(c.kind).not.toBe('scroll');
      if (c.kind === 'scroll') scrolls++;
      last = c;
    }
    expect(scrolls).toBeGreaterThan(100);
  });
  it('is only ever a scroll that a teacher sells, that you haven’t got, and low ones far more often', () => {
    const random = rng(9);
    const ranks = [0, 0, 0, 0, 0, 0];
    for (let n = 0; n < 4000; n++) {
      const s = SPELLS[bottled(['firebolt'], random)!];
      expect([s.id === 'firebolt', !!s.secret, !!s.archived, s.price > 0]).toEqual([false, false, false, true]);
      ranks[s.rank]++;
    }
    expect(ranks[0] + ranks[1]).toBeGreaterThan(3500);
    expect(ranks[2]).toBeGreaterThan(ranks[3]);
    expect([ranks[4], ranks[5]]).toEqual([0, 0]);
  });
  it('doesn’t get better spells once the plain ones are all known, and has coins in the bottle when there’s nothing left', () => {
    const plain = Object.values(SPELLS).filter((s) => s.rank < 2).map((s) => s.id);
    const random = rng(1);
    const got = Array.from({ length: 2000 }, () => bottled(plain, random)).filter(Boolean).length;
    expect(got / 2000).toBeLessThan(0.1);
    const all = Object.values(SPELLS).map((s) => s.id);
    expect(bottled(all, random)).toBeNull();
    const { hero } = ready({ spells: all });
    const seen = new Set(Array.from({ length: 3000 }, () => rollCatch({ ...hero, fishing: { ...hero.fishing!, caught: 3 } }, random).kind));
    expect(seen.has('scroll')).toBe(false);
  });
  it('has something to say for itself, in words that fit', () => {
    const all: Catch[] = [...(['biscuit', 'tart', 'cake'] as const).map((snack) => ({ kind: 'snack' as const, snack })), ...JUNK.map((j) => ({ kind: 'junk' as const, junk: j.id })), { kind: 'gold', gold: 9 }, { kind: 'gold', gold: 60, bottle: true }, { kind: 'scroll', spell: 'fireball' }];
    for (const c of all) {
      const { name, line } = catchWords(c);
      expect(name.length).toBeLessThan(28);
      expect(line.length).toBeLessThan(75);
      expect(name + line).not.toMatch(/['"—]/);
    }
  });
});

describe('what you’ve got to fish with', () => {
  it('starts with a rod for nothing, given once', () => {
    const s = ready();
    expect(s.hero.fishing).toEqual({ rods: ['spare'], rod: 'spare' });
    expect(reduce(s, { type: 'firstRod' })).toBe(s);
    expect(s.hero.gold).toBe(10000);
  });
  it('keeps what you catch, and a catch eats one bait', () => {
    let s = reduce(ready(), { type: 'buyBait', id: 'crumbs' });
    expect(s.hero.fishing).toMatchObject({ bait: 'crumbs', baits: { crumbs: TIN } });
    s = reduce(s, { type: 'caught', what: { kind: 'snack', snack: 'tart' } });
    expect(s.hero.snacks?.tart).toBe(1);
    expect(s.hero.fishing).toMatchObject({ caught: 1, baits: { crumbs: TIN - 1 } });
    for (let n = 1; n < TIN; n++) s = reduce(s, { type: 'caught', what: { kind: 'junk', junk: 'boot' } });
    expect([s.hero.fishing!.bait, powerOf(s.hero.fishing)]).toEqual([undefined, { lure: 1, luck: 1 }]);
    const gold = s.hero.gold;
    s = reduce(s, { type: 'caught', what: { kind: 'gold', gold: 12 } });
    expect(s.hero.gold).toBe(gold + 12);
    s = reduce(s, { type: 'caught', what: { kind: 'scroll', spell: 'frostshard' } });
    expect(s.hero.spells).toContain('frostshard');
  });
  it('is nothing without a rod', () => {
    const s = start();
    for (const a of [{ type: 'caught', what: { kind: 'gold', gold: 9 } }, { type: 'buyRod', id: 'willow' }, { type: 'buyBait', id: 'jam' }, { type: 'tackle', bait: 'jam' }] as const) expect(reduce(s, a)).toBe(s);
  });
  it('is bought once, kept, and changed whenever you like; and not without the gold', () => {
    let s = reduce(old(), { type: 'buyRod', id: 'copper' });
    expect([s.hero.gold, s.hero.fishing!.rod]).toEqual([10000 - RODS.copper.price, 'copper']);
    expect(reduce(s, { type: 'buyRod', id: 'copper' })).toBe(s);
    s = reduce(s, { type: 'tackle', rod: 'spare' });
    expect(s.hero.fishing).toMatchObject({ rod: 'spare', rods: ['spare', 'copper'] });
    expect(reduce(s, { type: 'tackle', rod: 'starline' })).toBe(s);
    const poor = old({ gold: 5 });
    for (const id of ROD_IDS) expect(reduce(poor, { type: 'buyRod', id })).toBe(poor);
    for (const id of BAIT_IDS) expect(reduce(poor, { type: 'buyBait', id })).toBe(poor);
    let b = reduce(old(), { type: 'buyBait', id: 'jam' });
    b = reduce(b, { type: 'tackle', bait: null });
    expect([b.hero.fishing!.bait, b.hero.fishing!.baits]).toEqual([undefined, { jam: TIN }]);
  });
  it('is worth having: every rod’s better than the free one, no two alike, and the waits stay sensible', () => {
    const seen = ROD_IDS.map((id) => `${RODS[id].lure}/${RODS[id].luck}`);
    expect(new Set(seen).size).toBe(ROD_IDS.length);
    for (const id of ROD_IDS.slice(1)) expect(RODS[id].lure + RODS[id].luck).toBeGreaterThan(2);
    for (const rod of ROD_IDS) for (const bait of BAIT_IDS) {
      const p = powerOf({ rods: [rod], rod, bait, baits: { [bait]: 1 } });
      expect(Math.max(p.lure, p.luck)).toBeLessThanOrEqual(MOST);
      expect(p.lure + p.luck).toBeGreaterThan(RODS[rod].lure + RODS[rod].luck);
      const [a, b] = waitFor(p.lure);
      expect(a).toBeGreaterThan(3);
      expect(b).toBeGreaterThan(a + 3);
    }
    for (const id of BAIT_IDS) expect(BAITS[id].lure + BAITS[id].luck).toBeGreaterThan(0);
  });
});

describe('being good at it', () => {
  const cast = (s: GameState, n: number, random: () => number) => {
    let last: Catch | null = null;
    for (let k = 0; k < n; k++) s = reduce(s, { type: 'caught', what: (last = rollCatch(s.hero, random, last)) });
    return s;
  };
  it('comes of fishing and nothing else: all the gold there is won’t buy the best rod', () => {
    const rich = ready({ gold: 1e6, level: 60, renown: 40000 });
    for (const id of ROD_IDS.slice(1)) expect(reduce(rich, { type: 'buyRod', id })).toBe(rich);
    expect(reduce(rich, { type: 'buyBait', id: 'jam' })).toBe(rich);
    expect(reduce(rich, { type: 'buyBait', id: 'crumbs' })).not.toBe(rich);
    // (The first of them after a few minutes; the last after an hour or so, and never by luck.)
    for (let n = 0; n < 12; n++) {
      expect(skillOf(cast(rich, 7, rng(n)).hero.fishing).level).toBeGreaterThanOrEqual(2);
      expect(skillOf(cast(rich, 100, rng(n)).hero.fishing).level).toBeLessThan(RODS.starline.skill);
      const s = cast(rich, 230, rng(n));
      expect(reduce(s, { type: 'buyRod', id: 'starline' }).hero.fishing!.rod).toBe('starline');
    }
  });
  it('goes up a level at a time to the top, with something new for sale along the way, and says how far there is to go', () => {
    let was = skillOf({ rods: ['spare'], rod: 'spare' });
    expect(was).toEqual({ level: 1, into: 0, need: 40 });
    for (let n = 1; n < 3000; n++) {
      const now = skillOf({ rods: ['spare'], rod: 'spare', skill: n });
      expect([0, 1]).toContain(now.level - was.level);
      if (now.need) expect(now.into).toBeLessThan(now.need);
      was = now;
    }
    expect(was).toEqual({ level: TOP_SKILL, into: 0, need: 0 });
    expect(sellsAt(1)).toEqual([]);
    expect(Array.from({ length: TOP_SKILL }, (_, i) => sellsAt(i + 1)).flat()).toHaveLength(ROD_IDS.length - 1 + BAIT_IDS.length - 1);
  });
  it('counts what was caught before anybody was counting, and takes no rod back', () => {
    const s = ready();
    const before: GameState = { ...s, hero: { ...s.hero, fishing: { rods: ['spare', 'starline'], rod: 'spare', caught: 30 } } };
    expect(skillOf(before.hero.fishing).level).toBe(4);
    expect(reduce(before, { type: 'tackle', rod: 'starline' }).hero.fishing!.rod).toBe('starline');
  });
  it('is worth some XP, which can come to a level, and never what fighting is', () => {
    const s = ready({ level: 1, xp: xpToNext(1) - 1 });
    const up = reduce(s, { type: 'caught', what: { kind: 'snack', snack: 'biscuit' } });
    expect([up.hero.level, up.hero.xp, up.hero.fishing!.last]).toEqual([2, 5, { xp: 6, level: 2 }]);
    // (A minute of it at the very best there is, against a minute of the least of the fights: 70 for winning, and what's killed on the way, in four or five.)
    const [a, b] = waitFor(MOST);
    const minute = (skill: number, luck: number, wait: number) => {
      const o = odds(luck);
      const each = (Object.keys(o) as (keyof typeof o)[]).map((k) => o[k] * xpOf(k === 'scroll' ? { kind: k, spell: 'spark' } : k === 'gold' ? { kind: k, gold: 1 } : k === 'junk' ? { kind: k, junk: 'boot' } : { kind: 'snack', snack: k }, skill));
      return (each.reduce((x, y) => x + y, 0) / Object.values(o).reduce((x, y) => x + y, 0)) * (60 / (wait + 5));
    };
    expect(minute(1, 1, 19.5)).toBeLessThan(20);
    expect(minute(TOP_SKILL, MOST, (a + b) / 2)).toBeLessThan(180); // (The top contracts are 2000 and up.)
    expect(minute(TOP_SKILL, MOST, (a + b) / 2)).toBeGreaterThan(60);
  });
});

describe('being sent there', () => {
  it('waits its turn: a pet, a room at Lantern House, and nothing more pressing', () => {
    expect(dockGoal(start({ housed: false }).hero)).toBeNull();
    expect(dockGoal(start({ pets: undefined, pet: null }).hero)).toBeNull();
    expect(dockGoal(ready().hero)).toBeNull();
    expect(dockGoal(start().hero)!.who).toBe('reed');
    // (The story, or a lesson, stays where it was.)
    expect(trackedGoal(start().hero)?.who).not.toBe('reed');
    // (And Mr. Tuck's before it.)
    const untold = start({ petroom: undefined, todock: true }).hero;
    expect(trackedGoal(untold)?.who).not.toBe('reed');
  });
  it('can be followed instead, and lets go again once you’ve a rod or you’ve picked something else', () => {
    // (Nothing in the way but the story.)
    const free = start({ shaping: 3, tracked: undefined });
    let s: GameState = { ...free, hero: { ...free.hero, bag: free.hero.bag } };
    if (following(s.hero).ids.length) {
      s = reduce(s, { type: 'track', id: 'dock' });
      expect(trackedGoal(s.hero)?.who).toBe('reed');
      const { ids, at } = following(s.hero);
      expect(ids[at]).toBe('dock');
      expect(trackedGoal(reduce(s, { type: 'track', id: 'story' }).hero)?.who).not.toBe('reed');
      expect(trackedGoal(reduce(s, { type: 'firstRod' }).hero)?.who).not.toBe('reed');
    }
    expect(following(s.hero).ids).toContain('dock');
  });
});

describe('Reed', () => {
  it('never questioned it', () => {
    const at = MEET_REED.findIndex((l) => l.who === 'you' && l.text.includes('who’s putting scrolls in bottles?'));
    expect(MEET_REED[at + 1].text).toBe('…');
    expect(MEET_REED[at + 2].text).toBe('You know… I don’t know. That’s a good question. I never questioned it.');
  });
  it('keeps it short, and says nothing that’s to come later in the story', () => {
    const { hero } = ready();
    const all = [...MEET_REED.map((l) => l.text), ...Array.from({ length: 12 }, (_, n) => reedSays({ ...hero, fishing: { ...hero.fishing!, caught: 3 } }, n)), reedSays(hero, 0)];
    for (const t of all) {
      expect(t.length).toBeLessThan(135);
      expect(t).not.toMatch(/King|Emeric|["'—]/);
    }
  });
});

describe('a save', () => {
  it('from before any of this still loads, and one with it in keeps it', () => {
    const before = start();
    expect(deserialize(serialize(before))!.hero.fishing).toBeUndefined();
    const s = reduce(reduce(old(), { type: 'buyRod', id: 'heron' }), { type: 'buyBait', id: 'pennies' });
    expect(deserialize(serialize(s))!.hero.fishing).toEqual(s.hero.fishing);
  });
  it('made in testing mode ends with what was really caught, and nothing else', () => {
    let s = reduce(ready(), { type: 'testing', on: true });
    const gold = s.hero.gold;
    s = reduce(s, { type: 'caught', what: { kind: 'snack', snack: 'cake' } });
    s = reduce(s, { type: 'caught', what: { kind: 'scroll', spell: 'frostshard' } });
    s = reduce(s, { type: 'caught', what: { kind: 'gold', gold: 10 } });
    s = reduce(s, { type: 'testing', on: false });
    expect([s.hero.snacks?.cake, s.hero.spells.includes('frostshard'), s.hero.gold - gold, s.hero.fishing!.caught]).toEqual([1, true, 10, 3]);
    expect(s.hero.spells.length).toBe(ready().hero.spells.length + 1);
  });
});
