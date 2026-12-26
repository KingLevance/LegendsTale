/* The bot that plays contracts for the tests (see bot.test.ts and rival.test.ts). */
import { STAIR } from '../../engine/climb';
import { battleStats, newGame, reduce } from '../../engine/game';
import { gradeOf, parDps } from '../../engine/grade';
import type { RivalCall } from '../../engine/story';
import type { Hero } from '../../engine/types';
import { makeInput } from '../input';
import { hurryRival } from '../rival';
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
  const was = { x: 0, z: 0, t: 0, side: 0, tries: 0 };
  for (; t < most && !sim.battle!.result; t += 1 / 30) {
    const p = sim.player;
    // (It reads as fast as anybody, and goes on.)
    const talk = sim.battle!.rival;
    if (talk?.calm && talk.line && talk.lineLeft <= 0) hurryRival(talk);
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
    // (Nobody about, and it's got nowhere in a second and a half: there's a wall in the way. Along it for a while, one
    // way and then, if that was no good, further the other.)
    if (near || Math.hypot(p.x - was.x, p.z - was.z) > 1.5) Object.assign(was, { x: p.x, z: p.z, t });
    else if (t - was.t > 1.5 && t > was.side) was.side = t + 1.5 * ++was.tries;
    if (!near && t < was.side) Object.assign(input, { moveX: was.tries % 2 === Number(goal.x > p.x) ? 1 : -1, moveY: -0.15 });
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


/** A mage who's been up the King's Stair as far as step `n`, with all they'd have won below it, as good as they get. */
export function climber(n: number, more: Partial<Hero> = {}): Hero {
  let s = newGame(1, 'Bot', 'fire');
  s = { ...s, hero: { ...s.hero, level: Math.min(100, 40 + 3 * n), renown: 1e6, licensed: true, staffs: ['wand', 'aethercannon'], story: { clues: [], met: 0, beaten: 0, revealed: true, settled: true, choice: 'overthrow', ending: 'spare' } } as Hero };
  if (n > 1) s = reduce(s, { type: 'stepWon', step: n - 1 });
  const outfit = (['kingsfear', 'starself', 'oldking', 'karrow', 'coldwarden'] as const).find((o) => s.hero.outfits.includes(o)) ?? 'wizard';
  return { ...s.hero, loadout: { staff: 'aethercannon', outfit, spells: ['singularity', 'thousandblades', 'prismray'] }, ...more };
}
/** Up the Stair from `from`, for `steps` steps or till they've fallen for the last time: how long each took, and how much of
    their health it cost. They keep off, go round, dash when they can and jump the waves: about as well as a careful player
    who's half watching something else. */
export function goUp(from: number, steps: number, hero: Hero, seed = 3) {
  const stats = battleStats(hero);
  const sim = makeBattleSim(STAIR, seed, stats, null, null, from);
  const c = sim.battle!.climb!;
  const input = makeInput();
  const took: { step: number; sec: number; cost: number; falls: number; hp: number; all: number }[] = [];
  let since = 0;
  let cost = 0;
  let falls = 0;
  let hp = 0;
  let fought = 0;
  let began = -1;
  sim.player.travel = null;
  for (let t = 0; t < 1500 * steps && !sim.battle!.result && c.at < from + steps; t += 1 / 30) {
    const p = sim.player;
    if (c.stage === 'choose' && !c.picked) c.picked = c.offer.find((o) => o === 'might' || o === 'haste' || o === 'heart') ?? c.offer[0];
    const who = sim.battle!.hunt?.who;
    if (c.stage === 'fight' && who) {
      if (!sim.cut) fought += 1 / 30;
      hp = who.maxHp;
      if (began < 0) began = t;
    }
    if (c.stage === 'won' && took.length < c.at - from + 1) {
      const r = sim.battle!.report;
      took.push({ step: c.at, sec: Math.round(fought - since), cost: +((r.taken - cost) / (sim.worn ?? stats).maxHp).toFixed(2), falls: r.falls - falls, hp, all: Math.round(t - began) });
      [since, cost, falls, began] = [fought, r.taken, r.falls, -1];
    }
    const near = sim.units.filter((u) => u.team === 1 && u.state !== 'dead').sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
    const nd = near ? Math.hypot(near.x - p.x, near.z - p.z) : 99;
    if (near) input.camYaw = Math.atan2(p.x - near.x, p.z - near.z);
    const wave = sim.battle!.hunt?.waves.some((w) => !w.hit && w.r > 0 && Math.hypot(p.x - w.x, p.z - w.z) - w.r < 3.5 && Math.hypot(p.x - w.x, p.z - w.z) > w.r) ?? false;
    Object.assign(input, { moveX: Math.sin(t * 0.9) > 0 ? 0.8 : -0.8, moveY: nd > 14 ? 1 : nd < 8 ? -1 : 0, cast: !!near, jump: wave, blink: !!near && nd < 5 && Math.floor(t * 30) % 20 === 0, special: !!near && p.surge >= 1 });
    if (near) input.spells.fill(true);
    step(sim, input, stats, hero.loadout, 1 / 30);
    input.special = input.blink = input.jump = false;
  }
  return { took, reached: c.at, lives: sim.player.lives, result: sim.battle!.result };
}
