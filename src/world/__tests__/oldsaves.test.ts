/* Saves from when the story was told over fewer nights: every step of it there was still goes on from the
   right place, and all the way to the end, and nothing already had is lost or had again. */
import { describe, expect, it } from '@jest/globals';
import { ENDINGS, JOBS, KING } from '../../engine/after';
import { storyContracts } from '../../engine/board';
import { CONTRACT_BY_ID } from '../../engine/content';
import { battleStats, contractLock, newGame, reduce } from '../../engine/game';
import { trackedGoal } from '../../engine/goal';
import { BELL, EMBERS, RECORDS, TOMBS } from '../../engine/records';
import { deserialize, serialize } from '../../engine/saveFormat';
import { cellsWaiting, CAUSE, choosing, CLUES, comparing, GATE, gateReady, heirWaiting, LANTERN_ID, letterFor, nightNow, type Path, picking, rivalFor, sallowWaiting, type Story, storyGoal, storyOf, storySoFar, SUNDERING, towerWaiting, vennWaiting } from '../../engine/story';
import type { GameState, Hero } from '../../engine/types';
import { makeBattleSim } from '../sim';

const ROADS: Path[] = ['uphold'];
/** What there was to be on your way to, before (the old order of things), with what's next for it now. */
const old = (path: Path): [string, Partial<Story>, string][] => {
  const up = path === 'uphold';
  const steps: [string, Partial<Story>, string][] = [
    ['nothing yet', { clues: [] }, 'clue'],
    ['three clues', { clues: CLUES.slice(0, 3) }, 'clue'],
    ['all six', { clues: [...CLUES] }, GATE],
    ['the papers read', { revealed: true }, 'choose'],
    ['Sallow seen', { rubbing: true }, 'choose'],
    ['chosen', { choice: path }, 'venn'],
    ...(up ? ([['asked up', { invited: true }, 'tower']] as [string, Partial<Story>, string][]) : []),
    ['heard', { heard: true }, up ? 'letter' : CAUSE[path]],
    ...(up ? ([['warned', { warned: 1 }, CAUSE[path]]] as [string, Partial<Story>, string][]) : []),
    ['Hollin', { caused: true }, SUNDERING],
    ['the Sundering', { settled: true }, up ? 'tower' : 'venn'],
    ['the King’s letter', { founder: true }, up ? 'tower' : EMBERS],
    ...(up ? ([['the plan', { traced: true }, LANTERN_ID]] as [string, Partial<Story>, string][]) : []),
    ['Rime', { rime: true }, up ? 'tower' : 'venn'],
    ['picked', { pick: JOBS[path][0].id }, up ? 'letter' : JOBS[path][0].id],
    ...(up ? ([['warned again', { warned: 2 }, JOBS[path][0].id]] as [string, Partial<Story>, string][]) : []),
    ['helped', { helped: true }, 'venn'],
    ['sent for', { summoned: true }, KING[path]],
    ['ended', { ending: ENDINGS[path][0] }, 'over'],
  ];
  const at: Partial<Story> = { met: 6, beaten: 3 };
  return steps.map(([name, more, next]) => [name, { ...Object.assign(at, more) }, next]);
};
const save = (story: Partial<Story>): GameState => {
  const game = newGame(1, 'Aria', 'fire');
  return { ...game, hero: { ...game.hero, licensed: true, renown: 9000, level: 14, gold: 777, story: story as Story } as Hero };
};
const won = (s: GameState, contract: string, more: object = {}) => reduce(s, { type: 'contractFinished', result: { contract, victory: true, kills: 5, loot: 0, rival: 'beside', papers: true, ...more } });
/** Where the story is, in a word. */
const where = (h: Hero): string => {
  const s = storyOf(h);
  if (s.ending) return 'over';
  if (comparing(h)) return 'compare';
  if (cellsWaiting(h)) return 'cells';
  if (choosing(h)) return 'choose';
  const night = nightNow(h);
  if (night) return night;
  if (vennWaiting(h)) return 'venn';
  if (towerWaiting(h)) return 'tower';
  if (letterFor(h)) return 'letter';
  // (Any of the six, in any order.)
  return s.clues.length < 6 && !s.revealed ? 'clue' : storyGoal(h)?.contract ?? 'nowhere';
};
/** Does whatever it's asking for. */
function on(s: GameState): GameState {
  const at = where(s.hero);
  const path = storyOf(s.hero).choice;
  if (at === 'clue') return won(s, CLUES.find((id) => !storyOf(s.hero).clues.includes(id))!);
  if (at === 'compare') return reduce(s, { type: 'match' });
  if (at === 'choose') return reduce(s, { type: 'choose', path: goingFor });
  if (at === 'cells') return reduce(s, { type: 'questioned' });
  if (at === 'letter') return reduce(reduce(s, { type: 'write' }), { type: 'slip' });
  if (at === 'venn' || at === 'tower') {
    if (heirWaiting(s.hero)) return reduce(s, { type: 'heir' });
    if (picking(s.hero)) return reduce(s, { type: 'pick', id: JOBS[path!][0].id });
    if (at === 'tower') return reduce(s, { type: 'ordered' });
    return reduce(s, { type: 'heard' });
  }
  if (at === KING[path!]) return won(s, at, { rival: 'beaten', ending: ENDINGS[path!][0] });
  return won(s, at, { rival: at === SUNDERING ? 'beaten' : 'met' });
}
let goingFor: Path = 'uphold';

describe('the road that’s been put away', () => {
  const steps = old('overthrow');
  const from = steps.findIndex(([name]) => name === 'chosen');
  it.each(steps.slice(from, -1))('is left, and the other one started, from %s', (_name, story) => {
    const s = deserialize(serialize(save({ ...story, clues: [...CLUES] })))!;
    expect(where(s.hero)).toBe('choose');
    expect(s.hero.story).toEqual({ clues: [...CLUES], met: 6, beaten: 3, revealed: true, rubbing: true, letters: true, matched: true, searched: true });
    expect(s.hero.gold).toBe(777);
    let on2 = s;
    goingFor = 'uphold';
    for (let i = 0; i < 60 && where(on2.hero) !== 'over'; i++) on2 = on(on2);
    expect(storyOf(on2.hero).ending).toBe('open');
  });
  it('is kept by whoever got to the end of it', () => {
    const done = { ...steps.at(-1)![1], clues: [...CLUES] };
    expect(deserialize(serialize(save(done)))!.hero.story).toMatchObject(done);
  });
});

describe.each(ROADS)('an old save, on the road to %s', (path) => {
  const fresh: string[] = [];
  it('has a new story to go through, and it ends', () => {
    goingFor = path;
    let s = save({ clues: [], met: 0, beaten: 0 });
    for (let i = 0; i < 60 && where(s.hero) !== 'over'; i++) {
      fresh.push(where(s.hero));
      const next = on(s);
      expect([where(s.hero), next === s]).toEqual([where(s.hero), false]);
      s = next;
    }
    if (process.env.BOT_REPORT) console.log(path, fresh.join(' > '));
    expect(where(s.hero)).toBe('over');
    for (const id of [GATE, 'compare', RECORDS, BELL, 'choose', CAUSE[path], SUNDERING, ...(path === 'overthrow' ? [EMBERS] : [LANTERN_ID]), TOMBS, KING[path]]) expect(fresh.filter((q) => q === id)).toHaveLength(1);
  });

  it.each(old(path))('goes on from %s', (_name, story, next) => {
    goingFor = path;
    const had = { ...story, clues: [...(story.clues ?? CLUES)] };
    let s = deserialize(serialize(save(had)))!;
    // Nothing they've done is forgotten, or paid for twice.
    expect(s.hero.story).toMatchObject(had);
    expect(s.hero.gold).toBe(777);
    expect(where(s.hero)).toBe(next);
    // (Loaded again, it's the same save.)
    expect(deserialize(serialize(s))!.hero.story).toEqual(s.hero.story);
    expect(storySoFar(s.hero).join(' ')).not.toMatch(/undefined|\{|—/);
    const goal = storyGoal(s.hero);
    if (next !== 'over') {
      expect(goal).not.toBeNull();
      expect(trackedGoal(s.hero)).not.toBeNull();
      if (goal!.contract) {
        const c = CONTRACT_BY_ID[goal!.contract];
        expect(contractLock(s.hero, c)).toBeNull();
        expect(storyContracts(s.hero)).toContain(c);
        const call = rivalFor(s.hero, c.id, 3);
        expect(makeBattleSim(c.id, 3, battleStats(s.hero), call).battle!.contract.id).toBe(c.id);
      }
    }
    // And from there to the end, by way of nothing they'd already been to.
    const seen: string[] = [];
    for (let i = 0; i < 60 && where(s.hero) !== 'over'; i++) {
      seen.push(where(s.hero));
      s = on(s);
    }
    expect(where(s.hero)).toBe('over');
    expect(storyOf(s.hero)).toMatchObject({ choice: path, ending: storyOf(s.hero).ending });
    if (had.revealed) for (const id of [GATE, 'compare', RECORDS, BELL]) expect(seen).not.toContain(id);
    if (had.rime) expect(seen).not.toContain(EMBERS);
    if (had.summoned) expect(seen).not.toContain(TOMBS);
    if (had.settled) expect(seen).not.toContain(SUNDERING);
    expect(new Set(seen.filter((q) => !['venn', 'tower', 'letter', 'clue'].includes(q))).size).toBe(seen.filter((q) => !['venn', 'tower', 'letter', 'clue'].includes(q)).length);
    if (!had.revealed) expect(gateReady(save(had).hero)).toBe(had.clues.length === 6);
    expect(sallowWaiting(save({ ...had, revealed: true, rubbing: true }).hero)).toBe(false);
  });
});
