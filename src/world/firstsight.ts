/* The first time you come to the King's Stair, you're shown it: his tower, up out of the clouds over the palace, with somebody
   he was scared of at every door; and then you, very small, on the bottom step of it. (What it's built of was made for The
   Long Way Down: see stairway.ts and tower.ts.) Once, ever; and then there's a page to read (see stairpages.ts). */
import { camAt, card, dark, defineCut, ground, lerp, on, pose, prop, seg, sm, sound, st } from './cutaway';
import { LW, R, TALL, WAITING } from './stairway';
import { flow, type Stance } from './stance';

export const FIRST_SIGHT = 'stair.first';
const TAU = Math.PI * 2;
/** When it's seen from out in the sky; from when it's you; and when it's over. */
export const SIGHT = { near: 5, you: 5.1, end: 8.6 };
const F = SIGHT;
/** How far over the floor you're on it's drawn, well out of the way of it; and how far up it the clouds are. */
const OVER = 60;
const DECK = 7;
const CLOUDS_AT = 19; // (stairway.ts's, that the sky's sea of them lies at)
type S = Partial<Stance>;
const STOOD: S = { drop: 0.03, r: [-0.34, -0.86, 0.06], l: [0.34, -0.86, 0.06], rf: [-0.24, 0, 0.06], lf: [0.24, 0, -0.06], nod: -0.75, lean: -0.08 };
const LEVEL: S = { ...STOOD, nod: 0, lean: 0 };

function firstSight() {
  const { c, t } = st;
  const [sx, cz] = [Math.sin(c.yaw), Math.cos(c.yaw)];
  pose(flow(t, [[0, STOOD], [F.you + 1.5, STOOD], [F.you + 2.3, LEVEL]]));
  if (on(0)) {
    sound('rumble', c.px, c.pz, 200, 0.5);
    sound('shimmer', c.px, c.pz, 200, 0.8);
  }
  if (on(1.4)) sound('bell', c.px, c.pz, 200, 0.7);
  if (t < F.near) {
    // Out in the sky: up from the clouds at the foot of it, round it a little, to look up at where it goes.
    const g = ground(0, 0) + OVER;
    c.alone = true;
    dark(0.6, '#3a2350');
    const k = sm(seg(0, F.near));
    const tower = prop(0, 'kingtower', 0, g, 0, R, 0.7);
    [tower.nx, tower.nz, tower.h, tower.k, tower.ny, tower.ty] = [-sx, -cz, LW.tap, 0, c.key, g];
    const top = prop(1, 'kingtop', 0, g + TALL, 0, R, 0.5);
    [top.nx, top.nz, top.ty] = [-sx, -cz, g];
    const sky = prop(2, 'stairsky', 0, g + DECK - CLOUDS_AT, 0, 1, 1);
    [sky.nx, sky.nz, sky.k] = [sx, cz, 0.42];
    // (Those of them who are over the clouds, waiting.)
    WAITING.slice(1, 5).forEach((w, i) => {
      const a = w.a;
      const [ox, oz] = [-Math.cos(a) * sx + Math.sin(a) * cz, -Math.cos(a) * cz - Math.sin(a) * sx];
      const e = prop(3 + i, 'echostone', ox * (R + 1.9), g + w.high, oz * (R + 1.9), w.tall, 0.7, w.color);
      [e.nx, e.nz, e.m, e.h, e.k] = [ox, oz, WAITING.indexOf(w), -1.4, 0];
    });
    const turn = lerp(-0.75, 0.1, k);
    const back = lerp(25, 33, k);
    const [bx, bz] = [-Math.cos(turn) * sx + Math.sin(turn) * cz, -Math.cos(turn) * cz - Math.sin(turn) * sx];
    // (With it over to the right, and its name beside it.)
    const [lx, lz] = [-bz * 9, bx * 9];
    camAt(bx * back + lx, g + lerp(DECK + 3.2, DECK + 9, k), bz * back + lz, lx, g + lerp(DECK + 3, 26, k), lz, 8);
    return;
  }
  // And you, at the bottom of it, looking up; down to behind your shoulder.
  if (on(F.near)) sound('slam', c.px, c.pz, 200, 0.5);
  const k = sm(seg(F.you, F.end));
  const y = c.py;
  const a = lerp(0.9, 0, k);
  const back = lerp(17, 6.4, k);
  const [bx, bz] = [-(Math.cos(a) * sx + Math.sin(a) * cz), -(Math.cos(a) * cz - Math.sin(a) * sx)];
  camAt(c.px + bx * back, y + lerp(15, 2.6, k), c.pz + bz * back, c.px, y + 1.5, c.pz);
  // (A few scraps of cloud going by.)
  if (Math.floor(t * 5) !== Math.floor((t - st.dt) * 5)) {
    const w = Math.random() * TAU;
    card({ tile: 'smoke', smoke: true, x: Math.sin(w) * 25, y: y + Math.random() * 7, z: Math.cos(w) * 25, size: 9, grow: 1.4, life: 2.6, hold: 0.3, rot: w, color: '#cdb8e6', alpha: 0.35, vx: 2.4, vz: 1 });
  }
}
defineCut(FIRST_SIGHT, { name: '', run: firstSight, dur: F.end, reach: 0, area: 0, worth: 0, duel: true });
