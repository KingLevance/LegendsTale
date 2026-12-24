/* Scales of Truth: what you do is weighed against what's done to you, and its sword falls on one of you. */
import { describe, expect, it } from '@jest/globals';
import { battleStats } from '../../engine/game';
import type { Loadout } from '../../engine/types';
import { makeInput } from '../input';
import { lean, verdict, weigh, WEIGHING, weighDone, weighTaken, WORST } from '../scales';
import { makeBattleSim, makeHubSim, type Sim, step, type Unit } from '../sim';

const KNOWS: Loadout = { staff: 'wand', outfit: 'wizard', spells: ['scalesoftruth', 'spark', 'mend'] };
const stats = battleStats({ level: 10, loadout: KNOWS });
const DT = 1 / 60;

/** You being weighed, and some soldiers of theirs in front of you, holding still. */
function weighed(n = 3) {
  const sim = makeBattleSim('border', 5, stats);
  sim.arena.obstacles.length = 0;
  const foes = sim.units.filter((u) => u.team === 1 && u.def.kind === 'soldier').slice(0, n);
  sim.units = foes;
  const p = sim.player;
  p.mana = stats.maxMana;
  foes.forEach((u, i) => {
    Object.assign(u, { x: p.x + (i - (n - 1) / 2) * 1.5, z: p.z - 5, state: 'windup', timer: 999, hp: 1e5, maxHp: 1e5, target: 'player' });
    u.y = sim.arena.heightAt(u.x, u.z);
  });
  const input = makeInput();
  input.spells[0] = true;
  run(sim, input, 0.1);
  expect(p.scales).toBeTruthy();
  return { sim, foes, input, p };
}
const run = (sim: Sim, input: ReturnType<typeof makeInput>, seconds: number) => {
  for (let i = 0; i < seconds / DT; i++) step(sim, input, stats, KNOWS, DT);
};
/** On to the verdict. */
const judge = (sim: Sim, input: ReturnType<typeof makeInput>) => {
  sim.player.scales!.t = WEIGHING - 0.05;
  run(sim, input, 0.15);
};
const lost = (us: Unit[]) => us.reduce((n, u) => n + 1e5 - u.hp, 0);

describe('Scales of Truth', () => {
  it('weighs what you take more heavily than what you do', () => {
    const even = { t: 0, done: 0, taken: 0, tilt: 0, swing: 0, x: 0, y: 0, z: 0 };
    weighDone(even, 300, 30);
    weighTaken(even, 300, 300);
    expect(lean(even)).toBeLessThan(0);
    expect(verdict({ done: 0, taken: 0 })).toBeNull();
    expect(verdict({ done: 3, taken: 0.5 })!.worth).toBeGreaterThan(verdict({ done: 1, taken: 0.5 })!.worth);
    expect(verdict({ done: 0, taken: 50 })).toEqual({ kind: 'against', worth: WORST });
    for (let i = 0; i < 300; i++) weigh(even, DT, 0, 0, 0);
    expect(even.tilt).toBeCloseTo(lean(even), 1);
  });

  it('puts the harm each way in its own pan', () => {
    const { sim, foes, input, p } = weighed();
    Object.assign(foes[0], { x: p.x, z: p.z - 1.4, timer: 0, damage: 40, swing: 0, stun: 0 });
    run(sim, input, 0.5);
    expect(p.scales!.taken).toBeGreaterThan(0);
    expect(p.scales!.done).toBe(0);
    input.cast = true;
    run(sim, input, 1.5);
    expect(p.scales!.done).toBeGreaterThan(0);
  });

  it('strikes them when you have done more', () => {
    const { sim, foes, input, p } = weighed();
    p.scales!.done = 2;
    judge(sim, input);
    expect(sim.cut?.id).toBe('scales.for');
    expect(sim.acts?.some((a) => a.id === 'scalesoftruth') ?? false).toBe(false);
    const hp = p.hp;
    run(sim, input, 10);
    expect(sim.cut).toBeNull();
    expect(lost(foes)).toBeGreaterThan(stats.power * 30 * foes.length);
    expect(p.hp).toBeGreaterThanOrEqual(hp);
  });

  it('strikes you when you have taken more, and never kills you', () => {
    for (const hp of [stats.maxHp, 5]) {
      const { sim, foes, input, p } = weighed();
      p.scales!.taken = 3;
      judge(sim, input);
      expect(sim.cut?.id).toBe('scales.against');
      const was = lost(foes);
      p.hp = hp;
      while (sim.cut) run(sim, input, DT);
      expect(p.hp).toBeCloseTo(Math.max(1, hp - stats.maxHp * WORST), -1);
      expect(p.hp).toBeGreaterThanOrEqual(1);
      expect(p.down).toBe(0);
      expect(lost(foes) - was).toBeLessThan(stats.power * 6 * foes.length);
    }
  });

  it('goes quietly if there was nothing to weigh, or you fall', () => {
    const a = weighed(0);
    judge(a.sim, a.input);
    expect(a.sim.cut ?? null).toBeNull();
    run(a.sim, a.input, 1.5);
    expect(a.sim.acts?.length ?? 0).toBe(0);
    const b = weighed();
    b.p.down = 1;
    run(b.sim, b.input, 0.1);
    expect(b.p.scales ?? null).toBeNull();
  });

  it('can be seen to go either way in the training yard', () => {
    for (const done of [0, 2]) {
      const sim = makeHubSim(stats);
      const y = sim.arena.yard!;
      Object.assign(sim.player, { x: y.x, z: y.z, travel: null, down: 0 });
      sim.player.y = sim.arena.heightAt(y.x, y.z);
      const input = makeInput();
      input.spells[0] = true;
      run(sim, input, 0.1);
      sim.player.scales!.done = done;
      judge(sim, input);
      expect(sim.cut?.id).toBe(done ? 'scales.for' : 'scales.against');
      run(sim, input, 10);
      expect(sim.cut ?? null).toBeNull();
    }
  });
});
