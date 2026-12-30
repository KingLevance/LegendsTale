/* Downpour, Snowstorm and Drought: one at a time, for a while, and the same for everybody in it. */
import { describe, expect, it } from '@jest/globals';
import { SPELLS } from '../../engine/content';
import { battleStats } from '../../engine/game';
import { tagOf } from '../../engine/rarity';
import type { Loadout, SpellId } from '../../engine/types';
import { inWeather, isWeather, LASTS, WADE, type WeatherId } from '../../engine/weather';
import { makeInput } from '../input';
import { damageUnit, makeBattleSim, makeSchoolSim, type Sim, step, type Unit } from '../sim';

const DT = 1 / 30;
const knows = (...spells: SpellId[]): Loadout => ({ staff: 'wand', outfit: 'wizard', spells });
const MINE = knows('downpour', 'snowstorm', 'drought');
const stats = battleStats({ level: 40, loadout: MINE });
const run = (sim: Sim, seconds: number, each?: () => void) => {
  const input = makeInput();
  for (let i = 0; i < seconds / DT; i++) {
    sim.player.hp = stats.maxHp;
    step(sim, input, stats, MINE, DT);
    each?.();
  }
};
const cast = (sim: Sim, i: number, spells = MINE) => {
  const input = makeInput();
  sim.player.mana = stats.maxMana;
  sim.player.spellCd.fill(0);
  input.spells[i] = true;
  step(sim, input, stats, spells, DT);
};
function field(n = 1) {
  const sim = makeBattleSim('border', 5, stats);
  sim.arena.obstacles.length = 0;
  sim.units = sim.units.filter((u) => u.team === 1 && u.def.kind === 'soldier').slice(0, n);
  run(sim, 1);
  sim.units.forEach((u, i) => {
    Object.assign(u, { x: sim.player.x + i * 3, z: sim.player.z - 9, hp: 1e7, maxHp: 1e7, stun: 9e9, element: undefined, burn: 0, metAt: undefined });
    u.y = sim.arena.heightAt(u.x, u.z);
  });
  return sim;
}
const taken = (sim: Sim, u: Unit, element: 'fire' | 'frost' | 'storm' | 'arcane') => {
  const was = u.hp;
  damageUnit(sim, u, 1000, true, element);
  return was - u.hp;
};

describe('what weather is worth', () => {
  it('rain drowns fire and swells water; snow is for ice; a drought is for fire', () => {
    const row = (w: WeatherId) => [inWeather(w, 'fire'), inWeather(w, 'frost', 'tidewyrm'), inWeather(w, 'frost', 'icelance'), inWeather(w, 'storm')];
    expect(row('downpour')).toEqual([0.35, 1.6, 1, 1]);
    expect(row('snowstorm')).toEqual([1, 1, 1.5, 1]);
    expect(row('drought')).toEqual([1.5, 0.5, 1, 1]);
    expect(inWeather(undefined, 'fire')).toBe(1);
  });

  it('says so on the buttons', () => {
    const n = (sky?: WeatherId) => Number(tagOf('fireball', 100, undefined, undefined, sky).amount.replace(/,/g, ''));
    expect(n('downpour') / n()).toBeCloseTo(0.35, 1);
    expect(n('drought') / n()).toBeCloseTo(1.5, 1);
    for (const id of ['downpour', 'snowstorm', 'drought'] as const) expect([isWeather(id), SPELLS[id].potency, tagOf(id, 100, undefined, undefined, 'drought').amount]).toEqual([true, 0, expect.any(String)]);
  });
});

describe('weather in a fight', () => {
  it('comes when it is called, does no harm, and goes by itself', () => {
    for (const [i, id] of (['downpour', 'snowstorm', 'drought'] as const).entries()) {
      const sim = field();
      cast(sim, i);
      run(sim, 1);
      expect(sim.weather?.id).toBe(id);
      expect(sim.units[0].hp).toBe(1e7);
      run(sim, LASTS + 1);
      expect(sim.weather).toBeUndefined();
    }
  });

  it('there is only ever one of them', () => {
    const sim = field();
    cast(sim, 1);
    run(sim, 6);
    expect(sim.snow!.deep).toBe(1);
    cast(sim, 2);
    run(sim, 1);
    expect(sim.weather?.id).toBe('drought');
    run(sim, 6);
    expect(sim.snow).toBeUndefined();
  });

  it('fire does a third as much in the rain and half as much again in a drought; ice does in the snow', () => {
    const dry = (w?: WeatherId, el: 'fire' | 'frost' | 'arcane' = 'fire') => {
      const sim = field();
      if (w) sim.weather = { id: w, t: 5, left: 20, x: 0, z: 0 };
      return taken(sim, sim.units[0], el);
    };
    expect(dry('downpour') / dry()).toBeCloseTo(0.35, 3);
    expect(dry('drought') / dry()).toBeCloseTo(1.5, 3);
    expect(dry('snowstorm', 'frost') / dry(undefined, 'frost')).toBeCloseTo(1.5, 3);
    expect(dry('downpour', 'arcane') / dry(undefined, 'arcane')).toBeCloseTo(1, 3);
  });

  it('rain soaks them, so lightning goes from one to the next, and puts out whoever is burning', () => {
    const sim = field(3);
    sim.units[0].burn = 5;
    sim.weather = { id: 'downpour', t: 5, left: 20, x: 0, z: 0 };
    run(sim, 1.6);
    expect(sim.units.every((u) => (u.wet ?? 0) > 5)).toBe(true);
    expect(sim.units[0].burn).toBeLessThan(0.01);
    const was = sim.units.map((u) => u.hp);
    damageUnit(sim, sim.units[0], 1000, true, 'storm');
    expect(sim.units.filter((u, i) => u.hp < was[i]).length).toBe(3);
  });

  it('they wade through the snow, and you do not', () => {
    const go = (w?: WeatherId) => {
      const sim = field();
      const u = sim.units[0];
      Object.assign(u, { stun: 0, z: sim.player.z - 20, target: 'player' });
      if (w) sim.weather = { id: w, t: 5, left: 20, x: 0, z: 0 };
      const z = u.z;
      run(sim, 1);
      return Math.abs(u.z - z);
    };
    expect(go('snowstorm') / go()).toBeCloseTo(1 - WADE, 1);
  });

  it('Tidewyrm is worth more in the rain, and less in a drought', () => {
    const worth = (w?: WeatherId) => {
      const sim = field(2);
      if (w) sim.weather = { id: w, t: 5, left: 20, x: 0, z: 0 };
      cast(sim, 0, knows('tidewyrm'));
      expect(sim.cut?.id).toBe('tidewyrm');
      return sim.cut!.victims[0].full;
    };
    expect(worth('downpour') / worth()).toBeCloseTo(1.6, 3);
    expect(worth('drought') / worth()).toBeCloseTo(0.5, 3);
  });

  it('counts for their magic too', () => {
    const hit = (w?: WeatherId) => {
      const sim = field();
      const p = sim.player;
      if (w) sim.weather = { id: w, t: 5, left: 20, x: 0, z: 0 };
      const from = sim.units[0].uid;
      sim.projectiles.push({ id: 9999, team: 1, fromPlayer: false, x: p.x, y: p.y + 1, z: p.z - 1.2, vx: 0, vy: 0, vz: 12, damage: 60, radius: 0, element: 'fire', size: 0.2, life: 1, owner: from });
      p.hp = stats.maxHp;
      p.safe = 0;
      const input = makeInput();
      for (let i = 0; i < 8; i++) step(sim, input, stats, MINE, DT);
      return stats.maxHp - p.hp;
    };
    expect(hit()).toBeGreaterThan(0);
    expect(hit('downpour') / hit()).toBeCloseTo(0.35, 1);
    expect(hit('drought') / hit()).toBeCloseTo(1.5, 1);
  });

  it('there is none of it indoors', () => {
    const sim = makeSchoolSim(stats, 'fire');
    expect(sim.arena.school).toBe('fire');
    cast(sim, 0);
    run(sim, 1);
    expect(sim.weather).toBeUndefined();
  });
});
