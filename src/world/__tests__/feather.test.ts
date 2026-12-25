/* Pell's feather on the field: near where you come down on each of the six, somewhere you can get to, and read by standing
   still beside it. */
import { describe, expect, it } from '@jest/globals';
import { PLACES, pullFrom } from '../../engine/feather';
import { battleStats, newGame } from '../../engine/game';
import { BESIDE_POST, makePost, SETTLES, stepPost } from '../featherpost';
import { wayOf } from '../guide';
import { makeBattleSim } from '../sim';

const hero = { ...newGame(3, 'Aria', 'fire').hero, licensed: true };
describe('the feather’s post', () => {
  it.each(Object.keys(PLACES))('stands by where you land on %s, and the arrow goes to it', (id) => {
    const sim = makeBattleSim(id, 5, battleStats(hero), null, null, 1, true);
    const f = sim.battle!.feather!;
    const p = sim.player;
    expect(Math.hypot(f.x - p.x, f.z - p.z)).toBeLessThan(45);
    expect(sim.arena.obstacles.every((o) => Math.hypot(o.x - f.x, o.z - f.z) >= o.r)).toBe(true);
    expect(f.yaw).toBeCloseTo(pullFrom(id));
    p.travel = null;
    expect(wayOf(sim, null)?.say ?? '').toContain('feather');
    expect(makeBattleSim(id, 5, battleStats(hero)).battle!.feather).toBeUndefined();
  });

  it('is read once it’s been left alone, and only the once', () => {
    const f = makePost({ x: 0, z: 0 }, 1);
    const at = { x: BESIDE_POST - 1, z: 0 };
    expect(stepPost(f, at, false, 0.1)).toBe('beside');
    for (let t = 0; t < 10; t += 0.1) expect(stepPost(f, at, false, 0.1)).toBeNull();
    expect(f.k).toBe(0);
    const said = [];
    for (let t = 0; t < SETTLES * 2; t += 0.1) said.push(stepPost(f, at, true, 0.1));
    expect(said.filter(Boolean)).toEqual(['read']);
  });
});
