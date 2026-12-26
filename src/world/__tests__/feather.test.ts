/* Pell's feather on the field: near where you come down on each of the six, somewhere you can get to, and read by standing
   still beside it. */
import { describe, expect, it } from '@jest/globals';
import { PLACES, pullFrom } from '../../engine/feather';
import { battleStats, newGame } from '../../engine/game';
import { BESIDE_POST, HANGS, makePost, SETTLES, stepPost } from '../featherpost';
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
    expect(wayOf(sim, null)?.say).toBe('Hang up Pell’s feather');
    f.up = 0;
    expect(wayOf(sim, null)?.say).toBe('Stand still by the feather');
    expect(makeBattleSim(id, 5, battleStats(hero)).battle!.feather).toBeUndefined();
  });

  it('has nothing on it till you’ve come and hung it up, and it stays there after', () => {
    const f = makePost({ x: 0, z: 0 }, 1);
    for (let t = 0; t < 5; t += 0.1) expect(stepPost(f, { x: BESIDE_POST + 1, z: 0 }, true, 0.1)).toBeNull();
    expect([f.up, f.k]).toEqual([-1, 0]);
    expect(stepPost(f, { x: 2, z: 1 }, false, 0.1)).toBe('hung');
    expect([f.up, f.from]).toEqual([0, { x: 2, z: 1 }]);
    // (Going off again doesn't take it down.)
    for (let t = 0; t < 5; t += 0.1) expect(stepPost(f, { x: 40, z: 0 }, true, 0.1)).toBeNull();
    expect(f.up).toBeGreaterThan(HANGS);
  });

  it('is read once it’s been left alone, and only the once', () => {
    const f = makePost({ x: 0, z: 0 }, 1);
    const at = { x: BESIDE_POST - 1, z: 0 };
    expect(stepPost(f, at, false, 0.1)).toBe('hung');
    for (let t = 0; t < 10; t += 0.1) expect(stepPost(f, at, false, 0.1)).toBeNull();
    expect(f.k).toBe(0);
    const said = [];
    for (let t = 0; t < SETTLES * 2; t += 0.1) said.push(stepPost(f, at, true, 0.1));
    expect(said.filter(Boolean)).toEqual(['read']);
  });
});
