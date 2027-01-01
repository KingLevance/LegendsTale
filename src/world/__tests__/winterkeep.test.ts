/* Winterkeep: whoever it fells is kept, stood in ice, till they thaw or are broken. */
import { describe, expect, it } from '@jest/globals';
import { STAFFS } from '../../engine/content';
import { battleStats } from '../../engine/game';
import type { Loadout, StaffId } from '../../engine/types';
import { KEPT, KEPT_MOST } from '../axeblows';
import { makeInput } from '../input';
import { makeBattleSim, makeHubSim, type Sim, startAct, step } from '../sim';

const using = (staff: StaffId): Loadout => ({ staff, outfit: 'wizard', spells: ['firebolt'] });
const statsOf = (staff: StaffId) => battleStats({ level: 1, loadout: using(staff) });
/** So many foes in front of you, each with one breath left in them, who don't fight back. */
function field(at: [number, number][], hp = 1) {
  const sim = makeBattleSim('border', 5, statsOf('winterkeep'));
  const foes = sim.units.filter((u) => u.team === 1 && u.def.kind === 'soldier').slice(0, at.length);
  sim.units = foes;
  sim.arena.obstacles.length = 0;
  foes.forEach((f, i) => {
    Object.assign(f, { x: sim.player.x + at[i][0], z: sim.player.z - at[i][1], state: 'windup', timer: 999, hp, maxHp: 100 });
    f.y = sim.arena.heightAt(f.x, f.z);
  });
  return { sim, foes };
}
const run = (sim: Sim, seconds: number, cast = false, staff: StaffId = 'winterkeep') => {
  const input = makeInput();
  input.cast = cast;
  for (let i = 0; i < seconds * 30; i++) step(sim, input, statsOf(staff), using(staff), 1 / 30);
};
const strike = (sim: Sim, id: string, pow = 60) => startAct(sim, id, 'frost', { pow, yaw: Math.PI, x: sim.player.x, z: sim.player.z, y: sim.player.y, rad: 1 });

describe('Winterkeep', () => {
  it('keeps whoever it fells, stood where they were, and they’ve been beaten all the same', () => {
    const { sim, foes } = field([[0, 3]]);
    const kills = sim.battle!.kills;
    const [x, z] = [foes[0].x, foes[0].z];
    run(sim, 0.6, true);
    expect(foes[0].state).toBe('dead');
    expect(foes[0].kept).toBeGreaterThan(KEPT - 1);
    expect(sim.battle!.kills).toBe(kills + 1);
    expect(foes[0].down).toBe(0);
    expect(Math.hypot(foes[0].x - x, foes[0].z - z)).toBeLessThan(0.5);
    run(sim, KEPT);
    expect(foes[0].kept ?? 0).toBe(0);
  });

  it('is the only one that does', () => {
    const { sim, foes } = field([[0, 3]]);
    run(sim, 1.2, true, 'worldbreaker');
    expect(foes[0].state).toBe('dead');
    expect(foes[0].kept).toBeUndefined();
  });

  it.each(['heavy.axe', 'air.axe'])('%s breaks them, and that hurts whoever’s standing by, and doesn’t keep them', (id) => {
    const { sim, foes } = field([[0, 14], [1.5, 15], [-1.5, 14.5]]);
    const [kept, near, dies] = foes;
    Object.assign(kept, { state: 'dead', hp: 0, kept: 10 });
    Object.assign(near, { hp: 5000, maxHp: 5000 });
    strike(sim, id);
    run(sim, 1.2);
    expect(kept.kept).toBeLessThan(0);
    expect(near.hp).toBeLessThan(5000);
    expect(dies.state).toBe('dead');
    expect(dies.kept).toBeUndefined();
  });

  it('keeps no more than so many at once', () => {
    const { sim, foes } = field(Array.from({ length: KEPT_MOST + 4 }, (_, i): [number, number] => [(i % 4) * 0.5 - 0.8, 2 + Math.floor(i / 4) * 0.4]));
    strike(sim, 'arm.axe2');
    run(sim, 0.7);
    expect(foes.filter((f) => f.state === 'dead').length).toBeGreaterThan(KEPT_MOST);
    expect(foes.filter((f) => (f.kept ?? 0) > 0)).toHaveLength(KEPT_MOST);
  });

  it('keeps the yard’s dummies too, and they come back as they ever did', () => {
    const sim = makeHubSim(statsOf('winterkeep'));
    const u = sim.units.find((o) => o.team === 1 && o.home)!;
    sim.player.x = u.x;
    sim.player.z = u.z + 3;
    run(sim, 0.1); // (he's only as tough as you need once you're there)
    Object.assign(u, { hp: 1, rest: 2 }); // (and worn down to it just now, or he'd be mending)
    strike(sim, 'arm.axe2');
    run(sim, 0.8);
    expect(u.state).toBe('dead');
    expect(u.kept).toBeGreaterThan(0);
    run(sim, KEPT + 12);
    expect(u.state).not.toBe('dead');
    expect(u.kept).toBeUndefined();
  });

  it('is Ivo’s to tell you of, and nobody sells it', () => {
    expect(STAFFS.winterkeep).toMatchObject({ from: 'quest', price: 0, kind: 'axe' });
  });
});
