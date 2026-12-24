/* Lantern House: being shown round it, and the two warnings that go under Perrin's door. */
import { describe, expect, it } from '@jest/globals';
import { JOBS } from '../../engine/after';
import { CONTRACT_BY_ID } from '../../engine/content';
import { battleStats, contractLock, newGame, reduce } from '../../engine/game';
import { trackedGoal } from '../../engine/goal';
import { knock, letter, tansySays, tour } from '../../engine/lodge';
import { CAUSE, CLUES, letterFor, storyOf, type Story } from '../../engine/story';
import type { GameState } from '../../engine/types';
import { wayOf } from '../guide';
import { makeHubSim, makeLodgeSim, makeRoomSim } from '../sim';

const game = newGame(3, 'Aria', 'fire');
const start = (story?: Partial<Story>): GameState => ({ ...game, hero: { ...game.hero, licensed: true, renown: 9000, shaping: story ? 3 : undefined, story: story && { clues: [...CLUES], met: 7, beaten: 3, revealed: true, rubbing: true, choice: 'uphold', invited: true, heard: true, ...story } } });
const stats = battleStats(game.hero);
const ways = (s: GameState) => [makeHubSim(stats), makeLodgeSim(stats, false), makeRoomSim(stats)].map((sim) => {
  const w = wayOf(sim, trackedGoal(s.hero));
  return sim.arena.stations.find((q) => q.x === w?.x && q.z === w?.z)?.id;
});

describe('Lantern House', () => {
  it('is where somebody new is sent first, and only once', () => {
    const s = start();
    expect(trackedGoal(s.hero)!.who).toBe('tansy');
    expect(ways(s).slice(0, 2)).toEqual(['lodge', 'tansy']);
    expect(tour(s.hero).some((l) => l.who === 'rook')).toBe(true);
    expect(trackedGoal(reduce(s, { type: 'housed' }).hero)!.who).toBe('bim');
    // (Perrin's not there to say hello once you've fallen out.)
    expect(tour(start({}).hero).some((l) => l.who === 'rook')).toBe(false);
  });
  it.each([['hollin', {}, CAUSE.uphold], ['war', { warned: 1, caused: true, settled: true, founder: true, rime: true, pick: JOBS.uphold[1].id }, JOBS.uphold[1].id]] as const)('has a warning written in it, and left, before you can go: %s', (which, story, contract) => {
    let s = start(story);
    const lock = () => contractLock(s.hero, CONTRACT_BY_ID[contract]);
    expect(letterFor(s.hero)).toBe(which);
    expect(lock()).toMatch('Warn Perrin');
    expect(ways(s)).toEqual(['lodge', 'mine', 'desk']);
    // (There's nothing to leave till it's written.)
    expect(reduce(s, { type: 'slip' })).toBe(s);
    s = reduce(s, { type: 'write' });
    expect(ways(s)).toEqual(['lodge', 'neighbor', 'leave']);
    s = reduce(s, { type: 'slip' });
    expect([letterFor(s.hero), storyOf(s.hero).wrote, lock()]).toEqual([null, undefined, null]);
    expect(trackedGoal(s.hero)!.board).toBe(CONTRACT_BY_ID[contract].name);
    expect(ways(s)).toEqual(['contracts', 'leave', 'leave']);
  });
  it('says it plainly, and writes the place and the day', () => {
    const war = (id: string) => letter(start({ warned: 1, caused: true, settled: true, founder: true, rime: true, pick: id }).hero)!;
    for (const j of JOBS.uphold) expect(war(j.id).lines.join(' ')).toBe(j.note!.toUpperCase());
    const said = [...tour(start().hero), ...tour(start({}).hero)].map((l) => l.text);
    for (const h of [start().hero, start({}).hero]) said.push(tansySays(h), knock(h));
    for (const j of JOBS.uphold) said.push(...war(j.id).think, war(j.id).left);
    for (const text of said) expect(text).not.toMatch(/['"—]/);
  });
});
