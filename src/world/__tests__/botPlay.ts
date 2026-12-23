/* The bot that plays contracts for the tests (see bot.test.ts and rival.test.ts). */
import { battleStats } from '../../engine/game';
import { gradeOf, parDps } from '../../engine/grade';
import type { RivalCall } from '../../engine/story';
import type { Hero } from '../../engine/types';
import { makeInput } from '../input';
import { deploy, makeBattleSim, step, type Sim, type SimEvent, type Unit } from '../sim';

/** Gear that fits each tier. */
export const GEAR: Record<number, Partial<Hero>> = {
  1: {},
  2: { level: 4, loadout: { staff: 'emberrod', outfit: 'cleric', spells: ['firebolt', 'fireball', 'mend'] } },
  3: { level: 8, loadout: { staff: 'stormcaller', outfit: 'cleric', spells: ['firebolt', 'fireball', 'chainlightning'] } },
  4: { level: 12, loadout: { staff: 'stormcaller', outfit: 'cleric', spells: ['meteor', 'fireball', 'chainlightning'] } },
  5: { level: 16, loadout: { staff: 'archstaff', outfit: 'regalia', spells: ['meteor', 'fireball', 'chainlightning'] } },
};

/** Stand off from the nearest foe, face it, hold fire, throw spells when ready, blink away when crowded. */
export function play(contract: string, hero: Hero, seed: number, call: RivalCall | null = null, watch?: (sim: Sim, t: number, events: SimEvent[]) => void, most = 600) {
  const stats = battleStats(hero);
  const sim = makeBattleSim(contract, seed, stats, call);
  deploy(sim, stats, hero.loadout); // dropped in by portal, as in the game
  const input = makeInput();
  let t = 0;
  let falls = 0;
  let wasDown = false;
  for (; t < most && !sim.battle!.result; t += 1 / 30) {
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
    // (On a hunt, on to where it's to be found, once there's nobody in the way.)
    const hunt = sim.battle!.hunt;
    const goal = near ?? (hunt && !hunt.who ? hunt.lair : null) ?? sim.battle!.points[1] ?? { x: 0, z: 0 };
    input.camYaw = Math.atan2(-(goal.x - p.x), -(goal.z - p.z));
    input.moveX = Math.sin(t * 0.9) > 0 ? 0.7 : -0.7; // strafe, so cover doesn't block every shot
    input.moveY = !near || nd > 16 ? 1 : nd < 9 ? -1 : 0;
    input.cast = !!near && nd < 40;
    if (near && nd < 30) input.spells[0] = true;
    if (near && nd < 20) input.spells[1] = input.spells[2] = true;
    if (nd < 4) input.blink = true;
    // (In Emeric's head there's nobody to fight, only somewhere to go; round whatever's in the way.)
    const mind = sim.battle!.king?.stage === 'mind' ? sim.battle!.king.mind : null;
    if (mind) {
      const to = mind.marks[0];
      if (to) input.camYaw = Math.atan2(p.x - to.x, p.z - to.z);
      Object.assign(input, { moveY: to ? 1 : 0, moveX: to ? Math.sin(t * 0.7) * 0.8 : 0, cast: mind.armed, blink: false });
      input.spells.fill(false);
    }
    const events = step(sim, input, stats, hero.loadout, 1 / 30);
    watch?.(sim, t, events);
  }
  const b = sim.battle!;
  const g = gradeOf(b.contract, b.report, b.result === 'victory', stats.maxHp);
  return { result: b.result, seconds: Math.round(t), kills: b.kills, falls, tickets: b.tickets, dealt: Math.round(b.report.dealt), taken: Math.round(b.report.taken), ofPar: +(b.report.dealt / b.report.time / parDps(b.contract)).toFixed(2), grade: g.grade, score: g.score };
}

