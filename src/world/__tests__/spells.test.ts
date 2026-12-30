import { describe, expect, it } from '@jest/globals';
import { SPELLS } from '../../engine/content';
import { battleStats } from '../../engine/game';
import type { Loadout, SpellId } from '../../engine/types';
import { actDef, cutDef } from '../cutaway';
import { type Blood, BLOODS } from '../blood';
import { makeInput } from '../input';
import { makeBattleSim, Sim, step } from '../sim';

/** Those that came after the books: three that hurt (tried with the rest below), and one that hurts nobody (shade.test.ts). */
const LATER: SpellId[] = ['nestofnight', 'shadowtravel', 'quicksand', 'slipstream', 'bladechoir', 'parasite', 'downpour', 'snowstorm', 'drought'];
const ALL = (Object.keys(SPELLS) as SpellId[]).filter((id) => !LATER.includes(id));
/** The second book (spells2.ts): everything after the first fifteen. */
const BOOK2 = ALL.slice(15, 47);
const BOOK3 = ALL.slice(47).filter((id) => SPELLS[id].kind !== 'raise' && SPELLS[id].kind !== 'gather' && SPELLS[id].kind !== 'wings' && id !== 'latticeward' && !SPELLS[id].secret);
const knows = (id: SpellId): Loadout => ({ staff: 'wand', outfit: 'wizard', spells: [id, 'frostnova', 'spark'] });
const stats = battleStats({ level: 1, loadout: knows('firebolt') });

/** A knot of tough enemies standing still where the camera looks (camYaw 0 looks towards -z), everyone else sent away. */
function knot(dist: number, n = 5) {
  const sim = makeBattleSim('border', 5, stats);
  const foes = sim.units.filter((u) => u.team === 1).slice(0, n);
  sim.units = foes;
  sim.arena.obstacles.length = 0;
  foes.forEach((foe, i) => {
    Object.assign(foe, { x: sim.player.x + [0, -2.4, 2.4, -1.2, 1.2][i % 5], z: sim.player.z - dist - (i > 0 ? 1.5 : 0) - (i > 2 ? 1.5 : 0), state: 'windup', timer: 999, hp: 1e5, maxHp: 1e5, element: undefined });
    foe.y = sim.arena.heightAt(foe.x, foe.z);
  });
  return { sim, foes };
}
/** Cast the spell in the first slot once and let it play out. */
function cast(sim: Sim, id: SpellId, seconds = (cutDef(id)?.dur ?? actDef(id)?.dur ?? 1) + 2.5, each?: () => void) {
  const input = makeInput();
  sim.player.mana = 999;
  input.spells[0] = true;
  for (let i = 0; i < seconds * 30; i++) {
    step(sim, input, stats, knows(id), 1 / 30);
    each?.();
  }
}
const taken = (foes: { hp: number }[]) => foes.reduce((s, u) => s + (1e5 - u.hp), 0);

describe('the spells', () => {
  it('every spell is a show of its own', () => {
    for (const id of ALL) expect(actDef(id) ?? cutDef(id)).toBeTruthy();
    expect(new Set(ALL.map((id) => SPELLS[id].name)).size).toBe(ALL.length);
  });

  it('the second book holds thirty-two, four to each of the eight elements but for one that went over from arcane to light', () => {
    expect(BOOK2.length).toBe(32);
    const by: Record<string, number> = {};
    for (const id of BOOK2) by[SPELLS[id].element] = (by[SPELLS[id].element] ?? 0) + 1;
    expect(Object.keys(by).length).toBe(8);
    // (Thousand Blades and Prism Ray went one way, and Starfall the other.)
    for (const [e, n] of Object.entries(by)) expect([e, n]).toEqual([e, e === 'light' ? 5 : e === 'arcane' ? 3 : 4]);
  });

  it.each([...BOOK2, ...BOOK3, 'nestofnight' as SpellId, 'quicksand' as SpellId, 'bladechoir' as SpellId].filter((id) => SPELLS[id].kind !== 'heal' && SPELLS[id].kind !== 'ward'))('%s: hurts the foes it is thrown at, about as much as it says', (id) => {
    const { sim, foes } = knot(8);
    cast(sim, id);
    // (A volley's worth is each missile's, and they may all find the same mark.)
    const worth = stats.power * SPELLS[id].potency * (SPELLS[id].kind === 'volley' ? SPELLS[id].jumps * 0.6 : 1);
    // The one aimed at takes something like the spell's worth (some spells share theirs out, some pile it all on one).
    const most = Math.max(...foes.map((u) => 1e5 - u.hp));
    expect(most).toBeGreaterThan(worth * 0.45);
    expect(most).toBeLessThan(worth * 2.2);
    expect(taken(foes)).toBeGreaterThan(worth * 0.9);
    expect(sim.acts?.length ?? 0).toBe(0);
  });

  it('the third book holds the spells after the reference clips', () => {
    expect(BOOK3).toEqual(['riftrend', 'genesis', 'galecrescent', 'pyrebeast', 'skyspiral', 'thunderfang', 'hundredpalms', 'tidewyrm', 'blackpyre', 'gravemoon', 'stormdrake', 'abyssorbs', 'heavenbreak', 'whiteout', 'stillwind']);
  });

  it('Lightning Step puts you on the far side of them', () => {
    const { sim, foes } = knot(8, 1);
    const z0 = sim.player.z;
    cast(sim, 'lightningstep', 1.5);
    expect(sim.player.z).toBeLessThan(foes[0].z);
    expect(z0 - sim.player.z).toBeGreaterThan(8);
    expect(taken(foes)).toBeGreaterThan(0);
  });

  it('Sanctuary mends you while you stand in it, and burns them', () => {
    const { sim, foes } = knot(4);
    sim.player.hp = 1;
    sim.player.safe = 99;
    cast(sim, 'sanctuary');
    expect(sim.player.hp).toBeGreaterThan(stats.power * SPELLS.sanctuary.potency * 0.6);
    expect(taken(foes)).toBeGreaterThan(0);
  });

  it('Stone Bulwark shields you and throws back whoever was close', () => {
    const { sim, foes } = knot(3);
    cast(sim, 'bulwark', 0.5);
    expect(sim.player.shield).toBeGreaterThan(0);
    expect(taken(foes)).toBeGreaterThan(0);
  });

  // (Each of the four that are thrown in passing, when it's what comes up: what the one it was meant for takes, in shares of your power.)
  it.each<[Blood, number, number]>([['O+', 2, 7], ['A+', 3, 5], ['B+', 2.5, 9], ['O−', 0, 0]])('Blood Draw, %s', (type, least, most) => {
    const { sim, foes } = knot(9);
    let up = false;
    sim.player.hp = stats.maxHp;
    sim.player.safe = 99;
    let low = stats.maxHp;
    let shield = 0;
    cast(sim, 'blooddraw', 7, () => {
      const a = sim.acts?.find((o) => o.id === 'blooddraw');
      if (a && !up) {
        a.c.count = BLOODS.indexOf(type);
        a.c.dur = 1e3;
        up = true;
      }
      if (a && a.c.t > 6) a.c.dur = 0;
      low = Math.min(low, sim.player.hp);
      shield = Math.max(shield, sim.player.shield);
    });
    expect(up).toBe(true);
    // (It has its price.)
    expect(low).toBeLessThan(stats.maxHp * 0.95);
    const hurt = (1e5 - foes[0].hp) / stats.power;
    expect(hurt).toBeGreaterThanOrEqual(least);
    expect(hurt).toBeLessThanOrEqual(most);
    if (type === 'O−') expect(shield).toBeGreaterThan(0);
    if (type === 'O−') expect(sim.player.hp).toBeGreaterThan(low);
  });

  // (And the rare ones, that the world stops for: each as it's shown to somebody playtesting, the rarest first.)
  it.each([['AB−', 60, 'blood.last'], ['B−', 34, 'blood.undertow'], ['AB+', 26, 'blood.tree'], ['A−', 22, 'blood.scythes']] as const)('Blood Draw stops the world for %s', (type, worth, name) => {
    const { sim, foes } = knot(9);
    const far = { ...foes[0], uid: 9999, x: sim.player.x + 45, hp: 1e5 };
    sim.units = [...foes, far];
    sim.lots = BLOODS.length - 1 - BLOODS.indexOf(type);
    sim.player.safe = 1e4;
    sim.player.hp = stats.maxHp / 2;
    const ids = new Set<string>();
    cast(sim, 'blooddraw', 17, () => sim.cut && ids.add(sim.cut.id));
    expect([...ids]).toEqual([name]);
    expect(sim.cut).toBeNull();
    for (const u of foes) {
      const hurt = (1e5 - u.hp) / stats.power;
      expect(hurt).toBeGreaterThanOrEqual(worth * 0.99);
      expect(hurt).toBeLessThanOrEqual(worth * 1.6);
    }
    // (The rarest is for everyone there is; and one of them gives you some of it back.)
    expect(far.hp < 1e5).toBe(type === 'AB−');
    if (type === 'AB+') expect(sim.player.hp).toBeGreaterThan(stats.maxHp * 0.9);
  });

  it('Blood Draw is over when it is over, and never takes the last of your health', () => {
    for (let seed = 0; seed < 6; seed++) {
      const { sim } = knot(9);
      let s = seed * 0.17;
      sim.random = () => (s = (s + 0.37) % 1);
      sim.player.hp = 2;
      sim.player.safe = 99;
      cast(sim, 'blooddraw', 6);
      expect(sim.player.hp).toBeGreaterThanOrEqual(1);
      expect(sim.acts?.length ?? 0).toBe(0);
    }
  });

  it.each([['AB−', 'blood.last', 0.8], ['B−', 'blood.undertow', 6], ['A−', 'blood.scythes', 0.3]] as const)('Blood Draw takes even a warlord up with the rest for %s, and puts it back where it stood', (type, name, high) => {
    const { sim } = knot(4);
    const boss = sim.units.find((u) => u.team === 1)!;
    boss.def = { ...boss.def, kind: 'boss', scale: 2.4 };
    boss.hp = boss.maxHp = 1e6;
    sim.player.safe = 99;
    sim.lots = BLOODS.length - 1 - BLOODS.indexOf(type);
    let top = 0;
    let left: { x: number; y: number; z: number; hx: number; hy: number; hz: number } | null = null;
    cast(sim, 'blooddraw', 17, () => {
      const v = sim.cut?.victims.find((o) => o.u === boss);
      if (!v || sim.cut?.id !== name) return;
      top = Math.max(top, boss.y - v.hy);
      left = { x: boss.x, y: boss.y, z: boss.z, hx: v.hx, hy: v.hy, hz: v.hz };
    });
    expect(left).toBeTruthy();
    expect(top).toBeGreaterThan(high);
    expect(Math.hypot(left!.x - left!.hx, left!.y - left!.hy, left!.z - left!.hz)).toBeLessThan(0.1);
  });

  it('Grasping Dark gives you back some of what it takes', () => {
    const { sim } = knot(8);
    sim.player.hp = 1;
    sim.player.safe = 99;
    cast(sim, 'graspingdark');
    expect(sim.player.hp).toBeGreaterThan(1);
  });
});
