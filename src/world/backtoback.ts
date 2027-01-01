/* Back to Back: you and Perrin, when you're on the same job (see duets.ts and together.ts). Two people who've fought each other often enough to
   know exactly where the other one's going to be. You fight it with whatever's in your hand, as you would out on the field: the blows
   are the ones it has there (see cuts.ts), and the rest of it goes round them. */
import { ELEMENT_COLOR, STAFFS } from '../engine/content';
import type { StaffId, WeaponKind } from '../engine/types';
import { act, apart, aside, camAt, card, chip, crater, crush, type CutFriend, type CutVictim, dark, during, each, easeIn, easeOut, fell, finish, flash, fling, frame, ground, key, lerp, light, lines, march, midY, on, pose, prop, propTo, punch, ribbon, rnd, seg, seize, shake, showAll, slow, sm, sound, sparks, st, stand, streak, tumble, up, actOn, vx, vz } from './cutaway';
import { CUTS, isCut } from './cuts';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { HUNG, stage } from './moves8';
import type { Unit } from './sim';
import { jolt, strike } from './spells';
import { type Beat, flow, type Stance } from './stance';
import { endsAt, standsOff } from './together';

const TAU = Math.PI * 2;
/** His half of it. */
const VIOLET = ELEMENT_COLOR.storm;
const PALE = '#e9ddff';
const NIGHT = '#0d0a1c';
const DIRT = '#8a7460';

const BB = {
  turn: 0.95, // round, and back to back
  one: 1.38, // you
  two: 1.78, // him
  three: 2.18, // you
  swap: 2.3, // and change
  four: 2.8, // him: off their feet
  five: 3.14, // you
  knee: 3.55, // his spear's a step
  up: 4.05,
  down: 4.85, // you, off the top of it
  coil: 5.35,
  wheel: 5.95, // everybody goes up
  sky: 6.1,
  dive: 6.62,
  blow: 6.92, // him, through the middle
  after: 7.9,
  clink: 8.62,
  late: 9.14, // one more
  end: 10.1,
};
/** The blows that hold for a moment as they land. */
const HOLDS = [BB.one, BB.two, BB.three, BB.four, BB.five, BB.down, BB.wheel, BB.blow];

// ---- How he stands. (Spear in the right hand; `both`: the left's on it too.)
const LANDS: Partial<Stance> = { drop: 0.6, lean: 0.5, r: [-0.6, -0.25, 0.35], rt: [-0.5, 0.15, -0.85], l: [0.35, -0.75, 0.5], rf: [-0.45, 0, -0.45], lf: [0.35, 0, 0.35], nod: -0.2 };
const EASY: Partial<Stance> = { drop: 0.06, hip: 0.1, lean: -0.04, r: [-0.5, -0.35, 0.45], rt: [0, 1, 0.08], l: [0.42, -0.72, 0.1], rf: [-0.28, 0, 0.08], lf: [0.3, 0, -0.08] };
const NODS: Partial<Stance> = { ...EASY, nod: 0.3 };
const READY: Partial<Stance> = { drop: 0.28, hip: -0.3, twist: -0.3, lean: 0.14, look: 0.5, r: [-0.45, -0.35, 0.25], rt: [0.25, 0.12, 0.95], both: 1, grip: 0.62, rf: [-0.36, 0, -0.4], lf: [0.3, 0, 0.42] };
/** Down on a knee, the spear held out flat in both hands: up you get. */
const STEP: Partial<Stance> = { drop: 0.52, lean: 0.3, r: [-0.42, -0.42, 0.72], rt: [1, 0.02, 0], both: 1, grip: 0.95, rf: [-0.3, 0, -0.5], lf: [0.34, 0, 0.42], nod: 0.05 };
const SINKS: Partial<Stance> = { ...STEP, drop: 0.6, lean: 0.42, r: [-0.42, -0.58, 0.64] };
const HEAVES: Partial<Stance> = { drop: 0.02, lean: -0.22, r: [-0.42, 0.72, 0.5], rt: [1, 0.05, 0], both: 1, grip: 0.95, rf: [-0.34, 0, -0.3], lf: [0.34, 0, 0.3], nod: -0.45 };
const WATCHES: Partial<Stance> = { drop: 0.14, lean: -0.1, r: [-0.55, -0.3, 0.4], rt: [-0.1, 0.95, 0.2], l: [0.4, -0.6, 0.25], rf: [-0.34, 0, 0.1], lf: [0.34, 0, -0.1], nod: -0.5 };
const GATHERS: Partial<Stance> = { drop: 0.68, lean: 0.5, r: [-0.55, -0.45, -0.35], rt: [-0.2, -0.3, 0.95], l: [0.5, -0.45, 0.35], rf: [-0.36, 0, -0.35], lf: [0.34, 0, 0.35], nod: -0.6 };
const SOARS: Partial<Stance> = { lean: -0.3, twist: -0.4, r: [-0.45, 0.85, -0.25], rt: [0.1, -0.5, 0.85], l: [0.45, 0.3, 0.75], rf: [-0.25, -0.55, -0.6], lf: [0.25, -0.45, 0.45], hang: 1, nod: 0.45 };
const FALLS: Partial<Stance> = { lean: 0.45, r: [-0.14, 0.1, 0.8], rt: [0.02, -1, 0.2], both: 1, grip: -0.5, rf: [-0.25, -0.7, -0.55], lf: [0.25, -0.35, -0.2], hang: 1, nod: 0.3 };
const PLANTED: Partial<Stance> = { drop: 0.62, lean: 0.55, r: [-0.12, -0.15, 0.85], rt: [0.02, -1, 0.15], both: 1, grip: -0.4, rf: [-0.45, 0, -0.35], lf: [0.42, 0, 0.35], nod: 0.1 };
const STROLL: Partial<Stance> = { walk: 1, lean: -0.02, r: [-0.5, -0.05, 0.42], rt: [-0.15, 0.72, -0.68], ls: 1, nod: -0.05 };
const SHOULDERED: Partial<Stance> = { drop: 0.05, hip: 0.12, lean: -0.06, r: [-0.5, -0.05, 0.42], rt: [-0.15, 0.72, -0.68], l: [0.42, -0.62, 0.08], rf: [-0.28, 0, 0.1], lf: [0.3, 0, -0.08] };
/** What they have in their hands, knocked together. */
const CLINKS: Partial<Stance> = { drop: 0.08, lean: 0.06, twist: 0.25, r: [-0.1, 0.1, 0.86], rt: [0.12, 0.8, 0.58], l: [0.42, -0.68, 0.08], rf: [-0.3, 0, 0.16], lf: [0.3, 0, -0.14], nod: -0.08 };

// ---- And how you do, where there's no blow being struck.
const SPRINGS: Partial<Stance> = { lean: 0.35, r: [-0.62, 0.1, -0.4], l: [0.6, 0.5, 0.45], rf: [-0.2, -0.92, -0.35], lf: [0.2, -0.32, 0.6], hang: 1, nod: -0.35 };
const TUCKED: Partial<Stance> = { lean: 0.75, r: [-0.5, -0.4, 0.55], l: [0.5, -0.4, 0.55], rf: [-0.2, -0.35, 0.4], lf: [0.2, -0.35, 0.4], hang: 1, nod: 0.5 };
const HOPS: Partial<Stance> = { drop: 0.1, lean: 0.25, r: [-0.7, -0.1, 0.35], l: [0.65, -0.05, 0.4], rf: [-0.25, -0.75, 0.3], lf: [0.25, -0.6, -0.25], hang: 1, nod: -0.1 };
/** An arm up in front of the face, and the wind of it going by. */
const BRACES: Partial<Stance> = { drop: 0.42, hip: -0.25, lean: 0.32, r: [-0.45, -0.35, 0.3], l: [0.02, 0.28, 0.66], rf: [-0.42, 0, -0.5], lf: [0.36, 0, 0.42], nod: 0.15 };
const TURNED: Partial<Stance> = { drop: 0.05, hip: 0.08, lean: -0.02, r: [-0.45, -0.72, 0.15], l: [0.42, -0.74, 0.12], rf: [-0.3, 0, 0.06], lf: [0.3, 0, -0.06] };

// ---- And how whoever's caught in the middle of it does.
const REELS: Partial<Stance> = { drop: 0.18, lean: -0.3, twist: 0.3, r: [-0.8, 0.1, 0.25], l: [0.8, 0.25, 0.1], rf: [-0.4, 0, -0.35], lf: [0.4, 0, 0.3], nod: 0.1 };
const SQUARES: Partial<Stance> = { drop: 0.16, lean: 0.12, r: [-0.5, -0.2, 0.55], l: [0.5, -0.25, 0.5], rf: [-0.4, 0, -0.2], lf: [0.4, 0, 0.25], nod: 0.1 };
const KNEELS: Partial<Stance> = { drop: 0.6, lean: 0.5, r: [-0.5, -0.65, 0.4], l: [0.45, -0.6, 0.5], rf: [-0.35, 0, -0.5], lf: [0.4, 0, 0.35], nod: 0.35 };
const FLOORED: Partial<Stance> = { drop: 0.85, lean: 0.85, r: [-0.6, -0.55, 0.55], l: [0.6, -0.55, 0.5], rf: [-0.5, 0, 0.35], lf: [0.5, 0, -0.55], nod: 0.5 };
/** (With a great long axe, or whatever it is: up out of the way; and then back behind him, or it's all you'd see.) */
const LOOMS: Partial<Stance> = { ...SQUARES, r: [-0.75, 0, 0.3], rt: [-0.45, 0.88, -0.1] };
const ROCKS: Partial<Stance> = { ...REELS, rt: [-0.6, 0.75, -0.3] };
const SAGS: Partial<Stance> = { ...KNEELS, r: [-0.75, -0.6, 0.05], rt: [-0.28, 0.14, -0.95] };
const PINNED: Partial<Stance> = { ...FLOORED, rt: [-0.3, 0.04, -0.95] };
const FLAILS: Partial<Stance> = { lean: -0.25, r: [-0.9, 0.35, 0.1], l: [0.9, 0.2, 0.3], rf: [-0.4, -0.7, 0.35], lf: [0.4, -0.75, -0.1], hang: 1 };

/** How you fight: with an edge, with weight, from a distance, or at the end of something long. */
type Way = 'edge' | 'weight' | 'shot' | 'line';
const WAY: Record<WeaponKind, Way> = { sword: 'edge', scythe: 'edge', axe: 'edge', spear: 'edge', daggers: 'edge', fans: 'edge', hammer: 'weight', flail: 'weight', gauntlets: 'weight', drum: 'weight', staff: 'shot', grimoire: 'shot', bow: 'shot', cannon: 'shot', talismans: 'shot', ring: 'shot', mirror: 'shot', chains: 'line', strings: 'line' };
/** What that weapon's blow is called (see `castWhat`): one of its three, or one of the others. */
const blowOf = (kind: WeaponKind, which: 0 | 1 | 2 | 'dash' | 'air' | 'charge' | 'heavy') => (typeof which === 'string' ? `${which}.${kind}` : kind === 'staff' ? 'staff' : kind === 'grimoire' ? ['page', 'fan', 'page'][which] : kind === 'gauntlets' && which === 2 ? 'gauntlets3' : `${kind}${which}`);

/** Strike with what's in your hand, to land at `lands`. */
function strikes(kind: WeaponKind, which: Parameters<typeof blowOf>[1], lands: number) {
  const what = blowOf(kind, which);
  const as = what === 'staff' ? 'staff0' : what;
  const lead = isCut(as) ? Math.max(0.06, CUTS[as].hit) : 0.25;
  if (!on(lands - lead)) return;
  st.p.castWhat = what;
  st.p.casts++;
  sound(WAY[kind] === 'weight' ? 'swing_heavy' : WAY[kind] === 'shot' ? (kind === 'bow' ? 'bow' : 'cast_whoosh') : 'swing', st.p.x, st.p.z, 90, 0.9);
}

/** Smoothly by way of all of these: [when, and each of the things that are so then]. */
function through(t: number, line: readonly (readonly number[])[], out: number[]) {
  let i = 0;
  while (i < line.length - 2 && t >= line[i + 1][0]) i++;
  const [a, b] = [line[i], line[i + 1]];
  const [z, y] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 2)]];
  const span = b[0] - a[0];
  const k = Math.min(1, Math.max(0, (t - a[0]) / span));
  for (let j = 1; j < a.length; j++) {
    const ma = i ? ((b[j] - z[j]) / (b[0] - z[0])) * span : 0;
    const mb = i < line.length - 2 ? ((y[j] - a[j]) / (y[0] - a[0])) * span : 0;
    const [k2, k3] = [k * k, k * k * k];
    out[j - 1] = (2 * k3 - 3 * k2 + 1) * a[j] + (k3 - 2 * k2 + k) * ma + (3 * k2 - 2 * k3) * b[j] + (k3 - k2) * mb;
  }
  return out;
}
const SHOT: number[] = [];

/** (Seen with nobody beside you, which is only ever in a test: somebody to say it all to.) */
const NOBODY = { u: { uid: -99, x: 0, y: 0, z: 0, yaw: 0, def: { scale: 1 } } as Unit, side: 1 } as CutFriend;

/** Where one of the crowd is in it: worked out afresh for each, every frame, into the same place. */
const SPOT = { x: 0, y: 0, z: 0, yaw: 0, spin: 0, gone: 0, hit: 0 };
const AT = [BB.one, BB.two, BB.three, BB.five, BB.four];

/**
 * Back to Back. He comes down in a bolt beside you; a look, a nod. Then it's you in front and him behind, and everybody
 * coming at you from both sides. You, him, you; change places; he has their feet out from under them, and you've what's coming up
 * behind. He goes down on a knee with his spear held out flat, and you run at it, and he throws you over his head at the biggest of them. You
 * come down on it. Then you send the whole lot of them up in the air, round and round; and while you hold them there
 * he comes down through the middle from very high up. After which the two of you walk away from it, and somebody who was up there longer than the rest lands.
 */
function backtoback() {
  const { c, t, PX, PZ, g0, tick, n } = stage();
  const f = c.friend ?? NOBODY;
  const s = f.side;
  const p = st.p;
  const kind: WeaponKind = STAFFS[c.blade as StaffId]?.kind ?? 'staff';
  const way = WAY[kind];
  const far = way === 'shot';
  const them = c.victims[0] as CutVictim | undefined;
  const size = them?.u.def.scale ?? 1;
  const great = size > 1.7;
  const M = -standsOff(size);
  const E = -endsAt(size);
  const crowd = c.victims.length - 1;
  /** With nobody much about but the one in front of them, it's the one in front of them that has all of it. */
  const few = crowd < 4;
  const YOURS = c.color;

  // ---- Time. (A blow that lands holds everything as it is for a moment.)
  c.pace = 1;
  for (const at of HOLDS) if (t >= at && t < at + 0.012) c.pace = at === BB.blow ? 0.06 : at === BB.down || at === BB.wheel ? 0.1 : 0.14;
  // (He's a long way to come down, and it's the best of it.)
  if (t >= BB.dive && t < BB.blow) c.pace = 0.55;
  c.lasts = BB.end + 0.5;
  slow(t < BB.blow ? 0.05 : 0.8);
  dark(0.18 * sm(seg(0, 0.3)) * (1 - sm(seg(BB.blow + 0.15, BB.after + 0.3))), NIGHT);
  if (t < BB.end - 0.05) apart();
  if (on(0)) {
    act('Idle', 0.1);
    crush(PX(M), PZ(M), 7);
    crush(c.ax, c.az, 6);
    crush(PX(E), PZ(E), 3.5);
    // (And nothing stood up in front of the lens, when it's all seen from a long way off.)
    for (let j = 0; j < 4; j++) crush(PX(-1.5, s * (8 + 4 * j)), PZ(-1.5, s * (8 + 4 * j)), 2.6);
    c.mem[1] = 0;
  }

  /** A way round from the line (radians, to your left), and so far out from the middle of the two of you. */
  const d1 = (a: number, r: number) => M + Math.cos(a) * r;
  const e1 = (a: number, r: number) => Math.sin(a) * r;
  const bump = (at: number, by: number, lead = 0.12, back = 0.26) => by * sm(seg(at - lead, at)) * (1 - sm(seg(at + 0.06, at + 0.06 + back)));

  // ---- You.
  const changes = sm(seg(BB.swap, BB.four - 0.12));
  const round = sm(seg(BB.turn, BB.one - 0.1));
  const side0 = (s * Math.PI) / 2;
  const kneel = M + 0.35;
  /** How far short of his spear you take off from, how far back you've to go for it. */
  const runs = M - (far ? 2.4 : 3.4);
  const steps = kneel - 0.78;
  const you = { d: 0, e: 0, a: 0, lift: 0 };
  let moving = 0;
  let stance: Stance | null = null;
  {
    const axis = few ? lerp(side0, lerp(0.95, -0.95, changes) * s, round) : lerp(side0, far ? 0 : Math.PI * changes * s, round);
    const rho = lerp(1.1, few ? 1.15 : far ? 0.5 * (1 - changes) + 0.01 : 0.58, round);
    const face = lerp(-0.45 * s, few ? 0 : Math.PI * changes * s, round);
    const into = far ? 0 : bump(BB.one, 0.7) + bump(BB.three, 0.7);
    you.d = d1(axis, rho) + Math.cos(face) * into;
    you.e = e1(axis, rho) + Math.sin(face) * into;
    you.a = face;
    if (few) you.a -= 0.28 * Math.sign(you.e) * round;
    if (t > BB.turn + 0.05 && t < BB.one - 0.18) moving = (t - BB.turn) * 4;
    if (t > BB.swap + 0.05 && t < BB.four - 0.14 && !(far && !few)) moving = (t - BB.swap) * 5;
  }
  const goes = BB.five - 0.1;
  if (t >= goes) {
    // Out through the lot behind; round; and back at a run.
    const k = far ? sm(seg(BB.five + 0.12, BB.knee - 0.1)) : easeOut(seg(goes, BB.five + 0.2));
    you.d = lerp(you.d, runs, k);
    you.e = lerp(you.e, 0, k);
    const about = sm(seg(BB.five + 0.2, BB.knee + 0.02));
    you.a = few ? you.a * (1 - about) : Math.PI * s * (1 - about);
    if (far && t > BB.five + 0.12 && t < BB.knee) moving = (t - BB.five) * 5;
    if (few && t > BB.five + 0.02 && t < BB.knee - 0.05) {
      you.lift = 0.7 * Math.sin(Math.PI * seg(BB.five, BB.knee - 0.05));
      stance = flow(t, [[BB.five, HOPS], [BB.knee, HOPS]]);
      moving = 0;
    }
  }
  const P1 = { d: far ? M + 0.9 : -(great ? 0.62 * size + 0.35 : 1.0), y: far ? 4.9 : great ? Math.min(5.5, 1.55 * size) : 4.1 };
  const W = far ? M - 0.6 : M - 1.3;
  const low = far ? P1.d - 0.5 : -(great ? 0.62 * size + 1.3 : 1.25);
  if (t >= BB.knee + 0.02) {
    if (t < BB.up - 0.1) {
      const k = easeIn(seg(BB.knee + 0.02, BB.up - 0.1)) * 0.5 + 0.5 * seg(BB.knee + 0.02, BB.up - 0.1);
      you.d = lerp(runs, steps - 0.25, k);
      moving = (you.d - runs) * 1.05 + 0.01;
      you.lift = 0.5 * sm(seg(BB.up - 0.22, BB.up - 0.1));
    } else if (t < BB.down) {
      const k = seg(BB.up, BB.down);
      const on1 = seg(BB.up - 0.1, BB.up);
      you.d = t < BB.up ? lerp(steps - 0.25, steps, on1) : lerp(steps, P1.d, k ** 0.9);
      you.lift = t < BB.up ? lerp(0.5, 0.72, on1) - 0.12 * Math.sin(Math.PI * on1) : lerp(0.72, P1.y, sm(Math.min(1, k * 1.25))) + 1.5 * Math.sin(Math.PI * k);
      if (!(far && t > 4.3)) stance = flow(t, [[BB.up - 0.1, SPRINGS], [BB.up + 0.12, SPRINGS], [BB.up + 0.26, TUCKED], [BB.down - 0.36, TUCKED], [BB.down - 0.25, HOPS]]);
      if (!far && t > BB.down - 0.24) stance = null;
      if (!far) tumble(TAU * sm(seg(BB.up + 0.14, BB.down - 0.24)));
    } else if (t < BB.coil) {
      // Down; and back out of the way of what's coming.
      const k = easeIn(seg(BB.down, BB.down + (far ? 0.4 : 0.14)));
      const hop = sm(seg(BB.down + 0.24, BB.coil));
      you.d = lerp(lerp(P1.d, low, k), W, hop);
      you.lift = P1.y * (1 - k) + (far ? 0 : 0.8 * Math.sin(Math.PI * hop));
      if (!far && hop > 0.02) stance = flow(t, [[BB.down + 0.24, HOPS], [BB.coil, HOPS]]);
    } else you.d = W;
    you.e = 0;
    you.a = 0;
  }
  if (t > BB.wheel + 0.5 && t < BB.after) stance = flow(t, [[BB.wheel + 0.5, TURNED], [BB.dive + 0.1, BRACES], [BB.after, BRACES]]);
  const last = t >= BB.after;
  const late = c.victims.find((v, i) => i > 0 && !v.big && v.u.def.scale < 1.5);
  if (last) {
    const turns = sm(seg(BB.clink - 0.3, BB.clink - 0.08)) * (1 - sm(seg(BB.clink + 0.12, BB.clink + 0.34)));
    const looks = late ? sm(seg(BB.late + 0.06, BB.late + 0.26)) : 0;
    you.d = E;
    you.e = (kind === 'grimoire' ? 1.35 : 0.95) * s;
    // (Less far round with a book: it'd come between you and being seen.)
    const far1 = kind === 'grimoire' ? 0.3 : 1;
    you.a = Math.PI + 0.25 * s + (0.95 * turns + 0.6 * looks) * s * far1;
    // (And what's on his shoulder always is on the right one: so it's the other that's to the lens.)
    if (kind === 'cannon') you.a = Math.PI - 0.7 - (s < 0 ? 0.3 * turns : 0);
    stance = flow(t, [[BB.after, TURNED], [BB.clink - 0.28, TURNED], [BB.clink, CLINKS], [BB.clink + 0.1, CLINKS], [BB.clink + 0.4, TURNED], [BB.late + 0.06, TURNED], [BB.late + 0.3, { ...TURNED, look: 0.75 * s, nod: 0.12 }], [BB.end - 0.35, { ...TURNED, look: 0.75 * s, nod: 0.12 }], [BB.end - 0.1, { ...TURNED, nod: 0.05 }]]);
  }
  stand(PX(you.d, you.e), PZ(you.d, you.e), c.yaw + you.a, you.lift);
  if (stance) pose(stance);
  if (moving > 0) march(moving, 'Running_A');
  if (kind !== 'grimoire' && kind !== 'cannon' && on(BB.one - 0.3)) sound('equip', p.x, p.z, 60, 0.5);
  strikes(kind, 0, BB.one);
  strikes(kind, 1, BB.three);
  strikes(kind, far || few ? 2 : 'dash', BB.five);
  if (far) strikes(kind, 'air', BB.down - 0.36);
  strikes(kind, 'air', BB.down);
  if (on(BB.coil)) {
    p.castWhat = blowOf(kind, 'charge');
    p.casts++;
    sound('charge', p.x, p.z, 120, 0.8);
  }
  strikes(kind, 'heavy', BB.wheel);

  // ---- Him.
  const his = { d: 0, e: 0, a: 0, y: 0 };
  {
    const axis = few ? lerp(-side0, lerp(-0.95, 0.95, changes) * s, round) : lerp(-side0, Math.PI * (far ? -1 + changes * 0.8 : 1 + changes) * s + (far ? 0 : -TAU * s), round);
    const rho = lerp(1.1, few ? 1.15 : far ? 0.75 + 0.75 * changes : 0.58, round);
    const face = lerp(0.45 * s, few ? 0 : -Math.PI * (1 - changes) * s, round);
    const into = bump(BB.two, 0.95) + bump(BB.four, 0.6);
    his.d = d1(axis, rho) + Math.cos(face) * into;
    his.e = e1(axis, rho) + Math.sin(face) * into;
    his.a = few ? face - 0.28 * Math.sign(his.e) * round : face;
  }
  f.stance = null;
  if (t < BB.turn + 0.1) {
    his.y = 9 * (1 - easeIn(seg(0, 0.1)));
    f.stance = flow(t, [[0, FALLS], [0.1, LANDS], [0.32, LANDS], [0.52, EASY], [0.64, EASY], [0.74, NODS], [0.86, EASY], [BB.turn + 0.1, READY]]);
    f.look = 0.75 * s * sm(seg(0.42, 0.56)) * (1 - sm(seg(0.84, 0.98)));
  } else if (t < BB.two - 0.34) f.stance = flow(t, [[BB.turn, READY], [BB.two, READY]]);
  else if (t > BB.swap + 0.02 && t < BB.four - 0.3) f.stance = flow(t, [[BB.swap, READY], [BB.four, READY]]);
  if (on(BB.two - 0.3)) actOn(f, 'spear0', 0.3);
  if (on(BB.four - 0.28)) actOn(f, 'heavy.scythe', 0.28);
  if (t >= BB.four + 0.3) {
    // Round to you, and down on a knee.
    const k = sm(seg(BB.four + 0.3, BB.knee));
    his.d = lerp(his.d, kneel, k);
    his.e = lerp(his.e, 0, k);
    const about = sm(seg(BB.up + 0.2, BB.up + 0.42));
    his.a = lerp(his.a, (Math.PI - 0.12) * s * (1 - about), k);
    f.stance = flow(t, [[BB.four + 0.3, READY], [BB.knee - 0.08, STEP], [BB.up - 0.12, STEP], [BB.up - 0.02, SINKS], [BB.up + 0.12, HEAVES], [BB.up + 0.26, HEAVES], [BB.up + 0.46, WATCHES], [BB.down + 0.12, WATCHES], [BB.down + 0.3, GATHERS], [BB.coil + 0.3, GATHERS]]);
  }
  const leaves = BB.coil + 0.12;
  if (t >= leaves) {
    his.y = 40 * easeIn(seg(leaves, leaves + 0.35));
    f.hidden = t > leaves + 0.3;
  }
  const HIGH = 15 + 1.5 * size;
  if (t >= BB.sky) {
    const k = easeIn(seg(BB.dive, BB.blow));
    his.d = great ? -0.35 * size : 0;
    his.e = 0;
    his.a = 0;
    his.y = (HIGH + 1.2 * Math.sin(Math.PI * 0.5 * seg(BB.sky, BB.dive))) * (1 - k);
    f.hidden = t > BB.blow + 0.35;
    f.stance = flow(t, [[BB.sky, SOARS], [BB.dive - 0.04, SOARS], [BB.dive + 0.08, FALLS], [BB.blow, FALLS], [BB.blow + 0.05, PLANTED]]);
  }
  if (last) {
    const k = seg(BB.after - 0.1, BB.clink - 0.3);
    const turns = sm(seg(BB.clink - 0.3, BB.clink - 0.08)) * (1 - sm(seg(BB.clink + 0.12, BB.clink + 0.34)));
    const looks = late ? sm(seg(BB.late + 0.02, BB.late + 0.2)) : 0;
    const away = 2.5 * (1 - k);
    his.d = E + away;
    his.e = -0.95 * s;
    his.y = 0;
    his.a = Math.PI - 0.1 * s - 1.1 * s * turns - 0.9 * s * looks;
    f.hidden = false;
    f.stance = k < 1 ? flow(t, [[BB.after, STROLL], [BB.clink, STROLL]]) : flow(t, [[BB.clink - 0.3, SHOULDERED], [BB.clink - 0.02, CLINKS], [BB.clink + 0.1, CLINKS], [BB.clink + 0.38, SHOULDERED], [BB.late + 0.02, SHOULDERED], [BB.late + 0.22, { ...SHOULDERED, look: -0.75 * s, nod: 0.12 }], [BB.end - 0.42, { ...SHOULDERED, look: -0.75 * s, nod: 0.12 }], [BB.end - 0.15, { ...SHOULDERED, look: 0.55 * s }]]);
    if (k < 1) f.gait = { clip: 'Walking_A', metres: 2.5 - away };
  }
  const [hx, hz] = [PX(his.d, his.e), PZ(his.d, his.e)];
  const hy = ground(hx, hz) + his.y;
  Object.assign(f, { x: hx, y: hy, z: hz });
  f.u.yaw = c.yaw + his.a;
  /** Out from him, the way he's facing. */
  const fx = (r: number) => hx + Math.sin(f.u.yaw) * r;
  const fz = (r: number) => hz + Math.cos(f.u.yaw) * r;

  // ---- And everybody else.
  /** Where the one that's hit at each of those times is, round from the line, and how far out. */
  const where = (i: number, at: number) => {
    const j = i - 1;
    const g = j % 5;
    const q = Math.floor(j / 5);
    const way1 = j % 2 ? 1 : -1;
    SPOT.hit = few ? BB.four : AT[g];
    const rear = !few && (g === 1 || g === 3);
    const out = q >= 4;
    // (Nobody on the side it's seen from.)
    const a = out ? -s * (1.57 + 0.24 * ((j % 9) - 4)) : few ? way1 * (0.95 + 0.3 * q) : rear ? Math.PI - way1 * (0.14 + (way1 === s ? 0.28 : 0.1) * (q % 4)) : way1 * (way1 === s ? 0.46 + 0.07 * q : 0.52 + 0.24 * (q % 4) + 0.1 * (g >> 1));
    const r0 = (great && !rear ? 4.9 : 4.3) + (out ? 0.7 * (q - 3) : 0.75 * q);
    const r1 = 2.5 + 0.3 * (q % 4) + (out ? 2 : 0) + (g === 4 ? 0.3 : 0);
    const v = c.victims[i];
    const hit = SPOT.hit + 0.02 * (q % 4);
    const flies = 0.62 + 0.25 * rnd(i, 3);
    const k = Math.min(1, Math.max(0, (at - hit) / flies));
    const r = at < hit ? lerp(r0, r1, sm(Math.min(1, Math.max(0, (at - hit + 0.5) / 0.44)))) : r1 + (4 + 3.5 * rnd(i, 4)) * easeOut(k);
    const from = sm(Math.min(1, at / 0.8));
    let [x, z] = [lerp(v.hx, PX(d1(a, r), e1(a, r)), from), lerp(v.hz, PZ(d1(a, r), e1(a, r)), from)];
    // (Nobody's thrown through whoever's too big to be.)
    if (great) {
      const [ox, oz] = [x - c.ax, z - c.az];
      const o = Math.hypot(ox, oz) || 1;
      const clear = 0.75 * size + 0.6;
      if (o < clear) [x, z] = [c.ax + (ox / o) * clear, c.az + (oz / o) * clear];
    }
    SPOT.x = x;
    SPOT.z = z;
    SPOT.gone = at < hit ? 0 : Math.max(k, 0.001);
    SPOT.y = ground(x, z) + (k > 0 && k < 1 ? 4 * k * (1 - k) * (g === 4 ? 3 : 1.5 + rnd(i, 5)) : 0);
    SPOT.spin = k > 0 ? -(Math.PI / 2 + (rnd(i, 6) < 0.4 ? TAU : 0)) * easeOut(k) : 0;
    SPOT.yaw = c.yaw + a + Math.PI;
  };
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.12);
    const k2 = sm(seg(BB.wheel, BB.wheel + 0.6));
    if (t >= BB.blow) {
      fell(v, BB.blow, 6, 1);
      if (v === late && c.total) {
        // One more.
        // (Laid out by the blow already, as he goes up; so he comes down like it, flat on his back between the two of them.)
        const [x, z] = [PX(E + 2, -0.5 * s), PZ(E + 2, -0.5 * s)];
        const k = seg(BB.late - 0.4, BB.late);
        v.keeps = t > BB.blow + 0.3;
        if (t < BB.end - 0.05) {
          const y = ground(x, z) + (t < BB.late - 0.4 ? 60 : 15 * (1 - easeIn(k)) + 0.35 * Math.sin(Math.PI * seg(BB.late, BB.late + 0.16)));
          seize(v, x, y, z);
          v.stance = null;
          v.u.yaw = c.yaw + 1.45 * s;
        }
      }
      return;
    }
    if (i === 0) {
      // Whoever it's all about.
      const shove = 0.5 * (sm(seg(BB.one, BB.one + 0.15)) + sm(seg(BB.three, BB.three + 0.15))) * (1 - sm(seg(BB.swap, BB.four - 0.1)));
      const rises = great ? 0 : 3.6 * easeOut(seg(BB.four, BB.four + 0.55)) + 0.15 * Math.sin(t * 5);
      const falls = easeIn(seg(BB.down, BB.down + 0.14));
      let y = rises * (1 - falls) * (t < BB.four ? 0 : 1);
      y = lerp(y, (great ? 1.4 : 4.5) + 0.3 * Math.sin(t * 9), k2);
      const d = lerp(shove, 0, k2);
      const [x, z] = [PX(d), PZ(d)];
      seize(v, lerp(v.hx, x, sm(seg(0, 0.5))), ground(x, z) + y, lerp(v.hz, z, sm(seg(0, 0.5))));
      v.u.yaw = c.yaw + Math.PI + (great ? 0 : 7 * k2 * seg(BB.wheel, BB.blow));
      if (!great && t > BB.four && t < BB.down) v.spin = -0.9 * easeOut(seg(BB.four, BB.four + 0.4));
      const [squares, reels] = great ? [LOOMS, ROCKS] : [SQUARES, REELS];
      const line: Beat[] = [[0, squares], [BB.one - 0.02, squares], [BB.one + 0.06, reels], [BB.one + 0.4, squares], [BB.three - 0.02, squares], [BB.three + 0.06, reels], [BB.three + 0.4, squares], [BB.four, squares]];
      if (great) line.push([BB.four + 0.12, SAGS], [BB.down - 0.01, SAGS], [BB.down + 0.1, PINNED], [BB.wheel, PINNED], [BB.wheel + 0.3, HUNG]);
      else line.push([BB.four + 0.08, FLAILS], [BB.down - 0.01, FLAILS], [BB.down + 0.12, FLOORED], [BB.wheel, FLOORED], [BB.wheel + 0.2, FLAILS]);
      v.stance = flow(t, line);
      return;
    }
    where(i, Math.min(t, BB.wheel));
    let { x, y, z, spin } = SPOT;
    const big = v.u.def.scale;
    let yaw = SPOT.yaw;
    const { hit, gone } = SPOT;
    // Up, and round, and round.
    if (k2 > 0) {
      const a = Math.atan2(x - c.ax, z - c.az) + 5.2 * seg(BB.wheel, BB.blow) ** 1.3;
      const r = lerp(Math.hypot(x - c.ax, z - c.az), 3 + 0.55 * size + 3.4 * rnd(i, 7), k2);
      x = c.ax + Math.sin(a) * r;
      z = c.az + Math.cos(a) * r;
      y = lerp(y, g0 + 1 + (5.5 + 0.9 * size) * rnd(i, 8), k2);
      spin = lerp(spin, -1.2 * (1 + t * rnd(i, 9)), k2);
      yaw += 6 * k2 * (t - BB.wheel);
    }
    seize(v, x, y, z);
    // (Laid out on the ground he's on his back, not floating at his own waist's height.)
    if (gone > 0) v.y -= 0.82 * big * (gone < 1 ? gone : 1) * (1 - k2);
    v.spin = spin;
    v.u.yaw = yaw;
    if (gone > 0) v.stance = flow(t, [[hit, REELS], [hit + 0.1, FLAILS], [hit + 0.5, FLAILS], [hit + 0.8, { r: [-0.9, -0.3, 0.05], l: [0.9, -0.1, 0.05], rf: [-0.35, -0.95, 0], lf: [0.3, -0.92, 0.1], hang: 1 }], [BB.wheel, { r: [-0.9, -0.3, 0.05], l: [0.9, -0.1, 0.05], rf: [-0.35, -0.95, 0], lf: [0.3, -0.92, 0.1], hang: 1 }], [BB.wheel + 0.25, FLAILS]]);
    if (on(hit - 0.52)) actOn(v, 'Running_A', 0.5);
    if (on(hit - 0.2)) actOn(v, '1H_Melee_Attack_Chop', 0.6);
  });

  // ---- The blows.
  /** Everybody that one's for. */
  const lands = (at: number, frac: number, color: string) => {
    if (!on(at)) return;
    each((v, i) => {
      if (i === 0) {
        if (at === BB.two && !few) return;
        if (at === BB.five && !few) return;
      } else {
        where(i, at);
        if (at !== BB.down && SPOT.hit !== at) return;
        if (at === BB.down) return;
      }
      chip(v, frac);
      v.u.flash = 0.12;
      if (i < 9) hitFx(vx(v), midY(v), vz(v), 1.9 + 0.5 * v.u.def.scale, color);
    });
    punch(0.4);
    shake(0.55);
  };
  const ahead = (r: number, a = 0) => ({ x: p.x + Math.sin(p.yaw + a) * r, z: p.z + Math.cos(p.yaw + a) * r });
  /** What a blow of yours throws out in front of you. */
  const yours = (i: number, at: number, big: number, upright: number) => {
    if (way === 'edge' && during(at - 0.02, at + 0.24)) {
      const k = seg(at - 0.02, at + 0.24);
      const [q, r] = [ahead(lerp(1.2, 6.2, easeOut(k))), ahead(8)];
      propTo(4 + i, 'crescent', q.x, p.y + 1.15, q.z, r.x, p.y + 1.15, r.z, 3.6 * big * (0.6 + 0.4 * k), 1 - k * k, YOURS).h = upright;
    }
    if (way === 'weight' && on(at)) {
      const q = ahead(1.9);
      shock(q.x, q.z, 8.5 * big, 0.4, 0, YOURS);
      shock(q.x, q.z, 5 * big, 0.5, 0.05, '#ffffff');
      card({ tile: 'burst', x: q.x, y: p.y + 0.9, z: q.z, size: 2.6 * big, grow: 1.8, life: 0.24, color: YOURS, hot: 1, rot: i });
      for (let j = 0; j < 7; j++) card({ tile: 'debris', body: 1, x: q.x, y: p.y + 0.3, z: q.z, size: 0.3 + 0.3 * rnd(j, i), life: 0.7, vx: Math.sin(p.yaw + (j - 3) * 0.3) * 8, vz: Math.cos(p.yaw + (j - 3) * 0.3) * 8, vy: 4 + 4 * rnd(j, i + 5), spin: 7, color: DIRT, hot: 0 });
    }
    if (far && during(at - 0.1, at)) {
      const k = seg(at - 0.1, at);
      for (let j = 0; j < 3; j++) {
        const q = ahead(lerp(0.9, 3.6, k), (j - 1) * 0.42 * k);
        const r = ahead(9, (j - 1) * 0.42);
        propTo(4 + j, kind === 'bow' ? 'arrow' : 'comet', q.x, up(0.56), q.z, r.x, up(0.52), r.z, kind === 'bow' ? 0.3 : 0.55 * big, 1, YOURS);
        if (kind === 'bow') c.props[4 + j].h = 2;
      }
    }
    if (far && on(at)) for (let j = 0; j < 3; j++) {
      const q = ahead(3.8, (j - 1) * 0.42);
      card({ tile: 'burst', x: q.x, y: up(0.5), z: q.z, size: 1.6 * big, grow: 2, life: 0.24, color: YOURS, hot: 1, rot: j });
      const r = ahead(8, (j - 1) * 0.42);
      streak(q.x, up(0.52), q.z, r.x, up(0.5), r.z, 0.2, 0.18, YOURS);
    }
    if (way === 'line' && on(at)) for (let j = 0; j < 5; j++) {
      const r = ahead(6.5, (j - 2) * 0.3);
      streak(p.x, up(0.55), p.z, r.x, p.y + 0.7 + 0.35 * j, r.z, 0.16, 0.26, j % 2 ? '#ffffff' : YOURS);
    }
    if (on(at)) {
      sound(way === 'weight' ? 'hit_heavy' : far ? 'hit_spell' : 'hit', p.x, p.z, 120, 1);
      light(ahead(2).x, p.y + 1.5, ahead(2).z, 4, 9, 0.2, YOURS);
    }
  };
  yours(0, BB.one, 1, 0.1);
  yours(1, BB.three, 1.1, 0.25);
  yours(2, BB.five, 1.25, 0);
  lands(BB.one, 0.05, YOURS);
  lands(BB.two, 0.05, VIOLET);
  lands(BB.three, 0.05, YOURS);
  lands(BB.four, 0.06, VIOLET);
  lands(BB.five, 0.05, YOURS);

  // ---- His.
  if (on(0)) {
    strike(hx, ground(hx, hz), hz, 17, 0.5, 0.3, 3);
    flash(0.55);
    frame(0.05, PALE);
    shake(1);
    sound('thunder', hx, hz, 200, 1);
  }
  if (on(0.1)) {
    shock(hx, hz, 7, 0.45, 0, VIOLET);
    jolt(hx, hy + 0.4, hz, 0.8, 1);
    sound('slam', hx, hz, 120, 0.7);
  }
  if (during(BB.two - 0.05, BB.two + 0.22)) {
    const k = seg(BB.two - 0.05, BB.two + 0.22);
    propTo(8, 'spear', fx(lerp(0.4, 2.4, easeOut(k))), hy + 1.35, fz(lerp(0.4, 2.4, easeOut(k))), fx(9), hy + 1.3, fz(9), 5, 0.9 * (1 - k * k), VIOLET);
  }
  if (on(BB.two)) {
    streak(fx(1), hy + 1.35, fz(1), fx(8), hy + 1.3, fz(8), 0.35, 0.2, PALE);
    jolt(fx(3), hy + 1.3, fz(3), 0.7, 2);
    sound('cast_lightning', hx, hz, 120, 0.9);
    sound('hit_heavy', hx, hz, 120, 0.8);
  }
  if (during(BB.four - 0.16, BB.four + 0.26)) {
    const k = seg(BB.four - 0.16, BB.four + 0.1);
    const a = f.u.yaw + 1.9 - 5.2 * easeOut(k);
    const r = 2.9;
    ribbon(9, hx, hy + 0.55, hz, hx + Math.sin(a) * r, hy + 0.55, hz + Math.cos(a) * r, 2.6, 1.1, 1 - seg(BB.four + 0.02, BB.four + 0.26), VIOLET);
  }
  if (on(BB.four)) {
    shock(hx, hz, 11, 0.45, 0, VIOLET);
    shock(c.ax, c.az, 6 + 2 * size, 0.5, 0.04, PALE);
    jolt(fx(2.6), hy + 0.5, fz(2.6), 1, 4);
    for (let j = 0; j < 10; j++) card({ tile: 'smoke', smoke: true, x: fx(1.5) + Math.sin(j) * 2, y: hy + 0.3, z: fz(1.5) + Math.cos(j) * 2, size: 1.4, grow: 1.8, life: 0.6, vx: Math.sin(j) * 3, vz: Math.cos(j) * 3, vy: 1, alpha: 0.35, color: DIRT });
    sound('cast_lightning', hx, hz, 140, 0.8);
    sound('slam', hx, hz, 140, 0.9);
  }

  // ---- Up you go.
  if (on(BB.up - 0.1)) sound('tap', hx, hz, 90, 1);
  if (on(BB.up)) {
    shock(hx, hz, 6, 0.4, 0, VIOLET);
    jolt(PX(steps), hy + 1.1, PZ(steps), 0.6, 6);
    sound('swing_heavy', hx, hz, 120, 1);
    sound('cast_wind', hx, hz, 120, 0.7);
    punch(0.3);
    shake(0.4);
  }
  if (t > BB.up && t < BB.down && tick(24)) card({ tile: 'glint', x: p.x + (rnd(n, 1) - 0.5), y: up(0.35) + rnd(n, 2), z: p.z + (rnd(n, 3) - 0.5), size: 0.5, life: 0.5, vy: -1.5, color: n % 2 ? VIOLET : YOURS, hot: 1 });

  // ---- And down.
  if (far) for (const at of [BB.down - 0.36, BB.down]) if (during(at - 0.14, at + 0.02) && them) {
    const k = seg(at - 0.14, at);
    for (let j = 0; j < 3; j++) {
      const [x1, y1, z1] = [vx(them) + (j - 1) * 0.5 * size, midY(them), vz(them)];
      const [x0, y0, z0] = [p.x + Math.sin(p.yaw) * 0.6, up(0.55), p.z + Math.cos(p.yaw) * 0.6];
      propTo(4 + j, kind === 'bow' ? 'arrow' : 'comet', lerp(x0, x1, k), lerp(y0, y1, k), lerp(z0, z1, k), x1 + (x1 - x0), y1 + (y1 - y0), z1 + (z1 - z0), kind === 'bow' ? 0.3 : 0.7, 1, YOURS);
      if (kind === 'bow') c.props[4 + j].h = 2.2;
    }
  }
  if (!far && during(BB.down - 0.1, BB.down + 0.16)) {
    const k = seg(BB.down - 0.1, BB.down + 0.16);
    const a = lerp(2.3, -0.5, easeOut(k));
    const r = 2.3;
    // (Over the head and down in front: an arc stood on its edge along the line.)
    ribbon(10, p.x, up(0.5), p.z, p.x + Math.sin(c.yaw) * Math.cos(a) * r, up(0.5) + Math.sin(a) * r, p.z + Math.cos(c.yaw) * Math.cos(a) * r, 2.2 * s * (s > 0 ? 1 : -1), 0.9, 1 - k * k, YOURS, Math.cos(c.yaw), 0, -Math.sin(c.yaw));
  }
  if (far && on(BB.down - 0.36) && them) {
    hitFx(vx(them), midY(them), vz(them), 2.2 + size, YOURS);
    chip(them, 0.05);
    shake(0.4);
    sound('hit_spell', c.ax, c.az, 120, 0.8);
  }
  if (on(BB.down) && them) {
    const y = midY(them);
    hitFx(vx(them), y, vz(them), 3 + size, YOURS);
    chip(them, 0.1);
    them.u.flash = 0.12;
    punch(0.8);
    shake(1);
    lines(0.6);
    sound('hit_heavy', c.ax, c.az, 150, 1);
    sound('clang_big', c.ax, c.az, 150, 0.5);
    light(vx(them), y, vz(them), 6, 14, 0.25, YOURS);
  }
  if (on(BB.down + 0.13)) {
    shock(c.ax, c.az, 12, 0.5, 0, YOURS);
    shock(c.ax, c.az, 8, 0.5, 0.06, '#ffffff');
    shake(0.9);
    sound('slam', c.ax, c.az, 150, 1);
    for (let j = 0; j < 12; j++) {
      const a = (j / 12) * TAU;
      card({ tile: 'smoke', smoke: true, x: c.ax + Math.sin(a) * 1.5, y: g0 + 0.5, z: c.az + Math.cos(a) * 1.5, size: 1.8, grow: 2, life: 0.8, vx: Math.sin(a) * 6, vz: Math.cos(a) * 6, vy: 0.8, alpha: 0.45, color: DIRT });
    }
  }
  if (on(leaves)) {
    strike(hx, ground(hx, hz), hz, 20, 0.45, 0.25, 9);
    shock(hx, hz, 7, 0.4, 0, VIOLET);
    sound('thunder', hx, hz, 180, 0.7);
  }

  // ---- The wheel: yours.
  if (t > BB.coil && t < BB.wheel && tick(30)) {
    const a = rnd(n, 31) * TAU;
    const r = 2.2 + rnd(n, 32);
    card({ tile: 'glint', x: p.x + Math.sin(a) * r, y: up(0.2 + 0.7 * rnd(n, 33)), z: p.z + Math.cos(a) * r, size: 0.7, grow: 0.3, life: 0.28, vx: -Math.sin(a) * r * 3.4, vz: -Math.cos(a) * r * 3.4, color: n % 3 ? YOURS : c.core, hot: 1 });
  }
  yours(3, BB.wheel, 1.7, 0);
  if (on(BB.wheel)) {
    sound('cast_wind', c.ax, c.az, 200, 1);
    sound('blast_wind', c.ax, c.az, 200, 0.8);
    shock(c.ax, c.az, 20, 0.6, 0, YOURS);
    shock(c.ax, c.az, 13, 0.5, 0.08, c.core);
    punch(0.7);
    shake(1);
    each((v, i) => {
      chip(v, 0.07);
      // (Not the one in front: it'd be all you could see.)
      if (i > 0 && i < 9) hitFx(vx(v), midY(v), vz(v), 1.8, YOURS);
    });
  }
  const spun = easeOut(seg(BB.wheel, BB.wheel + 0.45));
  const R = 6.2 + 0.6 * size;
  const tall = 10 + 1.6 * size;
  if (t > BB.wheel && t < BB.blow + 0.05) {
    const a = 1 - seg(BB.blow - 0.02, BB.blow + 0.05);
    prop(0, 'twister', c.ax, g0, c.az, 2 * R * lerp(0.4, 1, spun), 0.5 * a * spun, YOURS).h = tall * lerp(0.3, 1, spun);
    for (let j = 0; j < 4; j++) {
      const y = g0 + 0.7 + (j / 4) * tall * 0.85 * spun;
      const b = (t - BB.wheel) * (7 + j) + j * 1.7;
      const r = R * (0.62 + 0.12 * j);
      // (Yours from the bottom; and then his, coming down it.)
      const mine = t < BB.dive || j < 2;
      ribbon(11 + j, c.ax, y, c.az, c.ax + Math.sin(b) * r, y, c.az + Math.cos(b) * r, 3.1, 0.9 + 0.2 * j, 0.95 * a * spun, mine ? YOURS : VIOLET);
    }
    if (tick(30)) {
      const b = rnd(n, 41) * TAU;
      const r = R * (0.5 + 0.5 * rnd(n, 42));
      card({ tile: n % 3 ? 'debris' : 'smoke', smoke: n % 3 === 0, body: n % 3 ? 1 : undefined, x: c.ax + Math.sin(b) * r, y: g0 + tall * rnd(n, 43) * spun, z: c.az + Math.cos(b) * r, size: n % 3 ? 0.4 : 2.6, grow: n % 3 ? 1 : 1.6, life: 0.55, vx: Math.cos(b) * 15, vz: -Math.sin(b) * 15, vy: 6, spin: 6, color: DIRT, alpha: n % 3 ? 1 : 0.3, hot: 0 });
      shake(0.25);
    }
    if (tick(10)) light(c.ax, g0 + 4, c.az, 7, 24, 0.14, YOURS);
  }

  // ---- And the middle of it: his.
  if (t > BB.sky && t < BB.blow + 0.12) {
    const k = easeOut(seg(BB.sky, BB.dive - 0.06));
    const gone = seg(BB.blow, BB.blow + 0.12);
    const L = lerp(3, 10.5, k);
    // (Its point well down ahead of him, and his own spear somewhere in the heart of it.)
    propTo(1, 'spear', hx, hy - 1.2, hz, hx, hy - 9, hz, L, 0.9 * (1 - gone) * k, VIOLET);
    if (tick(20)) {
      const a = rnd(n, 51) * TAU;
      streak(hx + Math.sin(a) * 2.4, hy + 3 + 3 * rnd(n, 52), hz + Math.cos(a) * 2.4, hx, hy + 1.8, hz, 0.05, 0.12, PALE);
      light(hx, hy + 1, hz, 5, 14, 0.12, VIOLET);
    }
  }
  if (on(BB.sky)) sound('cast_lightning', hx, hz, 240, 0.9);
  if (on(BB.dive)) {
    sound('dive', c.ax, c.az, 240, 1);
    lines(0.8);
  }
  if (on(BB.blow)) {
    flash(0.25);
    shake(2.2);
    punch(1.3);
    lines(1);
    for (const id of ['explosion', 'thunder', 'slam', 'finisher']) sound(id, c.ax, c.az, 260, 1);
    crater(c.ax, c.az, 5);
    strike(c.ax, g0, c.az, 32, 1, 0.34, 21);
    for (let j = 0; j < 5; j++) {
      const a = (j / 5) * TAU + 0.5;
      strike(c.ax + Math.sin(a) * 6.5, ground(c.ax + Math.sin(a) * 6.5, c.az + Math.cos(a) * 6.5), c.az + Math.cos(a) * 6.5, 15, 0.35, 0.28, 30 + j);
    }
    for (let j = 0; j < 4; j++) shock(c.ax, c.az, 20 + 12 * j, 0.55 + 0.12 * j, 0.05 * j, j % 2 ? YOURS : VIOLET);
    light(c.ax, g0 + 3, c.az, 16, 50, 0.55, PALE);
    for (let j = 0; j < 26; j++) {
      const a = rnd(j, 1) * TAU;
      const v = 9 + 15 * rnd(j, 2);
      const solid = j % 3 > 0;
      card({ tile: solid ? 'debris' : 'smoke', smoke: !solid, body: solid ? 1 : undefined, x: c.ax + Math.sin(a) * 2, y: g0 + 0.6, z: c.az + Math.cos(a) * 2, size: solid ? 0.7 : 4, grow: solid ? 1 : 2.2, life: solid ? 1.3 : 1.7, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: solid ? 9 * rnd(j, 3) + 5 : 1.5, spin: 6, color: DIRT, alpha: solid ? 1 : 0.5, hot: 0 });
    }
    sparks(c.ax, g0 + 1.5, c.az, 40, 21, { life: 1, size: 0.3, color: '#ffffff', fadeTo: YOURS, gravity: 5, drag: 0.8 });
    sparks(c.ax, g0 + 1.5, c.az, 40, 17, { life: 1.1, size: 0.34, color: PALE, fadeTo: VIOLET, gravity: 5, drag: 0.8 });
    each((v, i) => {
      // (All of what it's worth, and a bit over: which is what the other pairs come to, what with one thing and another.)
      finish(v, Math.max(0.5, 1.18 - v.dealt / Math.max(1, v.full)));
      if (i < 8) hitFx(vx(v), midY(v), vz(v), 2.6, i % 2 ? VIOLET : YOURS);
      if (v === late) return;
      Object.assign(v.u, { x: v.x, y: v.y, z: v.z });
      fling(v, PX(-1), PZ(-1), 9 + 8 * rnd(i, 11), 9 + 9 * rnd(i, 12), 0.2);
    });
  }
  // (Everybody it's landed on, for as long as it's held, and a moment after.)
  if (t >= BB.blow && t < BB.blow + 0.12) each((v) => void (v.struck = 1 - 0.8 * seg(BB.blow + 0.03, BB.blow + 0.12)));
  if (t > BB.blow && t < BB.blow + 0.9) {
    // Two rings going out through the crowd, one after the other: his, and yours.
    for (let j = 0; j < 2; j++) {
      const q = seg(BB.blow + 0.1 * j, BB.blow + 0.75 + 0.1 * j);
      if (q > 0 && q < 1) propTo(2 + j, 'gale', c.ax, g0 + 0.7, c.az, c.ax, g0 + 4.7, c.az, 6 + 42 * easeOut(q), 0.9 * (1 - q * q), j ? YOURS : VIOLET).k = 0.35;
    }
    shake(0.7 * (1 - seg(BB.blow, BB.blow + 0.9)));
    if (tick(14)) {
      const a = rnd(n, 61) * TAU;
      const r = 3 + 9 * rnd(n, 62);
      jolt(c.ax + Math.sin(a) * r, g0 + 0.6, c.az + Math.cos(a) * r, 0.5, n);
    }
  }

  // ---- And that's that.
  if (t > BB.blow + 0.5 && t < BB.end - 0.4 && tick(5)) {
    const a = rnd(n, 71) * TAU;
    const r = 2 + 4 * rnd(n, 72);
    card({ tile: 'smoke', smoke: true, x: c.ax + Math.sin(a) * r, y: g0 + 0.8, z: c.az + Math.cos(a) * r, size: 2.6, grow: 2, life: 1.5, vy: 1.6, alpha: 0.28, color: '#9a8f9c' });
    card({ tile: 'glint', x: c.ax + Math.cos(a) * r, y: g0 + 0.5, z: c.az + Math.sin(a) * r, size: 0.7, life: 0.9, vy: 2, color: n % 2 ? VIOLET : YOURS, hot: 1 });
  }
  if (on(BB.clink)) {
    const [x, z] = [PX(E - 0.25), PZ(E - 0.25)];
    card({ tile: 'glint', x, y: up(0.72), z, size: 1.5, life: 0.25, hot: 1, color: '#ffffff' });
    sparks(x, up(0.72), z, 8, 4, { life: 0.35, size: 0.14, color: '#ffffff', fadeTo: YOURS, gravity: 6, drag: 2 });
    sound('tap', x, z, 60, 1);
    sound('clang_big', x, z, 60, 0.25);
  }
  if (on(BB.late) && late) {
    const [x, z] = [vx(late), vz(late)];
    shock(x, z, 4, 0.4, 0, '#cbb9a4');
    for (let j = 0; j < 8; j++) card({ tile: 'smoke', smoke: true, x: x + Math.sin(j) * 0.6, y: ground(x, z) + 0.3, z: z + Math.cos(j) * 0.6, size: 0.9, grow: 2, life: 0.7, vx: Math.sin(j) * 2.4, vz: Math.cos(j) * 2.4, vy: 0.6, alpha: 0.45, color: DIRT });
    sound('slam', x, z, 60, 0.8);
    shake(0.35);
  }

  // ---- The shots. (All from the one side of the line.)
  const see = (d: number, e: number, h: number, at: [number, number], y: number, fov = 0, roll = 0) => {
    const [x, z] = [PX(d, e), PZ(d, e)];
    camAt(x, Math.max(ground(x, z) + 0.7, g0 + h), z, PX(at[0], at[1]), y, PZ(at[0], at[1]), fov, roll);
  };
  if (on(0.02)) f.tidy = { x: PX(M + 2), z: PZ(M + 2) };
  if (on(BB.blow + 0.06)) f.tidy = { x: PX(E + 3.5), z: PZ(E + 3.5) };
  const gM = ground(PX(M), PZ(M));
  // (In close, nobody's kept in who'd only be a shoulder across the lens.)
  if (t < BB.turn) aside();
  else if (t > BB.sky) showAll();
  if (t < BB.coil) {
    // Close on the two of them; out and round to the side as it starts; down by the spear; and up after you.
    // (From further round behind the two of them, if there's somebody that size to have in it; or nobody else to, and they're side by side.)
    const S = 0.55 * size;
    const B = few ? 0.95 : great ? 0.5 : 0;
    const [a, r, h, ld, ly, fov] = through(t, [
      [0, 0.72, 4.5, 1.5, 0, 1.25, 0],
      [BB.turn, 0.86 + (great ? 0.3 : 0), 3.9, 1.5, 0, 1.25, 0],
      [BB.one, 1.2 + B, 5, 1.7, 0.3, 1.25, 2],
      [BB.swap, 1.45 + B, (few ? 4.9 : 5.9) + S, 2.2, 0.4, 1.25, 2],
      [BB.five, 1.62 + 0.45 * B, (few ? 5.2 : 6) + S, 2, 0, 1.3, 2],
      [BB.knee, 1.72 + 0.2 * B, 5.4, 1.5, -0.8, 1.25, 0],
      [BB.up, 1.7, 5.3 + 0.4 * S, 1.35, -0.1, 1.5, 0],
      [BB.up + 0.4, 1.58, 6.6 + S, 1.9, 0.9, 3 + 0.3 * S, 4],
      [BB.down, 1.5, 6.9 + S, 2.1, 1.6, 2.5 + 0.3 * S, 3],
      [BB.coil, 1.48, 7.2 + S, 2.2, 1, 1.5, 2],
    ], SHOT);
    see(d1(a * s, r), e1(a * s, r), h + gM - g0, [M + ld, 0], gM + ly, fov, 0);
  } else if (t < BB.sky) {
    // You, and what you've got coming.
    const k = sm(seg(BB.coil, BB.sky));
    const o = great ? { d: W + lerp(0.4, 1, k), e: s * lerp(3.1, 4, k) } : { d: W + lerp(2.1, 2.9, k), e: s * lerp(2.5, 3.4, k) };
    see(o.d, o.e, lerp(0.9, 1.1, k) + ground(p.x, p.z) - g0, [W + 0.35, 0], up(0.52), 2, -0.03 * s);
  } else if (t < BB.dive - 0.08) {
    // Him, a long way up.
    const k = seg(BB.sky, BB.dive);
    const o = { d: his.d + lerp(2.9, 2.5, k), e: s * lerp(3.2, 2.8, k) };
    camAt(PX(o.d, o.e), hy + lerp(2.7, 2.3, k), PZ(o.d, o.e), hx, hy + 0.7, hz, 6, 0.06 * s);
    key(2.2, PALE, 8);
  } else if (t < BB.blow - 0.05) {
    // Down with him: over his shoulder, and the whole wheel of them coming up.
    const k = seg(BB.dive - 0.08, BB.blow - 0.05);
    camAt(PX(his.d + 2.6, s * 2.3), hy + lerp(3, 4.2, k), PZ(his.d + 2.6, s * 2.3), PX(his.d - 0.6, 0), hy - 2.6, PZ(his.d - 0.6, 0), lerp(4, 14, k), 0.08 * s);
    key(2, PALE, 8);
  } else if (t < BB.after) {
    // In close and low as it lands; and then away from it, as far as it goes.
    const k = easeOut(seg(BB.blow + 0.07, BB.after));
    see(lerp(-2.2, -6, k), s * (lerp(8.2, 23, k) + 1.1 * size), lerp(1.3, 5.6, k), [-0.3 * k, 0], g0 + lerp(2.3, 3.4, k) + 0.3 * size, lerp(4, 12, k), 0.03 * s);
    if (k < 0.3) key(2, PALE, 9);
  } else {
    const k = sm(seg(BB.after, BB.end));
    see(E - lerp(4.6, 3.7, k), s * lerp(1.3, 0.8, k), lerp(2.1, 1.9, k) + ground(p.x, p.z) - g0, [E, 0], ground(p.x, p.z) + lerp(1.05, 1.2, k), 0, 0);
  }
  // (A little light on the two of them: it may be evening, and it's them it's about.)
  if (t < BB.sky || t > BB.after) key(t < BB.turn || t > BB.after ? 2.2 : 1.9, '#fff0dc', 9);
}
defineMove('backtoback', 'Back to Back', backtoback, BB.end, 20, 9);
setBlast('backtoback', 26);
