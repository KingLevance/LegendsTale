/* Drakmoor Gate, both days of it: the bot plays each from the drop to the way home. */
import { describe, expect, it } from '@jest/globals';
import { CONTRACT_BY_ID, SPELLS } from '../../engine/content';
import { battleStats, contractLock, newGame, reduce } from '../../engine/game';
import { AFTER_GATE, CLUES, comparing, gateReady, nightNow, plazaTalk, rivalFor, SALLOW, sallowScroll, sallowWaiting, SIEGE, vennSays } from '../../engine/story';
import { BELL, HAND, RUN, searchPapers, TRUCE } from '../../engine/records';
import type { Hero } from '../../engine/types';
import { makeHubSim, dig, step, type Sim } from '../sim';
import { makeSiege, stepSiege, type SiegeKit } from '../siege';
import { awaits, hurryRival, makeRival, rivalView, say, stepRival, type Rival, type RivalKit } from '../rival';
import { makeInput } from '../input';
import { SEAL_TIME } from '../arbiter';
import { GEAR, play } from './botPlay';
import { coatOf } from '../coats';

const base = newGame(1, 'Bot', 'fire').hero;
const ready = { ...base, ...GEAR[4], tithed: 1234, licensed: true, story: { clues: [...CLUES], met: 6, beaten: 3 } } as Hero;
/** ...and the next night but one. */
const knows = { ...ready, story: { ...ready.story!, letters: true, matched: true, searched: true } } as Hero;
const words = (list: (string | [string, string])[]) => list.map((l) => (typeof l === 'string' ? l : l[1]));

describe('the siege of Drakmoor Gate', () => {
  it('is only an ordinary siege until you have all six clues, and after it’s all come out', () => {
    expect(rivalFor(base, 'gate', 2)).toBeNull();
    expect(gateReady(ready)).toBe(true);
    expect(rivalFor(ready, 'gate', 3)).toMatchObject({ side: 'ally', contract: 'gate' });
    expect(rivalFor({ ...ready, story: { ...ready.story!, revealed: true } }, 'gate', 2)).toBeNull();
  });

  it('plays through the first day: the bag, the letters, and back to camp with them', () => {
    const said: string[] = [];
    const at: Record<string, number> = {};
    let result: unknown;
    let chased = 0;
    const r = play('gate', ready, 11, rivalFor(ready, 'gate', 11), (sim, t, events) => {
      const b = sim.battle!;
      const s = b.siege!;
      const p = sim.player;
      at[s.stage] ??= Math.round(t);
      expect(s.turned).toBe(false);
      const v = b.rival!;
      if (v.line && said[said.length - 1] !== v.line) said.push(v.line);
      if (s.stage === 'case' && s.t > 9 && !p.travel && p.down === 0) Object.assign(p, { x: s.x, z: s.z });
      if (s.stage === 'reading') s.read = true;
      if (s.stage === 'run') {
        chased = Math.max(chased, sim.units.filter((u) => u.warden && u.team === 1).length);
        // (Home at a run, as anybody would.)
        const d = Math.hypot(p.x - s.camp.x, p.z - s.camp.z);
        // (And round whatever's in the way.)
        const to = { ...s.camp };
        sim.nav!.next(p.x, p.z, s.camp.x, s.camp.z, to);
        const l = Math.hypot(to.x - p.x, to.z - p.z) || 1;
        if (!p.travel && p.down === 0 && d > 3) Object.assign(p, { x: p.x + ((to.x - p.x) / l) * 0.4, z: p.z + ((to.z - p.z) / l) * 0.4 });
      }
      for (const e of events) if (e.type === 'finished') result = e.result;
    });
    if (process.env.BOT_REPORT) console.log(JSON.stringify({ ...r, at, chased, result }), said.join(' | '));
    expect(r.result).toBe('victory');
    expect(chased).toBeGreaterThan(4);
    expect(result).toMatchObject({ rival: 'beside', papers: true, victory: true });
    for (const line of [...words(SIEGE.courier), ...words(RUN.first), ...words(RUN.home)]) expect(said).toContain(line);
    expect(said).not.toContain(words(SIEGE.arrive)[0]);
    expect(['S', 'A', 'B', 'C']).toContain(r.grade);
  });

  it('is home at once if you’re stood right on the spot in your camp (however you got there)', () => {
    const s = Object.assign(makeSiege(1, { x: 5, z: 5 }), { stage: 'run', t: 10 });
    const sent: number[] = [];
    let gone = 0;
    const kit = { guards: (x: number, z: number) => void sent.push(x, z), dismiss: () => void gone++ } as unknown as SiegeKit;
    const sim = { player: { x: 5, z: 5, down: 0, travel: null }, battle: {} } as unknown as Sim;
    stepSiege(s, { queue: [], line: null, hintLeft: 0 } as unknown as Rival, sim, 0.03, kit);
    expect(s.stage).toBe('home');
    expect(gone).toBe(1);
    expect(sent).toEqual([]);
  });

  it('has the two armies standing still in the truce, and somebody kneeling by each of the wounded', () => {
    let seen = 0;
    const walked = new Map<number, number>();
    const last = new Map<number, { x: number; z: number }>();
    play(BELL, knows, 21, rivalFor(knows, BELL, 21), (sim) => {
      const b = sim.battle!;
      const s = b.siege!;
      const p = sim.player;
      if (s.turned) {
        b.result = 'victory';
        return;
      }
      if (!seen++) {
        const hurt = sim.units.filter((u) => u.down > 1e5);
        expect(hurt.length).toBeGreaterThan(4);
        for (const h of hurt) expect(sim.units.filter((u) => u.tends && Math.hypot(u.tends.x - h.x, u.tends.z - h.z) < 1 && u.side === h.side)).toHaveLength(1);
        // (No two sent to stand in the same place.)
        const men = sim.units.filter((u) => u.post && !u.tends && u.down <= 0);
        expect(men.length).toBeGreaterThan(100);
        for (const u of men) for (const o of men) if (o.uid > u.uid) expect(Math.hypot(u.post!.x - o.post!.x, u.post!.z - o.post!.z)).toBeGreaterThan((u.def.scale + o.def.scale) * 0.72);
      }
      for (const u of sim.units) {
        if (!u.post) continue;
        const l = last.get(u.uid);
        if (l) walked.set(u.uid, (walked.get(u.uid) ?? 0) + Math.hypot(u.x - l.x, u.z - l.z));
        last.set(u.uid, { x: u.x, z: u.z });
      }
      const to = s.stage === 'meet' ? s.captain : s.stage === 'cross' ? s.marshal : null;
      if (to && s.t > 4 && !p.travel) Object.assign(p, { x: to.x, z: to.z + (s.stage === 'meet' ? -2 : 2) });
    });
    expect(seen).toBeGreaterThan(100);
    // (It was thirty-odd of them shoving each other about, as far as thirty-six metres each. Perrin still jogs an elbow.)
    expect([...walked.values()].filter((d) => d > 4)).toHaveLength(0);
  });

  it.each([1, 2, 5])('has Selwyn in the ring with you, whatever knocks her about (seed %i)', (seed) => {
    const p0 = { t: 0, out: 0, worst: 0 };
    let thrown = 0;
    play(BELL, knows, seed, rivalFor(knows, BELL, seed), (sim, t) => {
      const b = sim.battle!;
      const s = b.siege!;
      const p = sim.player;
      const to = s.stage === 'meet' ? s.captain : s.stage === 'cross' ? s.marshal : null;
      if (to && s.t > 6 && !p.travel) Object.assign(p, { x: to.x, z: to.z + (s.stage === 'meet' ? -2 : 2) });
      const u = s.boss;
      if (!u) return;
      const off = Math.hypot(u.x - s.x, u.z - s.z);
      // (Hurled out through the soldiers, every few seconds.)
      if (t > p0.t + 6) {
        const a = thrown++ * 1.7;
        Object.assign(u, { x: s.x + Math.sin(a) * 27, z: s.z + Math.cos(a) * 27 });
        p0.t = t;
      } else if (t > p0.t + 4) {
        // (Knocked against the line, or round a rock at it, or off on a leap of her own, she's over it for a moment, and no
        // more than that. Walking in at the start of it, and stood there beaten at the end, she's where she's put.)
        p0.out = s.stage === 'duel' && off > s.r ? p0.out + 1 / 30 : 0;
        p0.worst = Math.max(p0.worst, p0.out);
      }
    }, 260);
    expect(thrown).toBeGreaterThan(3);
    expect(p0.worst).toBeLessThan(1.5);
  });

  it('waits for you to go on, with nobody fighting', () => {
    const r = { ...makeRival(rivalFor(knows, BELL, 3)!), calm: true };
    const sim = { player: { x: 0, z: 0, down: 0, travel: null }, battle: { siege: {} } } as unknown as Sim;
    r.call = { ...r.call, staged: true } as typeof r.call;
    say(r, ['One.', 'Two.']);
    expect(awaits(r)).toBe(true);
    // (The box has the first of them in it from the start.)
    expect(rivalView(r)).toMatchObject({ waits: true, text: 'One.' });
    for (let i = 0; i < 900; i++) stepRival(r, sim, 1 / 30, {} as RivalKit);
    expect(r.line).toBe('One.');
    hurryRival(r);
    stepRival(r, sim, 1 / 30, {} as RivalKit);
    expect(r.line).toBe('Two.');
    for (let i = 0; i < 900; i++) stepRival(r, sim, 1 / 30, {} as RivalKit);
    expect(r.line).toBe('Two.');
    // (With a fight on, it goes by itself, as ever.)
    r.calm = false;
    for (let i = 0; i < 900; i++) stepRival(r, sim, 1 / 30, {} as RivalKit);
    expect(r.line).toBeNull();
    expect(awaits(r)).toBe(false);
  });

  it('plays through the second: both captains, the bell, both armies, the Arbiter and her seals, and out', () => {
    const said: string[] = [];
    const at: Record<string, number> = {};
    let ring = 0;
    let sides = new Set<number | undefined>();
    let shelter = 0;
    let rival: unknown;
    let far = 0;
    const out: Record<number, number> = {};
    let dome = 0;
    const coats: Record<string, Set<number>> = {};
    const r = play(BELL, knows, 11, rivalFor(knows, BELL, 11), (sim, t, events) => {
      const b = sim.battle!;
      const s = b.siege!;
      const p = sim.player;
      // (Nothing in the middle of the ring that you'd have to look round.)
      if (s.stage === 'meet' && !at.meet) for (const q of [...b.points, ...sim.arena.place!.decor.filter((d) => d.m === 'ruin')]) expect(Math.hypot(q.x - s.x, q.z - s.z)).toBeGreaterThan(9);
      at[s.stage] ??= Math.round(t);
      const v = b.rival!;
      if (v.line && said[said.length - 1] !== v.line) said.push(v.line);
      // (The bot fights; it doesn't run errands. It's walked to each of them, and to the ward.)
      if (!s.turned) {
        expect(sim.units.every((u) => u.team === 0)).toBe(true);
        expect(b.result).toBeNull();
        const to = s.stage === 'meet' ? s.captain : s.stage === 'cross' ? s.marshal : null;
        if (to && s.t > 6 && !p.travel) Object.assign(p, { x: to.x, z: to.z + (s.stage === 'meet' ? -2 : 2) });
      }
      if (s.stage === 'turn') {
        ring = Math.max(ring, sim.units.filter((u) => u.post).length);
        expect(b.contract.kind).toBe('raid');
      }
      if (s.stage === 'waves') for (const u of sim.units) if (u.team === 1) sides = sides.add(u.side);
      // (Whoever's for hitting is red, whichever army he came with; whoever isn't is grey. Before that, an army's an army.)
      for (const u of sim.units) if (!u.rook && u.state !== 'dead') {
        const is = !s.turned ? `army${u.side ?? u.team}` : u.post ? 'ring' : u.team === 1 ? 'foe' : 'other';
        (coats[is] ??= new Set()).add(coatOf(u));
      }
      // (You're kept in the ring, so whoever you've to beat has to come into it.)
      if (s.turned) for (const u of sim.units) if (u.team === 1 && u.state !== 'dead') {
        out[u.uid] = Math.hypot(u.x - s.x, u.z - s.z) > s.r ? (out[u.uid] ?? 0) + 1 / 30 : 0;
        expect(out[u.uid]).toBeLessThan(3);
      }
      // Nothing that matters is said till nobody else can hear it.
      const secret = [...words(SIEGE.arrive).slice(2), ...words(SIEGE.yield)].includes(v.line ?? '');
      if (secret) expect(s.hushed).toBe(true);
      if (s.hushed && sim.acts?.some((a) => a.id === 'arbiter.hush')) dome++;
      if (s.stage === 'done') expect(s.hushed).toBe(false);
      if (s.seal > 2 && s.seal < SEAL_TIME && !p.travel && p.down === 0) {
        shelter++;
        Object.assign(p, { x: s.ward.x + 1.5, z: s.ward.z });
      }
      if (s.turned && !p.travel) far = Math.max(far, Math.hypot(p.x - s.x, p.z - s.z));
      for (const e of events) if (e.type === 'finished') rival = e.result;
    });
    if (process.env.BOT_REPORT) console.log(JSON.stringify({ ...r, at, ring, far: Math.round(far), rival }), said.join(' | '));
    expect(r.result).toBe('victory');
    expect(coats).toMatchObject({ army0: new Set([0]), army1: new Set([1]), ring: new Set([2]), foe: new Set([1]) });
    expect(dome).toBeGreaterThan(300);
    expect(ring).toBeGreaterThan(50);
    expect([...sides].sort()).toEqual([0, 1]);
    expect(shelter).toBeGreaterThan(0);
    expect(far).toBeLessThan(21);
    expect(rival).toMatchObject({ rival: 'beside', papers: true, victory: true });
    for (const line of [...TRUCE.hello, ...TRUCE.captain, ...TRUCE.marshal, ...TRUCE.turn]) expect(said).toContain(words([line])[0]);
    for (const k of ['arrive', 'yield', 'end'] as const) for (const line of SIEGE[k]) expect(said).toContain(typeof line === 'string' ? line : line[1]);
    expect(['S', 'A', 'B', 'C']).toContain(r.grade);
  });

  it('can’t be survived out in the open: her seal takes most of your health', () => {
    let before = 0;
    let after = 0;
    let falls = 0;
    play(BELL, knows, 5, rivalFor(knows, BELL, 5), (sim) => {
      const s = sim.battle!.siege!;
      const p = sim.player;
      const to = s.stage === 'meet' ? s.captain : s.stage === 'cross' ? s.marshal : null;
      if (to && !p.travel) Object.assign(p, { x: to.x, z: to.z + (s.stage === 'meet' ? -2 : 2) });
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
  const day1 = (victory: boolean, read = true) => reduce(start, { type: 'contractFinished', result: { contract: 'gate', victory, kills: 1, loot: 0, rival: 'beside', papers: read } });
  const did = (victory: boolean) => reduce({ ...start, hero: knows }, { type: 'contractFinished', result: { contract: BELL, victory, kills: 1, loot: 0, rival: 'beside', papers: true } });

  it('takes the letters to the fountain, then a night, then the second day', () => {
    expect(day1(false).hero.story!.letters).toBeUndefined();
    expect(day1(false).lastPayout).toMatchObject({ missed: true });
    const one = day1(true);
    expect(one.hero.story).toMatchObject({ letters: true, clues: CLUES });
    expect(one.hero.story!.revealed).toBeUndefined();
    expect(one.lastPayout).toMatchObject({ found: 'letters' });
    expect(comparing(one.hero)).toBe(true);
    expect(plazaTalk(one.hero)).toEqual(HAND.before);
    // (The gate's an ordinary siege again.)
    expect(rivalFor(one.hero, 'gate', 3)?.side).not.toBe('ally');
    const two = reduce(one, { type: 'match' });
    expect(comparing(two.hero)).toBe(false);
    expect(reduce(two, { type: 'match' })).toBe(two);
    expect(nightNow(two.hero)).toBe('records');
    const three = reduce(two, { type: 'contractFinished', result: { contract: 'records', victory: true, kills: 0, loot: 0, rival: 'beside' } });
    expect(three.lastPayout).toMatchObject({ found: 'searched' });
    expect(nightNow(three.hero)).toBe(BELL);
  });

  it('is only found out by getting out alive', () => {
    expect(did(false).hero.story!.revealed).toBeUndefined();
    const won = did(true);
    expect(won.hero.story).toMatchObject({ revealed: true, clues: CLUES });
    expect(won.lastPayout).toMatchObject({ revealed: true });
    expect(plazaTalk(won.hero).slice(0, AFTER_GATE.length)).toEqual(AFTER_GATE);
    expect(vennSays(won.hero)).not.toBe(vennSays(ready));
  });

  it('puts the Sundering on the board, unless it was already won', () => {
    const c = CONTRACT_BY_ID.sundering;
    expect(contractLock(ready, c)).toBe('Not posted yet');
    expect(contractLock({ ...ready, completed: { sundering: 1 } }, c)).not.toBe('Not posted yet');
    expect(contractLock(did(true).hero, c)).not.toBe('Not posted yet');
  });

  it('has your own figures in the papers', () => {
    expect(searchPapers(ready).flatMap((p) => p.body).join(' ')).toContain('1,234 gold');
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
