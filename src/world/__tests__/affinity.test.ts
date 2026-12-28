/* What beats what, where the blows land (see engine/affinity.ts). */
import { describe, expect, it } from '@jest/globals';
import { CLASH, HURTS_LESS, HURTS_MORE, MATCH, STRONG, WEAK } from '../../engine/affinity';
import { battleStats, newGame } from '../../engine/game';
import type { Element, Loadout } from '../../engine/types';
import { makeInput } from '../input';
import { makeBattleSim, startCut, step, type Pop, type Sim, type Unit } from '../sim';

const gear = (over: Partial<Loadout>): Loadout => ({ staff: 'emberrod', outfit: 'wizard', spells: [null, null, null], ...over });
/** You, and one Champion a few steps off who's got health to spare and doesn't move. */
function pair(loadout: Loadout, element: Element | undefined) {
  const stats = battleStats({ ...newGame(1, 'Bot', 'fire').hero, level: 20, loadout });
  const sim = makeBattleSim('border', 3, stats);
  const u = sim.units.find((o) => o.team === 1 && o.def.kind === 'brute')!;
  sim.units = [u];
  const p = sim.player;
  p.travel = null;
  Object.assign(u, { element, hp: 1e6, maxHp: 1e6, x: p.x, z: p.z - 4, stun: 1e6, state: 'move' });
  u.y = sim.arena.heightAt(u.x, u.z);
  sim.arena.obstacles = [];
  return { sim, u, stats, input: Object.assign(makeInput(), { camYaw: 0 }) };
}
/** The harm done by whatever `press` asks for, over a few seconds. */
function harm(loadout: Loadout, element: Element | undefined, press: (s: ReturnType<typeof pair>) => void, sec = 4) {
  const it = pair(loadout, element);
  const pops: Pop[] = [];
  press(it);
  for (let t = 0; t < sec; t += 1 / 60) {
    step(it.sim, it.input, it.stats, loadout, 1 / 60);
    Object.assign(it.u, { x: it.sim.player.x, z: it.sim.player.z - 4, burn: 0, stun: 1e6 });
    pops.push(...(it.sim.pops ?? []));
    it.sim.pops = [];
  }
  return { done: 1e6 - it.u.hp, pops };
}

describe('your blows', () => {
  const spell = gear({ spells: ['fireball', null, null] });
  const cast = ({ input }: { input: ReturnType<typeof makeInput> }) => void (input.spells[0] = true);
  const plain = harm(spell, undefined, cast).done;

  it('do more to whoever they’re strong against, and less to whoever they’re weak against', () => {
    expect(plain).toBeGreaterThan(0);
    expect(harm(spell, 'frost', cast).done / plain).toBeCloseTo(STRONG, 1);
    expect(harm(spell, 'shadow', cast).done / plain).toBeCloseTo(WEAK, 1);
    expect(harm(spell, 'earth', cast).done / plain).toBeCloseTo(1, 1);
  });

  it('do more in a form of their own, and less in one they beat', () => {
    expect(harm({ ...spell, outfit: 'wizard' }, undefined, cast).done).toBe(plain);
    const per = (outfit: 'warchief' | 'wildheart') => harm({ ...spell, outfit }, undefined, cast).done / battleStats({ ...newGame(1, 'Bot', 'fire').hero, level: 20, loadout: { ...spell, outfit } }).power;
    const bare = plain / battleStats({ ...newGame(1, 'Bot', 'fire').hero, level: 20, loadout: spell }).power;
    expect(per('warchief') / bare).toBeCloseTo(MATCH, 1);
    expect(per('wildheart') / bare).toBeCloseTo(CLASH, 1);
  });

  it('go for every kind of weapon', () => {
    for (const [staff, good, bad] of [['emberrod', 'wind', 'arcane'], ['manasword', 'fire', 'light'], ['demonblade', 'arcane', 'light'], ['hearthbook', 'frost', 'shadow'], ['worldbreaker', 'storm', 'wind']] as const) {
      const hit = (el?: Element) => harm(gear({ staff }), el, ({ input }) => void (input.cast = true), 3).done;
      const [none, more, less] = [hit(), hit(good), hit(bad)];
      expect(none).toBeGreaterThan(0);
      expect(more / none).toBeCloseTo(STRONG, 1);
      expect(less / none).toBeCloseTo(WEAK, 1);
    }
  });

  it('go for special moves and great spells, once each', () => {
    const special = (el?: Element) => harm(gear({}), el, ({ sim, stats }) => void startCut(sim, stats, gear({}), 0), 14).done;
    const none = special();
    expect(none).toBeGreaterThan(0);
    expect(special('frost') / none).toBeCloseTo(STRONG, 1);
    expect(special('arcane') / none).toBeCloseTo(WEAK, 1);
    const great = gear({ spells: ['hellgate', null, null] });
    const cut = gear({ spells: ['blackpyre', null, null] }); // (shadow)
    for (const [l, good, bad] of [[great, 'wind', 'shadow'], [cut, 'fire', 'storm']] as const) {
      const hit = (el?: Element) => harm(l, el, (s) => (Object.assign(s.sim.player, { mana: 1e4 }), cast(s)), 0.05 + (l === cut ? 16 : 5)).done;
      const bare = hit();
      expect(bare).toBeGreaterThan(0);
      expect(Math.abs(hit(good) / bare - STRONG)).toBeLessThan(0.12);
      expect(Math.abs(hit(bad) / bare - WEAK)).toBeLessThan(0.12);
    }
  });

  it('show it on the numbers, and say so now and then', () => {
    const { pops } = harm(gear({}), 'frost', ({ input }) => void (input.cast = true), 4);
    const hits = pops.filter((n) => n.kind === 'dealt');
    expect(hits.length).toBeGreaterThan(5);
    expect(hits.every((n) => n.fit === 1)).toBe(true);
    const said = hits.filter((n) => n.say).length;
    expect(said).toBeGreaterThan(1);
    expect(said).toBeLessThanOrEqual(4);
    expect(harm(gear({}), undefined, ({ input }) => void (input.cast = true), 1).pops.some((n) => n.fit || n.say)).toBe(false);
  });
});

describe('theirs', () => {
  /** What one arrow of a (motionless) somebody's takes off you. */
  const taken = (outfit: Loadout['outfit'], element?: Element) => {
    const { sim, u, stats, input } = pair(gear({ outfit }), element);
    const p = sim.player;
    p.safe = 0;
    p.hp = stats.maxHp;
    sim.projectiles.push({ id: 999, team: 1, fromPlayer: false, x: p.x, y: p.y + 1.1, z: p.z - 1, vx: 0, vy: 0, vz: 20, damage: 60, radius: 0, element: 'arrow', size: 0.2, life: 1, owner: u.uid });
    for (let i = 0; i < 12; i++) step(sim, input, stats, gear({ outfit }), 1 / 60);
    return stats.maxHp - p.hp;
  };

  it('hurt more from what beats your form, and less from what it beats', () => {
    const none = taken('warchief');
    // (It landed, and it hurt: how much is down to what the form's worth.)
    expect(none).toBeGreaterThan(10);
    expect(taken('warchief', 'shadow') / none).toBeCloseTo(HURTS_MORE, 1);
    expect(taken('warchief', 'frost') / none).toBeCloseTo(HURTS_LESS, 1);
    expect(taken('wizard', 'shadow')).toBeCloseTo(taken('wizard'), 5);
  });
});

describe('who’s what', () => {
  const kinds = (sim: Sim) => {
    const by = new Map<string, Set<Element | undefined>>();
    for (const u of sim.units) if (u.team === 1) by.set(u.def.kind, (by.get(u.def.kind) ?? new Set()).add(u.element));
    return by;
  };
  const stats = battleStats(newGame(1, 'Bot', 'fire').hero);

  it('an army’s of two minds, and the dead are what they were lying in', () => {
    const army = kinds(makeBattleSim('border', 1, stats));
    expect([[...army.get('soldier')!], [...army.get('brute')!]]).toEqual([['fire'], ['earth']]);
    expect([...kinds(makeBattleSim('nest', 1, stats)).get('fiend')!]).toEqual(['frost']);
  });

  it('it stays with them, whoever they’re fighting for', () => {
    const sim = makeBattleSim('border', 1, stats);
    expect(sim.units.filter((u: Unit) => u.team === 0).every((u) => !!u.element)).toBe(true);
  });
});
