import { describe, expect, it } from '@jest/globals';
import { HEIR, LANTERN } from '../../engine/heir';
import { battleStats, newGame, reduce } from '../../engine/game';
import { LANTERN_ID, rivalFor, type Said } from '../../engine/story';
import type { ContractResult, Hero } from '../../engine/types';
import { RIME_ALONE } from '../../engine/rime';
import { makeInput, type Input } from '../input';
import { moodOf } from '../runtime';
import { deploy, duelFoe, makeBattleSim, step, type Sim } from '../sim';
import { GEAR, play } from './botPlay';
import { readOn } from './readOn';

/* After Speaker Rime: up the road behind her lantern, and to the stone (see stalk.ts). */
const hero: Hero = { ...newGame(3, 'Aria', 'fire').hero, licensed: true, level: 14, story: { clues: [], met: 9, beaten: 4, revealed: true, choice: 'uphold', heard: true, caused: true, settled: true, founder: true, traced: true } };
const words = (list: Said[]) => list.map((l) => (typeof l === 'string' ? l : l[1]));

/** (She's beaten as soon as it comes to a fight: that has tests of its own.) */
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
    const st = sim.battle!.stalk!;
    if (st.stage === 'fight' && st.t > 1) st.who.hp = 1;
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
    for (const line of [LANTERN.hello, ...LANTERN.stops.flatMap((q) => [q.said, q.then ?? []]), HEIR.uphold.face, LANTERN.after].flatMap(words)) expect(said).toContain(line);
  });

  it('has sneaking music till you come up to her at the stone, and then something quiet', () => {
    const heard: Record<string, ReturnType<typeof moodOf>> = {};
    follow(5, (sim, input) => {
      heard[sim.battle!.stalk!.stage] = moodOf(sim.battle);
      tail(18)(sim, input);
    });
    expect(heard).toEqual({ walk: 'sneak', stop: 'sneak', look: 'sneak', stone: 'memory', talk: 'memory', fight: 'boss', after: 'memory' });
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

describe('Speaker Rime, by the stone', () => {
  const ready = { ...hero, ...GEAR[5], level: 40 } as Hero;
  const back = { ...ready, story: { ...ready.story!, trailed: true } } as Hero;
  /** Up to her, to have it out. */
  const go = (sim: Sim) => {
    const s = sim.battle!.stalk!;
    if (s.stage === 'stone') Object.assign(sim.player, { x: s.who.x + 3, z: s.who.z + 2 });
  };

  it.each([3, 7, 11])('has a fight in her, and tells you why it doesn’t help (seed %i)', (seed) => {
    const said: string[] = [];
    const seen = { from: 0, to: 0, foe: false, great: false, sneak: [] as string[] };
    const r = play(LANTERN_ID, back, seed, rivalFor(back, LANTERN_ID, seed), (sim, t) => {
      go(sim);
      const { stalk, hunt, rival } = sim.battle!;
      for (const line of [hunt?.line, rival!.line]) if (line && !said.includes(line)) said.push(line);
      if (stalk!.stage === 'fight') {
        seen.from ||= t;
        seen.to = t;
        seen.great ||= !!sim.cut?.foe;
        if (sim.player.down <= 0 && stalk!.who.state !== 'dead') expect(duelFoe(sim)).toBe(stalk!.who);
      }
      // (By herself.)
      expect(sim.units.filter((u) => !u.pet).map((u) => u.look)).toEqual(['rime']);
    }, 400, true);
    if (process.env.BOT_REPORT) console.log(seed, JSON.stringify({ ...r, ...seen }));
    expect(r.result).toBe('victory');
    // (It's a proper fight, and not over in a couple of blows.)
    expect(seen.to - seen.from).toBeGreaterThan(8);
    for (const line of [words(LANTERN.back), RIME_ALONE.hello, RIME_ALONE.end, words(LANTERN.after)].flat()) expect(said).toContain(line);
    expect(said).not.toContain(words(HEIR.uphold.face)[0]);
  });

  it.each([3, 11])('beats anybody of her own level who stands there and swings (seed %i)', (seed) => {
    expect(play(LANTERN_ID, back, seed, rivalFor(back, LANTERN_ID, seed), go, 400).result).toBe('defeat');
  });

  it.each([3, 11])('is a hard fight, and one that can be won, for somebody who’s a bit slow and doesn’t always look (seed %i)', (seed) => {
    const r = play(LANTERN_ID, back, seed, rivalFor(back, LANTERN_ID, seed), go, 400, 'human');
    expect(r.result).toBe('victory');
    expect(r.falls).toBeGreaterThan(0);
  });

  it('is still there if she beats you, and you needn’t creep after her again', () => {
    const events: string[] = [];
    const weak = { ...hero, level: 1 } as Hero;
    const r = play(LANTERN_ID, { ...weak, story: back.story }, 4, rivalFor(back, LANTERN_ID, 4), (sim, _, ev) => {
      go(sim);
      if (sim.battle!.stalk!.stage === 'fight') sim.player.hp = Math.min(sim.player.hp, 1);
      events.push(...ev.map((e) => e.type));
    }, 400);
    expect(r.result).toBe('defeat');
    expect(events).toContain('trailed');
    const s = reduce({ ...newGame(3, 'Aria', 'fire'), hero: ready }, { type: 'trailed' });
    expect(s.hero.story!.trailed).toBe(true);
    expect(rivalFor(s.hero, LANTERN_ID, 1)).toMatchObject({ trailed: true });
  });

  it.each([[undefined, 'again'], ['open', 'out']] as const)('can be fought again, at any level, with only a word said about it (ending: %s)', (ending, hi) => {
    const won = { ...ready, story: { ...back.story!, rime: true, ...(ending && { ending }) } } as Hero;
    const said: string[] = [];
    const levels = new Set<number>();
    let result: ContractResult | undefined;
    const r = play(LANTERN_ID, won, 6, rivalFor(won, LANTERN_ID, 6), (sim, _, ev) => {
      go(sim);
      const { stalk, rival } = sim.battle!;
      if (rival!.line && !said.includes(rival!.line)) said.push(rival!.line);
      if (stalk!.stage === 'fight') {
        levels.add(stalk!.who.level!);
        if (stalk!.t > 1) stalk!.who.hp = 1;
      }
      for (const e of ev) if (e.type === 'finished') result = e.result;
    }, 120, false, 50);
    expect(r.result).toBe('victory');
    expect([...levels]).toEqual([50]);
    expect(said).toEqual([...words(LANTERN[hi]), ...RIME_ALONE.end, ...words(LANTERN.bye)]);
    const state = { ...newGame(3, 'Aria', 'fire'), hero: { ...won, completed: { [LANTERN_ID]: 1 } } };
    const after = reduce(state, { type: 'contractFinished', result: result! });
    expect(after.lastPayout).toMatchObject({ victory: true, level: 50 });
    expect(after.lastPayout!.grade).toBeDefined();
    expect(after.lastPayout!.followed).toBeUndefined();
    expect(after.hero.harder).toMatchObject({ [LANTERN_ID]: 50 });
    expect(after.hero.story).toEqual(won.story);
  });
});
