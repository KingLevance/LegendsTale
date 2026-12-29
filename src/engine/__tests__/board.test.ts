import { describe, expect, it } from '@jest/globals';
import { againContracts, boardTab, boardTabs, clueOn, nextUp, oldHunts, openContracts, storyContracts } from '../board';
import { CONTRACT_BY_ID, CONTRACTS, RANKS } from '../content';
import { contractLock, newGame, reduce } from '../game';
import { following, trackedGoal } from '../goal';
import { asker, nextStep, offersOf, QUEST_LIST, waiting } from '../quests';
import { GATE, storyGoal, SUNDERING } from '../story';
import type { Hero } from '../types';

const hero = (over: Partial<Hero> = {}): Hero => ({ ...newGame(1, 'Aria', 'fire').hero, licensed: true, ...over });
const ids = (cs: { id: string }[]) => cs.map((c) => c.id);
const story = { clues: [...ids(CONTRACTS).filter((c) => c !== GATE && c !== SUNDERING)], revealed: true, choice: 'uphold', heard: true, caused: true } as unknown as Hero['story'];

describe('the Contract Board', () => {
  it('has each contract under one heading and no other', () => {
    for (const h of [hero(), hero({ story }), hero({ quests: { earth: 2 }, completed: { bramble: 1, pit: 2 } })]) {
      const all = [...ids(storyContracts(h)), ...ids(openContracts(h)), ...ids(oldHunts(h))];
      expect(new Set(all).size).toBe(all.length);
      for (const c of CONTRACTS) if (!contractLock(h, c)) expect(all).toContain(c.id);
    }
    expect(ids(storyContracts(hero({ story })))).toEqual([SUNDERING]);
  });
  it('puts up what can be taken and the one after it, and not the war nobody’s started', () => {
    expect(ids(openContracts(hero()))).toEqual(['bog', 'border']);
    expect(ids(openContracts(hero({ completed: { bog: 1 } })))).toEqual(['bog', 'border', 'crypt']);
    expect(ids(openContracts(hero({ renown: 9000, completed: { gate: 1 } })))).not.toContain(SUNDERING);
  });
  it('keeps them in the one order however far you’ve got, with the one to do now marked', () => {
    const order = ids(CONTRACTS).filter((id) => id !== SUNDERING);
    order.forEach((id, n) => {
      const h = hero({ renown: 9000, completed: Object.fromEntries(order.slice(0, n).map((o) => [o, 1])) });
      expect(ids(openContracts(h))).toEqual(order.slice(0, n + 2));
      expect(nextUp(h)?.id).toBe(id);
    });
    expect(nextUp(hero({ renown: 9000, completed: Object.fromEntries(order.map((o) => [o, 1])) }))).toBeUndefined();
  });
  it('says which still have something of the story in them, and sends you back for one you missed', () => {
    const at = (over: Partial<Hero>, clues: string[], feather?: object) => hero({ ...over, story: { clues, met: 1, beaten: 0, feather } as unknown as Hero['story'] });
    const [bog, border] = CONTRACTS;
    const h = at({ completed: { bog: 1 } }, ['bog'], { hung: [] });
    expect(clueOn(h, bog)).toEqual({ text: '✓ Clue found · ◆ Hang up Pell’s feather here', todo: true });
    expect(clueOn(at({}, ['bog'], { hung: ['bog'] }), bog)).toEqual({ text: '✓ Clue found', todo: false });
    expect(clueOn(h, border)!.text).toMatch(/Perrin has a clue/);
    expect(storyGoal(h)!.goal).toBe('Clue 2 of 6: win Border Skirmish, in the Contracts tab. Hang up Pell’s feather there too.');
    expect(storyGoal(at({ completed: { bog: 1, border: 1 } }, ['bog'], { hung: ['bog', 'border'], crossed: true }))!.goal).toBe('Clue 2 of 6: win Border Skirmish again, and beat Perrin this time.');
    expect(clueOn(hero({ story }), bog)).toBeNull();
  });
  it('never sends you to a contract that isn’t open: it says which one to win first', () => {
    let shut = 0;
    for (const q of QUEST_LIST)
      for (let n = 1; n < q.steps.length; n++)
        for (let won = 0; won < 7; won++) {
          const completed = Object.fromEntries(CONTRACTS.slice(0, won).map((c) => [c.id, 1]));
          for (const renown of [RANKS[q.rank].renown, 99999]) {
            const h = hero({ completed, renown, shaping: 3, tracked: q.id, aside: true, quests: { ...(q.after && { [q.after]: 99 }), [q.id]: n } });
            const step = nextStep(h, q.id)!;
            const g = trackedGoal(h)!;
            if (!('contract' in step) || !contractLock(h, CONTRACT_BY_ID[step.contract])) {
              expect(g.shut).toBeUndefined();
              continue;
            }
            shut++;
            expect(g.board).toBeUndefined();
            const next = CONTRACTS.find((c) => !contractLock(h, c) && !completed[c.id]);
            expect(g.goal).toContain(next ? `Win ${next.name} first` : 'Reach the rank of');
            expect(boardTab(h)).toBe('contracts');
          }
        }
    expect(shut).toBeGreaterThan(4);
    const lost = hero({ shaping: 3, quests: { wind: QUEST_LIST.find((q) => q.id === 'wind')!.steps.findIndex((s) => s.kind !== 'talk') } });
    expect(trackedGoal(lost)!.goal).toBe('Border Skirmish isn’t open yet. Win Marsh Road Bones first, in the Contracts tab.');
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
  it('goes round everything you could be following and back to where it began, and puts the note away', () => {
    let s = { ...newGame(1, 'Aria', 'fire'), hero: hero({ story, quests: { earth: 2, clans: 1 }, tracked: 'earth', shaping: 3 }) };
    const { ids, at } = following(s.hero);
    expect(ids.slice().sort()).toEqual(['clans', 'earth', 'story']);
    const seen: string[] = [];
    for (let i = 0, k = at; i < 3; i++) {
      seen.push(trackedGoal(s.hero)!.title);
      k = (k + 1) % ids.length;
      s = reduce(s, { type: 'track', id: ids[k] });
      expect(following(s.hero)).toEqual({ ids, at: k });
    }
    expect(new Set(seen).size).toBe(3);
    expect(trackedGoal(s.hero)!.title).toBe(seen[0]);
    s = reduce(s, { type: 'note' });
    expect(s.hero.unnoted).toBe(true);
    expect(trackedGoal(s.hero)!.title).toBe(seen[0]);
    expect(reduce(s, { type: 'note' }).hero.unnoted).toBe(false);
  });
  it('has only the exam on it to begin with, and never opens at a page that isn’t there', () => {
    expect(boardTabs(hero({ licensed: false }))).toEqual(['main']);
    expect(boardTabs(hero())).toEqual(['main', 'contracts', 'side']);
    for (const h of [hero(), hero({ licensed: false }), hero({ completed: { bog: 1 } }), hero({ story }), hero({ story, run: { to: 3 } as never }), hero({ quests: { earth: 2 }, tracked: 'earth', aside: true, shaping: 3 })]) {
      expect(boardTabs(h)).toContain(boardTab(h));
      // (What's to be done now is on the story's page, and isn't something to play again.)
      expect(ids(againContracts(h))).not.toContain(storyGoal(h)?.contract);
    }
  });
  it('shows you the way to anybody with something to ask, and then to what they asked', () => {
    const at = hero({ renown: 99999, shaping: 3, housed: true, completed: { bog: 1 }, story });
    const offers = offersOf(at, RANKS.length - 1);
    expect(offers.length).toBeGreaterThan(4);
    // (One to a person, and everybody who's got an ! over them in the city. Scribe Pell's got something else to say first.)
    expect(new Set(offers.map((o) => o.who)).size).toBe(offers.length);
    const marked = Object.entries(waiting(at, RANKS.length - 1)).filter(([, v]) => v === 'offer').map(([k]) => k);
    expect(offers.map((o) => o.who as string).filter((w) => !marked.includes(w))).toEqual(['arcane']);
    expect(marked.filter((w) => !offers.some((o) => o.who === w))).toEqual([]);
    for (const { who, quest } of offers) {
      let s = { ...newGame(1, 'Aria', 'fire'), hero: at };
      s = reduce(s, { type: 'ask', who });
      expect(trackedGoal(s.hero)).toMatchObject({ who: asker(quest), title: quest.name, ask: true });
      expect(boardTab(s.hero)).toBe('side');
      expect(following(s.hero).at).toBe(-1);
      expect(trackedGoal(reduce(s, { type: 'track', id: 'story' }).hero)!.ask).toBeUndefined();
      s = reduce(s, { type: 'quest', id: quest.id, step: 0 });
      expect(trackedGoal(s.hero)).toMatchObject({ title: quest.name, side: true });
      expect(s.hero.asking).toBeUndefined();
    }
  });
  it('says what every side quest is about', () => {
    for (const q of QUEST_LIST) expect(q.about.length).toBeGreaterThan(60);
  });
});
