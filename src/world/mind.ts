/* Through Emeric Lorne's head, with Perrin and Selwyn (what's said is in engine/mind.ts; the fight at the end of it is in
   king.ts). Every memory's a place of its own on the one map, a long way apart in the mist, and it goes white between
   them. In each there's one thing to do, and it's what he did.

     tomb      they catch you up; then his hand
     hunts     three children to fetch; then the promise to break
     license   round his friends, who each give him a little
     crowns    down the same street three times
     seat      the last bit of him, and one of your own memories; and then the thing in the middle

   The sim runs it (`stepMind`, from stepKing). */
import { MEMORIES } from '../engine/mind';
import type { Said } from '../engine/story';
import { beats, card, defineAct, easeOut, light, on, prop, rnd, seg, shake, sound, sparks, st } from './cutaway';
import type { King, KingKit } from './king';
import { say, sayNext, type Rival } from './rival';
import { ARRIVE, keepUp } from './rook';
import type { Sim, Unit } from './sim';
import { ringOut as ring } from './spells';

type Spot = { x: number; z: number };
/** Something for the camera to come round to (`now`: it's there already). */
export type Look = Spot & { now?: boolean };
export type Room = 'tomb' | 'hunts' | 'license' | 'crowns' | 'seat';
export interface Mind {
  room: Room;
  step: number;
  t: number;
  /** Everybody who's only remembered; and where there's something to do. */
  crowd: Unit[];
  marks: Spot[];
  done: number;
  /** Which time down the street. */
  pass: number;
  /** You're being asked to hit somebody. */
  armed: boolean;
  /** It's gone white, on the way to somewhere else. */
  veil: { t: number; to: Room; over: boolean } | null;
  /** What's left of him that minds. */
  self: Unit | null;
  children: { u: Unit; got: boolean }[];
  /** Who's had their turn: given what they'd give, or said good evening. */
  told: Set<Unit>;
  /** What there is on the map, by number (see `mind` in places.ts). */
  spots: Spot[];
  /** Straight to the end of it. */
  skip: boolean;
}
export const makeMind = (spots: Spot[], skip: boolean): Mind => ({ room: 'tomb', step: 0, t: 0, crowd: [], marks: [], done: 0, pass: 0, armed: false, veil: null, self: null, children: [], told: new Set(), spots, skip });

export const VEIL = 0.75;
const LIFT = 0.35;
const FROM = 24;
const REACH: Record<Room, number> = { tomb: 17, hunts: 23, license: 13, crowns: 31, seat: 19 };
/** How big the children are (a grown-up's 1): the one who can count to twenty, the one who knows what was promised, and
 *  the one with a shoe gone. */
const KID = [0.54, 0.66, 0.6];
const quiet = (r: Rival) => !r.line && !r.queue.length;
const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
const round = (c: Spot, a: number, d: number): Spot => ({ x: c.x + Math.sin(a) * d, z: c.z + Math.cos(a) * d });
const hint = (r: Rival, text: string) => Object.assign(r, { hint: text, hintLeft: 0.3 });
/** Standing somewhere, turned to a spot. */
const stand = (u: Unit, at: Spot, to: Spot) => {
  const a = Math.atan2(to.x - at.x, to.z - at.z);
  u.going = { x: at.x + Math.sin(a) * 0.5, z: at.z + Math.cos(a) * 0.5, near: 0.9 };
};
const wander = (u: Unit, to: Spot, near: number) => (u.going = { x: to.x, z: to.z, near });

/** Perrin and Selwyn, a step behind you and to either side (or where they're told, if there's something to look at). Each
    has whichever side's the shorter way for the two of them: turn round, and they don't have to get past each other. */
export function follow(k: King, sim: Sim, dt: number, kit: KingKit, look?: Spot, wide = 2.3) {
  const p = sim.player;
  const spot = (side: number) => ({ x: p.x - Math.sin(p.yaw) * 1.8 + Math.cos(p.yaw) * side * wide, z: p.z - Math.cos(p.yaw) * 1.8 - Math.sin(p.yaw) * side * wide });
  const { rook, arbiter } = k;
  if (rook && arbiter) {
    const ways = (side: number) => far(spot(side), rook) + far(spot(-side), arbiter);
    const now = k.swap ? 1 : -1;
    if (ways(-now) + 1 < ways(now)) k.swap = !k.swap;
  }
  [rook, arbiter].forEach((w, i) => {
    if (!w || w.leap) return;
    const at = spot(i === (k.swap ? 1 : 0) ? -1 : 1);
    const d = far(at, w);
    w.rook!.home = { x: w.x, z: w.z };
    if (w.rook!.stay) return;
    if (d > 15) return kit.put(w, at.x, at.z);
    if (!keepUp(w, at.x, at.z, dt, kit.walk)) w.rook!.mark = look ?? { x: p.x + Math.sin(p.yaw) * 6, z: p.z + Math.cos(p.yaw) * 6 };
  });
}

/** Into a memory: who's there, where you are, and the first thing said. */
function enter(k: King, m: Mind, r: Rival, sim: Sim, kit: KingKit, room: Room): Look {
  for (const u of m.crowd) kit.remove(u);
  if (m.self && room !== 'seat') {
    kit.remove(m.self);
    m.self = null;
  }
  Object.assign(m, { room, step: 0, t: 0, crowd: [], marks: [], done: 0, armed: false, children: [], told: new Set() });
  const s = m.spots;
  const at = room === 'hunts' ? s[0] : room === 'license' ? s[4] : room === 'crowns' ? { x: (s[5].x + s[6].x) / 2, z: (s[5].z + s[6].z) / 2 } : room === 'seat' ? s[7] : k.mid;
  Object.assign(k, { x: at.x, z: at.z, r: REACH[room] });
  r.hintLeft = 0;
  const folk = (look: 'friend' | 'faded' | 'kid', q: Spot, to: Spot, scale = 1, who?: number) => {
    const u = kit.folk(look, q.x, q.z, scale, who);
    stand(u, u, to);
    m.crowd.push(u);
    return u;
  };
  const him = (q: Spot, to: Spot) => {
    m.self = kit.king('lorne', q.x, q.z);
    m.self.team = 0;
    m.self.rook!.mark = { ...to };
  };
  let from: Spot = round(at, 0, REACH[room] - 5);
  let look = at;
  if (room === 'hunts') {
    // (In a ring, holding hands, with their backs to all of it.)
    for (let i = 0; i < 9; i++) {
      const q = round(at, (i / 9) * Math.PI * 2, 2.9);
      folk('friend', q, i % 3 ? at : round(at, (i / 9) * Math.PI * 2, 9));
    }
    him(round(at, 0.5, 7), at);
    for (const [i, q] of s.slice(1, 4).entries()) {
      const u = folk('kid', q, round(q, Math.atan2(q.x - at.x, q.z - at.z), 5), KID[i], i);
      m.children.push({ u, got: false });
    }
    kit.act('mind.fires', 'fire', at.x, at.z, { rad: 21 });
    say(r, MEMORIES.hunts.hello);
  } else if (room === 'license') {
    him(at, round(at, 0, 5));
    for (let i = 0; i < 4; i++) folk('friend', round(at, Math.PI * (0.62 + 0.25 * i + (i > 1 ? 0.01 : 0)), 6), at);
    from = round(at, 0, 8);
    say(r, MEMORIES.license.hello);
  } else if (room === 'crowns') {
    from = s[5];
    look = s[6];
    const n = [6, 4, 5][m.pass];
    const a = Math.atan2(s[6].x - s[5].x, s[6].z - s[5].z);
    for (let i = 0; i < n; i++) {
      const q = round(round(s[5], a, 7 + (i * (far(s[5], s[6]) - 12)) / n), a + Math.PI / 2, (i % 2 ? 1 : -1) * 4.2);
      const kid = i === 2 && !m.pass;
      folk(m.pass === 2 ? 'faded' : kid ? 'kid' : 'friend', q, round(q, a + Math.PI, 6), kid ? KID[0] : 1);
    }
    say(r, MEMORIES.crowns.hello[m.pass]);
  } else if (room === 'seat') {
    from = round(at, 0, 13);
    him(round(at, 0.75, 8), from);
    if (!m.skip) {
      folk('faded', s[8], from);
      say(r, MEMORIES.seat.hello);
    } else rise(k, m, r, kit);
  }
  kit.you(from.x, from.z, look);
  for (const [w, side] of [[k.rook, -1], [k.arbiter, 1]] as const) if (w) kit.put(w, from.x + side * 2.4, from.z + 1.8);
  if (room === 'seat') kit.recalled();
  return { ...look, now: true };
}
/** The middle of it gets up. */
function rise(k: King, m: Mind, r: Rival, kit: KingKit) {
  k.mid = { x: k.x, z: k.z };
  const u = kit.king('husk', k.x, k.z);
  // (Him in the crypt can wait: there's nobody there to see.)
  if (k.who) kit.remove(k.who);
  k.who = u;
  kit.act('king.pop', 'shadow', u.x, u.z, { rad: 5 });
  say(r, m.skip ? MEMORIES.seat.skip : MEMORIES.seat.husk);
  m.step = 2;
  m.t = 0;
  m.done = -1;
}

/** Which line of it Selwyn kneels at. */
const KNEELS = MEMORIES.tomb.arbiter.findIndex((l) => typeof l !== 'string' && l[1].includes('honor of my life'));
/** Where to look to have the both of them. */
const beside2 = (p: Spot, a: Spot, b: Spot): Look => ({ x: p.x + ((a.x + b.x) / 2 - p.x) * 1.5, z: p.z + ((a.z + b.z) / 2 - p.z) * 1.5 });

/** One step of it: 'fight' when there's nothing left to do but that; or something for the camera to come round to. */
export function stepMind(k: King, m: Mind, r: Rival, sim: Sim, dt: number, kit: KingKit): Look | 'fight' | null {
  const p = sim.player;
  m.t += dt;
  const next = (step: number) => Object.assign(m, { step, t: 0 });
  const away = (to: Room) => {
    m.veil = { t: 0, to, over: false };
    r.hintLeft = 0;
    kit.act('mind.wash', 'light', p.x, p.z);
  };
  if (m.veil) {
    m.veil.t += dt;
    p.bound = Math.max(p.bound ?? 0, 0.2);
    if (!m.veil.over && m.veil.t >= VEIL) {
      m.veil.over = true;
      return enter(k, m, r, sim, kit, m.veil.to);
    }
    if (m.veil.t >= VEIL + LIFT) m.veil = null;
    return null;
  }
  const { room, step } = m;
  follow(k, sim, dt, kit, quiet(r) ? undefined : room === 'tomb' ? k.who! : (m.self ?? undefined));

  if (room === 'tomb') {
    const u = k.who!;
    if (step === 0) {
      // (Back again: they're with you already.)
      const a = Math.atan2(u.x - p.x, u.z - p.z);
      const side = (n: number): Spot => ({ x: p.x + Math.cos(a) * n - Math.sin(a) * 1.2, z: p.z - Math.sin(a) * n - Math.cos(a) * 1.2 });
      if (!k.rook) {
        const q = side(-2.6);
        k.rook = kit.rook(q.x, q.z);
        kit.act('rook.arrive', 'storm', k.rook.x, k.rook.z);
        k.rook.leap = FROM;
        m.t = 0;
      }
      k.rook.leap = m.t < ARRIVE ? FROM * Math.min(1, Math.max(0, (ARRIVE - m.t) / 0.22)) : 0;
      k.rook.rook!.mark = { x: p.x, z: p.z };
      if (m.t < ARRIVE + 0.1) return null;
      if (!m.skip) say(r, MEMORIES.tomb.rook);
      next(1);
    } else if (step === 1) {
      if (!quiet(r)) return null;
      const a = Math.atan2(u.x - p.x, u.z - p.z);
      // (Between you and him, off to one side of the way.)
      k.arbiter = kit.arbiter(u.x - Math.sin(a) * 3.4 + Math.cos(a) * 1.5, u.z - Math.cos(a) * 3.4 - Math.sin(a) * 1.5);
      k.arbiter.rook!.mark = { x: k.rook!.x, z: k.rook!.z };
      kit.act('arbiter.flit', 'light', k.arbiter.x, k.arbiter.z);
      if (m.skip) {
        away('seat');
        return null;
      }
      k.arbiter.rook!.stay = true;
      say(r, MEMORIES.tomb.arbiter);
      next(2);
      return beside2(p, k.arbiter, u);
    } else if (!quiet(r)) {
      // (Down on one knee, once it's plain whose orders they've been, and up when he says so.)
      const at = MEMORIES.tomb.arbiter.findIndex((l) => (typeof l === 'string' ? l : l[1]) === r.line);
      const s = k.arbiter!.rook!;
      if (at > 0) s.mark = { x: u.x, z: u.z };
      const was = s.kneel;
      if (at >= 0) s.kneel = at === KNEELS || at === KNEELS + 1;
      if (s.kneel) p.bound = Math.max(p.bound ?? 0, 0.2);
      if (s.kneel && !was) return beside2(p, k.arbiter!, u);
    } else {
      Object.assign(k.arbiter!.rook!, { stay: false, kneel: false });
      m.marks = [u];
      hint(r, MEMORIES.tomb.hint);
      if (far(p, u) < 3) {
        m.marks = [];
        away('hunts');
      }
    }
    return null;
  }

  if (room === 'hunts') {
    const him = m.self!;
    const c = m.spots[0];
    if (step === 0) {
      if (!quiet(r) && !m.done) return null;
      m.marks = m.children.filter((q) => !q.got).map((q) => q.u);
      for (const [i, q] of m.children.entries()) {
        if (!q.got && far(p, q.u) < 3) {
          q.got = true;
          m.done++;
          sayNext(r, [['child', MEMORIES.hunts.children[i]]]);
          kit.act('mind.found', 'light', q.u.x, q.u.z);
        }
        // (In a string, behind you.)
        if (q.got) wander(q.u, p, 2.2 + i * 0.9);
      }
      if (m.marks.length) hint(r, `${MEMORIES.hunts.hint} ${m.done ? `${3 - m.done} to go.` : ''}`.trim());
      else next(1);
    } else if (step === 1) {
      for (const [i, q] of m.children.entries()) wander(q.u, p, 2.2 + i * 0.9);
      m.marks = [him];
      hint(r, MEMORIES.hunts.back);
      if (far(p, him) > 4.5 || !quiet(r)) return null;
      m.marks = [];
      m.children.forEach((q, i) => wander(q.u, round(c, 0.5 + i * 0.35, 4.2), 0.6));
      // And here they come, from all round.
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + 0.3;
        const q = round(c, a, 21);
        const u = kit.folk('soldier', q.x, q.z, 1);
        wander(u, round(c, a, 9.5), 0.5);
        m.crowd.push(u);
      }
      say(r, MEMORIES.hunts.beg);
      him.rook!.mark = { ...c };
      next(2);
      return c;
    } else if (step === 2) {
      if (!quiet(r)) return null;
      m.armed = true;
      hint(r, MEMORIES.hunts.strike);
      if (!(p.casting > 0 || p.charge > 0 || sim.cut)) return null;
      m.armed = false;
      r.hintLeft = 0;
      kit.act('mind.promise', 'storm', c.x, c.z, { rad: 9.5 });
      for (const u of m.crowd) if (u.def.kind === 'soldier') kit.fall(u);
      next(3);
    } else if (step === 3) {
      if (m.t < 1.4) return null;
      // (Not one of them will look at him.)
      for (const u of m.crowd) if (u.def.kind !== 'soldier') stand(u, u, round(u, Math.atan2(u.x - him.x, u.z - him.z), 4));
      say(r, MEMORIES.hunts.after);
      next(4);
    } else if (quiet(r) && m.t > 1) away('license');
    return null;
  }

  if (room === 'license') {
    const him = m.self!;
    if (step === 0) {
      if (!quiet(r) && !m.done) return null;
      const left = m.crowd.filter((u) => !m.told.has(u));
      m.marks = left;
      for (const u of left) {
        if (far(p, u) > 3 || !quiet(r)) continue;
        m.told.add(u);
        sayNext(r, [['friend', MEMORIES.license.friends[m.done++]]]);
        kit.act('mind.give', 'arcane', u.x, u.z, { targets: [him], pow: m.done });
      }
      if (m.told.size < m.crowd.length) hint(r, MEMORIES.license.hint);
      else if (quiet(r)) {
        m.marks = [];
        say(r, MEMORIES.license.after);
        next(1);
      }
    } else if (quiet(r)) away('crowns');
    return null;
  }

  if (room === 'crowns') {
    const end = m.spots[6];
    const said = MEMORIES.crowns;
    if (step === 0) {
      const folk = said.folk[m.pass];
      m.marks = quiet(r) || m.done ? [end] : [];
      for (const u of m.crowd) {
        if (m.done >= folk.length || m.told.has(u) || far(p, u) > 6.5 || !quiet(r)) continue;
        m.told.add(u);
        stand(u, u, p);
        sayNext(r, [['friend', folk[m.done++]]]);
      }
      if (quiet(r)) hint(r, said.hint);
      if (far(p, end) > 4 || !quiet(r)) return null;
      m.marks = [];
      if (m.pass === 0) kit.act('mind.note', 'light', end.x, end.z);
      say(r, said.end[m.pass]);
      next(1);
    } else if (quiet(r)) {
      m.pass++;
      away(m.pass > 2 ? 'seat' : 'crowns');
    }
    return null;
  }

  // The seat.
  if (step === 0) {
    if (!quiet(r)) return null;
    m.marks = [m.spots[8]];
    hint(r, MEMORIES.seat.hint);
    if (far(p, m.spots[8]) > 3.6) return null;
    m.marks = [];
    say(r, MEMORIES.seat.venn);
    next(1);
  } else if (step === 1) {
    if (!quiet(r)) return null;
    rise(k, m, r, kit);
    return { x: k.x, z: k.z };
  } else if (!quiet(r)) {
    // (Selwyn speaks up, from beside you; and then it's back to what's in the chair.)
    const at = MEMORIES.seat.husk.findIndex((l) => l[1] === r.line);
    const turns = at < 0 || at === m.done || MEMORIES.seat.husk[at][0] !== 'arbiter' ? null : at < MEMORIES.seat.husk.length - 1 ? k.arbiter : k.who;
    if (!turns) return null;
    m.done = at;
    return { x: turns.x, z: turns.z };
  } else if (m.t > 1.2) {
    for (const u of m.crowd) kit.remove(u);
    m.crowd = [];
    return 'fight';
  }
  return null;
}

export const mindLabel = (m: Mind) => (m.room === 'crowns' ? MEMORIES.crowns.labels[Math.min(2, m.pass)] : MEMORIES[m.room].label);
/** What the whole picture's washed with, in each. */
export const TINT: Record<Room, string | null> = { tomb: null, hunts: 'rgba(255,120,40,0.13)', license: 'rgba(255,214,120,0.15)', crowns: 'rgba(120,124,150,0.2)', seat: 'rgba(120,70,200,0.14)' };

// ---------------------------------------------------------------------------------------------------------------------
// What it looks like.

const GOLD = '#ffd98a';
/** Everything goes white from where you are outward. */
defineAct('mind.wash', VEIL, () => {
  const p = st.p;
  if (on(0)) sound('shimmer', p.x, p.z, 80, 1);
  prop(0, 'dome', p.x, p.y, p.z, 1 + 14 * easeOut(seg(0, VEIL)), 0.8, '#fff6e6');
  beats(0, VEIL, 12, (i) => card({ tile: 'glint', x: p.x + (rnd(i) - 0.5) * 3, y: p.y + rnd(i, 1) * 2.6, z: p.z + (rnd(i, 2) - 0.5) * 3, size: 1.6, life: 0.3, hot: 1, color: GOLD }));
});
/** Where there's something to do: a thread of light standing over it. */
defineAct('mind.marks', 1e5, () => {
  const m = st.sim.battle?.king?.mind;
  if (!m || m.veil) return;
  m.marks.forEach((q, i) => {
    if (i > 5) return;
    const y = st.sim.arena.heightAt(q.x, q.z);
    const k = 0.75 + 0.25 * Math.sin(st.t * 3 + i);
    prop(i * 2, 'circle', q.x, y + 0.1, q.z, 1.3 + 0.12 * k, 0.8 * k, GOLD);
    prop(i * 2 + 1, 'pillar', q.x, y, q.z, 0.16, 0.6 * k, GOLD).h = 12;
  });
});
defineAct('mind.found', 0.6, () => {
  const { ax: x, ay: y, az: z } = st.c;
  if (!on(0)) return;
  sound('shimmer', x, z, 60, 0.9);
  sparks(x, y + 1, z, 14, 3, { life: 0.9, size: 0.24, color: '#ffffff', fadeTo: GOLD, gravity: -1, drag: 1.4 });
});
/** The village, burning, all round (`rad`: how far off). It's a memory: it never burns down. */
defineAct('mind.fires', 1e5, () => {
  const { ax, az } = st.c;
  const m = st.sim.battle?.king?.mind;
  if (m?.room !== 'hunts') return;
  const houses = st.sim.arena.obstacles.filter((o) => o.kind === 'building' && Math.hypot(o.x - ax, o.z - az) < 40);
  if (!houses.length) return;
  beats(0, 1e5, 1.4e6, (i) => {
    const o = houses[i % houses.length];
    const a = i * 2.4 + rnd(i);
    const roof = i % 3 === 0;
    const y = st.sim.arena.heightAt(o.x, o.z);
    const x = o.x + Math.sin(a) * o.r * (roof ? 0.35 : 1.1);
    const z = o.z + Math.cos(a) * o.r * (roof ? 0.35 : 1.1);
    card({ book: 'fire', loop: 22, phase: i * 5, x, y: y + (roof ? o.h * 0.7 : rnd(i, 2) * o.h * 0.35), z, size: roof ? 6 : 4 + rnd(i, 3) * 2, tall: 1.35, life: 1.7, hold: 0.7, face: 'stand', color: i % 2 ? '#ffb060' : '#ff8a3a' });
    if (i % 4 === 0) sparks(x, y + 4, z, 3, 2.6, { life: 2, size: 0.24, color: '#ffe0a0', fadeTo: '#ff4a10', gravity: -4, drag: 0.8 });
    if (i % 5 === 0) light(o.x + (ax - o.x) * 0.2, y + 4, o.z + (az - o.z) * 0.2, 15, 34, 0.8, '#ff8a3a');
    if (i % 24 === 0) sound('cast_fire', o.x, o.z, 50, 0.3);
  });
});
/** The first time anybody ever did it. */
defineAct('mind.promise', 1.6, () => {
  const { ax: x, ay: y, az: z } = st.c;
  const R = st.c.rad ?? 9.5;
  const k = seg(0, 0.5);
  prop(0, 'dome', x, y, z, 1 + (R + 5) * easeOut(k), 1 - seg(0.35, 1), '#e6d8ff');
  if (on(0)) {
    sound('cast_lightning', x, z, 200, 1);
    sound('explosion', x, z, 200, 1);
    shake(1.2);
    light(x, y + 4, z, 20, 50, 0.7, '#e6d8ff');
    ring(x, z, 2, 34, 0.8, { color: '#c9a8ff' });
  }
  beats(0, 0.3, 10, (i) => {
    const a = (i / 10) * Math.PI * 2 + 0.3;
    const qx = x + Math.sin(a) * R;
    const qz = z + Math.cos(a) * R;
    card({ tile: 'crackle', x: qx, y: y + 1.6, z: qz, size: 4.5, grow: 1.5, life: 0.35, rot: rnd(i) * 6, color: '#d8c0ff', hot: 1 });
    sparks(qx, y + 1.2, qz, 10, 7, { life: 0.8, size: 0.3, color: '#ffffff', fadeTo: '#7a4cff', gravity: 8, drag: 1 });
  });
});
/** A little of somebody's magic, going to him. */
defineAct('mind.give', 1.5, () => {
  const { ax: x, ay: y, az: z, pow } = st.c;
  const u = st.c.victims[0]?.u;
  if (!u) return;
  const color = ['#ff9a5a', '#8fe0ff', '#b79cff', '#b6e88a'][((pow || 1) - 1) % 4];
  if (on(0)) sound('shimmer', x, z, 80, 0.9);
  const k = seg(0.1, 1.2);
  const px = x + (u.x - x) * k;
  const pz = z + (u.z - z) * k;
  const py = y + 1.3 + Math.sin(k * Math.PI) * 1.6;
  if (k > 0 && k < 1) prop(0, 'orb', px, py, pz, 0.42, 1, color);
  beats(0.1, 1.2, 14, () => sparks(px, py, pz, 2, 1, { life: 0.8, size: 0.24, color: '#ffffff', fadeTo: color, gravity: 0.5, drag: 2 }));
  if (!on(1.2)) return;
  ring(u.x, u.z, 0.5, 5, 0.5, { color });
  sparks(u.x, u.y + 1.4, u.z, 12, 3, { life: 0.8, size: 0.26, color: '#ffffff', fadeTo: color, gravity: -1, drag: 1.4 });
});
/** A note, under a door. */
defineAct('mind.note', 1.6, () => {
  const { ax: x, ay: y, az: z } = st.c;
  if (on(0)) sound('page', x, z, 80, 1);
  const k = easeOut(seg(0, 0.9));
  prop(0, 'seal', x, y + 1.5 - 1.3 * k, z, 0.7, 1 - seg(0.9, 1.4), '#fff6e0');
});
/** Something of Perrin's or of hers, going in where it can (its mark: whoever's second). */
defineAct('mind.shot', 0.4, () => {
  const [w, u] = st.c.victims.map((v) => v.u);
  if (!w || !u) return;
  const color = w.rook?.arb ? GOLD : '#b79cff';
  const k = seg(0, 0.22);
  const x = w.x + (u.x - w.x) * k;
  const z = w.z + (u.z - w.z) * k;
  const y = w.y + 1.5 + (u.y - w.y) * k;
  if (k < 1) prop(0, 'orb', x, y, z, 0.3, 1, color);
  beats(0, 0.22, 5, () => sparks(x, y, z, 2, 1, { life: 0.3, size: 0.24, color: '#ffffff', fadeTo: color, gravity: 0, drag: 3 }));
  if (!on(0.22)) return;
  card({ tile: 'glint', x: u.x, y: u.y + 1.5, z: u.z, size: 2, life: 0.16, hot: 1, color });
  sound('hit', u.x, u.z, 40, 0.35);
});
/** He goes. It doesn't take long, and it doesn't hurt. */
export const REST = 3.2;
defineAct('mind.rest', 5.5, () => {
  const { ax: x, ay: y, az: z } = st.c;
  if (on(0)) sound('cast_light', x, z, 120, 0.5);
  const fade = 1 - seg(4, 5.4);
  prop(0, 'circle', x, y + 0.1, z, 2.6 * easeOut(seg(0, 1.4)), 0.9 * fade, GOLD);
  prop(1, 'pillar', x, y, z, 0.9 * seg(0.4, 2.4) * fade, 0.6 * fade, '#fff6e0').h = 30;
  beats(0.5, 4.6, 46, (i) => {
    const a = i * 2.4;
    const d = 0.3 + rnd(i) * 0.7;
    sparks(x + Math.sin(a) * d, y + 0.3 + rnd(i, 1) * 1.6, z + Math.cos(a) * d, 2, 0.5, { life: 2.4, size: 0.26, color: '#ffffff', fadeTo: GOLD, gravity: -1.6, drag: 1 });
    if (i % 10 === 0) sound('shimmer', x, z, 90, 0.5);
  });
  if (on(REST)) card({ tile: 'glint', x, y: y + 1.3, z, size: 6, life: 0.6, hot: 1, color: '#fff6e0' });
});
