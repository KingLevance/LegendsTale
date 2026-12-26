/* What's said where nobody's fighting waits till it's been read (see `unhurried` in sim.ts). */
import { describe, expect, it } from '@jest/globals';
import { KING } from '../../engine/after';
import { CONTRACT_BY_ID } from '../../engine/content';
import { battleStats, newGame } from '../../engine/game';
import { BELL, EMBERS, RECORDS, TOMBS } from '../../engine/records';
import { CLUES, LANTERN_ID, rivalFor } from '../../engine/story';
import type { Hero } from '../../engine/types';
import { makeInput } from '../input';
import { BLOWS } from '../palms';
import { huntTalk, huntView, hurryHunt, makeHunt, say as sayHunt, talkHunt } from '../hunt';
import { awaits, hurryRival, makeRival, say } from '../rival';
import { deploy, makeBattleSim, step, type Unit } from '../sim';
import { GEAR } from './botPlay';

type Story = NonNullable<Hero['story']>;
const chosen = (choice: 'overthrow' | 'uphold') => ({ searched: true, revealed: true, choice, heard: true });
const settled = (choice: 'overthrow' | 'uphold') => ({ ...chosen(choice), caused: true, settled: true, founder: true });
const climbed = (choice: 'overthrow' | 'uphold') => ({ ...settled(choice), saved: true, rime: true, helped: true, pick: 'crypt', stones: true });
const summoned = (choice: 'overthrow' | 'uphold') => ({ ...climbed(choice), summoned: true, tombs: true, read: true });
const hero = (story: Partial<Story>): Hero => ({
  ...newGame(3, 'Aria', 'fire').hero, ...GEAR[4], licensed: true, story: { clues: [...CLUES], met: 9, beaten: 4, letters: true, matched: true, ...story },
} as Hero);

describe('what’s said where nobody’s fighting', () => {
  it.each([
    [BELL, { searched: true }], [RECORDS, {}], [EMBERS, settled('overthrow')], [TOMBS, climbed('overthrow')], [TOMBS, climbed('uphold')],
    [LANTERN_ID, { ...chosen('uphold'), traced: true }], [KING.overthrow, summoned('overthrow')], [KING.uphold, summoned('uphold')],
  ] as [string, Partial<Story>][])(
    'waits for you to go on (%s, %j)', (contract, story) => {
      const h = hero(story);
      const stats = battleStats(h);
      const sim = makeBattleSim(contract, 3, stats, rivalFor(h, contract, 3));
      deploy(sim, stats, h.loadout);
      const r = sim.battle!.rival!;
      const go = (s: number, till = () => false) => {
        for (let t = 0; t < s && !till(); t += 1 / 30) step(sim, makeInput(), stats, h.loadout, 1 / 30);
      };
      go(40, () => awaits(r) && !!r.line);
      const first = r.line;
      expect(first).toBeTruthy();
      go(20);
      expect(r.line).toBe(first);
      expect(sim.battle!.result).toBeNull();
      hurryRival(r);
      go(3, () => !!r.line && r.line !== first);
      expect(r.line).not.toBe(first);
    });
});

describe('somebody beaten on the Kings’ Hill', () => {
  it('has the last word till you go on, and so have you after them, and the screen says so', () => {
    const c = Object.values(CONTRACT_BY_ID).find((q) => q.hunt)!;
    const h = makeHunt(c, { x: 0, z: 0 });
    h.who = { hp: 0, maxHp: 10 } as Unit;
    sayHunt(h, ['One.', 'Two.']);
    talkHunt(h, 1);
    expect(huntView(h, '#fff')).toMatchObject({ text: 'One.', waits: false });
    h.over = h.waits = true;
    for (let t = 0; t < 20; t++) talkHunt(h, 1);
    expect(huntView(h, '#fff')).toMatchObject({ text: 'One.', waits: true });
    hurryHunt(h);
    talkHunt(h, 0.1);
    expect(huntView(h, '#fff')).toMatchObject({ text: 'Two.', waits: true });
    hurryHunt(h);
    talkHunt(h, 0.1);
    const r = makeRival(rivalFor(hero(climbed('uphold')), TOMBS, 3)!);
    r.calm = true;
    say(r, [['you', 'So it was him.']]);
    expect(huntTalk(r, huntView(h, '#fff')!)).toMatchObject({ who: 'You', text: 'So it was him.', waits: true });
  });
});

describe('Hundredfold Palms', () => {
  it('lands thirty-two before the last, which is thirty-two more, and each after the one before', () => {
    expect(BLOWS.reduce((n, b) => n + b.n, 0)).toBe(32);
    BLOWS.slice(1).forEach((b, i) => expect(b.at).toBeGreaterThan(BLOWS[i].at));
  });
});
