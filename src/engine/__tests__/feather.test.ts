/* Scribe Pell's feather: given to you once something doesn't add up, hung up on two of the contracts you've got anyway, and
   the lines crossing where the story says they do. */
import { describe, expect, it } from '@jest/globals';
import { SPELLS } from '../content';
import { newGame, reduce } from '../game';
import { ENOUGH, featherLeft, hangsAt, MAP_WIDE, OWN, PALACE, PELL_SCROLLS, pellSays, pellWaiting, PLACES, pullFrom } from '../feather';
import { trackedGoal } from '../goal';
import { asker, QUEST_LIST, waiting } from '../quests';
import { CLUES, plazaTalk, type Story, storyGoal, storyOf } from '../story';
import type { GameState } from '../types';

const at = (story: Partial<Story>): GameState => {
  const s = newGame(3, 'Aria', 'fire');
  return { ...s, hero: { ...s.hero, licensed: true, bag: { staff: 2, spells: 2 }, renown: 5000, story: { clues: [], met: 0, beaten: 0, ...story } } };
};
const win = (s: GameState, contract: string, more: object = {}) => reduce(s, { type: 'contractFinished', result: { contract, victory: true, kills: 1, loot: 0, rival: 'beaten', feather: hangsAt(s.hero, contract), ...more } });

describe('Pell’s feather', () => {
  it('comes along on the contracts you’ve got anyway, and is done before the Gate', () => {
    let s = at({});
    expect(pellWaiting(s.hero)).toBeNull();
    s = win(s, CLUES[0]);
    expect(pellWaiting(s.hero)).toBe('ask');
    expect(waiting(s.hero, 0).arcane).toBe('step');
    expect(trackedGoal(s.hero)?.who).toBe('arcane');
    s = reduce(s, { type: 'feather', telling: 'ask' });
    expect([pellWaiting(s.hero), featherLeft(s.hero)]).toEqual([null, ENOUGH]);
    expect(storyGoal(s.hero)!.goal).toContain('Hang up Pell’s feather there too');
    // (However the fight goes, it's been hung up; and once is enough in one place.)
    s = win(s, CLUES[1], { victory: false });
    expect(s.lastPayout!.feather).toBe(1);
    expect(hangsAt(s.hero, CLUES[1])).toBe(false);
    s = win(s, CLUES[2]);
    expect(pellWaiting(s.hero)).toBe('cross');
    const knew = s.hero.spells.length;
    s = reduce(s, { type: 'feather', telling: 'cross' });
    expect(s.hero.spells).toHaveLength(knew + 1);
    expect(reduce(s, { type: 'feather', telling: 'cross' })).toBe(s);
    expect(pellWaiting(s.hero)).toBeNull();
    s = { ...s, hero: { ...s.hero, story: { ...storyOf(s.hero), clues: [...CLUES], letters: true, revealed: true } } };
    expect(plazaTalk(s.hero).join(' ')).toContain('you and Scribe Pell');
  });

  it('has the palace to tell you about once you’ve chosen, whether or not you ever carried it', () => {
    for (const feather of [undefined, { hung: ['bog', 'pass'], crossed: true }]) {
      let s = at({ clues: [...CLUES], revealed: true, choice: 'overthrow', heard: true, caused: true, settled: true, feather });
      expect(pellWaiting(s.hero)).toBe('palace');
      expect(trackedGoal(s.hero)?.who).toBe('arcane');
      const said = pellSays(s.hero, 'palace').map((d) => d.text).join(' ');
      expect(said).toContain('the King’s palace');
      expect(said.includes('It pointed at Aurelia')).toBe(!feather);
      s = reduce(s, { type: 'feather', telling: 'palace' });
      expect(pellWaiting(s.hero)).toBeNull();
      expect(trackedGoal(s.hero)?.who).toBe('study');
    }
  });

  it('doesn’t send anybody back who’s past it', () => {
    expect(storyGoal(at({ clues: [...CLUES] }).hero)!.contract).toBe('gate');
    expect(pellWaiting(at({ clues: [...CLUES], letters: true }).hero)).toBeNull();
    expect(pellWaiting(at({ clues: [...CLUES], revealed: true, choice: 'uphold', ending: 'uphold' as never }).hero)).toBeNull();
  });

  it('is worth a spell of Pell’s own kind', () => {
    for (const id of PELL_SCROLLS) expect([id, SPELLS[id]?.element, !!SPELLS[id]?.archived]).toEqual([id, 'arcane', false]);
  });

  it('can be hung on any of the six, and any two of them make lines you can see cross', () => {
    expect(Object.keys(PLACES).sort()).toEqual([...CLUES].sort());
    for (const a of CLUES) for (const b of CLUES) if (a < b) {
      const apart = Math.abs(Math.sin(pullFrom(a) - pullFrom(b)));
      expect([a, b, apart > 0.14]).toEqual([a, b, true]);
    }
    for (const p of [...OWN, ...Object.values(PLACES)]) expect(Math.hypot((p.x - PALACE.x) * MAP_WIDE, p.y - PALACE.y)).toBeGreaterThan(0.2);
  });
});

it('has every quest asked by one teacher and finished with the same one, or with the pet they sent you after', () => {
  for (const q of QUEST_LIST) {
    const talks = q.steps.flatMap((s) => (s.kind === 'talk' ? [s.who] : []));
    const last = q.steps[q.steps.length - 1];
    const end = last.kind === 'meet' ? last.pet : talks[talks.length - 1];
    expect([q.id, talks[0], end]).toEqual([q.id, asker(q), q.pet ?? asker(q)]);
  }
});
