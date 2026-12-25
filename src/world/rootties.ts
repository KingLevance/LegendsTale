/* The roots the Commonwood ties them together with (see ringblows.ts for what ties them; tieview.ts for how it looks).

   Two who are tied share what's done to them: a part of whatever hurts one hurts the other, whoever did it and with what. And
   the root's only so long: drag one of them off, or throw them, and the other comes too. It holds for a few seconds, or till
   one of them's dead. Being tied, they're slow. (Pain goes one root along and stops there: it can't go round and round.) */
import type { Unit } from './sim';

/** How long one holds; how many there are at most; how long it is, slack and all; and how much of a blow goes down it. */
export const TIE_LIFE = 5;
export const TIES_MOST = 12;
export const TIE_LONG = 4.2;
export const TIE_SHARE = 0.3;
/** How fast the slack's taken up, metres a second. */
const HAUL = 16;

export interface Tie {
  id: number;
  a: Unit;
  b: Unit;
  left: number;
  /** How long it's been (it's grown, not switched on); and how hard it's just been pulled on, for the look of it (0..1). */
  t: number;
  tug: number;
}

let ids = 0;
/** One more between these two (or, if they're tied already, for as long again). The oldest goes, when there are too many. */
export function tieUp(ties: Tie[], a: Unit, b: Unit, life = TIE_LIFE) {
  if (a === b || a.state === 'dead' || b.state === 'dead') return;
  const had = ties.find((q) => (q.a === a && q.b === b) || (q.a === b && q.b === a));
  if (had) {
    had.left = Math.max(had.left, life);
    had.tug = 1;
    return;
  }
  if (ties.length >= TIES_MOST) ties.shift();
  ties.push({ id: ++ids, a, b, left: life, t: 0, tug: 1 });
}

/** A step of them: `move` puts somebody somewhere else by so much (the great aren't to be moved: `fixed`). */
export function stepTies(ties: Tie[], dt: number, now: number, fixed: (u: Unit) => boolean, move: (u: Unit, dx: number, dz: number) => void) {
  for (let i = ties.length - 1; i >= 0; i--) {
    const q = ties[i];
    q.t += dt;
    q.left -= dt;
    q.tug = Math.max(0, q.tug - dt * 2.5);
    const { a, b } = q;
    if (q.left <= 0 || a.state === 'dead' || b.state === 'dead' || a.team !== b.team) {
      ties.splice(i, 1);
      continue;
    }
    a.tied = b.tied = now + 0.1;
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const d = Math.hypot(dx, dz);
    const over = d - TIE_LONG;
    if (over <= 0 || dt <= 0) continue;
    // (Snapped, if one of them's simply gone: a portal, or the far end of the field.)
    if (over > 25) {
      ties.splice(i, 1);
      continue;
    }
    const by = Math.min(over, HAUL * dt);
    const [fa, fb] = [fixed(a), fixed(b)];
    if (fa && fb) continue;
    const share = fa || fb ? 1 : 0.5;
    if (!fa) move(a, (dx / d) * by * share, (dz / d) * by * share);
    if (!fb) move(b, (-dx / d) * by * share, (-dz / d) * by * share);
    q.tug = Math.max(q.tug, Math.min(1, over / 2));
  }
}

let along = false;
/** What's done to one, done in part to whoever's tied to them (once: not on from there). */
export function shareOut(ties: Tie[], u: Unit, amount: number, hurt: (o: Unit, amount: number) => void) {
  if (along || !ties.length || amount <= 0) return;
  along = true;
  try {
    // (Gone through from the end, for one of them dying of it mustn't lose another its place.)
    for (let i = ties.length - 1; i >= 0; i--) {
      const q = ties[i];
      if (!q || (q.a !== u && q.b !== u)) continue;
      const o = q.a === u ? q.b : q.a;
      if (o.state === 'dead') continue;
      q.tug = 1;
      hurt(o, amount * TIE_SHARE);
    }
  } finally {
    along = false;
  }
}
