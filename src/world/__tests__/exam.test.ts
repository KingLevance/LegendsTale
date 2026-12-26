/* The License exam: that every lesson can be done with the controls it teaches, that Rook can always be beaten (and
   beats nobody for good), and what a license changes. */
import { describe, expect, it } from '@jest/globals';
import { CONTRACTS, EXAM, SPELLS, STAFFS, STIPEND } from '../../engine/content';
import { battleStats, contractLock, newGame, reduce } from '../../engine/game';
import type { Loadout, StaffId } from '../../engine/types';
import { EXAM_RING, examView, hurry, STAGES, stageOf } from '../exam';
import { makeInput } from '../input';
import { TELL } from '../rook';
import { WorldRuntime } from '../runtime';
import { makeExamSim, setLock, Sim, step } from '../sim';

const DT = 1 / 30;
/** Someone sitting it: does what they're asked, and fights with some sense (`skill` 0: stands there and hits; 1: gets out
    of the way of what's coming). */
function sit(staff: StaffId, skill: number, seed = 1, most = 420) {
  const state = newGame(seed, 'Aria', 'fire');
  const loadout: Loadout = { ...state.hero.loadout, staff };
  const stats = battleStats({ ...state.hero, loadout });
  const sim = makeExamSim(seed, stats);
  const e = sim.battle!.exam!;
  const p = sim.player;
  const i = makeInput();
  const times: Record<string, number> = {};
  let finished = false;
  let farthest = 0;
  for (let t = 0; t < most && !finished; t += DT) {
    const s = stageOf(e);
    times[s.id] = (times[s.id] ?? 0) + DT;
    hurry(e);
    i.moveX = i.moveY = 0;
    i.cast = i.heavy = i.jumpHeld = false;
    const foe = sim.units.filter((u) => u.team === 1 && u.state !== 'dead').sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
    const to = (x: number, z: number, k = 1) => {
      // (The camera looks where they're going, so forward is toward it.)
      i.camYaw = Math.atan2(-(x - p.x), -(z - p.z));
      i.moveY = k;
    };
    const near = STAFFS[staff].kind === 'staff' ? 11 : 2.6;
    const fight = () => {
      if (!foe) return;
      if (sim.lock === null && s.id !== 'lock') setLock(sim, foe.uid);
      const d = Math.hypot(foe.x - p.x, foe.z - p.z);
      to(foe.x, foe.z, d > near ? 1 : 0);
      i.cast = d < near + 6;
    };
    if (s.id === 'walk' && e.mark) to(e.mark.x, e.mark.z);
    else if (s.id === 'strike') fight();
    else if (s.id === 'heavy') i.heavy = e.t % 1.6 < 1.2;
    else if (s.id === 'dash') i.blink = e.t % 0.5 < DT;
    else if (s.id === 'air') {
      if (foe) to(foe.x, foe.z, 0);
      i.jump = e.t % 1.5 < DT;
      i.cast = e.t % 1.5 > 0.25 && e.t % 1.5 < 0.5;
    } else if (s.id === 'lock') {
      const all = sim.units.filter((u) => u.team === 1);
      if (e.t % 0.5 < DT) setLock(sim, all[Math.floor(e.t / 0.5) % all.length].uid);
    } else if (s.id === 'spell') i.spells[0] = true;
    else if (s.id === 'special') i.special = true;
    else if (s.id === 'trial') fight();
    else if (s.id === 'duel') {
      fight();
      const m = e.rook.rook!;
      if (skill > 0) {
        if (m.move === 'lunge' && m.t > TELL.lunge - 0.25) Object.assign(i, { blink: true, blinkX: 1, blinkY: 0 });
        if (m.move === 'bolts' || m.bolts.length) i.moveX = 1;
        if (m.move === 'leap') {
          i.cast = false;
          to(p.x * 2 - m.gx + 0.01, p.z * 2 - m.gz);
        }
        if (m.move === 'guard') i.cast = !(i.heavy = m.t < 0.9);
        if (p.surge >= 1) i.special = true;
        i.spells[0] = true;
      }
    }
    for (const ev of step(sim, i, stats, loadout, DT)) if (ev.type === 'finished') finished = true;
    sim.pops = [];
    // (A special move may go where it likes, so long as it brings everyone back.)
    if (!sim.cut) farthest = Math.max(farthest, Math.hypot(p.x, p.z), Math.hypot(e.rook.x, e.rook.z));
  }
  return { sim, e, times, finished, falls: e.falls, farthest };
}
const round = (t: Record<string, number>) => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, Math.round(v)]));

describe('the License exam', () => {
  it('can be done from start to finish with the controls it teaches', () => {
    const { finished, times, farthest, falls } = sit(newGame(1, 'A', 'fire').hero.loadout.staff, 1);
    if (process.env.EXAM_LOG) console.log(round(times), falls);
    expect(finished).toBe(true);
    expect(Object.keys(times)).toEqual(STAGES.map((s) => s.id));
    expect(farthest).toBeLessThan(EXAM_RING + 0.5);
  });

  it('can be won with any weapon, in a fair time', () => {
    const seen: string[] = [];
    const kinds = new Set<string>();
    for (const w of Object.values(STAFFS)) {
      if (kinds.has(w.kind)) continue;
      kinds.add(w.kind);
      const r = sit(w.id, 1, 3);
      seen.push(`${w.kind}: ${r.finished ? 'passed' : `stuck at ${stageOf(r.e).id}`} · duel ${Math.round(r.times.duel ?? 0)}s · trial ${Math.round(r.times.trial ?? 0)}s · fell ${r.falls}`);
      expect([w.kind, r.finished]).toEqual([w.kind, true]);
      expect(r.farthest).toBeLessThan(EXAM_RING + 0.5);
    }
    if (process.env.EXAM_LOG) console.log(seen.join('\n'));
  });

  it('keeps everyone in the ring, whichever special move is used', () => {
    const out: string[] = [];
    for (const w of Object.values(STAFFS)) {
      const r = sit(w.id, 1, 1);
      if (!r.finished || r.farthest > EXAM_RING + 0.5) out.push(`${w.id}: ${r.finished ? `out to ${r.farthest.toFixed(1)}` : 'stuck'}`);
    }
    expect(out).toEqual([]);
  });

  it('lets someone who never dodges through in the end', () => {
    const r = sit(newGame(1, 'A', 'fire').hero.loadout.staff, 0, 5);
    if (process.env.EXAM_LOG) console.log('no dodging', round(r.times), r.falls);
    expect(r.finished).toBe(true);
    expect(r.falls).toBeGreaterThan(0);
  });

  it('says what to do, and what is happening', () => {
    const sim: Sim = makeExamSim(1, battleStats(newGame(1, 'A', 'fire').hero));
    step(sim, makeInput(), battleStats(newGame(1, 'A', 'fire').hero), newGame(1, 'A', 'fire').hero.loadout, DT);
    const v = examView(sim.battle!.exam!);
    expect(v.who).toBe('Grandmaster Venn');
    expect(v.parts).toBe(10);
  });

  it('gives Perrin a dummy of their own to practise on, and nothing to swing at before', () => {
    const state = newGame(1, 'A', 'fire');
    const stats = battleStats(state.hero);
    const sim = makeExamSim(1, stats);
    const e = sim.battle!.exam!;
    const i = makeInput();
    let blows = e.rook.blows;
    let landed = 0;
    for (let t = 0; t < 30; t += DT) {
      hurry(e);
      if (e.mark) Object.assign(sim.player, e.mark);
      step(sim, i, stats, state.hero.loadout, DT);
      const theirs = sim.units.find((u) => u.home && Math.hypot(u.x - e.rook.x, u.z - e.rook.z) < 3.5);
      if (e.rook.blows > blows) expect(theirs).toBeDefined();
      blows = e.rook.blows;
      if (theirs && theirs.flash > 0) landed++;
    }
    expect(stageOf(e).id).toBe('strike');
    expect(landed).toBeGreaterThan(20);
    // (Theirs, not yours: it doesn't do your lesson for you.)
    expect(e.count).toBe(0);
  });

  it('waits for Next before moving on, even once the task is done', () => {
    const state = newGame(1, 'A', 'fire');
    const stats = battleStats(state.hero);
    const sim = makeExamSim(1, stats);
    const e = sim.battle!.exam!;
    const i = makeInput();
    const wait = (secs: number) => {
      for (let t = 0; t < secs; t += DT) step(sim, i, stats, state.hero.loadout, DT);
    };
    const next = () => {
      wait(0.1);
      hurry(e);
      wait(0.1);
    };
    wait(60);
    expect(examView(e)).toMatchObject({ text: STAGES[0].say[0][1], waits: true });
    next();
    expect(examView(e).text).toBe(STAGES[0].say[1][1]);
    next();
    next();
    // The walk, done with nothing read: it's ticked off, and what Venn said is still up.
    expect(stageOf(e).id).toBe('walk');
    for (let n = 0; n < 3; n++) {
      Object.assign(sim.player, e.mark);
      wait(0.2);
    }
    wait(30);
    expect(examView(e)).toMatchObject({ done: true, waits: true, text: STAGES[1].say[0][1] });
    next();
    expect(stageOf(e).id).toBe('strike');
    // One after another, there's never a moment with nobody talking in between.
    expect(examView(e)).toMatchObject({ waits: true, text: STAGES[2].say[0][1] });
  });

  it('holds you still while somebody is talking to you, and not after', () => {
    const r = new WorldRuntime({ kind: 'exam', seed: 1 }, newGame(1, 'Aria', 'fire'), () => {}, () => {});
    const e = r.sim.battle!.exam!;
    const p = r.sim.player;
    const push = () => {
      const at = { x: p.x, z: p.z };
      for (let t = 0; t < 0.5; t += 1 / 60) {
        r.input.moveY = 1;
        r.input.cast = true;
        r.frame(1 / 60);
      }
      return Math.hypot(p.x - at.x, p.z - at.z);
    };
    for (let n = 0; n < 4; n++) {
      expect(r.hud().exam!.waits).toBe(true);
      expect(push()).toBeLessThan(0.01);
      r.hurryExam();
      r.frame(1 / 60);
    }
    expect(stageOf(e).id).toBe('walk');
    expect(r.hud().exam!.waits).toBe(false);
    expect(push()).toBeGreaterThan(1);
  });

  it('starts everyone new without a license, and lets nobody work without one', () => {
    const state = newGame(1, 'A', 'fire');
    expect(CONTRACTS).not.toContain(EXAM);
    expect(contractLock(state.hero, CONTRACTS[0])).toMatch(/License/);
    const after = reduce(state, { type: 'licensed', passed: true });
    expect(after.hero.gold).toBe(state.hero.gold + STIPEND.gold - STIPEND.tithe);
    expect(contractLock(after.hero, CONTRACTS[0])).toBeNull();
    // (Practice pays nothing; and a mage from before there was an exam has always had one.)
    expect(reduce(after, { type: 'licensed', passed: true })).toBe(after);
    const { licensed: _, ...old } = state.hero;
    expect(contractLock(old, CONTRACTS[0])).toBeNull();
    expect(Object.keys(SPELLS).length).toBeGreaterThan(0);
  });
});
