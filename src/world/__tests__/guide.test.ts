/* The arrow: that it always leads to what's being followed. */
import { describe, expect, it } from '@jest/globals';
import { CONTRACT_BY_ID, CONTRACTS } from '../../engine/content';
import { battleStats, newGame, rankOf, reduce } from '../../engine/game';
import { trackedGoal } from '../../engine/goal';
import { nextStep, QUEST_LIST, waiting } from '../../engine/quests';
import { seated, TOWER, WAR } from '../../engine/tower';
import type { Hero } from '../../engine/types';
import { whoAt } from '../arena';
import { wayOf } from '../guide';
import { makeInput } from '../input';
import { makeBattleSim, makeHubSim, makeSchoolSim, makeTowerSim, setWaiting, step as tick } from '../sim';

const base = newGame(3, 'Aria', 'fire').hero;
const hero = (over: Partial<Hero>): Hero => ({ ...base, licensed: true, renown: 5000, ...over });
const stats = battleStats(base);

describe('the arrow', () => {
  it('leads to whoever each step of each quest is about, who’s marked too, and in at the door and out again', () => {
    for (const q of QUEST_LIST)
      q.steps.forEach((step, i) => {
        if (!i) return;
        // (With the contracts all open: for one that isn't yet, see board.test.ts.)
        const h = hero({ quests: { [q.id]: i }, tracked: q.id, completed: Object.fromEntries(CONTRACTS.map((c) => [c.id, 1])) });
        const goal = trackedGoal(h)!;
        expect([goal.title, goal.goal]).toEqual([q.name, nextStep(h, q.id)!.goal]);
        const who = step.kind === 'talk' ? step.who : step.kind === 'meet' ? 'pet' : 'venn';
        expect(goal.board).toBe('contract' in step ? CONTRACT_BY_ID[step.contract].name : undefined);
        expect(waiting(h, rankOf(h.renown))[goal.who as 'venn']).toBe('step');
        const city = makeHubSim(stats, false, undefined, 1, true);
        if (step.kind === 'meet') setWaiting(city, step.pet);
        const way = wayOf(city, goal)!;
        const s = city.arena.stations.find((o) => o.x === way.x && o.z === way.z)!;
        expect(whoAt(s)).toBe(who);
        if (step.kind !== 'meet') expect(way.say).toBe(step.kind === 'talk' ? `Talk to ${s.keeper}` : `Take “${goal.board}” at the Contract Board`);
        // In a school: its teacher, if that's who it is; if not, the door.
        const hall = makeSchoolSim(stats, 'wind');
        const in_ = wayOf(hall, goal)!;
        expect(hall.arena.stations.find((o) => o.x === in_.x && o.z === in_.z)!.id).toBe(goal.who === 'wind' ? 'teacher' : 'leave');
      });
  });
  it('follows the story: to Perrin for the answer, and otherwise to Venn', () => {
    const revealed = { clues: ['border', 'bog', 'dunes', 'crypt', 'pass', 'nest'], met: 6, beaten: 0, revealed: true } as unknown as Hero['story'];
    const at = (h: Hero, rook: boolean) => {
      const sim = makeHubSim(stats, rook);
      const w = wayOf(sim, trackedGoal(h))!;
      return sim.arena.stations.find((o) => o.x === w.x && o.z === w.z)!.id;
    };
    expect(at(hero({ story: revealed }), true)).toBe('rook');
    expect(at(hero({ story: { ...revealed!, choice: 'uphold' } }), false)).toBe('lodge');
    // Asked up to the tower: to its door, up to Selwyn once you're in, and out again when she's told you.
    const asked = hero({ story: { ...revealed!, choice: 'uphold', invited: true } });
    const told = hero({ story: { ...asked.story!, heard: true, warned: 1 } });
    expect([at(asked, false), at(told, false)]).toEqual(['tower', 'contracts']);
    const room = makeTowerSim(stats, seated(asked));
    expect([asked, told].map((h) => wayOf(room, trackedGoal(h))!.say)).toEqual(['Talk to Arbiter Selwyn', 'Out by the door']);
    expect(makeHubSim(stats, false, 'tower').player.z).toBeLessThan(-38);
    // (One of the four's not at the table while she's up in the hills.)
    expect([seated(told).length, seated(hero({ story: { ...told.story!, founder: true, traced: true } }))]).toEqual([4, ['vale', 'krane', 'loom']]);
    for (const line of [...TOWER, ...WAR]) expect(line.text).not.toMatch(/['"—]/);
    expect(at(hero({ licensed: false }), false)).toBe('contracts');
  });
  it('points at a banner that isn’t yours on a front, and at the nearest of them once they all are', () => {
    const sim = makeBattleSim('border', 5, stats);
    sim.player.travel = null;
    const way = wayOf(sim, null)!;
    expect(sim.battle!.points.some((p) => p.owner !== 0 && p.x === way.x && p.z === way.z)).toBe(true);
    for (const p of sim.battle!.points) p.owner = 0;
    const foe = wayOf(sim, null);
    if (sim.units.some((u) => u.team === 1)) expect(sim.units.some((u) => u.team === 1 && u.x === foe!.x && u.z === foe!.z)).toBe(true);
    sim.battle!.result = 'victory';
    expect(wayOf(sim, null)).toBeNull();
  });
  it('can be put away, and got out again', () => {
    const s = newGame(3, 'Aria', 'fire');
    expect(s.hero.unguided).toBeFalsy();
    const off = reduce(s, { type: 'guide' });
    expect(off.hero.unguided).toBe(true);
    expect(reduce(off, { type: 'guide' }).hero.unguided).toBe(false);
  });

  it('has a clear road from the fountain straight up to the castle’s own door, and you don’t walk through the walls', () => {
    const near: (string | undefined)[] = [];
    for (const x of [-4, 0, 4, 7]) {
      const sim = makeHubSim(stats);
      const p = sim.player;
      Object.assign(p, { x, z: x ? -18 : -6 });
      const input = Object.assign(makeInput(), { moveY: 1 });
      for (let t = 0; t < 14; t += 1 / 30) {
        tick(sim, input, stats, base.loadout, 1 / 30);
        if (x === 0) expect(Math.abs(p.x)).toBeLessThan(0.3);
      }
      // (Up against the front of it: near enough to touch, and not in it.)
      if (Math.abs(x) < 5) expect(p.z).toBeLessThan(-46.5);
      expect(p.z).toBeGreaterThan(-51.5);
      near.push(sim.near?.id);
    }
    expect(near[1]).toBe('tower');
  });
});
