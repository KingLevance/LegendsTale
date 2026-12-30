/* The three nights between the big battles, each played from one end to the other (see night.ts). */
import { describe, expect, it } from '@jest/globals';
import { battleStats, newGame } from '../../engine/game';
import { gradeOf } from '../../engine/grade';
import { CONTRACT_BY_ID } from '../../engine/content';
import { EMBERS, FIRE, HILL, RECORDS, SEARCH, TOMBS } from '../../engine/records';
import { CLUES, rivalFor, type Said } from '../../engine/story';
import type { ContractResult, Hero } from '../../engine/types';
import type { Embers } from '../embers';
import { makeInput, type Input } from '../input';
import { far, nightWay, type Spot } from '../night';
import { moodOf } from '../runtime';
import type { Search } from '../search';
import { deploy, makeBattleSim, step, type Sim, type Unit } from '../sim';
import type { Tombs } from '../tombs';
import { GEAR } from './botPlay';
import { readOn } from './readOn';

const base = { ...newGame(3, 'Aria', 'fire').hero, ...GEAR[4], licensed: true } as Hero;
const with_ = (story: Partial<NonNullable<Hero['story']>>, level = base.level): Hero => ({ ...base, level, story: { clues: [...CLUES], met: 9, beaten: 4, letters: true, matched: true, ...story } });
const spy = with_({});
const firefighter = with_({ searched: true, revealed: true, choice: 'overthrow', heard: true, caused: true, settled: true, founder: true }, CONTRACT_BY_ID[EMBERS].level);
const climber = (path: 'overthrow' | 'uphold') => with_({ searched: true, revealed: true, choice: path, heard: true, caused: true, settled: true, founder: true, saved: true, rime: true, helped: true, pick: path === 'overthrow' ? 'crypt' : 'crypt', stones: true }, CONTRACT_BY_ID[TOMBS].level);
const words = (list: Said[]) => list.map((l) => (typeof l === 'string' ? l : l[1]));

function play(contract: string, hero: Hero, seed: number, drive: (sim: Sim, input: Input, t: number) => void, until = 420) {
  const stats = battleStats(hero);
  const sim = makeBattleSim(contract, seed, stats, rivalFor(hero, contract, seed));
  deploy(sim, stats, hero.loadout);
  const said: string[] = [];
  let result: ContractResult | undefined;
  let t = 0;
  let slowest = 0;
  for (; t < until && !result; t += 1 / 30) {
    const input = makeInput();
    if (sim.battle!.night!.page) sim.battle!.night!.page = null;
    // (It reads as fast as anybody, and goes on.)
    readOn(sim);
    drive(sim, input, t);
    for (const e of step(sim, input, stats, hero.loadout, 1 / 30)) if (e.type === 'finished') result = e.result;
    const { line } = sim.battle!.rival!;
    if (line && said[said.length - 1] !== line) said.push(line);
    slowest = Math.max(slowest, sim.units.length);
  }
  const { battle: b } = sim;
  if (process.env.BOT_REPORT) console.log(contract, seed, Math.round(t), JSON.stringify({ result, night: b!.night!.stage, falls: b!.report.falls, at: [Math.round(sim.player.x), Math.round(sim.player.z)], ...(result?.report && { grade: gradeOf(b!.contract, result.report, true, stats.maxHp) }) }), said.slice(-3).join(' | '));
  return { sim, said, t, result, stats };
}
/** Along the ground the way the armies find it. */
function walkTo(sim: Sim, input: Input, to: Spot) {
  const p = sim.player;
  const way = { ...to };
  sim.nav!.next(p.x, p.z, to.x, to.z, way);
  input.camYaw = Math.atan2(-(way.x - p.x), -(way.z - p.z));
  input.moveY = 1;
}
const nearest = (sim: Sim): Unit | undefined => sim.units.filter((u) => u.team === 1 && u.state !== 'dead').sort((a, b) => far(a, sim.player) - far(b, sim.player))[0];
/** Fights as the bot does, standing off a little. */
function fight(sim: Sim, input: Input, t: number, u: Unit) {
  const p = sim.player;
  const d = far(u, p);
  input.camYaw = Math.atan2(-(u.x - p.x), -(u.z - p.z));
  input.moveX = Math.sin(t * 0.9) > 0 ? 0.7 : -0.7;
  input.moveY = d > 16 ? 1 : d < 9 ? -1 : 0;
  input.cast = d < 40;
  input.spells[0] = d < 30;
  input.spells[1] = input.spells[2] = d < 20;
  input.blink = d < 4;
}

describe('the Record House, at night', () => {
  /** Waits for each light to go by. */
  const creep = (sim: Sim, input: Input) => {
    const s = sim.battle!.night as Search;
    const p = sim.player;
    const goal = s.stage === 'out' ? s.out : s.things.find((q) => q.is === 'there') ?? s.out;
    if (s.stage === 'hello' || s.stage === 'caught' || s.stage === 'read' || (s.stage !== 'out' && far(goal, p) < 1.6)) return;
    walkTo(sim, input, goal);
    const at = { x: p.x - Math.sin(input.camYaw) * 2, z: p.z - Math.cos(input.camYaw) * 2 };
    let worst: { d: number; g: Search['guards'][number] } | null = null;
    for (const g of s.guards) {
      const d = Math.min(far(g.light, at), far(g.u, at) + 0.8);
      if (d < 6.2 && (!worst || d < worst.d)) worst = { d, g };
    }
    if (!worst) return;
    // (Back out of it if it's coming this way.)
    if (worst.d < 5.2) input.camYaw = Math.atan2(worst.g.light.x - p.x, worst.g.light.z - p.z);
    else input.moveY = 0;
  };

  it.each([1, 2, 3, 8, 13])('can be searched from the gate to the gap at the back, with nobody fighting anybody (seed %i)', (seed) => {
    const { said, result, sim } = play(RECORDS, spy, seed, creep);
    expect(result).toMatchObject({ contract: RECORDS, victory: true, rival: 'beside', kills: 0 });
    expect(result!.report).toBeUndefined();
    for (const line of [SEARCH.hello, ...SEARCH.found, SEARCH.out].flatMap(words)) expect(said).toContain(line);
    expect((sim.battle!.night as Search).again).toBeLessThan(6);
    expect(moodOf(sim.battle)).toBe('sneak');
  });

  it('puts you back where you were safe if you stand in the light, and no papers are lost', () => {
    let dark = false;
    let found = -1;
    const { sim, said } = play(RECORDS, spy, 4, (s, input) => {
      const n = s.battle!.night as Search;
      dark ||= n.dark;
      if (n.found === 0) return creep(s, input);
      if (n.stage === 'sneak' && n.again === 0) Object.assign(s.player, { x: n.guards[0].light.x, z: n.guards[0].light.z });
      if (n.again && n.stage === 'sneak' && found < 0) {
        found = n.found;
        expect(far(s.player, n.safe)).toBeLessThan(6);
        s.battle!.result = 'defeat';
      }
    }, 200);
    expect(dark).toBe(true);
    expect(found).toBe(1);
    expect(said).toContain(words(SEARCH.caught[0])[0]);
    expect(sim.battle!.report.taken).toBe(0);
  });
});

describe('the Record House, burning', () => {
  const save = (sim: Sim, input: Input, t: number) => {
    const s = sim.battle!.night as Embers;
    const p = sim.player;
    const foe = nearest(sim);
    const way = nightWay(s, sim);
    if (foe && (far(foe, p) < 13 || !way)) return fight(sim, input, t, foe);
    if (way) walkTo(sim, input, way.at);
    else if (far(p, s.cart) > 5) walkTo(sim, input, s.cart);
  };

  it.each([1, 5, 9])('gives up enough boxes to matter before the fire’s had the rest (seed %i)', (seed) => {
    const { said, result, sim, stats } = play(EMBERS, firefighter, seed, save);
    const s = sim.battle!.night as Embers;
    expect(result).toMatchObject({ contract: EMBERS, victory: true, rival: 'met' });
    expect(s.saved).toBe(4);
    for (const line of [FIRE.hello, FIRE.first, ...FIRE.boxes, FIRE.last, FIRE.end].flatMap(words)) expect(said).toContain(line);
    const g = gradeOf(sim.battle!.contract, result!.report!, true, stats.maxHp);
    if (process.env.BOT_REPORT) console.log(seed, JSON.stringify(g));
    expect(['S', 'A', 'B']).toContain(gradeOf(sim.battle!.contract, result!.report!, true, stats.maxHp).grade);
  });

  it('can’t be lost to the fire, however long you take over it', () => {
    const { sim } = play(EMBERS, firefighter, 2, () => {}, 200);
    const s = sim.battle!.night as Embers;
    expect(s.things.filter((q) => q.is === 'there').length).toBeGreaterThanOrEqual(4);
    expect(sim.units.filter((u) => u.team === 1).length).toBe(0);
  });
});

describe('the Kings’ Hill', () => {
  const climb = (sim: Sim, input: Input, t: number) => {
    const s = sim.battle!.night as Tombs;
    // (It's here to read, and never gets out of the way of anything: the Keeper has some of these off it before it's done.)
    if (!t) sim.player.lives += 6;
    const foe = nearest(sim);
    if (foe) return fight(sim, input, t, foe);
    if (s.stage === 'climb') walkTo(sim, input, s.things[s.read]);
  };

  it.each([['overthrow', 1], ['uphold', 1], ['overthrow', 6], ['uphold', 7]] as const)('is read from the bottom to the top, on the road to %s (seed %i)', (path, seed) => {
    const { said, result, sim, stats } = play(TOMBS, climber(path), seed, climb, 600);
    expect(result).toMatchObject({ contract: TOMBS, victory: true, rival: path === 'overthrow' ? 'beside' : 'met' });
    const { hello, stones, wake, top, end } = HILL[path];
    for (const line of [hello, ...stones, wake, top, end].flatMap(words)) expect(said).toContain(line);
    expect(!!sim.battle!.rival!.rook).toBe(path === 'overthrow');
    expect(sim.battle!.hunt!.over).toBe(true);
    expect(['S', 'A', 'B', 'C', 'D']).toContain(gradeOf(sim.battle!.contract, result!.report!, true, stats.maxHp).grade);
  });

  it('has its statues stand still till they’re woken', () => {
    const { sim } = play(TOMBS, climber('uphold'), 3, () => {}, 12);
    expect(sim.units.length).toBeGreaterThan(8);
    expect(sim.units.every((u) => u.statue && u.team === 0)).toBe(true);
    expect(sim.battle!.hunt!.who).toBeNull();
  });
});
