/* The bot that plays contracts for the tests (see bot.test.ts and rival.test.ts). */
import { CALL_WIDE } from '../foecast';
import { STAIR } from '../../engine/climb';
import { battleStats, newGame, reduce } from '../../engine/game';
import { gradeOf, parDps } from '../../engine/grade';
import type { RivalCall } from '../../engine/story';
import type { Hero } from '../../engine/types';
import { makeInput } from '../input';
import { BURST_WIDE, GAP, LUNGE, SLASH, WALL_SPEED, WAVE_SPEED } from '../king';
import { deploy, makeBattleSim, step, type Sim, type SimEvent, type Unit } from '../sim';
import { readOn } from './readOn';

/** Gear that fits each tier. */
export const GEAR: Record<number, Partial<Hero>> = {
  1: {},
  2: { level: 9, loadout: { staff: 'emberrod', outfit: 'cleric', spells: ['firebolt', 'fireball', 'mend'] } },
  3: { level: 17, loadout: { staff: 'stormcaller', outfit: 'cleric', spells: ['firebolt', 'fireball', 'chainlightning'] } },
  4: { level: 24, loadout: { staff: 'stormcaller', outfit: 'cleric', spells: ['meteor', 'fireball', 'chainlightning'] } },
  5: { level: 45, loadout: { staff: 'archstaff', outfit: 'regalia', spells: ['meteor', 'fireball', 'chainlightning'] } },
};

/** Somebody who reads what's written on the ground: which way to go (in the world), and whether to jump or dash. They look
    five times a second, think a second ahead along each way they could run, and take whichever gets them hit least; and
    they only see what's there to be seen. (The other bot never gets out of the way of anything.) */
export function wary(sim: Sim, foe: { x: number; z: number }, speed: number): { x: number; z: number; jump: boolean; blink: boolean } {
  const p = sim.player;
  const b = sim.battle!;
  const k = b.king?.stage === 'duel' ? b.king : null;
  const h = b.hunt;
  const hits = (x: number, z: number, t: number, dt: number) => {
    const now = (left: number) => left >= t - dt && left < t;
    const off = (q: { x: number; z: number }) => Math.hypot(x - q.x, z - q.z);
    const along = (q: { x: number; z: number }, yaw: number) => [(x - q.x) * Math.sin(yaw) + (z - q.z) * Math.cos(yaw), Math.abs((x - q.x) * Math.cos(yaw) - (z - q.z) * Math.sin(yaw))];
    let n = 0;
    if (k?.who) {
      const u = k.who;
      for (const q of k.discs) if (now(q.t) && off(q) < q.r + 0.4) n++;
      for (const w of k.walls) {
        const [at, side] = [(x - k.x) * Math.sin(w.yaw) + (z - k.z) * Math.cos(w.yaw), (x - k.x) * Math.cos(w.yaw) - (z - k.z) * Math.sin(w.yaw)];
        const s = w.s + WALL_SPEED * Math.max(0, t - Math.max(0, w.wait));
        if (Math.abs(side - w.gap) > GAP - 0.5) n += Math.abs(at - s) < 1.6 ? 1 : at > s ? 0.05 * Math.abs(side - w.gap) : 0;
      }
      if (k.slash && now(SLASH.tell - k.slash.t) && off(u) < SLASH.far + 0.4 && Math.abs(Math.atan2(Math.sin(Math.atan2(x - u.x, z - u.z) - k.slash.yaw), Math.cos(Math.atan2(x - u.x, z - u.z) - k.slash.yaw))) < SLASH.wide + 0.1) n++;
      if (k.dash && now(LUNGE.tell - k.moveT + 0.1)) {
        const [ahead, side] = along(u, k.dash.yaw);
        if (ahead > -1 && ahead < k.dash.far + 2 && side < LUNGE.wide + 0.4) n++;
      }
      if (k.pull && off(u) < BURST_WIDE + 1) n += 0.12;
      if (k.tether && off(u) < 15) n += 0.03;
      n += Math.max(0, Math.hypot(x - k.x, z - k.z) - k.r + 1) * 0.05;
    }
    if (h) {
      for (const m of h.marks) if (now(m.t) && off(m) < 3.2) n++;
      for (const l of h.lines) {
        const [ahead, side] = along(l, l.yaw);
        if (now(l.t) && ahead > 0 && ahead < 26 && side < 1.5) n++;
      }
      if (h.grasp && now(1.2 - h.grasp.t) && off(h.grasp) < 3) n++;
    }
    // (A spell of theirs coming down, and a great one being called.)
    for (const u of sim.units) {
      const f = u.casts;
      if (!f || u.team !== 1 || u.state === 'dead') continue;
      if (f.stage === 'small' && f.small && Math.abs(t - (f.small.tell + 0.8 - f.t)) < 0.45 && off(f) < f.small.wide + 0.4) n += 0.4;
      if (f.stage === 'call' && off(u) < CALL_WIDE + 1) n += 0.1 * (1 + CALL_WIDE + 1 - off(u));
    }
    for (const u of sim.units) if (u.team === 1 && u.state === 'windup' && u.def.kind === 'boss' && h?.move === 'none' && now(u.timer) && off(u) < 6.4) n++;
    return n;
  };
  const rings = k ? k.rings : (h?.waves ?? []);
  const jump = rings.some((w) => {
    const far = Math.hypot(p.x - w.x, p.z - w.z);
    return !w.hit && w.r > 0 && far > w.r && far - w.r < (k ? WAVE_SPEED : 15) * 0.22;
  });
  const s = k?.sweep;
  const round = s && s.t > s.from - 0.1 && k?.who ? [0, Math.PI].slice(0, s.arms).some((a) => {
    const to = Math.atan2(p.x - k.who!.x, p.z - k.who!.z) - s.yaw - a;
    const left = (Math.atan2(Math.sin(to), Math.cos(to)) * Math.sign(s.rate)) / Math.abs(s.rate);
    return left > 0 && left < 0.24;
  }) : false;
  const d = Math.hypot(foe.x - p.x, foe.z - p.z) || 1;
  const goes = (v: number, for_: number) => {
    let best = { x: 0, z: 0, n: 1e9 };
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const [x, z] = i === 16 ? [0, 0] : [Math.sin(a), Math.cos(a)];
      let n = 0;
      for (let t = 0.1; t <= 1.3; t += 0.1) n += hits(p.x + x * v * Math.min(t, for_), p.z + z * v * Math.min(t, for_), t, 0.1);
      // (Otherwise: round them, nine metres off or so.)
      const then = Math.hypot(foe.x - p.x - x * 4, foe.z - p.z - z * 4);
      n += Math.abs(then - 9) * 0.012 - (((foe.z - p.z) * x - (foe.x - p.x) * z) / d) * 0.02;
      if (n < best.n) best = { x, z, n };
    }
    return best;
  };
  const walk = goes(speed, 9);
  const dash = walk.n > 0.8 ? goes(speed * 1.6, 0.5) : walk;
  return { ...(dash.n < walk.n - 0.5 ? dash : walk), jump: jump || round, blink: dash.n < walk.n - 0.5 };
}
/** ...and into the buttons, the camera being on whoever it is. */
function steer(sim: Sim, input: ReturnType<typeof makeInput>, foe: { x: number; z: number }, speed: number) {
  const go = wary(sim, foe, speed);
  const [s, c] = [Math.sin(input.camYaw), Math.cos(input.camYaw)];
  Object.assign(input, { moveX: go.x * c - go.z * s, moveY: -(go.x * s + go.z * c), jump: input.jump || go.jump, blink: go.blink });
}

/** Stand off from the nearest foe, face it, hold fire, throw spells when ready, blink away when crowded. */
export function play(contract: string, hero: Hero, seed: number, call: RivalCall | null = null, watch?: (sim: Sim, t: number, events: SimEvent[]) => void, most = 600, careful: boolean | 'human' = false, level?: number) {
  const stats = battleStats(hero);
  const sim = makeBattleSim(contract, seed, stats, call, null, 1, false, undefined, level);
  deploy(sim, stats, hero.loadout); // dropped in by portal, as in the game
  const input = makeInput();
  let t = 0;
  let falls = 0;
  let wasDown = false;
  const was = { x: 0, z: 0, t: 0, side: 0, tries: 0 };
  let held = [0, 0];
  // (Somebody with thumbs: a fifth of a second behind what's happening, though they can see a wave coming and time a jump; and
  // for a second in every four or so they're busy hitting something, and don't look at all.)
  const late: { x: number; y: number; jump: boolean; blink: boolean }[] = [];
  const busy = () => careful === 'human' && Math.sin(Math.floor(t) * 12.9898 + seed * 78.233) > 0.7;
  for (; t < most && !sim.battle!.result; t += 1 / 30) {
    const p = sim.player;
    // (It reads as fast as anybody, and goes on.)
    readOn(sim);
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
    if (careful && !mind && p.down <= 0) {
      const foe = sim.battle!.king?.stage === 'duel' ? sim.battle!.king.who! : near;
      if (foe) input.camYaw = Math.atan2(p.x - foe.x, p.z - foe.z);
      input.jump = false;
      const as = { moveX: input.moveX, moveY: input.moveY, blink: input.blink };
      if (foe && Math.round(t * 30) % 6 === 0) steer(sim, input, foe, stats.speed);
      else if (foe) Object.assign(input, { moveX: held[0], moveY: held[1], blink: false });
      held = [input.moveX, input.moveY];
      if (careful === 'human' && foe) {
        late.push({ x: input.moveX, y: input.moveY, jump: input.jump, blink: input.blink });
        const then = late.length > 6 ? late.shift()! : late[0];
        if (busy()) Object.assign(input, as, { jump: false });
        else Object.assign(input, { moveX: then.x, moveY: then.y, blink: then.blink });
      }
      const k = sim.battle!.king;
      if (p.surge >= 1 && foe && nd < 16 && (!k || k.spent > 0.2)) input.special = true;
    }
    const events = step(sim, input, stats, hero.loadout, 1 / 30);
    if (careful) input.special = false;
    watch?.(sim, t, events);
  }
  const b = sim.battle!;
  const g = gradeOf(b.contract, b.report, b.result === 'victory', stats.maxHp);
  return { result: b.result, seconds: Math.round(t), kills: b.kills, falls, tickets: b.tickets, dealt: Math.round(b.report.dealt), taken: Math.round(b.report.taken), ofPar: +(b.report.dealt / b.report.time / parDps(b.contract)).toFixed(2), grade: g.grade, score: g.score };
}


/** A mage who's been up the King's Stair as far as step `n`, with all they'd have won below it, as good as they get. */
export function climber(n: number, more: Partial<Hero> = {}): Hero {
  let s = newGame(1, 'Bot', 'fire');
  s = { ...s, hero: { ...s.hero, level: Math.min(100, 40 + 3 * n), rank: 9, licensed: true, staffs: ['wand', 'aethercannon'], story: { clues: [], met: 0, beaten: 0, revealed: true, settled: true, choice: 'overthrow', ending: 'spare' } } as Hero };
  if (n > 1) s = reduce(s, { type: 'stepWon', step: n - 1 });
  const outfit = (['kingsfear', 'starself', 'oldking', 'karrow', 'coldwarden'] as const).find((o) => s.hero.outfits.includes(o)) ?? 'wizard';
  return { ...s.hero, loadout: { staff: 'aethercannon', outfit, spells: ['singularity', 'thousandblades', 'prismray'] }, ...more };
}
/** Up the Stair from `from`, for `steps` steps or till they've fallen for the last time: how long each took, and how much of
    their health it cost. They keep off, go round, dash when they can and jump the waves: about as well as a careful player
    who's half watching something else. */
export function goUp(from: number, steps: number, hero: Hero, seed = 3, careful: boolean | 'still' = false) {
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
  let held = [0, 0];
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
    // (Or it stands where it is and gives them everything it has.)
    if (careful === 'still') Object.assign(input, { moveX: 0, moveY: nd > 14 ? 1 : 0, jump: false, blink: false });
    else if (careful && near) {
      // (It's kept for when they're open.)
      if ((sim.battle!.hunt?.open ?? 0) <= 0.2) input.special = false;
      if (Math.round(t * 30) % 6 === 0) {
        input.jump = false;
        steer(sim, input, sim.battle!.hunt?.who ?? near, stats.speed);
        held = [input.moveX, input.moveY];
      } else Object.assign(input, { moveX: held[0], moveY: held[1], blink: false });
    }
    step(sim, input, stats, hero.loadout, 1 / 30);
    input.special = input.blink = input.jump = false;
  }
  return { took, reached: c.at, lives: sim.player.lives, result: sim.battle!.result };
}
