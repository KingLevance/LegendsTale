/* The Record House, at night (act three; what's said is in engine/records.ts). Three buildings, with the day's
   papers in boxes by the doors and a gold light on each box that's worth opening, and six of the Concord's guards walking up and down with lanterns.

     hello   in the trees outside the gate, with Perrin
     sneak   in, from one door to the next. In a guard's light (or right beside one) you're noticed
     read    stood still at a door long enough to find it: the page, and then what Perrin makes of it
     caught  somebody's seen you: it goes dark, and you're both back where you last were safe. Easier each time
     out     all three found: the gap at the back

   Nobody fights anybody. */
import { SEARCH } from '../engine/records';
import { far, hint, quiet, type NightBase, type NightKit, type Spot } from './night';
import { say, type Rival } from './rival';
import type { Sim, Unit } from './sim';
import { landed } from './wings';

export interface Guard {
  u: Unit;
  route: Spot[];
  /** Which spot of it they're making for, and which way along; and how long they've stood looking. */
  at: number;
  way: 1 | -1;
  wait: number;
  /** Which way the light's pointing; and where it falls. */
  yaw: number;
  light: Spot;
}
export interface Search extends NightBase {
  kind: 'records';
  stage: 'hello' | 'sneak' | 'read' | 'caught' | 'out' | 'done';
  /** Perrin's saying what's in the last page you found. */
  telling: boolean;
  guards: Guard[];
  /** Which way each door is from where you'd stand at it. */
  faces: number[];
  out: Spot;
  /** Where you're put back to. */
  safe: Spot;
  /** How nearly you've been noticed (0..1), and how many times you have been. */
  seen: number;
  again: number;
  /** How long you've stood at a door; and how many of them you've found. */
  search: number;
  found: number;
}

/** The light from a lantern: how far ahead of whoever's carrying it, and how wide. */
export const AHEAD = 3.4;
export const LIT = 3.5;
/** Near enough to be heard breathing. */
const BESIDE = 2.1;
const AT_DOOR = 2.7;
const LOOKING = 1.1;
const STAND = 1.5;

/** The boxes by each door, from where you'd stand at it: how far toward the building, how far along it, how high up and how
    turned. The first's the one you open. */
export const STACK = [
  [1.1, 1.1, 0, 0.12],
  [2.05, 0.5, 0, -0.08],
  [2.0, 1.75, 0, 0.2],
  [2.05, 1.1, 0.66, -0.3],
] as const;
export function stackAt(q: Spot, face: number): { x: number; z: number; up: number; rot: number }[] {
  const [sx, sz] = [Math.sin(face), Math.cos(face)];
  return STACK.map(([back, along, up, turned]) => ({ x: q.x + sx * back + sz * along, z: q.z + sz * back - sx * along, up, rot: face + Math.PI + turned }));
}
/** How near you can stand to one. */
const ROOM = 0.95;

export function makeSearch(spots: Record<string, Spot[]>, units: Unit[]): Search {
  const guards = units.map((u, i): Guard => {
    const route = spots[`r${i}`];
    return { u, route, at: 1, way: 1, wait: 0, yaw: Math.atan2(route[1].x - route[0].x, route[1].z - route[0].z), light: { ...route[0] } };
  });
  const start = spots.start[0];
  return { kind: 'records', telling: false, stage: 'hello', t: 0, x: start.x, z: start.z, things: spots.finds.map((q) => ({ ...q, is: 'there' })), faces: spots.finds.map((q) => {
    // (Toward its building: whichever's nearest.)
    const d = spots.doors.reduce((a, b) => (far(a, q) < far(b, q) ? a : b));
    return Math.atan2(d.x - q.x, d.z - q.z);
  }), page: null, dark: false, guards, out: spots.out[0], safe: start, seen: 0, again: 0, search: 0, found: 0 };
}

const turn = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

export function stepSearch(s: Search, r: Rival, sim: Sim, dt: number, kit: NightKit): Spot | null {
  const p = sim.player;
  const here = p.down === 0 && !p.travel;
  const to = (stage: Search['stage']) => void Object.assign(s, { stage, t: 0 });
  // (Perrin's telling you what you've found: nobody comes round the corner while you're reading it.)
  if (s.telling && quiet(r)) s.telling = false;
  if (s.telling) {
    follow(r, sim, kit);
    return null;
  }
  // (You can't walk through the boxes.)
  if (here) s.things.forEach((q, i) => {
    if (far(q, p) > 6) return;
    for (const b of stackAt(q, s.faces[i])) {
      const d = far(b, p) || 0.01;
      if (d < ROOM && p.y < sim.arena.heightAt(b.x, b.z) + 0.7) Object.assign(p, { x: b.x + ((p.x - b.x) / d) * ROOM, z: b.z + ((p.z - b.z) / d) * ROOM });
    }
  });
  for (const g of s.guards) walkGuard(g, dt);
  follow(r, sim, kit);

  if (s.stage === 'hello') {
    if (r.said === 0) {
      if (!here || s.t < 0.8 || !landed(p)) return null;
      r.said = 1;
      say(r, SEARCH.hello);
      return s.guards[0].u;
    }
    if (quiet(r) || far(p, s) > 6) to('sneak');
    return null;
  }

  if (s.stage === 'sneak' || s.stage === 'out') {
    let much = 0;
    let near = Infinity;
    for (const g of s.guards) {
      const d = far(g.u, p);
      const lit = far(g.light, p);
      near = Math.min(near, lit);
      if (d < BESIDE) much = Math.max(much, 1.7);
      if (lit < LIT && kit.clear(g.u, p)) much = Math.max(much, 2.4);
      if (p.casting > 0 && d < 30) much = Math.max(much, 2);
    }
    s.seen = Math.max(0, s.seen + (much ? much / (1 + s.again * 0.4) : -0.5) * dt);
    if (s.seen >= 1) {
      say(r, SEARCH.caught[s.again % SEARCH.caught.length]);
      s.again++;
      s.search = 0;
      r.hintLeft = 0;
      to('caught');
      return null;
    }
    // (It's found by standing at the box and going through what's in it.)
    const door = s.things.find((q) => q.is === 'there' && far(q, p) < AT_DOOR);
    s.search = door && !much ? s.search + dt : 0;
    if (door && s.search > LOOKING) {
      door.is = 'gone';
      s.page = `search${s.found}`;
      r.hintLeft = 0;
      s.search = 0;
      s.safe = { x: door.x, z: door.z };
      kit.sound('page', p.x, p.z);
      to('read');
      return null;
    }
    if (much) hint(r, 'You’re in the light! Get out of it!');
    else if (door) hint(r, 'Going through the box. Stay still...');
    else if (near < LIT + 3) hint(r, 'Somebody’s coming. Wait for the light to go past.');
    else if (s.stage === 'out') hint(r, 'Get out through the gap in the back fence.');
    else if (s.found === 0 && s.t < 14) hint(r, 'Get to a box with a gold light on it, and stay out of the lanterns.');
    if (s.stage === 'out' && far(p, s.out) < 3.6 && quiet(r)) to('done');
    return null;
  }

  if (s.stage === 'read') {
    if (s.page) return null;
    say(r, SEARCH.found[s.found]);
    s.found++;
    const last = s.found === s.things.length;
    if (last) r.queue.push(...SEARCH.out);
    s.telling = true;
    to(last ? 'out' : 'sneak');
    return null;
  }

  // Caught.
  s.dark = s.t > 1.9 && s.t < 3.1;
  if (s.t < 2.7 || s.seen < 0) return null;
  kit.back(s.safe.x, s.safe.z, s.things.find((q) => q.is === 'there') ?? s.out);
  if (r.rook) kit.put(r.rook, s.safe.x + 1.4, s.safe.z + 1);
  // (Nobody's still stood there with a light on it.)
  for (const g of s.guards) {
    const spare = g.route.reduce((a, b) => (far(a, s.safe) > far(b, s.safe) ? a : b));
    if (far(g.u, s.safe) < 12) {
      kit.put(g.u, spare.x, spare.z);
      g.at = g.route.indexOf(spare);
      g.wait = 0;
    }
  }
  Object.assign(s, { seen: 0, dark: false });
  to(s.found === s.things.length ? 'out' : 'sneak');
  return null;
}

/** Up their route and back down it, with a look round at each end. */
function walkGuard(g: Guard, dt: number) {
  const { u } = g;
  const goal = g.route[g.at];
  if (far(u, goal) > 1.4 && g.wait <= 0) {
    u.going = { x: goal.x, z: goal.z, near: 1 };
    g.yaw += turn(g.yaw, Math.atan2(goal.x - u.x, goal.z - u.z)) * Math.min(1, 4 * dt);
  } else {
    // (Looking one way and then the other, before setting off again.)
    if (g.wait <= 0) g.wait = STAND;
    const back = Math.atan2(g.route[g.at === 0 ? 1 : g.at - 1].x - u.x, g.route[g.at === 0 ? 1 : g.at - 1].z - u.z);
    const end = g.at === 0 || g.at === g.route.length - 1;
    g.yaw += turn(g.yaw, end ? back + Math.sin(g.wait * 3) * 0.5 : g.yaw) * Math.min(1, 2.6 * dt);
    u.going = { x: u.x + Math.sin(g.yaw) * 0.5, z: u.z + Math.cos(g.yaw) * 0.5, near: 1 };
    if ((g.wait -= dt) <= 0) {
      g.wait = 0;
      if (g.at + g.way < 0 || g.at + g.way >= g.route.length) g.way = g.way === 1 ? -1 : 1;
      g.at += g.way;
    }
  }
  g.light = { x: u.x + Math.sin(g.yaw) * AHEAD, z: u.z + Math.cos(g.yaw) * AHEAD };
}

/** Perrin, a step behind you. */
function follow(r: Rival, sim: Sim, kit: NightKit) {
  const p = sim.player;
  if (!r.rook) {
    r.rook = kit.rook(p.x + 1.8, p.z + 1.2);
    r.rook.rook!.role = 'still';
    r.outcome = 'beside';
  }
  const u = r.rook;
  const m = u.rook!;
  const d = far(u, p);
  m.mark = { x: p.x, z: p.z };
  if (d > 14) kit.put(u, p.x - Math.sin(p.yaw) * 2.4, p.z - Math.cos(p.yaw) * 2.4);
  if (d > 2.6) m.home = { x: p.x + ((u.x - p.x) / d) * 1.7, z: p.z + ((u.z - p.z) / d) * 1.7 };
}

export const searchLabel = (s: Search) => `Papers found: ${s.found} of ${s.things.length}`;
export function searchWay(s: Search) {
  if (s.stage === 'out') return { at: s.out, near: 4, say: 'Get out by the back' };
  if (s.stage !== 'sneak' && s.stage !== 'hello') return null;
  const at = s.things.find((q) => q.is === 'there');
  return at ? { at, near: 5, say: 'Search the box in the gold light' } : null;
}
