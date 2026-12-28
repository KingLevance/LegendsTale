/* Krampus (see krampus.ts): who he comes for, and what becomes of them and of everybody else in the snow. */
import { describe, expect, it } from '@jest/globals';
import { SPELLS } from '../../engine/content';
import { battleStats } from '../../engine/game';
import type { Loadout } from '../../engine/types';
import { hisHeight } from '../krampus';
import { GRUDGE } from '../snowfield';
import { bossAt, F, KRAMPUS as K, krampusAt, posedAt, STOMPS, takenAt, TAKE, TAKES, treadAt } from '../krampusway';
import { LINES, type Pose, Score, SPRUNG } from '../snowway';
import { makeInput } from '../input';
import { makeBattleSim, step } from '../sim';

const loadout: Loadout = { staff: 'wand', outfit: 'wizard', spells: ['whiteout', 'frostnova', 'spark'] };
const stats = battleStats({ level: 1, loadout });
const HP = 1e6;

/** Whiteout, thrown at a crowd right in front, with a boss `off` behind them. */
function thrown(crowd: number, off = 12, scale = 2.4, hp = HP) {
  const sim = makeBattleSim('border', 5, stats);
  const { def } = sim.units.find((u) => u.team === 1 && u.def.kind !== 'brute' && u.def.kind !== 'boss')!;
  const foes = sim.units.filter((u) => u.team === 1).slice(0, crowd + 1);
  sim.units = foes;
  sim.arena.obstacles.length = 0;
  foes.forEach((u, i) => {
    Object.assign(u, { def: i ? def : { ...def, kind: 'boss', scale }, x: sim.player.x + (i ? (i % 4) - 1.5 : 1), z: sim.player.z - (i ? 6 + Math.floor(i / 4) : 6 + off), state: 'windup', timer: 999, hp, maxHp: hp, element: undefined });
    u.y = sim.arena.heightAt(u.x, u.z);
  });
  const input = makeInput();
  sim.player.mana = 999;
  input.spells[0] = true;
  const seen: { s: number; frozen: number; boss: [number, number, number]; first: boolean }[] = [];
  for (let i = 0; i < 30 * 40; i++) {
    step(sim, input, stats, loadout, 1 / 30);
    const c = sim.cut;
    if (c) seen.push({ s: c.t - 4.4, frozen: c.victims.filter((v) => v.iced).length, boss: [foes[0].x, foes[0].y, foes[0].z], first: c.victims[0].u === foes[0] });
    else if (seen.length) break;
  }
  return { sim, foes, seen };
}

describe('Krampus', () => {
  it('comes for the boss, though it was thrown at somebody nearer', () => {
    const { foes, seen } = thrown(5);
    expect(seen.length).toBeGreaterThan(300);
    expect(seen.every((f) => f.first)).toBe(true);
    const worth = SPELLS.whiteout.potency * 1.75 * GRUDGE * stats.power;
    expect(HP - foes[0].hp).toBeGreaterThan(worth * 0.7);
    // (It's the boss he's come for: the others get what they always did.)
    for (const u of foes.slice(1)) expect(HP - u.hp).toBeLessThan((HP - foes[0].hp) * 0.8);
  });

  it('the rest of them are frozen till the last blow, and it goes through every one', () => {
    const { foes, seen } = thrown(16);
    const during = seen.filter((f) => f.s > 0.5 && f.s < K.blow - 0.1);
    expect(during.every((f) => f.frozen >= 1)).toBe(true);
    expect(seen.filter((f) => f.s > K.blow + 0.1).every((f) => f.frozen === 0)).toBe(true);
    const worth = SPELLS.whiteout.potency * 1.75 * stats.power;
    for (const u of foes) expect(HP - u.hp).toBeGreaterThan(worth * 0.4);
  });

  it('nobody falls before it', () => {
    const { foes, seen } = thrown(3, 8, 2.4, 40);
    expect(foes.every((u) => u.state === 'dead')).toBe(true);
    expect(seen[seen.length - 1].s).toBeGreaterThan(K.end - 0.2);
  });

  it('the boss goes where he’s hit to, and nowhere all at once', () => {
    const { seen } = thrown(0);
    for (let i = 1; i < seen.length; i++) {
      if (seen[i].s < 0.1) continue;
      expect(Math.hypot(seen[i].boss[0] - seen[i - 1].boss[0], seen[i].boss[2] - seen[i - 1].boss[2])).toBeLessThan(2);
    }
  });

  it('every time he’s gone, he’s there again off the ground and already on his way in', () => {
    for (const [from, hit] of [[K.back, K.one], [K.there, K.two], [K.over, K.three], [K.again, K.drop]]) {
      expect(hit - from).toBeLessThan(0.8);
      let was = Infinity;
      for (let s = from + 0.05; s <= hit; s += 0.05) {
        const [him, it] = [krampusAt(s), bossAt(hit)];
        const off = Math.hypot(him.x - it.x, him.y - it.y - 2, him.z - it.z);
        expect(him.y).toBeGreaterThan(0.4);
        // (Never stood waiting: nearer all the while, and most of it at the last.)
        expect(off).toBeLessThan(was);
        was = off;
      }
    }
  });

  const along = (p: { x: number; z: number }) => p.x * F[0] + p.z * F[1];
  it('on his feet, he goes nowhere but by a step: one hoof’s always down, and it stays where it is', () => {
    const DT = 0.01;
    for (const [from, to] of [[K.drop + 0.34, K.blow - 0.14], [K.clash + 0.01, K.miss - 0.02]]) {
      let moved = 0;
      for (let s = from; s < to; s += DT) {
        const [a, b] = [krampusAt(s), krampusAt(s + DT)];
        const [p, q] = [treadAt(s), treadAt(s + DT)];
        // (He faces back along it, and a foot's ahead of him in his own heights.)
        const slid = (foot: 'l' | 'r') => Math.abs(b.x * F[0] + b.z * F[1] - q[foot][1] * 5 - (a.x * F[0] + a.z * F[1] - p[foot][1] * 5));
        const down = (['l', 'r'] as const).filter((f) => p[f][0] < 0.004 && q[f][0] < 0.004);
        expect(Math.min(...down.map(slid), 9)).toBeLessThan(0.03);
        moved += Math.hypot(b.x - a.x, b.z - a.z);
      }
      expect(moved).toBeGreaterThan(0.2);
    }
    expect(Math.max(...STOMPS.map(({ t }) => treadAt(t + 0.07).sink))).toBeGreaterThan(0.05);
  });

  it('what he hits goes the way he’s hitting, and he keeps to his own side of it after', () => {
    expect(along(krampusAt(K.one - 0.1))).toBeLessThan(along(bossAt(K.one)));
    expect(along(bossAt(K.two))).toBeGreaterThan(along(bossAt(K.one)) + 5);
    expect(along(krampusAt(K.two - 0.1))).toBeGreaterThan(along(bossAt(K.two)));
    expect(along(bossAt(K.three))).toBeLessThan(along(bossAt(K.two)));
    for (let s = K.lands; s < K.blow - 0.1; s += 0.05) expect(along(krampusAt(s))).toBeGreaterThan(along(bossAt(s)) + 0.9);
  });

  it('what the snow does to the boss, the boss goes along with: off his feet, over on his back, and flat', () => {
    const top = bossAt(K.lash - 0.05);
    expect(top.y).toBeGreaterThan(3);
    expect(top.spin).toBeLessThan(-1.5);
    expect(bossAt(K.land).y).toBeLessThan(0.1);
    expect(bossAt(K.land + 0.05).spin).toBeLessThan(-1.3);
    expect(bossAt(K.held).spin).toBeCloseTo(0, 5);
  });

  it('hits from as far off as his arm is long, and not from inside of it', () => {
    for (const t of [K.clash, K.blow]) expect(along(krampusAt(t)) - along(bossAt(t))).toBeGreaterThan(2.7);
  });

  it('goes home over the boss’s head, and not through him', () => {
    let nearest = Infinity;
    let y = 0;
    for (let s = K.dash; s <= K.bag; s += 0.01) {
      const [him, it] = [krampusAt(s), bossAt(s)];
      const off = Math.abs(along(him) - along(it));
      if (off < nearest) [nearest, y] = [off, him.y];
    }
    expect(y).toBeGreaterThan(3);
  });

  it('takes home a boss that was finished by it: into the sack, and nothing left lying there', () => {
    const { foes, seen } = thrown(3, 12, 2.4, 1);
    expect([foes[0].state, foes[0].sacked]).toEqual(['dead', true]);
    // (And it goes on for as long as that takes; with one that isn't, it doesn't.)
    const other = thrown(3);
    expect(other.foes[0].sacked).toBeFalsy();
    expect(seen[seen.length - 1].s - other.seen[other.seen.length - 1].s).toBeGreaterThan(TAKES - 0.6);
    // (In at the neck of it, and small enough to go.)
    expect(takenAt(K.lift + TAKE.in).size).toBeLessThan(0.15);
  });

  it('there’s somewhere for every joint of him to be, the whole way through, either way it goes', () => {
    const score = new Score(LINES.krampus, SPRUNG.krampus);
    const lost: string[] = [];
    for (const taken of [false, true])
      for (let t = 0; t < K.end + (taken ? TAKES : 0); t += 1 / 60) {
        const at = posedAt(t, taken);
        for (const n of ['tip', 'hips', 'spine', 'chest', 'head', 'r', 'l', 'hr', 'hl', 'fl', 'fr', 'go'] as (keyof Pose)[]) for (const i of [0, 1, 2]) if (!Number.isFinite(score.of(n, i, at))) lost.push(`${n}${i} ${t.toFixed(2)}`);
        for (const n of ['y', 'run', 'tall', 'jaw', 'hold', 'flare'] as (keyof Pose)[]) if (!Number.isFinite(score.get(n, at))) lost.push(`${n} ${t.toFixed(2)}`);
        if (!Object.values(krampusAt(t, taken)).every(Number.isFinite)) lost.push(`where ${t.toFixed(2)}`);
      }
    expect(lost).toEqual([]);
  });

  it('is the bigger of the two, but not by much', () => {
    for (const boss of [3, 4.8, 6]) {
      expect(hisHeight(boss)).toBeGreaterThan(boss);
      expect(hisHeight(boss)).toBeLessThan(boss * 1.25);
    }
  });

  it('he’s only ever in two places with nothing between while there’s nothing of him to see', () => {
    for (let s = 0; s < K.end; s += 1 / 60) {
      const [a, b] = [krampusAt(s), krampusAt(s + 1 / 60)];
      if (Math.max(a.step, b.step) > 0.8) continue;
      expect(Math.hypot(a.x - b.x, a.z - b.z, a.y - b.y)).toBeLessThan(1);
      expect(bossAt(s).y).toBeGreaterThanOrEqual(0);
    }
  });
});
