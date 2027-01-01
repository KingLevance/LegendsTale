/* Whiteout, when there's a boss in the snow: Krampus comes for him. He sets his sack down and isn't there; he's behind the
   boss; and it goes on from that. (whiteout.ts brings the snow down and hands over; krampusway.ts says where the two of them
   are, and when; props31.ts draws his sack, and the snow that does as he says.) The others in it are frozen where they've been
   driven back to, and the last blow goes through them all. */
import {
  act, card, chip, crater, crush, type CutVictim, dark, each, easeIn, easeOut, flash, key, lerp, light, lines, on, pose, prop, propTo, punch, rnd, seize, shake, showAll, slow, sm, sound, sparks, st, streak, vanish,
} from './cutaway';
import { BAG, BLOWS, bossAt, EYE, F, homeAt, KRAMPUS as K, krampusAt, MOUTH, N, OUT_TO, posedAt, SACK, SET_YAW, STOMPS, TAKE, takenAt, TAKES } from './krampusway';
import { TALL } from './snowway';
import { type Beat, flow, type Stance } from './stance';
import type { Here } from './whiteout';

const TAU = Math.PI * 2;
const ICE = '#8fd6ff';
const SNOW = '#f4faff';
const STIR = 4.4;
const seg = (s: number, a: number, b: number) => (s <= a ? 0 : s >= b ? 1 : (s - a) / (b - a));

/** How tall he is, for a boss so tall: always the bigger of the two, till the boss is bigger than anything. */
export const hisHeight = (boss: number) => Math.max(3.25, Math.min(7.8, 1.22 * boss));
const heightOf = (v: CutVictim | undefined) => 2 * (v?.u.def.scale ?? 1);

/** How far off the middle of it whoever called him has to be; and where one of the others is driven back to (they're the ones it isn't about). */
export const roomFor = (v: CutVictim | undefined) => (hisHeight(heightOf(v)) / 5) * 10.5;
export function audience(i: number, n: number, v: CutVictim | undefined): [number, number] {
  const q = hisHeight(heightOf(v)) / 5;
  const row = i % 2;
  const k = n > 2 ? (i - 1) / (n - 2) : 0.6;
  return [lerp(-7.5, 8.5, k) * q + (rnd(i, 7) - 0.5) * 1.2, (7.2 + 1.9 * row) * q + (rnd(i, 8) - 0.5)];
}

// The boss, all through it.
const WATCHES: Partial<Stance> = { drop: 0.1, lean: 0.06, r: [-0.45, -0.7, 0.3], l: [0.45, -0.65, 0.35], rf: [-0.34, 0, 0.12], lf: [0.34, 0, -0.14], nod: 0 };
const LOOKS: Partial<Stance> = { drop: 0.16, lean: 0.12, r: [-0.6, -0.35, 0.5], l: [0.6, -0.3, 0.5], rf: [-0.4, 0, 0.2], lf: [0.4, 0, -0.2], nod: -0.1 };
const HURLED: Partial<Stance> = { lean: -0.55, twist: 0.35, r: [-0.85, 0.35, 0.4], l: [0.7, 0.55, 0.5], rf: [-0.3, -0.6, 0.6], lf: [0.3, -0.75, 0.4], hang: 1, nod: -0.5 };
const FOLDED: Partial<Stance> = { lean: 0.75, twist: -0.3, r: [-0.6, 0.1, 0.8], l: [0.65, -0.1, 0.85], rf: [-0.25, -0.7, -0.4], lf: [0.3, -0.55, -0.55], hang: 1, nod: -0.4 };
const SKIDS: Partial<Stance> = { drop: 0.5, lean: 0.75, twist: 0.25, r: [-0.45, -0.85, 0.35], l: [0.85, 0.05, -0.3], rf: [-0.45, 0, 0.5], lf: [0.4, 0, -0.55], nod: -0.5 };
const KNEELS: Partial<Stance> = { drop: 0.55, lean: 0.6, r: [-0.45, -0.7, 0.45], l: [0.4, -0.65, 0.5], rf: [-0.35, 0, -0.45], lf: [0.4, 0, 0.35], nod: -0.2 };
const GUARD: Partial<Stance> = { drop: 0.2, lean: 0.12, twist: 0.25, r: [-0.1, 0.05, 0.62], l: [0.12, 0.12, 0.72], rf: [-0.36, 0, -0.25], lf: [0.34, 0, 0.28], nod: 0.15 };
const CROSSED: Partial<Stance> = { drop: 0.26, lean: -0.1, r: [0.12, 0.22, 0.55], l: [-0.12, 0.12, 0.6], rf: [-0.4, 0, -0.35], lf: [0.38, 0, 0.35], nod: 0.25 };
const BOUND: Partial<Stance> = { drop: 0.34, lean: 0.12, r: [-0.88, -0.28, 0.22], l: [0.88, -0.28, 0.22], rf: [-0.42, 0, 0.08], lf: [0.42, 0, -0.08], nod: -0.25 };
/** Nothing in him: his head goes back, and his arms and legs are wherever they've been left by what threw him; then after him; and over him. */
const SNAPPED: Partial<Stance> = { lean: -0.75, twist: 0.2, r: [-0.45, -0.7, 0.55], l: [0.5, -0.75, 0.4], rf: [-0.2, -0.95, 0.1], lf: [0.25, -0.98, -0.1], hang: 1, nod: -0.95 };
const LIMP: Partial<Stance> = { lean: -0.5, twist: -0.35, tip: 0.25, r: [-0.75, 0.6, 0.1], l: [0.55, 0.8, -0.25], rf: [-0.35, -0.75, 0.55], lf: [0.2, -0.95, -0.2], hang: 1, nod: -0.7, look: 0.4 };
const HANGS: Partial<Stance> = { lean: -0.6, twist: 0.3, tip: -0.2, r: [-0.6, 0.35, -0.7], l: [0.8, 0.1, -0.6], rf: [-0.3, -0.9, -0.2], lf: [0.4, -0.6, 0.65], hang: 1, nod: -0.85, look: -0.35 };
const DOUBLED: Partial<Stance> = { lean: 0.7, twist: 0, r: [-0.5, 0.75, 0.4], l: [0.55, 0.7, 0.45], rf: [-0.3, -0.5, 0.85], lf: [0.3, -0.4, 0.9], hang: 1, nod: 0.5 };
const FLAT: Partial<Stance> = { lean: -0.12, twist: 0.1, r: [-0.95, 0.2, -0.2], l: [0.9, 0.4, -0.2], rf: [-0.4, -0.85, 0.25], lf: [0.45, -0.88, 0], hang: 1, nod: -0.2, look: 0.4 };
/** Bent double round the last of them: his middle's gone back with it, and his head and his arms and his feet haven't yet. */
const ROUND_IT: Partial<Stance> = { lean: 1.15, twist: 0.1, drop: 0.32, r: [-0.4, -0.1, 0.9], l: [0.45, 0, 0.88], rf: [-0.36, 0, 0.5], lf: [0.36, 0, 0.5], nod: 0.75 };
const BOSS: Beat[] = [
  [0, WATCHES], [K.gone - 0.1, WATCHES], [K.gone + 0.2, LOOKS], [K.one - 0.4, LOOKS], [K.one - 0.04, { ...LOOKS, twist: -0.1, nod: -0.25, look: -0.6 }], [K.one + 0.06, { ...HURLED, lean: -0.8, nod: -0.7 }], [K.one + 0.25, HURLED], [K.two - 0.02, HURLED], [K.two + 0.07, FOLDED],
  [K.three - 0.03, { ...FOLDED, lean: 0.4, nod: -0.5 }], [K.three + 0.06, { ...HURLED, lean: -0.75, twist: 0 }], [K.ground, { ...HURLED, twist: 0 }], [K.bounce - 0.08, HURLED], [K.bounce + 0.06, { ...SKIDS, drop: 0.62 }], [K.slid, SKIDS], [K.slid + 0.15, SKIDS], [K.clash - 0.22, GUARD],
  [K.clash - 0.04, CROSSED], [K.clash + 0.06, { ...CROSSED, drop: 0.44, lean: 0.42, nod: 0.5 }], [K.clash + 0.3, { ...CROSSED, drop: 0.36, lean: 0.12 }],
  // His swing, right round, through nothing; and up at what's over him.
  [K.miss - 0.16, { ...GUARD, twist: -0.85, lean: -0.05, r: [-0.8, 0.35, -0.5] }], [K.miss, { ...GUARD, lean: 0.35, twist: 0.5, r: [0.1, 0.15, 0.98] }], [K.miss + 0.14, { ...GUARD, drop: 0.3, lean: 0.4, twist: 1.0, r: [0.7, 0, 0.55] }], [K.drop - 0.05, { ...GUARD, drop: 0.24, lean: 0.05, twist: 0.7, r: [0.6, -0.1, 0.5], nod: -0.6 }],
  // (It's his head that has it, and the rest of him goes down under that.)
  [K.drop + 0.05, { ...GUARD, drop: 0.36, lean: 0.55, twist: 0.4, r: [-0.6, -0.3, 0.4], l: [0.7, 0.1, -0.2], nod: 0.6 }], [K.drop + 0.2, { ...KNEELS, drop: 0.66, lean: 1.0, nod: 0.6, r: [-0.7, -0.5, 0.1], l: [0.75, -0.4, 0.1] }], [K.drop + 0.36, { ...KNEELS, lean: 0.8, nod: 0.3 }], [K.caught - 0.2, { ...GUARD, drop: 0.36, lean: 0.4, twist: 0.8, r: [0.5, -0.45, 0.4] }],
  [K.caught, { ...GUARD, lean: -0.05, twist: -0.4, r: [-0.7, 0.45, 0.6] }], [K.caught + 0.16, { ...GUARD, lean: -0.12, twist: -0.85, r: [-0.9, 0.6, -0.1] }], [K.caught + 0.36, { ...GUARD, twist: -0.4, r: [-0.6, 0.3, 0.1] }],
  // Both hands up over his head for the next: and that's as far as it gets.
  [K.upper - 0.26, { ...GUARD, drop: 0.08, lean: -0.3, r: [-0.12, 0.92, -0.25], l: [0.12, 0.92, -0.25], nod: -0.1 }], [K.upper - 0.02, { ...GUARD, drop: 0.16, lean: -0.1, r: [-0.12, 0.95, 0.05], l: [0.12, 0.95, 0.05], nod: 0.2 }],
  [K.upper + 0.06, SNAPPED], [K.upper + 0.26, LIMP], [K.lash - 0.12, HANGS], [K.lash - 0.01, { ...HANGS, nod: -0.6 }], [K.lash + 0.08, DOUBLED], [K.land, FLAT], [K.land + 0.09, { ...DOUBLED, lean: 0.35, nod: 0.1 }], [K.land + 0.28, LIMP], [K.root, FLAT], [K.root + 0.35, { ...BOUND, hang: 0.5, lean: -0.2, nod: 0.5 }],
  [K.held, BOUND], [K.wind + 0.35, { ...BOUND, twist: 0.35, lean: 0.25 }], [K.wind + 0.65, { ...BOUND, twist: -0.35, lean: 0.2 }], [K.blow - 0.25, { ...BOUND, twist: 0, lean: -0.12, nod: -0.3 }],
  [K.blow, { ...BOUND, lean: -0.1 }], [K.blow + 0.06, ROUND_IT], [K.blow + 0.24, { ...ROUND_IT, lean: 0.95, nod: 0.5 }], [K.blow + 0.62, { ...SKIDS, lean: 0.8 }], [K.blow + 1.15, KNEELS], [K.end, KNEELS],
];
/** Or that was that: over on his back, and hauled off by the feet with his arms after him. */
const HAULED: Partial<Stance> = { lean: -0.06, r: [-0.4, 0.9, -0.15], l: [0.35, 0.93, -0.15], rf: [-0.14, -0.98, 0.1], lf: [0.14, -0.98, 0.1], hang: 1, nod: -0.35 };
const DONE_FOR: Beat[] = [...BOSS.filter(([t]) => t < K.blow + 0.3), [K.blow + 0.3, { ...SKIDS, drop: 0.3, lean: 0.3, nod: 0.5 }], [K.blow + 0.6, { ...LIMP, twist: 0 }], [K.blow + 0.85, FLAT], [K.blow + 1.05, { ...FLAT, twist: 0 }], [K.lift + TAKE.grip, FLAT], [K.lift + TAKE.pull + 0.16, HAULED], [K.end + TAKES, HAULED]];
/** Each time he's gone and there again: from when, and when it lands. */
const BLITZ = [[K.back, K.one], [K.there, K.two], [K.over, K.three], [K.again, K.drop]] as const;
const FROZEN: Partial<Stance>[] = [LOOKS, { ...LOOKS, twist: 0.4, r: [-0.5, 0.35, 0.6] }, { drop: 0.12, lean: 0.22, r: [0.02, -0.38, 0.5], l: [-0.02, -0.34, 0.5], nod: 0.15 }];

/** Which hand it was. */
const RIGHT = [K.one, K.three, K.clash, K.drop, K.upper, K.lash, K.blow];
const LEFT = [K.two, K.three];

/** Where the boss is stood when the snow comes up at him. */
const UNDER = bossAt(K.upper);
const UPPER_AT = [UNDER.x, UNDER.z] as const;

export function krampus(h: Here, s: number, last: (x: number, z: number, wide: number, hard: number) => void) {
  const { c, dt } = st;
  const { X, Z, G, at, puff, fx, fz, gF } = h;
  const boss = c.victims[0];
  /** That was the end of the boss; so he's not going home with an empty sack. (`home`: how far on he is with going.) */
  const taken = !!c.mem[4];
  const home = homeAt(s, taken);
  const r = s - K.lift;
  const tall = hisHeight(heightOf(boss));
  const q = tall / 5;
  const T = taken ? takenAt(s) : null;
  const B = T ?? bossAt(s);
  const M = krampusAt(s, taken);
  /** The top of the boss, in the same measure. */
  const bh = heightOf(boss) / q;
  const g = (x: number, z: number) => G(x * q, z * q);
  /** Something seen from (x, y, z), all in his fifths, up from the ground in the middle. */
  const see = (x: number, y: number, z: number, tx: number, ty: number, tz: number, fov = 0, roll = 0) => at(x * q, gF + y * q, z * q, tx * q, gF + ty * q, tz * q, fov, roll);
  const hear = (id: string, vol = 1) => sound(id, fx, fz, 200, vol);
  const now = (t: number) => on(STIR + t);
  const spray = (x: number, y: number, z: number, n: number, speed: number, size = 0.2, col = SNOW) => sparks(X(x * q, z * q), g(x, z) + y * q, Z(x * q, z * q), n, speed * q, { life: 0.8, size: size * q, color: col, fadeTo: ICE, gravity: 9, drag: 0.6, spread: 0.4 });

  /** How much of him's hung in the air with a blow on its way (all of it held back to be seen: it's darker round them, and his eyes burn). */
  const hung = Math.max(...BLITZ.map(([from, hit]) => seg(s, from, from + 0.06) * (1 - seg(s, hit - 0.03, hit + 0.02))));

  /** The last blow there was; how long ago; how much of the light's still gone with it; and how far the boss is one flat red. */
  const hits = BLOWS.findLast((b) => s > b.t - 1e-6);
  const since = hits ? Math.max(0, s - hits.t) : 9;
  const struck = hits && hits.t !== K.caught ? Math.min(1, 0.55 + 0.6 * hits.hard) : 0;
  const burns = hits ? struck * (since < 0.02 ? 1 : 0.85 * (1 - seg(since, 0.02, 0.1 + 0.1 * hits.hard))) : 0;
  const dims = hits ? Math.min(0.42, 0.34 * hits.hard) * (1 - seg(since, 0.03, 0.1 + 0.14 * hits.hard)) : 0;
  // (While it's all stood still, so is everybody it's thrown.)
  if (!dt) slow(0.02);

  // Him.
  if (M.step < 0.995) {
    // (In the air, he's as high over the boss's ground as he's said to be, whatever's under him; and on his feet, up a bank from him
    // or down one, it's still him that he hits.)
    const [his, its] = [g(M.x, M.z), g(B.x, B.z)];
    const high = s < K.rise ? sm(seg(M.y, 0, 0.8)) : 0;
    const w = h.kin(M.x * q, lerp(his, its, high) - 0.02 * tall * (M.y > 0 ? 0 : 1) + M.y * q, M.z * q, M.yaw, posedAt(s, taken), (M.gone * q) / TALL.krampus / q, 0);
    w.r = tall;
    const thrown = Math.max(...[K.clash, K.blow].map((t) => seg(s, t - 0.15, t - 0.02) * (1 - seg(s, t + 0.3, t + 0.6))));
    w.tz = (thrown * Math.max(-0.2, Math.min(0.2, (its - his) / tall))) || 0;
    w.tx = M.step;
    w.ty = Math.max(1.9 * hung, 0.7 * seg(s, 0.2, 0.6) * (1 - 0.5 * seg(s, K.set, K.look - 0.1)), seg(s, K.look, K.look + 0.12) * (1 + 0.8 * Math.exp(-(s - K.look) * 5))) + 0.8 * seg(s, K.wind, K.blow) * (1 - seg(s, K.blow, K.rise));
  }

  // His sack: on his shoulder, down in the snow, and back up.
  const [slid, tipped] = taken ? [sm(seg(r, 0, 0.22)), sm(seg(r, 0.04, 0.26)) * (1 - sm(seg(r, TAKE.in + 0.02, TAKE.shut + 0.1)))] : [0, 0];
  const bag = [lerp(SACK[0], MOUTH[0], slid), lerp(SACK[1], MOUTH[1], slid)] as const;
  const off = seg(s, K.stop + 0.1, K.set);
  const back = seg(home, K.lift, K.glance - 0.08);
  if (home < K.away) {
    const w = prop(1, 'sack', X(bag[0] * q, bag[1] * q), g(bag[0], bag[1]) - 0.05 * tall, Z(bag[0] * q, bag[1] * q), (0.45 + 0.08 * (taken ? seg(r, TAKE.in - 0.1, TAKE.shut) : 0)) * tall * (1 - seg(home, K.away - 0.09, K.away)), 1, SNOW);
    w.tx = 0;
    w.k = s < K.set ? 1 - off : back;
    // (It comes down hard, and settles.)
    w.h = s > K.set && s < K.lift ? 0.24 * Math.exp(-(s - K.set) * 6) * Math.cos((s - K.set) * 22) + 0.015 * Math.sin(s * 3) : 0;
    w.m = s > K.set && s < K.lift ? 0.5 + 1.1 * Math.exp(-6 * (s - K.set - 0.3) ** 2) + (s > K.gone && s < K.left + 0.4 ? 0.6 : 0) : 0.2;
    if (taken && r > 0) {
      // Over on its side, open; and with him in it. It kicks, twice; and then it's shaken, and doesn't.
      [w.nx, w.nz] = [(Math.sin(c.yaw) * OUT_TO[1] + Math.cos(c.yaw) * OUT_TO[0]) * tipped, (Math.cos(c.yaw) * OUT_TO[1] - Math.sin(c.yaw) * OUT_TO[0]) * tipped];
      w.tx = sm(seg(r, 0.1, TAKE.reach)) * (1 - sm(seg(r, TAKE.in, TAKE.shut + 0.02)));
      const kick = (at: number) => (r > at ? Math.exp(-(r - at) * 9) * Math.sin(Math.min(1, (r - at) / 0.06) * (Math.PI / 2)) : 0);
      const [in1, k1, k2, shut] = [kick(TAKE.in - 0.04), kick(TAKE.kick), kick(TAKE.kick2), kick(TAKE.still - 0.04)];
      w.m = home > K.lift ? 0.15 : r > TAKE.still ? 1.5 * shut : 0.5 + 2.4 * in1 + (r > TAKE.shut ? 0.9 + 3 * k1 + 3 * k2 : 0);
      w.h = 0.3 * in1 + 0.16 * (k1 + k2) * Math.cos(r * 40) + 0.34 * shut - 0.22 * seg(r, TAKE.shake - 0.2, TAKE.shake - 0.04) * (1 - seg(r, TAKE.shake, TAKE.still));
      w.y += 0.28 * tall * sm(seg(r, TAKE.kick2 + 0.12, TAKE.shake - 0.04)) * (1 - easeIn(seg(r, TAKE.shake - 0.02, TAKE.still - 0.04)));
      w.x += 0.09 * tall * (k1 - k2) * N[0];
      w.z += 0.09 * tall * (k1 - k2) * N[1];
    }
  }

  // The boss.
  if (boss) {
    seize(boss, X(B.x * q, B.z * q), g(B.x, B.z) + B.y * q, Z(B.x * q, B.z * q), T?.size ?? 1);
    boss.keeps = taken;
    if (taken && r > TAKE.in - 0.02) boss.u.sacked = true;
    boss.spin = B.spin;
    // (He's turned about his middle, and that's a good way up: laid out flat, he's to be let down on to what he's lying on.)
    boss.y -= 0.36 * bh * q * (T?.size ?? 1) * Math.abs(Math.sin(B.spin)) * (1 - sm(seg(B.y, 0, 1.8)));
    // (He's chilled to the bone, and he'll have it back when it's over; till then he's to be seen for who he is.)
    c.mem[3] = Math.max(c.mem[3] ?? 0, boss.u.slow);
    boss.u.slow = s > K.end - 0.12 ? c.mem[3] : 0;
    boss.u.yaw = c.yaw + B.yaw;
    const strain = s > K.held && s < K.blow ? 0.05 * Math.sin(s * 34) : 0;
    const stance = flow(s, taken ? DONE_FOR : BOSS);
    boss.stance = { ...stance, twist: stance.twist + strain };
    boss.look = s > K.gone + 0.2 && s < K.back ? 0.6 * Math.sin((s - K.gone) * 3.1) : 0;
    // (What's worked out by the fight's clock all but stands still in here, and he'd be white from one blow to the next.)
    boss.u.flash = Math.max(0, Math.min(boss.u.flash, 0.1) - dt);
    boss.struck = burns;
    // (Stood there with it in him, he shakes.)
    if (!dt && hits) {
      const by1 = (Math.floor((c.still ?? 0) * 50) % 2 ? 0.05 : -0.05) * hits.hard * q;
      [boss.x, boss.z] = [boss.x + Math.cos(c.yaw) * by1, boss.z - Math.sin(c.yaw) * by1];
    }
  }
  // The rest of them: as the snow left them.
  each((v, i) => {
    if (!i || c.total) return;
    const [x, z] = audience(i, c.victims.length, boss);
    h.put(v, x, G(x, z), z);
    v.iced = true;
    v.u.yaw = c.yaw + Math.atan2(-x, -z) + 0.4 * (rnd(i, 4) - 0.5);
    v.stance = flow(0, [[0, FROZEN[i % 3]]]);
    v.look = 0;
  });

  // The living snow. (Slots 2 to 6; each let go of falls to powder.)
  /** From the ground at (x, z) to (tx, ty, tz): up between `a` and `b`, let go at `z0`, gone by `z1`. */
  const arm = (slot: number, a: number, b: number, z0: number, z1: number, x: number, z: number, tx: number, ty: number, tz: number, wide: number, bow: [number, number, number]) => {
    if (s < a || s > z1) return;
    const w = propTo(slot, 'snowarm', X(x * q, z * q), g(x, z) - 0.3 * q, Z(x * q, z * q), X(tx * q, tz * q), g(tx, tz) + ty * q, Z(tx * q, tz * q), wide * q, 1 - seg(s, z0, z1), SNOW);
    w.h = easeIn(seg(s, a, b)) * 0.7 + 0.3 * seg(s, a, b);
    w.k = 0;
    w.m = slot * 1.3 + Math.floor(a * 3);
    const [cs, sn] = [Math.cos(c.yaw), Math.sin(c.yaw)];
    [w.nx, w.ny, w.nz] = [(cs * bow[0] + sn * bow[2]) * q, bow[1] * q, (-sn * bow[0] + cs * bow[2]) * q];
    return w;
  };
  /** Off to the side of the two of them, `n` toward the camera, `f` toward him. */
  const by = (n: number, f: number): [number, number] => [B.x + N[0] * n + F[0] * f, B.z + N[1] * n + F[1] * f];
  /** A whip of it, over and into him from the side: `n` which side. */
  const whip = (slot: number, hit: number, n: number) => {
    const [x, z] = by(3.6 * n, 0.6);
    const k = seg(s, hit - 0.12, hit);
    const past = seg(s, hit, hit + 0.18);
    const [tx, tz] = by(lerp(2.6, 0.55, easeIn(k)) * n - 1.5 * past * n, 0.15);
    arm(slot, hit - 0.42, hit - 0.08, hit + 0.1, hit + 0.45, x, z, tx, B.y + lerp(bh * 1.5, bh * 0.7, easeIn(k)) - bh * 0.3 * past, tz, 0.42, [N[0] * n * 1.4, 3.4 * (1 - 0.5 * k), N[1] * n * 1.4]);
  };
  if (s < K.root) whip(4, K.lash, -1);
  // Up from under him, one great fist of it and what comes up with that: in at his chin, and on up after him.
  if (s < K.root) {
    const rose = seg(s, K.upper, K.lash);
    const chin = s < K.upper ? bh * 0.72 : B.y + bh * lerp(0.72, 0.3, sm(rose));
    const [tx, tz] = by(0, lerp(0.42, 0.15, rose));
    const [gx, gz] = [UPPER_AT[0] + F[0] * 1.25, UPPER_AT[1] + F[1] * 1.25];
    arm(2, K.upper - 0.17, K.upper + 0.01, K.lash - 0.04, K.lash + 0.24, gx, gz, tx, chin, tz, 0.8, [F[0] * 1.1, 0.5, F[1] * 1.1]);
    for (const n of [1, -1]) {
      const [x, z] = [gx + N[0] * n * 1.1, gz + N[1] * n * 1.1];
      arm(n > 0 ? 3 : 5, K.upper - 0.1, K.upper + 0.12, K.upper + 0.3, K.upper + 0.62, x, z, x - F[0] * 0.5 + N[0] * n * 0.7, bh * 0.62, z - F[1] * 0.5 + N[1] * n * 0.7, 0.42, [N[0] * n * 0.7, 0.5, N[1] * n * 0.7]);
    }
  }
  // What holds him: round his legs and up, and one to each wrist.
  if (s > K.root && s < K.blow + 0.4) {
    const loose = seg(s, K.blow, K.blow + 0.28);
    const tight = sm(seg(s, K.root + 0.1, K.held));
    const [bx, bz] = by(0, 0);
    const w = prop(2, 'snowarm', X(bx * q, bz * q), g(B.x, B.z) - 0.1 * q, Z(bx * q, bz * q), (0.27 + 0.03 * Math.sin(s * 9)) * q, 1 - loose, SNOW);
    [w.h, w.k, w.m] = [easeOut(seg(s, K.root, K.held)), 2.7, 1];
    [w.nx, w.ny, w.nz] = [lerp(2.1, 1.25, tight) * 0.24 * bh * q, 0.46 * bh * q, lerp(1.6, 0.92, tight) * 0.24 * bh * q];
    for (const n of [1, -1]) {
      const [x, z] = by(1.7 * n, -0.5);
      const [tx, tz] = by(0.355 * bh * n, 0.09 * bh);
      arm(n > 0 ? 3 : 4, K.root + 0.06, K.held - 0.05, K.blow, K.blow + 0.28, x, z, tx, 0.52 * bh, tz, 0.24, [N[0] * n * 0.5, 1.1, N[1] * n * 0.5]);
    }
  }
  // And what's in the sack: out for his ankles, and back in with him.
  if (taken && r > TAKE.reach - 0.02 && r < TAKE.in + 0.14) {
    const lead = Math.max(0.2, Math.hypot(B.x - MOUTH[0], B.z - MOUTH[1]) - 0.42 * bh * (T?.size ?? 1));
    for (const n of [1, -1]) {
      const [ox, oz] = [-OUT_TO[1] * n, OUT_TO[0] * n];
      const from = Math.min(0.9, lead - 0.15);
      arm(n > 0 ? 2 : 3, K.lift + TAKE.reach + (n > 0 ? 0 : 0.07), K.lift + TAKE.grip, K.lift + TAKE.in - 0.05, K.lift + TAKE.in + 0.12, MOUTH[0] + OUT_TO[0] * from + ox * 0.18, MOUTH[1] + OUT_TO[1] * from + oz * 0.18, MOUTH[0] + OUT_TO[0] * lead + ox * 0.3, 0.55, MOUTH[1] + OUT_TO[1] * lead + oz * 0.3, 0.3, [ox * 0.5, 0.9 * seg(lead, 0.6, 3) * (1 - 0.6 * seg(r, TAKE.pull, TAKE.pull + 0.1)), oz * 0.5]);
    }
  }
  // And up out of the ground to his fist, for as long as he's drawing it back.
  for (const n of [1, -1]) {
    const [x, z] = [M.x + F[0] * 0.9 + N[0] * 1.5 * n, M.z + F[1] * 0.9 + N[1] * 1.5 * n];
    const w = arm(n > 0 ? 5 : 6, K.wind + 0.05, K.wind + 0.5, K.blow - 0.03, K.blow + 0.12, x, z, x, 3, z, 0.26, [N[0] * n * 1.3 + F[0] * 1.2, 1.5, N[1] * n * 1.3 + F[1] * 1.2]);
    if (w) w.ty = -1000;
  }

  if (now(0)) {
    // (Whatever stood about there went under with the rest of it, while there was nothing to be seen: nothing's to come between.)
    crush(X(0, 0), Z(0, 0), 11 * q);
    crush(X(F[0] * 9 * q, F[1] * 9 * q), Z(F[0] * 9 * q, F[1] * 9 * q), 11 * q);
  }
  effects();
  shots();
  pose(flow(s, [[0, CALLS], [1.2, CALLS], [2.4, STANDS], [K.one, STANDS], [K.one + 0.1, FLINCH], [K.two + 0.3, STANDS], [K.end, STANDS]]));
  if (now(0)) act('Idle', 0.3, true);

  // ---------------------------------------------------------------------------------------- what's thrown up, heard and felt

  function effects() {
    /** (Snow thrown up, in his fifths.) */
    const up = (slot: number, t0: number, x: number, z: number, r: number, k: number, lift = 0, wx = 0, wz = 0) => puff(slot, t0, x * q, z * q, r * q, k, lift * q, wx * q, wz * q);
    /** He's gone from there, or come: a line of light, and the snow drawn up after it. */
    const flashed = (t: number, x: number, y: number, z: number) => {
      if (!now(t)) return;
      const [wx, wy, wz] = [X(x * q, z * q), g(x, z) + y * q, Z(x * q, z * q)];
      for (let i = 0; i < 5; i++) {
        const [ox, oz, o] = [(rnd(i, t) - 0.5) * 1.5 * q, (rnd(i, t + 1) - 0.5) * 1.5 * q, rnd(i, t + 2)];
        streak(wx + ox, wy + o * 1.5 * q, wz + oz, wx + ox, wy + (3.2 + o * 2.4) * q, wz + oz, (0.05 + 0.07 * o) * q, 0.16 + 0.12 * o, i ? ICE : '#ffffff');
      }
      card({ x: wx, y: wy + 2.6 * q, z: wz, tile: 'glint', size: 4.5 * q, grow: 0.1, life: 0.16, color: '#dff4ff' });
      spray(x, y + 2, z, 22, 4, 0.12, ICE);
      light(wx, wy + 2.5 * q, wz, 7, 12 * q, 0.2, ICE);
      hear('blink', 1);
    };
    const landed = (t: number, x: number, y: number, z: number, size: number) => {
      if (!now(t)) return false;
      const [wx, wy, wz] = [X(x * q, z * q), g(x, z) + y * q, Z(x * q, z * q)];
      card({ x: wx, y: wy, z: wz, tile: 'burst', size: 1.2 * size * q, grow: 2.4, life: 0.16, color: '#ffffff' });
      card({ x: wx, y: wy, z: wz, tile: 'shock', size: 0.8 * size * q, grow: 4 + size, life: 0.26, color: ICE });
      spray(x, y, z, Math.round(16 * size), 7 * size, 0.16);
      light(wx, wy, wz, 2.5 * size, 8 * q, 0.1, '#ffb0b8');
      return true;
    };
    const hit = (frac: number) => boss && chip(boss, frac);

    // Out of the white.
    // (Behind him, so that he's dark against it.)
    up(10, -0.05, -13.6, 0.6, 6, 0.7, 0, 0.5, 0);
    up(11, 0.25, -12, 2.2, 6.5, 0.6, 0, 0.8, 0);
    if (now(K.bells)) hear('rumble', 0.6);
    for (let i = 0; i < 4; i++)
      if (now(0.1 + i * 0.53)) {
        // (Each foot, and what's on his belt.)
        const m = krampusAt(0.1 + i * 0.53);
        hear('bell', 0.5 + 0.12 * i);
        hear('slam', 0.35 + 0.1 * i);
        spray(m.x + 0.3, 0.1, m.z, 10, 2, 0.16);
        shake(0.14 + 0.06 * i);
      }
    if (now(K.heave)) hear('swing_heavy', 0.7);
    up(12, K.set - 0.02, bag[0], bag[1], 3, 0.2);
    if (now(K.set)) {
      hear('slam', 1);
      hear('bell', 0.9);
      hear('boom', 0.6);
      shake(1.1);
      crater(X(bag[0] * q, bag[1] * q), Z(bag[0] * q, bag[1] * q), 0.8 * q);
    }
    if (now(K.look)) {
      hear('charge', 0.7);
      hear('shimmer', 0.8);
    }
    const late = taken ? TAKES : 0;
    dark(0.24 + 0.2 * seg(s, K.look, K.gone) * (1 - seg(s, K.gone, K.gone + 0.2)) + Math.max(0.3 * hung, dims, 0.34 * sm(seg(s, K.wind, K.blow - 0.1)) * (1 - seg(s, K.blow, K.blow + 0.05))) - 0.24 * seg(home, K.end - 1.3, K.end), s > K.wind && s < K.blow ? '#16233f' : '#7f97b8');

    flashed(K.gone, BAG[0], 0, BAG[1]);
    up(13, K.gone, BAG[0], BAG[1], 2.6, 0.5);
    // Where is he? (The wind; and a bell, once, from the wrong side.)
    if (now(K.left)) hear('cast_wind', 0.5);
    if (now(K.left + 0.35)) hear('bell', 0.35);
    if (now(K.right + 0.1)) hear('swing_1', 0.6);

    // Gone from there, there already, and the blow half thrown: three lines of light between the one place and the other.
    for (const [i, [t]] of BLITZ.entries()) {
      const from = krampusAt([K.gone, K.step, K.step2, K.miss][i] - 0.1);
      const to = krampusAt(t + 0.1);
      if (i) flashed([0, K.step, K.step2, K.miss][i], from.x, from.y, from.z);
      if (!now(t)) continue;
      hear('blink', 1);
      hear('bell', 0.9);
      hear('swing_heavy', 0.8);
      if (i)
        for (const y of [1.2, 2.6, 3.9])
          streak(X(from.x * q, from.z * q), g(from.x, from.z) + (from.y + y) * q, Z(from.x * q, from.z * q), X(to.x * q, to.z * q), g(to.x, to.z) + (to.y + y) * q, Z(to.x * q, to.z * q), 0.07 * q, 0.13, ICE);
    }
    /** One of those that sends the boss somewhere. */
    const sent = (t: number, x: number, y: number, z: number, frac: number, size: number) => {
      if (!landed(t, x, y, z, size)) return;
      // (No white over it, nor the picture turned to its negative: on snow that's only black, and there'd be nothing to see land.)
      shake(1.3 + 0.5 * (size - 1.5));
      punch(0.7 + 1.5 * (size - 1.5));
      hear('hit_heavy');
      hear('explosion', 0.8);
      hit(frac);
    };
    const at1 = bossAt(K.one);
    sent(K.one, at1.x - F[0] * 0.5, bh * 0.68, at1.z - F[1] * 0.5, 0.08, 1.5);
    if (now(K.one)) hear('finisher', 0.5);
    up(14, K.one, -F[0] * 1.5 - N[0] * 2, -F[1] * 1.5 - N[1] * 2, 4, 0.15);
    const at2 = bossAt(K.two);
    sent(K.two, at2.x + F[0] * 0.6, at2.y + bh * 0.5, at2.z + F[1] * 0.6, 0.08, 1.55);
    const at3 = bossAt(K.three);
    sent(K.three, at3.x, at3.y + bh * 0.65, at3.z, 0.08, 1.8);
    if (s > K.one + 0.05 && s < K.ground) {
      lines(hung > 0.5 ? 0.15 : 0.5);
      if (dt > 0) spray(B.x, B.y + 1.4, B.z, 3, 3, 0.18);
    }

    // Down.
    const g1 = bossAt(K.ground);
    const g2 = bossAt(K.bounce);
    up(15, K.ground, g1.x - N[0] * 1.5, g1.z - N[1] * 1.5, 6, 0.12, 0, 2, -1);
    up(16, K.bounce, g2.x - N[0] * 2, g2.z - N[1] * 2, 4, 0.2, 0, 1, 0);
    for (const [t, p, r] of [[K.ground, g1, 2.2], [K.bounce, g2, 1.1]] as const)
      if (now(t)) {
        crater(X(p.x * q, p.z * q), Z(p.x * q, p.z * q), r * q);
        hear('slam');
        hear('boom', p === g1 ? 1 : 0.6);
        shake(p === g1 ? 2 : 0.8);
        if (p === g1) {
          hit(0.03);
          card({ x: X(p.x * q, p.z * q), y: g(p.x, p.z) + 0.3 * q, z: Z(p.x * q, p.z * q), tile: 'shock', size: 2 * q, grow: 7, life: 0.35, color: ICE });
        }
      }
    if (s > K.bounce && s < K.slid && dt > 0) {
      spray(B.x - F[0] * 0.6, 0.2, B.z - F[1] * 0.6, 6, 5, 0.22);
      shake(0.25);
    }
    if (now(K.bounce + 0.05)) hear('rumble', 0.8);
    const lands = krampusAt(K.lands);
    up(17, K.lands, lands.x - N[0], lands.z - N[1], 3.6, 0.15);

    // At him.
    if (now(K.charge)) hear('charge', 1);
    if (s > K.charge && s < K.clash) {
      if (dt > 0) spray(M.x + F[0] * 0.8, 0.2, M.z + F[1] * 0.8, 8, 6, 0.24);
      shake(0.2 + 0.3 * seg(s, K.charge, K.clash));
      lines(0.4 * seg(s, K.charge, K.clash));
    }
    for (let i = 0; i < 3; i++) {
      const t = K.charge + 0.16 + i * 0.2;
      const m = krampusAt(t);
      up(18 + i, t, m.x, m.z, 2.2, 0.5, 0, F[0] * 4, F[1] * 4);
      if (now(t)) hear('slam', 0.6);
    }
    const front = (t: number, f: number): [number, number] => {
      const b = bossAt(t);
      return [b.x + F[0] * f, b.z + F[1] * f];
    };
    // (What's thrown up by them is thrown up behind them: they're what's to be seen.)
    // (And the way the blow went.)
    const kicked = (slot: number, t: number, r: number) => {
      const [x, z] = front(t, -1.2);
      up(slot, t, x - N[0] * 2.4, z - N[1] * 2.4, r, 0.3, 0, -N[0] * 1.5 - F[0] * 4, -N[1] * 1.5 - F[1] * 4);
    };
    /** One of the blows they trade: what it's worth, how loud, how big. */
    const blow = (t: number, f: number, y: number, size: number, frac: number, id = 'hit_2') => {
      const [x, z] = front(t, f);
      if (!landed(t, x, y, z, size)) return;
      hear(id);
      hear('hit_heavy', 0.4 + 0.3 * size);
      shake(0.4 + 0.4 * size);
      punch(0.3 * size ** 2);
      if (frac) hit(frac);
    };
    blow(K.clash, 0.7, bh * 0.52, 1.3, 0.03, 'clang_big');
    kicked(22, K.clash, 3.6);
    if (now(K.miss - 0.08)) hear('swing_heavy', 1);
    blow(K.drop, 0.2, bh * 0.78, 1.15, 0.07, 'hit_3');
    if (now(K.drop)) hear('hit_heavy', 0.9);
    kicked(23, K.drop, 3.4);
    // (His, for once.)
    if (now(K.caught)) {
      const [x, z] = front(K.caught, 1.2);
      landed(K.caught, x, 4, z, 0.8);
      hear('hit_3');
      hear('bell', 0.6);
      shake(0.8);
      punch(0.4);
    }
    if (now(K.upper - 0.17)) hear('cast_ice', 1);
    if (s > K.upper - 0.3 && s < K.upper && dt > 0) spray(UPPER_AT[0] + F[0] * 1.2, 0.1, UPPER_AT[1] + F[1] * 1.2, 4, 4, 0.2);
    blow(K.upper, 0.4, bh * 0.6, 1.4, 0.06, 'blast_frost');
    kicked(24, K.upper, 3.8);
    if (now(K.upper)) {
      hear('hit_heavy', 1);
      hear('swing_heavy', 0.9);
      shake(1.5);
      spray(UPPER_AT[0] + F[0] * 0.8, 1, UPPER_AT[1] + F[1] * 0.8, 26, 9, 0.24);
      for (let i = 0; i < 6; i++) {
        // (The way he's going.)
        const [x, z] = [UPPER_AT[0] + (rnd(i, 31) - 0.5) * 2.4, UPPER_AT[1] + (rnd(i, 32) - 0.5) * 2.4];
        streak(X(x * q, z * q), g(x, z) + (0.6 + rnd(i, 33)) * q, Z(x * q, z * q), X(x * q, z * q), g(x, z) + (4.4 + 2.6 * rnd(i, 34)) * q, Z(x * q, z * q), 0.07 * q, 0.2 + 0.12 * rnd(i, 35), i % 2 ? ICE : '#ffffff');
      }
    }
    if (s > K.upper + 0.05 && s < K.lash && dt > 0) spray(B.x, B.y + 0.8, B.z, 2, 2.5, 0.18);
    if (now(K.lash - 0.36)) hear('cast_ice', 0.8);
    blow(K.lash, 0.1, bossAt(K.lash).y + bh * 0.5, 1.2, 0.04, 'hit_spell');
    kicked(29, K.land, 3.6);
    if (now(K.land)) {
      hear('slam', 1);
      hear('boom', 0.7);
      shake(1.4);
      const p = bossAt(K.land);
      crater(X(p.x * q, p.z * q), Z(p.x * q, p.z * q), 1.3 * q);
      card({ x: X(p.x * q, p.z * q), y: g(p.x, p.z) + 0.3 * q, z: Z(p.x * q, p.z * q), tile: 'shock', size: 1.4 * q, grow: 6, life: 0.3, color: ICE });
    }

    // Held.
    if (now(K.root)) {
      hear('cast_ice', 1);
      hear('rumble', 1);
    }
    if (now(K.held)) {
      hear('hit_magic', 0.9);
      shake(0.7);
    }
    if (s > K.wind && s < K.blow) {
      const k = seg(s, K.wind, K.blow);
      shake(0.12 + 0.4 * k * k);
      // All of it about them, coming in to his hand.
      if (dt > 0)
        for (let i = 0; i < 3; i++) {
          const a = rnd(Math.floor(s * 60), i) * TAU;
          const r = 2.5 + 3 * rnd(Math.floor(s * 60), i + 5);
          const [x, z] = [M.x + F[0] * 1.1 + Math.cos(a) * r, M.z + F[1] * 1.1 + Math.sin(a) * r];
          streak(X(x * q, z * q), g(x, z) + (0.3 + 3 * rnd(i, s)) * q, Z(x * q, z * q), X(lerp(x, M.x + F[0] * 1.1, 0.45) * q, lerp(z, M.z + F[1] * 1.1, 0.45) * q), g(x, z) + 3 * q, Z(lerp(x, M.x + F[0] * 1.1, 0.45) * q, lerp(z, M.z + F[1] * 1.1, 0.45) * q), 0.045 * q, 0.14, i ? ICE : '#ffffff');
        }
      lines(0.35 * k);
      const f = fist();
      card({ x: f[0], y: f[1], z: f[2], tile: 'flare', size: (0.8 + 2.4 * k) * q, life: 0.06, color: ICE });
      light(f[0], f[1], f[2], 3 + 6 * k, 9 * q, 0.06, ICE);
    }

    // And that.
    const [bx, bz] = front(K.blow, 0.3);
    if (now(K.blow)) {
      // (The hole it leaves is where the boss is driven to: they're both to be seen.)
      last((bx - F[0] * 4.6) * q, (bz - F[1] * 4.6) * q, 2.6 * q, 1.3);
      landed(K.blow, bx, bh * 0.52, bz, 2.2);
      hear('blast_frost', 1);
      hear('bell', 1);
      if (boss?.u.state === 'dead') {
        c.mem[4] = 1;
        boss.keeps = true;
        c.dur += TAKES - 0.35;
        c.lasts = (c.lasts ?? 0) + (TAKES - 0.35) / 1.2;
      }
      punch(1.4);
    }
    // (And it's let go: then it all goes white.)
    if (now(K.blow + 0.01)) flash(0.3);
    // (All of it the way he's hitting, and none of it in front of him.)
    up(25, K.blow + 0.02, bx - F[0] * 5 - N[0] * 1.5, bz - F[1] * 5 - N[1] * 1.5, 6.5, 0.3, 0, -F[0] * 12, -F[1] * 12);
    up(26, K.blow + 0.05, bx - F[0] * 8 - N[0] * 3, bz - F[1] * 8 - N[1] * 3, 8, 0.6, 0, -F[0] * 10, -F[1] * 10);
    if (s > K.blow && s < K.blow + 0.5) {
      lines(0.9 * (1 - seg(s, K.blow + 0.2, K.blow + 0.5)));
      if (dt > 0) spray(B.x, 0.2, B.z, 6, 6, 0.24);
    }

    // What goes out of the other side of him, each time; the ground under that; and the way the hand that did it came.
    BLOWS.forEach(({ t, hard, way }, i) => {
      if (s < t || s > t + 0.6) return;
      const p = t === K.caught ? krampusAt(t) : bossAt(t);
      const high = p.y + bh * (t === K.upper ? 0.35 : t === K.drop ? 0.4 : 0.58);
      const far = 0.3 * bh;
      const [x, z] = [p.x + way[0] * far, p.z + way[2] * far];
      const w = prop(31 + (i % 2), 'gust', X(x * q, z * q), g(p.x, p.z) + (high + way[1] * far) * q, Z(x * q, z * q), (2.6 + 3 * hard) * q, 1, ICE);
      const [cs, sn] = [Math.cos(c.yaw), Math.sin(c.yaw)];
      [w.nx, w.ny, w.nz, w.h, w.k, w.m] = [cs * way[0] + sn * way[2], way[1], -sn * way[0] + cs * way[2], s - t, hard, i];
      if (now(t) && p.y < 0.5 && hard > 0.5) card({ x: X(x * q, z * q), y: g(x, z) + 0.15 * q, z: Z(x * q, z * q), tile: 'shock', size: 1.2 * q, grow: 3 + 3 * hard, life: 0.3 + 0.12 * hard, color: ICE, face: 'ground', body: 0.8 });
    });
    for (const [n, hands] of [[0, RIGHT], [1, LEFT]] as const)
      for (const t of hands)
        if (s > t - 0.17 && s < t + 0.14) prop(33 + n, 'swipe', X(M.x * q, M.z * q), g(M.x, M.z), Z(M.x * q, M.z * q), (t === K.blow ? 0.42 : t === K.three ? 0.34 : 0.27) * q, 1 - seg(s, t + 0.03, t + 0.14), '#ff2038').k = n;

    // Every time he comes down on a hoof, the ground has it.
    for (const { t, hard, x, z } of STOMPS) {
      if (!now(t)) continue;
      hear('slam', Math.min(1, 0.35 + 0.25 * hard));
      shake(0.28 * hard);
      spray(x, 0.15, z, Math.round(8 + 10 * hard), 2.5 + 1.6 * hard, 0.2);
      if (hard < 2) continue;
      hear('boom', 0.5);
      crater(X(x * q, z * q), Z(x * q, z * q), 0.8 * q);
      card({ x: X(x * q, z * q), y: g(x, z) + 0.2 * q, z: Z(x * q, z * q), tile: 'shock', size: 1.6 * q, grow: 4.5, life: 0.35, color: ICE, face: 'ground' });
    }

    // Home.
    if (now(K.dash)) {
      hear('dive', 0.9);
      flash(0.12);
    }
    const off1 = krampusAt(K.dash);
    up(30, K.dash, off1.x, off1.z, 3, 0.3);
    if (now(K.dash)) shake(0.5);
    if (s > K.dash && s < K.bag && dt > 0) spray(M.x, M.y + 0.4, M.z, 3, 2, 0.18);
    up(27, K.bag, BAG[0], BAG[1], 3.4, 0.25);
    if (now(K.bag)) hear('bell', 0.8);
    if (now(K.lift + 0.1 + late)) {
      hear('swing_2', 0.7);
      hear('bell', 0.7);
    }
    if (now(K.glance + 0.1 + late)) hear('shimmer', 0.6);
    flashed(K.away + late, BAG[0], 0, BAG[1]);
    up(28, K.away + late, BAG[0], BAG[1], 3.4, 0.55);
    if (now(K.away + late)) hear('bell', 0.9);
    if (now(K.away + late + 0.35)) hear('bell', 0.3);
    if (taken) taking();
    else if (boss) left();
  }
  /** Into the sack. */
  function taking() {
    const at = (t: number) => now(K.lift + t);
    const mouth = [MOUTH[0] + OUT_TO[0] * 1.2, MOUTH[1] + OUT_TO[1] * 1.2] as const;
    if (s > K.blow + 0.8 && s < K.blow + 0.8 + dt * 1.5) hear('slam', 0.8);
    if (at(0.06)) hear('swing_2', 0.6);
    if (at(TAKE.reach)) {
      hear('cast_ice', 0.8);
      hear('rumble', 0.6);
    }
    if (at(TAKE.grip)) {
      hear('hit_3', 0.6);
      shake(0.4);
      spray(B.x - OUT_TO[0] * 1.6, 0.3, B.z - OUT_TO[1] * 1.6, 12, 3, 0.18);
    }
    if (at(TAKE.pull)) hear('swing_heavy', 1);
    if (r > TAKE.pull && r < TAKE.in && dt > 0) {
      shake(0.18);
      spray(B.x, 0.15, B.z, 5, 4, 0.2);
      lines(0.3);
    }
    if (at(TAKE.in)) {
      hear('hit_heavy', 0.9);
      hear('bell', 0.8);
      shake(0.8);
      punch(0.3);
      spray(mouth[0], 0.8, mouth[1], 26, 5, 0.2);
    }
    for (const t of [TAKE.kick, TAKE.kick2])
      if (at(t)) {
        hear('hit_2', 0.6);
        hear('slam', 0.4);
        hear('bell', 0.35);
        shake(0.35);
        spray(MOUTH[0], 0.2, MOUTH[1], 9, 2.4, 0.16);
      }
    if (at(TAKE.still - 0.04)) {
      hear('slam', 1);
      hear('boom', 0.6);
      hear('bell', 0.7);
      shake(1.1);
      punch(0.3);
      spray(MOUTH[0], 0.2, MOUTH[1], 24, 5, 0.2);
      card({ x: X(MOUTH[0] * q, MOUTH[1] * q), y: g(MOUTH[0], MOUTH[1]) + 0.2 * q, z: Z(MOUTH[0] * q, MOUTH[1] * q), tile: 'shock', size: 1.4 * q, grow: 4.5, life: 0.35, color: ICE, face: 'ground' });
    }
  }
  /** He's still standing: then there's something for him. A lump of coal, over his shoulder as he goes. */
  function left() {
    const [off, down] = [K.away - 0.16, K.away + 0.36];
    if (s < off) return;
    const e = bossAt(K.end);
    const [x0, z0] = [BAG[0] - 1.0, BAG[1] - 0.6];
    const d = Math.hypot(x0 - e.x, z0 - e.z);
    const [x1, z1] = [e.x + ((x0 - e.x) / d) * 1.75, e.z + ((z0 - e.z) / d) * 1.75];
    const k = seg(s, off, down);
    // (Two little hops, once it's down, and it lies there.)
    const hop = s > down ? 0.32 * Math.abs(Math.sin(Math.min(2, (s - down) / 0.16) * Math.PI)) * Math.exp(-(s - down) * 6) : 0;
    const roll = 0.35 * easeOut(seg(s, down, down + 0.32));
    const [x, z] = [lerp(x0, x1, k) + ((e.x - x0) / d) * roll, lerp(z0, z1, k) + ((e.z - z0) / d) * roll];
    const y = lerp(3.6, 0.3, k) + 4 * 2.1 * k * (1 - k) + hop;
    const R = 0.36;
    const w = prop(7, 'coal', X(x * q, z * q), lerp(g(x0, z0), g(x, z), k) + y * q, Z(x * q, z * q), R * q, 1, '#ff6a24');
    [w.k, w.m] = [1.25, 9 * k + 5 * roll];
    if (dt > 0) {
      sparks(w.x, w.y, w.z, 1, 1.2, { life: 0.5, size: 0.09 * q, color: '#ffd08a', fadeTo: '#ff4a1a', gravity: -1.5, drag: 1 });
      light(w.x, w.y + 0.3 * q, w.z, 3, 5 * q, 0.06, '#ff8a3a');
    }
    if (now(down)) {
      hear('hit_2', 0.7);
      hear('slam', 0.4);
      spray(x1, 0.15, z1, 12, 2.4, 0.14);
    }
    if (now(down + 0.16)) hear('hit_2', 0.35);
  }
  /** About where his right fist is as he draws it back. */
  function fist(): [number, number, number] {
    const [x, z] = [M.x + F[0] * 1.15 + N[0] * -0.95, M.z + F[1] * 1.15 + N[1] * -0.95];
    return [X(x * q, z * q), g(x, z) + 3.0 * q, Z(x * q, z * q)];
  }

  // ------------------------------------------------------------------------------------------------------------- the shots

  function shots() {
    showAll();
    // (How the ground lies under what's looked at, against the middle: he may be down a bank, or up one.)
    const rise = (x: number, z: number) => (g(x, z) - gF) / q;
    /** Along the fight, from the one side of it, and never the other: from `n` off, looking at `f` along it from where the boss got up. */
    const side = (n: number, from: number, y: number, ty: number, f: number, fov = 0) => {
      const u = bossAt(K.clash);
      const r = rise(u.x + F[0] * f, u.z + F[1] * f);
      see(u.x + N[0] * n + F[0] * from, y + r, u.z + N[1] * n + F[1] * from, u.x + F[0] * f, ty + r, u.z + F[1] * f, fov, 0);
    };
    /** The same, but by the ground at what's looked at; and up over whatever there is of it in between. */
    const over = (x: number, y: number, z: number, tx: number, ty: number, tz: number, fov = 0, roll = 0) => {
      const r = rise(tx, tz);
      let least = y + r;
      for (let i = 0; i < 6; i++) {
        const k = i / 6;
        const high = rise(lerp(x, tx, k), lerp(z, tz, k)) + 0.9;
        // (High enough that the line down to the foot of it clears this.)
        least = Math.max(least, r + 0.5 + (high - r - 0.5) / (1 - k));
      }
      see(x, Math.min(least, y + r + 5), z, tx, ty + r, tz, fov, roll);
    };
    if (s < 1.2) {
      // Over the boss's shoulder: something's coming.
      const k = seg(s, 0, 1.2);
      see(3.6 - 0.4 * k, bh * 0.86, 3.5, -8.6, 2.5, -2.3, -6);
    } else if (s < K.stop + 0.1) {
      // From down in the snow, and he comes right up to it.
      const k = seg(s, 1.2, K.stop + 0.1);
      see(-4.9 + 0.5 * k, 0.9, -5.0 - 1.1 * k, M.x + 0.2, 2.8 + 0.1 * k, M.z, 8, -0.04);
    } else if (s < K.look - 0.16) {
      // It comes down in front of you.
      const k = sm(seg(s, K.stop + 0.1, K.set));
      see(-4.4, 1.5 + 0.2 * k, -8.6 + 0.7 * k, lerp(-7.3, -6.8, k), lerp(2.9, 2.2, k), -2.2, 2);
    } else if (s < K.gone - 0.22) {
      // Those eyes.
      const k = seg(s, K.look - 0.16, K.gone - 0.22);
      const d = 4.6 - 0.8 * k;
      see(BAG[0] + (Math.sin(SET_YAW) - 0.18) * d, 3.95, BAG[1] + Math.cos(SET_YAW) * d, BAG[0] + 0.12, 4.15, BAG[1], -14, 0.03);
      key(2.2, '#cfe8ff', 6 * q);
    } else if (s < K.back + 0.02) {
      // Where...? Left; right, straight past the boss; and back. There's only him.
      const to = (p: readonly [number, number]) => Math.atan2(p[0] - EYE[0], p[1] - EYE[1]);
      const [bag1, him] = [to(BAG), to([0, 0])];
      const rows: [number, number][] = [[K.gone + 0.22, bag1], [K.left + 0.45, bag1 - 0.62], [K.left + 0.57, bag1 - 0.64], [K.right + 0.24, him + 0.8], [K.right + 0.32, him + 0.82], [K.found, him]];
      vanish();
      let a = rows[0][1];
      for (let i = 1; i < rows.length; i++) if (s > rows[i - 1][0]) a = lerp(rows[i - 1][1], rows[i][1], sm(seg(s, rows[i - 1][0], rows[i][0])));
      // (Held by somebody whose hands aren't steady.)
      const jit = seg(s, K.gone, K.left) * (1 - seg(s, K.found, K.found + 0.2));
      a += 0.012 * Math.sin(s * 11) * jit;
      const near = sm(seg(s, K.found - 0.15, K.back + 0.1));
      const [ex, ez] = [EYE[0] + 1.6 * near, EYE[1] + 2.4 * near];
      const d = 9;
      see(ex, 2.1 - 0.4 * near, ez, lerp(EYE[0] + Math.sin(a) * d, -0.4, near), 2.4 + 0.3 * near + 0.05 * Math.sin(s * 8.3) * jit, lerp(EYE[1] + Math.cos(a) * d, 0, near), 6 - 6 * near, 0.03 * Math.sin(s * 2.2) * jit);
    } else if (s < K.one + 0.1) {
      // And there.
      const k = seg(s, K.back, K.one);
      const [n, f] = [6.9 - 0.7 * k, 0.9 - 0.5 * k];
      see(N[0] * n + F[0] * f, 1.5, N[1] * n + F[1] * f, lerp(-1.75, -1.0, k), lerp(3.8, 3.2, k), lerp(0.85, 0.5, k), 4, -0.06);
      key(1.6 * hung, '#cfe8ff', 8 * q);
    } else if (s < K.step2) {
      // Along with the boss; and look who's there.
      const p = bossAt(Math.min(s, K.two));
      const k = sm(seg(s, K.one + 0.1, K.there + 0.1));
      const r = rise(p.x, p.z);
      see(p.x + N[0] * 8.4 + F[0] * 0.8 * k, 2.4 + r, p.z + N[1] * 8.4 + F[1] * 0.8 * k, p.x + F[0] * (0.2 + 1.1 * k), p.y + bh * 0.5 + 0.3 + r, p.z + F[1] * (0.2 + 1.1 * k), 8, 0.05);
      key(1.4 * hung, '#cfe8ff', 9 * q);
    } else if (s < K.ground + 0.1) {
      // From down where he's going to be put.
      const p = bossAt(K.ground);
      const r = rise(p.x, p.z);
      const k = seg(s, K.step2, K.three);
      const down = easeIn(seg(s, K.three, K.ground));
      see(p.x + N[0] * 8.6 - F[0] * 0.6, 1.8 + r, p.z + N[1] * 8.6 - F[1] * 0.6, p.x + F[0] * 1.5, lerp(lerp(5.4, 7.6, sm(k)), 3.6, down) + r, p.z + F[1] * 1.5, 8 + 6 * down, -0.05);
      key(1.4 * hung, '#cfe8ff', 11 * q);
    } else if (s < K.slid + 0.02) {
      // End over end, toward you; and him, coming down behind.
      const e = bossAt(K.slid);
      const r = rise(e.x, e.z);
      see(e.x + N[0] * 7.6 - F[0] * 2.4, 1.5 + r, e.z + N[1] * 7.6 - F[1] * 2.4, B.x + F[0] * 1.2, 2.1 + 0.4 * B.y + r, B.z + F[1] * 1.2, 10, 0.04);
    } else if (s < K.clash - 0.16) {
      // Past the boss, getting up: here he comes.
      const k = seg(s, K.slid + 0.02, K.clash - 0.16);
      const r = rise(B.x, B.z);
      see(B.x - F[0] * 2.2 + N[0] * (7.2 + 0.6 * k), 1.6 + 0.4 * k + r, B.z - F[1] * 2.2 + N[1] * (7.2 + 0.6 * k), B.x + F[0] * 2.6, 2.5 + 0.2 * k + r, B.z + F[1] * 2.6, 6, 0.02);
    } else if (s > K.miss + 0.06 && s < K.drop + 0.34) {
      // Closer, and up to where it's coming down from.
      const k = sm(seg(s, K.again, K.drop));
      side(7.4 - 0.9 * k, 0.9, 2.1 + 0.5 * k, lerp(4.4, 3.2, k), 0.7, 5);
    } else if (s < K.caught - 0.28) {
      // The two of them from the side, him on the left and the boss on the right; and so it stays, till it's over.
      const k = sm(seg(s, K.clash - 0.16, K.drop));
      side(8.6 - 0.3 * k, 0.8, 2.2, 2.9 + 0.7 * hung, 0.8, 6);
    } else if (s < K.upper - 0.34) {
      // In, on his face.
      const k = seg(s, K.caught - 0.28, K.upper - 0.34);
      side(6.9 - 0.5 * k, -0.7, 3.0, 3.2, 1.1, 0);
    } else if (s < K.root + 0.1) {
      // (From low, and up after him; and down.)
      const k = sm(seg(s, K.upper - 0.06, K.lash - 0.15)) * (1 - easeIn(seg(s, K.lash, K.land)));
      side(9.1 + 0.9 * k, 0.6, 2.5 - 0.5 * k, 2.4 + 1.5 * k, lerp(0.6, -0.2, seg(s, K.upper, K.land)), 8);
    } else if (s < K.wind + 0.32) {
      // Down where it's coming up from.
      const k = sm(seg(s, K.root, K.held));
      const r = rise(B.x, B.z);
      see(B.x - F[0] * 0.6 + N[0] * 6.4, 1.4 + 0.3 * k + r, B.z - F[1] * 0.6 + N[1] * 6.4, B.x + F[0] * 0.9, lerp(1.9, 2.5, k) + r, B.z + F[1] * 0.9, 6, -0.03);
    } else if (s < K.blow - 0.16) {
      // Up past the boss at him, and that hand going back.
      const k = seg(s, K.wind + 0.32, K.blow - 0.16);
      const r = rise(M.x, M.z);
      const d = 5.6 - 1.3 * k;
      see(M.x - F[0] * d * 0.55 + N[0] * d * 0.95, 1.5 + 0.3 * k + r, M.z - F[1] * d * 0.55 + N[1] * d * 0.95, M.x, 3.3 + 0.35 * k + r, M.z, 6 - 6 * k, 0.05 + 0.05 * k);
    } else if (s < K.rise + 0.1) {
      // All of it: him, and the boss, and everyone who was watching.
      const p = bossAt(K.blow);
      const k = easeOut(seg(s, K.blow, K.rise));
      const r = rise(p.x, p.z);
      const n = 6.6 + 1.9 * k;
      see(p.x + N[0] * n + F[0] * (1.4 - 0.6 * k), 3.2 + 1.1 * k + r, p.z + N[1] * n + F[1] * (1.4 - 0.6 * k), p.x + F[0] * (0.9 - 1.7 * k), 2.6 - 0.7 * k + r, p.z + F[1] * (0.9 - 1.7 * k), 6, -0.05 * (1 - k));
    } else if (taken && r > 0.06 && r < TAKE.in + 0.12) {
      // The three of them: him, what he came for, and what he came with.
      const k = sm(seg(r, 0.06, TAKE.in));
      over(0.3 - 1.2 * k, 2.5 - 0.5 * k, -7.6 + 0.6 * k, -5.3 - 0.5 * k, 1.9 - 0.2 * k, -0.2, 6, 0.02);
    } else if (taken && r > 0.06 && r < TAKES + 0.1) {
      // In, on that.
      const k = sm(seg(r, TAKE.in + 0.12, TAKE.still));
      over(-3.5 - 0.3 * k, 1.9, -6.6 + 0.5 * k, -7.1, 2.3 + 0.2 * k, -1.2, 2, -0.02);
      key(1.4, '#dcecff', 10 * q);
    } else if (home < K.lift + 0.12) {
      // From out to the side of them all: over the top of the boss he goes, to where he left it.
      const k = sm(seg(s, K.dash, K.bag));
      const u = bossAt(K.clash);
      const r = rise(u.x - F[0] * 4, u.z - F[1] * 4);
      see(u.x - F[0] * 4.6 + N[0] * 12.6, 2.2 + r, u.z - F[1] * 4.6 + N[1] * 12.6, u.x - F[0] * (3.9 + 1.4 * k), 2.6 + 0.55 * M.y + r, u.z - F[1] * (3.9 + 1.4 * k), 8, 0.02);
    } else {
      // A look back; and just the snow.
      const k = sm(seg(home, K.lift + 0.12, K.glance + 0.2));
      const o = sm(seg(home, K.away + 0.05, K.away + 0.5));
      if (!taken && s > K.away - 0.1) {
        // (Just the snow, and the boss, and what he's been left.)
        const e = bossAt(K.end);
        over(lerp(-9.8, -8.6, o), 2.5 - 0.7 * o, lerp(-8.3, -6.4, o), lerp(-6.7, e.x - 0.6, o), lerp(3.1, 1.6, o), lerp(-1.6, e.z - 0.4, o), 4 - 4 * o, 0);
        key(2, '#dcecff', 12 * q);
        return;
      }
      over(-10.4 + 0.6 * k, 2.1 + 0.4 * k, -9.4 + 1.1 * k, lerp(-6.7, -6.0, o), lerp(3.1, 2.3, o), -1.6 + 0.8 * o, 4, 0);
      key(2, '#dcecff', 12 * q);
    }
  }
}
const STANDS: Partial<Stance> = { drop: 0.04, r: [-0.36, -0.86, 0.05], l: [0.36, -0.86, 0.05], rf: [-0.28, 0, 0.08], lf: [0.28, 0, -0.08], nod: 0 };
const CALLS: Partial<Stance> = { drop: 0.3, lean: 0.3, r: [-0.5, -0.45, 0.7], l: [0.5, -0.45, 0.7], rp: 0.8, lp: 0.8, rf: [-0.42, 0, 0.26], lf: [0.42, 0, -0.26], nod: 0 };
const FLINCH: Partial<Stance> = { drop: 0.16, lean: -0.15, r: [-0.4, 0.25, 0.5], l: [0.4, 0.3, 0.5], rf: [-0.36, 0, -0.2], lf: [0.36, 0, 0.12], nod: 0.1 };
