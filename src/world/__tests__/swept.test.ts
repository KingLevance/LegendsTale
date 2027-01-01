/* A great move hits everyone who's stood in it, however many that is, as hard as it says and no matter that it only takes hold of those at
   its heart; and with nobody in particular in mind it's thrown into the thick of them, not at some straggler. */
import { describe, expect, it } from '@jest/globals';
import { battleStats, newGame } from '../../engine/game';
import type { Loadout } from '../../engine/types';
import { type Cut, cutDef, cutIds } from '../cutaway';
import { makeInput } from '../input';
import { deploy, makeBattleSim, type Sim, step, type Unit } from '../sim';

const stats = battleStats({ ...newGame(1, 'Aria', 'fire').hero, level: 60 });
const loadout: Loadout = { staff: 'wand', outfit: 'wizard', spells: ['bladechoir', 'spark', 'frostnova'] };
/** Those that are one against one, or aren't a blow at all. */
const NOT = /^(come|scales|foe|slipstream|stair|subjugate)/;

/** Stood on the field with so many of them, each put where `at` says (from where you are, in front being less than nothing). */
function field(n: number, at: (i: number) => [number, number]): { sim: Sim; foes: Unit[] } {
  const sim = makeBattleSim('sundering', 1, stats);
  deploy(sim, stats, loadout);
  const p = sim.player;
  for (let i = 0; i < 400 && (p.travel || i < 30); i++) {
    step(sim, makeInput(), stats, loadout, 1 / 30);
    p.hp = stats.maxHp;
  }
  const foes = sim.units.filter((u) => u.team === 1 && u.state !== 'dead' && u.def.kind !== 'boss').slice(0, n);
  sim.units = foes;
  p.mana = stats.maxMana;
  p.y = sim.arena.heightAt(p.x, p.z);
  foes.forEach((u, i) => {
    const [x, z] = at(i);
    Object.assign(u, { x: p.x + x, z: p.z + z, hp: 1e9, maxHp: 1e9, state: 'windup', timer: 999, stun: 0 });
    u.y = sim.arena.heightAt(u.x, u.z);
  });
  return { sim, foes };
}
function cast(sim: Sim): Cut {
  const input = makeInput();
  input.spells[0] = true;
  for (let i = 0; i < 30 && !sim.cut; i++) step(sim, input, stats, loadout, 1 / 30);
  return sim.cut!;
}
function see(sim: Sim) {
  const c = sim.cut;
  for (let i = 0; i < 3000 && sim.cut === c; i++) {
    sim.cues.length = 0;
    step(sim, makeInput(), stats, loadout, 1 / 30);
  }
}

describe('a great move', () => {
  it('takes hold of everybody at its heart, and hits everybody else in it', () => {
    // (Thirty of them close together; and twenty more a good way out, but where the swords come down.)
    const { sim, foes } = field(50, (i) => (i < 30 ? [(i % 6) - 2.5, -8 - Math.floor(i / 6)] : [-19 + 2 * (i - 30), -30]));
    const c = cast(sim);
    expect(c.victims.length).toBe(30);
    expect(c.rest!.size).toBe(20);
    see(sim);
    const full = Math.min(...c.victims.map((v) => v.full));
    for (const u of foes) expect(u.maxHp - u.hp).toBeGreaterThan(full * 0.6);
    // And every blow on every one of them's counted.
    expect(c.hits).toBeGreaterThan(50 * 6);
    expect(c.said).toBe(true);
  });

  it('whichever it is, with thirty-odd in it, has the whole of itself for every one of them', () => {
    const short: string[] = [];
    for (const id of cutIds()) {
      const def = cutDef(id)!;
      if (NOT.test(id) || def.duel) continue;
      const { sim } = field(34, (i) => [(i % 6) - 2.5, -7 - Math.floor(i / 6)]);
      const c = cast(sim);
      // (Any of them will do to begin it: it's the same people in the same place.)
      Object.assign(c, { id, dur: def.dur });
      see(sim);
      const n = c.victims.filter((v) => v.dealt < v.full * 0.95).length;
      if (c.victims.length !== 34 || n) short.push(`${id}: ${n} of ${c.victims.length}`);
      const wide = c.blast ?? def.blast ?? 0;
      if (wide < def.area * 1.5) short.push(`${id}: reaches ${wide}`);
    }
    expect(short).toEqual([]);
  }, 240000);

  it('is thrown into the thick of them, and not at one on his own', () => {
    const crowd = (i: number): [number, number] => (i ? [13 + (i % 5), -9 - Math.floor(i / 5)] : [0, -20]);
    const { sim, foes } = field(26, crowd);
    const c = cast(sim);
    expect(c.victims[0].u).not.toBe(foes[0]);
    expect(c.victims.length + c.rest!.size).toBe(26);
    // But whoever you've picked out is who it's for.
    const other = field(26, crowd);
    other.sim.lock = other.foes[0].uid;
    expect(cast(other.sim).victims[0].u).toBe(other.foes[0]);
  });
});
