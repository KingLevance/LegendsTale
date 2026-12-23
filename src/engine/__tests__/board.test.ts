import { describe, expect, it } from '@jest/globals';
import { boardTab, oldHunts, openContracts, storyContracts } from '../board';
import { CONTRACTS } from '../content';
import { newGame, reduce } from '../game';
import { trackedGoal } from '../goal';
import { QUEST_LIST } from '../quests';
import { GATE, SUNDERING } from '../story';
import type { Hero } from '../types';

const hero = (over: Partial<Hero> = {}): Hero => ({ ...newGame(1, 'Aria', 'fire').hero, licensed: true, ...over });
const ids = (cs: { id: string }[]) => cs.map((c) => c.id);
const story = { clues: [...ids(CONTRACTS).filter((c) => c !== GATE && c !== SUNDERING)], revealed: true, choice: 'uphold', heard: true, caused: true } as unknown as Hero['story'];

describe('the Guild Board', () => {
  it('has each contract under one heading and no other', () => {
    for (const h of [hero(), hero({ story }), hero({ quests: { earth: 2 }, completed: { bramble: 1, pit: 2 } })]) {
      const all = [...ids(storyContracts(h)), ...ids(openContracts(h)), ...ids(oldHunts(h))];
      expect(new Set(all).size).toBe(all.length);
      for (const c of CONTRACTS) expect(all).toContain(c.id);
    }
    expect(ids(storyContracts(hero({ story })))).toEqual([SUNDERING]);
  });
  it('keeps hunts out of the contracts, and one that’s wanted with its quest', () => {
    const h = hero({ quests: { earth: 2 }, completed: { bramble: 1, pit: 2 } });
    expect(openContracts(h).some((c) => c.hunt)).toBe(false);
    expect(ids(oldHunts(h))).toEqual(['pit']);
  });
  it('opens at whatever you’re following, and you can say which', () => {
    let s = { ...newGame(1, 'Aria', 'fire'), hero: hero({ story, quests: { earth: 2 }, tracked: 'earth', shaping: 3 }) }; // (Bim's lesson, done, or it'd come before either.)
    expect(boardTab(s.hero)).toBe('main');
    s = reduce(s, { type: 'track', id: 'earth' });
    expect([boardTab(s.hero), trackedGoal(s.hero)!.title]).toEqual(['side', 'Something Warm']);
    s = reduce(s, { type: 'track', id: 'story' });
    expect(boardTab(s.hero)).toBe('main');
  });
  it('says what every side quest is about', () => {
    for (const q of QUEST_LIST) expect(q.about.length).toBeGreaterThan(60);
  });
});
