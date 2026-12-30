/* Perrin Rook on a contract: the bot plays each of the six with them there. */
import { describe, expect, it } from '@jest/globals';
import { CONTRACT_BY_ID, CONTRACTS } from '../../engine/content';
import { battleStats, newGame, reduce } from '../../engine/game';
import { ALL_SIX, CLUES, plazaTalk, RISING, rivalFor } from '../../engine/story';
import { parOf } from '../../engine/levels';
import type { Hero } from '../../engine/types';
import { GEAR, play } from './botPlay';

const base = newGame(1, 'Bot', 'fire').hero;

describe('Perrin Rook on a contract', () => {
  for (const id of CLUES) {
    const c = CONTRACT_BY_ID[id];
    it(`${RISING[id].side === 'foe' ? 'comes for you' : 'fights beside you'} at ${c.name}, and it can be won`, () => {
      const hero = { ...base, ...GEAR[c.tier] } as Hero;
      const said: string[] = [];
      let from = 0;
      let to = 0;
      let kneel = 0;
      let rival: string | undefined;
      let far = 0;
      const r = play(id, hero, 11, rivalFor(hero, id, 11), (sim, t, events) => {
        const v = sim.battle!.rival!;
        if (v.line && said[said.length - 1] !== v.line) said.push(v.line);
        if (v.stage === 'here' && !from) from = t;
        if ((v.stage === 'yield' || v.stage === 'gone') && !to) to = t;
        if (v.knee > 0) kneel += 1 / 30;
        if (v.rook && v.stage === 'here' && !sim.player.travel) far = Math.max(far, Math.hypot(v.rook.x - sim.player.x, v.rook.z - sim.player.z));
        for (const e of events) if (e.type === 'finished') rival = e.result.rival;
      });
      if (process.env.BOT_REPORT) console.log(id, JSON.stringify({ ...r, from: Math.round(from), duel: Math.round(to - from), kneel: Math.round(kneel), rival, far: Math.round(far) }), said.join(' | '));
      expect(r.result).toBe('victory');
      expect(rival).toBe(RISING[id].side === 'foe' ? 'beaten' : 'beside');
      // Everything they came to say gets said.
      const all = [...RISING[id].hello, ...(RISING[id].yield ?? []), ...Object.values(RISING[id].waves ?? {}).flat(), ...(RISING[id].found ?? [])];
      for (const line of all) expect(said).toContain(line);
      expect(['S', 'A', 'B', 'C']).toContain(r.grade);
    });
  }
});

describe('a war won before Perrin is beaten', () => {
  const strong = { ...base, level: 30, loadout: { staff: 'ninecrown', outfit: 'regalia', spells: ['meteor', 'fireball', 'chainlightning'] } } as Hero;
  for (const [when, at] of [['the moment it starts', 1], ['in the middle of the duel', 0]] as const) {
    it(`waits for the two of you, their army gone ${when}`, () => {
      let from = 0;
      let to = 0;
      let rival: string | undefined;
      let spent = false;
      const r = play('border', { ...base, ...GEAR[1] } as Hero, 11, rivalFor(base, 'border', 11), (sim, t, events) => {
        const b = sim.battle!;
        const v = b.rival!;
        if (v.stage === 'here' && !from) from = t;
        if (v.stage === 'yield' && !to) to = t;
        if (!spent && !sim.player.travel && (at ? t > 8 : v.stage === 'here')) {
          spent = true;
          b.tickets = [40, 0];
        }
        for (const e of events) if (e.type === 'finished') rival = e.result.rival;
      });
      if (process.env.BOT_REPORT) console.log(when, JSON.stringify({ ...r, duel: Math.round(to - from) }));
      expect(r.result).toBe('victory');
      expect(rival).toBe('beaten');
      expect(to - from).toBeLessThan(75);
    });
  }

  it('is over the old way once you’ve had what they came to say', () => {
    const r = play('border', strong, 12, { ...rivalFor(base, 'border', 12)!, again: true }, (sim, t) => {
      if (t > 12) sim.battle!.tickets[1] = 0;
    });
    expect(r.result).toBe('victory');
    expect(r.seconds).toBeLessThan(16);
  });

  it('is as long a fight at any level, for he’s at yours, and as much shorter as your gear’s better than most', () => {
    const lasts = (hero: Hero) => {
      let hp = 0;
      let level = 0;
      play('border', hero, 11, rivalFor(base, 'border', 11), (sim) => void ((hp ||= sim.battle!.rival!.rook?.maxHp ?? 0), (level ||= sim.battle!.rival!.rook?.level ?? 0)), 40);
      expect(level).toBe(Math.max(CONTRACT_BY_ID.border.level, hero.level));
      return hp / battleStats(hero).power;
    };
    const plain = lasts(base);
    expect(plain).toBeGreaterThan(76);
    expect(plain).toBeLessThan(110);
    const s = battleStats(strong);
    expect(lasts(strong)).toBeCloseTo((76 * parOf(strong.level).attack) / s.power, 0);
    expect(lasts(strong)).toBeGreaterThan(40);
  });

  it('is nobody’s short fight in the war you picked, whatever field you picked for it', () => {
    let hp = 0;
    let duel = 0;
    const r = play('border', strong, 5, { contract: 'border', side: 'foe', again: false, grown: 3, seed: 5, job: 'uphold' }, (sim) => {
      const v = sim.battle!.rival!;
      hp ||= v.rook?.maxHp ?? 0;
      if (v.stage === 'here') duel += 1 / 30;
      // (Somebody who gets out of the way: he's too good by then for standing there and swinging.)
    }, 600, true);
    // (Even for somebody twice the level of that war.)
    expect(hp / battleStats(strong).power).toBeGreaterThan(75);
    expect(duel).toBeGreaterThan(20);
    expect(r.result).toBe('victory');
  });
});

describe('Perrin, each time you’ve beaten him', () => {
  const at = { ...base, ...GEAR[4], level: 20 } as Hero;
  const met = (grown: number, wait = false) => {
    const did = { hp: 0, small: 0, call: 0, great: '', level: 0, spent: 0 };
    let was = 'none';
    const r = play('dunes', at, 6, { contract: 'dunes', side: 'foe', again: false, grown, seed: 6 }, (sim) => {
      const v = sim.battle!.rival!;
      const u = v.rook;
      if (!u || v.stage !== 'here') return;
      did.hp ||= u.maxHp;
      did.level = u.level;
      // (Left alone a while, to see what he does with it.)
      if (wait && (did.spent += 1 / 30) < 40) {
        sim.player.hp = Math.max(sim.player.hp, battleStats(at).maxHp);
        u.hp = Math.max(u.hp, u.maxHp * (did.spent < 20 ? 0.8 : 0.55));
      }
      const now = u.casts?.stage ?? 'none';
      if (now !== was && now === 'small') did.small++;
      if (now !== was && now === 'call') did.call++;
      was = now;
      if (sim.cut?.foe) did.great = sim.cut.id;
    }, 200);
    return { ...did, result: r.result };
  };
  it('is at your level, tougher, and knows more: no spells, then some, then a great one', () => {
    const [none, some, great] = [met(0, true), met(1, true), met(2, true)];
    if (process.env.BOT_REPORT) console.log(JSON.stringify([none, some, great]));
    for (const m of [none, some, great]) expect([m.level, m.result]).toEqual([20, 'victory']);
    expect(some.hp).toBeGreaterThan(none.hp * 1.2);
    expect(great.hp).toBeGreaterThan(some.hp * 1.15);
    expect([none.small, none.call, some.call]).toEqual([0, 0, 0]);
    expect(some.small).toBeGreaterThan(1);
    expect(great.call).toBe(1);
  });
});

describe('the notebook', () => {
  const start = reduce(newGame(1, 'Aria', 'fire'), { type: 'licensed', passed: true });
  const did = (s: typeof start, contract: string, rival: 'beaten' | 'beside' | 'met', victory = true) => reduce(s, { type: 'contractFinished', result: { contract, victory, kills: 1, loot: 0, rival } });

  it('gets a clue for hearing them out, once', () => {
    const lost = did(start, 'border', 'beaten', false);
    expect(lost.lastPayout).toMatchObject({ missed: true });
    const met = did(start, 'border', 'met');
    expect(met.lastPayout).toMatchObject({ missed: true });
    expect(met.hero.story!.clues).toEqual([]);
    const won = did(met, 'border', 'beaten');
    expect(won.lastPayout!.clue).toBe('border');
    expect(won.hero.story).toEqual({ clues: ['border'], met: 2, beaten: 1, last: 'border' });
    const again = did(won, 'border', 'beaten');
    expect(again.lastPayout!.clue).toBeUndefined();
    expect(again.hero.story!.clues).toEqual(['border']);
  });

  it('has them there until you have the clue, then every other time, stronger for each time you beat them', () => {
    expect(rivalFor(start.hero, 'border', 1)).toMatchObject({ side: 'foe', again: false, grown: 0 });
    const won = did(start, 'border', 'beaten').hero;
    expect(rivalFor(won, 'border', 1)).toBeNull();
    expect(rivalFor(won, 'border', 2)).toMatchObject({ again: true, grown: 1 });
    expect(rivalFor(won, 'gate', 2)).toBeNull();
    // (And once it's all over, whenever you like: the old fronts are war games.)
    const over = (ending: 'finish' | 'sit') => ({ ...won, story: { ...won.story!, clues: [...CLUES], beaten: 5, revealed: true, choice: 'overthrow' as const, settled: true, summoned: true, ending } });
    for (const seed of [1, 2]) for (const id of ['border', 'dunes', 'pass']) expect(rivalFor(over('finish'), id, seed)).toMatchObject({ side: 'foe', again: true, grown: 3 });
    expect(rivalFor(over('sit'), 'border', 1)).toBeNull();
  });

  it('is full after all six, in any order, and Perrin knows it', () => {
    let s = start;
    expect(plazaTalk(s.hero).length).toBeGreaterThan(0);
    for (const id of [...CLUES].reverse()) {
      s = did(s, id, RISING[id].side === 'foe' ? 'beaten' : 'beside');
      if (s.hero.story!.clues.length < CLUES.length) expect(plazaTalk(s.hero)).toEqual(RISING[id].after);
    }
    expect(plazaTalk(s.hero)).toBe(ALL_SIX);
    // Every one of them is a real contract, with a wave for every line.
    for (const id of CLUES) {
      const c = CONTRACTS.find((x) => x.id === id)!;
      expect(c.kind).toBe(RISING[id].side === 'foe' ? 'front' : 'raid');
      for (const w of Object.keys(RISING[id].waves ?? {})) expect(Number(w)).toBeLessThanOrEqual(c.reserves);
    }
  });
});
