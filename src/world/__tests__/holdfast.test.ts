/* Holdfast: whoever it fells leaves their sword and helmet on the ball, and it's the heavier for it all fight. */
import { describe, expect, it } from '@jest/globals';
import { STAFFS } from '../../engine/content';
import { battleStats } from '../../engine/game';
import type { Loadout, StaffId } from '../../engine/types';
import { IRON_MOST, weighed } from '../flailblows';
import { makeInput } from '../input';
import { makeBattleSim, type Sim, startAct, step } from '../sim';

const using = (staff: StaffId): Loadout => ({ staff, outfit: 'wizard', spells: ['firebolt'] });
const statsOf = (staff: StaffId) => battleStats({ level: 1, loadout: using(staff) });
function field(at: [number, number][], hp = 1) {
  const sim = makeBattleSim('border', 5, statsOf('holdfast'));
  const foes = sim.units.filter((u) => u.team === 1 && u.def.kind === 'soldier').slice(0, at.length);
  sim.units = foes;
  sim.arena.obstacles.length = 0;
  foes.forEach((f, i) => {
    Object.assign(f, { x: sim.player.x + at[i][0], z: sim.player.z - at[i][1], state: 'windup', timer: 999, hp, maxHp: 100 });
    f.y = sim.arena.heightAt(f.x, f.z);
  });
  return { sim, foes };
}
const run = (sim: Sim, seconds: number, cast = false, staff: StaffId = 'holdfast') => {
  const input = makeInput();
  input.cast = cast;
  for (let i = 0; i < seconds * 30; i++) step(sim, input, statsOf(staff), using(staff), 1 / 30);
};
const strike = (sim: Sim, id: string, pow = 60) => startAct(sim, id, 'earth', { pow, yaw: Math.PI, x: sim.player.x, z: sim.player.z - 8, y: sim.player.y, rad: 1 });

describe('Holdfast', () => {
  it('takes something off everybody it fells, up to all it can hold', () => {
    const { sim, foes } = field([[0, 3], [0.8, 3.2], [-0.8, 3.2]]);
    run(sim, 0.7, true);
    expect(foes.filter((f) => f.state === 'dead').length).toBe(3);
    expect(sim.player.iron).toBe(3);
    sim.player.iron = IRON_MOST;
    Object.assign(foes[0], { state: 'windup', timer: 999, hp: 1 });
    strike(sim, 'dash.flail');
    run(sim, 0.4);
    expect(sim.player.iron).toBe(IRON_MOST);
  });

  it('has its chain on the end of the haft all through its special move, and not in the hand with his head in the way', () => {
    const { sim } = field([[0, 9]], 1e5);
    sim.player.surge = 1;
    const input = makeInput();
    input.special = true;
    step(sim, input, statsOf('holdfast'), using('holdfast'), 1 / 30);
    let seen = 0;
    for (let i = 0; i < 600 && sim.cut; i++) {
      // (As the drawing would have it: the haft held up and out to one side.)
      Object.assign(sim.cut, { hand: { x: 0.3, y: 1.6, z: 0 }, tip: { x: 0.9, y: 2.6, z: 0.2 } });
      step(sim, makeInput(), statsOf('holdfast'), using('holdfast'), 1 / 30);
      const chain = sim.cut?.props.find((q) => q.kind === 'ironchain' && q.a > 0);
      // (All but the one that hangs from the ball, over the clouds.)
      if (!chain || !sim.cut || chain.y > sim.player.y + 20) continue;
      seen++;
      expect(Math.hypot(chain.x - sim.player.x - 0.9, chain.y - sim.player.y - 2.6, chain.z - sim.player.z - 0.2)).toBeLessThan(0.05);
    }
    expect(seen).toBeGreaterThan(60);
  });

  it('is the heavier for it: the same blow does more', () => {
    const dealt = [0, IRON_MOST].map((iron) => {
      const { sim, foes } = field([[0, 3]], 5000);
      sim.player.iron = iron;
      run(sim, 0.5, true);
      return 5000 - foes[0].hp;
    });
    expect(weighed(0)).toBe(1);
    expect(dealt[1] / dealt[0]).toBeGreaterThan(1.2);
  });

  it('loses it all when it’s put away', () => {
    const { sim } = field([[0, 30]]);
    sim.player.iron = 12;
    run(sim, 0.2, false, 'worldbreaker');
    expect(sim.player.iron).toBe(0);
  });

  it('brings back whoever it’s thrown through', () => {
    const { sim, foes } = field([[0, 9]], 5000);
    foes[0].maxHp = 5000;
    strike(sim, 'heavy.flail');
    run(sim, 1.2);
    expect(foes[0].hp).toBeLessThan(5000);
    expect(Math.hypot(foes[0].x - sim.player.x, foes[0].z - sim.player.z)).toBeLessThan(5);
  });

  it('says where the ball is only while a blow has it', () => {
    const { sim } = field([[0, 30]]);
    strike(sim, 'heavy.flail');
    run(sim, 0.2);
    expect(sim.player.ball).toBeTruthy();
    run(sim, 2);
    expect(sim.player.ball).toBeNull();
  });

  it('is Nan’s to tell you of, and nobody sells it', () => {
    expect(STAFFS.holdfast).toMatchObject({ from: 'quest', price: 0, kind: 'flail' });
  });
});

describe('Drakmoor’s gate', () => {
  it('is shut till Dunstan’s let go of it, and then it isn’t', () => {
    const sim = makeBattleSim('chainhouse', 3, statsOf('worldbreaker'));
    const { shut, hunt } = sim.battle!;
    expect(shut!.every((o) => !o.broken)).toBe(true);
    expect(Math.hypot(hunt!.lair.x - shut![1].x, hunt!.lair.z - shut![1].z)).toBeLessThan(18);
    Object.assign(sim.player, { x: hunt!.lair.x, z: hunt!.lair.z + 6 });
    const go = (s: number) => {
      for (let i = 0; i < s * 30; i++) {
        sim.player.hp = 9e5;
        step(sim, makeInput(), statsOf('worldbreaker'), using('worldbreaker'), 1 / 30);
      }
    };
    go(6);
    const { who } = sim.battle!.hunt!;
    expect(who).toBeTruthy();
    for (let i = 0; i < 40 && !sim.battle!.hunt!.over; i++) {
      for (const u of sim.units) if (u.team === 1 && u !== who) u.hp = Math.min(u.hp, 1);
      who!.hp = Math.min(who!.hp, who!.maxHp * 0.4);
      startAct(sim, 'dash.flail', 'earth', { pow: 9000, yaw: 0, x: who!.x, z: who!.z, y: who!.y, rad: 3 });
      Object.assign(sim.player, { x: who!.x + 2, z: who!.z });
      go(0.6);
    }
    expect(sim.battle!.hunt!.over).toBe(true);
    expect(shut!.every((o) => o.broken)).toBe(true);
  });
});
