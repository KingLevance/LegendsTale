/* What the quests hunt: each turns up, does what it does, and can be put down. */
import { describe, expect, it } from '@jest/globals';
import { HUNTS } from '../../engine/content';
import { battleStats, newGame } from '../../engine/game';
import type { ContractDef, Hero } from '../../engine/types';
import { wayOf } from '../guide';
import { FIRST_JOBS, huntLabel } from '../hunt';
import { makeInput } from '../input';
import { damageUnit, makeBattleSim, step } from '../sim';
import { GEAR, play } from './botPlay';

/** Somebody who's come ready. (The two at the top of it, the wind's, are harder than any job of their tier, and Hob says so:
    they want a better weapon than the job would.) */
const READY = { ...GEAR, 4: { loadout: { ...GEAR[5].loadout!, staff: 'reaper' } } } as typeof GEAR;
const hero = (c: ContractDef) => ({ ...newGame(1, 'Bot', 'fire').hero, ...READY[Math.min(4, c.tier)], level: c.level, licensed: true }) as Hero;

describe('the hunted', () => {
  it.each(HUNTS.map((h) => [h.id, h] as const))('%s: is somewhere, the arrow goes there, and it comes out when you do', (id, c) => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const stats = battleStats(hero(c));
      const sim = makeBattleSim(id, seed, stats);
      const h = sim.battle!.hunt!;
      const p = sim.player;
      p.travel = null;
      expect(Math.hypot(p.x - h.lair.x, p.z - h.lair.z)).toBeGreaterThan(50);
      expect(sim.arena.heightAt(h.lair.x, h.lair.z)).toBeGreaterThan(0);
      expect(wayOf(sim, null)).toMatchObject(h.lair);
      expect(huntLabel(h, 5)).toBe(c.hunt!.seek);
      const go = (sec: number) => {
        for (let t = 0; t < sec; t += 1 / 30) step(sim, makeInput(), stats, hero(c).loadout, 1 / 30);
      };
      // (Nobody left to fight isn't the end of it, nor does it come to you.)
      sim.units = sim.units.filter((u) => u.team === 0);
      go(12);
      expect([h.who, sim.battle!.result, sim.battle!.wave]).toEqual([null, null, 1]);
      Object.assign(p, { x: h.lair.x + 14, z: h.lair.z + 14 });
      go(0.1);
      expect(Math.hypot(h.who!.x - h.lair.x, h.who!.z - h.lair.z)).toBeLessThan(4);
      expect(wayOf(sim, null)).toMatchObject({ x: h.who!.x, z: h.who!.z });
    }
  });
  it.each(HUNTS.map((h) => [h.id, h] as const))('%s: comes in, has its say, and goes down', (id, c) => {
    const said: string[] = [];
    let company = 0;
    const did = new Set<string>();
    const guards = new Set<number>();
    let shielded = 0;
    let came = 0;
    let after = 0;
    const r = play(id, hero(c), 7, null, (sim, t) => {
      const h = sim.battle!.hunt!;
      // (This is for what's said and done, however many falls it takes to see it all: whether it can be won is in bot.test.)
      if (t < 0.05) sim.player.lives += 4;
      company = Math.max(company, sim.units.filter((u) => u.team === 0).length);
      if (h.line && said[said.length - 1] !== h.line) said.push(h.line);
      if (h.move !== 'none') did.add(h.move);
      if (!h.who) return;
      // (Nobody's left to fight once it's down, shields or no.)
      if (h.over) after = Math.max(after, sim.units.filter((u) => u.team === 1 && u.state !== 'dead').length);
      came ||= t;
      for (const g of h.guards) guards.add(g.uid);
      if (h.guards.some((g) => g.state !== 'dead')) shielded++;
    }, 600, c.level > FIRST_JOBS && 'human');
    if (process.env.BOT_REPORT) console.log(JSON.stringify({ id, ...r, came: Math.round(came), did: [...did], guards: guards.size, shielded: Math.round(shielded / 30) }));
    expect(r.result).toBe('victory');
    // (It was you that was asked: nobody comes with you, from first to last. And it can be done, by somebody who looks where they're standing.)
    expect(company).toBe(0);
    expect(r.falls).toBeLessThan(c.level > FIRST_JOBS ? 7 : 2);
    // (The two at the top are the hardest there are, but for the King, and their spells hit for as much as they're up to:
    // somebody who stands in them wins, but not prettily.)
    expect(['S', 'A', 'B', 'C', 'D']).toContain(r.grade);
    for (const line of [...c.hunt!.hello.slice(0, 1), c.hunt!.end[0]]) expect(said).toContain(line);
    expect(did.size).toBeGreaterThan(0);
    expect(after).toBe(0);
    if (c.hunt!.guards) expect(guards.size).toBeGreaterThanOrEqual(3);
  });

  it('has guards who take a blow for them, and what’s too much for the guards goes through', () => {
    const c = HUNTS.find((h) => h.id === 'karrow')!;
    const stats = battleStats(hero(c));
    const sim = makeBattleSim(c.id, 7, stats);
    const h = sim.battle!.hunt!;
    const go = (sec: number) => {
      for (let t = 0; t < sec; t += 1 / 30) step(sim, makeInput(), stats, hero(c).loadout, 1 / 30);
    };
    sim.player.travel = null;
    Object.assign(sim.player, { x: h.lair.x + 14, z: h.lair.z + 14 });
    go(0.1);
    const who = h.who!;
    who.hp = who.maxHp * 0.69;
    for (let i = 0; i < 40 && !h.guards.length; i++) {
      sim.player.hp = 1e6;
      go(0.2);
    }
    expect(h.guards).toHaveLength(3);
    const was = who.hp;
    damageUnit(sim, who, 1, true, 'fire');
    expect(who.hp).toBe(was);
    damageUnit(sim, who, h.guards.reduce((n, g) => n + g.hp, 0) + 500, true, 'fire', false, true);
    expect(h.guards.every((g) => g.hp <= 0)).toBe(true);
    expect(was - who.hp).toBeGreaterThan(400);
  });
});
