/* Where one element meets what another has left on a foe; and the two spells that call something up. */
import { describe, expect, it } from '@jest/globals';
import { battleStats } from '../../engine/game';
import type { Loadout, SpellId } from '../../engine/types';
import { makeInput } from '../input';
import { makeBattleSim, Sim, step, Unit } from '../sim';

const knows = (...spells: SpellId[]): Loadout => ({ staff: 'wand', outfit: 'wizard', spells: [spells[0], spells[1] ?? 'frostnova', 'mend'] });
const stats = { ...battleStats({ level: 1, loadout: knows('firebolt') }), knack: undefined };

function knot(dist: number, n = 4) {
  const sim = makeBattleSim('border', 5, stats);
  const foes = sim.units.filter((u) => u.team === 1 && u.def.kind === 'soldier').slice(0, n);
  sim.units = foes;
  sim.arena.obstacles.length = 0;
  foes.forEach((foe, i) => {
    Object.assign(foe, { x: sim.player.x + (i - (n - 1) / 2) * 2, z: sim.player.z - dist, state: 'windup', timer: 999, hp: 1e5, maxHp: 1e5 });
    foe.y = sim.arena.heightAt(foe.x, foe.z);
  });
  sim.player.safe = 999;
  return { sim, foes };
}
const words = (sim: Sim) => (sim.pops ?? []).filter((p) => p.kind === 'word').map((p) => p.word);
function run(sim: Sim, knowing: Loadout, cast: boolean, seconds: number, each?: () => void) {
  const input = makeInput();
  sim.player.mana = 999;
  input.spells[0] = cast;
  for (let i = 0; i < seconds * 30; i++) {
    step(sim, input, stats, knowing, 1 / 30);
    each?.();
  }
}
const took = (u: Unit) => 1e5 - u.hp;

describe('the elements meeting', () => {
  it('earth breaks the ice, and the pieces hit those near', () => {
    const plain = knot(7);
    run(plain.sim, knows('titansthrow'), true, 3);
    const { sim, foes } = knot(7);
    for (const u of foes) u.frozen = 5;
    run(sim, knows('titansthrow'), true, 3);
    expect(words(sim)).toContain('SHATTER');
    expect(foes.every((u) => !u.frozen)).toBe(true);
    expect(took(foes[1])).toBeGreaterThan(took(plain.foes[1]) * 1.4);
  });

  it('a heavy blow breaks it too, and a small one does not', () => {
    const { sim, foes } = knot(6, 1);
    foes[0].frozen = 9;
    run(sim, knows('spark'), true, 1);
    expect(words(sim)).not.toContain('SHATTER');
    expect(foes[0].frozen).toBeGreaterThan(0);
    const input = makeInput();
    const own: Loadout = { ...knows('mend'), staff: 'worldbreaker' };
    const s = battleStats({ level: 1, loadout: own });
    foes[0].z = sim.player.z - 3;
    foes[0].x = sim.player.x;
    for (let i = 0; i < 90; i++) {
      input.heavy = i < 45;
      step(sim, input, s, own, 1 / 30);
    }
    expect(words(sim)).toContain('SHATTER');
  });

  it('lightning goes on through everyone wet, and not the dry', () => {
    const { sim, foes } = knot(6);
    foes[3].x += 3;
    for (const u of foes.slice(0, 3)) u.wet = 6;
    run(sim, knows('spark'), true, 1);
    expect(words(sim)).toContain('CONDUCT');
    expect(foes.slice(0, 3).every((u) => took(u) > 0)).toBe(true);
    expect(took(foes[3])).toBe(0);
  });

  it('fire melts the ice, and leaves them wet', () => {
    const { sim, foes } = knot(6, 1);
    foes[0].frozen = 9;
    run(sim, knows('firebolt'), true, 1.5);
    expect(foes[0].frozen).toBe(0);
    expect(foes[0].wet).toBeGreaterThan(0);
  });

  it('wind on the burning is a firestorm: it drags them in, and goes out', () => {
    const { sim, foes } = knot(8);
    for (const u of foes) Object.assign(u, { burn: 4, burnDps: 1 });
    run(sim, knows('galecrescent'), true, 1.5);
    expect(words(sim)).toEqual(['FIRESTORM']);
    run(sim, knows('mend'), false, 4);
    expect(foes.every((u) => took(u) > 30)).toBe(true);
    expect(sim.acts?.length ?? 0).toBe(0);
  });
});

describe('what you call up', () => {
  it('Stone Rampart: stops theirs, not yours, and ploughs out over them at the end', () => {
    const { sim, foes } = knot(16);
    run(sim, knows('rampart'), true, 1);
    const stones = sim.arena.obstacles.filter((o) => o.raised);
    expect(stones.length).toBe(7);
    // (They'd have to come through it: from where they are to where you are, it's in the way.)
    const between = stones.filter((o) => o.z < sim.player.z && o.z > foes[0].z);
    expect(between.length).toBe(7);
    const input = makeInput();
    input.cast = true;
    for (let i = 0; i < 60; i++) step(sim, input, stats, knows('mend'), 1 / 30);
    expect(foes.some((u) => took(u) > 0)).toBe(true);
    expect(stones.every((o) => o.hp === o.maxHp)).toBe(true);
    const before = foes.reduce((s, u) => s + took(u), 0);
    run(sim, knows('mend'), false, 12);
    expect(sim.arena.obstacles.some((o) => o.raised)).toBe(false);
    expect(foes.reduce((s, u) => s + took(u), 0)).toBeGreaterThan(before);
    expect(sim.acts?.length ?? 0).toBe(0);
  });

  it('Dawn Sentinel: fights for you, and goes when its time is up', () => {
    const { sim, foes } = knot(9);
    const tickets = sim.battle!.tickets[0];
    run(sim, knows('dawnsentinel'), true, 1);
    const knight = sim.units.find((u) => u.sworn)!;
    expect(knight.team).toBe(0);
    let struck = 0;
    run(sim, knows('mend'), false, 12, () => (struck = Math.max(struck, ...foes.map((u) => took(u)))));
    expect(struck).toBeGreaterThan(stats.power);
    run(sim, knows('mend'), false, 9);
    expect(sim.units.some((u) => u.sworn)).toBe(false);
    expect(sim.battle!.tickets[0]).toBe(tickets);
    expect(sim.acts?.length ?? 0).toBe(0);
  });

  it('a Sentinel cut down is gone at once, and costs your army nothing', () => {
    const { sim } = knot(9);
    const tickets = sim.battle!.tickets[0];
    run(sim, knows('dawnsentinel'), true, 1);
    const knight = sim.units.find((u) => u.sworn)!;
    knight.hp = 1;
    knight.burn = 2;
    knight.burnDps = 50;
    run(sim, knows('mend'), false, 1);
    expect(sim.units.includes(knight)).toBe(false);
    expect(sim.battle!.tickets[0]).toBe(tickets);
  });
});
