/* Lattice Ward: yours (plates, the ball, the blow thrown back) and the enemy mages'. */
import { describe, expect, it } from '@jest/globals';
import { battleStats } from '../../engine/game';
import { through } from '../../engine/levels';
import type { Loadout } from '../../engine/types';
import { makeInput } from '../input';
import { BALL, isShut, latticeUp } from '../lattice';
import { makeBattleSim, Sim, step, Unit } from '../sim';

const KNOWS: Loadout = { staff: 'wand', outfit: 'wizard', spells: ['latticeward', 'spark', 'mend'] };
const stats = battleStats({ level: 1, loadout: KNOWS });
const DT = 1 / 60;

/** You, and one soldier of theirs (or a mage) `dist` off to the side `yaw`, holding still. */
function facing(dist: number, yaw = Math.PI, kind = 'soldier') {
  const sim = makeBattleSim('border', 5, stats);
  sim.arena.obstacles.length = 0;
  const foe = sim.units.find((u) => u.team === 1 && u.def.kind === kind)!;
  sim.units = [foe];
  const p = sim.player;
  Object.assign(foe, { x: p.x + Math.sin(yaw) * dist, z: p.z + Math.cos(yaw) * dist, state: 'windup', timer: 999, hp: 1e5, maxHp: 1e5, target: 'player' });
  foe.y = sim.arena.heightAt(foe.x, foe.z);
  p.yaw = Math.PI;
  return { sim, foe, input: makeInput() };
}
const run = (sim: Sim, input: ReturnType<typeof makeInput>, seconds: number, each?: () => void) => {
  for (let i = 0; i < seconds / DT; i++) {
    step(sim, input, stats, KNOWS, DT);
    each?.();
  }
};
/** Its blow lands on the next step. */
/** (`harm`: what's to reach you, past your defense.) */
const strikes = (u: Unit, harm: number) => Object.assign(u, { state: 'windup', timer: 0, harm: harm / through(u.level, stats.defense), swing: 0 });
const words = (sim: Sim) => (sim.pops ?? []).filter((q) => q.kind === 'word').map((q) => q.word);

describe('Lattice Ward', () => {
  it.each([['in front', Math.PI], ['behind', 0], ['the left', Math.PI / 2]])('stops a blow from %s, on a plate that comes there', (_, yaw) => {
    const { sim, foe, input } = facing(1.6, yaw);
    input.spells[0] = true;
    run(sim, input, 0.6);
    const hp = sim.player.hp;
    strikes(foe, 12);
    run(sim, input, 0.1);
    expect(sim.player.hp).toBe(hp);
    const l = sim.player.lattice!;
    expect(l.plates.length).toBe(1);
    expect(Math.abs(Math.atan2(Math.sin(l.plates[0].yaw - yaw), Math.cos(l.plates[0].yaw - yaw)))).toBeLessThan(0.3);
  });

  it('is gone after its six seconds, and stops nothing then', () => {
    const { sim, foe, input } = facing(1.6);
    input.spells[0] = true;
    run(sim, input, 6.4);
    expect(latticeUp(sim.player.lattice)).toBe(false);
    const hp = sim.player.hp;
    strikes(foe, 12);
    run(sim, input, 0.1);
    expect(sim.player.hp).toBeLessThan(hp);
  });

  it('a plate takes only so much, a heavy blow wears it faster, and its side stands open a while once it goes', () => {
    const { sim, foe, input } = facing(1.6);
    input.spells[0] = true;
    run(sim, input, 0.6);
    const l = sim.player.lattice!;
    strikes(foe, l.worth * 0.5);
    run(sim, input, 0.05);
    expect(l.plates[0].hp).toBeCloseTo(l.worth * 0.5, 3);
    foe.def = { ...foe.def, kind: 'brute' };
    const hp = sim.player.hp;
    strikes(foe, l.worth * 0.5);
    run(sim, input, 0.05);
    expect(l.plates[0].broke).toBeGreaterThan(0);
    const after = sim.player.hp;
    expect(hp - after).toBeLessThan(l.worth * 0.3);
    strikes(foe, 10);
    run(sim, input, 0.05);
    expect(sim.player.hp).toBeLessThan(after);
  });

  it('cast just as the blow lands, it goes back at whoever struck', () => {
    const { sim, foe, input } = facing(1.6);
    run(sim, input, 0.2);
    const hp = sim.player.hp;
    input.spells[0] = true;
    run(sim, input, 0.1);
    strikes(foe, 12);
    run(sim, input, 0.5);
    expect(sim.player.hp).toBe(hp);
    expect(1e5 - foe.hp).toBeGreaterThan(stats.power * 2.9);
    expect(foe.stun).toBeGreaterThan(0);
    expect(words(sim)).toContain('PERFECT');
  });

  it('held, it closes into a ball: nothing gets in, nor at those beside you, and it drinks mana till it falls', () => {
    const { sim, foe, input } = facing(9);
    const friend = { ...foe, uid: 9001, team: 0 as const, x: sim.player.x + 1.5, z: sim.player.z, hp: 100, maxHp: 100, state: 'move' as const, timer: 0, target: null };
    sim.units.push(friend);
    input.spells[0] = true;
    input.spellHeld[0] = true;
    run(sim, input, 0.8);
    expect(isShut(sim.player.lattice)).toBe(true);
    // One of theirs walks into it, and strikes at you both.
    Object.assign(friend, { x: sim.player.x + 1.5, z: sim.player.z, hp: 100, state: 'windup', timer: 999 });
    Object.assign(foe, { x: sim.player.x, z: sim.player.z - 1.4 });
    const hp = sim.player.hp;
    const mana = sim.player.mana;
    for (let i = 0; i < 6; i++) {
      foe.target = i % 2 ? 'player' : friend;
      strikes(foe, 40);
      run(sim, input, 0.08);
    }
    expect(sim.player.hp).toBe(hp);
    expect(friend.hp).toBe(100);
    expect(sim.player.mana).toBeLessThan(mana - 10);
    foe.state = 'windup';
    foe.timer = 999;
    run(sim, input, 0.5);
    expect(Math.hypot(foe.x - sim.player.x, foe.z - sim.player.z)).toBeGreaterThan(BALL);
    let broke = false;
    run(sim, input, 12, () => (broke ||= !!sim.player.lattice?.broken));
    expect(broke).toBe(true);
    expect(latticeUp(sim.player.lattice)).toBe(false);
  });

  it('let go, the ball opens again and the mana comes back', () => {
    const { sim, input } = facing(30);
    input.spells[0] = input.spellHeld[0] = true;
    run(sim, input, 1.2);
    expect(isShut(sim.player.lattice)).toBe(true);
    input.spellHeld[0] = false;
    run(sim, input, 0.6);
    expect(isShut(sim.player.lattice)).toBe(false);
    expect(latticeUp(sim.player.lattice)).toBe(true);
    const mana = sim.player.mana;
    run(sim, input, 1);
    expect(sim.player.mana).toBeGreaterThan(mana);
  });
});

describe("an enemy mage's plate", () => {
  it('there are a few of them on a front, on their side only', () => {
    for (const id of ['border', 'dunes', 'pass', 'gate', 'sundering']) {
      const sim = makeBattleSim(id, 3, stats);
      const mages = sim.units.filter((u) => u.def.kind === 'mage');
      expect(mages.length).toBeGreaterThan(0);
      expect(mages.length).toBeLessThan(8);
      expect(mages.every((u) => u.team === 1 && u.screen)).toBe(true);
    }
  });

  /** What one bolt of yours does to a mage whose plate is turned to `turned`. */
  function bolt(turned: number) {
    const { sim, foe, input } = facing(5, Math.PI, 'mage');
    foe.screen!.yaw = turned;
    foe.screen!.hp = foe.screen!.max = 400;
    input.cast = true;
    run(sim, input, 0.5);
    return 1e5 - foe.hp;
  }
  it('stops your light blows from the front, and not from behind', () => {
    expect(bolt(0)).toBe(0);
    expect(bolt(Math.PI)).toBeGreaterThan(0);
  });

  it('breaks to a heavy blow, leaves the mage reeling, and is a while coming back', () => {
    const { sim, foe, input } = facing(2.4, Math.PI, 'mage');
    foe.screen!.yaw = 0;
    foe.screen!.hp = foe.screen!.max = stats.power * 2;
    sim.player.surge = 0;
    input.heavy = true;
    run(sim, input, 1.2);
    input.heavy = false;
    let reeling = 0;
    run(sim, input, 1.2, () => (reeling = Math.max(reeling, foe.stun)));
    expect(words(sim)).toContain('BROKEN');
    expect(reeling).toBeGreaterThan(0.9);
    expect(foe.screen!.back).toBeGreaterThan(sim.time + 3);
  });
});
