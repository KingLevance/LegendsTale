/* Twin Thunderfangs: both hands full of lightning, every stance of it given limb by limb (see stance.ts and palms.ts),
   for the one striking and the one struck. */
import { act, actOn, apart, bareHands, beats, bolt, camAt, card, chip, crater, CutVictim, dark, each, easeIn, easeOut, finish, flash, fling, frame, grip, ground, hold, key, lerp, light, lines, on, pose, prop, propTo, punch, rnd, seg, shake, slow, sm, solo, sound, sparks, st, stand, streak, tap, tumble, up, vanish, vein } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { isTrying } from './newlook';
import { type Beat, flow, glide, type Stance } from './stance';

const TAU = Math.PI * 2;
const VOLT = '#38b6ff';
const VOLT_PALE = '#a8ecff';
const TEAL = '#35e0ff';
const HUSH = '#05060f';
const DUST = '#c4c0d2';

// The stances of the one striking.
/** Running bent right forward, arms flung out behind. */
const RUN_R: Partial<Stance> = { drop: 0.2, lean: 0.95, twist: 0.15, r: [-0.85, 0.25, -0.35], l: [0.85, 0.25, -0.35], rf: [-0.15, 0.1, 0.75], lf: [0.15, 0.45, -0.85], nod: -0.7 };
const RUN_L: Partial<Stance> = { ...RUN_R, twist: -0.15, rf: [-0.15, 0.45, -0.85], lf: [0.15, 0.1, 0.75] };
const DRIVEN: Partial<Stance> = { drop: 0.35, lean: 0.8, r: [-0.55, 0.05, 0.75], l: [0.55, 0.05, 0.75], rf: [-0.2, 0, 0.7], lf: [0.25, 0, -1], nod: -0.5 };
/** Slipping in underneath, one hand low ahead and the other out behind. */
const UNDER: Partial<Stance> = { drop: 0.86, lean: 1.05, hip: -0.4, twist: -0.5, r: [-0.75, -0.3, 0.45], l: [0.55, -0.55, 0.6], rf: [-0.35, 0, 0.9], lf: [0.4, 0, -0.9], nod: -0.5 };
const COILED: Partial<Stance> = { drop: 0.7, lean: 0.65, hip: -0.5, twist: -0.95, r: [-0.7, -0.15, -0.6], l: [0.35, -0.1, 0.9], rf: [-0.4, 0, 0.9], lf: [0.4, 0, -0.8], nod: -0.55 };
/** The hand driven up into him. */
const UPWARD: Partial<Stance> = { drop: 0.55, lean: 0.35, hip: 0.4, twist: 0.6, r: [0.1, 0.75, 0.65], l: [0.6, -0.35, -0.65], rf: [-0.35, 0, 0.8], lf: [0.4, 0, -0.9], nod: -0.55 };
/** In mid-air: lying back with the light over their head; balled up; and opened out with it drawn back, a knee up and the other leg
 *  folded behind. */
const ALOFT: Partial<Stance> = { lean: -0.2, twist: -0.6, r: [-0.45, 0.85, 0.2], l: [0.55, 0.3, 0.7], rf: [-0.15, -0.3, 0.6], lf: [0.2, -0.6, -0.4], hang: 1, nod: 0.3 };
const BALLED: Partial<Stance> = { lean: 0.9, twist: 0.3, r: [0.1, -0.15, 0.9], l: [-0.1, -0.35, 0.85], rf: [-0.15, -0.2, 0.75], lf: [0.2, -0.35, 0.6], hang: 1, nod: 0.5 };
const DRAWN: Partial<Stance> = { lean: -0.15, twist: -0.95, r: [-0.45, -0.1, -0.9], l: [0.2, 0.45, 0.8], rf: [-0.18, -0.68, -0.26], lf: [0.22, -0.25, 0.5], hang: 1, nod: -0.75, look: 0.35 };
const DRAWN_FAR: Partial<Stance> = { ...DRAWN, twist: -1.15, r: [-0.4, -0.35, -0.9], lean: -0.25, rf: [-0.18, -0.62, -0.32], lf: [0.24, -0.12, 0.5] };
/** Hurled at him, the light out ahead. */
const HURLED: Partial<Stance> = { lean: 0.1, twist: 0.6, r: [-0.05, 0.95, 0.25], l: [0.5, -0.6, -0.4], rf: [-0.15, -0.55, 0.35], lf: [0.2, -0.6, -0.55], hang: 1, nod: -0.9 };
/** Springing back off him, and down. */
const SPRUNG: Partial<Stance> = { lean: -0.35, r: [-0.6, 0.7, 0.2], l: [0.6, 0.7, 0.2], rf: [-0.15, -0.45, 0.55], lf: [0.2, -0.65, 0.3], hang: 1, nod: -0.4 };
const TUCKED: Partial<Stance> = { lean: 0.6, r: [-0.45, -0.3, 0.75], l: [0.45, -0.3, 0.75], rf: [-0.2, -0.3, 0.65], lf: [0.2, -0.4, 0.6], hang: 1, nod: 0.3 };
const REACHING: Partial<Stance> = { lean: 0.35, r: [-0.7, 0.1, 0.6], l: [0.75, 0.3, 0.4], rf: [-0.25, -0.75, 0.3], lf: [0.25, -0.75, -0.25], hang: 1, nod: 0.1 };
const LANDED: Partial<Stance> = { drop: 0.72, lean: 0.85, r: [-0.35, -0.75, 0.55], l: [0.7, 0.1, 0.55], rf: [-0.55, 0, 0.35], lf: [0.5, 0, -0.55], nod: -0.55 };
const RISEN: Partial<Stance> = { drop: 0.16, lean: 0.14, r: [-0.5, -0.75, 0.2], l: [0.5, -0.75, 0.2], rf: [-0.4, 0, 0.3], lf: [0.4, 0, -0.35], nod: -0.05 };

// Of the one struck.
const WARY: Partial<Stance> = { drop: 0.3, lean: 0.2, r: [-0.45, -0.35, 0.6], l: [0.45, -0.25, 0.65], rf: [-0.5, 0, -0.3], lf: [0.5, 0, 0.35] };
const ROCKED: Partial<Stance> = { drop: 0.12, lean: -0.4, r: [-0.8, 0.2, 0.45], l: [0.8, 0.2, 0.45], rf: [-0.4, 0, 0.45], lf: [0.4, 0, -0.35], nod: -0.5 };
const SLUMPED: Partial<Stance> = { drop: 0.14, lean: 0.55, r: [-0.25, -0.95, 0.15], l: [0.25, -0.95, 0.15], rf: [-0.4, 0, 0.1], lf: [0.4, 0, -0.35], nod: 0.6 };
const LIFTED: Partial<Stance> = { lean: 0.7, r: [-0.75, -0.35, 0.5], l: [0.8, -0.25, 0.45], rf: [-0.35, -0.85, -0.2], lf: [0.35, -0.9, 0.2], hang: 1, nod: -0.3 };
const HUNG: Partial<Stance> = { lean: -0.35, r: [-0.85, 0.35, 0.1], l: [0.8, 0.5, 0.1], rf: [-0.3, -0.75, 0.45], lf: [0.3, -0.85, -0.2], hang: 1, nod: 0.3 };
const CURLED: Partial<Stance> = { lean: 0.8, r: [-0.15, -0.4, 0.75], l: [0.3, 0.3, 0.8], rf: [-0.15, -0.45, 0.75], lf: [0.2, -0.85, 0.3], hang: 1, nod: 0.4 };

// The beats, in seconds.
const B0 = 0.5; // into him: everything goes white, and holds
const C0 = 1.05; // dark: in underneath him
const D0 = 1.75; // the hand goes up into his chest
const E0 = 2.5; // carried off inside it
const F0 = 2.8; // back and forth off nothing
const G0 = 4.45; // hung in the middle of what it leaves; the other hand
const G1 = 5.15; // over, and stretched out
const H0 = 6.2; // hurled
const I0 = 6.5; // the whole of it, from far off
const I1 = 6.95; // and the bolt down through it
const J0 = 7.5; // the dust comes out
const K0 = 8.85; // daylight: they spring back off him
const K1 = 9.7; // down
const DUR = 11.2;

/** Where it strikes against nothing and turns: across the picture and up it (-1..1), how far from the lens, and when
 *  it gets there. */
const TURNS: [number, number, number, number][] = [
  [0.95, -1.3, 5, F0],
  [-0.55, 0.12, 6, 3.02],
  [0.3, -1.05, 7, 3.14],
  [0.72, 0.3, 9, 3.3],
  [-0.35, 0.1, 13, 3.44],
  [0.3, -0.85, 15, 3.56],
  [-0.62, 0.05, 12, 3.7],
  [-0.7, -0.75, 9, 3.8],
  [0.85, 0.75, 7, 3.96],
  [0.05, -0.4, 14, 4.1],
  [-0.4, -0.7, 16, 4.2],
  [0.22, 0.15, 16, 4.3],
  [1.2, 1.3, 2.2, G0],
];
/** What it leaves hanging, each of them one line of it that's wound about him: by way of all these places in the picture, and how far off. */
const WEB: [number, number, number][][] = [
  [[-0.5, -1.5, 6], [-0.12, -0.75, 8], [0.12, 0.35, 10], [0.6, 0.62, 11], [0.86, -0.1, 10], [0.45, -0.72, 9], [0.1, -0.2, 9.5], [0.42, 0.32, 12], [0.98, 0.4, 12], [1.5, 0.9, 10]],
  [[1.4, -1.2, 8], [0.8, -0.62, 10], [0.22, -0.55, 12], [0.12, 0.05, 12], [0.5, 0.2, 9.4], [0.75, -0.35, 9.2], [0.35, -1.5, 8]],
];
/** The same from far off, over the land: out to the right of where it comes down, and up. */
const HANGING: [number, number][] = [[0.6, -1], [1.6, 4.4], [-5.2, 6.6], [-6.4, 9.4], [2.8, 9.2], [6.4, 11.6], [-1.5, 14.2], [-9, 13.4], [-12, 18], [2, 21]];

/**
 * Twin Thunderfangs. A run, bent double, lightning trailing from both hands; they meet, and it all goes white. Dark: in
 * low under him, and a hand up into his chest, and lightning breaking out of him over the whole picture. He's carried
 * off inside it, a comet of it that strikes against nothing and turns, and again, leaving its path hung in the air
 * behind it; and he's left in the middle of that. The other hand, then: over in mid-air, and drawn back, and hurled.
 * From far off, the path of it over the dark land, and one bolt straight down through it into the ground. The dust
 * comes rolling out; and out of what's left of the ground the caster springs back, over, and lands looking at him.
 */
function thunderfang() {
  const c = st.c;
  const t = st.t;
  c.color = VOLT;
  c.core = VOLT_PALE;
  bareHands();
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const qx = cz; // (to the caster's left)
  const qz = -sx;
  const f0 = c.victims[0] as CutVictim | undefined;
  const ox = f0 ? f0.hx : c.ax;
  const oz = f0 ? f0.hz : c.az;
  const size = f0 && !f0.big ? f0.u.def.scale : 1;
  /** A place on the ground: `d` on from where the foe stood, `e` to the caster's left. */
  const PX = (d: number, e = 0) => ox + sx * d + qx * e;
  const PZ = (d: number, e = 0) => oz + cz * d + qz * e;
  const g0 = ground(ox, oz);
  const sky = g0 + 60; // (nowhere: high enough up that there's nothing round it)
  /** A place in the picture, while the lens is there: across and up it, -1 to 1 (on a wide screen), and how far off. */
  const VX = (u: number, d: number) => PX(d - 8, -u * d * 0.95);
  const VZ = (u: number, d: number) => PZ(d - 8, -u * d * 0.95);
  const VY = (v: number, d: number) => sky + v * d * 0.52;
  const tick = (hz: number) => Math.floor(t * hz) !== Math.floor((t - st.dt) * hz);
  const n = Math.floor(t * 30);

  const nowhere = t >= C0 && t < I0;
  dark(t < B0 ? 0.2 : t < C0 ? 0.1 : nowhere ? 0.45 : t < K0 ? 0.92 : 0.92 * (1 - seg(K0, K0 + 0.12)), HUSH);
  if (t < DUR - 0.25) apart();
  if (f0 && ((t >= B0 && t < I0) || t > K0)) solo(f0);
  slow(t < K1 ? 0.03 : lerp(0.05, 0.5, seg(K1 + 0.4, DUR)));

  // ---- The one striking.
  const mine: Beat[] = [
    [0, RUN_R],
    [0.14, RUN_L],
    [0.28, RUN_R],
    [0.42, RUN_L],
    [B0, DRIVEN],
    [C0, UNDER, 'cut'],
    [1.35, UNDER],
    [1.62, COILED],
    [1.7, COILED],
    [D0, UPWARD],
    [E0, { ...UPWARD, r: [0.1, 0.9, 0.45] }],
    [G0, ALOFT, 'cut'],
    [4.62, ALOFT],
    [4.86, BALLED],
    [4.98, BALLED],
    [G1, { ...DRAWN, twist: 0.1, r: [-0.1, 0.2, 0.9] }],
    [5.32, DRAWN],
    [H0 - 0.06, DRAWN_FAR],
    [H0 + 0.08, HURLED],
    [K0, SPRUNG, 'cut'],
    [K0 + 0.14, SPRUNG],
    [K0 + 0.3, TUCKED],
    [K0 + 0.5, TUCKED],
    [K1 - 0.1, REACHING],
    [K1 + 0.05, LANDED],
    [K1 + 0.4, LANDED],
    [K1 + 0.85, RISEN],
  ];
  pose(flow(t, mine));
  /** Put them with the middle of them somewhere up there, turned to the right of the way the move goes, and over. */
  const float = (u: number, v: number, off: number, turn: number, tilt: number, roll = 0) => {
    const x = VX(u, off);
    const z = VZ(u, off);
    stand(x, z, c.yaw - turn, VY(v, off) - c.ph * 0.5 - ground(x, z));
    tumble(tilt, roll);
  };
  if (t < C0) {
    const d = t < B0 ? lerp(-5.2, -0.85 * size, easeIn(seg(0, B0)) * 0.6 + 0.4 * seg(0, B0)) : lerp(-0.85 * size, -0.6 * size, seg(B0, C0));
    stand(PX(d), PZ(d), c.yaw);
  } else if (t < E0) {
    const [d, e] = glide(t, [
      [C0, -3, 0.1],
      [1.4, -1.85 * size, 0.1],
      [1.7, -1.6 * size, 0.05],
      [D0 + 0.05, -0.72 * size, 0],
      [E0, -0.66 * size, 0],
    ]);
    stand(PX(d, e), PZ(d, e), c.yaw, sky - ground(PX(d, e), PZ(d, e)));
  } else if (t >= G0 && t < H0) {
    const [u, v, off, turn, tilt, roll] = glide(t, [
      [G0, -0.3, 0.1, 2.9, 1.5, -1.35, 0.25],
      [4.62, -0.36, 0.12, 2.95, 1.45, -1.05, 0.15],
      [4.84, -0.32, 0.04, 3.1, 1.35, 0.1, 0],
      [G1, -0.3, 0.08, 3.2, 1.25, 1.15, 0],
      [H0, -0.36, 0.14, 3.1, 1.2, 1.3, 0],
    ]);
    float(u, v, off, turn, tilt, roll);
  } else if (t >= H0 && t < I0) {
    const k = seg(H0, I0 - 0.06);
    float(lerp(-0.36, 0.38, Math.pow(k, 0.7)), lerp(0.14, -0.15, k), lerp(3.1, 10.4, easeIn(k) * 0.5 + 0.5 * k), 0.9, 1.35);
  } else if (t >= K0) {
    const k = seg(K0, K1);
    const d = t < K1 ? lerp(-0.6, -4.9, k) : lerp(-4.9, -5.7, easeOut(seg(K1, K1 + 0.35)));
    const e = 1.5 * seg(K0, K1 + 0.2);
    stand(PX(d, e), PZ(d, e), c.yaw, 0.5 * (1 - k) + 1.75 * Math.sin(Math.PI * Math.pow(k, 0.85)));
    tumble(t < K1 ? -TAU * sm(seg(K0 + 0.08, K1 - 0.06)) : 0);
  } else {
    stand(PX(-0.6), PZ(-0.6), c.yaw);
  }
  if ((t >= E0 && t < G0) || (t >= I0 - 0.05 && t < K0)) vanish();
  const px = st.p.x;
  const pz = st.p.z;

  // ---- The one struck, and the others caught.
  const his: Beat[] = [
    [0, WARY],
    [B0 - 0.02, WARY],
    [B0 + 0.06, ROCKED],
    [C0, SLUMPED, 'cut'],
    [D0, SLUMPED],
    [D0 + 0.08, LIFTED],
    [E0, { ...LIFTED, lean: 0.9 }],
    [G0, HUNG, 'cut'],
    [I0, HUNG],
    [I1, CURLED, 'cut'],
  ];
  each((v, i) => {
    v.u.yaw = c.yaw + Math.PI;
    v.u.flash = Math.min(v.u.flash, 0.035);
    if (on(0)) actOn(v, 'Idle', DUR, true);
    if (i === 0) {
      const shiver = (rnd(n, 3) - 0.5) * 0.06;
      v.stance = flow(t, his);
      v.bare = t >= B0;
      if (t < B0 || t >= I0) {
        hold(v, ox, 0, oz);
        v.y = ground(ox, oz);
      } else if (t < C0) {
        const d = 0.25 * seg(B0, C0);
        hold(v, PX(d), 0, PZ(d));
        v.y = g0 + 0.12;
      } else if (t < E0) {
        hold(v, ox, sky, oz);
        v.y = sky + (t > D0 ? 0.22 * easeOut(seg(D0, D0 + 0.2)) + shiver : 0);
      } else if (t < G0) {
        hold(v, VX(0, 40), sky - 30, VZ(0, 40)); // (inside it, not seen)
      } else {
        const m = v.u.def.scale * 1.1;
        hold(v, VX(0.42, 10.8), VY(-0.22, 10.8) - m + shiver, VZ(0.42, 10.8), false, 0.5);
        v.roll = 0.5;
        v.u.yaw += 0.6;
      }
      if (t >= I1) {
        // (On his side in the bottom of it.)
        v.y = ground(ox, oz) - 0.6 * v.u.def.scale + (t > K0 ? 0.35 : 0);
        // (Yours has longer legs, in the new look, and is thinner: with its middle as high as that, it'd be lying on nothing.)
        if (v.u.team === 0 && isTrying()) v.y = ground(ox, oz) - 0.9 * v.u.def.scale;
        v.roll = 1.5;
        v.u.yaw += 0.9;
      }
    } else {
      // The rest stand where they stood till the bolt comes down, and go over away from it.
      const k = easeOut(seg(I1, I1 + 0.5));
      const a = Math.atan2(v.hx - ox, v.hz - oz) + (Math.hypot(v.hx - ox, v.hz - oz) < 0.4 ? i * 2.4 : 0);
      const x = v.hx + Math.sin(a) * 3.2 * k;
      const z = v.hz + Math.cos(a) * 3.2 * k;
      hold(v, x, 0, z);
      v.y = ground(x, z) + 1.6 * Math.sin(k * Math.PI) - 0.6 * v.u.def.scale * k;
      v.roll = 1.5 * k;
      v.stance = flow(t, [[0, WARY], [I1, WARY], [I1 + 0.2, HUNG], [I1 + 0.5, CURLED]]);
    }
  });

  // ---- What it's made of.
  /** The lightning held in a hand: a small hard blue sun with threads of it jumping off. */
  const held = (x: number, y: number, z: number, s: number, salt: number) => {
    if (tick(30)) {
      card({ tile: 'flare', x, y, z, size: s * 1.5, life: 0.07, color: VOLT, hot: 0.9, rot: rnd(n, salt) * TAU });
      card({ tile: 'light', x, y, z, size: s * 2.2, life: 0.08, color: '#1f5cff', hot: 0.1, alpha: 0.7 });
      if (n % 2 === 0) card({ tile: 'arcs', x, y, z, size: s * 1.7, grow: 1.2, life: 0.09, color: VOLT_PALE, hot: 0.8, rot: rnd(n, salt + 1) * TAU });
    }
    light(x, y, z, 3 * s, 4.5, 0.08, VOLT);
  };
  /** Threads of it running off from a hand. */
  const threads = (x: number, y: number, z: number, reach: number, many: number, w: number, color: string, salt: number) => {
    for (let i = 0; i < many; i++) {
      const a = rnd(n + i * 7, salt) * TAU;
      const h = (rnd(n + i * 5, salt + 1) - 0.35) * 1.6;
      const r = reach * (0.5 + 0.6 * rnd(n + i * 3, salt + 2));
      bolt(x, y, z, x + Math.sin(a) * r, y + h * r, z + Math.cos(a) * r, w, 0.09, color);
    }
  };
  /** A straight length of it, one of those hung in the air. */
  const wire = (slot: number, x: number, y: number, z: number, x2: number, y2: number, z2: number, r: number, a: number, k = 0, m = 0.45) => {
    const w = propTo(slot, 'wire', x, y, z, x2, y2, z2, r, a, VOLT);
    w.h = 0;
    w.k = k;
    w.m = m;
    w.nx = slot;
    w.ny = t >= I0 ? 1 : 0; // (Out over the land, a lamp post that's half faded out of the way would chop it up.)
    return w;
  };
  /** The other hand, as the right is (the two are held alike whenever this is asked). */
  const other = () => {
    const g = grip();
    const y = st.p.yaw;
    const rx = Math.cos(y);
    const rz = -Math.sin(y);
    const s = (g.x - px) * rx + (g.z - pz) * rz;
    return { x: g.x - 2 * s * rx, y: g.y, z: g.z - 2 * s * rz };
  };

  if (on(0)) {
    act('Idle', DUR, true);
    sound('cast_lightning', px, pz, 100, 1);
    sound('charge', px, pz, 100, 1);
  }
  // ---- 0: the run, lightning trailing from both hands.
  if (t < C0) {
    const g = grip();
    const h = other();
    held(g.x, g.y, g.z, 0.75, 1);
    held(h.x, h.y, h.z, 0.75, 2);
    if (t < B0 && t > 0.05) {
      lines(0.35);
      if (tick(15)) {
        threads(g.x, g.y, g.z, 1.9, 2, 0.09, '#e6fbff', 10);
        threads(h.x, h.y, h.z, 1.9, 2, 0.09, '#e6fbff', 14);
        card({ tile: 'puff', smoke: true, x: px, y: ground(px, pz) + 0.15, z: pz, size: 0.7, grow: 2, life: 0.4, color: '#b5a58c', alpha: 0.45 });
      }
    }
  }
  // ---- 0.5: into him: white, and held.
  if (on(B0)) {
    if (f0) chip(f0, 0.06);
    sound('hit_heavy', ox, oz, 110, 1);
    sound('thunder', ox, oz, 120, 0.7);
    frame(0.06, '#ffffff');
    flash(0.9);
    shake(0.8);
    for (const [s, d] of [[4.5, 0.8], [90, 9], [90, 9.2]]) card({ tile: 'light', x: PX(d), y: g0 + 2 + d * 0.8, z: PZ(d), size: s, life: C0 - B0 + 0.12, hold: 0.9, color: '#e8fbff', hot: 1, body: 0.9 });
  }
  if (t > B0 && t < C0) {
    if (t < B0 + 0.12) lines(1);
    punch(0.45);
    if (tick(15)) {
      card({ tile: 'burst', x: PX(0.8), y: g0 + 1.3, z: PZ(0.8), size: 9, grow: 1.2, life: 0.12, color: '#d8f6ff', hot: 1, alpha: 0.7, rot: rnd(n, 20) * TAU });
      threads(PX(-0.3), g0 + 1.2, PZ(-0.3), 2.6, 3, 0.12, '#ffffff', 21);
    }
  }
  // ---- 1.05: dark, in underneath.
  if (nowhere) {
    // (What's behind it all, and the streaks of light that run down it while it's going back and forth.)
    const side = t < E0;
    const m = side ? prop(27, 'murk', PX(-0.5, -9), sky, PZ(-0.5, -9), 1, 1, '#2a2848') : prop(27, 'murk', VX(0, 44), sky, VZ(0, 44), 1, 1, t < F0 || t >= G0 ? '#2e2c44' : '#48686e');
    m.k = t >= F0 && t < G0 ? 0.55 : 0;
  }
  if (on(C0)) sound('cast_dark', px, pz, 80, 0.7);
  if (t >= C0 && t < D0) {
    const g = grip();
    held(g.x, g.y, g.z, 0.5, 3);
    if (tick(12)) threads(g.x, g.y, g.z, 0.8, 2, 0.022, TEAL, 30);
    if (tick(10)) threads(px, up(0.6), pz, 0.9, 1, 0.018, TEAL, 34);
  }
  // ---- 1.75: up into his chest; it comes out of him all over the picture.
  const wx = PX(-0.12);
  const wz = PZ(-0.12);
  const wy = sky + 1.28 * size;
  if (on(D0 + 0.03)) {
    sound('thunder', ox, oz, 130, 1);
    sound('hit_spell', ox, oz, 110, 1);
    frame(0.04, '#ffffff');
    flash(0.2);
    shake(1);
  }
  if (t > D0 + 0.03 && t < E0) {
    shake(0.35);
    light(wx + qx * 0.5, wy, wz + qz * 0.5, 1.3, 5, 0.08, VOLT);
    if (tick(15)) {
      card({ tile: 'flare', x: wx, y: wy, z: wz, size: 1.7, life: 0.09, color: TEAL, hot: 1, rot: rnd(n, 40) * TAU });
      card({ tile: 'crackle', x: wx, y: wy, z: wz, size: 1.8, life: 0.09, color: VOLT_PALE, hot: 1, rot: rnd(n, 41) * TAU });
      // (Out and over like the ribs of an umbrella, each in two lengths, some nearer the lens and some behind them.)
      for (let i = 0; i < 24; i++) {
        const s = i % 2 ? 1 : -1;
        const r = 0.35 + rnd(n + i * 3, 42) * 1.1;
        const e = (rnd(n + i, 43) - 0.62) * 1.2;
        const h = 0.6 - rnd(n + i * 7, 44) * 0.85;
        const bx = wx + sx * s * r + qx * e;
        const bz = wz + cz * s * r + qz * e;
        const by = wy + h * 0.75;
        const o = 0.3 + rnd(n + i * 11, 45) * 1.5;
        const w = 0.02 + rnd(n + i, 46) * 0.045;
        const col = i % 3 ? '#ffffff' : TEAL;
        bolt(wx, wy, wz, bx, by, bz, w, 0.085, col);
        bolt(bx, by, bz, bx + sx * s * o + qx * e * 0.5, by - 0.7 - rnd(n + i, 47) * 1.5, bz + cz * s * o + qz * e * 0.5, w, 0.085, col);
      }
      sparks(wx, wy, wz, 5, 6, { life: 0.3, size: 0.07, color: '#ffffff', fadeTo: VOLT, drag: 3 });
    }
    beats(D0 + 0.06, E0, 14, (i) => {
      if (f0) tap(f0, 0.01);
      if (i % 2 === 0) sound('hit_spell', ox, oz, 80, 0.6);
    });
  }
  // ---- 2.5: carried off inside it.
  if (on(E0)) {
    flash(0.35);
    sound('dive', ox, oz, 130, 1);
  }
  if (t >= E0 && t < F0) {
    const k = seg(E0, F0);
    for (let i = 0; i < 6; i++) {
      const o = (i - 2.5) * 0.085;
      wire(i, VX(-0.42 + o, 7 + (i % 3)), VY(1.3, 7 + (i % 3)), VZ(-0.42 + o, 7 + (i % 3)), VX(0.42 + o * 0.8, 6 + (i % 3)), VY(-1.35, 6 + (i % 3)), VZ(0.42 + o * 0.8, 6 + (i % 3)), 0.55, 1, 0.12, 0.85);
    }
    wire(6, VX(-0.42, 9), VY(1.3, 9), VZ(-0.42, 9), VX(0.42, 8), VY(-1.35, 8), VZ(0.42, 8), 1.5, 0.75 * (1 - 0.5 * k), 0.7, 0.3);
    if (tick(30)) for (let i = 0; i < 4; i++) {
      const o = (rnd(n + i * 5, 50) - 0.5) * 0.75;
      streak(VX(-0.42 + o, 7), VY(1.3, 7), VZ(-0.42 + o, 7), VX(0.42 + o, 7), VY(-1.3, 7), VZ(0.42 + o, 7), 0.012, 0.1, '#cfeeff');
    }
    shake(0.3);
  }
  // ---- 2.8: a comet of it, that strikes against nothing, and turns.
  if (t >= F0 && t < G0) {
    /** Where it is, whenever: it whips round each of its turns, and there's never a corner. */
    const at = (when: number): [number, number, number] => {
      const w = Math.max(F0, Math.min(G0, when));
      let i = 0;
      while (i < TURNS.length - 2 && w >= TURNS[i + 1][3]) i++;
      const [p, a, b, q] = [TURNS[Math.max(0, i - 1)], TURNS[i], TURNS[i + 1], TURNS[Math.min(TURNS.length - 1, i + 2)]];
      const gap = b[3] - a[3];
      const k = (w - a[3]) / gap;
      const [k2, k3] = [k * k, k * k * k];
      const way = (j: 0 | 1 | 2) => {
        const m = ((b[j] - p[j]) / (b[3] - p[3] || 1)) * gap * 0.8;
        const m2 = ((q[j] - a[j]) / (q[3] - a[3] || 1)) * gap * 0.8;
        return (2 * k3 - 3 * k2 + 1) * a[j] + (k3 - 2 * k2 + k) * m + (3 * k2 - 2 * k3) * b[j] + (k3 - k2) * m2;
      };
      const [u, v, d] = [way(0), way(1), Math.max(1.6, way(2))];
      return [VX(u, d), VY(v, d), VZ(u, d)];
    };
    /** The way it's just come, from where it is now and back `long` seconds. */
    const back = (long: number, step: number) => {
      const pts: number[] = [];
      for (let w = t; w > Math.max(F0, t - long); w -= step) pts.push(...at(w));
      if (t - long < F0) pts.push(...at(F0));
      return pts;
    };
    const [hx, hy, hz] = at(t);
    if (t > F0 + 0.03) {
      vein(back(0.62, 0.05), 0.34, VOLT, { seed: Math.floor(t * 12), end: 0.12, rough: 0.09, forks: 0.4 });
      vein(back(0.5, 0.045), 0.14, VOLT_PALE, { seed: 500 + Math.floor(t * 24), end: 0.1, rough: 0.26, forks: 0.15 });
      vein(back(0.1, 0.02), 1.15, VOLT_PALE, { seed: Math.floor(t * 30), end: 0.1, rough: 0.05, forks: 0 });
    }
    if (tick(30)) {
      card({ tile: 'flare', x: hx, y: hy, z: hz, size: 2.6, life: 0.06, color: VOLT_PALE, hot: 1, rot: rnd(n, 52) * TAU });
      card({ tile: 'arcs', x: hx, y: hy, z: hz, size: 2.8, life: 0.08, color: VOLT, hot: 0.9, rot: rnd(n, 53) * TAU });
    }
    for (let i = 1; i < TURNS.length - 1; i++) {
      if (!on(TURNS[i][3])) continue;
      const [x0, y0, z0] = at(TURNS[i][3] - 0.05);
      // (Splinters of light thrown on the way it was going.)
      const lx = hx - x0;
      const ly = hy - y0;
      const lz = hz - z0;
      const len = Math.hypot(lx, ly, lz) || 1;
      for (let j = 0; j < 11; j++) {
        const a = (j / 10 - 0.5) * 2.2 + (rnd(i * 11 + j, 56) - 0.5) * 0.25;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        // (Fanned in the plane of the picture.)
        const along = (-(lx * qx + lz * qz) / len) * ca - (ly / len) * sa;
        const rise = (-(lx * qx + lz * qz) / len) * sa + (ly / len) * ca;
        const near = 0.25 + rnd(i * 11 + j, 57) * 0.3;
        const far = near + 0.9 + rnd(i * 11 + j, 58) * 2.4;
        streak(hx - qx * along * near, hy + rise * near, hz - qz * along * near, hx - qx * along * far, hy + rise * far, hz - qz * along * far, 0.055, 0.16, '#ffffff');
      }
      card({ tile: 'spikes', x: hx, y: hy, z: hz, size: 2.2, grow: 1.7, life: 0.14, color: '#ffffff', hot: 1, rot: rnd(i, 59) * TAU });
      card({ tile: 'flare', x: hx, y: hy, z: hz, size: 3.4, life: 0.12, color: VOLT_PALE, hot: 1 });
      sparks(hx, hy, hz, 10, 9, { life: 0.35, size: 0.13, color: '#ffffff', fadeTo: VOLT, drag: 3 });
      shake(0.35);
      sound(i % 2 ? 'hit_spell' : 'hit', ox, oz, 110, 0.9);
      if (i % 3 === 0) sound('cast_lightning', ox, oz, 110, 0.7);
      if (f0) chip(f0, 0.015);
    }
  }
  if (on(G0)) {
    frame(0.05, '#ffffff');
    flash(0.5);
    sound('thunder', ox, oz, 130, 0.8);
    sound('charge', ox, oz, 130, 1);
  }
  // ---- 4.45: what it left, and him in the middle of it; and the other hand.
  if (t >= G0 && t < I0) {
    WEB.forEach((way, i) => {
      const pts = way.flatMap(([u, v, d], j) => {
        const [a, b] = [u + 0.02 * Math.sin(t * 1.7 + j * 2.1 + i), v + 0.03 * Math.sin(t * 2.1 + j * 1.3)];
        return [VX(a, d), VY(b, d), VZ(a, d)];
      });
      // (It holds its shape, near enough, and brightens and dims along with itself; and what runs on it jumps about.)
      const lit = 0.75 + 0.25 * Math.sin(t * 31 + i * 2) * Math.sin(t * 13);
      vein(pts, 0.26, VOLT, { seed: 20 + i + 10 * Math.floor(t * 5), rough: 0.08, forks: 0.6, fade: lit });
      vein(pts, 0.1, VOLT_PALE, { seed: 90 + i + 10 * Math.floor(t * 18), rough: 0.2, forks: 0.25, fade: 0.9 });
    });
    if (f0 && tick(15)) {
      const y = f0.y + 1.1 * size;
      for (let i = 0; i < 5; i++) {
        const a = rnd(n + i, 60) * TAU;
        const b = a + 1.6 + rnd(n + i, 61);
        // (On the side of him that's seen: through the middle of him, all that shows is the ends.)
        const [x, z] = [lerp(f0.x + qx * 0.5 * size, VX(0, 0), 0.08), lerp(f0.z + qz * 0.5 * size, VZ(0, 0), 0.08)];
        bolt(x - qx * Math.cos(a) * 0.75, y + Math.sin(a) * 0.95, z - qz * Math.cos(a) * 0.75, x - qx * Math.cos(b) * 0.75, y + Math.sin(b) * 0.95, z - qz * Math.cos(b) * 0.75, 0.035, 0.1, VOLT_PALE);
      }
      light(f0.x, y, f0.z, 1.6, 4, 0.1, VOLT);
    }
    const g = grip();
    const full = seg(5.3, 5.9);
    held(g.x, g.y, g.z, 0.62 + 0.2 * full + 0.06 * Math.sin(t * 40), 5);
    if (tick(12)) threads(g.x, g.y, g.z, 0.9 + 0.5 * full, 3, 0.02, TEAL, 64);
    // (At its height it reaches right out of the picture.)
    if (t > 5.45 && t < H0 + 0.1 && tick(9)) for (let i = 0; i < 4; i++) {
      const a = rnd(n + i * 3, 70) * TAU;
      const r = 3 + rnd(n + i, 71) * 2;
      bolt(g.x, g.y, g.z, g.x - qx * Math.cos(a) * r, g.y + Math.sin(a) * r * 0.7, g.z - qz * Math.cos(a) * r, 0.035 + 0.05 * rnd(n + i, 72), 0.13, TEAL);
    }
  }
  if (on(5.45)) sound('cast_lightning', ox, oz, 130, 1);
  if (on(H0)) {
    sound('dive', ox, oz, 130, 1);
    flash(0.2);
  }
  if (t > H0 && t < H0 + 0.12) lines(0.5);
  // ---- 6.5: from far off: the path of it, hung over the dark land; 6.95: and one bolt down through the middle.
  const going = seg(J0, K0);
  if (t >= I0 && t < K0) {
    // (Nothing behind it but the dark, whatever stands there.)
    prop(27, 'murk', PX(9), g0 + 6, PZ(9), 1, 1, '#4a5068');
    // (Later it drifts, all of a piece, and goes out from the top of it down.)
    const pts = HANGING.flatMap(([a, h], i) => {
      const e = -a * (1 + going * 0.25) + 0.3 * Math.sin(t * 1.3 + i * 1.7) * going;
      return [PX(0, e), g0 + h + going * 1.2 * Math.sin(i * 2.2), PZ(0, e)];
    });
    const fade = 1 - easeIn(seg(J0 - 0.1, J0 + 0.75));
    if (fade > 0.02) {
      const flick = t > J0 && rnd(n, 33) < 0.35 ? 0.35 : 1;
      vein(pts, 0.75, VOLT, { seed: 40 + Math.floor(t * 7), rough: 0.1, forks: 0.75, fade: fade * flick, end: 0.55 * fade });
      vein(pts, 0.3, VOLT_PALE, { seed: 140 + Math.floor(t * 20), rough: 0.22, forks: 0.3, fade: fade * flick, end: 0.5 * fade });
    }
  }
  const strike = t >= I1 && t < K0;
  if (on(I1)) {
    frame(0.07, '#e8fbff');
    flash(0.9);
    punch(0.8);
    shake(1.4);
    crater(ox, oz, 2);
    each((v, i) => {
      chip(v, 0.22);
      if (i === 0) hitFx(ox, g0 + 0.5, oz, 2.6, VOLT_PALE);
    });
    shock(ox, oz, 22, 0.7, 0, VOLT_PALE);
    sound('thunder', ox, oz, 170, 1);
    sound('explosion', ox, oz, 170, 1);
  }
  if (strike) {
    const thin = 1 - easeIn(seg(J0 + 0.2, K0));
    const full = 1 - seg(I1, I1 + 0.18);
    const foot = ground(ox, oz) - 0.2;
    wire(8, ox, g0 + 34, oz, ox, foot, oz, 0.9 * thin + 1.6 * full + 0.06, Math.min(1, thin + 0.25), 0.85 * thin, 0.35);
    if (thin > 0.15) for (let i = 0; i < 2; i++) wire(9 + i, PX(0, i - 0.5), g0 + 34, PZ(0, i - 0.5), ox, foot, oz, 0.8 * thin, thin, 0, 0.95);
    if (tick(15) && t < J0 + 0.5) for (let i = 0; i < 3; i++) {
      const y = g0 + 4 + i * 8;
      bolt(PX(0, (rnd(n + i, 80) - 0.5) * 1.6), y + 8, PZ(0, (rnd(n + i, 80) - 0.5) * 1.6), PX(0, (rnd(n + i, 81) - 0.5) * 1.6), y - 3, PZ(0, (rnd(n + i, 81) - 0.5) * 1.6), 0.07, 0.1, VOLT_PALE);
    }
    light(PX(-1), g0 + 3, PZ(-1), 7 * thin, 22, 0.08, VOLT);
    if (tick(15) && t < J0 + 0.3) card({ tile: 'flare', x: ox, y: g0 + 0.8, z: oz, size: 7 * thin, life: 0.09, color: VOLT_PALE, hot: 1 });
  }
  // ---- 7.5: the dust comes rolling out, teal where the light's behind it; and motes come down off the lines.
  if (t > I1 + 0.2 && t < K0) beats(I1 + 0.2, K0 - 0.2, 42, (i) => {
    const a = rnd(i, 82) * TAU;
    const r = 1 + rnd(i, 83) * 4 + 3 * seg(I1, K0);
    const x = ox + Math.sin(a) * r;
    const z = oz + Math.cos(a) * r;
    card({ tile: 'puff', smoke: true, x, y: ground(x, z) + 0.6 + rnd(i, 84) * 1.4, z, size: 4.5, grow: 2, life: 1.5, color: i % 4 ? DUST : '#9fdcd8', alpha: 1, vx: Math.sin(a) * 4, vy: 0.7, vz: Math.cos(a) * 4, spin: (rnd(i, 85) - 0.5) * 0.6 });
  });
  // (And the front of it, right across the picture, coming on toward the lens.)
  if (t > J0 - 0.25 && t < K0) beats(J0 - 0.25, K0 - 0.15, 34, (i) => {
    const e = (rnd(i, 95) - 0.5) * 17;
    const d = -1 - rnd(i, 96) * 5;
    const x = PX(d, e);
    const z = PZ(d, e);
    for (let j = 0; j < 2; j++) card({ tile: 'puff', smoke: true, x, y: ground(x, z) + 0.4 + rnd(i, 97) * 1.5, z, size: 5.5 + rnd(i, 98) * 2, grow: 1.5, life: 1.3, rot: rnd(i + j * 50, 99) * TAU, color: (i + j) % 5 ? DUST : '#9fdcd8', alpha: 1, vx: -sx * 1.5, vy: 0.5, vz: -cz * 1.5, spin: (rnd(i, 85) - 0.5) * 0.4 });
  });
  if (t > J0 && t < K0) beats(J0, K0, 40, (i) => {
    const e = (rnd(i, 86) - 0.5) * 20;
    sparks(PX(rnd(i, 87) * 3 - 1.5, e), g0 + 6 + rnd(i, 88) * 9, PZ(rnd(i, 87) * 3 - 1.5, e), 4, 1.5, { life: 0.8, size: 0.13, color: '#dff4ff', fadeTo: VOLT, gravity: 1.5, drag: 1 });
  });
  // ---- 8.85: daylight. They spring back out of it, over, and land.
  if (on(K0)) {
    flash(0.3);
    shake(0.9);
    sound('explosion', ox, oz, 130, 0.8);
    sound('dive', px, pz, 90, 0.8);
    each((v) => chip(v, 0.08));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      card({ tile: 'puff', smoke: true, x: ox + Math.sin(a), y: g0 + 0.8 + (i % 3) * 0.9, z: oz + Math.cos(a), size: 2.8, grow: 1.6, life: 1.5, delay: i * 0.02, color: '#4c4854', alpha: 1, vx: Math.sin(a) * 0.9, vy: 1.5, vz: Math.cos(a) * 0.9, spin: 0.4 });
    }
    sparks(ox, g0 + 0.4, oz, 30, 9, { life: 1, size: 0.24, color: '#c99a62', fadeTo: '#5a4430', gravity: 14, drag: 0.5 });
  }
  if (t > K0 && t < K0 + 0.4) prop(26, 'dome', ox, g0, oz, 1 + 6 * easeOut(seg(K0, K0 + 0.4)), 0.55 * (1 - seg(K0 + 0.12, K0 + 0.4)), '#e8eef8');
  if (t > K0) {
    // (The ground stood up round him in slabs, that settle.)
    const h = 1 - 0.45 * sm(seg(K1, DUR));
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * TAU + rnd(i, 91) * 0.3;
      const r = 1.5 + rnd(i, 92) * 0.6;
      const x = ox + Math.sin(a) * r;
      const z = oz + Math.cos(a) * r;
      propTo(8 + i, 'crag', x, ground(x, z) - 0.25, z, x + Math.sin(a), 0, z + Math.cos(a), 0.65 + rnd(i, 93) * 0.5, 1, '#a87846').h = (0.9 + rnd(i, 94) * 0.8) * h;
    }
  }
  if (on(K1)) {
    sound('slam', px, pz, 70, 0.6);
    shake(0.25);
    for (let i = 0; i < 4; i++) card({ tile: 'puff', smoke: true, x: px, y: ground(px, pz) + 0.15, z: pz, size: 0.8, grow: 2, life: 0.6, delay: i * 0.06, color: '#b5a58c', alpha: 0.5, vx: (i % 2 ? 1 : -1) * qx, vz: (i % 2 ? 1 : -1) * qz });
  }
  if (on(DUR - 0.8)) each((v) => finish(v, 0.4));
  if (on(DUR - 0.05)) each((v) => fling(v, PX(-1), PZ(-1), 0.5, 0.5));

  // ---- The shots.
  if (t < C0) {
    // Low, well back behind them; in after them, and tipping, as it goes white.
    const k = easeIn(seg(0, B0));
    const b = t < B0 ? lerp(-9.6, -5.4, k) : lerp(-4.6, -4.1, seg(B0, C0));
    const ex = PX(b, -0.8);
    const ez = PZ(b, -0.8);
    camAt(ex, Math.max(ground(ex, ez) + 0.5, g0 + 1.1), ez, PX(-0.4, 0.1), g0 + 1.25, PZ(-0.4, 0.1), 4, t < B0 ? 0 : 0.07);
    key(1.6, '#d8f2ff', 9);
  } else if (t < E0) {
    // Dark; from the side, close: him from the neck to the hip, and them coming in low.
    const k = sm(seg(C0, D0));
    const b = seg(D0, E0);
    const back = t < D0 ? lerp(2.0, 1.75, k) : lerp(2.15, 1.95, b);
    camAt(PX(t < D0 ? -0.95 : -0.6, back), sky + 0.8, PZ(t < D0 ? -0.95 : -0.6, back), PX(t < D0 ? -0.95 : -0.45, 0), sky + (t < D0 ? 1.0 : 1.08) * size, PZ(t < D0 ? -0.95 : -0.45, 0), 6, 0.04);
    key(t < D0 ? 1.8 : 1.2, '#b8ccff', 6);
  } else if (t < I0) {
    // Nowhere: the lens held still while it goes about; after them, a little, when they're hurled.
    const k = t < H0 ? 0 : easeIn(seg(H0, I0));
    camAt(VX(0.12 * k, 0.01 + 2 * k), VY(0, 0) + 0.2 * k, VZ(0.12 * k, 0.01 + 2 * k), VX(0.12 * k, 10), sky, VZ(0.12 * k, 10), 0, 0);
    if (t >= G0) light(VX(-0.15, 2.4), sky + 1.8, VZ(-0.15, 2.4), 2.6, 6, 0.08, '#dcecff');
  } else if (t < J0) {
    const k = seg(I0, J0);
    const ex = PX(-17 + 1.2 * k, 0.8);
    const ez = PZ(-17 + 1.2 * k, 0.8);
    camAt(ex, Math.max(ground(ex, ez) + 1.4, g0 + 1.8), ez, PX(0, 0.5), g0 + 6.6, PZ(0, 0.5), 6, 0.03);
  } else if (t < K0) {
    const k = seg(J0, K0);
    const ex = PX(-13.5 + k, 0.8);
    const ez = PZ(-13.5 + k, 0.8);
    camAt(ex, Math.max(ground(ex, ez) + 1.4, g0 + 1.8), ez, PX(0, 0.4), g0 + 4.6, PZ(0, 0.4), 4, 0.05);
  } else {
    // Out in front of it, behind where they come down.
    const k = sm(seg(K0 + 0.3, K1 + 0.5));
    const ex = PX(lerp(-8.2, -9.6, k), lerp(-0.4, -0.2, k));
    const ez = PZ(lerp(-8.2, -9.6, k), lerp(-0.4, -0.2, k));
    camAt(ex, Math.max(ground(ex, ez) + 0.9, g0 + lerp(1.6, 2.6, k)), ez, PX(-1.5, lerp(0.2, 0.1, k)), g0 + lerp(1.9, 1.0, k), PZ(-1.5, lerp(0.2, 0.1, k)), 4, 0);
  }
}

defineMove('thunderfang', 'Twin Thunderfangs', thunderfang, DUR, 20, 11);
setBlast('thunderfang', 22);
