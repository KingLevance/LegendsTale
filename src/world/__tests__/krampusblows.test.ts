/* What Krampus's blows weigh (see BLOWS in krampusway.ts): how long all of it stands still on each, and that nothing's owed for it. */
import { describe, expect, it } from '@jest/globals';
import { battleStats } from '../../engine/game';
import type { Loadout } from '../../engine/types';
import { type Cut, wind } from '../cutaway';
import { BLOWS, HELD, KRAMPUS as K } from '../krampusway';
import { makeInput } from '../input';
import { makeBattleSim, step } from '../sim';

const loadout: Loadout = { staff: 'wand', outfit: 'wizard', spells: ['whiteout', 'frostnova', 'spark'] };
const stats = battleStats({ level: 1, loadout });
const HP = 1e6;

/** Whiteout at a boss and a few more, with the holds or without: each time anybody's hurt, when and by how much; and all that's heard. */
function thrown(held: boolean, scale = 2.4) {
  const sim = makeBattleSim('border', 5, stats);
  const { def } = sim.units.find((u) => u.team === 1 && u.def.kind !== 'brute' && u.def.kind !== 'boss')!;
  const foes = sim.units.filter((u) => u.team === 1).slice(0, 5);
  sim.units = foes;
  sim.arena.obstacles.length = 0;
  foes.forEach((u, i) => {
    Object.assign(u, { def: i ? def : { ...def, kind: 'boss', scale }, x: sim.player.x + (i ? (i % 4) - 1.5 : 1), z: sim.player.z - (i ? 6 + Math.floor(i / 4) : 18), state: 'windup', timer: 999, hp: HP, maxHp: HP, element: undefined });
    u.y = sim.arena.heightAt(u.x, u.z);
  });
  const input = makeInput();
  sim.player.mana = 999;
  input.spells[0] = true;
  const hurt: [who: number, by: number][] = [];
  const when: number[] = [];
  const heard: string[] = [];
  const was = foes.map((u) => u.hp);
  let [frames, began] = [0, false];
  for (let i = 0; i < 60 * 40; i++) {
    if (sim.cut && !held) sim.cut.holds = undefined;
    sim.cues.length = 0;
    step(sim, input, stats, loadout, 1 / 60);
    if (sim.cut) for (const q of sim.cues) if (q.type === 'sound') heard.push(q.id);
    if (sim.cut) [frames, began] = [frames + 1, true];
    else if (began) break;
    foes.forEach((u, n) => {
      if (u.hp === was[n]) return;
      hurt.push([n, Math.round((was[n] - u.hp) * 1000) / 1000]);
      when.push(sim.cut ? sim.cut.t - 4.4 : -1);
      was[n] = u.hp;
    });
  }
  return { hurt, when, heard, secs: frames / 60 };
}

describe('Krampus’s blows', () => {
  it('a light one’s a moment, a heavy one’s longer, and the last is the longest', () => {
    const of = (t: number) => BLOWS.find((b) => b.t === t)!;
    for (const k of ['hard', 'hold'] as const) {
      expect(of(K.clash)[k]).toBeLessThan(of(K.one)[k]);
      expect(of(K.one)[k]).toBeLessThan(of(K.three)[k]);
      expect(of(K.three)[k]).toBeLessThan(of(K.blow)[k]);
    }
    expect(HELD).toBeLessThanOrEqual(0.6 + 1e-9);
  });

  it('whatever the phone, the clock stops right on each, for as long as it says', () => {
    for (const fps of [20, 30, 47, 60, 120]) {
      const c: Pick<Cut, 't' | 'holds' | 'still' | 'held'> = { t: 0, holds: BLOWS.filter((b) => b.hold).map((b) => [b.t, b.hold] as const) };
      const on = new Set<number>();
      let [real, held] = [0, 0];
      while (c.t < 20) {
        wind(c, 1 / fps, 1);
        real += 1 / fps;
        held += c.held! / fps;
        on.add(c.t);
      }
      for (const [at] of c.holds!) expect(on.has(at)).toBe(true);
      expect(held).toBeCloseTo(HELD, 6);
      expect(real - c.t).toBeCloseTo(HELD, 6);
    }
  });

  it('nobody’s hurt more, less, oftener or in any other order for it, big or small', () => {
    for (const scale of [1.5, 2.4, 3.4]) {
      const [a, b] = [thrown(true, scale), thrown(false, scale)];
      expect(b.hurt.length).toBeGreaterThan(8);
      expect(a.hurt).toEqual(b.hurt);
      expect(b.heard.length).toBeGreaterThan(8);
      expect(a.heard).toEqual(b.heard);
      expect(a.secs - b.secs).toBeLessThan(0.65);
      a.when.forEach((t, i) => expect(Math.abs(t - b.when[i])).toBeLessThan(0.05));
    }
  });
});
