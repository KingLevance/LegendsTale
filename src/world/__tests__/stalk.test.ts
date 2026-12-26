import { describe, expect, it } from '@jest/globals';
import { HEIR, LANTERN } from '../../engine/heir';
import { battleStats, newGame } from '../../engine/game';
import { LANTERN_ID, rivalFor, type Said } from '../../engine/story';
import type { Hero } from '../../engine/types';
import { makeInput, type Input } from '../input';
import { moodOf } from '../runtime';
import { deploy, makeBattleSim, step, type Sim } from '../sim';
import { readOn } from './readOn';

/* After Speaker Rime: up the road behind her lantern, and to the stone (see stalk.ts). */
const hero: Hero = { ...newGame(3, 'Aria', 'fire').hero, licensed: true, level: 14, story: { clues: [], met: 9, beaten: 4, revealed: true, choice: 'uphold', heard: true, caused: true, settled: true, founder: true, traced: true } };
const words = (list: Said[]) => list.map((l) => (typeof l === 'string' ? l : l[1]));

function follow(seed: number, drive: (sim: Sim, input: Input, t: number) => void, until = 240) {
  const stats = battleStats(hero);
  const sim = makeBattleSim(LANTERN_ID, seed, stats, rivalFor(hero, LANTERN_ID, seed));
  deploy(sim, stats, hero.loadout);
  const said: string[] = [];
  let result: unknown;
  let t = 0;
  for (; t < until && !result; t += 1 / 30) {
    const input = makeInput();
    readOn(sim);
    drive(sim, input, t);
    for (const e of step(sim, input, stats, hero.loadout, 1 / 30)) if (e.type === 'finished') result = e.result;
    const { line } = sim.battle!.rival!;
    if (line && said[said.length - 1] !== line) said.push(line);
  }
  return { sim, said, t, result, s: sim.battle!.stalk! };
}
/** Keeps so far behind her, and stands still when she stops (`careful`), or doesn't. */
const tail = (gap: number, careful = true) => (sim: Sim, input: Input) => {
  const s = sim.battle!.stalk!;
  const p = sim.player;
  input.camYaw = Math.atan2(-(s.who.x - p.x), -(s.who.z - p.z));
  if (careful && (s.stage === 'look' || (s.stage === 'stop' && s.far < 24))) return;
  if (s.stage === 'stone' ? s.far > 3.5 : s.stage !== 'talk' && s.far > gap) input.moveY = 1;
};

describe('after Speaker Rime', () => {
  it.each([1, 2, 5, 8, 13, 21])('can be followed all the way, and has it out with you at the stone (seed %i)', (seed) => {
    const { said, result, s } = follow(seed, tail(18));
    expect(result).toMatchObject({ contract: LANTERN_ID, victory: true, rival: 'met' });
    expect((result as { report?: unknown }).report).toBeUndefined();
    expect(s.again).toBe(0);
    for (const line of [LANTERN.hello, ...LANTERN.stops.flatMap((q) => [q.said, q.then ?? []]), HEIR.uphold.face].flatMap(words)) expect(said).toContain(line);
  });

  it('has sneaking music till you come up to her at the stone, and then something quiet', () => {
    const heard: Record<string, ReturnType<typeof moodOf>> = {};
    follow(5, (sim, input) => {
      heard[sim.battle!.stalk!.stage] = moodOf(sim.battle);
      tail(18)(sim, input);
    });
    expect(heard).toEqual({ walk: 'sneak', stop: 'sneak', look: 'sneak', stone: 'memory', talk: 'memory' });
  });

  it('notices you if you walk up behind her, and it’s that stretch again', () => {
    let dark = false;
    const { s, said } = follow(4, (sim, input) => {
      tail(3, false)(sim, input);
      dark ||= sim.battle!.stalk!.dark;
      if (sim.battle!.stalk!.again && sim.battle!.stalk!.stage === 'walk') expect(sim.battle!.stalk!.at).toBeGreaterThan(0);
    }, 60);
    expect(s.again).toBeGreaterThan(0);
    expect(dark).toBe(true);
    expect(said).toContain(words(LANTERN.caught[0])[0]);
  });

  it('gets away from you if you stay where you are', () => {
    const { s, said } = follow(6, () => {}, 90);
    expect(s.again).toBeGreaterThan(0);
    expect(said).toContain(words(LANTERN.lost)[0]);
  });

  it('gives you a moment to stop, once she looks round', () => {
    const { s } = follow(9, (sim, input) => {
      const { stage, t } = sim.battle!.stalk!;
      tail(18, false)(sim, input);
      if (stage === 'look' && t > 0.3) input.moveY = 0;
    });
    expect(s.again).toBe(0);
    expect(s.stage).toBe('done');
  });
});
