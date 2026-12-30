/* Act five, on both roads: what Venn asks, the job or the war you pick, and Emeric Lorne at the end of it, played by the
   bot, with each way it can end. */
import { CELLAR_TITLE } from '../../engine/cellar';
import { describe, expect, it } from '@jest/globals';
import { STONES, TOMBS } from '../../engine/records';
import { ENDED_GOLD, ENDING, type Ending, ENDINGS, epilogue, free, JOBS, jobOf, KING, KINGS_SPELL, KINGS_SWORD, LORNE, PICKING, RETURNS, SUMMONS } from '../../engine/after';
import { MEMORIES } from '../../engine/mind';
import { trackedGoal } from '../../engine/goal';
import { HEIR, SUSPECTS } from '../../engine/heir';
import { seated } from '../../engine/tower';
import { CONTRACT_BY_ID } from '../../engine/content';
import { battleStats, contractLock, newGame, reduce } from '../../engine/game';
import { callerDue, cellsWaiting, CLUES, following, heirWaiting, nightNow, LANTERN_ID, otherPath, type Path, picking, plazaTalk, rivalFor, rookInTown, type Said, storyGoal, storyOf, towerWaiting, vennHas, vennSays, vennWaiting } from '../../engine/story';
import { deserialize, serialize } from '../../engine/saveFormat';
import type { ContractResult, GameState, Hero } from '../../engine/types';
import { BLOOD, BLOODS, rollBlood } from '../blood';
import { namesLeft } from '../king';
import { makeBattleSim, makeStudySim } from '../sim';
import { GEAR, play } from './botPlay';

const ROADS: Path[] = ['overthrow', 'uphold'];
/** Everything said on the way through his head, and not what's only said the second time. */
const MIND: Said[] = (() => {
  const { tomb, hunts, license, crowns, seat } = MEMORIES as unknown as Record<string, Record<string, Said[]>>;
  const deep = (crowns.hello as unknown as Said[][]).flat().concat((crowns.end as unknown as Said[][]).flat());
  return [...tomb.rook, ...tomb.arbiter, ...hunts.hello, ...hunts.children, ...hunts.beg, ...hunts.after, ...license.hello, ...license.friends, ...license.after, ...deep, ...seat.hello, ...seat.venn, ...seat.husk];
})();
const words = (list: Said[]) => list.map((s) => (typeof s === 'string' ? s : s[1]));
const start = (path: Path, more: object = {}): GameState => {
  const game = newGame(1, 'Bot', 'fire');
  const story = { clues: [...CLUES], met: 9, beaten: 4, revealed: true, rubbing: true, choice: path, heard: true, caused: true, settled: true, founder: true, saved: path === 'overthrow' || undefined, rime: true, ...more };
  return { ...game, hero: { ...game.hero, ...GEAR[5], level: 80, licensed: true, rank: 6, story } as Hero };
};
const sent = (path: Path) => start(path, { pick: JOBS[path][0].id, helped: true, stones: true, tombed: true, summoned: true });
const won = (s: GameState, contract: string, more: Partial<ContractResult> = {}) => reduce(s, { type: 'contractFinished', result: { contract, victory: true, kills: 1, loot: 0, ...more } });

describe('act five', () => {
  it.each(ROADS)('is told a step at a time: %s', (path) => {
    const lock = (s: GameState, id: string) => contractLock(s.hero, CONTRACT_BY_ID[id]);
    let s = start(path);
    const job = JOBS[path][1];
    // (Venn asks, on the one road. On the other it's the Concord's own business, and it's done up in its tower.)
    expect([vennWaiting(s.hero), towerWaiting(s.hero)]).toEqual([path === 'overthrow', path === 'uphold']);
    expect(vennHas(s.hero)).toEqual({ lines: PICKING[path].lines });
    // (It's a question: there's no going on without an answer, and not with one that isn't on the table.)
    expect(reduce(s, { type: 'heard' })).toBe(s);
    expect(reduce(s, { type: 'pick', id: 'gate' })).toBe(s);
    s = reduce(s, { type: 'pick', id: job.id });
    expect(reduce(s, { type: 'pick', id: JOBS[path][0].id })).toBe(s);
    expect(vennWaiting(s.hero) || towerWaiting(s.hero)).toBe(false);
    if (path === 'uphold') for (const type of ['write', 'slip'] as const) s = reduce(s, { type }); // (Perrin's warned first: see lodge.test.ts)
    expect(storyGoal(s.hero)!.contract).toBe(job.id);
    expect(rivalFor(s.hero, job.id, 1)).toMatchObject({ job: path, side: path === 'overthrow' ? 'ally' : 'foe' });
    // (Never as gentle as the first contracts are for somebody new.)
    expect(makeBattleSim(job.id, 1, battleStats(s.hero), rivalFor(s.hero, job.id, 1)).battle!.contract.level).toBeGreaterThanOrEqual(11);
    s = won(s, job.id, { rival: 'met' });
    expect(s.lastPayout).toMatchObject({ helped: job.id });
    // (The tombs first, and what they come to.)
    expect(vennHas(s.hero)).toEqual(STONES[path]);
    expect(lock(s, TOMBS)).not.toBeNull();
    s = reduce(s, { type: 'heard' });
    expect(vennWaiting(s.hero)).toBe(false);
    expect(storyGoal(s.hero)!.contract).toBe(TOMBS);
    expect(lock(s, TOMBS)).toBeNull();
    expect(rivalFor(s.hero, TOMBS, 1)).toMatchObject({ road: path, side: 'ally' });
    expect(!!rivalFor(s.hero, TOMBS, 1)!.staged).toBe(path === 'uphold');
    expect(nightNow(won(s, TOMBS, { rival: 'met', victory: false }).hero)).toBe(TOMBS);
    s = won(s, TOMBS, { rival: 'met' });
    expect(s.lastPayout).toMatchObject({ found: 'tombed' });
    expect(lock(s, TOMBS)).not.toBeNull();
    expect(vennWaiting(s.hero)).toBe(true);
    expect(vennHas(s.hero)).toBe(SUMMONS[path]);
    // (And on the one road there's a knock at the door, before you've gone.)
    expect(callerDue(s.hero)).toBe(path === 'overthrow');
    expect(makeStudySim(battleStats(s.hero), 1, true, callerDue(s.hero)).arena.lodge!.caller).toBe(path === 'overthrow');
    expect(lock(s, KING[path])).not.toBeNull();
    s = reduce(s, { type: 'heard' });
    expect(callerDue(s.hero)).toBe(false);
    expect(storyGoal(s.hero)!.contract).toBe(KING[path]);
    expect(lock(s, KING[path])).toBeNull();
    expect(lock(s, KING[otherPath(path)])).not.toBeNull();
    expect(rookInTown(s.hero)).toBe(false);
    expect(rivalFor(s.hero, KING[path], 1)).toMatchObject({ path, again: false });
    expect(rivalFor(s.hero, KING.uphold, 1)?.toll).toBe(path === 'uphold' ? 'sixty-four' : undefined);
    // (Beaten, but nothing decided: it isn't over.)
    expect(storyOf(won(s, KING[path]).hero).ending).toBeUndefined();
  });

  it('lets Selwyn come back by herself, and decide what to do about it', () => {
    // (She knocks before she's seen, and nobody tells her to go. And the King hears about it.)
    expect(RETURNS.findIndex((l) => l.order === 'knock')).toBeLessThan(RETURNS.findIndex((l) => l.who === 'arbiter'));
    expect(RETURNS.filter((l) => l.who === 'arbiter').every((l) => l.view === 'caller')).toBe(true);
    expect(RETURNS.at(-1)!.who).toBe('arbiter');
    expect(LORNE.overthrow.hello.some((l) => /Selwyn/.test(l[1]) && l[0] === 'you')).toBe(true);
  });

  it.each(ROADS.flatMap((path) => ENDINGS[path].map((e): [Path, Ending] => [path, e])))('ends, and stays ended: %s, %s', (path, ending) => {
    const s = sent(path);
    const after = won(s, KING[path], { rival: 'beaten', ending });
    expect(after.lastPayout).toMatchObject({ ended: ending });
    expect(after.hero.staffs.filter((w) => w === KINGS_SWORD)).toHaveLength(1);
    expect(after.hero.spells.filter((w) => w === KINGS_SPELL)).toHaveLength(1);
    const old = deserialize(serialize({ ...after, hero: { ...after.hero, staffs: ['wand'], spells: ['spark'], loadout: { ...after.hero.loadout, spells: ['spark'] } } }))!.hero;
    expect(old.staffs).toContain(KINGS_SWORD);
    expect(old.spells).toEqual(['spark', KINGS_SPELL]);
    expect(old.loadout.spells).toEqual(['spark', KINGS_SPELL]);
    // (Nobody else can teach it, whatever you've got.)
    const rich = { ...after, hero: { ...after.hero, gold: 1e6, level: 50, spells: ['spark' as const] } };
    expect(reduce(rich, { type: 'buySpell', id: KINGS_SPELL })).toBe(rich);
    expect(after.hero.gold).toBeGreaterThanOrEqual(s.hero.gold + ENDED_GOLD);
    expect(battleStats(after.hero).power).toBeGreaterThan(battleStats(s.hero).power);
    // (All that's left is what's under the tower: see cellar.test.ts in engine.)
    expect([storyGoal(after.hero)?.title, vennWaiting(after.hero)]).toEqual([CELLAR_TITLE, true]);
    const all = reduce(reduce(after, { type: 'heard' }), { type: 'unsealed' });
    expect([storyGoal(all.hero), vennWaiting(all.hero)]).toEqual([null, false]);
    expect(vennSays(after.hero).length).toBeGreaterThan(5);
    expect(rookInTown(after.hero)).toBe(free(ending));
    if (free(ending)) expect(plazaTalk(after.hero).length).toBeGreaterThan(0);
    expect(won(after, 'border').lastPayout!.tithe ?? 0).toBe(free(ending) ? 0 : won(sent('uphold'), 'border').lastPayout!.tithe);
    // The fight can be had again, and changes nothing. (The square's only up for whoever went that way, before that road was
    // put away.)
    expect(contractLock(after.hero, CONTRACT_BY_ID[KING.overthrow]) === null).toBe(path === 'overthrow');
    for (const id of new Set([KING[path], KING.uphold])) {
      expect(contractLock(after.hero, CONTRACT_BY_ID[id])).toBeNull();
      const again = won(after, id, { rival: 'beaten' });
      expect(again.hero.story).toEqual(after.hero.story);
      expect(again.lastPayout!.ended).toBeUndefined();
    }
    for (const job of JOBS[path]) {
      const pages = epilogue(ending, path, job.id);
      expect(pages.length).toBeGreaterThan(5);
      for (const p of pages) expect(`${p.title} ${p.text}`).not.toMatch(/undefined|—|\{/);
    }
  });
});

describe('the other one', () => {
  it.each(ROADS)('has to be found out before there’s any choosing: %s', (path) => {
    const s = start(path, { rime: undefined });
    expect([heirWaiting(s.hero), vennWaiting(s.hero), towerWaiting(s.hero), trackedGoal(s.hero)!.who]).toEqual([true, path === 'overthrow', path === 'uphold', path === 'uphold' ? 'arbiter' : 'study']);
    // (The four are sent out of the room for that, and they're all back for the choosing.)
    if (path === 'uphold') expect([seated(s.hero).length, seated(start(path).hero).length]).toEqual([0, 4]);
    expect(storyGoal(s.hero)).not.toBeNull();
    expect(reduce(s, { type: 'heard' })).toBe(s);
    expect(reduce(s, { type: 'pick', id: JOBS[path][0].id })).toBe(s);
    let after = reduce(s, { type: 'heir' });
    expect(heirWaiting(after.hero)).toBe(false);
    if (path === 'uphold') {
      // (You know whose it is; now she's to be followed, and there's no choosing till you've been.)
      expect(picking(after.hero) || vennWaiting(after.hero) || towerWaiting(after.hero)).toBe(false);
      expect(storyGoal(after.hero)!.contract).toBe(LANTERN_ID);
      expect(contractLock(after.hero, CONTRACT_BY_ID[LANTERN_ID])).toBeNull();
      const end = (victory: boolean) => reduce(after, { type: 'contractFinished', result: { contract: LANTERN_ID, victory, kills: 0, loot: 0, rival: 'met' } });
      expect(following(end(false).hero)).toBe(true);
      after = end(true);
      expect(after.lastPayout).toMatchObject({ followed: true });
      expect(after.lastPayout!.grade).toBeUndefined();
      // (And she can be fought again whenever you like.)
      expect(contractLock(after.hero, CONTRACT_BY_ID[LANTERN_ID])).toBeNull();
      expect(rivalFor(after.hero, LANTERN_ID, 1)).toMatchObject({ again: true, trailed: true, over: false });
    }
    if (path === 'overthrow') {
      // (She's in a cell already, so you go down there and ask her; and there's no choosing till you have.)
      expect([cellsWaiting(after.hero), picking(after.hero), vennWaiting(after.hero), following(after.hero), trackedGoal(after.hero)!.who]).toEqual([true, false, false, false, 'cells']);
      after = reduce(after, { type: 'questioned' });
      expect(cellsWaiting(after.hero)).toBe(false);
      expect(reduce(after, { type: 'questioned' })).toBe(after);
    }
    expect(vennHas(after.hero)).toEqual({ lines: PICKING[path].lines });
    expect(reduce(after, { type: 'heir' })).toBe(after);
    // (If you'd already chosen, before there was anybody else to find out about, you're not sent back for it.)
    expect(heirWaiting(start(path, { rime: undefined, pick: JOBS[path][0].id }).hero)).toBe(false);
    expect(HEIR[path].face.some(([who]) => who === 'rime')).toBe(true);
  });
  it('is one of the four, and the rest have something against it', () => {
    expect(SUSPECTS.filter((s) => !s.no).map((s) => s.id)).toEqual(['rime']);
  });
});

describe('the job, or the war', () => {
  it.each(ROADS.flatMap((path) => JOBS[path].map((j) => [path, j.id] as const)))('plays through: %s, %s', (path, id) => {
    const { hero } = reduce(start(path), { type: 'pick', id });
    const said = new Set<string>();
    const r = play(id, hero, 5, rivalFor(hero, id, 5), (sim) => {
      const v = sim.battle!.rival!;
      if (v.line) said.add(v.line);
    });
    if (process.env.BOT_REPORT) console.log(path, id, JSON.stringify(r), [...said].join(' | '));
    expect(r.result).toBe('victory');
    expect(said).toContain(jobOf(path, id)!.hello[0]);
  });
});

describe('Emeric Lorne', () => {
  it.each(ROADS.flatMap((path) => ENDINGS[path].map((e): [Path, Ending] => [path, e])))('plays through: %s, %s', (path, ending) => {
    const { hero } = sent(path);
    const said: string[] = [];
    const at: Record<string, number> = {};
    const moves: Record<string, number> = {};
    let last = '';
    let result: ContractResult | null = null;
    let n = 0;
    let asked = 0;
    const r = play(KING[path], hero, 8, rivalFor(hero, KING[path], 8), (sim, t, events) => {
      const k = sim.battle!.king!;
      const v = sim.battle!.rival!;
      at[`${k.stage}${k.phase}`] ??= Math.round(t);
      if (k.move !== last && k.move !== 'rest') moves[k.move] = (moves[k.move] ?? 0) + 1;
      last = k.move;
      if (v.line && said[said.length - 1] !== v.line) said.push(v.line);
      if (k.stage === 'clash' && n++ % 5 === 0) k.tapped = true;
      expect(Number.isFinite(sim.player.x + sim.player.hp + (k.who?.x ?? 0) + (k.who?.hp ?? 0))).toBe(true);
      if (k.stage === 'choose' && ++asked === 5) k.ending = ending;
      for (const e of events) if (e.type === 'finished') result = e.result;
    }, 900, true); // (there's a good deal of talk, and a bot listens to all of it; and it dodges, or he'd have it)
    if (process.env.BOT_REPORT) console.log(path, ending, JSON.stringify({ ...r, at, moves }), said.join(' | '));
    expect(r.result).toBe('victory');
    expect(result).toMatchObject({ rival: 'beaten', victory: true, ending });
    // (All eight of them, the sword and the blood, and everything there is to say.)
    // (With Perrin and Selwyn beside you it can be over before he's got to the last of them. And on the other road the
    // first four come up in whatever order they're shuffled into, so a quick first part can miss one of them.)
    expect(Object.keys(moves).length).toBeGreaterThanOrEqual(8);
    expect(moves).toMatchObject({ sword: expect.any(Number), blood: expect.any(Number) });
    const { hello, pour, face, seal, rook, kneel, rest = [], after = [] } = LORNE[path];
    const mind = path === 'uphold' ? MIND : [];
    for (const line of words([...hello, ...mind, ...pour, ...face, ...seal, ...rook, ...kneel, ...rest, ...after, ...ENDING[ending].said])) expect(said).toContain(line.replace('{toll}', 'ninety-one'));
  });

  it('comes up as often as it does in people, and rarer rolled twice', () => {
    expect(BLOODS.reduce((n, b) => n + BLOOD[b].odds, 0)).toBe(100);
    const count = (times: number) => {
      let s = 1;
      const random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
      const n = Object.fromEntries(BLOODS.map((b) => [b, 0]));
      for (let i = 0; i < 20000; i++) n[rollBlood(random, times)] += 1 / 200;
      return n;
    };
    const once = count(1);
    for (const b of BLOODS) expect(Math.abs(once[b] - BLOOD[b].odds)).toBeLessThan(1.2);
    expect(count(2)['AB−']).toBeGreaterThan(once['AB−'] * 1.5);
  });

  it('has all eight kinds of blood in him, and each comes to an end; and the names on his sword go out', () => {
    const { hero } = sent('overthrow');
    const seen: Record<string, number> = {};
    const names: number[] = [];
    let next = 0;
    let lot: unknown = null;
    play(KING.overthrow, hero, 4, rivalFor(hero, KING.overthrow, 4), (sim) => {
      const k = sim.battle!.king!;
      sim.player.hp = Math.max(sim.player.hp, battleStats(hero).maxHp * 0.9);
      if (k.stage === 'duel' && next < 8) k.who!.hp = Math.max(k.who!.hp, k.who!.maxHp * 0.8);
      if (k.lot && k.lot !== lot) {
        lot = k.lot;
        k.lot.type = BLOODS[Math.min(7, next)];
      }
      if (!k.lot && lot) {
        lot = null;
        next++;
      }
      if (k.lot?.up && next < 8) seen[k.lot.type] = (seen[k.lot.type] ?? 0) + 1 / 30;
      if (names[names.length - 1] !== namesLeft(k)) names.push(namesLeft(k));
      if (k.stage === 'clash') k.tapped = true;
      if (k.stage === 'choose') k.ending = 'finish';
    }, 520);
    if (process.env.BOT_REPORT) console.log(seen, names);
    expect(Object.keys(seen).sort()).toEqual([...BLOODS].sort());
    for (const s of Object.values(seen)) expect(s).toBeLessThan(6.5);
    expect(names).toContain(1);
    expect(names).toContain(0);
  });

  it('has Selwyn on one knee to him when he says whose orders they were, and to say goodbye, and up again after', () => {
    const { hero } = sent('uphold');
    const down: string[] = [];
    let n = 0;
    play(KING.uphold, hero, 5, rivalFor(hero, KING.uphold, 5), (sim) => {
      const k = sim.battle!.king!;
      if (k.stage === 'clash' && n++ % 5 === 0) k.tapped = true;
      if (k.stage === 'choose') k.ending = 'open';
      const at = k.arbiter?.rook!.kneel ? (k.mind?.room ?? k.stage) : 'up';
      if (down[down.length - 1] !== at) down.push(at);
    }, 900);
    expect(down).toEqual(['up', 'tomb', 'up', 'rest', 'up']);
  });

  it('has children in it who are the size of children, and people who are not', () => {
    const { hero } = sent('uphold');
    const kids = new Map<number, number>();
    const grown = new Set<number>();
    let n = 0;
    play(KING.uphold, hero, 5, rivalFor(hero, KING.uphold, 5), (sim) => {
      const k = sim.battle!.king!;
      if (k.stage === 'clash' && n++ % 5 === 0) k.tapped = true;
      if (k.mind?.room === 'hunts') for (const c of k.mind.children) kids.set(c.u.uid, c.u.def.scale);
      for (const u of sim.units) if (u.look === 'friend') grown.add(u.def.scale);
    }, 400);
    expect(kids.size).toBe(3);
    for (const s of kids.values()) expect(s).toBeLessThan(0.7);
    expect([...grown]).toEqual([1]);
  });

  it('can’t be dashed about in, his head, till there’s somebody in it to fight', () => {
    const { hero } = sent('uphold');
    const dashed = new Set<string>();
    let was = 0;
    let n = 0;
    play(KING.uphold, hero, 5, rivalFor(hero, KING.uphold, 5), (sim) => {
      const k = sim.battle!.king!;
      if (k.stage === 'clash' && n++ % 5 === 0) k.tapped = true;
      if (sim.player.blinkCd > was) dashed.add(k.stage);
      was = sim.player.blinkCd;
      if (k.stage === 'mind' || k.stage === 'duel') sim.player.early.blink = 0.2;
    }, 480);
    expect(dashed).not.toContain('mind');
    expect(dashed).toContain('duel');
  });

  it('only has to be gone through once: his head', () => {
    let s = sent('uphold');
    const seen: string[] = [];
    let n = 0;
    const once = (seed: number) => {
      seen.length = 0;
      return play(KING.uphold, s.hero, seed, rivalFor(s.hero, KING.uphold, seed), (sim, _, events) => {
        const k = sim.battle!.king!;
        if (k.mind && seen[seen.length - 1] !== k.mind.room) seen.push(k.mind.room);
        if (k.stage === 'clash' && n++ % 5 === 0) k.tapped = true;
        if (k.stage === 'choose') k.ending = 'open';
        for (const e of events) if (e.type === 'recalled') s = reduce(s, { type: 'recalled' });
      });
    };
    const first = once(5);
    expect(seen).toEqual(['tomb', 'hunts', 'license', 'crowns', 'seat']);
    expect(storyOf(s.hero).recalled).toBe(true);
    const again = once(6);
    expect(again.result).toBe('victory');
    expect(seen).toEqual(['tomb', 'seat']);
    expect(again.seconds).toBeLessThan(first.seconds - 90);
  });

  it('is over quicker the second time, with nothing to decide', () => {
    const { hero } = won(sent('uphold'), KING.uphold, { rival: 'beaten', ending: 'open' });
    let result: ContractResult | null = null;
    let n = 0;
    const r = play(KING.overthrow, hero, 9, rivalFor(hero, KING.overthrow, 9), (sim, _, events) => {
      const k = sim.battle!.king!;
      expect(k.stage).not.toBe('choose');
      if (k.stage === 'clash' && n++ % 5 === 0) k.tapped = true;
      for (const e of events) if (e.type === 'finished') result = e.result;
    });
    expect(r.result).toBe('victory');
    expect(result!.ending).toBeUndefined();
  });
});
