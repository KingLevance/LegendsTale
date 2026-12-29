/* The weapons nobody sells: every one has a quest, and every quest can be got to the end of. */
import { describe, expect, it } from '@jest/globals';
import { epilogue } from '../after';
import { boardTab, boardTabs, openContracts } from '../board';
import { CONTRACT_BY_ID, HUNTS, OUTFITS, STAFFS } from '../content';
import { battleStats, contractLock, newGame, rankOf, reduce } from '../game';
import { following, trackedGoal } from '../goal';
import { animalAbout, asker, busyWith, giver, nextStep, petMeeting, petWaiting, QUEST_LIST, questDone, questFor, QUESTS, stepsDone, STORIED, underWay, waiting, wordWith } from '../quests';
import { CLUES, storyOf, vennSays } from '../story';
import type { GameState } from '../types';

const start = (renown = 5000): GameState => {
  const s = newGame(3, 'Aria', 'fire');
  return { ...s, hero: { ...s.hero, licensed: true, renown, ...(renown && { completed: { gate: 1 } }) } }; // (With nothing left that isn't open to them.)
};
const winIt = (s: GameState, contract: string) => reduce(s, { type: 'contractFinished', result: { contract, victory: true, kills: 0, loot: 0 } });

/** (An animal's asked about before a weapon is: so with all of those found.) */
const tamed = Object.fromEntries(QUEST_LIST.filter((q) => q.pet).map((q) => [q.id, q.steps.length]));
/** It's all over; and every other one's been done. (Whoever's got two to ask about asks them in turn.) */
const over = (s: GameState, but: string): GameState => ({
  ...s,
  hero: { ...s.hero, story: { ...storyOf(s.hero), revealed: true, ending: 'finish' }, quests: Object.fromEntries(QUEST_LIST.filter((q) => q.id !== but).map((q) => [q.id, q.steps.length])) },
});

describe('quests', () => {
  it('leads to every weapon and outfit that can’t be bought or found, and only to those', () => {
    const kept = [...Object.values(STAFFS), ...Object.values(OUTFITS)].filter((d) => d.from === 'quest').map((d) => d.id);
    for (const id of kept) expect(questFor(id)).toBeDefined();
    for (const q of QUEST_LIST) if (q.staff) expect(STAFFS[q.staff].from).toBe('quest');
    for (const h of HUNTS) expect(QUEST_LIST.filter((q) => q.steps.some((s) => s.kind === 'hunt' && s.contract === h.id))).toHaveLength(1);
  });

  it('walks each from being asked to the end, one step at a time, with somebody always marked', () => {
    for (const q of QUEST_LIST) {
      let s = start();
      if (!q.pet) s = { ...s, hero: { ...s.hero, quests: tamed } };
      // (Some of them wait for the story, and some are only asked of somebody who's done another.)
      if (q.told) s = { ...s, hero: { ...s.hero, story: { ...storyOf(s.hero), revealed: true } } };
      if (q.pet) {
        // (Not before you've seen where one would live.)
        expect(QUEST_LIST.some((x) => x.pet && wordWith(s.hero, 5, asker(x))?.quest.id === x.id)).toBe(false);
        s = over(s, q.id);
      }
      if (q.after) {
        expect(wordWith(s.hero, 5, asker(q))?.quest.id).not.toBe(q.id);
        s = { ...s, hero: { ...s.hero, quests: { ...tamed, [q.after]: QUESTS[q.after].steps.length } } };
      }
      q.steps.forEach((step, i) => {
        expect(stepsDone(s.hero, q.id)).toBe(i);
        const rank = rankOf(s.hero.renown);
        if (step.kind === 'talk') {
          const w = wordWith(s.hero, rank, step.who)!;
          expect([w.quest.id, w.offer]).toEqual([q.id, i === 0]);
          expect(waiting(s.hero, rank)[step.who]).toBe(i === 0 ? 'offer' : 'step');
          s = reduce(s, { type: 'quest', id: q.id, step: i });
          expect(reduce(s, { type: 'quest', id: q.id, step: i })).toBe(s); // (a second tap)
        } else if (step.kind === 'meet') {
          expect([petMeeting(s.hero)?.quest.id, petWaiting(s.hero)?.pet, waiting(s.hero, rank).pet]).toEqual([q.id, step.pet, 'step']);
          s = reduce(s, { type: 'quest', id: q.id, step: i });
          expect([s.hero.pets?.[step.pet], s.hero.pet]).toEqual([0, step.pet]);
        } else {
          expect(waiting(s.hero, rank).venn).toBe('step');
          expect(contractLock(s.hero, CONTRACT_BY_ID[step.contract])).toBeNull();
          // Another contract's no use to it, and nor is losing.
          expect(stepsDone(winIt(s, 'dunes').hero, q.id)).toBe(i);
          expect(stepsDone(reduce(s, { type: 'contractFinished', result: { contract: step.contract, victory: false, kills: 0, loot: 0 } }).hero, q.id)).toBe(i);
          s = winIt(s, step.contract);
          expect(s.lastPayout!.quests).toEqual([{ id: q.id, step: i }]);
        }
      });
      expect(questDone(s.hero, q.id)).toBe(true);
      expect(nextStep(s.hero, q.id)).toBeUndefined();
      expect(underWay(s.hero)).toEqual([]);
      if (!q.staff) continue;
      expect(s.hero.staffs).toContain(q.staff);
      // (A hunt can be gone on again.)
      for (const step of q.steps) if (step.kind === 'hunt') expect(contractLock(s.hero, CONTRACT_BY_ID[step.contract])).toBeNull();
      const plain = battleStats({ ...s.hero, storied: [], loadout: { ...s.hero.loadout, staff: q.staff } }).power;
      expect(battleStats({ ...s.hero, loadout: { ...s.hero.loadout, staff: q.staff } }).power / plain).toBeCloseTo(1 + STORIED, 1);
    }
  });

  it('has whoever asked say something of it while you’re on it, unless they’ve anything else for you', () => {
    for (const q of QUEST_LIST) {
      expect(q.still.length).toBeGreaterThan(20);
      const s = over(start(), q.id);
      const who = asker(q);
      const on = { ...s, hero: { ...s.hero, quests: { ...s.hero.quests, [q.id]: 1 } } };
      const rank = rankOf(on.hero.renown);
      const why = waiting(on.hero, rank)[who];
      // (The next step can be with them as well; then that's what they've to say.)
      expect(why).toBe(wordWith(on.hero, rank, who) ? 'step' : 'busy');
      expect(busyWith(on.hero, rank, who)?.id ?? null).toBe(why === 'busy' ? q.id : null);
    }
    // Not before, and not after; and not when there's another they'd ask.
    const none = over(start(), 'fire');
    const rank = rankOf(none.hero.renown);
    expect(busyWith(none.hero, rank, 'fire')).toBeNull();
    expect(waiting({ ...none.hero, quests: { fire: 1 } }, rank).fire).toBe('offer');
    expect(waiting({ ...none.hero, quests: { ...none.hero.quests, fire: 99 } }, rank).fire).toBeUndefined();
  });

  it('asks nothing that gives the story away till it’s been told, and lets anybody who’s begun go on', () => {
    // (Every one that says mages gave the nations those weapons, or that they surrendered to do it.)
    const tells = QUEST_LIST.filter((q) => /surrender|ruined Karrow/.test(JSON.stringify(q.steps)));
    expect(tells.map((q) => q.id).sort()).toEqual(QUEST_LIST.filter((q) => q.told).map((q) => q.id).sort());
    for (const q of tells) {
      const { hero } = start();
      const before = { ...hero, quests: { ...tamed, ...(q.after && { [q.after]: QUESTS[q.after].steps.length }) } };
      expect(wordWith(before, 5, giver(q))?.quest.id).not.toBe(q.id);
      expect(wordWith({ ...before, story: { ...storyOf(hero), revealed: true } }, 5, giver(q))?.quest.id).toBe(q.id);
      expect(underWay({ ...before, quests: { ...before.quests, [q.id]: 1 } }).map((x) => x.id)).toEqual([q.id]);
    }
  });

  it('keeps a hunt off the board till it’s been asked about, and asks nothing of a mage too new for it', () => {
    const s = start(0);
    for (const h of HUNTS) expect(contractLock(s.hero, h)).not.toBeNull();
    expect(wordWith(s.hero, 0, 'wind')?.offer).toBe(true);
    expect(wordWith(s.hero, 0, 'shadow')).toBeNull();
    expect(wordWith({ ...s.hero, licensed: false }, 5, 'wind')).toBeNull();
    // (What's hunted for an animal goes by the rank it's asked at.)
    for (const q of QUEST_LIST.filter((x) => x.pet)) {
      const hunted = q.steps.flatMap((x) => (x.kind === 'hunt' ? [CONTRACT_BY_ID[x.contract].tier] : []));
      expect([q.id, new Set(hunted)]).toEqual([q.id, new Set([q.rank + 1])]);
    }
  });

  it('gives the demon’s clothes with the Demon Sword, and is still worth it to somebody who has the sword', () => {
    let s = start();
    s = { ...s, hero: { ...s.hero, staffs: ['wand', 'demonblade'] } };
    const q = questFor('demonblade')!;
    q.steps.forEach((step, i) => (s = 'contract' in step ? winIt(s, step.contract) : reduce(s, { type: 'quest', id: q.id, step: i })));
    expect(s.hero.staffs.filter((x) => x === 'demonblade')).toHaveLength(1);
    expect(s.hero.storied).toEqual(['demonblade']);
    expect(s.hero.outfits).toContain('hellkin');
  });
});

describe('somebody new to the city', () => {
  it('is shown where they live, then Mr. Tuck, then an animal to ask about, and then it’s the story', () => {
    for (const school of ['fire', 'frost', 'storm'] as const) {
      let s = newGame(3, 'Aria', school);
      s = { ...s, hero: { ...s.hero, licensed: true, shaping: 3 } };
      const at = () => trackedGoal(s.hero);
      expect(at()?.who).not.toBe('tuck');
      s = { ...s, hero: { ...s.hero, housed: true } };
      expect([at()?.title, at()?.who, at()?.goal]).toEqual(['The Green Door', 'tuck', expect.stringMatching(/paw/)]);
      s = reduce(s, { type: 'lookedIn' });
      // (Their own school's comes first, once they're of the rank for it.)
      const first = 'fire';
      expect([at()?.title, at()?.who]).toEqual(['Strange Animals', first]);
      expect(following(s.hero).ids).toEqual([]);
      expect(wordWith(s.hero, 0, first)?.quest.id).toBe(`pet-${first}`);
      expect(animalAbout({ ...s.hero, renown: 5000 }, 5)?.quest.id).toBe(`pet-${school}`);
      // Whoever'd sooner get on with it isn't told again...
      expect(trackedGoal({ ...s.hero, completed: { bog: 1 } })?.title).not.toBe('Strange Animals');
      // ...and nor is whoever's been and asked.
      s = reduce(s, { type: 'quest', id: `pet-${first}`, step: 0 });
      expect(at()?.title).toBe(QUESTS[`pet-${first}`].name);
    }
  });
  it('hears nothing about the King from anybody who’s lost an animal', () => {
    for (const q of QUEST_LIST) if (q.pet) expect(JSON.stringify([q, ...q.steps.flatMap((x) => (x.kind === 'hunt' ? [CONTRACT_BY_ID[x.contract]] : []))])).not.toMatch(/King|Emeric|tithe/);
  });
});

describe('after the story', () => {
  const done = (more: object = {}) => ({ ...over(start(), 'none').hero, story: { clues: [...CLUES], met: 6, beaten: 6, revealed: true, choice: 'overthrow', heard: true, warned: true, caused: 'overthrow', settled: 'overthrow', founder: true, summoned: true, pick: 'escort', helped: 'escort', ending: 'finish', cellar: 'open' } as never, quests: {}, ...more });
  it('says there’s a Stair till they’ve been up it, and then who to ask about a pet', () => {
    const all = Object.fromEntries(QUEST_LIST.filter((q) => !q.pet).map((q) => [q.id, q.steps.length]));
    const first = trackedGoal(done())!;
    expect([first.title, first.who, first.side]).toEqual(['The King’s Stair', 'arbiter', undefined]);
    // (On a page of its own, and not in among the contracts.)
    expect(boardTab(done())).toBe('stair');
    expect(boardTabs(done())).toContain('stair');
    expect(openContracts(done()).map((c) => c.id)).not.toContain('stair');
    expect(vennSays(done())).toContain('King’s Stair');
    const next = trackedGoal(done({ stair: 1, quests: all }))!;
    expect([next.title, next.who, next.side]).toEqual(['Strange Animals', 'fire', undefined]);
    // (Then where it lives, before anything else; then the next of them, for as long as there's one to find.)
    const bed = trackedGoal(done({ pets: { emberbear: 0 } }))!;
    expect([bed.title, bed.who]).toEqual(['The Green Door', 'tuck']);
    const met = { stair: 1, quests: { ...all, 'pet-fire': 4 }, pets: { emberbear: 0 }, petroom: { emberbear: 'baby' } };
    const more = trackedGoal(done(met))!;
    expect([more.title, more.who === 'fire', more.goal]).toEqual(['Strange Animals', false, expect.stringMatching(/another.*Ask [A-Z]/)]);
    const none = Object.fromEntries(QUEST_LIST.map((q) => [q.id, q.steps.length]));
    expect(trackedGoal(done({ ...met, quests: none }))).toBeNull();
    // (And before it's over, not a word of either.)
    expect(trackedGoal(start().hero)?.title).not.toBe('The King’s Stair');
    for (const e of ['finish', 'spare', 'sit', 'open'] as const) expect(epilogue(e, e === 'open' ? 'uphold' : 'overthrow').at(-1)!.text).toMatch(/under the big chair.*Lantern House.*pet/);
  });
  it('has something to follow, or nothing, whatever’s been done and whatever hasn’t', () => {
    // (Nothing on hand but the word about the pets used to bring the whole game down.)
    for (const more of [{}, { stair: 1 }])
      for (const pets of [undefined, { emberbear: 0 }])
        for (const rest of [0, 99])
          for (const q of QUEST_LIST)
            for (let n = 0; n <= q.steps.length; n++) {
              const quests = { ...Object.fromEntries(QUEST_LIST.map((o) => [o.id, Math.min(rest, o.steps.length)])), [q.id]: n };
              for (const hero of [done({ ...more, pets, quests }), { ...start().hero, licensed: true, quests } as never]) {
                const { ids, at } = following(hero);
                const now = trackedGoal(hero);
                expect(at === 0 || at < ids.length).toBe(true);
                if (now?.side) expect(ids[at]).toBe(underWay(hero)[0].id);
                expect(boardTab(hero)).toBeTruthy();
              }
            }
  });
});
