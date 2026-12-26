/* Each army's commander. Every few seconds it looks over the field (where its companies stand, what's in front of each,
   which banners are held, threatened or there to be taken) and gives every company an order; the soldiers in it carry
   that out as best they can (see `objective` in sim.ts). So a front is fought: a banner is taken from two sides at once,
   a company that's outmatched gives ground to somewhere it can stand, and one that's free comes round the flank. */
import type { CapturePoint, Team, Unit } from './sim';

export type OrderKind = 'take' | 'flank' | 'hold' | 'push' | 'back';
export interface Order {
  kind: OrderKind;
  x: number;
  z: number;
  /** Which way they're to face there: along the field, or in on a banner. */
  fx: number;
  fz: number;
}

export interface FieldView {
  units: Unit[];
  points: CapturePoint[];
  lanes: number[];
  halfX: number;
  bases: [{ x: number; z: number }, { x: number; z: number }];
  tickets: [number, number];
  /** Where a few can stand off many: a bridge, a gate, a gap in a wall. */
  holds: { x: number; z: number }[];
  /** You, and how many soldiers you're worth to whoever's counting. */
  you?: { x: number; z: number; worth: number };
}

interface Company {
  lane: number;
  n: number;
  x: number;
  z: number;
  /** Foes in front of it, and who has more of whom there. */
  foes: number;
  odds: number;
}

/** What one side's companies are to do now; `was`: what they were doing (an order isn't changed for the sake of it). */
export function command(v: FieldView, team: Team, was: Order[] | undefined): Order[] {
  const dir = team === 0 ? -1 : 1;
  const own: Company[] = v.lanes.map((lane) => ({ lane, n: 0, x: 0, z: 0, foes: 0, odds: 1 }));
  for (const u of v.units) {
    if (u.team !== team || u.state === 'dead' || u.rally > 0 || u.perch) continue;
    const c = own.reduce((a, b) => (Math.abs(b.lane - u.lane) < Math.abs(a.lane - u.lane) ? b : a));
    c.n++;
    c.x += u.x;
    c.z += u.z;
  }
  for (const c of own) {
    if (!c.n) {
      c.x = c.lane;
      c.z = v.bases[team].z * 0.6;
      continue;
    }
    c.x /= c.n;
    c.z /= c.n;
    for (const u of v.units) if (u.team !== team && u.state !== 'dead' && Math.abs(u.x - c.x) < 18 && Math.abs(u.z - c.z - dir * 6) < 20) c.foes++;
    // (You count: with yours, or against theirs.)
    const you = v.you && Math.abs(v.you.x - c.x) < 18 && Math.abs(v.you.z - c.z - dir * (team === 0 ? 0 : 6)) < 20 ? v.you.worth : 0;
    if (team === 1) c.foes += you;
    c.odds = (c.n + (team === 0 ? you : 0)) / Math.max(1, c.foes);
  }
  const out: (Order | null)[] = own.map(() => null);
  const near = (x: number, z: number, ok: (c: Company, i: number) => boolean = () => true) => {
    let best = -1;
    let bd = Infinity;
    own.forEach((c, i) => {
      if (out[i] || !c.n || !ok(c, i)) return;
      // (Whoever's been sent there already has the start of it.)
      const same = was?.[i] && Math.hypot(was[i].x - x, was[i].z - z) < 10 ? -12 : 0;
      const d = Math.hypot(c.x - x, (c.z - z) * 0.8) + same;
      if (d < bd) (bd = d), (best = i);
    });
    return best;
  };
  const order = (kind: OrderKind, x: number, z: number, fx = 0, fz: number = dir): Order => ({ kind, x: Math.max(-v.halfX + 6, Math.min(v.halfX - 6, x)), z, fx, fz });

  // Ours, and slipping away or about to: the nearest company turns back for it. (One at a time: the rest press on.)
  const mine = v.points.filter((p) => p.owner === team);
  for (const p of mine) {
    const theirs = v.units.filter((u) => u.team !== team && u.state !== 'dead' && Math.hypot(u.x - p.x, u.z - p.z) < 15).length;
    const friends = v.units.filter((u) => u.team === team && u.state !== 'dead' && Math.hypot(u.x - p.x, u.z - p.z) < 12).length;
    if (theirs < 3 || theirs <= friends) continue;
    const i = near(p.x, p.z);
    if (i >= 0) out[i] = order('take', p.x, p.z);
    break;
  }
  // The next banner up the field: one company goes straight at it, and another comes in on its side.
  const next = v.points.filter((p) => p.owner !== team || Math.abs(p.progress) < 1).sort((a, b) => (a.z - b.z) * dir)[0];
  if (next) {
    const i = near(next.x, next.z);
    if (i >= 0) {
      out[i] = order('take', next.x, next.z);
      const j = near(next.x, next.z);
      if (j >= 0) {
        const side = own[j].x >= next.x ? 1 : -1;
        // Out to its side first, and past it; then in. (Once they're level with it they turn on it.)
        const there = Math.abs(own[j].z - next.z - dir * 3) < 9 && Math.abs(own[j].x - next.x) < 26;
        out[j] = there ? order('flank', next.x, next.z, -side, 0) : order('flank', next.x + side * 19, next.z + dir * 4, -side * 0.7, dir * 0.7);
      }
    }
  }
  // The others hold their own stretch of the field and carry it forward, level with the fight for the banner; or give
  // ground, where there are too many for them, to the nearest place worth standing in.
  const level = next ? next.z + dir * 2 : v.bases[1 - team].z - dir * 14;
  own.forEach((c, i) => {
    if (out[i]) return;
    const losing = c.n > 0 && c.foes >= 6 && c.odds < (was?.[i]?.kind === 'back' ? 0.9 : 0.6);
    if (losing && v.tickets[team] > v.tickets[1 - team] * 0.4) {
      let to = { x: c.x, z: c.z - dir * 14 };
      let bd = 30;
      for (const h of v.holds) {
        const back = (c.z - h.z) * dir;
        const d = Math.hypot(h.x - c.x, h.z - c.z);
        if (back > -2 && d < bd) (bd = d), (to = { x: h.x, z: h.z - dir * 4 });
      }
      out[i] = order('back', to.x, dir < 0 ? Math.min(v.bases[0].z - 20, to.z) : Math.max(v.bases[1].z + 20, to.z));
      return;
    }
    // With nobody before it, a company is wasted where it is: it swings in on whoever is fighting next to it.
    const idle = c.n > 0 && c.foes === 0 && next && Math.abs(c.z - level) < 10;
    // (Unless you're the one doing all the harm: then it's you they come round behind.)
    const you = v.you;
    if (team === 1 && you && you.worth >= 7 && c.n > 0 && c.foes <= 2 && Math.hypot(you.x - c.x, you.z - c.z) < 45) {
      const side = Math.sign(c.x - you.x || 1);
      out[i] = order('flank', you.x + side * 6, you.z + dir * 3, -side, 0);
    } else if (idle) out[i] = order('flank', next.x + Math.sign(c.x - next.x || 1) * 9, level + dir * 5, -Math.sign(c.x - next.x || 1), 0);
    else out[i] = order(next ? 'push' : 'take', next ? c.lane : c.lane * 0.4, level);
  });
  return out as Order[];
}

/** Where in its company's line a soldier stands: fighters in two ranks facing the foe, archers a little behind. */
export function station(o: Order, uid: number, ranged: boolean, out: { x: number; z: number }) {
  const slot = (uid >> 1) % 8;
  const across = (slot % 2 ? 1 : -1) * Math.ceil(slot / 2) * 1.9;
  const back = ranged ? 6 + (uid % 2) * 1.8 : (uid % 2) * 2;
  out.x = o.x - o.fz * across - o.fx * back;
  out.z = o.z + o.fx * across - o.fz * back;
}
