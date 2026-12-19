/* A simple bot plays every contract with gear that fits its tier. It guards against the game becoming unwinnable or a
   battle never ending (a foe stuck where nothing can reach it, say). Print the report with BOT_REPORT=1 to tune balance. */
import { describe, expect, it } from '@jest/globals';
import { CONTRACTS } from '../../engine/content';
import { battleStats, newGame } from '../../engine/game';
import { gradeOf, parDps } from '../../engine/grade';
import type { Hero } from '../../engine/types';
import { makeInput } from '../input';
import { deploy, makeBattleSim, step, Unit } from '../sim';

const GEAR: Record<number, Partial<Hero>> = {
  1: {},
  2: { level: 4, loadout: { staff: 'emberrod', robe: 'battlerobe', spells: ['firebolt', 'fireball', 'mend'] } },
  3: { level: 8, loadout: { staff: 'stormcaller', robe: 'runedmantle', spells: ['firebolt', 'fireball', 'chainlightning'] } },
  4: { level: 12, loadout: { staff: 'stormcaller', robe: 'runedmantle', spells: ['meteor', 'fireball', 'chainlightning'] } },
  5: { level: 16, loadout: { staff: 'archstaff', robe: 'regalia', spells: ['meteor', 'fireball', 'chainlightning'] } },
};

/** Stand off from the nearest foe, face it, hold fire, throw spells when ready, blink away when crowded. */
function play(contract: string, hero: Hero, seed: number) {
  const stats = battleStats(hero);
  const sim = makeBattleSim(contract, seed, stats);
  deploy(sim, stats, hero.loadout); // dropped in by portal, as in the game
  const input = makeInput();
  let t = 0;
  let falls = 0;
  let wasDown = false;
  for (; t < 600 && !sim.battle!.result; t += 1 / 30) {
    const p = sim.player;
    if (p.down > 0 && !wasDown) falls++;
    wasDown = p.down > 0;
    let near: Unit | null = null;
    let nd = Infinity;
    for (const u of sim.units) {
      if (u.team !== 1 || u.state === 'dead') continue;
      const d = Math.hypot(u.x - p.x, u.z - p.z);
      if (d < nd) {
        nd = d;
        near = u;
      }
    }
    const goal = near ?? sim.battle!.points[1] ?? { x: 0, z: 0 };
    input.camYaw = Math.atan2(-(goal.x - p.x), -(goal.z - p.z));
    input.moveX = Math.sin(t * 0.9) > 0 ? 0.7 : -0.7; // strafe, so cover doesn't block every shot
    input.moveY = !near || nd > 16 ? 1 : nd < 9 ? -1 : 0;
    input.cast = !!near && nd < 40;
    if (near && nd < 30) input.spells[0] = true;
    if (near && nd < 20) input.spells[1] = input.spells[2] = true;
    if (nd < 4) input.blink = true;
    step(sim, input, stats, hero.loadout, 1 / 30);
  }
  const b = sim.battle!;
  const g = gradeOf(b.contract, b.report, b.result === 'victory', stats.maxHp);
  return { result: b.result, seconds: Math.round(t), kills: b.kills, falls, tickets: b.tickets, dealt: Math.round(b.report.dealt), taken: Math.round(b.report.taken), ofPar: +(b.report.dealt / b.report.time / parDps(b.contract)).toFixed(2), grade: g.grade, score: g.score };
}

describe('a bot with fitting gear', () => {
  const base = newGame(1, 'Bot', 'fire').hero;
  for (const c of CONTRACTS) {
    it(`wins ${c.name}`, () => {
      const r = play(c.id, { ...base, ...GEAR[c.tier] } as Hero, 11);
      if (process.env.BOT_REPORT) console.log(c.id, JSON.stringify(r));
      expect(r.result).toBe('victory');
      // The grade's par is set by what this bot does (see engine/grade.ts): it should earn a B or better everywhere.
      expect(['S', 'A', 'B']).toContain(r.grade);
    });
  }
});
