/* Grudgestar: it takes your blows, grows, drinks mana by its size, and goes off when there's none. */
import { describe, expect, it } from '@jest/globals';
import { SPELLS } from '../../engine/content';
import { battleStats } from '../../engine/game';
import type { Loadout } from '../../engine/types';
import { GRUDGE_BREAKS, GRUDGE_PULLS, grudgeDrain, grudgeSize } from '../grudge';
import { makeInput } from '../input';
import { makeBattleSim, makeHubSim, Sim, step, Unit } from '../sim';

const KNOWS: Loadout = { staff: 'wand', outfit: 'wizard', spells: ['grudgestar', 'spark', 'mend'] };
const stats = battleStats({ level: 10, loadout: KNOWS });
const DT = 1 / 60;

/** You with the star up, and some soldiers of theirs `dist` in front of you, holding still. */
function starred(dist: number, n = 1) {
  const sim = makeBattleSim('border', 5, stats);
  sim.arena.obstacles.length = 0;
  const foes = sim.units.filter((u) => u.team === 1 && u.def.kind === 'soldier').slice(0, n);
  sim.units = foes;
  const p = sim.player;
  p.mana = stats.maxMana;
  foes.forEach((u, i) => {
    Object.assign(u, { x: p.x + (i - (n - 1) / 2) * 1.5, z: p.z - dist, state: 'windup', timer: 999, hp: 1e5, maxHp: 1e5, target: 'player' });
    u.y = sim.arena.heightAt(u.x, u.z);
  });
  const input = makeInput();
  input.spells[0] = true;
  run(sim, input, 0.1);
  expect(p.grudge).toBeTruthy();
  return { sim, foes, input, p };
}
const run = (sim: Sim, input: ReturnType<typeof makeInput>, seconds: number, each?: () => void) => {
  for (let i = 0; i < seconds / DT; i++) {
    step(sim, input, stats, KNOWS, DT);
    each?.();
  }
};
const strikes = (u: Unit, damage: number) => Object.assign(u, { state: 'windup', timer: 0, damage, swing: 0, stun: 0 });
const lost = (us: Unit[]) => us.reduce((n, u) => n + 1e5 - u.hp, 0);

describe('Grudgestar', () => {
  it('takes a blow in your place, and grows by it', () => {
    const { sim, foes, input, p } = starred(1.4);
    const hp = p.hp;
    const r = p.grudge!.r;
    strikes(foes[0], stats.maxHp * 0.8);
    run(sim, input, 0.5);
    expect(p.hp).toBeGreaterThanOrEqual(hp);
    expect(p.grudge!.held).toBeGreaterThan(0.5);
    expect(p.grudge!.r).toBeGreaterThan(r + 0.4);
  });

  it('drinks mana by its size, gives none back, and goes off when there is none', () => {
    const drop = (held: number) => {
      const { sim, input, p } = starred(60);
      p.grudge!.held = held;
      run(sim, input, 1);
      const was = p.mana;
      run(sim, input, 1);
      return was - p.mana;
    };
    expect(drop(0)).toBeCloseTo(grudgeDrain(grudgeSize(0)), 0);
    expect(drop(1) / drop(0)).toBeCloseTo(grudgeSize(1) / grudgeSize(0), 0);

    const { sim, foes, input, p } = starred(4, 3);
    p.grudge!.held = 1;
    run(sim, input, 0.6);
    const hurt = lost(foes);
    p.mana = 1;
    run(sim, input, 0.8);
    expect(p.grudge).toBeNull();
    expect(p.spellCd[0]).toBeGreaterThan(SPELLS.grudgestar.cooldown - 2);
    expect(lost(foes) - hurt).toBeGreaterThan(stats.power * SPELLS.grudgestar.potency * 3);
    // (And your mana comes back again.)
    const dry = p.mana;
    run(sim, input, 1);
    expect(p.mana).toBeGreaterThan(dry);
  });

  it('goes off harder and wider the bigger it is', () => {
    const burst = (held: number, dist: number) => {
      const { sim, foes, input, p } = starred(dist);
      p.grudge!.held = held;
      run(sim, input, 1.5);
      const was = lost(foes);
      input.spells[0] = true;
      run(sim, input, 0.6);
      expect(p.grudge).toBeNull();
      return lost(foes) - was;
    };
    expect(burst(2, 5)).toBeGreaterThan(burst(0, 5) * 2);
    expect(burst(0, 14)).toBe(0);
  });

  it('shocks whoever comes near it, drawing them in once it is big enough', () => {
    const { sim, foes, input, p } = starred(7);
    run(sim, input, 1.5);
    expect(Math.hypot(foes[0].x - p.x, foes[0].z - p.z)).toBeGreaterThan(6.5);
    p.grudge!.held = 3;
    run(sim, input, 2);
    expect(lost(foes)).toBeGreaterThan(0);
    expect(Math.hypot(foes[0].x - p.x, foes[0].z - p.z)).toBeLessThan(6);
  });

  it('breaks what stands in its way when it is big, and not before', () => {
    const walled = (held: number) => {
      const { sim, input, p } = starred(60);
      const rock = { kind: 'rock' as const, x: p.x + 3.5, z: p.z, r: 1, h: 1.5, rot: 0, s: 1, hp: 400, maxHp: 400, broken: false };
      sim.arena.obstacles.push(rock);
      p.grudge!.held = held;
      p.mana = 1e4;
      run(sim, input, 6);
      return rock.broken;
    };
    expect(grudgeSize(2)).toBeGreaterThan(GRUDGE_BREAKS);
    expect(walled(2)).toBe(true);
    expect(walled(0)).toBe(false);
  });

  it('is gone when you fall or leave', () => {
    const { sim, input, p } = starred(60);
    p.down = 1;
    run(sim, input, 0.1);
    expect(p.grudge ?? null).toBeNull();
    expect(sim.acts?.some((a) => a.id === 'grudgestar') ?? false).toBe(false);
  });

  it('grows by itself in the training yard, and goes off', () => {
    const sim = makeHubSim(stats);
    const y = sim.arena.yard!;
    Object.assign(sim.player, { x: y.x, z: y.z, travel: null, down: 0 });
    sim.player.y = sim.arena.heightAt(y.x, y.z);
    const input = makeInput();
    input.spells[0] = true;
    run(sim, input, 6);
    expect(sim.player.grudge!.r).toBeGreaterThan(GRUDGE_PULLS);
    run(sim, input, 10);
    expect(sim.player.grudge ?? null).toBeNull();
  });
});
