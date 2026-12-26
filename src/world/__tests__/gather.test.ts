import { describe, expect, it } from '@jest/globals';
import { SPELLS } from '../../engine/content';
import { battleStats } from '../../engine/game';
import { rarityOf } from '../../engine/rarity';
import type { Loadout, SpellId } from '../../engine/types';
import { makeInput } from '../input';
import { makeBattleSim, type Pickup, step } from '../sim';

const knows = (id: SpellId): Loadout => ({ staff: 'wand', outfit: 'wizard', spells: [id, 'spark', 'mend'] });
const stats = battleStats({ level: 1, loadout: knows('mercenary') });

/** A field with nobody on it, and three of everything lying round you: ten metres off, twenty, and past where any of them reach. */
function field(id: SpellId, hp = 1, mana = 1) {
  const sim = makeBattleSim('border', 5, stats);
  const p = sim.player;
  p.travel = null;
  sim.units = [];
  sim.arena.obstacles.length = 0;
  let n = 9000;
  for (const kind of ['gold', 'health', 'mana'] as const) for (const d of [10, 20, 60]) sim.pickups.push({ id: n++, kind, x: p.x + d, y: 0, z: p.z + n % 5, amount: 7, life: 25 });
  sim.battle!.scroll = { id: 'meteor', is: 'lying', at: 0 } as never;
  sim.pickups.push({ id: n++, kind: 'scroll', x: p.x + 60, y: 0, z: p.z, amount: 1, life: 1e6 });
  Object.assign(p, { hp: stats.maxHp * hp, mana: stats.maxMana * mana });
  const input = makeInput();
  const run = (sec: number) => {
    for (let i = 0; i < sec * 30; i++) step(sim, input, stats, knows(id), 1 / 30);
  };
  const cast = () => {
    input.spells[0] = true;
    run(1 / 30);
  };
  const left = (kind: Pickup['kind']) => sim.pickups.filter((k) => k.kind === kind).length;
  return { sim, p, run, cast, left };
}

describe('what brings you what’s on the ground', () => {
  it('Mercenary brings the gold in reach, and nothing else', () => {
    const { sim, run, cast, left } = field('mercenary');
    run(1);
    expect(left('gold')).toBe(3);
    cast();
    run(3);
    expect([left('gold'), left('health'), left('mana'), left('scroll')]).toEqual([1, 3, 3, 1]);
    expect(sim.battle!.loot).toBe(14);
  });

  it('...and whatever’s dropped while it lasts, but not after', () => {
    const { sim, p, run, cast, left } = field('mercenary');
    cast();
    run(3);
    const drop = () => sim.pickups.push({ id: 1e5 + sim.time, kind: 'gold', x: p.x + 15, y: 0, z: p.z, amount: 7, life: 25 });
    drop();
    run(3);
    expect(left('gold')).toBe(1);
    run(SPELLS.mercenary.gathers!.sec);
    drop();
    run(2);
    expect(left('gold')).toBeGreaterThan(0);
    expect(p.gathers).toEqual([]);
  });

  it('Medic only brings what you need of it', () => {
    const well = field('medic');
    well.cast();
    well.run(3);
    expect(well.left('health')).toBe(3);
    const hurt = field('medic', 0.7);
    hurt.cast();
    hurt.run(3);
    expect(hurt.left('health')).toBe(2);
    expect(hurt.p.hp).toBeGreaterThan(stats.maxHp * 0.9);
  });

  it('Dowser brings mana', () => {
    const { p, run, cast, left } = field('dowser', 1, 0.2);
    cast();
    run(2);
    expect([left('mana'), left('gold')]).toEqual([1, 3]);
    expect(p.mana).toBeGreaterThan(stats.maxMana * 0.7);
  });

  it('Quartermaster brings the lot, and the scroll from right across the field', () => {
    const { sim, run, cast, left } = field('quartermaster', 0.3, 0.45);
    cast();
    run(4);
    expect([left('gold'), left('health'), left('mana'), left('scroll')]).toEqual([1, 1, 1, 0]);
    expect(sim.battle!.scroll!.is).toBe('read');
  });

  it('lets go of it if you fall', () => {
    const { sim, p, run, cast } = field('mercenary');
    cast();
    run(0.3);
    expect(sim.pickups.some((k) => k.drawn !== undefined)).toBe(true);
    p.down = 3;
    run(0.1);
    expect(sim.pickups.some((k) => k.drawn !== undefined)).toBe(false);
  });

  it('the three are one star, and the one that does it all is two', () => {
    expect((['mercenary', 'medic', 'dowser', 'quartermaster'] as const).map((id) => rarityOf(SPELLS[id]).stars)).toEqual([1, 1, 1, 2]);
  });
});
