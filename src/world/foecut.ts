/* A great spell, from the other end of it. A boss calls one down (see foecast.ts) and you're who it's thrown at: the same scene
   as when it's yours (its script doesn't know the difference), with them where the caster stands and you where the foe does.

   A script knows the caster as `sim.player` and whoever's caught by their `Unit`. So it's played on a stage of its own: the sim
   itself, but for who the player is (`actor`, a stand-in for the boss), and one caught (`you`, a stand-in for you). Each frame,
   what it did with the two of them is put on the real ones. How they're drawn is `pose` (yours; theirs is what the script
   says of the caster): see drawHero and drawCaster in scene.ts.

   With Slipstream going (slip.ts) none of it touches you. Where the script has you, you are: but every time it lands a blow
   you've just gone, and what it hits is where you were. The last of it's looked at slowly; and when the dust has
   settled, you're standing behind them. */
import { card, cutDef, emptyProps, emptyShot, light, ON_A_KNEE, prop, ribbon, runCut, sound, sparks, type Cue, type Cut, type CutProp, type CutVictim, type Feel, type MoveKit } from './cutaway';
import type { Player, Sim, Unit } from './sim';
import { depth, FAR, nextWay, posed, sideOf, SLIP, slipped, type Slip, type Way } from './slip';
import { SLIPS } from './slipbeats';
import { flow, REST, type Beat, type Stance } from './stance';

/** Who you are to a script you're caught in. */
export const YOU = -77;

/** What says how you're drawn, while there's a scene on: it, or (when it's a boss's) your side of it. */
export const yourCut = (sim: Sim): Cut | null => sim.cut?.foe?.pose ?? sim.cut;

/** What Slipstream has going inside one. */
export interface Weave {
  /** When its blows land (its own clock), and which is next; and when the last of all of it does. */
  hits: number[];
  i: number;
  fin: number;
  n: number;
  on: Slip | null;
  /** (Its own `x` and `z` are how far to the side it goes from, and to.) Where you've got to, to the side of where the script has you. */
  off: number;
  /** Those of its blows that are looked at from close by, which is next, and how long the look's been going (under 0: there isn't one). */
  looks: number[];
  l: number;
  look: number;
  /** The slow look at the last of it (real seconds in; under 0: not yet), and the end of it, behind them. */
  slow: number;
  gone: boolean;
  coda: number;
  /** Where you were: what's left there, and how long ago. */
  ghosts: { x: number; y: number; z: number; tx: number; tz: number; t: number; h: number }[];
}
export interface FoeSide {
  by: Unit;
  actor: Player;
  you: Unit;
  stage: Sim;
  pose: Cut;
  weave: Weave | null;
  /** How big they're drawn in it, next to how big they are. */
  size: number;
  /** What it's worth, what it's come to so far, and how much of that was more than you had. */
  full: number;
  took: number;
  owed: number;
  /** On the ground, where it threw you. */
  floored: boolean;
}

export const SLOW_LOOK = 2.3;
/** ...and at one of those before it: how long, and how slowly it all goes meanwhile. */
const LOOK = 0.95;
const LOOK_PACE = 0.16;
/** How each is best seen: which way round the last of it goes (from where, to where: radians round you from where they are), and the
 *  ways you go through it. */
interface View {
  round: [number, number];
  ways: [Way, Way, Way];
  /** How long before it lands (its own clock) it stops for you. */
  early?: number;
  /** Which of them's the last you're there for, where its own last isn't much to go through. */
  fin?: number;
  /** Which of its blows are looked at from close by, where the ones it'd pick aren't much to see. */
  looks?: number[];
}
const PLAIN: View = { round: [1.5, 0.15], ways: ['bend', 'turn', 'left'] };
const VIEWS: Record<string, View> = {
  tidewyrm: { round: [-1.5, -0.5], ways: ['bend', 'turn', 'right'], early: 0.24, looks: [7.3, 9.23] },
  thunderfang: { round: [1.5, 0.15], ways: ['bend', 'turn', 'left'], looks: [3.15, 4.22], fin: 6.97, early: 0.32 },
  hundredpalms: { round: [0.72, 0.3], ways: ['bend', 'turn', 'left'], looks: [2.42, 4.13], fin: 8.29 },
  blackpyre: { round: [1.4, 0.8], ways: ['under', 'turn', 'left'], looks: [3.76, 5], fin: 7.8 },
  gravemoon: { ...PLAIN, looks: [1.33] },
};
const viewOf = (id: string) => VIEWS[id] ?? PLAIN;
export const CODA = 2.6;

/** The one the script has for whoever it's thrown at. */
export const standIn = (p: Player, by: Unit, maxHp: number): Unit => ({
  ...by, uid: YOU, team: 0, element: undefined, look: undefined, rook: undefined, warden: undefined, screen: undefined, figure: undefined,
  def: { ...by.def, name: 'You', kind: 'soldier', scale: 1, ranged: false },
  x: p.x, y: p.y, z: p.z, yaw: p.yaw, vx: p.vx, vz: p.vz, hp: Math.max(1, p.hp), maxHp, state: 'move', timer: 0, target: by, stun: 0, slow: 0, burn: 0, flash: 0, down: 0, air: 0, vy: 0, kvx: 0, kvz: 0, hang: 0, sunk: 0, mired: 0,
});
/** ...and for whoever casts it. */
export const actorOf = (p: Player, by: Unit): Player => ({ ...p, x: by.x, y: by.y, z: by.z, yaw: by.yaw, vx: 0, vz: 0, vy: 0, wings: null, dash: null, slices: 0, shade: null, grudge: null, scales: null, lattice: null, gathers: [] });
export const stageFor = (sim: Sim, actor: Player): Sim => Object.create(sim, { player: { value: actor, writable: true } }) as Sim;

/** What every cutaway starts out as. */
export const blankCut = (key: number, o: Pick<Cut, 'id' | 'name' | 'element' | 'color' | 'core' | 'dur' | 'px' | 'py' | 'pz' | 'ph' | 'yaw' | 'ax' | 'ay' | 'az' | 'victims'> & Partial<Cut>): Cut => ({
  key, t: 0, prev: 0, scale: 0.04, dist: Math.hypot(o.ax - o.px, o.az - o.pz), shot: emptyShot(), props: emptyProps(), lift: 0, tilt: 0, star: -1, alone: false, roll: 0, hidden: false, bare: false,
  blaze: 0, dark: 0, tint: '#07050f', drained: 0, hits: 0, dealt: 0, total: false, mem: [], ...o,
});
export const caughtIn = (u: Unit, full: number, big: boolean): CutVictim => ({ u, full, dealt: 0, hx: u.x, hy: u.y, hz: u.z, big, held: false, x: u.x, y: u.y, z: u.z, spin: 0, flat: false, scale: 1, iced: false });

export function weaving(id: string): Weave {
  const beats = SLIPS[id] ?? { hits: [], fin: (cutDef(id)?.dur ?? 4) * 0.7 };
  const b = { hits: beats.hits, fin: viewOf(id).fin ?? beats.fin };
  const hits = b.hits.filter((t) => t < b.fin - 0.5);
  // (Three at most, well apart.)
  const looks = viewOf(id).looks ?? hits.reduce<number[]>((all, t) => (all.length < 3 && t > 0.8 && t < b.fin - 1.4 && t - (all.at(-1) ?? -9) > 1.7 ? [...all, t] : all), []);
  return { hits, i: 0, fin: b.fin, n: 0, on: null, off: 0, looks, l: 0, look: -1, slow: -1, gone: false, coda: 0, ghosts: [] };
}

const THROWN: Partial<Stance> = { lean: -0.4, r: [-0.9, 0.3, 0.2], l: [0.85, 0.45, 0.2], rf: [-0.35, -0.7, 0.45], lf: [0.3, -0.85, -0.15], hang: 1, nod: 0.2 };
const LAID: Partial<Stance> = { r: [-0.8, -0.3, 0.1], l: [0.85, -0.2, 0.1], rf: [-0.2, 0, 0], lf: [0.24, 0, 0.05], nod: -0.1 };

/** Play one frame of it. `kit.hurt` is never asked for anybody but `you`. Says whether it's over. */
export function stepFoeCut(sim: Sim, c: Cut, kit: MoveKit, cues: Cue[], feel: Feel, real: number): boolean {
  const f = c.foe!;
  const w = f.weave;
  const p = sim.player;
  const def = cutDef(c.id)!;
  const v = c.victims[0];
  f.you.hp = Math.max(1, p.hp);
  // (The slow look at the last of it: the world hangs just as it is.)
  const slow = !!w && !w.gone && c.t >= w.fin - (viewOf(c.id).early ?? 0.1);
  if (w && !slow) {
    if (w.look >= 0 && (w.look += real) >= LOOK) w.look = -1;
    else if (w.look < 0 && c.t >= (w.looks[w.l] ?? 1e9) - 0.14) Object.assign(w, { l: w.l + 1, look: 0 });
  }
  const over = c.t >= c.dur;
  runCut(f.stage, kit, cues, feel, def, slow || over ? 0 : w && w.look >= 0 ? real * LOOK_PACE : real);
  if (over && !w) return true;
  const { actor, you, by, pose } = f;
  // ---- Them: wherever the script stood the caster.
  Object.assign(by, { x: actor.x, y: actor.y, z: actor.z, yaw: actor.yaw, state: 'move', timer: 0, vx: 0, vz: 0, moving: false, air: 0, stun: 0 });
  // ---- You.
  if (!v.held && (you.air > 0 || you.vy)) {
    // (Thrown: up, over, and down.)
    const dt = real * Math.max(c.scale, 0.25);
    you.vy = (you.vy ?? 0) - 24 * dt;
    you.y += you.vy * dt;
    you.x += (you.kvx ?? 0) * dt;
    you.z += (you.kvz ?? 0) * dt;
    const g = kit.ground(you.x, you.z);
    if (you.y <= g) Object.assign(you, { y: g, vy: 0, kvx: 0, kvz: 0, air: 0 }), (f.floored = true);
    else you.air = you.y - g;
  } else if (v.held) {
    Object.assign(you, { x: v.x, y: v.y, z: v.z, vy: 0, air: 0 });
    f.floored = false;
  }
  Object.assign(p, { x: you.x, y: you.y, z: you.z, yaw: you.yaw });
  const flying = !v.held && you.air > 0.05;
  Object.assign(pose, { hidden: !!c.aside, lift: 0, gait: null, bare: !!v.bare, blaze: 0, tilt: (v.spin || 0) + (v.flat ? -Math.PI / 2 : 0), roll: v.roll ?? 0, stance: v.stance ?? null });
  if (flying) Object.assign(pose, { stance: { ...REST, ...THROWN }, tilt: -Math.min(1.3, 0.3 + you.air * 0.2) });
  else if (f.floored && !v.held) {
    pose.stance = { ...REST, ...LAID };
    pose.tilt = -Math.PI / 2;
    pose.lift = -0.75;
  }
  if (!w) return false;
  slipInside(c, f, w, real, slow, over, kit);
  return over && w.coda >= CODA;
}

const side = (c: Cut, k: number): [number, number] => [Math.cos(c.yaw) * k, -Math.sin(c.yaw) * k];
/** One of the props the script's not using. */
const spare = (c: Cut, from = c.props.length - 1): number => {
  for (let i = from; i >= 0; i--) if (!c.props[i].on) return i;
  return -1;
};
const WIND = '#7dffd0';
const PALE = '#eafff6';

/** You, not being where any of it lands. */
function slipInside(c: Cut, f: FoeSide, w: Weave, real: number, slow: boolean, over: boolean, kit: MoveKit) {
  const { by, you, pose } = f;
  const bx = you.x;
  const bz = you.z;
  const by_ = you.y;
  const toThem = Math.atan2(by.x - bx, by.z - bz);
  const high = by_ - kit.ground(bx, bz) > 0.7;
  Object.assign(pose, { tilt: 0, roll: 0, lift: 0, bare: false });
  f.floored = false;
  const leave = (h: number) => {
    const [sx, sz] = side(c, w.off);
    w.ghosts.push({ x: bx + sx, y: by_, z: bz + sz, tx: by.x, tz: by.z, t: 0, h });
    if (w.ghosts.length > 4) w.ghosts.shift();
  };

  if (over) return ending(c, f, w, real, kit);
  if (slow) {
    // ---- The last of it, looked at slowly.
    if (w.slow < 0) {
      w.slow = 0;
      w.on = null;
      sound('blink', bx, bz, 60, 0.9);
    }
    w.slow += real;
    lookSlow(c, f, w, bx, by_, bz, toThem, high);
    if (w.slow >= SLOW_LOOK) {
      w.gone = true;
      leave(0);
      w.ghosts[w.ghosts.length - 1].t = -1.2;
      sound('poof', bx, bz, 60, 0.8);
    }
  } else if (!w.gone) {
    // ---- Every one before that.
    const next = w.hits[w.i];
    if (next !== undefined && c.t >= next - 0.13) {
      while (w.i < w.hits.length && w.hits[w.i] < next + 0.26) w.i++;
      const way = nextWay(w.n, high && w.n % 2 === 0);
      leave([1, 3, 5, 2][w.n % 4]);
      // (To and fro: never far from where the script thinks you are.)
      const to = w.off > 0.2 ? -1 : w.off < -0.2 ? 1 : w.n % 2 ? 1 : -1;
      w.on = { way, t: 0, side: sideOf(way, to), x: w.off, z: Math.max(-1.3, Math.min(1.3, to * (0.45 + FAR[way] * 0.75))) };
      w.n++;
      sound('blink', bx, bz, 40, 0.45);
      const [sx, sz] = side(c, w.off);
      card({ tile: 'crescent', x: bx + sx, y: by_ + 1.2, z: bz + sz, size: 2.6, grow: 1.5, life: 0.28, color: WIND, rot: w.n * 1.9, hot: 0.8 });
      if (high) card({ tile: 'ring', x: bx + sx, y: by_ - 0.05, z: bz + sz, size: 0.8, grow: 3, life: 0.4, color: WIND, face: 'ground', hot: 0.8 });
    }
    const o = w.on;
    if (o) {
      // (Seen from close by, it's seen slowly.)
      o.t += real * (w.look >= 0 ? 0.5 : 1);
      const k = depth(Math.min(o.t, SLIP * 0.5)) || 0;
      w.off = o.x + (o.z - o.x) * Math.min(1, k + o.t / SLIP * 0.2);
      const s = slipped(o);
      const [sx, sz] = side(c, w.off);
      Object.assign(f.pose, { stance: s.stance, lift: s.lift, roll: s.roll });
      place(f, bx + sx, by_, bz + sz, toThem + s.yaw);
      if (o.t > SLIP) w.on = null;
    } else {
      // (Between one and the next: easy, and looking at them.)
      const [sx, sz] = side(c, w.off);
      const b = Math.sin(c.t * 2.1) * 0.05;
      f.pose.stance = high ? { ...REST, hang: 1, lean: 0.12, rf: [-0.14, -0.94, -0.1], lf: [0.16, -0.8, 0.22], r: [-0.42, -0.72, 0.1 + b], l: [0.42, -0.74, 0.08 - b], rp: 0.4, lp: 0.4 } : { ...posed('nod', 0.35 + b * 2), back: 0, r: [-0.34, -0.86, 0.1], l: [0.34, -0.86, 0.1], walk: 0 };
      place(f, bx + sx, by_, bz + sz, toThem);
    }
    if (w.look >= 0) closeBy(c, w, bx, by_, bz, toThem);
    // The wind that has you.
    const i = spare(c);
    if (i >= 0) {
      const y = f.stage && by_ + 0.9;
      const a = c.t * 7;
      const [sx, sz] = side(c, w.off);
      ribbon(i, bx + sx, y, bz + sz, bx + sx + Math.sin(a) * 1.05, y + 0.25 * Math.sin(a * 0.5), bz + sz + Math.cos(a) * 1.05, 2.4, 0.16, 0.55, WIND, 0.2, 1, 0.1);
    }
  } else {
    // (Gone. It lands on where you were; and that's all anybody can see for now.)
    f.pose.hidden = true;
  }
  ghosts(c, w, real);
}

function place(f: FoeSide, x: number, y: number, z: number, yaw: number) {
  const p = Object.getPrototypeOf(f.stage).player as Player;
  Object.assign(p, { x, y, z, yaw });
}

/** What's left where you were, going. */
function ghosts(c: Cut, w: Weave, real: number) {
  for (const g of w.ghosts) {
    g.t += real * (g.t < 0 ? 1 : 1);
    const a = g.t < 0 ? 0.75 : 0.7 * (1 - g.t / 0.45);
    if (a <= 0) continue;
    const i = spare(c);
    if (i < 0) break;
    const e: CutProp = prop(i, 'echo', g.x, g.y, g.z, 2.05, a, WIND);
    e.tx = g.tx;
    e.tz = g.tz;
    e.h = g.h;
  }
  w.ghosts = w.ghosts.filter((g) => g.t < 0.45);
}

/** (These are best seen from the side.) */
const LEANT = new Set<Way>(['sway', 'bend', 'under', 'nod']);
/** From right by you, to the side you're going to, while it goes past. */
function closeBy(c: Cut, w: Weave, x: number, y: number, z: number, toThem: number) {
  const k = w.look / LOOK;
  const s = w.on?.side ?? (w.l % 2 ? 1 : -1);
  const [sx, sz] = side(c, w.off * 0.6);
  Object.assign(c, { aside: false, shown: true, drained: 0.4 });
  Object.assign(c.shot, { x: x + sx, y: y + 1.2, z: z + sz, d: 3.7 - 0.4 * k, yaw: toThem + s * ((w.on && LEANT.has(w.on.way) ? 1.6 : 0.85) - 0.4 * k), pitch: 0.06, fov: 2, roll: 0.1 * s * (1 - k) });
  beatsOf(w.look, 0.07, (n) => {
    const o = side(c, (n % 2 ? 1 : -1) * (0.7 + ((n * 0.61) % 1)));
    card({ tile: 'slice', x: x + o[0], y: y + 0.6 + 1.4 * ((n * 0.37) % 1), z: z + o[1], size: 2.4, life: 0.3, color: n % 3 ? WIND : PALE, hot: 0.8, alpha: 0.5, rot: n });
  });
  light(x + Math.sin(toThem + s), y + 2.2, z + Math.cos(toThem + s), 1.4, 7, 0.08, PALE);
}

/** What you do while it hangs there: three of them, one into the next, on your way through. */
const AT = [0, 0.72, 1.45];
function lookSlow(c: Cut, f: FoeSide, w: Weave, x: number, y: number, z: number, toThem: number, high: boolean) {
  const t = w.slow;
  const k = Math.min(1, t / SLOW_LOOK);
  let i = 0;
  while (i < 2 && t >= AT[i + 1]) i++;
  const { ways, round } = viewOf(c.id);
  const [at, way] = [AT[i], ways[i]];
  const into = Math.min(1, (t - at) / 0.34);
  const e = into * into * (3 - 2 * into);
  f.pose.stance = i ? posed(way, e, ways[i - 1]) : posed(way, e);
  if (high) Object.assign(f.pose.stance, { hang: 1, rf: [-0.2, -0.86, -0.16], lf: [0.2, -0.72, 0.3] });
  f.pose.hidden = false;
  // (Through it, on the slant: toward them, and off to one side.)
  const go = 1.7 * k * k * (3 - 2 * k);
  const [sx, sz] = side(c, w.off + 0.5 * Math.sin(Math.PI * k));
  const px = x + sx + Math.sin(toThem) * go;
  const pz = z + sz + Math.cos(toThem) * go;
  const spin = way === 'turn' ? Math.PI * 2 * e : 0;
  place(f, px, y, pz, toThem + spin);
  c.hidden = false;
  c.aside = false;
  c.shown = true;
  c.drained = 0.55 * Math.min(1, t / 0.2);
  c.scale = 0.01;
  // Wind drawn in thin lines past the face, and the one way through marked out in it.
  beatsOf(t, 0.09, (n) => {
    const s = n % 2 ? 1 : -1;
    const h = 0.6 + 1.5 * ((n * 0.37) % 1);
    const o = side(c, s * (0.7 + ((n * 0.61) % 1) * 1.1));
    card({ tile: 'slice', x: px + o[0], y: y + h, z: pz + o[1], size: 2.6, life: 0.4, color: n % 3 ? WIND : PALE, hot: 0.8, alpha: 0.55, vx: Math.sin(toThem) * -5, vz: Math.cos(toThem) * -5 });
  });
  const r = spare(c);
  if (r >= 0) ribbon(r, px, y + 1.1, pz, px + Math.sin(t * 5) * 1.15, y + 1.1 + 0.4 * Math.cos(t * 3), pz + Math.cos(t * 5) * 1.15, 3.4, 0.13, 0.8, PALE, 0.35, 1, 0.2);
  light(px + Math.sin(toThem) * 1.2, y + 2.2, pz + Math.cos(toThem) * 1.2, 1.6, 7, 0.08, PALE);
  // In close, low, and round them.
  const s = c.shot;
  Object.assign(s, { x: px, y: y + 1.25, z: pz, d: 3.5 - 0.5 * k, yaw: toThem + round[0] + (round[1] - round[0]) * k, pitch: high ? 0.02 : 0.1, fov: 2, roll: -0.12 + 0.2 * k });
}
const lastBeat = { t: 0 };
/** So many a second of real time (the script's clock is stopped). */
function beatsOf(t: number, gap: number, f: (i: number) => void) {
  const a = Math.floor(t / gap);
  if (a !== lastBeat.t) f(a);
  lastBeat.t = a;
}

const EASY: Partial<Stance> = { drop: 0.03, r: [-0.24, -0.93, 0.02], l: [0.24, -0.93, 0.02], nod: 0.06 };
const DOWN: Beat[] = [[0, { drop: 0.5, lean: 0.45, nod: 0.3, r: [-0.6, -0.5, -0.3], l: [0.25, -0.86, 0.4], rf: [-0.4, 0, -0.35], lf: [0.3, 0, 0.3] }], [0.5, { drop: 0.5, lean: 0.45, nod: 0.3, r: [-0.6, -0.5, -0.3], l: [0.25, -0.86, 0.4], rf: [-0.4, 0, -0.35], lf: [0.3, 0, 0.3] }], [1.05, EASY], [1.5, EASY], [1.75, { ...EASY, look: 0.75, tip: 0.06 }], [9, { ...EASY, look: 0.75, tip: 0.06 }]];
/** ...and there you are, behind them, with your back to theirs. */
function ending(c: Cut, f: FoeSide, w: Weave, real: number, kit: MoveKit) {
  const was = w.coda;
  w.coda += real;
  const t = w.coda;
  const { by, actor } = f;
  for (const q of c.props) q.on = false;
  Object.assign(c, { alone: false, dark: 0, drained: 0, hidden: false, aside: false, shown: true, bare: false, blaze: 0, lift: 0, tilt: 0, roll: 0, gait: null, scale: 0.05 });
  const g = kit.ground(c.px, c.pz);
  Object.assign(actor, { x: c.px, y: g, z: c.pz, yaw: c.yaw });
  Object.assign(by, { x: c.px, y: g, z: c.pz, yaw: c.yaw });
  c.stance = flow(t, [[0, EASY], [1.15, EASY], [1.35, { ...EASY, look: -0.5, drop: 0.12 }], [1.8, ON_A_KNEE], [9, ON_A_KNEE]]);
  const back = 1.5;
  const x = c.px - Math.sin(c.yaw) * back;
  const z = c.pz - Math.cos(c.yaw) * back;
  const y = kit.ground(x, z);
  f.pose.stance = flow(t, DOWN);
  f.pose.hidden = t < 0.12;
  Object.assign(f.you, { x, y, z });
  place(f, x, y, z, c.yaw + Math.PI);
  if (was < 0.12 && t >= 0.12) {
    sound('cast_wind', x, z, 80, 0.8);
    card({ tile: 'shock', x, y: y + 0.12, z, size: 1.4, grow: 4, life: 0.5, color: WIND, face: 'ground', hot: 0.8 });
    sparks(x, y + 0.5, z, 30, 6, { life: 0.7, size: 0.3, color: PALE, fadeTo: WIND, gravity: -1, drag: 2.6 }, true);
  }
  if (was < 1.35 && t >= 1.35) sound('hit_heavy', x, z, 60, 0.6);
  const i = 0;
  ribbon(i, x, y + 0.9, z, x + Math.sin(t * 6) * 1.1, y + 0.9 + 0.4 * Math.sin(t * 2), z + Math.cos(t * 6) * 1.1, 2.6, 0.15, Math.max(0, 0.8 - t * 0.35), WIND, 0.2, 1, 0.1);
  light(x + Math.cos(c.yaw) * 2, y + 2.4, z - Math.sin(c.yaw) * 2, 1.3, 8, 0.08, PALE);
  // From the side, low, the two of them back to back.
  const mx = (x + c.px) / 2;
  const mz = (z + c.pz) / 2;
  const cy = Math.max(y, g, kit.ground(mx + Math.cos(c.yaw) * 5, mz - Math.sin(c.yaw) * 5));
  Object.assign(c.shot, { x: mx, y: Math.max(y, g) + 1.25, z: mz, d: 5.2 - 0.25 * t, yaw: c.yaw + Math.PI / 2 + 0.28 - 0.1 * t, pitch: 0.06 + Math.max(0, cy - Math.max(y, g)) * 0.2, fov: 0, roll: 0 });
}
