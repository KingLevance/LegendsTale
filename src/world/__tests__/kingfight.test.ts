/* How the King fights you, and who's in there with you: in his head, on the one road. */
import { describe, expect, it } from '@jest/globals';
import { KING } from '../../engine/after';
import { CONTRACT_BY_ID } from '../../engine/content';
import { battleStats, newGame } from '../../engine/game';
import { CLUES, rivalFor } from '../../engine/story';
import type { Hero } from '../../engine/types';
import { makeInput } from '../input';
import { floorOfKing, strikeKing, type King } from '../king';
import { moodOf } from '../runtime';
import { deploy, makeBattleSim, step, type Unit } from '../sim';
import { GEAR, play } from './botPlay';
import { readOn } from './readOn';

const hero = (recalled?: boolean): Hero => {
  const game = newGame(1, 'Bot', 'fire');
  const story = { clues: [...CLUES], met: 9, beaten: 4, revealed: true, rubbing: true, choice: 'uphold', heard: true, caused: true, settled: true, founder: true, rime: true, helped: true, pick: 'crypt', stones: true, tombed: true, summoned: true, recalled };
  return { ...game.hero, ...GEAR[5], level: 80, licensed: true, rank: 6, story } as Hero;
};
const far = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;

describe('the King, and who’s with you', () => {
  it.each([2, 9])('beats anybody of his own level who stands there and swings, and not whoever gets out of the way (seed %i)', (seed) => {
    const you = { ...hero(true), level: CONTRACT_BY_ID[KING.uphold].level } as Hero;
    let n = 0;
    const go = (careful: boolean) => play(KING.uphold, you, seed, rivalFor(you, KING.uphold, seed), (sim) => {
      const k = sim.battle!.king!;
      if (k.stage === 'clash' && n++ % 5 === 0) k.tapped = true;
      if (k.stage === 'choose') k.ending = 'open';
    }, 800, careful);
    expect(go(false).result).toBe('defeat');
    const won = go(true);
    expect(won.result).toBe('victory');
    expect(won.falls).toBeGreaterThan(0);
  });

  it('fights with his sword, and brings down the Nine Crowns, and everybody fights in their own way', () => {
    const moves: string[] = [];
    const songs = new Set<string | null>();
    const [rook, selwyn, self, selfOut, held]: number[][] = [[], [], [], [], []];
    const crowns = new Set<number>();
    let n = 0;
    let was = '';
    let aloft = 0;
    let pushed = 0;
    const r = play(KING.uphold, hero(true), 2, rivalFor(hero(true), KING.uphold, 2), (sim) => {
      const k = sim.battle!.king!;
      const p = sim.player;
      songs.add(moodOf(sim.battle));
      if (k.stage === 'clash' && n++ % 5 === 0) k.tapped = true;
      // All of them have themselves behind it for as long as it goes on, and none of them any longer than that.
      const all = [k.who, k.rook, k.arbiter, k.mind?.self].filter((u) => !!u);
      if (k.clash?.won === null) {
        expect(all.map((u) => u.rook!.pour?.c)).toEqual(all.map(() => k.clash));
        expect(all.map((u) => !!u.rook!.pour!.foe)).toEqual(all.map((u) => u === k.who));
        pushed = Math.max(pushed, k.clash.press ?? 0);
        // (And each of them looking where it's going, as soon as it's begun.)
        if (k.clash.t > 0) for (const u of all) {
          const at = u === k.who ? p : k.who!;
          expect(Math.cos(u.yaw - Math.atan2(at.x - u.x, at.z - u.z))).toBeGreaterThan(0.99);
        }
      } else expect(all.some((u) => u.rook!.pour)).toBe(false);
      if (k.stage === 'choose') k.ending = 'open';
      if (k.stage !== 'duel') return void (was = '');
      if (k.move !== was && k.move !== 'rest') moves.push(k.move);
      was = k.move;
      if (k.move === 'crowns') crowns.add(k.phase);
      else if (k.move === 'rest') expect(k.who!.leap ?? 0).toBe(0);
      aloft = Math.max(aloft, k.who!.leap ?? 0);
      if (p.down > 0) return;
      rook.push(far(k.rook!, k.who!));
      selwyn.push(far(k.arbiter!, k.who!));
      held.push(far(k.rook!, p));
      self.push(far(k.mind!.self!, p));
      selfOut.push(far(k.mind!.self!, k));
      for (const w of [k.rook!, k.arbiter!, k.mind!.self!]) expect(far(w, k)).toBeLessThan(k.r + 0.6);
    });
    expect(r.result).toBe('victory');
    const steel = moves.filter((m) => ['sword', 'lunge', 'guard', 'crowns'].includes(m));
    expect(steel.length / moves.length).toBeGreaterThan(0.45);
    expect(new Set(moves).size).toBeGreaterThan(8);
    expect([...crowns]).toEqual(expect.arrayContaining([2, 3]));
    expect(aloft).toBeGreaterThan(6);
    expect(pushed).toBeGreaterThan(0.9);
    // (Perrin's right in there; Selwyn keeps off; neither's trailing after you, and the young one's out of it.)
    expect(Math.min(...rook)).toBeLessThan(3.4);
    expect(mean(rook)).toBeLessThan(8.5);
    expect(mean(selwyn)).toBeGreaterThan(mean(rook) + 1.5);
    expect(mean(held)).toBeGreaterThan(5.5);
    expect(mean(self)).toBeGreaterThan(11);
    expect(mean(selfOut)).toBeGreaterThan(15);
    expect([...songs]).toEqual(expect.arrayContaining(['king', 'king2', 'king3', 'memory']));
  });

  it('turns what’s thrown at the front of his guard, and not a special move, nor what comes from behind', () => {
    const who = { maxHp: 1000 } as Unit;
    const k = { who, move: 'guard', front: true, spent: 0, parried: false } as unknown as King;
    expect(strikeKing(k, who, 100)).toBeCloseTo(12);
    expect(k.parried).toBe(true);
    expect(strikeKing(k, who, 100, 7)).toBe(100);
    k.front = false;
    expect(strikeKing(k, who, 100)).toBe(100);
  });

  it('is wide open when you’ve dodged all of what he did, and only then; and a special move’s worth keeping for it', () => {
    const who = { maxHp: 1000 } as Unit;
    const on = { who, move: 'rest', front: false, spent: 0 } as unknown as King;
    const open = { ...on, spent: 1 } as King;
    expect(strikeKing(open, who, 100)).toBeGreaterThan(1.5 * strikeKing(on, who, 100));
    // (And nothing's ever too much: however big it is, all of it lands, on his feet or off them, whichever part of it he's in.)
    for (const n of [1, 100, 9999, 1e6]) expect(strikeKing(on, who, n, 1)).toBe(n);
    for (const stage of ['duel', 'clash'] as const) for (const phase of [1, 2, 3] as const) expect(floorOfKing({ ...on, stage, phase } as King, who)).toBeLessThan(60);
    // Somebody nothing touches, and somebody who's always just been hit.
    const opened = [false, true].map((caught) => {
      let n = 0;
      let was = 0;
      let told = false;
      play(KING.overthrow, { ...hero(), story: { ...hero().story, choice: 'overthrow' } } as Hero, 2, rivalFor({ ...hero(), story: { ...hero().story, choice: 'overthrow' } } as Hero, KING.overthrow, 2), (sim) => {
        const k = sim.battle!.king!;
        if (k.stage === 'clash') k.tapped = true;
        if (k.stage === 'duel') {
          k.caught = caught;
          if (k.spent > was && !['shadow', 'arcane', 'blood', 'crowns'].includes(k.move)) n++;
          told ||= /wide open/.test(sim.battle!.rival!.hint ?? '');
        }
        was = k.spent;
      }, 150);
      return [n, told] as const;
    });
    expect(opened[0][0]).toBeGreaterThan(opened[1][0] + 2);
    expect(opened[0][1]).toBe(true);
  }, 60000);

  it('has nobody running on the spot behind you while he’s talking, in the first of it', () => {
    const you = hero();
    const stats = battleStats(you);
    const sim = makeBattleSim(KING.uphold, 3, stats, rivalFor(you, KING.uphold, 3));
    deploy(sim, stats, you.loadout);
    const input = makeInput();
    const k = sim.battle!.king!;
    const go = () => step(sim, input, stats, you.loadout, 1 / 30);
    // (Through the tomb: whatever's said is read, and his hand's taken.)
    for (let t = 0; t < 300 && k.mind?.room !== 'hunts'; t += 1 / 30) {
      readOn(sim);
      if (k.who && !sim.player.travel && !sim.battle!.rival!.line) Object.assign(sim.player, { x: k.who.x, z: k.who.z + 2.5 });
      go();
    }
    expect(k.mind!.room).toBe('hunts');
    for (let t = 0; t < 1; t += 1 / 30) go();
    const pair = [k.rook!, k.arbiter!];
    const at = pair.map((w) => ({ x: w.x, z: w.z }));
    for (let t = 0; t < 3; t += 1 / 30) {
      go();
      for (const w of pair) expect(w.rook!.gait ?? 0).toBe(0);
    }
    pair.forEach((w, i) => expect(far(w, at[i])).toBeLessThan(0.05));
    expect(sim.battle!.rival!.line).toBeTruthy();
  });
});
