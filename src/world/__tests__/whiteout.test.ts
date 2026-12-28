/* Whiteout (see whiteout.ts): who's counted, what comes for how many, and what it does to them. */
import { describe, expect, it, jest } from '@jest/globals';
import { SPELLS } from '../../engine/content';
import { battleStats } from '../../engine/game';
import type { Loadout } from '../../engine/types';
import { cutDef } from '../cutaway';
import { makeInput } from '../input';
import { propsOf } from '../ready';
import { makeBattleSim, step } from '../sim';
import { GRUDGE, freshSnow, LIES, melt, MELTS, SNOW_REACH, SNOW_TIERS, snowComes, snowCount, snowTier } from '../snowfield';
import { KRAMPUS, posedAt, TAKES } from '../krampusway';
import { LINES, LONG, Score, shineAt, YETI } from '../snowway';

const { readFileSync } = jest.requireActual<{ readFileSync(path: string, as: string): string }>('fs');
const loadout: Loadout = { staff: 'wand', outfit: 'wizard', spells: ['whiteout', 'frostnova', 'spark'] };
const stats = battleStats({ level: 1, loadout });
const HP = 1e6;

/** Whiteout, thrown at so many foes `dist` off (all of them small, or the first of them a boss of the size given). */
function thrown(n: number, boss = 0, dist = 10) {
  const sim = makeBattleSim('border', 5, stats);
  const { def } = sim.units.find((u) => u.team === 1 && u.def.kind !== 'brute' && u.def.kind !== 'boss')!;
  const foes = sim.units.filter((u) => u.team === 1).slice(0, n);
  sim.units = foes;
  sim.arena.obstacles.length = 0;
  foes.forEach((u, i) => {
    const r = i ? 1.2 * Math.sqrt(i) + 0.6 : 0;
    Object.assign(u, { def: boss && !i ? { ...def, kind: 'boss', scale: boss } : def, x: sim.player.x + Math.cos(i * 2.4) * r, z: sim.player.z - dist + Math.sin(i * 2.4) * r, state: 'windup', timer: 999, hp: HP, maxHp: HP, element: undefined });
    u.y = sim.arena.heightAt(u.x, u.z);
  });
  const input = makeInput();
  sim.player.mana = 999;
  input.spells[0] = true;
  let note = '';
  let long = 0;
  let lifted = 0;
  for (let i = 0; i < 24 * 30; i++) {
    step(sim, input, stats, loadout, 1 / 30);
    if (sim.cut) {
      note = sim.cut.note ?? note;
      long = sim.cut.t;
      lifted = Math.max(lifted, foes[0].y - sim.arena.heightAt(foes[0].x, foes[0].z));
    } else if (long) break;
  }
  return { sim, note, long, lifted, least: Math.min(...foes.map((u) => HP - u.hp)) / stats.power, most: Math.max(...foes.map((u) => HP - u.hp)) / stats.power };
}

describe('Whiteout', () => {
  it('sends for something greater the more there are of them', () => {
    const kinds = [1, 2, 3, 5, 6, 9, 10, 40].map((n) => SNOW_TIERS[snowTier(n)].kind);
    expect(kinds).toEqual(['snowman', 'snowman', 'snowwolf', 'snowwolf', 'yeti', 'yeti', 'mammoth', 'mammoth']);
    // (Krampus is after them: he doesn't come for a number.)
    for (let i = 1; i < SNOW_TIERS.length - 1; i++) {
      expect(SNOW_TIERS[i].from).toBeGreaterThan(SNOW_TIERS[i - 1].from);
      expect(SNOW_TIERS[i].power).toBeGreaterThan(SNOW_TIERS[i - 1].power);
      expect(SNOW_TIERS[i].blast).toBeGreaterThan(SNOW_TIERS[i - 1].blast);
    }
    expect(SNOW_TIERS[snowTier(0)].kind).toBe('snowman');
    expect(SNOW_REACH).toBeGreaterThanOrEqual(SPELLS.whiteout.radius);
  });

  it('counts the great as several; and sends Krampus for a boss, however many are with him', () => {
    const foe = (kind: 'boss' | 'brute' | 'grunt', scale = 1) => ({ x: 0, z: 0, def: { kind, scale } }) as Parameters<typeof snowCount>[0][number];
    expect(snowCount([foe('brute')])).toBe(2);
    const comes = (...of: Parameters<typeof snowComes>[0]) => SNOW_TIERS[snowComes(of)].kind;
    expect(comes(foe('brute'), foe('grunt'))).toBe('snowwolf');
    expect(comes(foe('boss', 1))).toBe('krampus');
    expect(comes(...Array.from({ length: 30 }, () => foe('grunt')), foe('boss', 2.4))).toBe('krampus');
  });

  it('says how many there were and what came, and takes as long as that one needs', () => {
    for (const [n, i] of [[2, 0], [4, 1], [7, 2], [11, 3]]) {
      const { note, long } = thrown(n);
      expect(note).toContain(String(n));
      expect(note).toContain(SNOW_TIERS[i].name);
      expect(long).toBeCloseTo(4.4 + LONG[SNOW_TIERS[i].kind], 0);
    }
  });

  it('hurts every one of them about as much as it says, and more the greater what comes', () => {
    let last = 0;
    for (const [n, i] of [[2, 0], [4, 1], [7, 2], [11, 3]]) {
      const { least, most } = thrown(n);
      const worth = SPELLS.whiteout.potency * SNOW_TIERS[i].power;
      expect(least).toBeGreaterThan(worth * 0.7);
      expect(most).toBeLessThan(worth * 1.6);
      expect(least).toBeGreaterThan(last);
      last = least;
    }
  });

  it('hits a boss as hard, near or far, whatever his size', () => {
    for (const [size, dist] of [[1, 3], [2.4, 14], [4, 9]]) {
      const { least, most, note, long } = thrown(1, size, dist);
      expect(note).toContain('Krampus');
      expect(long).toBeCloseTo(4.4 + LONG.krampus, 0);
      expect(least).toBeGreaterThan(SPELLS.whiteout.potency * 1.75 * GRUDGE * 0.7);
      expect(most).toBeLessThan(SPELLS.whiteout.potency * 1.75 * GRUDGE * 1.6);
    }
  });

  it('lies a while once the fight goes on, then melts away', () => {
    const { sim } = thrown(2);
    expect(sim.snow?.deep).toBeGreaterThan(0.95);
    const s = { ...freshSnow(0, 0), deep: 1, fall: 1 };
    for (let t = 0; t < LIES - 1; t += 0.1) expect(melt(s, 0.1)).toBe(true);
    expect(s.deep).toBe(1);
    expect([s.fall, s.heap]).toEqual([0, 0]);
    let was = s.deep;
    for (let t = 0; t < MELTS + 2 && melt(s, 0.1); t += 0.1) {
      expect(was - s.deep).toBeLessThan(0.02);
      was = s.deep;
    }
    expect(melt(s, 0.1)).toBe(false);
  });

  it('has them move from place to place without a jump', () => {
    for (const [kind, line] of Object.entries(LINES)) {
      const score = new Score(line);
      expect(line[line.length - 1][0]).toBeLessThanOrEqual((kind === 'krampus' ? posedAt(KRAMPUS.end + TAKES, true) : LONG[kind as keyof typeof LONG]) + 0.01); // (he has another ending kept after his own)
      const names = new Set(line.flatMap(([, p]) => Object.entries(p).flatMap(([k, v]) => (Array.isArray(v) ? v.map((_, i) => [k, i] as const) : [[k, -1] as const]))));
      for (const [k, i] of names)
        // (Its head is on or it's off.)
        if (k !== 'off') for (let t = 0; t < LONG[kind as keyof typeof LONG]; t += 1 / 60) {
          const at = (x: number) => (i < 0 ? score.get(k as never, x) : score.of(k as never, i, x));
          expect(Number.isFinite(at(t))).toBe(true);
          expect(Math.abs(at(t + 1 / 60) - at(t))).toBeLessThan(0.4);
        }
    }
  });

  // (A kind of thing in it and not in the list is a stall the first time it's drawn.)
  it('has all it’s made of ready beforehand', () => {
    const asked = new Set([...['whiteout', 'krampus'].map((f) => readFileSync(`src/world/${f}.ts`, 'utf8')).join('\n').matchAll(/\bprop(?:To)?\([^,]+(?:\([^)]*\)[^,]*)?, '(\w+)'/g)].map((m) => m[1]));
    expect(Object.keys(Object.fromEntries(propsOf('wand', ['whiteout']))).sort()).toEqual([...asked].sort());
    expect(cutDef('whiteout')).toBeTruthy();
  });

  it('lights each of them up as it goes, by a wave at a time, and never puts it out before it’s gone', () => {
    for (const kind of ['snowman', 'yeti', 'mammoth'] as const) {
      let was = 0;
      let waves = 0;
      let far = 9;
      for (let t = 0; t <= LONG[kind]; t += 1 / 60) {
        const { spirit, wave, force } = shineAt(kind, t);
        expect(spirit).toBeGreaterThanOrEqual(was - 1e-9);
        expect(spirit).toBeLessThanOrEqual(1.01);
        if (force > 0 && (wave < far || far === 0)) waves++;
        far = force > 0 ? wave : 9;
        was = spirit;
      }
      expect(was).toBeGreaterThan(kind === 'snowman' ? 0.5 : 0.98);
      expect(waves).toBeGreaterThan(4);
    }
    // (The yeti: a part of it with every blow on its chest.)
    const after = YETI.beat.map((b) => shineAt('yeti', b + 0.15).spirit);
    after.slice(1).forEach((a, i) => expect(a).toBeGreaterThan(after[i] + 0.08));
  });
});
