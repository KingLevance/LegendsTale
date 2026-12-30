/* What anybody can tell about you by fighting you, and what they make of it. Perrin, Selwyn, whatever's hunted and the
   soldiers all look at the same few things (`Wits`): the way you've been going, whether you stand to cast, whether you've
   a dash left. Those who fight you one to one also remember which of their own blows have been landing (`Lore`), and do
   more of that. It's nothing you couldn't see from where they're standing: nobody's told which button you've pressed,
   and whatever they decide on is still shown on the ground before it lands. */
import type { Player, Sim } from './sim';

export interface Wits {
  /** The way you've been going lately (not this very moment), and how fast. */
  vx: number;
  vz: number;
  pace: number;
  /** 0..1: how much of the time you've been standing still. */
  still: number;
  /** 0..1: how straight you've been going (0: this way and that, so there's no telling). */
  steady: number;
  /** How fast you've been coming round, radians a second (+ to the left): going round and round them, it's hardly nought. */
  turn: number;
  way?: number;
  /** You've no dash left, and won't have one for a moment. */
  winded: boolean;
  /** In the middle of something: a spell, or a heavy blow being wound up. */
  busy: boolean;
}
/** 0..1: how sharp those against you are. Gentle at the start; then a little more with every tier. (It goes by the job, and
    never by you: get stronger, and they're the same as they were.) */
export const keenness = (tier: number) => [0, 0, 0.12, 0.5, 0.7][Math.min(tier, 5) - 1];

export const makeWits = (): Wits => ({ vx: 0, vz: 0, pace: 0, still: 0, steady: 0, turn: 0, winded: false, busy: false });

/** One step of watching you. */
export function watch(w: Wits, p: Player, winded: boolean, dt: number) {
  w.winded = winded;
  w.busy = p.casting > 0 || p.charge > 0;
  if (dt <= 0) return;
  const v = Math.hypot(p.vx, p.vz);
  const k = 1 - Math.exp(-dt / 0.4);
  w.vx += (p.vx - w.vx) * k;
  w.vz += (p.vz - w.vz) * k;
  w.pace += (v - w.pace) * k;
  w.still += ((v < 1.5 ? 1 : 0) - w.still) * (1 - Math.exp(-dt / 1.4));
  const way = v > 1.5 ? Math.atan2(p.vx, p.vz) : undefined;
  const by = way !== undefined && w.way !== undefined ? Math.atan2(Math.sin(way - w.way), Math.cos(way - w.way)) / dt : 0;
  w.turn += (Math.max(-2.5, Math.min(2.5, by)) - w.turn) * k;
  w.way = way;
  w.steady = w.pace > 1 ? Math.min(1, Math.hypot(w.vx, w.vz) / w.pace) : 0;
}

/** ...by whoever's sharp enough to see you're going round in a circle, and where round it that'll have got you. */
export function round(sim: Pick<Sim, 'player' | 'wits'>, t: number): { x: number; z: number } {
  const { player: p, wits: w } = sim;
  if (!w || Math.hypot(p.vx, p.vz) < 1) return bound(sim, t);
  let [x, z] = [p.x, p.z];
  const way = Math.atan2(p.vx, p.vz);
  const v = Math.hypot(p.vx, p.vz) * w.steady;
  for (let i = 0; i < 6; i++) {
    const a = way + w.turn * t * ((i + 0.5) / 6);
    x += (Math.sin(a) * v * t) / 6;
    z += (Math.cos(a) * v * t) / 6;
  }
  return { x, z };
}

/** Where you'll be in `t` seconds, as far as anybody can tell: the less there is to go on, the nearer to where you are. */
export function bound(sim: Pick<Sim, 'player' | 'wits'>, t: number): { x: number; z: number } {
  const { player: p, wits: w } = sim;
  if (!w) return { x: p.x + p.vx * t, z: p.z + p.vz * t };
  return { x: p.x + w.vx * w.steady * t, z: p.z + w.vz * w.steady * t };
}

/** What they've tried on you, and what landed. */
export interface Lore {
  tried: Record<string, number>;
  told: Record<string, number>;
}
export const makeLore = (): Lore => ({ tried: {}, told: {} });
/** How well something's been working: 1 before they know, up to 1.4 if it always lands, down to a quarter if it never does. */
export function worth(l: Lore, move: string): number {
  const n = l.tried[move] ?? 0;
  return Math.max(0.25, Math.min(1.4, (2 * ((l.told[move] ?? 0) + 1)) / (n + 2)));
}

/** Which to do. Each has how well it suits the moment; `wit` (0..1) is how much they go by that, and by what's been
    landing, rather than by nothing in particular. Never sure: the best of them is only the likeliest. */
export function weigh<T extends string>(suits: Partial<Record<T, number>>, last: string, lore: Lore, wit: number, random: () => number): T {
  let sum = 0;
  const all: [T, number][] = [];
  for (const k in suits) {
    const s = suits[k as T] ?? 0;
    if (s <= 0 || (k as string) === last) continue;
    const w = Math.pow(s, 0.6 + 1.2 * wit) * Math.pow(worth(lore, k), 1.4 * wit);
    sum += w;
    all.push([k as T, w]);
  }
  let r = random() * sum;
  for (const [k, w] of all) if ((r -= w) <= 0) return k;
  return all.length ? all[all.length - 1][0] : (last as T);
}

/** Something of yours that's about to hit whoever's stood there, and which way is out of it. */
export function incoming(sim: Pick<Sim, 'projectiles'>, u: { x: number; z: number; team: number }, within = 0.42): { x: number; z: number } | null {
  for (const m of sim.projectiles) {
    if (m.team === u.team || m.fall) continue;
    const rx = u.x - m.x;
    const rz = u.z - m.z;
    const v2 = m.vx * m.vx + m.vz * m.vz;
    if (v2 < 1) continue;
    const t = (rx * m.vx + rz * m.vz) / v2;
    if (t <= 0.08 || t > within) continue;
    const mx = rx - m.vx * t;
    const mz = rz - m.vz * t;
    if (Math.hypot(mx, mz) > 1.1 + m.size + m.radius * 0.5) continue;
    const l = Math.sqrt(v2);
    const s = -m.vz * mx + m.vx * mz < 0 ? -1 : 1;
    return { x: (-m.vz / l) * s, z: (m.vx / l) * s };
  }
  return null;
}

/** How much of you is left, of what there was (health and shield): to tell whether a blow got through. */
export const whole = (p: Player) => p.hp + p.shield;
