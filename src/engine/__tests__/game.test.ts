import { describe, expect, it } from '@jest/globals';
import { CONTRACT_BY_ID, CONTRACTS, DYES, SKIN_TONES, FREE_GEAR, HUNTS, OUTFITS, RANKS, SPELLS, STAFFS } from '../content';
import { seenAs, spoilsOf, scrollFor, spellLock, appearanceOf, battleStats, contractLock, DEFAULT_APPEARANCE, newGame, nextRank, rankOf, reduce, resonanceOf, robeColorOf, xpToNext } from '../game';
import { BASE } from '../levels';
import { CLUES, gateReady } from '../story';
import { deserialize, serialize } from '../saveFormat';
import type { GameState } from '../types';

const win = (s: GameState, contract: string, kills = 10) => reduce(s, { type: 'contractFinished', result: { contract, victory: true, kills, loot: 0 } });

/** Having passed the exam. */
const licensed = (s: GameState) => reduce(s, { type: 'licensed', passed: true });

describe('game rules', () => {
  it('starts a mage carrying their school’s spell', () => {
    const s = newGame(1, ' Aria ', 'frost');
    expect(s.hero.name).toBe('Aria');
    expect(s.hero.loadout.spells).toEqual(['frostshard']);
    expect(rankOf(s.hero)).toBe(0);
  });

  // While gear is free for playtesting, anything can be taken at no cost; otherwise it's bought with gold and rank.
  (FREE_GEAR ? it : it.skip)('while gear is free, a new mage can take everything at no cost', () => {
    let s = newGame(1, 'Aria', 'fire');
    for (const w of Object.values(STAFFS)) s = reduce(s, { type: 'buyStaff', id: w.id });
    for (const r of Object.values(OUTFITS)) s = reduce(s, { type: 'buyOutfit', id: r.id });
    expect(s.hero.gold).toBe(newGame(1, 'Aria', 'fire').hero.gold);
    expect(s.hero.staffs.length).toBe(Object.keys(STAFFS).length);
    expect(s.hero.outfits.length).toBe(Object.keys(OUTFITS).length);
  });

  it('is taught spells by rank, level and gold, and scrolls ask for none of them', () => {
    let s = newGame(1, 'Aria', 'fire');
    expect(reduce(s, { type: 'buySpell', id: 'mend' })).toBe(s); // 60 gold, costs 150
    s = reduce(s, { type: 'buySpell', id: 'spark' }); // (a school's first lesson is free)
    expect(s.hero.gold).toBe(60);
    s = { ...s, hero: { ...s.hero, gold: 9000 } };
    expect(spellLock(s.hero, 'fireball')).toBe('level 3');
    expect(reduce(s, { type: 'buySpell', id: 'fireball' })).toBe(s);
    s = { ...s, hero: { ...s.hero, level: 3 } };
    expect(spellLock(s.hero, 'fireball')).toBeNull();
    s = reduce(s, { type: 'buySpell', id: 'fireball' });
    expect(s.hero.gold).toBe(9000 - SPELLS.fireball.price);
    expect(s.hero.loadout.spells).toEqual(['firebolt', 'spark', 'fireball']);
    const read = reduce(s, { type: 'foundScroll', id: 'gravemoon' });
    expect(read.hero.spells).toContain('gravemoon');
    expect(read.hero.loadout.spells).toContain('gravemoon');
    expect(read.hero.gold).toBe(s.hero.gold);
    expect(reduce(read, { type: 'foundScroll', id: 'gravemoon' })).toBe(read);
    // One still lying there when it's won is theirs as well, and the pay slip says so.
    const won = reduce(s, { type: 'contractFinished', result: { contract: 'border', victory: true, kills: 1, loot: 0, scroll: 'frostnova' } });
    expect(won.hero.spells).toContain('frostnova');
    expect(won.lastPayout!.scroll).toBe('frostnova');
  });

  it('puts a scroll on some contracts: one you don’t know, and not too grand for the job', () => {
    const { hero } = newGame(1, 'Aria', 'fire');
    const got = Array.from({ length: 300 }, (_, i) => scrollFor(hero, 'border', i));
    const some = got.filter((id) => id !== null);
    expect(some.length).toBeGreaterThan(100);
    expect(some.length).toBeLessThan(200);
    for (const id of some) expect(SPELLS[id].rank).toBeLessThanOrEqual(1);
    expect(new Set(some).size).toBeGreaterThan(5);
    expect(scrollFor({ ...hero, spells: Object.keys(SPELLS) as typeof hero.spells }, 'border', 3)).toBeNull();
  });

  it('dresses the mage as they like: hiding gear and dyeing the robe, hat and cape, without touching what they wear', () => {
    const fresh = newGame(1, 'Aria', 'fire');
    // A save from before the wardrobe has no appearance: everything shows, in the robe's own colour.
    expect(fresh.hero.appearance).toBeUndefined();
    expect(appearanceOf(fresh.hero)).toEqual(DEFAULT_APPEARANCE);
    expect(robeColorOf(fresh.hero)).toBe(OUTFITS[fresh.hero.loadout.outfit].color);
    let s = reduce(fresh, { type: 'setAppearance', appearance: { hat: false, robeColor: DYES[0].color } });
    s = reduce(s, { type: 'setAppearance', appearance: { weapon: false, hatColor: DYES[4].color } });
    s = reduce(s, { type: 'setAppearance', appearance: { capeColor: DYES[2].color } });
    expect(appearanceOf(s.hero)).toEqual({ hat: false, cape: true, weapon: false, robeColor: DYES[0].color, hatColor: DYES[4].color, capeColor: DYES[2].color, skin: null, hair: null, hairColor: null, outfit: null, headwear: 'own' });
    // So is hair; and a save from before there was any to choose has its own.
    const curly = reduce(s, { type: 'setAppearance', appearance: { hair: 'curls', hairColor: '#ec7fa6' } });
    expect(appearanceOf(deserialize(serialize(curly))!.hero)).toEqual({ ...appearanceOf(s.hero), hair: 'curls', hairColor: '#ec7fa6' });
    const { hair: _h, hairColor: _c, ...bald } = s.hero.appearance!;
    expect(appearanceOf({ appearance: bald as never }).hair).toBeNull();
    // A skin tone is kept through a save, and changes nothing else.
    const deep = reduce(s, { type: 'setAppearance', appearance: { skin: SKIN_TONES[6].color } });
    expect(appearanceOf(deserialize(serialize(deep))!.hero)).toEqual({ ...appearanceOf(s.hero), skin: SKIN_TONES[6].color });
    // Another outfit's look over it is only a look: the same mage underneath.
    expect(battleStats(reduce(s, { type: 'setAppearance', appearance: { outfit: 'knight' } }).hero)).toEqual(battleStats(s.hero));
    // A wardrobe saved before capes could be dyed keeps the cape in the robe's colour.
    const { capeColor: _, ...older } = s.hero.appearance!;
    expect(appearanceOf({ appearance: older as never }).capeColor).toBeNull();
    expect(robeColorOf(s.hero)).toBe(DYES[0].color);
    expect(s.hero.loadout).toBe(fresh.hero.loadout);
    expect(battleStats(s.hero)).toEqual(battleStats(fresh.hero));
    // Back to the robe's own colour, and it all survives a save.
    s = reduce(s, { type: 'setAppearance', appearance: { robeColor: null } });
    expect(robeColorOf(s.hero)).toBe(OUTFITS[s.hero.loadout.outfit].color);
    expect(appearanceOf(deserialize(serialize(s))!.hero)).toEqual(appearanceOf(s.hero));
  });

  it('goes by level for a rank, and leaves nobody lower than renown had got them', () => {
    const s = newGame(1, 'Aria', 'fire');
    RANKS.forEach((r, i) => expect(rankOf({ level: r.level })).toBe(i));
    const old = (level: number, renown: number) => deserialize(JSON.stringify({ ...s, hero: { ...s.hero, arc: undefined, level, renown } }))!.hero;
    expect([rankOf(old(20, 41000)), rankOf(old(64, 41000)), rankOf(old(14, 0))]).toEqual([9, 9, 5]);
    expect([1, 13, 14, 25, 64, 100].map((level) => [RANKS[rankOf({ level })].name, nextRank({ level })?.level])).toEqual([['Novice', 14], ['Novice', 14], ['Apprentice', 25], ['Adept', 50], ['Magus', 75], ['Legend', undefined]]);
    expect(old(20, 41000)).not.toHaveProperty('renown');
    expect(old(100, 41000)).not.toHaveProperty('rank');
    // (And one that's further up by level than by renown isn't held back by it.)
    expect(rankOf(old(50, 450))).toBe(rankOf({ level: 68 }));
    expect(rankOf(deserialize(serialize({ ...s, hero: old(20, 41000) }))!.hero)).toBe(9);
  });

  (FREE_GEAR ? it.skip : it)('buys gear only when affordable, unowned and of the right rank', () => {
    let s = newGame(1, 'Aria', 'fire');
    expect(reduce(s, { type: 'buyStaff', id: 'oakstaff' })).toBe(s); // 60 gold, costs 200
    s = { ...s, hero: { ...s.hero, gold: 5000 } };
    expect(reduce(s, { type: 'buyStaff', id: 'manasword' })).toBe(s); // needs level 3
    // Nor is what's found, or earned, for sale to anyone.
    const famous = { ...s, hero: { ...s.hero, rank: 6 } };
    for (const id of ['reaper', 'demonblade'] as const) expect(reduce(famous, { type: 'buyStaff', id })).toBe(famous);
    const before = s;
    s = reduce(s, { type: 'buyStaff', id: 'oakstaff' });
    expect(before.hero.staffs).toEqual(['wand']); // never mutates
    expect(s.hero.gold).toBe(4800);
    expect(s.hero.loadout.staff).toBe('oakstaff');
    expect(battleStats(s.hero).power).toBeGreaterThan(battleStats(before.hero).power);
    expect(reduce(s, { type: 'buyStaff', id: 'oakstaff' })).toBe(s);
    s = reduce(s, { type: 'buySpell', id: 'mend' });
    expect(s.hero.loadout.spells).toEqual(['firebolt', 'mend']);
  });

  it('makes a weapon resonate with each spell carried of its own element, and hit harder for it', () => {
    const hero = newGame(1, 'Aria', 'fire').hero;
    const carry = (staff: typeof hero.loadout.staff, spells: typeof hero.loadout.spells) => ({ level: 1, loadout: { ...hero.loadout, staff, spells } });
    // The scythe is shadow: fire does nothing for it, and each shadow spell is a level.
    expect(resonanceOf(carry('reaper', ['firebolt', 'fireball', 'meteor']))).toBe(0);
    expect(resonanceOf(carry('reaper', ['graspingdark', 'fireball', null]))).toBe(1);
    expect(resonanceOf(carry('reaper', ['graspingdark', 'nightpiercer', 'eclipse']))).toBe(3);
    expect(resonanceOf(carry('emberrod', ['firebolt', 'fireball', 'meteor']))).toBe(3);
    const power = (n: number) => battleStats(carry('reaper', (['graspingdark', 'nightpiercer', 'eclipse'] as const).map((id, i) => (i < n ? id : null)) as typeof hero.loadout.spells)).power;
    // (On top of what the weapon adds itself: all of it one sum, on what your level gives you.)
    [0, 0.08, 0.16, 0.25].forEach((more, n) => expect(power(n)).toBeCloseTo(BASE.attack * (1 + STAFFS.reaper.power / 100 + more), 0));
    expect(battleStats(carry('reaper', ['graspingdark', 'nightpiercer', null])).resonance).toBe(2);
  });

  it('carries as many spells as you like, each once, in the order taken', () => {
    let s = newGame(1, 'Aria', 'fire');
    s = reduce(s, { type: 'toggleSpell', id: 'firebolt' });
    expect(s.hero.loadout.spells).toEqual([]);
    s = { ...s, hero: { ...s.hero, spells: ['firebolt', 'fireball', 'meteor', 'mend'] } };
    for (const id of ['meteor', 'firebolt', 'mend', 'fireball'] as const) s = reduce(s, { type: 'toggleSpell', id });
    expect(s.hero.loadout.spells).toEqual(['meteor', 'firebolt', 'mend', 'fireball']);
    expect(reduce(s, { type: 'toggleSpell', id: 'firebolt' }).hero.loadout.spells).toEqual(['meteor', 'mend', 'fireball']);
    expect(reduce(s, { type: 'toggleSpell', id: 'frostnova' })).toBe(s); // not owned
  });

  it('takes up every spell you know at once, or puts them all away', () => {
    let s = newGame(1, 'Aria', 'fire');
    s = { ...s, hero: { ...s.hero, spells: ['firebolt', 'fireball', 'meteor', 'mend'] } };
    s = reduce(reduce(s, { type: 'carryAll', on: false }), { type: 'toggleSpell', id: 'meteor' });
    const all = reduce(s, { type: 'carryAll', on: true });
    expect(all.hero.loadout.spells[0]).toBe('meteor'); // (what was carried stays first)
    expect([...all.hero.loadout.spells].sort()).toEqual(['fireball', 'firebolt', 'mend', 'meteor']);
    expect(reduce(all, { type: 'carryAll', on: true })).toBe(all);
    expect(reduce(all, { type: 'carryAll', on: false }).hero.loadout.spells).toEqual([]);
    // (Or only some of them: what's been filtered out is left as it is.)
    const some = reduce(all, { type: 'carryAll', on: false, of: ['meteor'] });
    expect(some.hero.loadout.spells).toEqual(all.hero.loadout.spells.filter((id) => id !== 'meteor'));
    expect(reduce(some, { type: 'carryAll', on: true, of: ['meteor'] }).hero.loadout.spells.at(-1)).toBe('meteor');
  });

  it('pays for contracts, less for a defeat, and records wins', () => {
    const s = newGame(1, 'Aria', 'storm');
    const c = CONTRACT_BY_ID.border;
    const won = win(s, 'border', 0);
    expect(won.hero.gold).toBe(s.hero.gold + c.pay);
    expect(won.hero.completed.border).toBe(1);
    expect(won.lastPayout?.victory).toBe(true);
    const lost = reduce(s, { type: 'contractFinished', result: { contract: 'border', victory: false, kills: 0, loot: 0 } });
    expect(lost.hero.gold).toBe(s.hero.gold + Math.round(c.pay * 0.25));
    expect(lost.hero.completed.border).toBeUndefined();
    expect(reduce(won, { type: 'dismissPayout' }).lastPayout).toBeNull();
  });

  it('has whoever was part of the way through the story as far along as they were, now there are more levels to it', () => {
    const s = newGame(1, 'Aria', 'fire');
    const old = (level: number, more: object = {}) => deserialize(JSON.stringify({ ...s, hero: { ...s.hero, level, arc: undefined, ...more } }))!;
    const to = Array.from({ length: 100 }, (_, i) => old(i + 1).hero.level);
    expect(to[0]).toBe(1);
    expect(to[99]).toBe(100);
    // (Nobody's put back, or level with somebody they were ahead of, and what each was ready for they're ready for still.)
    to.forEach((l, i) => expect(l).toBeGreaterThanOrEqual(i ? to[i - 1] + (i < 17 ? 1 : 0) : 0));
    to.forEach((l, i) => expect(l).toBeGreaterThanOrEqual(i + 1));
    for (const [was, id] of [[4, 'crypt'], [7, 'nest'], [11, 'gate'], [15, 'sundering']] as const) expect(to[was - 1]).toBeGreaterThanOrEqual(CONTRACT_BY_ID[id].level!);
    // (It's only done the once, and whoever's beaten the King's as good as he is.)
    const again = deserialize(serialize(old(8)))!;
    expect(again.hero.level).toBe(old(8).hero.level);
    expect(deserialize(serialize(s))!.hero.level).toBe(1);
    expect(old(12, { story: { clues: [], met: 0, beaten: 0, choice: 'uphold', ending: 'open' } }).hero.level).toBe(50);
    const half = old(8, { xp: 700 }).hero;
    expect(half.xp / xpToNext(half.level)).toBeCloseTo(0.52, 1);
  });

  it('has you at about forty by the King on the story alone, and the rest of the way with what else there is to do', () => {
    let s = licensed(newGame(1, 'Aria', 'fire'));
    for (const id of ['bog', 'border', 'crypt', 'dunes', 'nest', 'pass', 'gate', 'records', 'bell', 'cause', 'sundering', 'lantern', 'pass', 'tombs']) {
      // (The second time, it's the war you've picked to stop.)
      if (id === 'pass' && s.hero.completed.pass) s = { ...s, hero: { ...s.hero, story: { clues: [...CLUES], met: 9, beaten: 4, revealed: true, choice: 'uphold', caused: true, settled: true, founder: true, rime: true, pick: 'pass' } } };
      // (And never far behind any of them.)
      expect(CONTRACT_BY_ID[id].level! - s.hero.level).toBeLessThan(9);
      s = win(s, id, CONTRACT_BY_ID[id].enemies ? 15 : 0);
    }
    expect(s.hero.level).toBeGreaterThanOrEqual(39);
    expect(s.hero.level).toBeLessThanOrEqual(42);
    // (Everything the teachers and the pets ask of you, on top of that, is most of what's left; and going again's as good.)
    let all = s;
    for (const h of HUNTS) all = win(all, h.id, 6);
    expect(all.hero.level).toBeGreaterThanOrEqual(46);
    let more = s;
    let n = 0;
    for (; more.hero.level < 50; n++) more = win(more, 'sundering', 15);
    expect(n).toBeLessThanOrEqual(6);
  });

  it('opens one contract at a time, by winning the one before and the rank that comes with it', () => {
    let s = licensed(newGame(1, 'Aria', 'fire'));
    const open = () => CONTRACTS.filter((c) => !contractLock(s.hero, c)).map((c) => c.id);
    expect(open()).toEqual(['bog']);
    expect(contractLock(s.hero, CONTRACT_BY_ID.border)).toBe('Win Marsh Road Bones first');
    // (Once each's enough, with hardly anybody felled by you: nobody has to take the same one again for the rank.)
    for (const [i, c] of CONTRACTS.slice(0, 7).entries()) {
      expect(open()).toEqual(CONTRACTS.slice(0, i + 1).map((x) => x.id));
      s = win(s, c.id, 15);
    }
    expect(RANKS[rankOf(s.hero)].name).toBe('Apprentice');
    const poor = { ...licensed(newGame(1, 'Aria', 'fire')).hero, completed: { bog: 1, border: 1 } };
    expect(contractLock(poor, CONTRACT_BY_ID.crypt)).toBe('Reach level 3 first');
  });

  it('keeps nobody from what they’ve already won, or from anything while they’re trying things out', () => {
    const { hero } = licensed(newGame(1, 'Aria', 'fire'));
    const before = { ...hero, completed: { dunes: 1 } };
    expect(CONTRACTS.filter((c) => !contractLock(before, c)).map((c) => c.id)).toEqual(['bog', 'border', 'crypt', 'dunes']);
    const trying = reduce(licensed(newGame(1, 'Aria', 'fire')), { type: 'testing', on: true }).hero;
    expect(CONTRACTS.filter((c) => contractLock(trying, c)).map((c) => c.id)).toEqual(['sundering']);
  });

  it('can be played through to the last contract', () => {
    let s = licensed(newGame(3, 'Aria', 'fire'));
    for (const c of CONTRACTS) {
      // The last is only posted once Perrin's six clues have led to the gate, and you've got out of there with the papers.
      if (c.id === 'sundering') {
        expect(contractLock(s.hero, c)).toBe('Not posted yet');
        for (const id of CLUES) s = reduce(s, { type: 'contractFinished', result: { contract: id, victory: true, kills: 15, loot: 0, rival: 'beside' } });
        expect(gateReady(s.hero)).toBe(true);
        s = reduce(s, { type: 'contractFinished', result: { contract: 'gate', victory: true, kills: 15, loot: 0, rival: 'beside', papers: true } });
        s = reduce(s, { type: 'match' });
        for (const id of ['records', 'bell']) s = reduce(s, { type: 'contractFinished', result: { contract: id, victory: true, kills: 0, loot: 0, rival: 'beside' } });
        // And then there's a choice to make, somebody to see, and a village.
        expect(contractLock(s.hero, c)).toMatch(/Perrin is waiting/);
        s = reduce(s, { type: 'choose', path: 'overthrow' });
        s = reduce(s, { type: 'heard' });
        expect(contractLock(s.hero, c)).toMatch(/Hollin/);
        s = reduce(s, { type: 'contractFinished', result: { contract: 'cause', victory: true, kills: 15, loot: 0, rival: 'met' } });
      }
      // Repeat the best open contract until this one opens (as a player would grind).
      for (let i = 0; i < 60 && contractLock(s.hero, c); i++) {
        const open = CONTRACTS.filter((o) => !contractLock(s.hero, o));
        s = win(s, open[open.length - 1].id, 15);
      }
      expect(contractLock(s.hero, c)).toBeNull();
      s = win(s, c.id, 15);
    }
    expect(s.hero.completed.sundering).toBe(1);
    expect(s.hero.level).toBeGreaterThan(5);
  });

  it('only ever drops gear the hero’s rank could buy', () => {
    let drops = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const s = win(newGame(seed, 'Aria', 'fire'), 'border');
      if (!s.lastPayout?.drop) continue;
      drops++;
      const spell = Object.values(SPELLS).find((x) => x.name === s.lastPayout?.drop);
      if (spell) expect(spell.rank).toBeLessThanOrEqual(1);
    }
    expect(drops).toBeGreaterThan(3);
  });

  it('dresses a mage in what they own, look and numbers together, and in no two alike', () => {
    let s = reduce(newGame(1, 'Aria', 'fire'), { type: 'equipOutfit', id: 'vampire' });
    expect(s.hero.loadout.outfit).toBe('wizard');
    const before = battleStats(s.hero);
    s = { ...s, hero: { ...s.hero, outfits: ['wizard', 'vampire'] } };
    s = reduce(s, { type: 'equipOutfit', id: 'vampire' });
    expect(battleStats(s.hero)).toMatchObject({ leech: OUTFITS.vampire.leech, maxHp: Math.round(BASE.health * (1 + OUTFITS.vampire.hp)) });
    expect(battleStats(s.hero).power).toBeGreaterThan(before.power);
    expect(seenAs(s.hero).outfit).toBe('vampire');
    const sums = Object.values(OUTFITS).map((o) => JSON.stringify([o.hp, o.mana, o.defense, o.regen, o.speed, o.haste, o.power, o.leech, o.thorns]));
    expect(new Set(sums).size).toBe(sums.length);
  });

  it('keeps three sets of gear', () => {
    let s = newGame(1, 'Aria', 'fire');
    s = { ...s, hero: { ...s.hero, outfits: ['wizard', 'knight'], staffs: ['wand', 'reaper'] } };
    s = reduce(reduce(reduce(s, { type: 'useSet', n: 1 }), { type: 'equipOutfit', id: 'knight' }), { type: 'equipStaff', id: 'reaper' });
    s = reduce(s, { type: 'useSet', n: 0 });
    expect(s.hero.loadout).toMatchObject({ outfit: 'wizard', staff: 'wand' });
    s = reduce(s, { type: 'useSet', n: 1 });
    expect(s.hero.loadout).toMatchObject({ outfit: 'knight', staff: 'reaper' });
  });

  it('turns up gear within a handful of wins, until there’s none left to find', () => {
    let s = newGame(5, 'Aria', 'fire');
    let dry = 0;
    let most = 0;
    let finds = 0;
    for (let i = 0; i < 90; i++) {
      s = win(s, 'gate');
      dry = s.lastPayout!.dropId ? 0 : dry + 1;
      if (s.lastPayout!.dropId) finds++;
      if (spoilsOf(s.hero, 4).length) most = Math.max(most, dry);
    }
    expect(most).toBeLessThanOrEqual(4);
    expect(spoilsOf(s.hero, 4)).toEqual([]);
    expect(finds).toBeGreaterThan(15);
    expect(s.hero.staffs).not.toContain('demonblade');
  });

  it('brings an older save’s robes and look over as outfits', () => {
    const s = newGame(7, 'Aria', 'frost') as unknown as { hero: Record<string, unknown> };
    const { outfits: _, ...hero } = s.hero;
    const old = (robes: string[], robe: string, seen: string) => deserialize(JSON.stringify({ ...s, hero: { ...hero, robes, loadout: { staff: 'wand', robe, spells: ['frostshard'] }, appearance: { outfit: seen, hat: true } } }))!.hero;
    expect(old(['traveler', 'regalia'], 'regalia', 'wizard')).toMatchObject({ outfits: ['wizard', 'regalia'], loadout: { outfit: 'regalia' }, appearance: { outfit: null, hat: true } });
    expect(old(['traveler', 'battlerobe'], 'battlerobe', 'dread')).toMatchObject({ outfits: ['wizard', 'knight', 'dread'], loadout: { outfit: 'dread' } });
  });

  it('round-trips a save and rejects junk and old versions', () => {
    const s = win(newGame(7, 'Aria', 'frost'), 'bog');
    expect(deserialize(serialize(s))).toEqual(s);
    expect(deserialize('not json')).toBeNull();
    expect(deserialize('{"version":1,"hero":{"classId":"warrior"}}')).toBeNull();
    expect(deserialize(null)).toBeNull();
  });
});
