/* The King's Stair: who's on it, what it gives you, and going up it. */
import { describe, expect, it } from '@jest/globals';
import { RIME, BOONS, type BoonId, dealt, offerOf, owedAt, payFor, PICKS, ROUNDS, castOn, lapOf, LEFT_OUT, startFrom, STAIR, stepAt, STEPS, SUMMIT, TOP_GOLD, upAgain } from '../../engine/climb';
import { STAIRS } from '../../engine/content';
import { boardTabs } from '../../engine/board';
import { battleStats, contractLock, newGame, reduce } from '../../engine/game';
import type { GameState, Hero } from '../../engine/types';
import { parOf, through } from '../../engine/levels';
import { boosted, hardAt, makeClimb, STAIR_R, wonSteps } from '../climb';
import { wayOf } from '../guide';
import { type Hunt, strikeHunt } from '../hunt';
import { makeInput } from '../input';
import { damageObstacle, deploy, makeBattleSim, type Sim, type SimEvent, step, type Unit } from '../sim';
import { climber, GEAR, goUp } from './botPlay';
import { HILL } from '../../engine/records';
import { pageOn, STAIR_PAGES } from '../../engine/stairpages';
import { FIRST_SIGHT } from '../firstsight';

const hero = (level = 30) => ({ ...newGame(1, 'Bot', 'fire').hero, ...GEAR[4], level, licensed: true, story: { clues: [], met: 0, beaten: 0, revealed: true, settled: true, choice: 'overthrow', ending: 'finish', cellar: 'open' } }) as unknown as Hero;
const up = (from = 1, h = hero()) => {
  const stats = battleStats(h);
  const sim = makeBattleSim(STAIR, 5, stats, null, null, from);
  sim.player.travel = null;
  const go = (sec: number, each?: (sim: Sim) => void) => {
    for (let t = 0; t < sec; t += 1 / 30) {
      step(sim, makeInput(), stats, h.loadout, 1 / 30);
      each?.(sim);
    }
  };
  return { sim, stats, go, c: sim.battle!.climb! };
};
const down = (sim: Sim) => {
  for (const u of sim.units) Object.assign(u, { hp: 0, state: 'dead' });
};

describe('the King’s Stair', () => {
  it('isn’t there till it’s all over, and then it’s the first thing on the board', () => {
    const before = { ...hero(), story: undefined } as Hero;
    expect(contractLock(before, STAIRS)).toBeTruthy();
    expect(boardTabs(before)).not.toContain('stair');
    expect(contractLock(hero(), STAIRS)).toBeNull();
    expect(boardTabs(hero())).toContain('stair');
  });

  it('goes on from where you left off, if the game was shut half way', () => {
    const run = { from: 1, to: 7, boons: ['heart', 'might'] as BoonId[], lives: 2, hp: 0.5, swaps: 1, kills: 9, loot: 0 };
    const stats = battleStats(hero());
    const sim = makeBattleSim(STAIR, 5, stats, null, null, 1, false, run);
    sim.player.travel = null;
    const go = (sec: number) => {
      for (let t = 0; t < sec; t += 1 / 30) step(sim, makeInput(), stats, hero().loadout, 1 / 30);
    };
    const c = sim.battle!.climb!;
    go(0.2);
    expect([c.stage, c.at, c.from, c.offer.length, sim.player.lives, sim.battle!.kills]).toEqual(['choose', 7, 1, 3, 2, 9]);
    expect(sim.player.hp / sim.worn!.maxHp).toBeCloseTo(0.5, 1);
    c.picked = 'heart';
    go(6);
    expect([c.at, c.stage, sim.battle!.hunt!.who!.def.name]).toEqual([8, 'fight', stepAt(8).name]);
    expect(c.boons).toEqual(['heart', 'might', 'heart']);
    // (Up again from one that kept: nothing's been won yet, this time.)
    const more = makeBattleSim(STAIR, 5, stats, null, null, 1, false, upAgain({ ...run, lives: 0 })).battle!.climb!;
    expect([more.from, more.at, wonSteps(more)]).toEqual([8, 7, 7]);
  });

  it('writes the run down as each step is won, keeps every fifth, and pays for it once', () => {
    const win = (s: GameState, from: number, to: number) => {
      for (let n = from; n <= to; n++) s = reduce(s, { type: 'stepWon', step: n, run: { from, to: n, boons: dealt(n - 1), lives: 3, hp: 1, swaps: 0, kills: 0, loot: 0 } });
      return s;
    };
    const s0: GameState = { ...newGame(1, 'Bot', 'fire'), hero: hero() };
    const seven = win(s0, 1, 7);
    expect([seven.hero.run!.to, seven.hero.rest!.to]).toEqual([7, 5]);
    expect(seven.hero.gold).toBe(win({ ...s0, hero: { ...s0.hero, run: undefined } }, 1, 7).hero.gold);
    const fell = reduce(seven, { type: 'contractFinished', result: { contract: STAIR, victory: false, kills: 0, loot: 0, climb: { from: 1, to: 7 } } });
    expect([fell.hero.run, fell.hero.rest!.to]).toEqual([undefined, 5]);
    expect(fell.lastPayout!.gold).toBe(payFor(1, 7).gold);
    // (Left unfinished for another: paid for when that one's under way, and not again.)
    const other = win(seven, 1, 1);
    expect([other.hero.run!.to, other.hero.rest!.to]).toEqual([1, 5]);
    expect(other.hero.gold - seven.hero.gold).toBe(payFor(1, 7).gold);
    // (And beaten before winning any of another, it's still there.)
    const lost = reduce(seven, { type: 'contractFinished', result: { contract: STAIR, victory: false, kills: 0, loot: 0, climb: { from: 6, to: 5 } } });
    expect(lost.hero.run!.to).toBe(7);
  });

  it('holds still while you pick, gives you what you picked, and takes you up', () => {
    const { sim, stats, go, c } = up();
    go(2);
    expect(c.stage).toBe('fight');
    expect(sim.units.filter((u) => u.team === 0)).toEqual([]);
    const who = sim.battle!.hunt!.who!;
    expect(who.def.name).toBe(stepAt(1).name);
    expect(Math.hypot(who.x - sim.player.x, who.z - sim.player.z)).toBeGreaterThan(12);
    expect(wayOf(sim, null)).toBeNull();
    // (Something gets knocked down, too.)
    const o = sim.arena.obstacles.find((q) => q.maxHp)!;
    damageObstacle(sim, o, 1e6, o.x + 5, o.z);
    expect(o.broken).toBe(true);
    down(sim);
    // (Said once, as it's won: that's what whatever's on the step is given by.)
    const said: SimEvent[] = [];
    for (let t = 0; t < 12; t += 1 / 30) said.push(...step(sim, makeInput(), stats, hero().loadout, 1 / 30));
    expect(said.filter((e) => e.type === 'stepWon')).toEqual([{ type: 'stepWon', step: 1, run: { from: 1, to: 1, boons: [], lives: sim.player.lives, hp: 1, swaps: 0, kills: expect.any(Number), loot: 0 } }]);
    expect(c.stage).toBe('choose');
    expect(new Set(c.offer).size).toBe(3);
    const t = sim.time;
    go(1);
    expect([sim.time, sim.battle!.result]).toEqual([t, null]);
    c.offer = ['heart', 'might', 'feet'];
    c.picked = 'heart';
    sim.player.hp = 10;
    go(1);
    expect(c.stage).toBe('rise');
    expect(sim.worn!.maxHp).toBe(Math.round(stats.maxHp * 1.15));
    expect(sim.player.hp).toBeGreaterThan(stats.maxHp * 0.3);
    expect(o).toMatchObject({ broken: false, hp: o.maxHp });
    go(5);
    expect([c.at, c.stage, sim.battle!.hunt!.who!.def.name]).toEqual([2, 'fight', stepAt(2).name]);
  });

  it('gives each thing it says it does', () => {
    const own = battleStats(hero());
    const with1 = (id: BoonId) => boosted({ ...makeClimb(1), boons: [id] }, own);
    expect(with1('might').power / own.power).toBeCloseTo(1.12);
    expect(with1('spring').manaRegen / own.manaRegen).toBeCloseTo(1.3);
    expect(with1('haste').rate).toBeLessThan(own.rate);
    expect(with1('feet').dashes).toBe(own.dashes + 1);
    expect(with1('swift').dashBack).toBeLessThan(own.dashBack);
    expect(with1('fury').surge).toBeGreaterThan(own.surge);
    expect(with1('thirst').leech).toBeCloseTo((own.leech ?? 0) + 0.02);
    // (Never more of one than there's any use in, and never a life for whoever's got them all.)
    const all = (Object.keys(BOONS) as BoonId[]).flatMap((id) => Array(Math.min(12, BOONS[id].most)).fill(id) as BoonId[]);
    for (let k = 0; k < 60; k++) for (const id of offerOf(all, 3, Math.random)) expect(['might', 'heart']).toContain(id);
  });

  it('goes home when you say, or when you’ve fallen for the last time, and pays for what you won', () => {
    const a = up();
    a.c.stage = 'choose';
    a.c.at = 3;
    a.c.picked = 'leave';
    a.go(4);
    expect(a.sim.battle!.result).toBe('victory');
    const b = up();
    b.go(2);
    b.c.at = 4;
    b.c.quit = true;
    b.go(0.2);
    expect(b.sim.battle!.result).toBe('defeat');

    const state = { ...newGame(1, 'Bot', 'fire'), hero: { ...hero(), gold: 0 } } as GameState;
    const over = (s: GameState, from: number, to: number, victory = false) => reduce(s, { type: 'contractFinished', result: { contract: STAIR, victory, kills: 0, loot: 0, climb: { from, to } } });
    const one = over(state, 1, 3);
    expect(one.hero.stair).toBe(3);
    expect(one.hero.gold).toBe(payFor(1, 3).gold);
    expect(one.lastPayout).toMatchObject({ newBest: true, climb: { best: 3 } });
    const two = over(one, 1, 1, true);
    expect([two.hero.stair, two.lastPayout!.newBest]).toEqual([3, false]);
    const top = over(two, 1, 10);
    expect(top.hero.gold - two.hero.gold).toBe(payFor(1, 10).gold + TOP_GOLD);
    expect(over(top, 1, 11).lastPayout!.climb!.topped).toBeFalsy();
    // (Nothing won: nothing paid.)
    expect(over(state, 1, 0).hero.gold).toBe(0);
  });

  it('lets you start from where you’ve got to, with something to make up for it', () => {
    expect([0, 4, 5, 9, 10, 23].map(startFrom)).toEqual([1, 1, 6, 6, 11, 21]);
    const { go, c } = up(6);
    for (let k = owedAt(6); k > 0; k--) {
      go(1);
      expect([c.stage, c.owed, c.at]).toEqual(['choose', k, 6]);
      c.picked = c.offer[0];
    }
    go(2);
    expect([c.stage, c.at, c.boons.length]).toEqual(['fight', 6, 3]);
  });

  it('is shown to you the first time, and then there’s a page of his to read before anybody comes', () => {
    const { sim, go, c } = up();
    c.read = 0;
    go(0.2);
    expect(sim.cut?.id).toBe(FIRST_SIGHT);
    go(12);
    expect([sim.cut, c.page, c.stage, sim.units.length]).toEqual([null, 0, 'come', 0]);
    // (And it waits till that's read.)
    const at = sim.time;
    go(3);
    expect(sim.time).toBe(at);
    Object.assign(c, { read: 1, page: null });
    go(4);
    expect([c.page, c.stage, sim.battle!.hunt?.who?.def.name]).toEqual([null, 'fight', STEPS[0].name]);
  });

  it('has you there already the first time, and coming in out of the sky after that', () => {
    const h = hero();
    const stats = battleStats(h);
    const arrive = (read: number) => {
      const sim = makeBattleSim(STAIR, 5, stats, null, null, 1);
      sim.battle!.climb!.read = read;
      deploy(sim, stats, h.loadout, ['sky'], makeInput());
      step(sim, makeInput(), stats, h.loadout, 1 / 30);
      return [sim.player.travel?.kind ?? null, sim.cut?.id ?? null, sim.player.y - sim.arena.heightAt(sim.player.x, sim.player.z) < 0.1];
    };
    expect(arrive(0)).toEqual([null, FIRST_SIGHT, true]);
    expect(arrive(1)).toEqual(['drop', null, false]);
  });

  it('gives whoever’s been up already his pages one to a step, and not the same one twice', () => {
    const { sim, go, c } = up(41);
    Object.assign(c, { read: 1, owed: 0 });
    go(0.2);
    expect([sim.cut, c.page]).toEqual([null, 1]);
    Object.assign(c, { read: 2, page: null });
    go(4);
    expect([c.page, c.stage]).toEqual([null, 'fight']);
    expect([pageOn(1, 0), pageOn(20, 1), pageOn(21, 1), pageOn(99, 5), pageOn(100, 5), pageOn(140, 6)]).toEqual([0, null, 1, null, 5, null]);
    const s = { hero: hero() } as GameState;
    const read = reduce(s, { type: 'pageRead', n: 2 });
    expect([read.hero.pages, reduce(read, { type: 'pageRead', n: 1 }).hero.pages]).toEqual([2, 2]);
  });

  it('has them signed by the kings on the hill, in the order they came', () => {
    const tombs = HILL.uphold.stones.map((s) => /King (\w+)/.exec(s[0][1])![1]);
    const names = STAIR_PAGES.map((p) => p.sign.split(',')[0]);
    expect(names[0]).toBe('Aldwin');
    const order = names.slice(1).map((n) => tombs.indexOf(n));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(order).not.toContain(-1);
  });

  it('gets harder all the way up, and goes round again past the top', () => {
    for (let n = 2; n <= 140; n++) {
      // (But for what comes after the top, which is only the next one.)
      if (n !== SUMMIT + 1) expect(hardAt(n).blow).toBeGreaterThan(hardAt(n - 1).blow);
      if (n > STEPS.length && n !== SUMMIT + STEPS.length) expect(hardAt(n).hp).toBeGreaterThan(hardAt(n - STEPS.length).hp * (n > SUMMIT ? 1.1 : 1.15));
    }
    // (Quicker, too, and never so quick there's nothing to be done about it; and no one blow's the end of you, if you've
    // got what you'd have won by then.)
    for (const n of [10, 25, 50, 75, 100]) {
      const mage = battleStats(climber(n));
      const c = makeClimb(startFrom(n - 1), mage.climber);
      for (let i = 0; i < c.owed; i++) c.boons.push((['might', 'heart', 'haste'] as const)[i % 3]);
      const { harm, blow, quick, level } = hardAt(n);
      const full = boosted(c, mage).maxHp / through(level, mage.defense);
      expect([n, (0.13 * harm * parOf(level).health) / full < 0.75, blow / full < 0.4, quick > 0.3]).toEqual([n, true, true, true]);
    }
  });

  it('isn’t the same twice, ten times round', () => {
    const names = Array.from({ length: SUMMIT }, (_, i) => stepAt(i + 1).name);
    expect(new Set(names).size).toBe(SUMMIT);
    for (let n = STEPS.length + 1; n <= SUMMIT; n++) {
      const [was, now] = [castOn(lapOf(n))[(n - 1) % STEPS.length], stepAt(n)];
      expect(now.scale).toBeGreaterThan(was.scale);
      expect(now.scale).toBeLessThanOrEqual(3.6);
      // (Those he left out are only just being met, the second time round; and Rime, the sixth.)
      if (lapOf(n) > (was.from ?? 1) || now.you) expect(now.hello).not.toEqual(was.hello);
      // (Something besides their size: more of what they do, or somebody with them, or a guard to call.)
      expect([n, now.moves.length > was.moves.length || (now.with?.length ?? 0) > (was.with?.length ?? 0) || !!now.guards !== !!was.guards || !!was.with || now.name.includes('Friend')]).toEqual([n, true]);
      for (const w of now.with ?? []) expect(w.name).not.toBe('You');
    }
    expect(ROUNDS).toHaveLength(SUMMIT / STEPS.length);
    // (Nobody on the first ten talks as if they were the last of it, and nobody's only themselves "again".)
    expect(LEFT_OUT).toHaveLength(STEPS.length);
    // (Nobody but you is on more than one of the first twenty, and the nine he left out have a body each.)
    expect(new Set([...STEPS, ...LEFT_OUT].map((s) => s.name)).size).toBe(19);
    expect(new Set(LEFT_OUT.map((s) => s.model)).size).toBe(10);
    for (const s of [...STEPS, ...LEFT_OUT]) expect([s.name, ...s.hello, ...(s.half ?? []), ...(s.end ?? [])].join(' ')).not.toMatch(/one step left|last step|the top/);
    expect(names.filter((n) => / Again$/.test(n))).toEqual([]);
    expect([stepAt(100).name, stepAt(100).you, stepAt(100).guards?.name]).toEqual(['You at Last', true, 'Broken Crown']);
    // (His other choice comes right before you, once he's thought of her; says who she is the first time; and is seen as herself.)
    expect(Array.from({ length: SUMMIT }, (_, i) => i + 1).filter((n) => stepAt(n).person)).toEqual([59, 79, 99]);
    expect([stepAt(59).name, stepAt(59).hello, stepAt(60).you]).toEqual(['Speaker Rime', RIME.hello, true]);
    expect(new Set([59, 79, 99].map((n) => stepAt(n).hello.join())).size).toBe(3);
    // (And past that it just goes on.)
    expect(stepAt(131).name).toBe(stepAt(91).name);
  });

  it('gives whoever starts a long way up most of what they’re owed without asking', () => {
    expect([makeClimb(6), makeClimb(96)].map((c) => [c.owed, c.boons.length])).toEqual([[3, 0], [PICKS, owedAt(96) - PICKS]]);
    for (const n of [0, 5, 24, 60]) {
      const got = dealt(n);
      expect(got).toHaveLength(n);
      for (const id of Object.keys(BOONS) as BoonId[]) expect(got.filter((b) => b === id).length).toBeLessThanOrEqual(BOONS[id].most);
      expect(got).not.toContain('chance');
    }
  });

  it('lets whoever’s won it start with more, swap what they’re offered, and be offered four', () => {
    const { go, c, sim } = up(1, { ...hero(), gifts: Object.fromEntries([2, 12, 37, 94].map((n) => [n, 'x'])) } as Hero);
    expect([c.wide, c.swaps, c.owed, sim.player.lives]).toEqual([4, 1, 1, up().sim.player.lives + 1]);
    go(1);
    expect(c.offer).toHaveLength(4);
    c.picked = 'again';
    go(0.1);
    expect([c.stage, c.swaps, c.boons.length, c.offer.length]).toEqual(['choose', 0, 0, 4]);
    // (And there's no more where that came from.)
    const same = [...c.offer];
    c.picked = 'again';
    go(0.1);
    expect([c.offer, c.swaps]).toEqual([same, 0]);
    c.picked = c.offer[0];
    go(2);
    expect([c.stage, c.at, c.boons.length]).toEqual(['fight', 1, 1]);
  });

  it('can be got to the top of, by somebody who’s won everything on the way, and it’s a proper fight', () => {
    const all: string[] = [];
    const lengths: number[] = [];
    for (const from of [21, 41, 61, 81, 100]) {
      // (Three goes at each: one alone is ten seconds out either way, as luck has it.)
      // (And the top's a near thing, won about as often as not: so more goes at it, and some of them may go the other way.)
      const goes = (from === 100 ? [3, 11, 13, 17, 19, 23] : [3, 11, 13]).flatMap((seed) => {
        const { took, result } = goUp(from, 1, climber(from), seed);
        all.push(`${from}: ${took.map((t) => `${t.all}s, ${t.cost} healths, ${t.falls} falls`).join()} ${result ?? ''}`);
        return took.map((t) => t.all);
      });
      expect([from, goes.length >= (from === 100 ? 2 : 3)]).toEqual([from, true]);
      lengths.push(goes.reduce((a, b) => a + b, 0) / goes.length);
    }
    if (process.env.SEE) console.log(all.join('\n'));
    // (Longer all the way, near enough, but for what they're made of and which moves they've learnt, which can put one a fair way ahead of the next (one that
    // runs at you is in reach a lot more than one that jumps); and three minutes or so at the
    // top, special moves and all, not ten. And those who get their great spells off are at it longer than those who're stopped.)
    for (let i = 2; i < lengths.length; i++) expect(lengths[i]).toBeGreaterThan(lengths[i - 2] * 0.6);
    expect(lengths[4]).toBeGreaterThan(lengths[3]);
    expect(lengths[4]).toBeGreaterThan(110);
    expect(lengths[4]).toBeLessThan(260);
    // (Somebody who's come up without any of it doesn't get past them.)
    const bare = goUp(100, 1, { ...climber(1), level: 60 });
    expect([bare.took.length, bare.result]).toEqual([0, 'defeat']);
  }, 300000);

  it('has them wide open once you’ve dodged all of what they did, and doing two things at once further up', () => {
    // (Stood right up against them, too, where there's always another ordinary blow on its way.)
    const seen = [3, 60].map((from) => {
      const h = climber(from);
      const stats = battleStats(h);
      const sim = makeBattleSim(STAIR, 5, stats, null, null, from);
      const c = sim.battle!.climb!;
      sim.player.travel = null;
      const input = makeInput();
      const n = { open: 0, shut: 0, both: 0, moves: 0, told: false };
      let was = 'none';
      for (let t = 0; t < 60; t += 1 / 30) {
        if (c.stage === 'choose' && !c.picked) c.picked = c.offer[0];
        const q = sim.battle!.hunt;
        const p = sim.player;
        p.hp = 1e6;
        // (Up over all of it for the first half, and stood in it for the rest.)
        if (q && t < 30) Object.assign(p, { y: sim.arena.heightAt(p.x, p.z) + 5, vy: 0 });
        step(sim, input, stats, h.loadout, 1 / 30);
        if (!q?.who) continue;
        q.who.hp = q.who.maxHp;
        if (q.move !== was && q.move !== 'none') n.moves++;
        was = q.move;
        if (q.also) n.both++;
        n.told ||= /wide open/.test(q.hint ?? '');
        if ((q.open ?? 0) > 0) n[t < 31 ? 'open' : 'shut']++;
        // (Open, they're doing nothing whatever: neither one of these nor an ordinary blow.)
        if ((q.open ?? 0) > 0.05) expect([q.move, q.who.state === 'windup']).toEqual(['none', false]);
      }
      return n;
    });
    for (const n of seen) {
      expect(n.moves).toBeGreaterThan(6);
      expect(n.told).toBe(true);
      expect(n.open).toBeGreaterThan(60);
      expect(n.shut).toBeLessThan(n.open);
    }
    expect(seen[0].both).toBe(0);
    expect(seen[1].both).toBeGreaterThan(0);
    // The same special move does more to somebody who's open, and all of it lands on somebody who isn't.
    const who = { maxHp: 1000 } as Unit;
    const at = (open: number) => strikeHunt({ stair: 9, who, guards: [], open } as unknown as Hunt, who, 9999, true);
    expect(at(0)).toBe(9999);
    expect(at(1)).toBeGreaterThan(1.5 * at(0));
  });

  it('comes down on you, down a lane at you, side by side and wave after wave, and there’s a way out of all of it', () => {
    const own = battleStats(hero(60));
    const go = (move: 'rush' | 'leap' | 'bars' | 'toll', dodge: (sim: Sim, h: Hunt, t: number) => void) => {
      const sim = makeBattleSim(STAIR, 5, own, null, null, 12);
      const c = sim.battle!.climb!;
      c.owed = 0;
      sim.player.travel = null;
      const input = makeInput();
      for (let t = 0; t < 6 && !sim.battle!.hunt?.who; t += 1 / 30) step(sim, input, own, hero().loadout, 1 / 30);
      const h = sim.battle!.hunt!;
      const u = h.who!;
      let hurt = 0;
      let far = 0;
      let high = 0;
      for (let t = 0; t < 9; t += 1 / 30) {
        const p = sim.player;
        Object.assign(u, { hp: u.maxHp, stun: 0 });
        if (h.move === 'none' && h.turn > 0 && t > 1) break;
        if (h.move === 'none') {
          Object.assign(h, { next: move, wait: 0, leapIn: 99 });
          Object.assign(u, { state: 'move', timer: 0 });
        }
        h.also = undefined;
        Object.assign(p, { safe: 0, down: 0, shield: 0, bound: 0 });
        p.hp = own.maxHp;
        dodge(sim, h, t);
        step(sim, input, own, hero().loadout, 1 / 30);
        if (p.hp < own.maxHp) hurt++;
        far = Math.max(far, Math.hypot(u.x, u.z));
        high = Math.max(high, u.y - sim.arena.heightAt(u.x, u.z));
        expect([u.x, u.y, u.z].every(Number.isFinite)).toBe(true);
      }
      return { hurt, far, high, down: u.y - sim.arena.heightAt(u.x, u.z), turns: h.turn };
    };
    const jump = (sim: Sim) => Object.assign(sim.player, { y: sim.arena.heightAt(sim.player.x, sim.player.z) + 1.4, vy: 0 });
    for (const move of ['rush', 'leap', 'bars', 'toll'] as const) {
      // (Stand there, and it's you it lands on.)
      expect([move, go(move, () => {}).hurt > 0]).toEqual([move, true]);
      const out = go(move, (sim, h) => {
        const p = sim.player;
        if (move === 'toll') jump(sim);
        if (move === 'rush' && h.rush) {
          const r = h.rush;
          const off = (p.x - r.x) * Math.cos(r.yaw) - (p.z - r.z) * Math.sin(r.yaw);
          if (Math.abs(off) < 3.4) Object.assign(p, { x: p.x + Math.cos(r.yaw) * (off < 0 ? -0.3 : 0.3), z: p.z - Math.sin(r.yaw) * (off < 0 ? -0.3 : 0.3) });
        }
        if (move === 'leap') {
          if (h.leap && h.leap.t > 0.95) {
            const d = Math.hypot(p.x - h.leap.x, p.z - h.leap.z) || 1;
            Object.assign(p, { x: p.x + ((p.x - h.leap.x) / d || 1) * 0.3, z: p.z + ((p.z - h.leap.z) / d) * 0.3 });
          }
          if (h.waves.length) jump(sim);
        }
        if (move === 'bars') {
          // (To the middle of the nearest gap in whichever comes next.)
          const t = Math.min(...h.lines.map((l) => l.t));
          const next = h.lines.filter((l) => l.t < t + 0.01);
          if (next.length) {
            const { yaw } = next[0];
            const offs = next.map((l) => (p.x - l.x) * Math.cos(yaw) - (p.z - l.z) * Math.sin(yaw));
            const near = offs.reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a));
            const by = Math.abs(near) < 2 ? 0.2 * (near < 0 ? -1 : 1) : 0;
            Object.assign(p, { x: p.x + Math.cos(yaw) * by, z: p.z - Math.sin(yaw) * by });
          }
        }
      });
      expect([move, out.hurt]).toEqual([move, 0]);
      // (Never off the edge of it; up out of sight if it's a leap, and back on the ground after.)
      expect(out.far).toBeLessThan(27);
      expect([move, out.high > 10, Math.abs(out.down) < 0.5]).toEqual([move, move === 'leap', true]);
    }
  });

  it('never holds a special move back for how far up you are', () => {
    const own = battleStats(hero());
    for (const at of [1, 50, 100]) expect(boosted({ ...makeClimb(1), at, boons: ['fury'] }, own).surge).toBeCloseTo(own.surge + 0.3);
  });

  it('can be gone up by a strong mage, who’s kept inside the ring the whole way', () => {
    const h = hero(60);
    const stats = battleStats(h);
    const sim = makeBattleSim(STAIR, 3, stats);
    const c = sim.battle!.climb!;
    sim.player.travel = null;
    const input = makeInput();
    const met: string[] = [];
    const took: number[] = [];
    let since = 0;
    for (let t = 0; t < 900 && !sim.battle!.result && c.at <= STEPS.length; t += 1 / 30) {
      const p = sim.player;
      if (c.stage === 'choose' && !c.picked) c.picked = c.offer[Math.floor(t * 7) % c.offer.length];
      const near = sim.units.filter((u) => u.team === 1 && u.state !== 'dead').sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
      const who = sim.battle!.hunt?.who;
      if (who && met.length < c.at) {
        met.push(who.look === 'you' ? 'You' : who.def.name);
        since = t;
      }
      if (c.stage === 'won' && took.length < c.at) took.push(Math.round(t - since));
      const nd = near ? Math.hypot(near.x - p.x, near.z - p.z) : 99;
      if (near) input.camYaw = Math.atan2(p.x - near.x, p.z - near.z);
      Object.assign(input, { moveX: Math.sin(t * 0.9) > 0 ? 0.8 : -0.8, moveY: nd > 14 ? 1 : nd < 8 ? -1 : 0, cast: !!near, blink: !!near && Math.floor(t * 30) % 70 === 0, special: !!near && p.surge >= 1 });
      if (near) input.spells.fill(true);
      step(sim, input, stats, h.loadout, 1 / 30);
      input.special = input.blink = false;
      if (!p.travel) expect(Math.hypot(p.x, p.z)).toBeLessThan(STAIR_R + 2);
    }
    if (process.env.SEE) console.log(met, took, Math.round(sim.battle!.report.taken / stats.maxHp * 100) / 100, c.at, sim.player.lives, sim.battle!.result);
    expect(met).toEqual(STEPS.slice(0, met.length).map((s) => s.name));
    expect(met.length).toBeGreaterThanOrEqual(5);
  }, 120000);
});
