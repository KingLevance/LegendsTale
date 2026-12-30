/* Choir of Blades: light's great spell. A storm, and one hole in it, and somebody hanging there with a finger up. A ring of
   light opens over their head; then every ring there is, and a sword of glass comes down out of each and waits to be told.
   They're told. They walk in from the edge of the world until there's a ring of them round everybody's feet; and the ones that
   are stood there go up again as gold dust, and come down as one.

   (When and where each of them is, is in bladeway.ts; what they look like, in props37.ts.) */
import { CB, FALLEN, GREAT, pointAt, STRIKES } from './bladeway';
import { act, actOn, apart, aside, bareHands, camAt, card, chip, crater, dark, each, easeIn, easeOut, fell, finish, flash, fling, frame, grip, ground, hold, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, seg, shake, showAll, slow, sm, sound, sparks, st, stand, vx, vz } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { CRANED, FLAT, stage, THROWN, WARY } from './moves8';
import { type Beat, flow, type Stance } from './stance';

const TAU = Math.PI * 2;
const GOLD = '#ffc65a';
const PALE = '#fff1cf';
const STORM = '#10161f';
const DUSK = '#2a1a08';

/** How high they hang. */
const HIGH = 30;

const EASY: Partial<Stance> = { drop: 0.05, r: [-0.42, -0.84, 0.1], l: [0.4, -0.86, 0.08], rf: [-0.28, 0, 0.08], lf: [0.28, 0, -0.08], nod: 0.1 };
const LOOKS: Partial<Stance> = { ...EASY, lean: -0.12, nod: -0.5 };
/** In the air, by nothing at all: toes down, one knee a little up. */
const HANGS = { hang: 1, rf: [-0.14, -0.96, 0.02] as [number, number, number], lf: [0.16, -0.8, 0.26] as [number, number, number] };
const RISING: Partial<Stance> = { ...HANGS, lean: -0.1, r: [-0.6, -0.72, -0.05], l: [0.6, -0.72, -0.05], nod: -0.35 };
/** A conductor's hands: one finger up; both of them, held out to all of it; hush; and down. */
const FINGER: Partial<Stance> = { ...HANGS, lean: -0.04, tip: 0.1, r: [-0.62, 0.8, 0.12], l: [0.5, -0.8, 0.02], nod: -0.28 };
const OPENED: Partial<Stance> = { ...HANGS, lean: -0.14, r: [-0.86, 0.46, 0.2], l: [0.86, 0.46, 0.2], rp: 0.4, lp: 0.4, nod: -0.25 };
const HELD: Partial<Stance> = { ...HANGS, lean: -0.05, r: [-0.7, 0.66, 0.26], l: [0.7, 0.66, 0.26], rp: 0.5, lp: 0.5, nod: -0.12 };
const HUSHED: Partial<Stance> = { ...HANGS, lean: 0.05, twist: 0.12, r: [0.34, 0.12, 0.62], l: [0.72, -0.35, 0.3], nod: 0.06 };
const GATHERS: Partial<Stance> = { ...HANGS, lean: -0.2, r: [-0.5, 0.86, 0.02], l: [0.5, 0.86, 0.02], nod: -0.2 };
const BROUGHT: Partial<Stance> = { ...HANGS, lean: 0.42, r: [-0.42, -0.62, 0.62], l: [0.42, -0.62, 0.62], rf: [-0.18, -0.86, -0.4], lf: [0.18, -0.92, -0.2], nod: -0.1 };
/** The last of them's called with one hand, and it's the left. */
const CALLS: Partial<Stance> = { ...HANGS, lean: -0.12, twist: -0.25, r: [-0.62, -0.62, 0.1], l: [0.3, 0.94, 0.12], nod: -0.45 };
const SENT: Partial<Stance> = { ...HANGS, lean: 0.36, twist: 0.4, r: [-0.72, -0.4, -0.3], l: [0.02, -0.38, 0.9], nod: 0.05 };
const LANDED: Partial<Stance> = { drop: 0.5, lean: 0.3, r: [-0.62, -0.62, 0.05], l: [0.5, -0.6, 0.4], rf: [-0.4, 0, -0.35], lf: [0.36, 0, 0.3], nod: 0.1 };
const STANDS: Partial<Stance> = { drop: 0.04, r: [-0.4, -0.86, 0.08], l: [0.4, -0.86, 0.06], rf: [-0.28, 0, 0.1], lf: [0.28, 0, -0.08], nod: 0.06 };
/** What a conductor does so that everybody stops: a hand out, and it's closed. */
const CLOSES: Partial<Stance> = { drop: 0.04, twist: -0.1, r: [-0.4, -0.86, 0.06], l: [0.72, 0.1, 0.62], rf: [-0.28, 0, 0.1], lf: [0.28, 0, -0.08], nod: 0.02 };
const CLOSED: Partial<Stance> = { ...CLOSES, l: [0.6, -0.12, 0.55], nod: 0.24 };
/** Backed in among each other, with nowhere left to put a foot. */
const PENNED: Partial<Stance> = { drop: 0.22, lean: -0.12, r: [-0.5, -0.1, 0.55], l: [0.5, 0.02, 0.5], rf: [-0.24, 0, 0.12], lf: [0.24, 0, -0.16], nod: -0.2 };

/** The way out from the middle nearest to `a` that looks in between two of a ring of them, and not into the back of one. */
function gap(ring: number, a: number) {
  let best = a;
  let room = 0;
  for (let j = -8; j <= 8; j++) {
    const b = a + 0.05 * j;
    let near = 1;
    for (const f of FALLEN) if (f.ring === ring) near = Math.min(near, 1 - Math.cos(Math.atan2(f.x, f.z) - b));
    if (near <= room + 1e-4) continue;
    best = b;
    room = near;
  }
  return best;
}

function bladechoir() {
  const { c, t, sx, cz, PX, PZ, g0, eye, from, tick } = stage();
  const S = CB;
  c.color = GOLD;
  c.core = PALE;
  bareHands();
  if (t < S.end - 0.06) apart();
  const mine1 = (t < S.star + 1.4 && t > S.hole) || (t > S.hush && t < S.dive) || t > S.land + 0.1;
  if (mine1) aside();
  else showAll();
  slow(t < S.blow ? 0.03 : lerp(0.2, 0.7, seg(S.blow + 0.3, S.land)));
  if (on(0)) act('Idle', S.end, true);

  // ---- The light: a storm; gold; and day.
  const gilt = sm(seg(S.first + 0.3, S.gilt)) * (1 - 0.35 * sm(seg(S.still, S.land)));
  const day = seg(S.off + 0.45, S.end - 0.06);
  const dim = lerp(0.8, 0.56, gilt) * sm(seg(0.1, 1.2)) * (1 - sm(day));
  dark(dim, gilt > 0.5 ? DUSK : STORM);

  // ---- Whoever's conducting.
  // (And when they come down it's far enough off to be seen with it; and from right up there, in at the top of the picture.)
  const AT = t < S.blow + 0.6 ? from : Math.min(from, -9);
  const lift = t < S.blow + 0.6 ? HIGH * (0.03 * easeOut(seg(S.lift, S.hole)) + 0.97 * sm(seg(S.hole - 0.2, S.hole + 1.2))) : HIGH * (1 - seg(S.blow + 0.45, S.land) ** 1.6);
  const turned = t >= S.blow + 0.6;
  stand(PX(AT), PZ(AT), c.yaw + (turned ? Math.PI : 0), Math.max(0, lift + (t > S.hole && t < S.blow ? 0.12 * Math.sin(t * 1.7) : 0)));
  const p = st.p;
  const py = p.y + c.lift;
  const mine: Beat[] = [
    [0, EASY], [0.35, EASY], [0.8, LOOKS], [S.lift, LOOKS], [S.hole, RISING], [S.star - 0.1, RISING], [S.star + 0.45, FINGER], [S.first + 0.5, FINGER], [S.all, OPENED], [S.hang, OPENED], [S.hang + 0.5, HELD],
    [S.hush, HELD], [S.hush + 0.35, HUSHED], [S.drop - 0.4, HUSHED], [S.drop - 0.12, GATHERS], [S.drop + 0.08, BROUGHT], [S.rise, BROUGHT], [S.rise + 0.35, CALLS], [S.ride, CALLS], [S.ride + 0.25, SENT],
    [S.blow + 0.6, HANGS, 'cut'], [S.land, HANGS], [S.land + 0.08, LANDED], [S.land + 0.3, LANDED], [S.land + 0.65, STANDS], [S.off - 0.35, CLOSES], [S.off - 0.06, CLOSES], [S.off + 0.05, CLOSED], [S.off + 0.8, CLOSED], [S.end, STANDS],
  ];
  pose(flow(t, mine));

  // ---- The sky, and the hole in it. It's a place in the cloud, and as far off as that is: so it's told as a direction, the
  // same from wherever it's looked at, and goes by with the cloud as the picture turns. (Told as a place over their heads, it
  // slid about in front of the cloud with the camera.) First at their back, high up, for when they're seen from in front; it
  // shuts, and goes over to the other side, while there's nobody looking; and opens there, gold, over all of them. Last of
  // all it's behind the sword.
  const over = sm(seg(S.first, S.gilt));
  const crosses = Math.PI * sm(seg(S.first + 0.28, S.first + 0.78));
  const steep = lerp(0.74, 0.62, crosses / Math.PI);
  // (On ahead, across, and up: over the top of everything, going from the one to the other.)
  const [ha, hs, hu] = t < S.rise ? [-Math.cos(steep) * Math.cos(crosses), 0, Math.sin(steep) + Math.sin(crosses)] : t < S.blow ? [79, -13, 78] : [46, 16, 32];
  const sky = propTo(0, 'choirsky', p.x, g0 + HIGH - 13, p.z, p.x + PX(ha, hs) - PX(0), g0 + HIGH - 13 + hu, p.z + PZ(ha, hs) - PZ(0), 1, sm(seg(0.05, 1.1)) * (1 - sm(seg(S.end - 0.55, S.end - 0.03))));
  const open = easeOut(seg(0.9, S.hole + 0.7)) * (1 - seg(S.first + 0.22, S.first + 0.45)) + easeOut(seg(S.first + 0.75, S.gilt + 0.2));
  sky.h = open * (t < S.rise ? lerp(0.27, 0.22, over) : 0.16);
  sky.k = gilt;
  sky.m = t >= S.star && t < S.dive ? 1 : 0;
  [sky.nx, sky.nz, sky.ny] = [sx, cz, day];

  // ---- One finger up, and a light at the end of it.
  if (on(0.2)) sound('rumble', p.x, p.z, 120, 0.8);
  if (on(S.lift)) {
    sound('cast_whoosh', p.x, p.z, 80, 0.6);
    card({ tile: 'puffRing', x: p.x, y: p.y + 0.1, z: p.z, size: 1.2, grow: 4, life: 0.7, face: 'ground', color: PALE, hot: 0.2 });
  }
  const spark = easeOut(seg(S.star + 0.3, S.star + 0.55)) * (1 - 0.6 * seg(S.star + 0.7, S.first)) * (1 - seg(S.first, S.first + 0.3));
  if (spark > 0.01) {
    const h = grip();
    const y = h.y + 0.2;
    card({ tile: 'glint', x: h.x, y, z: h.z, size: 2.5 * spark * (1 + 0.08 * Math.sin(t * 21)), life: 0.05, face: 'camera', color: PALE, hot: 1 });
    light(h.x, y, h.z, 3 * spark, 5, 0.08, PALE);
  }
  if (on(S.star + 0.35)) {
    const h = grip();
    sound('shimmer', p.x, p.z, 80, 1);
    card({ tile: 'ring', x: h.x, y: h.y + 0.12, z: h.z, size: 0.4, grow: 5, life: 0.5, face: 'camera', color: PALE, hot: 1 });
  }

  // ---- Every ring there is. (From in front of whoever's conducting, they're all behind them.)
  const front = t >= S.hush && t < S.dive;
  if (t > S.first && t < S.dive + 0.05) {
    const o = prop(1, 'choir', PX(from), g0 + HIGH - 1, PZ(from), 1, 1, GOLD);
    [o.nx, o.nz] = front ? [-sx, -cz] : [sx, cz];
    o.h = 0.12 * seg(S.first, S.all) + 0.88 * easeIn(seg(S.all, S.gilt + 0.1)) ** 0.8;
    o.k = seg(S.out + 0.4, S.hang + 1.0);
    o.m = Math.max(0, t - S.drop - 0.05);
    o.ny = gilt;
  }
  if (on(S.first) || on(S.first + 0.35) || on(S.first + 0.65)) sound('bell', p.x, p.z, 120, 0.7);
  if (on(S.all)) {
    sound('cast_light', p.x, p.z, 120, 1);
    shake(0.35);
  }

  // ---- One of them, close to: it opens like an eye, and a sword's let down out of it.
  const N = { x: PX(from + 13), y: g0 + HIGH + 4.2, z: PZ(from + 13) };
  const LONG = 8.6;
  if (t >= S.near && t < S.hang) {
    const r = prop(2, 'songring', N.x, N.y, N.z, 4.1, 1, GOLD);
    r.h = 0.02 + 0.98 * sm(seg(S.near + 0.1, S.out + 0.35));
    [r.nx, r.ny, r.nz] = [0.05 * sx, 1, 0.05 * cz];
    const out = easeOut(seg(S.out, S.hang - 0.15)) ** 1.15;
    const b = propTo(3, 'glassblade', N.x, N.y - LONG * out, N.z, N.x, N.y - LONG * out + LONG, N.z, 1.25, 1, GOLD);
    b.h = out;
    b.m = 0.35 * (1 - out);
    const a = c.yaw + 0.75;
    [b.nx, b.ny, b.nz] = [-Math.sin(a), 0, -Math.cos(a)];
    if (t > S.out && tick(30)) {
      for (let i = 0; i < 2; i++) {
        const q = rnd(Math.floor(t * 30), i) * TAU;
        sparks(N.x + Math.cos(q) * 0.5, N.y - 0.1, N.z + Math.sin(q) * 0.5, 2, 1.4, { life: 0.9, size: 0.16, color: PALE, fadeTo: GOLD, gravity: 7, drag: 0.5 });
      }
    }
    light(N.x, N.y - 1.5, N.z, 5, 16, 0.08, GOLD);
  }
  if (on(S.near + 0.1)) sound('bell', p.x, p.z, 120, 1);
  if (on(S.out)) sound('shimmer', p.x, p.z, 120, 1);

  // ---- Let go.
  if (on(S.drop)) {
    sound('finisher', p.x, p.z, 120, 0.8);
    sound('cast_whoosh', p.x, p.z, 120, 1);
    frame(0.05, PALE);
    punch(0.9);
    shake(0.9);
    lines(0.8);
  }
  if (t >= S.dive - 0.02 && t < S.rain + 0.1) {
    const o = propTo(4, 'bladestream', PX(from - 26), g0 + 96, PZ(from - 26), PX(0), g0 + 0.5, PZ(0), 34, 1, GOLD);
    o.k = 5;
    o.h = 1.05 * (t - S.dive) + 0.3;
    [o.nx, o.nz] = [cz, -sx];
  }

  // ---- And they walk in.
  const since = t - S.rain;
  const up = t - S.rise;
  if (since > -0.75 && up < 1.4) {
    const o = prop(5, 'bladerain', PX(0), g0, PZ(0), 1, 1, GOLD);
    [o.nx, o.ny, o.nz] = [-sx * 0.36, 1, -cz * 0.36];
    o.h = since;
    o.k = up;
    // (Rung, once, by the last of them; and lit from inside before they go.)
    o.m = 0.75 * Math.exp(-3 * Math.max(0, t - S.last)) * seg(S.last, S.last + 0.05) + sm(seg(S.rise - 0.3, S.rise + 0.2));
  }
  if (since > 0 && since < STRIKES[STRIKES.length - 1] + 0.1) {
    for (let i = 0; i < FALLEN.length; i++) {
      const f = FALLEN[i];
      if (!on(S.rain + f.at)) continue;
      const [x, z] = [PX(0) + f.x, PZ(0) + f.z];
      const y = ground(x, z);
      if (f.ring < 5) {
        card({ tile: 'glint', x, y: y + 0.4, z, size: 2.6, grow: 1.4, life: 0.16, face: 'camera', color: PALE, hot: 1 });
        card({ tile: 'puffRing', x, y: y + 0.1, z, size: 0.8, grow: 3.4, life: 0.45, face: 'ground', color: GOLD, hot: 0.4, alpha: 0.7 });
        sparks(x, y + 0.2, z, 5, 5, { life: 0.5, size: 0.2, color: PALE, fadeTo: '#b8792a', gravity: 14, drag: 1 });
      }
      if (i % 3 === 0) sound(i % 2 ? 'hit_heavy' : 'bell', x, z, 70, 0.35);
    }
    shake(0.16 + 0.2 * seg(0, 2.4) + 0.25 * seg(S.rain, S.last));
  }

  // ---- They go up, the outermost first, and are one.
  const P1 = (k: number) => {
    const o = pointAt(k);
    return { x: PX(o.d, o.e), y: g0 + o.y, z: PZ(o.d, o.e) };
  };
  const [ax, ay, az] = [sx * GREAT.along + cz * GREAT.side, GREAT.up, cz * GREAT.along - sx * GREAT.side];
  if (on(S.rise)) {
    sound('cast_light', c.ax, c.az, 120, 1);
    sound('charge', c.ax, c.az, 120, 0.8);
  }
  const top = P1(0);
  if (up > 0 && t < S.ride + 0.1) {
    const o = propTo(6, 'golddust', PX(0), g0, PZ(0), top.x, top.y, top.z, GREAT.long, 1, GOLD);
    o.h = up;
    [o.nx, o.ny, o.nz] = [ax, ay, az];
  }
  const down = easeIn(seg(S.ride, S.blow));
  const off = Math.max(0, t - S.off);
  if (t > S.rise + 0.7) {
    const k = t < S.blow ? down : 1;
    const q = P1(k);
    const b = propTo(3, 'glassblade', q.x, q.y, q.z, q.x + ax * GREAT.long, q.y + ay * GREAT.long, q.z + az * GREAT.long, 1.25, 1, GOLD);
    b.h = sm(seg(S.rise + 0.7, S.made));
    b.k = seg(S.off + 0.05, S.off + 1.3);
    b.m = t < S.blow ? 0.25 + 0.5 * Math.exp(-5 * Math.max(0, t - S.made)) * seg(S.made - 0.1, S.made) : 0.15 + 0.85 * Math.exp(-2.6 * (t - S.blow)) + 0.5 * seg(S.off - 0.2, S.off + 0.1);
    // (Its flat to the side it's looked at from.)
    [b.nx, b.ny, b.nz] = [-sx, 0, -cz];
    if (t > S.blow && off <= 0) {
      const y = ground(PX(0.6), PZ(0.6));
      light(PX(0), y + 1.6, PZ(0), 9, 16, 0.08, GOLD);
      if (tick(20)) sparks(PX(0.6), y + 0.3, PZ(0.6), 2, 2.4, { life: 1.1, size: 0.2, color: PALE, fadeTo: GOLD, gravity: -2, drag: 1 });
    }
  }
  if (on(S.made)) {
    sound('bell', p.x, p.z, 120, 1);
    punch(0.5);
    shake(0.5);
    const q = P1(0);
    card({ tile: 'glint', x: q.x, y: q.y, z: q.z, size: 9, grow: 1.5, life: 0.35, face: 'camera', color: PALE, hot: 1 });
  }
  if (on(S.ride)) {
    sound('dive', p.x, p.z, 120, 1);
    lines(0.9);
  }
  if (t > S.ride + 0.2 && t < S.blow) lines(0.3 + 0.4 * down);

  // ---- The blow.
  if (on(S.blow)) {
    frame(0.05, '#ffffff');
    impact(0.16);
    flash(0.55);
    shake(2);
    punch(1.4);
    lines(1);
    sound('explosion', c.ax, c.az, 140, 1);
    sound('finisher', c.ax, c.az, 140, 1);
    crater(c.ax, c.az, 5);
    shock(c.ax, c.az, 40, 0.8, 0, PALE);
    shock(c.ax, c.az, 26, 0.9, 0.08, GOLD);
    sparks(c.ax, g0 + 0.8, c.az, 80, 20, { life: 1.2, size: 0.3, color: PALE, fadeTo: '#c8812a', gravity: 9, drag: 0.8 });
    sparks(c.ax, g0 + 0.3, c.az, 40, 13, { life: 0.9, size: 0.34, color: '#d8c39a', fadeTo: '#7a6038', gravity: 16, drag: 0.8 }, true);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + rnd(i, 3);
      card({ tile: 'smoke', smoke: true, x: c.ax + Math.sin(a) * 3, y: g0 + 0.7, z: c.az + Math.cos(a) * 3, size: 2.6, grow: 2.2, life: 1.5, alpha: 0.5, color: '#cdb58a', vx: Math.sin(a) * 5, vy: 1.2, vz: Math.cos(a) * 5, rot: a });
    }
  }

  // ---- And that's all of them.
  if (on(S.land)) {
    sound('land', p.x, p.z, 60, 0.7);
    card({ tile: 'puffRing', x: p.x, y: p.y + 0.1, z: p.z, size: 1.2, grow: 3.4, life: 0.5, face: 'ground', color: PALE, hot: 0.2 });
  }
  if (off > 0) {
    if (on(S.off + 0.02)) sound('shimmer', p.x, p.z, 120, 1);
    const q = P1(1);
    const o = propTo(6, 'golddust', q.x + ax * 5, q.y + ay * 5, q.z + az * 5, q.x + ax * GREAT.long, q.y + ay * GREAT.long, q.z + az * GREAT.long, 2.6, 1 - seg(S.end - 0.3, S.end - 0.03), GOLD);
    o.m = 1;
    o.h = off;
    [o.nx, o.ny, o.nz] = [cz * 2.6 + sx * 0.8, 0.4, -sx * 2.6 + cz * 0.8];
  }

  // ---- Those caught.
  const n = Math.max(1, c.victims.length);
  const blows = n < 4 ? 10 : 6; // (as many as there's time to see, if there's only one or two of them)
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.06);
    if (on(0)) actOn(v, 'Idle', c.dur, true);
    if (t >= S.blow) {
      if (on(S.blow)) {
        const [x, y, z] = [vx(v), midY(v), vz(v)];
        finish(v, 0.45);
        hitFx(x, y, z, 3 * v.u.def.scale, i % 2 ? PALE : GOLD);
        fling(v, PX(0.01), PZ(0.01), 8 + 4 * rnd(i, 3), 11 + 4 * rnd(i, 4));
        v.u.stun = Math.max(v.u.stun, 3);
      }
      return;
    }
    // Backed in from every side, as the ground behind them's taken.
    const a = i * 2.4;
    const r = n < 2 ? 0 : 0.75 + 1.55 * Math.sqrt((i + 0.2) / n);
    const k = sm(seg(S.rain + 0.4, S.last - 0.45));
    const [x, z] = v.big ? [v.hx, v.hz] : [lerp(v.hx, c.ax + Math.sin(a) * r, k), lerp(v.hz, c.az + Math.cos(a) * r, k)];
    let hop = 0;
    for (let j = 0; j < blows; j++) {
      // (The ones at their feet; and what's in those as they go up again.)
      const falls = j < blows - 2;
      const at = falls ? S.rain + STRIKES[(i + 3 * j) % STRIKES.length] - Math.max(0, 0.9 - 0.22 * j) : S.rise + 0.3 + 0.22 * (blows - 1 - j) + 0.02 * i;
      hop = Math.max(hop, Math.sin(Math.PI * seg(at, at + 0.26)) * (falls ? 0.35 : 0.2));
      if (!on(at)) continue;
      chip(v, 0.51 / blows);
      const w = v.u.def.scale;
      const b = rnd(i, j + 7) * TAU;
      hitFx(x + Math.sin(b) * 0.4 * w, v.hy + (0.7 + 0.8 * rnd(i, j)) * w, z + Math.cos(b) * 0.4 * w, 1.9 * w, GOLD);
      card({ tile: 'slice', x, y: v.hy + 1.1 * w, z, size: 3.4 * w, grow: 1.4, life: 0.22, hot: 1, color: PALE, rot: Math.PI / 2 + (rnd(i, j + 3) - 0.5) * 0.5, body: 0.3 });
      if (v.big) shake(0.6);
    }
    hold(v, x, ground(x, z) + (v.big ? 0 : hop), z);
    const wait = 0.05 * (i % 5);
    v.stance = flow(t, [[0, WARY], [1.2 + wait, WARY], [1.7 + wait, CRANED], [S.rain, CRANED], [S.rain + 0.5 + wait, WARY], [S.last - 0.6, WARY], [S.last - 0.35, THROWN], [S.last + 0.1, PENNED], [S.rise + 0.2, PENNED], [S.rise + 0.6 + wait, CRANED], [S.blow - 0.25, CRANED], [S.blow, FLAT]]);
  });
  each((v) => fell(v, S.blow, 3));

  // ---- The shots.
  const H = g0 + HIGH;
  if (t < S.near) {
    // At their back, and one shot all the way, so there's no losing which way they're facing: everybody they're looking at,
    // and the sky over them; round them as they go up, to their face, with the one hole in all that behind it; and on round,
    // the same way, to their back again, and off: a few rings; and then no end of them.
    const looks = sm(seg(0.45, S.hole));
    const round = sm(seg(S.hole - 0.1, S.star + 0.25));
    const on1 = sm(seg(S.first - 0.45, S.first + 1.25));
    const k = sm(seg(S.first, S.near));
    // (By the side the finger's on: from the other, the hat's in the way of it.)
    const a = -lerp(0.3, 3.12, round) - 0.05 * seg(S.star, S.first) - lerp(0, 2.83, on1);
    const far = lerp(lerp(lerp(5.2, 4.6, looks), 3.7, round) + 0.9 * Math.sin(Math.PI * round) - 0.35 * seg(S.star, S.first), lerp(5.7, 13.5, k), on1);
    // (A little after them, going up.)
    const late = HIGH * (0.03 * easeOut(seg(S.lift, S.hole)) + 0.97 * sm(seg(S.hole - 0.1, S.hole + 1.32)));
    const o = eye(from - Math.cos(a) * far, Math.sin(a) * far, 0.5, 0.45);
    const base = g0 + late;
    // (What's ahead of them isn't looked at till they're between it and here, or they'd be out of the picture on the way round.)
    const past = sm(Math.max(0, (on1 - 0.55) / 0.45));
    const ahead = lerp(lerp(lerp(6, 4, looks), 0, round), 14, past);
    const at = lerp(lerp(base, py, 0.6) + lerp(lerp(1.2, 3.3, looks), 1.85, round), H + lerp(8.6, 9.6, k), past);
    camAt(o.x, Math.max(late < 2 ? o.y : 0, base + lerp(lerp(lerp(1.9, 0.6, looks), -0.35, round), -lerp(0.9, 3.4, k), on1)), o.z, PX(from + ahead), at, PZ(from + ahead), lerp(lerp(10, 5, round), lerp(8, 16, k), on1), lerp(0.04 * (1 - round), -0.02 * k, on1));
    key(lerp(1.7, 0.4, on1), on1 > 0.5 ? GOLD : '#e4ecff', 7 + 3 * on1);
  } else if (t < S.hang) {
    // Beside one, on a level with it.
    const k = sm(seg(S.near, S.hang));
    const far = lerp(6.4, 10.6, sm(seg(S.out - 0.1, S.hang)));
    const [x, z] = [N.x - sx * far + cz * lerp(-1.5, -4, k), N.z - cz * far - sx * lerp(-1.5, -4, k)];
    camAt(x, N.y - lerp(0.5, 3.6, k), z, N.x, N.y - lerp(0.1, 3.5, sm(seg(S.out - 0.1, S.hang - 0.2))), N.z, 4, lerp(0.05, -0.03, k));
  } else if (t < S.hush) {
    // All of them. They're waiting.
    const k = seg(S.hang, S.hush);
    camAt(PX(from - lerp(6.6, 7.4, k), -2.4), py - 2.6, PZ(from - lerp(6.6, 7.4, k), -2.4), PX(from + 12), H + 7.6, PZ(from + 12), 16, 0.03);
    key(0.4, GOLD, 10);
  } else if (t < S.drop - 0.02) {
    // A finger to the lips.
    const k = sm(seg(S.hush, S.drop));
    camAt(PX(from + lerp(3.1, 2.5, k), -0.75), py + 1.25, PZ(from + lerp(3.1, 2.5, k), -0.75), p.x, py + 1.66, p.z, 2, -0.03);
    key(1.7, PALE, 5);
  } else if (t < S.dive) {
    // And both hands down.
    const k = easeOut(seg(S.drop, S.dive));
    camAt(PX(from + lerp(4.2, 5.4, k), 0.9), py - 0.8, PZ(from + lerp(4.2, 5.4, k), 0.9), p.x, py + 2.6, p.z, 16, 0.06);
    key(1.8, PALE, 7);
  } else if (t < S.rain - 0.05) {
    // Down with them.
    const k = seg(S.dive, S.rain);
    const q = lerp(0.18, 0.62, k);
    camAt(PX((from - 26) * (1 - q)), lerp(g0 + 96, g0 + 0.5, q), PZ((from - 26) * (1 - q)), PX(0), g0 + 0.5, PZ(0), 24, 0.25 * (1 - k));
  } else if (t < S.low) {
    // From the side, high enough to see them come.
    const k = seg(S.rain, S.low);
    const o = eye(lerp(-5.5, -5, k), lerp(-14.5, -12, k), lerp(5.4, 4.4, k), 2);
    camAt(o.x, o.y, o.z, PX(0.5), g0 + 3.4, PZ(0.5), 12, -0.03);
    key(4, GOLD, 40);
  } else if (t < S.last + 0.12) {
    // In among them, and the way out closing.
    const k = sm(seg(S.low, S.last));
    // (Between one ring of them and the next, or there's one landing in the lens: the next but one, for somebody great.)
    const big = c.victims.some((v) => v.big);
    const r = big ? lerp(10.8, 10.3, k) : lerp(5.4, 5, k);
    const a = gap(big ? 2 : 0, c.yaw + Math.PI + 0.72) - c.yaw - Math.PI + 0.05 * (k - 0.5);
    const o = eye(-Math.cos(a) * r, -Math.sin(a) * r, lerp(1.7, 2.1, k), 1);
    camAt(o.x, o.y, o.z, PX(0), g0 + (big ? 2.4 : 1.4), PZ(0), big ? 2 : 12, 0.04);
    key(3, PALE, 16);
  } else if (t < S.rise + 0.35) {
    // Quiet: and how many there are.
    const k = sm(seg(S.last + 0.12, S.rise + 0.35));
    const a = c.yaw + Math.PI + 0.75 - 0.22 * k;
    const [x, z] = [PX(0) + Math.sin(a) * 15, PZ(0) + Math.cos(a) * 15];
    camAt(x, Math.max(ground(x, z) + 2.4, g0 + lerp(6.4, 7.6, k)), z, PX(0), g0 + 1.2, PZ(0), 8, 0);
    key(4, GOLD, 34);
  } else if (t < S.ride) {
    // From up beside whoever called it: it all comes by, and what it comes to is a good deal bigger than they are.
    const k = sm(seg(S.rise + 0.35, S.made - 0.1));
    const [d, e] = [from - lerp(16, 18, k), lerp(29, 33, k)];
    camAt(PX(d, e), g0 + HIGH + lerp(14, 9, k), PZ(d, e), lerp(PX(0, 6), PX(-6, 20), k), g0 + lerp(26, 62, k), lerp(PZ(0, 6), PZ(-6, 20), k), lerp(12, 18, k), 0.04);
    key(1.5, GOLD, 20);
  } else if (t < S.blow) {
    // Behind its point, all the way.
    const q = P1(down);
    const b = lerp(12, 8.5, down);
    camAt(q.x + ax * b - sx * 3.2, q.y + ay * b + 1.4, q.z + az * b - cz * 3.2, PX(0), g0 + 0.6, PZ(0), 18 + 8 * down, 0.12 * (1 - down));
    key(3, PALE, 24);
  } else if (t < S.land - 0.05) {
    // It went right through, and it's stood there.
    const k = easeOut(seg(S.blow, S.land));
    const o = eye(lerp(-18, -23, k), lerp(-3, -5, k), lerp(2.2, 3, k), 1.2);
    camAt(o.x, o.y, o.z, PX(0, 4), g0 + lerp(7, 9.5, k), PZ(0, 4), 14, -0.03);
    key(5, GOLD, 40);
  } else {
    // Whoever did it, with their back to it; and it goes.
    const k = sm(seg(S.land, S.end));
    const o = eye(AT - lerp(5, 4.2, k), lerp(-1.4, -0.9, k), 0.5, 0.45);
    camAt(o.x, Math.max(o.y, p.y + 0.5), o.z, PX(0, 3.4), g0 + lerp(8.2, 7.4, k), PZ(0, 3.4), 18, 0.02);
    key(3, PALE, 8);
  }
  if (t > S.gilt && t < S.dive) light(PX(from - 1, 3), H + 6, PZ(from - 1, 3), 2.4, 14, 0.08, GOLD);
  if (t > S.dive && t < S.end) light(PX(-4, 5), g0 + 14, PZ(-4, 5), 14 * (1 - sm(day)), 50, 0.08, GOLD);
}
defineMove('bladechoir', 'Choir of Blades', bladechoir, CB.end, 22, 13);
setBlast('bladechoir', 17);
