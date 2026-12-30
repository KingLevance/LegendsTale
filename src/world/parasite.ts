/* Parasite: something small and hungry that you throw at one of them. Whether it takes is your level, in a hundred. For a while
   it only sits there. Then whoever has it can give it to whoever's near him, on the same chance (yours). Then it starts to
   feed: a point of his attack and a point of his defense every second, and both of them come to you, till he's none left or
   he's dead. And if he's killed, however long he's had it, it's off him and at whoever's nearest, on the same chance. What's come to you is yours till the fight's over.
   (sim.ts throws it and counts it in; parasiteview.ts is how it looks on them, spells14.ts is it being thrown.) */
import { parOf } from '../engine/levels';

/** Seconds he's had it before it can get into anybody else; and before it feeds. */
export const SPREADS = 8;
export const FEEDS = 16;
/** Once it can, how often each of them might give it to somebody, and how near they've to be. */
export const EVERY = 4;
export const NEAR = 9;
/** Seconds it takes to jump from one to the next (it's only drawn: he has it from the start of it). */
export const JUMP = 0.6;

/** What one of them has in him: for how long, how many goes it's had at getting out, and what it's had of him. */
export interface Parasite {
  t: number;
  goes: number;
  atk: number;
  def: number;
}
export interface Host {
  x: number;
  z: number;
  level: number;
  defense: number;
  parasite?: Parasite;
}
/** All of them that have it, what's come to you of it, and those jumping just now. (`at`: which fight it's been going on in, for
    a place that's one after another.) */
export interface Feast<U extends Host = Host> {
  on: U[];
  atk: number;
  def: number;
  jumps: { a: U; b: U; t: number }[];
  at: number;
}
export const newFeast = <U extends Host>(at = 0): Feast<U> => ({ on: [], atk: 0, def: 0, jumps: [], at });

/** The chance that it takes, for a mage of this level. */
export const oddsOf = (level: number) => Math.min(1, Math.max(0, level / 100));
export const phaseOf = (p: Parasite): 1 | 2 | 3 => (p.t < SPREADS ? 1 : p.t < FEEDS ? 2 : 3);

/** The attack somebody of theirs has, in the points yours is counted in; and what's left of it, and of their defense. */
export const attackOf = (u: Host) => parOf(u.level).attack;
export const attackLeft = (u: Host) => attackOf(u) - (u.parasite?.atk ?? 0);
export const defenseLeft = (u: Host) => u.defense - (u.parasite?.def ?? 0);
/** What that leaves of anything he does to anybody (1: all of it). */
export const mightLeft = (u: Host) => (u.parasite ? attackLeft(u) / attackOf(u) : 1);

export function infect<U extends Host>(f: Feast<U>, u: U, from?: U) {
  u.parasite = { t: 0, goes: 0, atk: 0, def: 0 };
  f.on.push(u);
  if (from) f.jumps.push({ a: from, b: u, t: 0 });
}
const cure = (u: Host) => void (u.parasite = undefined);
/** The fight's over: it's out of all of them. */
export const clear = (f: Feast) => f.on.forEach(cure);

export interface FeastKit<U extends Host> {
  random(): number;
  /** Your level. */
  level: number;
  /** He's done with (dead, or not theirs any more for good): it can't stay in him. */
  gone(u: U): boolean;
  /** And it's that he was killed: it goes for somebody else. */
  died(u: U): boolean;
  /** Out of it just now (talking, or on your strings): it waits. */
  waits(u: U): boolean;
  /** Everybody it could get into. */
  open(): U[];
}

/** Whoever's nearest to him, and hasn't got it. */
function nearest<U extends Host>(u: U, open: U[]): U | null {
  let to: U | null = null;
  let far = NEAR;
  for (const o of open) {
    const d = Math.hypot(o.x - u.x, o.z - u.z);
    if (o.parasite || o === u || d >= far) continue;
    far = d;
    to = o;
  }
  return to;
}

/** A step of it. */
export function stepFeast<U extends Host>(f: Feast<U>, dt: number, kit: FeastKit<U>) {
  for (const j of f.jumps) j.t += dt;
  if (f.jumps.length) f.jumps = f.jumps.filter((j) => j.t < JUMP);
  let open: U[] | null = null;
  const orphans: U[] = [];
  f.on = f.on.filter((u) => {
    if (!u.parasite || !kit.gone(u)) return !!u.parasite;
    cure(u);
    if (kit.died(u)) orphans.push(u);
    return false;
  });
  for (const u of orphans) {
    const to = nearest(u, (open ??= kit.open()));
    if (to && kit.random() < oddsOf(kit.level)) infect(f, to, u);
  }
  // (Not those who've just been given it: `on` grows as they are.)
  for (const u of f.on.slice()) {
    const p = u.parasite!;
    if (kit.waits(u)) continue;
    const was = Math.floor(p.t - FEEDS + 1e-6);
    p.t += dt;
    // A point a second, of each: and only what he really had goes to you.
    for (let n = Math.floor(p.t - FEEDS + 1e-6) - Math.max(0, was); n > 0; n--) {
      const atk = Math.min(1, attackLeft(u));
      const def = Math.min(1, defenseLeft(u));
      p.atk += atk;
      p.def += def;
      f.atk += atk;
      f.def += def;
    }
    if (p.t < SPREADS + p.goes * EVERY) continue;
    p.goes++;
    const to = nearest(u, (open ??= kit.open()));
    if (to && kit.random() < oddsOf(kit.level)) infect(f, to, u);
  }
}
