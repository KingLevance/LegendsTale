/* Skyfang Drake: whoever's still standing when it's over can't move for a while, with lightning going through them. */
import { describe, expect, it } from '@jest/globals';
import { battleStats } from '../../engine/game';
import type { Loadout } from '../../engine/types';
import { cutDef } from '../cutaway';
import { makeInput } from '../input';
import { SHOCK_GREAT, SHOCK_TIME } from '../shocked';
import { makeBattleSim, step } from '../sim';

const KNOWS: Loadout = { staff: 'wand', outfit: 'wizard', spells: ['stormdrake', 'spark', 'mend'] };
const stats = battleStats({ level: 30, loadout: KNOWS });
const DT = 1 / 60;

/** Six of theirs in front of you with this much health, the sixth a great one, and the spell cast at them. */
function struck(hp: number) {
  const sim = makeBattleSim('border', 5, stats);
  sim.cut = null;
  sim.arena.obstacles.length = 0;
  const foes = sim.units.filter((u) => u.team === 1 && u.def.kind === 'soldier').slice(0, 6);
  sim.units = foes;
  const p = sim.player;
  Object.assign(p, { mana: stats.maxMana, travel: null });
  foes[5].def = { ...foes[5].def, kind: 'boss' };
  foes.forEach((u, i) => {
    Object.assign(u, { x: p.x + (i - 2.5) * 1.6, z: p.z - 9, state: 'move', timer: 0, hp, maxHp: hp, target: 'player', stun: 0, perch: undefined });
    u.y = sim.arena.heightAt(u.x, u.z);
  });
  const input = makeInput();
  input.camYaw = 0;
  const run = (sec: number, each?: () => void) => {
    for (let i = 0; i < sec / DT; i++) {
      step(sim, input, stats, KNOWS, DT);
      each?.();
    }
  };
  input.spells[0] = true;
  run(DT * 2);
  input.spells[0] = false;
  let secs = 0;
  while (sim.cut && secs++ < 40 * 60) run(DT);
  return { sim, foes, run, secs: secs / 60 };
}

describe('what Skyfang Drake leaves behind it', () => {
  it('holds whoever’s still standing where they are, and then lets them go', () => {
    const { sim, foes, run } = struck(1e6);
    expect(sim.cut).toBeNull();
    expect(foes.every((u) => (u.shocked ?? 0) > 1 && u.down <= 0 && u.air <= 0)).toBe(true);
    // (The great, not so long.)
    expect(foes[5].shocked!).toBeLessThanOrEqual(SHOCK_TIME * SHOCK_GREAT);
    const at = foes.map((u) => [u.x, u.z]);
    let blows = 0;
    run(1.2, () => (blows += foes.filter((u) => u.state !== 'move').length));
    expect(blows).toBe(0);
    expect(foes.map((u) => [u.x, u.z])).toEqual(at);
    run(SHOCK_TIME);
    expect(foes.every((u) => !u.shocked)).toBe(true);
    run(1.5);
    expect(foes.some((u, i) => Math.hypot(u.x - at[i][0], u.z - at[i][1]) > 0.5 || u.state !== 'move')).toBe(true);
  });

  it('is over sooner with nobody left', () => {
    const { foes, secs } = struck(1);
    expect(foes.every((u) => u.state === 'dead' && !u.shocked)).toBe(true);
    expect(secs).toBeLessThan(cutDef('stormdrake')!.dur - 0.5);
  });
});
