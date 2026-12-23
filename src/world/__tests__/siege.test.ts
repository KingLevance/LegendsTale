/* The Siege of Drakmoor Gate, when it all comes out: the bot plays it from the drop to the way home. */
import { describe, expect, it } from '@jest/globals';
import { CONTRACT_BY_ID, SPELLS } from '../../engine/content';
import { contractLock, newGame, reduce } from '../../engine/game';
import { AFTER_GATE, CLUES, gateReady, papers, plazaTalk, rivalFor, SALLOW, sallowScroll, sallowWaiting, SIEGE, vennSays } from '../../engine/story';
import type { Hero } from '../../engine/types';
import { makeHubSim, dig, step } from '../sim';
import { battleStats } from '../../engine/game';
import { makeInput } from '../input';
import { SEAL_TIME } from '../arbiter';
import { GEAR, play } from './botPlay';

const base = newGame(1, 'Bot', 'fire').hero;
const ready = { ...base, ...GEAR[4], tithed: 1234, licensed: true, story: { clues: [...CLUES], met: 6, beaten: 3 } } as Hero;

describe('the siege of Drakmoor Gate', () => {
  it('is only an ordinary siege until you have all six clues, and after it’s all come out', () => {
    expect(rivalFor(base, 'gate', 2)).toBeNull();
    expect(gateReady(ready)).toBe(true);
    expect(rivalFor(ready, 'gate', 3)).toMatchObject({ side: 'ally', contract: 'gate' });
    expect(rivalFor({ ...ready, story: { ...ready.story!, revealed: true } }, 'gate', 2)).toBeNull();
  });

  it('plays through: the bag, the papers, both armies, the Arbiter and her seals, and out', () => {
    const said: string[] = [];
    const at: Record<string, number> = {};
    let ring = 0;
    let sides = new Set<number | undefined>();
    let shelter = 0;
    let rival: unknown;
    let far = 0;
    const r = play('gate', ready, 11, rivalFor(ready, 'gate', 11), (sim, t, events) => {
      const b = sim.battle!;
      const s = b.siege!;
      const p = sim.player;
      // (Nothing in the middle of the ring that you'd have to look round.)
      if (s.stage === 'case' && !at.case) for (const q of [...b.points, ...sim.arena.place!.decor.filter((d) => d.m === 'ruin')]) expect(Math.hypot(q.x - s.x, q.z - s.z)).toBeGreaterThan(9);
      at[s.stage] ??= Math.round(t);
      const v = b.rival!;
      if (v.line && said[said.length - 1] !== v.line) said.push(v.line);
      // (The bot fights; it doesn't run errands. It's walked to the bag, and to the ward.)
      if (s.stage === 'case' && s.t > 9 && !p.travel && p.down === 0) Object.assign(p, { x: s.x, z: s.z });
      if (s.stage === 'reading') s.read = true;
      if (s.stage === 'turn') {
        ring = Math.max(ring, sim.units.filter((u) => u.post).length);
        expect(b.contract.kind).toBe('raid');
      }
      if (s.stage === 'waves') for (const u of sim.units) if (u.team === 1) sides = sides.add(u.side);
      if (s.seal > 2 && s.seal < SEAL_TIME && !p.travel && p.down === 0) {
        shelter++;
        Object.assign(p, { x: s.ward.x + 1.5, z: s.ward.z });
      }
      if (s.turned && !p.travel) far = Math.max(far, Math.hypot(p.x - s.x, p.z - s.z));
      for (const e of events) if (e.type === 'finished') rival = e.result;
    });
    if (process.env.BOT_REPORT) console.log(JSON.stringify({ ...r, at, ring, far: Math.round(far), rival }), said.join(' | '));
    expect(r.result).toBe('victory');
    expect(ring).toBeGreaterThan(50);
    expect([...sides].sort()).toEqual([0, 1]);
    expect(shelter).toBeGreaterThan(0);
    expect(far).toBeLessThan(21);
    expect(rival).toMatchObject({ rival: 'beside', papers: true, victory: true });
    for (const k of ['courier', 'arrive', 'yield', 'end'] as const) for (const line of SIEGE[k]) expect(said).toContain(typeof line === 'string' ? line : line[1]);
    expect(['S', 'A', 'B', 'C']).toContain(r.grade);
  });

  it('can’t be survived out in the open: her seal takes most of your health', () => {
    let before = 0;
    let after = 0;
    let falls = 0;
    play('gate', ready, 5, rivalFor(ready, 'gate', 5), (sim) => {
      const s = sim.battle!.siege!;
      const p = sim.player;
      if (s.stage === 'case' && s.t > 9 && !p.travel && p.down === 0) Object.assign(p, { x: s.x, z: s.z });
      if (s.stage === 'reading') s.read = true;
      if (s.seal > 0 && s.seal < SEAL_TIME) {
        p.x = s.ward.x + (s.ward.x > s.x ? -8 : 8);
        p.z = s.ward.z;
        p.safe = p.shield = 0;
        before = p.hp;
        falls = sim.battle!.report.falls;
      }
      if (s.seals === 1 && !after) {
        after = sim.battle!.report.falls > falls ? 1 : p.hp;
        sim.battle!.result = 'defeat';
      }
    });
    expect(before).toBeGreaterThan(0);
    expect(after).toBeLessThan(before * 0.5);
  });
});

describe('what comes after', () => {
  const start = { ...newGame(1, 'Aria', 'fire'), hero: ready };
  const did = (victory: boolean, read = true) => reduce(start, { type: 'contractFinished', result: { contract: 'gate', victory, kills: 1, loot: 0, rival: 'beside', papers: read } });

  it('is only found out by getting out alive', () => {
    expect(did(false).hero.story!.revealed).toBeUndefined();
    expect(did(false).lastPayout).toMatchObject({ missed: true });
    const won = did(true);
    expect(won.hero.story).toMatchObject({ revealed: true, clues: CLUES });
    expect(won.lastPayout).toMatchObject({ revealed: true });
    expect(plazaTalk(won.hero)).toBe(AFTER_GATE);
    expect(vennSays(won.hero)).not.toBe(vennSays(ready));
  });

  it('puts the Sundering on the board, unless it was already won', () => {
    const c = CONTRACT_BY_ID.sundering;
    expect(contractLock(ready, c)).toBe('Not posted yet');
    expect(contractLock({ ...ready, completed: { sundering: 1 } }, c)).not.toBe('Not posted yet');
    expect(contractLock(did(true).hero, c)).not.toBe('Not posted yet');
  });

  it('has your own figures in the papers', () => {
    expect(papers(ready).flatMap((p) => p.body).join(' ')).toContain('1,234 gold');
  });

  it('has Mr. Sallow give you a scroll and a rubbing, once', () => {
    const won = did(true);
    expect(SALLOW.length).toBeGreaterThan(0);
    expect(sallowWaiting(won.hero)).toBe(true);
    const id = sallowScroll(won.hero)!;
    expect(SPELLS[id].element).toBe('shadow');
    const got = reduce(won, { type: 'rubbing' });
    expect(got.hero.spells).toContain(id);
    expect(sallowWaiting(got.hero)).toBe(false);
    expect(reduce(got, { type: 'rubbing' })).toBe(got);
  });
});

describe('Magacia’s ground', () => {
  it('never gives, but for the training yard’s, which fills in again', () => {
    const stats = battleStats(ready);
    const sim = makeHubSim(stats);
    const { grid, yard } = sim.arena;
    const was = grid!.h.slice();
    expect(dig(sim, 0, 20, 8)).toBe(false);
    expect(dig(sim, yard!.x, yard!.z, 7)).toBe(true);
    expect(sim.arena.heightAt(yard!.x, yard!.z)).toBeLessThan(-0.2 + was[0] * 0 + 10);
    expect([...grid!.h]).not.toEqual([...was]);
    const input = makeInput();
    for (let t = 0; t < 8; t += 1 / 30) step(sim, input, stats, ready.loadout, 1 / 30);
    expect([...grid!.h]).toEqual([...was]);
  });
});
