/* The King's Stair: who's on it, what it gives you, and going up it. */
import { describe, expect, it } from '@jest/globals';
import { BOONS, type BoonId, offerOf, owedAt, payFor, startFrom, STAIR, stepAt, STEPS, TOP_GOLD } from '../../engine/climb';
import { STAIRS } from '../../engine/content';
import { openContracts } from '../../engine/board';
import { battleStats, contractLock, newGame, reduce } from '../../engine/game';
import type { GameState, Hero } from '../../engine/types';
import { boosted, hardAt, makeClimb, STAIR_R } from '../climb';
import { wayOf } from '../guide';
import { makeInput } from '../input';
import { damageObstacle, makeBattleSim, type Sim, type SimEvent, step } from '../sim';
import { GEAR } from './botPlay';

const hero = (level = 30) => ({ ...newGame(1, 'Bot', 'fire').hero, ...GEAR[4], level, licensed: true, story: { clues: [], met: 0, beaten: 0, revealed: true, settled: true, choice: 'overthrow', ending: 'overthrow' } }) as unknown as Hero;
const up = (from = 1, h = hero()) => {
  const stats = battleStats(h);
  const sim = makeBattleSim(STAIR, 5, stats, null, null, from);
  sim.player.travel = null;
  const go = (sec: number, each?: (sim: Sim) => void) => {
    for (let t = 0; t < sec; t += 1 / 30) {
      step(sim, makeInput(), stats, h.loadout, 1 / 30);
      each?.(sim);
    }
  };
  return { sim, stats, go, c: sim.battle!.climb! };
};
const down = (sim: Sim) => {
  for (const u of sim.units) Object.assign(u, { hp: 0, state: 'dead' });
};

describe('the King’s Stair', () => {
  it('isn’t there till it’s all over, and then it’s the first thing on the board', () => {
    const before = { ...hero(), story: undefined } as Hero;
    expect(contractLock(before, STAIRS)).toBeTruthy();
    expect(openContracts(before)).not.toContain(STAIRS);
    expect(contractLock(hero(), STAIRS)).toBeNull();
    expect(openContracts(hero())[0]).toBe(STAIRS);
  });

  it('holds still while you pick, gives you what you picked, and takes you up', () => {
    const { sim, stats, go, c } = up();
    go(2);
    expect(c.stage).toBe('fight');
    expect(sim.units.filter((u) => u.team === 0)).toEqual([]);
    const who = sim.battle!.hunt!.who!;
    expect(who.def.name).toBe(stepAt(1).name);
    expect(Math.hypot(who.x - sim.player.x, who.z - sim.player.z)).toBeGreaterThan(12);
    expect(wayOf(sim, null)).toBeNull();
    // (Something gets knocked down, too.)
    const o = sim.arena.obstacles.find((q) => q.maxHp)!;
    damageObstacle(sim, o, 1e6, o.x + 5, o.z);
    expect(o.broken).toBe(true);
    down(sim);
    // (Said once, as it's won: that's what whatever's on the step is given by.)
    const said: SimEvent[] = [];
    for (let t = 0; t < 12; t += 1 / 30) said.push(...step(sim, makeInput(), stats, hero().loadout, 1 / 30));
    expect(said.filter((e) => e.type === 'stepWon')).toEqual([{ type: 'stepWon', step: 1 }]);
    expect(c.stage).toBe('choose');
    expect(new Set(c.offer).size).toBe(3);
    const t = sim.time;
    go(1);
    expect([sim.time, sim.battle!.result]).toEqual([t, null]);
    c.offer = ['heart', 'might', 'feet'];
    c.picked = 'heart';
    sim.player.hp = 10;
    go(1);
    expect(c.stage).toBe('rise');
    expect(sim.worn!.maxHp).toBe(Math.round(stats.maxHp * 1.15));
    expect(sim.player.hp).toBeGreaterThan(stats.maxHp * 0.3);
    expect(o).toMatchObject({ broken: false, hp: o.maxHp });
    go(5);
    expect([c.at, c.stage, sim.battle!.hunt!.who!.def.name]).toEqual([2, 'fight', stepAt(2).name]);
  });

  it('gives each thing it says it does', () => {
    const own = battleStats(hero());
    const with1 = (id: BoonId) => boosted({ ...makeClimb(1), boons: [id] }, own);
    expect(with1('might').power / own.power).toBeCloseTo(1.12);
    expect(with1('spring').manaRegen / own.manaRegen).toBeCloseTo(1.3);
    expect(with1('haste').rate).toBeLessThan(own.rate);
    expect(with1('feet').dashes).toBe(own.dashes + 1);
    expect(with1('swift').dashBack).toBeLessThan(own.dashBack);
    expect(with1('fury').surge).toBeGreaterThan(own.surge);
    expect(with1('thirst').leech).toBeCloseTo((own.leech ?? 0) + 0.02);
    // (Never more of one than there's any use in, and never a life for whoever's got them all.)
    const all = (Object.keys(BOONS) as BoonId[]).flatMap((id) => Array(Math.min(12, BOONS[id].most)).fill(id) as BoonId[]);
    for (let k = 0; k < 60; k++) for (const id of offerOf(all, 3, Math.random)) expect(['might', 'heart']).toContain(id);
  });

  it('goes home when you say, or when you’ve fallen for the last time, and pays for what you won', () => {
    const a = up();
    a.c.stage = 'choose';
    a.c.at = 3;
    a.c.picked = 'leave';
    a.go(4);
    expect(a.sim.battle!.result).toBe('victory');
    const b = up();
    b.go(2);
    b.c.at = 4;
    b.c.quit = true;
    b.go(0.2);
    expect(b.sim.battle!.result).toBe('defeat');

    const state = { ...newGame(1, 'Bot', 'fire'), hero: { ...hero(), gold: 0 } } as GameState;
    const over = (s: GameState, from: number, to: number, victory = false) => reduce(s, { type: 'contractFinished', result: { contract: STAIR, victory, kills: 0, loot: 0, climb: { from, to } } });
    const one = over(state, 1, 3);
    expect(one.hero.stair).toBe(3);
    expect(one.hero.gold).toBe(payFor(1, 3).gold);
    expect(one.lastPayout).toMatchObject({ newBest: true, climb: { best: 3 } });
    const two = over(one, 1, 1, true);
    expect([two.hero.stair, two.lastPayout!.newBest]).toEqual([3, false]);
    const top = over(two, 1, 10);
    expect(top.hero.gold - two.hero.gold).toBe(payFor(1, 10).gold + TOP_GOLD);
    expect(over(top, 1, 11).lastPayout!.climb!.topped).toBeFalsy();
    // (Nothing won: nothing paid.)
    expect(over(state, 1, 0).hero.gold).toBe(0);
  });

  it('lets you start from where you’ve got to, with something to make up for it', () => {
    expect([0, 4, 5, 9, 10, 23].map(startFrom)).toEqual([1, 1, 6, 6, 11, 21]);
    const { go, c } = up(6);
    for (let k = owedAt(6); k > 0; k--) {
      go(1);
      expect([c.stage, c.owed, c.at]).toEqual(['choose', k, 6]);
      c.picked = c.offer[0];
    }
    go(2);
    expect([c.stage, c.at, c.boons.length]).toEqual(['fight', 6, 3]);
  });

  it('gets harder all the way up, and goes round again past the top', () => {
    const own = battleStats(hero());
    for (let n = 2; n <= 40; n++) {
      expect(hardAt(n, own).blow).toBeGreaterThan(hardAt(n - 1, own).blow);
      if (n > STEPS.length) expect(hardAt(n, own).hp).toBeGreaterThan(hardAt(n - STEPS.length, own).hp * 1.2);
    }
    expect(stepAt(11).name).toBe(STEPS[0].name);
  });

  it('can be gone up by a strong mage, who’s kept inside the ring the whole way', () => {
    const h = hero(60);
    const stats = battleStats(h);
    const sim = makeBattleSim(STAIR, 3, stats);
    const c = sim.battle!.climb!;
    sim.player.travel = null;
    const input = makeInput();
    const met: string[] = [];
    const took: number[] = [];
    let since = 0;
    for (let t = 0; t < 900 && !sim.battle!.result && c.at <= STEPS.length; t += 1 / 30) {
      const p = sim.player;
      if (c.stage === 'choose' && !c.picked) c.picked = c.offer[Math.floor(t * 7) % c.offer.length];
      const near = sim.units.filter((u) => u.team === 1 && u.state !== 'dead').sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
      const who = sim.battle!.hunt?.who;
      if (who && met.length < c.at) {
        met.push(who.look === 'you' ? 'You' : who.def.name);
        since = t;
      }
      if (c.stage === 'won' && took.length < c.at) took.push(Math.round(t - since));
      const nd = near ? Math.hypot(near.x - p.x, near.z - p.z) : 99;
      if (near) input.camYaw = Math.atan2(p.x - near.x, p.z - near.z);
      Object.assign(input, { moveX: Math.sin(t * 0.9) > 0 ? 0.8 : -0.8, moveY: nd > 14 ? 1 : nd < 8 ? -1 : 0, cast: !!near, blink: !!near && Math.floor(t * 30) % 70 === 0, special: !!near && p.surge >= 1 });
      if (near) input.spells.fill(true);
      step(sim, input, stats, h.loadout, 1 / 30);
      input.special = input.blink = false;
      if (!p.travel) expect(Math.hypot(p.x, p.z)).toBeLessThan(STAIR_R + 2);
    }
    if (process.env.SEE) console.log(met, took, Math.round(sim.battle!.report.taken / stats.maxHp * 100) / 100, c.at, sim.player.lives, sim.battle!.result);
    expect(met).toEqual(STEPS.slice(0, met.length).map((s) => s.name));
    expect(met.length).toBeGreaterThanOrEqual(5);
  }, 120000);
});
