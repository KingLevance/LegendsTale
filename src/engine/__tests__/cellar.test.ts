/* Under the tower, after it all: being told about it, going down there, and what it opens. */
import { describe, expect, it } from '@jest/globals';
import { ENDING, LORNE, type Ending } from '../after';
import { boardTabs } from '../board';
import { BREAKING, RULES, SO_THATS, vennFound } from '../cellar';
import { STAIRS } from '../content';
import { contractLock, newGame, reduce } from '../game';
import { trackedGoal } from '../goal';
import { seated } from '../tower';
import { storyOf, towerOpen, vennHas, vennSays, vennWaiting, type Path } from '../story';
import type { GameState, Hero } from '../types';

const after = (choice: Path, ending: Ending, more: Partial<Hero> = {}): GameState => {
  const s = newGame(1, 'Bot', 'fire');
  const story = { clues: [], met: 6, beaten: 0, letters: true, matched: true, searched: true, revealed: true, rubbing: true, choice, heard: true, caused: true, settled: true, founder: true, rime: true, traced: true, saved: true, pick: 'x', helped: true, stones: true, tombed: true, summoned: true, ending };
  return { ...s, hero: { ...s.hero, licensed: true, housed: true, hosted: true, petroom: {}, shaping: 9, level: 40, story, ...more } as unknown as Hero };
};
const ROADS: [Path, Ending][] = [['overthrow', 'finish'], ['overthrow', 'spare'], ['uphold', 'open'], ['uphold', 'sit']];

describe('the cellar under the tower', () => {
  it('goes from Venn, to the tower, to the seal, and only then is the Stair known about', () => {
    for (const [path, ending] of ROADS) {
      let s = after(path, ending);
      expect([vennWaiting(s.hero), towerOpen(s.hero), contractLock(s.hero, STAIRS)]).toEqual([true, false, 'Nobody knows about it yet']);
      expect(vennSays(s.hero)).toMatch(/Lantern House/);
      const told = vennHas(s.hero);
      expect(told).toEqual(vennFound(ending, path));
      // (There's no breaking it before you've been told.)
      expect(reduce(s, { type: 'unsealed' })).toBe(s);
      s = reduce(s, { type: 'heard' });
      expect([storyOf(s.hero).cellar, vennWaiting(s.hero), towerOpen(s.hero), boardTabs(s.hero).includes('stair'), seated(s.hero)]).toEqual(['told', false, true, false, []]);
      expect(trackedGoal(s.hero)).toMatchObject({ who: 'arbiter', goal: expect.stringMatching(/stairs under the chair/) });
      expect(reduce(s, { type: 'heard' })).toBe(s);
      s = reduce(s, { type: 'unsealed' });
      expect([storyOf(s.hero).cellar, contractLock(s.hero, STAIRS), boardTabs(s.hero).includes('stair'), towerOpen(s.hero)]).toEqual(['open', null, true, true]);
      expect(trackedGoal(s.hero)).toMatchObject({ title: STAIRS.name, who: 'arbiter' });
      expect(trackedGoal({ ...s.hero, stair: 1 })?.title).not.toBe(STAIRS.name);
    }
  });

  it('doesn’t take the Stair off anybody who’s been up it, and still shows them what’s down there', () => {
    const s = after('overthrow', 'finish', { stair: 40 });
    expect(contractLock(s.hero, STAIRS)).toBeNull();
    expect(vennWaiting(s.hero)).toBe(true);
  });

  it('is only ever hinted at before then', () => {
    expect(LORNE.overthrow.hello.map(([, t]) => t).join(' ')).toMatch(/How did you get in\?.*my own way in/);
    expect(Object.keys(ENDING)).toHaveLength(4);
    expect(BREAKING.map((l) => l.order).filter(Boolean)).toEqual(['press', 'open']);
    expect([...RULES.body, ...Object.values(SO_THATS), ...ROADS.flatMap(([p, e]) => vennFound(e, p).lines)].join(' ')).not.toMatch(/['"—]/);
  });
});
