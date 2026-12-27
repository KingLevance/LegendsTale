/* Subjugate: one look, and what comes of it is how strong they are next to you. */
import { describe, expect, it } from '@jest/globals';
import { STAIR } from '../../engine/climb';
import { SPELLS } from '../../engine/content';
import { battleStats, newGame, reduce } from '../../engine/game';
import { deserialize, serialize } from '../../engine/saveFormat';
import { giftAt, owedGifts, stepOf } from '../../engine/stairgifts';
import type { Loadout } from '../../engine/types';
import { makeInput } from '../input';
import { makeBattleSim, makeHubSim, type Sim, step, type Unit } from '../sim';
import { fateOf, KNEEL_TIME, KNEELS, OUT, PAUSE, REACH, SJ, tally } from '../subjugate';

const KNOWS: Loadout = { staff: 'wand', outfit: 'wizard', spells: ['subjugate'] };
const stats = battleStats({ level: 60, loadout: KNOWS });
const DT = 1 / 30;

/** Those before you, each this many times your power, `off` away; and one look at them, seen through to the end. */
function look(strong: number[], { off = 8, map = 'border' as Parameters<typeof makeBattleSim>[0], change = (_: Unit[], __: Sim) => {} } = {}) {
  const sim = makeBattleSim(map, 5, stats);
  const p = sim.player;
  const foes = sim.units.filter((u) => u.team === 1 && u.def.kind === 'soldier').slice(0, strong.length);
  const ours = sim.units.filter((u) => u.team === 0).slice(0, 3);
  sim.units = [...foes, ...ours];
  foes.forEach((u, i) => {
    const hp = strong[i] * stats.power;
    Object.assign(u, { x: p.x + (i - (foes.length - 1) / 2) * 1.6, z: p.z - off, state: 'windup', timer: 999, hp, maxHp: hp });
    u.y = sim.arena.heightAt(u.x, u.z);
  });
  change(foes, sim);
  Object.assign(p, { mana: 999, safe: 99, surge: 0 });
  const tickets = [...sim.battle!.tickets];
  const run = (seconds: number, press = false) => {
    for (let i = 0; i < seconds / DT; i++) {
      const input = makeInput();
      input.spells[0] = press;
      step(sim, input, stats, KNOWS, DT);
    }
  };
  run(0.1, true);
  expect(sim.cut?.id).toBe('subjugate');
  let note: string | undefined;
  for (let i = 0; i < 400 && sim.cut; i++) {
    run(DT);
    note = sim.cut?.note ?? note;
  }
  expect(sim.cut).toBeNull();
  return { sim, foes, ours, run, note, spent: tickets[1] - sim.battle!.tickets[1] };
}

describe('Subjugate', () => {
  it('goes by how strong they are next to you, and by nothing else', () => {
    expect([fateOf(0.2), fateOf(OUT), fateOf(OUT + 0.1), fateOf(KNEELS), fateOf(KNEELS + 0.1)]).toEqual(['out', 'out', 'knelt', 'knelt', 'stood']);
    expect(fateOf(0.2, true)).toBe('knelt'); // (somebody with a name)
    const { foes, note } = look([0.5, OUT - 0.1, 8, 40]);
    expect(foes.map((u) => u.state === 'dead')).toEqual([true, true, false, false]);
    expect(foes.map((u) => (u.cowed ?? 0) > 0)).toEqual([false, false, true, false]);
    expect(foes[3].stun).toBeGreaterThan(PAUSE - 0.25);
    // (No harm to whoever's left.)
    for (const u of foes.slice(2)) expect(u.hp).toBe(u.maxHp);
    expect(note).toBe('1 on one knee, 1 still standing\n2 OUT COLD');
  });

  it('doesn’t take somebody for weak because they’re hurt', () => {
    const { foes } = look([30], { change: ([u]) => (u.hp = 5) });
    expect([foes[0].state === 'dead', foes[0].hp]).toEqual([false, 5]);
  });

  it('keeps them on that knee, and then they get up', () => {
    const { sim, foes, run } = look([8]);
    const u = foes[0];
    const { x, z } = u;
    // (All of it, from when you can move again: the scene doesn't eat into it.)
    expect(Math.abs(u.cowed! - KNEEL_TIME)).toBeLessThan(0.25);
    run(1.5);
    expect(Math.hypot(u.x - x, u.z - z)).toBeLessThan(0.3);
    expect(u.stun).toBeGreaterThan(0);
    sim.player.safe = 99;
    run(KNEEL_TIME);
    expect(u.cowed).toBe(0);
    expect(u.stun).toBeLessThanOrEqual(0);
  });

  it('is felt as far as it says, and never by your own side', () => {
    expect(look([0.5], { off: REACH - 4 }).foes[0].state).toBe('dead');
    // (With somebody further off than that behind them; and it isn't begun at all if there's nobody nearer. See `wasted` in sim.ts.)
    const past = look([0.5, 0.5], { change: ([, far], sim) => ((far.z -= REACH), (far.y = sim.arena.heightAt(far.x, far.z))) });
    expect(past.foes.map((u) => u.state === 'dead')).toEqual([true, false]);
    for (const u of look([0.5]).ours) expect([u.state === 'dead', u.cowed ?? 0]).toEqual([false, 0]);
  });

  it('costs their side one of its reserves for each, not as many as a blow of yours', () => {
    expect(look([0.5, 0.5, 0.5]).spent).toBe(3);
  });

  it('counts as beating them, and says nothing of any damage', () => {
    const { sim } = look([0.5, 0.5]);
    expect(sim.battle!.kills).toBe(2);
    expect(sim.battle!.report.dealt).toBe(0);
    expect(sim.player.surge).toBe(0);
  });

  it('looks you in the face wherever you do it from, the middle of a jump included', () => {
    const { sim, run } = look([0.5, 40]);
    const p = sim.player;
    Object.assign(p, { y: sim.arena.heightAt(p.x, p.z) + 9, mana: 999, surge: 0, spellCd: [0, 0, 0] });
    run(0.1, true);
    // (Down out of the air first: see dropDown in sim.ts.)
    run(0.3);
    expect(sim.cut?.id).toBe('subjugate');
    expect(sim.player.onGround).toBe(true);
    run(1);
    // (From close by, and not from down on the ground.)
    expect(sim.cut!.shot.d).toBeLessThan(4);
  });

  it('works in the yard, where they get up again', () => {
    const sim = makeHubSim(stats);
    const y = sim.arena.yard!;
    Object.assign(sim.player, { x: y.x, z: y.z, y: sim.arena.heightAt(y.x, y.z), mana: 999 });
    for (let i = 0; i < 30 * (SJ.end + 1); i++) {
      const input = makeInput();
      input.spells[0] = i < 3;
      step(sim, input, stats, KNOWS, DT);
    }
    expect(sim.cut).toBeFalsy();
    for (let i = 0; i < 30 * 8; i++) step(sim, makeInput(), stats, KNOWS, DT);
    expect(sim.units.filter((u) => u.home && u.state === 'dead')).toHaveLength(0);
  });

  it('drops the guards whoever’s on a step of the Stair hides behind, and not whoever it is', () => {
    const sim = makeBattleSim(STAIR, 5, stats, null, null, 5);
    const c = sim.battle!.climb!;
    Object.assign(sim.player, { travel: null });
    c.owed = 0;
    const go = (seconds: number, press = false) => {
      for (let i = 0; i < seconds / DT; i++) {
        const input = makeInput();
        input.spells[0] = press;
        Object.assign(sim.player, { hp: stats.maxHp, mana: 999, safe: 9, surge: 0 });
        step(sim, input, stats, KNOWS, DT);
      }
    };
    go(4);
    const h = sim.battle!.hunt!;
    const who = h.who!;
    who.hp = who.maxHp * 0.5;
    for (let i = 0; i < 60 && !h.guards.length; i++) go(0.5);
    expect(h.guards.filter((g) => g.state !== 'dead')).toHaveLength(3);
    const hp = who.hp;
    go(0.1, true);
    expect(sim.cut?.id).toBe('subjugate');
    while (sim.cut) go(DT);
    expect(h.guards.map((g) => g.state)).toEqual(['dead', 'dead', 'dead']);
    expect([who.state === 'dead', who.hp, who.cowed ?? 0]).toEqual([false, hp, 0]);
  });

  it('is won on step 90 of the Stair and nowhere else; and whoever’d passed it already is owed it', () => {
    expect(SPELLS.subjugate).toMatchObject({ secret: true, price: 0, radius: REACH });
    expect(stepOf('subjugate')).toBe(90);
    const s = newGame(1, 'Aria', 'fire');
    const gifts = Object.fromEntries(Array.from({ length: 92 }, (_, i) => [i + 1, i === 89 ? 'sealtags' : 'x']));
    const old = deserialize(serialize({ ...s, hero: { ...s.hero, licensed: true, stair: 92, gifts, forged: ['sealtags'] } }))!;
    expect(owedGifts(old.hero)).toEqual([90]);
    const now = reduce(old, { type: 'claimStair' }).hero;
    expect([now.spells.includes('subjugate'), now.forged]).toEqual([true, ['sealtags']]);
    // (And once only.)
    const again = deserialize(serialize({ ...old, hero: now }))!;
    expect([owedGifts(again.hero), giftAt(again.hero, 90)!.instead]).toEqual([[], undefined]);
  });

  it('says how it came out', () => {
    expect(tally({ out: 12, knelt: 0, stood: 0 })).toBe('Nobody left standing\n12 OUT COLD');
    expect(tally({ out: 0, knelt: 0, stood: 1 })).toBe('1 still standing\nNOBODY OUT COLD');
    expect(SJ.go).toBeLessThan(SJ.swept);
  });
});
