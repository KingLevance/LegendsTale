/* Act four, on both roads: the answer at the fountain, Hollin, and the Sundering, played by the bot from the drop to the
   way home. */
import { describe, expect, it } from '@jest/globals';
import { chaseWay } from '../chase';
import { CONTRACT_BY_ID } from '../../engine/content';
import { contractLock, newGame, reduce } from '../../engine/game';
import { CAUSE, CHOICE, climbing, CLUES, HOLLIN, POSTS, plazaTalk, RISING, rivalFor, type Path, type Said, SUNDER, SETTLED_GOLD, storyGoal, storyOf, towerOpen, towerWaiting, vennHas, vennWaiting } from '../../engine/story';
import { deserialize, serialize } from '../../engine/saveFormat';
import { trackedGoal } from '../../engine/goal';
import type { GameState, Hero } from '../../engine/types';
import { GEAR, play } from './botPlay';
import { SPEAKER } from '../exam';
import { damageUnit, duelFoe } from '../sim';

const base = newGame(1, 'Bot', 'fire').hero;
const asked = { ...base, ...GEAR[5], licensed: true, renown: 9000, story: { clues: [...CLUES], met: 7, beaten: 3, revealed: true } } as Hero;
const start: GameState = { ...newGame(1, 'Bot', 'fire'), hero: asked };
const words = (list: Said[]) => list.map((s) => (typeof s === 'string' ? s : s[1]));
const ROADS: Path[] = ['overthrow', 'uphold'];
const chosen = (path: Path) => reduce(reduce(reduce(start, { type: 'choose', path }), { type: 'heard' }), { type: 'ordered' });
const won = (s: GameState, contract: string, rival: 'met' | 'beaten') => reduce(s, { type: 'contractFinished', result: { contract, victory: true, kills: 1, loot: 0, rival } });

describe('the choice', () => {
  it.each(ROADS)('is asked once, and each step waits for the last: %s', (path) => {
    const lock = (s: GameState, id: string) => contractLock(s.hero, CONTRACT_BY_ID[id]);
    expect(lock(start, 'sundering')).toContain('fountain');
    expect(vennWaiting(asked)).toBe(false);
    let s = reduce(start, { type: 'choose', path });
    expect(reduce(s, { type: 'choose', path: 'uphold' })).toBe(s);
    expect(vennHas(s.hero).lines).toBe(CHOICE[path].venn1);
    expect(lock(s, CAUSE[path])).not.toBeNull();
    // (On the one road, Venn's only got an invitation: it's up in the tower that you're told.)
    expect([towerOpen(s.hero), reduce(s, { type: 'ordered' })]).toEqual([false, s]);
    s = reduce(s, { type: 'heard' });
    expect(vennWaiting(s.hero)).toBe(false);
    if (path === 'uphold') {
      // (And whoever was told at the board, before there was a tower, is asked up to it.)
      const old = (more: object) => vennWaiting(deserialize(serialize({ ...s, hero: { ...s.hero, story: { ...storyOf(s.hero), invited: undefined, heard: true, ...more } } }))!.hero);
      expect([old({}), old({ caused: true }), old({ invited: true })]).toEqual([true, false, false]);
      expect([climbing(s.hero), towerOpen(s.hero), trackedGoal(s.hero)!.who]).toEqual([true, true, 'arbiter']);
      expect(lock(s, CAUSE[path])).not.toBeNull();
      expect(reduce(s, { type: 'heard' })).toBe(s);
      s = reduce(s, { type: 'ordered' });
    }
    expect([climbing(s.hero), towerOpen(s.hero)]).toEqual([false, path === 'uphold']);
    if (path === 'uphold') for (const type of ['write', 'slip'] as const) s = reduce(s, { type }); // (Perrin's warned first: see lodge.test.ts)
    expect(storyGoal(s.hero)!.contract).toBe(CAUSE[path]);
    expect(lock(s, CAUSE[path])).toBeNull();
    expect(lock(s, CAUSE[path === 'uphold' ? 'overthrow' : 'uphold'])).not.toBeNull();
    expect(lock(s, 'sundering')).toContain('Hollin');
    // (Perrin's stopped turning up for work.)
    for (const id of Object.keys(RISING)) expect(rivalFor(s.hero, id, 2)).toBeNull();
    s = won(s, CAUSE[path], 'met');
    expect(s.lastPayout).toMatchObject({ caused: path });
    expect(lock(s, CAUSE[path])).not.toBeNull();
    expect(lock(s, 'sundering')).toBeNull();
    expect(rivalFor(s.hero, 'sundering', 1)).toMatchObject({ path, side: 'foe' });
    const gold = s.hero.gold;
    s = won(s, 'sundering', 'beaten');
    expect(s.lastPayout).toMatchObject({ settled: path });
    expect(s.hero.gold).toBeGreaterThanOrEqual(gold + SETTLED_GOLD);
    // The one letter that isn't in Venn's hand; and then it's on to act five (see king.test.ts).
    // (On the one road there's nothing from Venn about it: it's straight up to the tower.)
    expect(vennWaiting(s.hero)).toBe(path === 'overthrow');
    if (path === 'overthrow') {
      expect(vennHas(s.hero).lines).toBe(CHOICE[path].venn2);
      s = reduce(s, { type: 'heard' });
    }
    expect(storyOf(s.hero)).toMatchObject({ choice: path, settled: true });
    // (On the one road there's a fire to get to first.)
    expect([vennWaiting(s.hero), towerWaiting(s.hero)]).toEqual([false, path === 'uphold']);
    expect(storyGoal(s.hero)!.contract).toBe(path === 'overthrow' ? 'embers' : undefined);
    expect(lock(s, 'embers') === null).toBe(path === 'overthrow');
    if (path === 'overthrow') {
      s = won(s, 'embers', 'met');
      expect(s.lastPayout).toMatchObject({ found: 'saved' });
      expect(vennWaiting(s.hero)).toBe(true);
      expect(lock(s, 'embers')).not.toBeNull();
    }
    // Going back for the other road changes nothing.
    expect(rivalFor(s.hero, 'sundering', 1)).toBeNull();
    expect(rivalFor(s.hero, 'sundering', 1, true)!.path).not.toBe(path);
    const again = won(s, 'sundering', 'beaten');
    expect(again.lastPayout!.settled).toBeUndefined();
    expect(again.hero.story).toEqual(s.hero.story);
    expect((again.lastPayout!.tithe ?? 0) > 0).toBe(path === 'uphold');
    expect(plazaTalk(asked).length).toBeGreaterThan(0);
  });
});

describe('Hollin', () => {
  it.each(ROADS)('plays through: %s', (path) => {
    const { hero } = chosen(path);
    const said: string[] = [];
    let result: unknown;
    let torches = 0;
    let least = 5;
    const r = play(CAUSE[path], hero, 7, rivalFor(hero, CAUSE[path], 7), (sim, t, events) => {
      const s = sim.battle!.cause!;
      const v = sim.battle!.rival!;
      const p = sim.player;
      expect(s.houses).toHaveLength(5);
      if (v.line && said[said.length - 1] !== v.line) said.push(v.line);
      torches = Math.max(torches, s.torches.length);
      least = Math.min(least, s.houses.filter((h) => !h.lost).length);
      // (The bot only fights: it's walked to the next house.)
      const next = s.houses.find((h) => !h.lost);
      if (path === 'uphold' && next && t % 9 < 2 && !p.travel && p.down === 0 && p.onGround) Object.assign(p, { x: next.o.x + next.o.r + 1.5, z: next.o.z });
      // (Nor does it know how to hide: that's in chase.test.ts. It's put in each bank of smoke, and then in the trees.)
      const way = s.stage === 'hunt' && s.chase && p.onGround ? chaseWay(s.chase) : null;
      if (way && t % 2 < 0.05) Object.assign(p, way.at);
      // (Nor does it know a torch when it sees one.)
      const torch = s.torches.find((q) => q.u.state !== 'dead')?.u;
      if (torch && !p.travel && p.down === 0 && p.onGround && Math.hypot(p.x - torch.x, p.z - torch.z) > 12) Object.assign(p, { x: torch.x + 7, z: torch.z });
      for (const e of events) if (e.type === 'finished') result = e.result;
    });
    if (process.env.BOT_REPORT) console.log(path, JSON.stringify({ ...r, torches, least }), said.join(' | '));
    expect(r.result).toBe('victory');
    expect(result).toMatchObject({ rival: 'met', victory: true });
    if (path === 'uphold') expect(least).toBe(0);
    else expect(torches).toBeGreaterThan(1);
    for (const k of ['hello', 'end', 'after'] as const) for (const line of words(HOLLIN[path][k])) expect(said).toContain(line);
  });

  it('is lost if every house is', () => {
    const { hero } = chosen('overthrow');
    const r = play('cause', hero, 3, rivalFor(hero, 'cause', 3), (sim) => {
      for (const h of sim.battle!.cause!.houses.slice(0, 5)) h.lost = true;
    });
    expect(r.result).toBe('defeat');
  });
});

describe('the Sundering', () => {
  it.each(ROADS)('plays through: %s', (path) => {
    const hero = won(chosen(path), CAUSE[path], 'met').hero;
    const said: string[] = [];
    const at: Record<string, number> = {};
    let result: unknown;
    let n = 0;
    const over: number[] = [];
    const rime: { from?: number; to?: number; falls: number; down?: boolean; great?: boolean; said: string[] } = { falls: 0, said: [] };
    let glided = 0;
    let walked = 0;
    const w = { x: 0, z: 0 };
    const r = play('sundering', hero, 5, rivalFor(hero, 'sundering', 5), (sim, t, events) => {
      const b = sim.battle!;
      const s = b.sunder!;
      const p = sim.player;
      at[s.stage] ??= Math.round(t);
      const v = b.rival!;
      if (v.line && said[said.length - 1] !== v.line) said.push(v.line);
      // Perrin's there to be seen, whenever they're heard.
      if (v.line && v.voice === 'rook' && s.stage !== 'out') {
        expect(sim.units).toContain(v.rook);
        // (In the ring with you; a duel can stray over the edge of it.)
        if (s.stage !== 'duel') expect(Math.hypot(v.rook!.x - s.x, v.rook!.z - s.z)).toBeLessThan(s.r + 3);
      }
      // And so are the two who send them back to it.
      if (path === 'uphold' && s.stage === 'yield' && (v.voice === 'vale' || v.voice === 'rime') && v.line) expect(sim.units.some((u) => u.def.name === SPEAKER[v.voice].name && Math.hypot(u.x - s.x, u.z - s.z) < 9)).toBe(true);
      // Selwyn's legs know it when she's walking.
      const a = s.arbiter;
      if (a) {
        const d = Math.hypot(a.x - w.x, a.z - w.z);
        if (d > 0.06 && d < 0.4) {
          if (a.moving && Math.hypot(a.vx, a.vz) > 1) walked++;
          else glided++;
        }
        Object.assign(w, { x: a.x, z: a.z });
      }
      if (s.stage === 'posts' && !p.travel && p.down === 0 && p.onGround) {
        const next = s.posts.find((q) => !q.done);
        if (next && (next.beaten || Math.hypot(p.x - next.x, p.z - next.z) > 14)) Object.assign(p, { x: next.x + (next.beaten ? 1 : 7), z: next.z });
        over[s.posts.filter((q) => q.done).length] = sim.units.filter((u) => u.team === 0 && u.state !== 'dead').length;
      }
      // (Speaker Rime is herself, with a fight of her own, till she gives up; and on the other road she's not to be fought.)
      const foe = b.hunt?.who;
      if (foe) {
        rime.from ??= t;
        rime.to = t;
        rime.falls += p.down > 0 && !rime.down ? 1 : 0;
        rime.down = p.down > 0;
        rime.great ||= !!sim.cut?.foe;
        expect([foe.def.name, foe.look, foe.element, foe.def.kind, s.stage]).toEqual(['Speaker Rime', 'rime', 'frost', 'boss', 'posts']);
        expect(duelFoe(sim)).toBe(foe);
        if (b.hunt!.line && !rime.said.includes(b.hunt!.line)) rime.said.push(b.hunt!.line);
      } else if (rime.from !== undefined && s.stage === 'posts') expect(s.posts[2].beaten).toBe(true);
      if (s.stage === 'clash' && n++ % 5 === 0) s.tapped = true;
      for (const e of events) if (e.type === 'finished') result = e.result;
    });
    if (process.env.BOT_REPORT) console.log(path, JSON.stringify({ ...r, at, over, rime }), said.join(' | '));
    expect(r.result).toBe('victory');
    expect(rime.from !== undefined).toBe(path === 'overthrow');
    if (path === 'overthrow') for (const line of [...POSTS.overthrow[2].fight!.hello, POSTS.overthrow[2].fight!.end[0]]) expect([...rime.said, ...said]).toContain(line);
    expect([glided < 1 + walked * 0.05, walked > 20]).toEqual([true, path === 'uphold']);
    expect(result).toMatchObject({ rival: 'beaten', victory: true });
    const all = SUNDER[path];
    for (const k of ['read', 'arrive', 'yield', 'end'] as const) for (const line of words(all[k])) expect(said).toContain(line);
    expect(words(POSTS[path].flatMap((q) => q.done)).filter((line) => said.includes(line)).length).toBeGreaterThan(1);
  });

  it.each([['all of it', 1, null], ['nearly all', 0.85, 0.65]] as const)('lets one great blow take Perrin as far as it takes them: %s', (_, share, lead) => {
    const hero = won(chosen('overthrow'), CAUSE.overthrow, 'met').hero;
    let struck = false;
    let began: number | null = null;
    const r = play('sundering', hero, 5, rivalFor(hero, 'sundering', 5), (sim, __, events) => {
      const s = sim.battle!.sunder!;
      const p = sim.player;
      if (s.stage === 'posts' && !p.travel && p.down === 0 && p.onGround) {
        const next = s.posts.find((q) => !q.done);
        if (next && (next.beaten || Math.hypot(p.x - next.x, p.z - next.z) > 14)) Object.assign(p, { x: next.x + (next.beaten ? 1 : 7), z: next.z });
      }
      const u = sim.battle!.rival!.rook;
      if (s.stage === 'duel' && !struck && u && u.rook!.role === 'duel') {
        struck = true;
        damageUnit(sim, u, u.maxHp * share, true, 'arcane', true);
        expect(u.hp / u.maxHp).toBeLessThan(0.2);
        expect(u.state).not.toBe('dead');
      }
      if (s.clash) {
        began ??= s.clash.k;
        s.tapped = true;
      }
      for (const e of events) if (e.type === 'finished') expect(e.result).toMatchObject({ rival: 'beaten', victory: true });
    });
    expect([struck, r.result]).toEqual([true, 'victory']);
    if (lead === null) expect(began).toBeNull();
    else expect(began).toBeGreaterThan(lead);
  });
});
