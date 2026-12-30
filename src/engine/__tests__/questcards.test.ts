/* The cards on the Quests page, and the pages of notes: told right, all the way through the story. */
import { describe, expect, it } from '@jest/globals';
import { CONTRACT_BY_ID } from '../content';
import { newGame, rankOf, reduce } from '../game';
import { trackedGoal } from '../goal';
import { notesOf } from '../notes';
import { nextStep, offersOf, QUEST_LIST } from '../quests';
import { contractIcon, HEADS, questCards } from '../questcards';
import type { Hero } from '../types';

/** (ui/Icon.tsx has a picture for each of these: it can't be read from here.) */
const BADGES = ['hunt', 'lantern', 'front', 'raid', 'pets', 'exam', 'contracts', 'notes', 'bag', 'kingsmark'];
const pictured = (face: string) => BADGES.includes(face) || HEADS.has(face.replace('head_', ''));
const hero = (over: Partial<Hero> = {}): Hero => ({ ...newGame(3, 'Aria', 'fire').hero, licensed: true, housed: true, hosted: true, ...over });

describe('quest cards', () => {
  it('has the story’s first, and only one of them followed', () => {
    for (const h of [hero(), hero({ level: 30, rank: 4 }), hero({ level: 61, rank: 9, quests: { fire: 1, 'pet-frost': 1 } })]) {
      const all = questCards(h);
      expect(all[0].sort).toBe('story');
      expect(new Set(all.map((c) => c.id)).size).toBe(all.length);
      expect(all.filter((c) => c.following).length).toBeLessThanOrEqual(1);
    }
  });

  it('tells every step of every quest: who or what it is, where, and a picture there is', () => {
    for (const q of QUEST_LIST)
      for (let n = 1; n < q.steps.length; n++) {
        const h = hero({ level: 61, rank: 9, quests: { [q.id]: n } });
        const c = questCards(h).find((o) => o.id === q.id)!;
        const step = nextStep(h, q.id)!;
        expect(c.sort).toBe('on');
        expect(c.who && c.verb && c.place).toBeTruthy();
        expect(pictured(c.face)).toBe(true);
        if ('contract' in step) expect(c.xp).toBe(CONTRACT_BY_ID[step.contract].xp || undefined);
      }
  });

  it('has a card for everybody with something to ask, and it’s the one followed once they’re asked the way to', () => {
    const h = hero({ level: 61, rank: 9 });
    const [first] = offersOf(h, rankOf(h));
    const asked = reduce({ ...newGame(3, 'Aria', 'fire'), hero: h }, { type: 'ask', who: first.who }).hero;
    if (trackedGoal(asked)?.ask) expect(questCards(asked).find((c) => c.following)?.id).toBe(`ask-${first.who}`);
    expect(questCards(h).filter((c) => c.sort === 'new')).toHaveLength(offersOf(h, rankOf(h)).length);
  });

  it('has a badge for every sort of contract', () => {
    for (const c of Object.values(CONTRACT_BY_ID)) expect(pictured(contractIcon(c))).toBe(true);
  });
});

describe('notes', () => {
  it('starts with the story so far, and never says the same thing twice', () => {
    const { story } = hero();
    for (const s of [story, { clues: ['border'], revealed: true, choice: 'overthrow', heard: true, caused: true, settled: true, founder: true, ending: 'spare' }] as Hero['story'][]) {
      const all = notesOf(hero({ story: s, pages: 3, tithed: 1200 }));
      expect(all[0].id).toBe('story');
      expect(new Set(all.map((n) => n.id)).size).toBe(all.length);
      for (const n of all) expect(n.text.join('')).toBeTruthy();
    }
  });
});
