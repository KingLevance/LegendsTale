/* What each of those too far off to be a whole figure is in the middle of, and how far into it he's got. A few numbers a man, and
   out of them which row of his kind's drill he's at (see drill.ts). He does what the same man would close to, by the same signs
   (see drawUnit in scene.ts): so he can be handed from the one way of being drawn to the other in the middle of a stride. */
import { type Cut, CUTS, type CutName, cocked } from './cuts';
import { CAUGHT, CHEERS, DOES, type Drill, HOP, type Move, REELS, rowAt } from './drill';
import { LANDS, RISES } from './falls';
import { asideOf, type GaitName, goesIn, isGait } from './gait';
import { ROLL_TIME } from './roll';
import { type Unit, WOUNDED } from './sim';

interface Act {
  name: string;
  /** Seconds into it (as it was learnt); and when it's over (never, if he's to be left as it leaves him). */
  t: number;
  end: number;
  /** Seconds till its blow's to land. */
  left: number;
  /** Which of them it is: two of the same one after the other aren't the same. */
  id: number;
}
interface Shown {
  name: string;
  id: number;
  t: number;
}
export interface Ranker {
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** How he's going, over the last moment or so, and how far he went this time. (In the press of it a man's to and fro a hand's breadth
      several times a second, looking for room: he's not to run on the spot for that.) */
  vx: number;
  vz: number;
  went: number;
  /** The same by the ground he's really got over, and not by what he was trying for: a man up against another's back is going nowhere, and
      isn't to be held with one foot in the air. */
  gx: number;
  gz: number;
  /** The last time round he was seen to. */
  seen: number;
  /** How far through his stride (1: both feet), with his left foot's reach at nought whichever way he's going; and which that is. */
  stride: number;
  gait: GaitName | null;
  /** ...and how long it's been some other he ought to be in (seconds). */
  due: number;
  /** Seconds of standing about. */
  idle: number;
  act: Act | null;
  acts: number;
  /** What he's seen in; what that came on from; and how far over to it he is (1: all the way). */
  shown: Shown;
  from: Shown;
  over: number;
  /** As he was last frame, to see what's new. */
  state: Unit['state'];
  blows: number;
  flash: number;
  guard: number;
  brace: number;
  dodge: number;
  cheer: number;
  floored: 0 | 1 | 2;
  hits: number;
  swings: number;
  /** Seconds he's been dead; and since his last blow landed. */
  dead: number;
  /** How far under he's sunk. */
  under: number;
  /** Which rows. */
  row: { a: number; b: number; k: number };
}

/** How long he's about going from one thing into another (seconds); a blow's sooner. */
const INTO = 0.15;
const QUICKLY = 0.09;
/** ...and how long he keeps on as he's going before he goes any other way (seconds). */
const HOLDS = 0.2;
/** How long the fallen lie before they sink away, and when there's nothing left of them (seconds). */
export const LIE = 2.2;
export const GONE = 3.2;
export const ranker = (u: Unit): Ranker => ({
  x: u.x,
  y: u.y,
  z: u.z,
  yaw: u.yaw,
  vx: 0,
  vz: 0,
  went: 0,
  gx: 0,
  gz: 0,
  seen: -9,
  // (Nobody's in step with anybody, nor breathes with them.)
  stride: (u.uid * 0.618) % 1,
  gait: null,
  due: 0,
  idle: u.uid * 1.37,
  act: null,
  acts: 0,
  shown: { name: '', id: 0, t: 0 },
  from: { name: '', id: 0, t: 0 },
  over: 1,
  state: u.state,
  blows: u.blows,
  flash: u.flash,
  guard: u.guard,
  brace: 0,
  dodge: 0,
  cheer: 0,
  floored: 0,
  hits: u.uid,
  swings: 0,
  dead: u.state === 'dead' ? GONE : 0,
  under: 0,
  row: { a: 0, b: 0, k: 0 },
});

/** How many seconds into a move he is who's `u` of the way through the clip of it, or the cut (0..1). */
function into(m: Move, u: number): number {
  if (!m.hit) return u * m.time;
  const on = (u - m.hitAt) / (1 - m.hitAt);
  return u >= m.hitAt ? m.hit + on * (m.time - m.hit) : m.held ? Math.max(m.held, m.hit + on * (m.time - m.hit)) : (u / m.hitAt) * m.hit;
}

/** He's been a whole figure till now: taken on as that left him. `where`: what its legs were doing. */
export function takeOn(r: Ranker, u: Unit, d: Drill, x: number, y: number, z: number, yaw: number, where: { clip: string; u: number }, deadFor: number) {
  Object.assign(r, { x, y, z, yaw, vx: u.moving ? u.vx : 0, vz: u.moving ? u.vz : 0, went: 0, gx: u.moving ? u.vx : 0, gz: u.moving ? u.vz : 0, state: u.state, blows: u.blows, flash: u.flash, guard: u.guard, brace: u.brace, dodge: u.dodge, cheer: u.cheer, dead: u.state === 'dead' ? deadFor : 0, act: null, over: 1 });
  r.floored = u.down > 0 || u.air > 0.5 ? 1 : 0;
  const m = d.moves.get(where.clip);
  if (!m) return void (r.shown.name = '');
  if (isGait(where.clip)) [r.stride, r.gait] = [where.u - m.lead, where.clip];
  else if (m.loop) r.idle = where.u * m.time;
  else r.act = { name: where.clip, t: into(m, where.u), end: u.state === 'dead' || r.floored ? Infinity : m.time, left: u.timer, id: ++r.acts };
  Object.assign(r.shown, { name: where.clip, id: r.act?.id ?? 0, t: 0 });
}
/** ...or he's to be one from here: what its legs are to take up, and how far through it; and the blow he's in the middle of. (Null: nothing
    it could take up.) */
export function handOn(r: Ranker, d: Drill, guard?: string): { clip: string; u: number; cut?: { name: CutName; t: number; wait: number; left: number } } | null {
  const { name, t } = r.shown;
  const m = d.moves.get(name);
  if (!m) return null;
  if (m.loop && name[0] !== '#') return { clip: name, u: t - Math.floor(t) };
  const c = CUTS[name as CutName] as Cut | undefined;
  const a = r.act;
  if (!c || !a || a.id !== r.shown.id) return null;
  const legs = r.gait ?? guard ?? 'Idle';
  const l = d.moves.get(legs) ?? d.moves.get('Idle')!;
  const u = l.covers ? r.stride + l.lead : r.idle / l.time;
  const cut = { name: name as CutName, t: Math.max(0, t), wait: 0, left: 0 };
  if (m.hit) {
    const late = m.hit - t;
    cut.t = Math.max(cocked(c), c.hit - late);
    cut.left = late > 0 ? Math.max(0.01, Math.min(a.left, c.hit - cut.t)) : 0;
    cut.wait = late > 0 ? Math.max(0, a.left - cut.left) : 0;
  }
  return { clip: legs, u: u - Math.floor(u), cut };
}
/** In the middle of something that wants seeing through before he's drawn any other way. (A blow of his own can be handed on as it is; and
    there's nothing to see through in lying there.) */
export const midway = (r: Ranker) => r.over < 1 || (!!r.act && !(r.act.name in CUTS) && !STAYS.has(r.act.name));
const STAYS = new Set<string>([DOES.tend, DOES.kneel, 'Sit_Floor_Idle', 'Death_A']);

/** Time goes by for him. `blow`: which clip the blow he's just begun is thrown with; `guarded`: there's somebody near enough to be on his
    guard against; `fresh`: nobody saw him a moment ago, so there's nothing to go on from; `size`: how big he is. */
export function keepUp(r: Ranker, u: Unit, d: Drill, dt: number, size: number, guard: string | undefined, blow: (turn: number) => string, fresh: boolean) {
  const begin = (name: string, end?: number, t = 0) => {
    const m = d.moves.get(name);
    if (m) r.act = { name, t, end: end ?? m.time, left: m.hit ? Math.max(0.2, Math.min(u.timer, 2)) : 0, id: ++r.acts };
  };
  const speed = u.state !== 'dead' ? Math.hypot(r.gx, r.gz) : 0;
  const act = r.act;
  if (act) {
    const m = d.moves.get(act.name)!;
    const was = act.t;
    if (act.t < m.hit) {
      // (It lands when it's to land: drawn back and held there till there's only just time; or, with less than that to do it in, hurried.)
      const late = m.hit - act.t;
      act.t += act.left <= dt ? late : act.left < late ? (dt * late) / act.left : m.held ? Math.min(dt, Math.max(0, m.held - act.t, late - act.left + dt)) : (dt * late) / act.left;
      act.left -= dt;
    } else act.t += dt;
    // (Wound up, and nothing came of it: something took the blow out of his hands. Or it's landed, and he's off.)
    if (u.state !== 'dead' && ((was < m.hit - 0.06 && u.state !== 'windup' && u.state !== 'recover') || (m.off && act.t > m.off && speed > 0.4))) r.act = null;
    else if (act.t >= act.end) r.act = null;
  }
  // --- What's become of him since.
  const flat = u.down > 0 || u.air > 0.5;
  const rolls = (u.roll ?? 0) > 0 && !flat;
  if (u.state === 'dead') {
    if (r.state !== 'dead') {
      r.dead = 0;
      // (As he was hit, or as good as: see drawUnit. One already down only stays there; and one half-way up goes down again.)
      if (r.floored === 2) begin(DOES.crumple, Infinity, LANDS.crumple * 0.4);
      else if (!r.floored) begin(u.uid % 3 === 0 ? DOES.crumple : u.uid % 3 === 1 ? DOES.spun : DOES.back, Infinity);
    } else r.dead += dt;
    r.under = Math.max(0, r.dead - LIE) * 1.2 * size;
    if (fresh) r.dead = GONE;
  } else {
    r.under = 0;
    if (r.state === 'dead') [r.act, r.floored] = [null, 0];
    if (flat && r.floored !== 1) {
      // (Hurt, and being seen to: laid out flat, or well enough to sit up for it.)
      if (u.down > WOUNDED / 2) begin(u.sits ? 'Sit_Floor_Idle' : 'Death_A', Infinity);
      else if (u.air > 0.5 || fresh) begin('Lie_Idle', Infinity);
      else begin(DOES.back, Infinity);
      r.floored = 1;
    } else if (r.floored === 1 && u.air <= 0 && u.down < RISES) {
      // (Out of the air he lay as the clip has it, and it's the clip that has him up again.)
      begin(r.act?.name === DOES.back ? DOES.rise : 'Lie_StandUp', RISES, RISES - Math.max(0.2, Math.min(RISES, u.down)));
      r.floored = 2;
    } else if (r.floored === 2 && !r.act) r.floored = 0;
    if (r.floored) {
      // (Nothing else shows while he's down.)
    } else if (rolls) {
      if (r.act?.name !== DOES.roll) begin(DOES.roll, ROLL_TIME, ROLL_TIME - u.roll!);
    } else if (u.state === 'windup' && (u.blows !== r.blows || r.state !== 'windup' || (fresh && !r.act))) {
      const name = blow(r.swings++ + u.uid);
      // (Seen first half-way through it: as near as can be told from how long it has to go.)
      begin(name, undefined, fresh ? Math.max(0, (d.moves.get(name)?.hit ?? 0) - u.timer) : 0);
    } else if (u.guard > r.guard + 0.05) begin(CAUGHT);
    else if (u.dodge > 0 && r.dodge <= 0) {
      const [sin, cos] = [Math.sin(u.yaw), Math.cos(u.yaw)];
      const [fwd, left] = [u.dodgeX * sin + u.dodgeZ * cos, u.dodgeX * cos - u.dodgeZ * sin];
      begin(Math.abs(fwd) < Math.abs(left) * 0.8 ? (left > 0 ? DOES.left : DOES.right) : fwd > 0 ? DOES.ahead : DOES.away, HOP, HOP - u.dodge);
    } else if (u.flash > r.flash + 0.05 && u.state !== 'windup') begin(REELS[r.hits++ % 3]);
    else if (!r.act) {
      if (u.brace > 0) begin('Blocking', u.brace + 0.2);
      else if (u.tends) begin(DOES.tend, Infinity, u.uid * 0.37);
      else if (u.cowed) begin(DOES.kneel, Infinity);
      else if (u.cheer > 0 && r.cheer <= 0 && speed <= 0.4) begin('Cheer', CHEERS);
    } else if ((r.act.name === 'Blocking' && u.brace <= 0 && u.guard <= 0) || (r.act.name === DOES.tend && !u.tends) || (r.act.name === DOES.kneel && !u.cowed)) r.act = null;
  }
  r.state = u.state;
  r.blows = u.blows;
  r.flash = u.flash;
  r.guard = u.guard;
  r.brace = u.brace;
  r.dodge = u.dodge;
  r.cheer = u.cheer;

  // --- His feet. (It's the ground he covers that moves them: they stay where they're put.)
  // (And he's in no hurry to go some other way about it: shouldered this way and that, he'd have changed his mind before he'd changed his feet.)
  const to = goesIn(speed, asideOf(r.gx, r.gz, r.yaw), r.gait ?? '', d.reach * size);
  r.due = to === r.gait ? 0 : r.due + dt;
  const gait = fresh || u.state === 'dead' || r.due > (r.gait ? HOLDS : 0.04) ? to : r.gait;
  if (gait === to) r.due = 0;
  if (gait) {
    const m = d.moves.get(gait)!;
    r.stride += Math.min(dt * 2.4, r.went / (m.covers * size)) / m.time;
  }
  r.gait = gait;
  if (!u.statue) r.idle += dt;

  // --- And what's seen of it. Nothing's gone into till he's out of the last: two things are all he can be between.
  const want = r.act ? r.act.name : (gait ?? guard ?? 'Idle');
  const id = r.act?.id ?? 0;
  const { shown, from } = r;
  if (fresh || !d.moves.has(shown.name)) {
    shown.name = want;
    shown.id = id;
    r.over = 1;
  } else if (r.over < 1) r.over = Math.min(1, r.over + dt / (d.moves.get(shown.name)!.hit ? QUICKLY : INTO));
  if (r.over >= 1 && (shown.name !== want || shown.id !== id)) {
    from.name = shown.name;
    from.id = shown.id;
    from.t = shown.t;
    shown.name = want;
    shown.id = id;
    r.over = 0;
  }
  const rest = d.moves.get('Idle')!;
  const now = (s: Shown): Move => {
    const m = d.moves.get(s.name) ?? rest;
    if (m.loop && s.name[0] !== '#') s.t = m.covers ? r.stride + m.lead : r.idle / m.time;
    else if (r.act && r.act.id === s.id) s.t = m.loop ? r.act.t / m.time : r.act.t;
    // (Something he's no longer at goes on while it's going: a blow that's landed and has another hard on its heels is still coming down.)
    else s.t += m.loop ? dt / m.time : dt;
    return m;
  };
  rowAt(now(shown), shown.t, r.row);
  if (r.over < 1) {
    const { a, b, k } = r.row;
    const to = k > 0.5 ? b : a;
    rowAt(now(from), from.t, r.row);
    r.row.a = r.row.k > 0.5 ? r.row.b : r.row.a;
    r.row.b = to;
    r.row.k = r.over * r.over * (3 - 2 * r.over);
  }
}

/** Where he's drawn. Those further off take a step only every few frames (see LOD_MID in sim.ts): between them he goes on as he was going, and
    whatever that turns out to have been wrong by he makes up over the next moment, and not in one. `behind`: how long since his last. */
export function goOn(r: Ranker, u: Unit, dt: number, behind: number, fresh: boolean) {
  const [vx, vz] = u.moving || u.air > 0 ? [u.vx, u.vz] : [0, 0];
  const [x, z] = [u.x + vx * behind, u.z + vz * behind];
  if (fresh || Math.abs(r.x - u.x) > 4 || Math.abs(r.z - u.z) > 4) Object.assign(r, { x, z, y: u.y, yaw: u.yaw, vx, vz, went: 0, gx: vx, gz: vz });
  else {
    const k = Math.exp(-10 * dt);
    const s = 1 - Math.exp(-8 * dt);
    r.vx += (vx - r.vx) * s;
    r.vz += (vz - r.vz) * s;
    const [wx, wz] = [r.x, r.z];
    r.x = x + (r.x + r.vx * dt - x) * k;
    r.z = z + (r.z + r.vz * dt - z) * k;
    r.went = Math.hypot(r.x - wx, r.z - wz);
    if (dt > 0) {
      r.gx += ((r.x - wx) / dt - r.gx) * s;
      r.gz += ((r.z - wz) / dt - r.gz) * s;
    }
    r.y = (u.every ?? 1) > 1 && u.air <= 0 ? u.y + (r.y - u.y) * k : u.y;
    r.yaw += Math.atan2(Math.sin(u.yaw - r.yaw), Math.cos(u.yaw - r.yaw)) * (1 - Math.exp(-13 * dt));
  }
}
