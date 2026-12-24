/* Locust Swarm: no harm done, but nobody it settles on is after you (or anyone) till the locusts have gone. */
import { describe, expect, it } from '@jest/globals';
import { battleStats } from '../../engine/game';
import type { Loadout } from '../../engine/types';
import { makeInput } from '../input';
import { SWARM, SWARM_FOES, SWARM_GREAT, swarmed } from '../locusts';
import { makeBattleSim, makeHubSim, type Sim, step, type Unit } from '../sim';
import { swatting } from '../swat';

const KNOWS: Loadout = { staff: 'wand', outfit: 'wizard', spells: ['locustswarm', 'spark', 'mend'] };
const stats = battleStats({ level: 10, loadout: KNOWS });
const DT = 1 / 60;
const run = (sim: Sim, input: ReturnType<typeof makeInput>, seconds: number, each?: () => void) => {
  for (let i = 0; i < seconds / DT; i++) {
    step(sim, input, stats, KNOWS, DT);
    each?.();
  }
};

/** You with `n` of theirs round you, all of them after you, and nobody else on the field. */
function beset(n = 4, kind = 'soldier') {
  const sim = makeBattleSim('border', 5, stats);
  sim.arena.obstacles.length = 0;
  const foes = sim.units.filter((u) => u.team === 1 && (kind === 'any' || u.def.kind === kind)).slice(0, n);
  sim.units = foes;
  const p = sim.player;
  p.mana = stats.maxMana;
  foes.forEach((u, i) => {
    const a = (i / n) * Math.PI * 2;
    Object.assign(u, { x: p.x + Math.sin(a) * 4, z: p.z + Math.cos(a) * 4, state: 'move', timer: 0, hp: 1e5, maxHp: 1e5, target: 'player', stun: 0, perch: undefined });
    u.y = sim.arena.heightAt(u.x, u.z);
  });
  return { sim, foes, p, input: makeInput() };
}
const after = (foes: Unit[]) => foes.filter((u) => u.target === 'player').length;

describe('Locust Swarm', () => {
  it('takes everyone off you while it lasts, and harms nobody', () => {
    const { sim, foes, p, input } = beset(6);
    run(sim, input, 1);
    expect(after(foes)).toBeGreaterThan(3);
    foes.forEach((u) => (u.hp = u.maxHp));
    input.spells[0] = true;
    run(sim, input, 0.1);
    input.spells[0] = false;
    run(sim, input, 1.4);
    expect(foes.every((u) => (u.pester ?? 0) > 5)).toBe(true);
    p.hp = stats.maxHp;
    let blows = 0;
    run(sim, input, SWARM - 2, () => (blows += foes.filter((u) => u.state === 'windup' || u.target).length));
    expect(blows).toBe(0);
    expect(p.hp).toBe(stats.maxHp);
    expect(foes.every((u) => u.hp === u.maxHp)).toBe(true);
    // And then they remember you.
    run(sim, input, 4);
    expect(foes.every((u) => !u.pester)).toBe(true);
    expect(after(foes)).toBeGreaterThan(3);
    expect(sim.acts?.length ?? 0).toBe(0);
  });

  it('goes for whoever is after you first, and only so many', () => {
    const you = { x: 0, z: 0 };
    const at = { x: 0, z: -12 };
    const hunter = { x: 22, z: 0, target: 'player' };
    const far = { x: 40, z: 0, target: null };
    const crowd = Array.from({ length: 30 }, (_, i) => ({ x: (i % 6) - 3, z: -12 + Math.floor(i / 6), target: null }));
    const went = swarmed([far, ...crowd, hunter], you, at);
    expect(went).toHaveLength(SWARM_FOES);
    expect(went[0]).toBe(hunter);
    expect(went).not.toContain(far);
  });

  it('moves on when the one it is on falls', () => {
    const { sim, foes, p, input } = beset(2);
    // (One of them too far off to be gone for at first, but near enough to the other.)
    Object.assign(foes[1], { x: p.x, z: p.z - 45, target: null });
    input.spells[0] = true;
    run(sim, input, 0.1);
    input.spells[0] = false;
    run(sim, input, 1.4);
    expect(foes[0].pester).toBeGreaterThan(0);
    expect(foes[1].pester ?? 0).toBe(0);
    Object.assign(foes[1], { x: foes[0].x + 5, z: foes[0].z });
    foes[0].state = 'dead';
    foes[0].timer = 99;
    run(sim, input, 1.2);
    expect(foes[1].pester).toBeGreaterThan(4);
  });

  it('keeps a Warlord busy, but not for so long', () => {
    const { sim, foes, input } = beset(1);
    foes[0].def = { ...foes[0].def, kind: 'boss' };
    input.spells[0] = true;
    run(sim, input, 0.1);
    input.spells[0] = false;
    run(sim, input, 1.2);
    expect(foes[0].pester).toBeGreaterThan(1);
    expect(foes[0].pester).toBeLessThanOrEqual(SWARM_GREAT);
    run(sim, input, SWARM_GREAT + 0.2);
    expect(foes[0].pester).toBe(0);
  });

  it('works on the dummies in the yard, and with nobody there', () => {
    const sim = makeHubSim(stats);
    const y = sim.arena.yard!;
    Object.assign(sim.player, { x: y.x, z: y.z, travel: null, down: 0, mana: 999 });
    sim.player.y = sim.arena.heightAt(y.x, y.z);
    const input = makeInput();
    input.spells[0] = true;
    run(sim, input, 0.1);
    input.spells[0] = false;
    run(sim, input, 1.5);
    expect(sim.units.filter((u) => u.home && u.pester).length).toBeGreaterThan(2);
    const none = beset(0);
    none.input.spells[0] = true;
    run(none.sim, none.input, 3);
    expect(none.sim.acts?.length ?? 0).toBe(0);
  });

  it('swats without a jump in it, and lets the arms go as they leave', () => {
    let last = swatting(0, 7, 1);
    for (let t = 1 / 60; t < 6; t += 1 / 60) {
      const s = swatting(t, 7, 1);
      expect(Math.hypot(...s.r.map((v, i) => v - last.r[i]))).toBeLessThan(0.35);
      last = s;
    }
    expect(swatting(1, 7, 0)).toMatchObject({ rs: 1, ls: 1, walk: 1, lean: 0 });
  });
});
