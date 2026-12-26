/* The ways you arrive at a fight. The first is the oldest: out of a portal high over it, and down (see stepTravel in
   sim.ts). The rest are here, each a short cutaway like a special move's, but with the fight going on round it at its
   own pace: a star that comes in across the sky and ploughs up the ground; a bolt of lightning, and you kneeling where it
   struck; a door stood up in the middle of the field that you walk out of; and a hole in the ground that you come up
   through with everyone who was stood on it.

   Every one of them ends in the same blow (`land` in sim.ts), the moment the script says it's down: whichever it is,
   it's worth the same. Coming back after a fall you get the same ways, cut short. */

import { act, beats, bolt, cam, camAt, card, clamp01, crush, dark, defineCut, during, each, easeIn, easeOut, flash, fling, ground, key, lerp, light, lines, march, on, pose, prop, propTo, punch, seg, shake, slow, sm, sound, sparks, st, stand, tumble, vanish, X, Z } from './cutaway';
import { boom, flare, gather, pillar, shock, wham } from './moves';
import { flow, REST } from './stance';

export type Way = 'sky' | 'comet' | 'bolt' | 'door' | 'rise';
export const WAYS: Way[] = ['sky', 'comet', 'bolt', 'door', 'rise'];
export const comingBy = (way: Way) => `come.${way}`;
export const isComing = (id: string) => id.startsWith('come.');
/** What's said of each as it's done. */
export const ARRIVED: Record<Way, string> = {
  sky: 'A mage for hire drops in from the sky!',
  comet: 'A mage for hire comes down like a star!',
  bolt: 'A mage for hire rides the lightning in!',
  door: 'A mage for hire walks onto the field!',
  rise: 'A mage for hire comes up through the ground!',
};
/** How far in each is taken up when you're only coming back: past the setting of the scene. */
export const SHORT: Record<string, number> = { 'come.sky': 0, 'come.comet': 0.75, 'come.bolt': 0.65, 'come.door': 0.3, 'come.rise': 0.35 };
/** How wide a space is kept clear for it till it's down (nobody of either side stands in the way of the lens, or of you; but
    where the ground goes from under them it's only your own who get off it). */
export const ROOM: Record<string, number> = { 'come.sky': 4.5, 'come.comet': 5, 'come.bolt': 4.5, 'come.door': 5.5, 'come.rise': 5 };

const VIOLET = '#8f5cff';

/** The ways, in an order of their own for each battle: the first is how you come, the rest how you come back. Not the
 *  one that opened the last battle. */
let last: Way | null = null;
export function dealWays(rand: () => number = Math.random): Way[] {
  const ways = WAYS.slice();
  for (let i = ways.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [ways[i], ways[j]] = [ways[j], ways[i]];
  }
  if (ways[0] === last) ways.push(ways.shift()!);
  last = ways[0];
  return ways;
}

/** Down: the blow of it goes through everyone near (the sim does that), and it's felt. */
function down(k = 1) {
  st.c.total = true;
  wham(k, '#f4ecff');
}

/** A portal, facing a point: `open` 0..1, `k` how hard it works, `clear` how well the other end's seen. */
function gate(i: number, x: number, y: number, z: number, tx: number, ty: number, tz: number, r: number, open: number, k = 0.3, clear = 0) {
  if (open < 0.01) return;
  const p = propTo(i, 'portal', x, y, z, tx, ty, tz, r, 1);
  p.h = open;
  p.k = k;
  p.m = clear;
}

/** Somewhere to look from, `R` out from where you'll be, as near `at` round from the front as there's a clear place to
 *  stand and nothing tall between: worked out once (kept in `mem`), so the lens holds still. */
function lookout(i: number, R: number, at: number): { x: number; z: number } {
  const { c } = st;
  if (c.mem[i] === undefined) {
    const tall = st.sim.arena.obstacles.filter((o) => !o.broken && o.h >= 2);
    let least = Infinity;
    for (let k = 0; k < 9; k++) {
      const a = at + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.34;
      let bad = k * 0.3;
      for (const o of tall)
        for (const f of [1, 0.82, 0.6]) {
          const near = Math.hypot(o.x - (c.px + Math.sin(c.yaw + a) * R * f), o.z - (c.pz + Math.cos(c.yaw + a) * R * f));
          bad += Math.max(0, (o.kind === 'tree' ? 1.6 * o.s : o.r) + 1.6 * f - near) * f;
        }
      if (bad < least) [least, c.mem[i]] = [bad, a];
    }
  }
  return { x: c.px + Math.sin(c.yaw + c.mem[i]) * R, z: c.pz + Math.cos(c.yaw + c.mem[i]) * R };
}

/** The last of each: from wherever the lens was, round to where it'll be when it's given back to you. */
function handBack(from: number, to: number, yaw0: number, d0: number, pitch0: number, fov0 = 0) {
  const k = sm(seg(from, to));
  const { p } = st;
  cam(p.x, p.y + 1.35 + 0.35 * k, p.z, lerp(yaw0, yaw0 < 0 ? -Math.PI : Math.PI, k), lerp(d0, 7.5, k), lerp(pitch0, 0.32, k), fov0 * (1 - k));
}

// ---------------------------------------------------------------------------------------------------------------
// Back out of the sky, after a fall (the first time's a longer way down: see stepTravel in sim.ts). Seen from the ground:
// it opens, something's coming, and then it's you.
const SK = { tear: 0.05, coming: 0.35, out: 0.8, turn: 1.12, crash: 1.45, end: 2.5 };
const SKY_UP = 17;
defineCut('come.sky', {
  name: '',
  dur: SK.end,
  reach: 0,
  area: 0,
  worth: 0,
  run() {
    const { c, t } = st;
    slow(t < SK.crash ? 0.45 : during(SK.crash, SK.crash + 0.2) ? 0.1 : 1);
    const g0 = ground(c.px, c.pz);
    const top = g0 + SKY_UP;
    const open = easeOut(seg(SK.tear, SK.tear + 0.5)) * (1 - sm(seg(SK.turn, SK.crash + 0.2)));
    const surge = seg(SK.coming, SK.out) * (1 - seg(SK.out, SK.turn));
    gate(0, c.px, top, c.pz, c.px, g0, c.pz, 3.6 * (1 + 0.12 * surge), open, 0.4 + surge);
    if (open > 0.02) light(c.px, top - 1.5, c.pz, (4 + 6 * surge) * open, 26, 0.1, VIOLET);
    if (on(SK.tear)) {
      sound('portal_open', c.px, c.pz, 200, 1);
      flare(c.px, top - 0.3, c.pz, 5, 0.4);
    }
    if (during(SK.coming, SK.out)) prop(1, 'orb', c.px, top - 0.1, c.pz, 1.5 * surge * surge, 1);
    // (It's hidden by the portal itself till it's through: it starts from the other side of it.)
    const k = seg(SK.out - 0.06, SK.crash);
    const lift = (SKY_UP + 1.8) * (1 - 0.4 * k - 0.6 * k * k);
    stand(c.px, c.pz, c.yaw, lift);
    if (t < SK.out - 0.06) vanish();
    else if (t < SK.crash) {
      tumble(1.45 * (1 - sm(seg(SK.turn, SK.crash - 0.06))));
      if (t < SK.turn) pose({ ...REST, hang: 1, lean: 0.1, nod: -0.6, r: [-0.6, -0.4, -0.6], l: [0.6, -0.4, -0.6], rf: [-0.14, -0.95, -0.15], lf: [0.16, -0.9, -0.3] });
      sparks(c.px, g0 + lift + 1, c.pz, 4, 1.6, { life: 0.7, size: 0.4, color: c.core, fadeTo: c.color, drag: 1 });
      sparks(c.px, g0 + lift + 1, c.pz, 1, 1.2, { life: 1.1, size: 0.7, color: VIOLET, fadeTo: '#2a1d42', drag: 1.4 });
    }
    if (on(SK.out)) {
      sound('appear', c.px, c.pz, 200, 1);
      sound('dive', c.px, c.pz, 200, 1);
      flare(c.px, top - 0.5, c.pz, 7, 0.35, '#ffffff');
      for (let i = 0; i < 20; i++) {
        const a = i * 2.4;
        sparks(c.px + Math.sin(a) * 2.4, top - 0.2, c.pz + Math.cos(a) * 2.4, 3, 6, { life: 0.8, size: 0.4, color: '#ffffff', fadeTo: c.color, gravity: 14, drag: 0.6 });
      }
      shake(0.3);
    }
    if (on(SK.turn)) act('2H_Melee_Attack_Chop', 0.42, true);
    if (during(SK.out, SK.crash)) lines(0.7);
    if (on(SK.crash)) {
      act('Jump_Land', 0.6);
      down(1);
      crush(c.px, c.pz, 3);
      boom(c.px, g0 + 0.6, c.pz, 3.6);
      shock(c.px, c.pz, 18, 0.6);
      sound('explosion', c.px, c.pz, 200, 0.8);
      sound('slam', c.px, c.pz, 200, 1);
    }
    if (t < SK.crash + 0.1) {
      const { x, z } = lookout(0, 9.6, 0.5);
      const j = sm(seg(SK.out, SK.crash - 0.05));
      camAt(x, ground(x, z) + 1.4, z, c.px, lerp(top - 2.5, g0 + Math.max(0, lift) + 1.1, j), c.pz, 14 - 8 * j);
    } else handBack(SK.crash + 0.1, SK.end, c.mem[0] || 0.01, 6.6, 0.08);
  },
});

// ---------------------------------------------------------------------------------------------------------------
// A star, that comes in from behind your own lines and ploughs up the ground among them.
const CM = { tear: 0.15, out: 1.05, side: 1.75, crash: 2.45, stop: 3.15, end: 4.15 };
const CM_FROM = { d: -44, s: 21, h: 33 };
const SKID = 3.4;
defineCut('come.comet', {
  name: '',
  dur: CM.end,
  reach: 0,
  area: 0,
  worth: 0,
  run() {
    const { c, t } = st;
    slow(during(CM.crash, CM.crash + 0.3) ? 0.15 : 1);
    const g0 = ground(c.px, c.pz);
    const from = { x: X(CM_FROM.d, CM_FROM.s), y: g0 + CM_FROM.h, z: Z(CM_FROM.d, CM_FROM.s) };
    // Its way in is straight; the way it slides after is the way it was going.
    const k = easeIn(clamp01((t - CM.out) / (CM.crash - CM.out))) * 0.5 + 0.5 * clamp01((t - CM.out) / (CM.crash - CM.out));
    const slid = easeOut(seg(CM.crash, CM.stop));
    const at = { x: lerp(from.x, c.px, k), y: lerp(from.y, g0, k), z: lerp(from.z, c.pz, k) };
    const way = Math.atan2(c.px - from.x, c.pz - from.z);
    const [wx, wz] = [Math.sin(way), Math.cos(way)];
    const len = Math.hypot(c.px - from.x, from.y - g0, c.pz - from.z);
    const [ux, uy, uz] = [(c.px - from.x) / len, (g0 - from.y) / len, (c.pz - from.z) / len];
    if (on(CM.tear)) {
      sound('portal_open', c.px, c.pz, 200, 1);
      light(from.x, from.y, from.z, 8, 60, 0.6, VIOLET);
      flare(from.x, from.y, from.z, 14, 0.5);
    }
    gate(0, from.x, from.y, from.z, c.px, g0, c.pz, 8, easeOut(seg(CM.tear, CM.tear + 0.6)) * (1 - sm(seg(CM.crash - 0.5, CM.crash))), 0.8);
    if (t < CM.out) {
      stand(c.px, c.pz, way);
      vanish();
      if (during(CM.tear + 0.35, CM.out)) prop(1, 'orb', from.x, from.y, from.z, 1.6 * seg(CM.tear + 0.35, CM.out), 1);
    } else if (t < CM.crash) {
      stand(at.x, at.z, way, 0);
      st.p.y = at.y;
      tumble(1.2);
      pose({ ...REST, hang: 1, lean: 0.1, nod: -0.7, r: [-0.5, -0.45, -0.75], l: [0.5, -0.45, -0.75], rf: [-0.12, -0.95, -0.15], lf: [0.14, -0.9, -0.3] });
      // (The fire of it's in front of them and streams back over them.)
      const h = propTo(1, 'comet', at.x + ux * 1.7, at.y + 1.1 + uy * 1.7, at.z + uz * 1.7, at.x + ux * 9, at.y + 1.1 + uy * 9, at.z + uz * 9, t < CM.side ? 0.7 + 2.6 * (1 - k) : 0.7, 0.85);
      h.h = 1;
      light(at.x, at.y + 1, at.z, 6, 22, 0.1);
      sparks(at.x, at.y + 1.1, at.z, 5, 2.5, { life: 0.8, size: 0.5, color: c.core, fadeTo: c.color, drag: 1 });
      sparks(at.x, at.y + 1.1, at.z, 2, 1.5, { life: 1.4, size: 0.9, color: VIOLET, fadeTo: '#2a1d42', drag: 1.4 });
    } else {
      const [x, z] = [c.px + wx * SKID * slid, c.pz + wz * SKID * slid];
      stand(x, z, way + Math.atan2(Math.sin(c.yaw - way), Math.cos(c.yaw - way)) * sm(seg(CM.stop, CM.stop + 0.5)));
      pose(flow(t, [
        [CM.crash, { drop: 0.55, lean: 0.55, twist: 0.35, nod: -0.4, r: [-0.6, -0.35, -0.55], l: [0.3, -0.8, 0.5], rf: [-0.5, 0, -0.45], lf: [0.4, 0, 0.5] }],
        [CM.stop - 0.05, { drop: 0.6, lean: 0.62, twist: 0.4, nod: -0.45, r: [-0.7, -0.3, -0.5], l: [0.25, -0.85, 0.5], rf: [-0.55, 0, -0.55], lf: [0.42, 0, 0.55] }],
        [CM.stop + 0.45, { drop: 0.1 }],
      ]));
      if (t < CM.stop) {
        // The furrow: earth and fire thrown up off their heels.
        beats(CM.crash, CM.stop - 0.1, 14, (i) => {
          sparks(x, g0 + 0.2, z, 8, 7, { life: 0.6, size: 0.35, color: c.core, fadeTo: c.color, gravity: 14, drag: 1 });
          card({ tile: 'smoke', x: x - wx * 0.4, y: g0 + 0.5, z: z - wz * 0.4, size: 1.6, grow: 2, life: 0.9, color: '#8a7a68', alpha: 0.45, rot: i });
        });
        lines(0.5 * (1 - slid));
        shake(0.35 * (1 - slid));
      }
    }
    if (on(CM.out)) sound('dive', c.px, c.pz, 200, 1);
    if (on(CM.crash)) {
      down(1);
      crush(c.px + wx * SKID * 0.5, c.pz + wz * SKID * 0.5, 4);
      boom(c.px, g0 + 0.8, c.pz, 4.5);
      shock(c.px, c.pz, 20, 0.6);
      shock(c.px, c.pz, 12, 0.45, 0.08, VIOLET, 'ring');
      sound('explosion', c.px, c.pz, 200, 1);
      sound('slam', c.px, c.pz, 200, 1);
    }
    // From the field, up at the tear in the sky; alongside as it comes; low in front of it as it comes to a stop.
    if (t < CM.side) {
      const j = sm(seg(CM.out - 0.1, CM.side));
      const e = lookout(0, 9.2, -0.7);
      camAt(e.x, ground(e.x, e.z) + 1.5, e.z, lerp(from.x, at.x, j), lerp(from.y, at.y, j), lerp(from.z, at.z, j), -14 + 14 * j);
    } else if (t < CM.crash - 0.12) {
      const [sx, sz] = [Math.cos(way), -Math.sin(way)];
      camAt(at.x + ux * 4.2 - sx * 3.4, at.y + 1.9, at.z + uz * 4.2 - sz * 3.4, at.x - ux * 0.4, at.y + 0.9, at.z - uz * 0.4, 8, 0.12);
      lines(0.8);
      shake(0.12);
    } else if (t < CM.stop) {
      const j = seg(CM.crash - 0.12, CM.stop);
      const e = lookout(1, 8.2, way - c.yaw - 0.3);
      camAt(e.x, ground(e.x, e.z) + 1.1, e.z, st.p.x, st.p.y + lerp(1.6, 1.1, j), st.p.z, -4);
    } else handBack(CM.stop, CM.end, Math.atan2(Math.sin(c.mem[1] - 0.1), Math.cos(c.mem[1] - 0.1)), 5.4, 0.06);
  },
});

// ---------------------------------------------------------------------------------------------------------------
// The light goes, the portal turns over your head like a storm with nothing in the middle of it, and it strikes: and
// where it struck, there's somebody on one knee.
const BT = { tear: 0.1, near: 0.55, near2: 0.85, strike: 1.25, rise: 2.0, up: 2.45, end: 3.3 };
const KNEEL = { drop: 0.8, lean: 0.72, nod: 0.3, r: [-0.62, -0.1, -0.62] as [number, number, number], l: [0.16, -0.98, 0.42] as [number, number, number], rf: [-0.36, 0, -0.5] as [number, number, number], lf: [0.36, 0, 0.42] as [number, number, number] };
defineCut('come.bolt', {
  name: '',
  dur: BT.end,
  reach: 0,
  area: 0,
  worth: 0,
  run() {
    const { c, t } = st;
    slow(t < BT.strike ? 0.6 : t < BT.rise ? 0.12 : lerp(0.3, 1, seg(BT.rise, BT.up)));
    const g0 = ground(c.px, c.pz);
    const H = 19;
    stand(c.px, c.pz);
    dark(0.8 * sm(seg(0, BT.near)) * (1 - sm(seg(BT.strike + 0.5, BT.up))), '#0c0a24');
    const open = easeOut(seg(BT.tear, BT.near + 0.2)) * (1 - sm(seg(BT.rise - 0.1, BT.up)));
    gate(0, c.px, g0 + H, c.pz, c.px, g0, c.pz, 6.5, open, 0.5 + 0.5 * seg(BT.near, BT.strike));
    const cl = prop(1, 'cloud', c.px, g0 + H + 2.5, c.pz, 11, 0.8 * open);
    cl.h = t > BT.strike - 0.2 && t < BT.strike + 0.2 ? 1 : 0;
    if (on(BT.tear)) {
      sound('portal_open', c.px, c.pz, 200, 1);
      sound('rumble', c.px, c.pz, 200, 1);
    }
    // Two that miss: one either side.
    for (const [at, d, s] of [[BT.near, -5, 13], [BT.near2, -3, -12]]) if (on(at)) {
      const [x, z] = [X(d, s), Z(d, s)];
      const y = ground(x, z);
      bolt(c.px + (x - c.px) * 0.3, g0 + H, c.pz + (z - c.pz) * 0.3, x, y, z, 0.3, 0.3);
      light(x, y + 2, z, 5, 24, 0.3, c.core);
      sparks(x, y + 0.2, z, 16, 7, { life: 0.5, size: 0.3, color: '#ffffff', fadeTo: c.color, gravity: 12, drag: 1 });
      shock(x, z, 5, 0.35, 0, c.color, 'ring');
      sound('thunder', x, z, 160, 0.6);
    }
    if (t < BT.strike) {
      vanish();
      if (t > BT.near) beats(BT.near, BT.strike, 5, (i) => gather(c.px, g0 + 0.5, c.pz, 4, 7, 0.3, i));
    }
    if (on(BT.strike)) {
      for (let i = 0; i < 4; i++) bolt(c.px + (i - 1.5) * 1.2, g0 + H, c.pz + (i % 2) - 0.5, c.px, g0 + 0.1, c.pz, i === 0 ? 1.5 : 0.6, 0.3 + 0.06 * i, i % 2 ? c.color : '#ffffff');
      pillar(c.px, c.pz, 2.4, H, 0.55);
      flare(c.px, g0 + 1, c.pz, 9, 0.5);
      shock(c.px, c.pz, 20, 0.7);
      shock(c.px, c.pz, 10, 0.5, 0.06, '#ffffff', 'ring');
      sparks(c.px, g0 + 0.4, c.pz, 50, 13, { life: 0.9, size: 0.35, color: '#ffffff', fadeTo: c.color, gravity: 12, drag: 1 });
      light(c.px, g0 + 2, c.pz, 12, 40, 0.6, c.core);
      down(1.2);
      crush(c.px, c.pz, 3.5);
      sound('thunder', c.px, c.pz, 220, 1);
      sound('slam', c.px, c.pz, 200, 0.8);
    }
    if (t >= BT.strike) {
      pose(flow(t, [[BT.strike, KNEEL], [BT.rise, { ...KNEEL, nod: -0.35 }], [BT.up, { drop: 0.12, lean: -0.05, r: [-0.6, -0.7, 0.1], l: [0.45, -0.8, 0.1] }], [BT.end, {}]]));
      // What's left of it runs out over the ground, and off them.
      beats(BT.strike + 0.05, BT.up, 16, (i) => {
        const a = i * 2.4;
        const r = 2.2 + (i % 4);
        const [x, z] = [c.px + Math.sin(a) * r, c.pz + Math.cos(a) * r];
        bolt(c.px, g0 + (i % 3) * 0.6, c.pz, x, ground(x, z) + 0.1, z, 0.12, 0.2, i % 2 ? c.color : '#ffffff');
      });
      beats(BT.strike + 0.1, BT.rise, 5, (i) => card({ tile: 'smoke', x: c.px + Math.sin(i * 2) * 1.2, y: g0 + 0.5, z: c.pz + Math.cos(i * 2) * 1.2, size: 1.6, grow: 2.2, life: 1.4, color: '#5a5470', alpha: 0.4, vy: 0.8 }));
    }
    if (t < BT.strike) {
      const k = sm(seg(0, BT.strike));
      const { x, z } = lookout(0, 13.4, 0.46);
      camAt(x, ground(x, z) + 1.3, z, c.px, g0 + lerp(10, 11.5, k), c.pz, 16);
    } else if (t < BT.rise) {
      const k = seg(BT.strike, BT.rise);
      cam(c.px, g0 + 0.95, c.pz, -0.35 + 0.1 * k, lerp(5.6, 4.1, sm(k)), 0.03, -2);
      key(4, '#e8e4ff');
    } else handBack(BT.rise, BT.end - 0.1, -0.25, 4.1, 0.03, -2);
  },
});

// ---------------------------------------------------------------------------------------------------------------
// A door, in the middle of a battlefield, with Magacia on the other side of it; and out of it, in no hurry, you.
const DR = { tear: 0.1, open: 0.85, step: 1.0, stop: 2.55, blow: 2.95, shut: 3.15, end: 4.1 };
const DOOR = -3.6;
const TALL = 2.35;
defineCut('come.door', {
  name: '',
  dur: DR.end,
  reach: 0,
  area: 0,
  worth: 0,
  run() {
    const { c, t } = st;
    slow(during(DR.blow, DR.blow + 0.2) ? 0.1 : t < DR.stop ? 0.55 : 1);
    const [gx, gz] = [X(DOOR), Z(DOOR)];
    const gy = ground(gx, gz) + TALL * 0.93;
    const open = easeOut(seg(DR.tear, DR.open)) * (1 - easeIn(seg(DR.blow, DR.shut)));
    gate(0, gx, gy, gz, X(4), gy, Z(4), TALL, open, 0.25 + 0.75 * seg(DR.stop, DR.shut), sm(seg(DR.tear + 0.3, DR.open + 0.2)));
    if (open > 0.02) light(X(DOOR + 1), gy, Z(DOOR + 1), 3.5 * open, 14, 0.1, '#ffc9a0');
    dark(0.28 * open, '#1a1030');
    if (on(DR.tear)) {
      sound('portal_open', gx, gz, 160, 1);
      crush(gx, gz, 2.6);
      flare(gx, gy, gz, 5, 0.4);
      sparks(gx, gy, gz, 30, 8, { life: 0.6, size: 0.3, color: '#ffffff', fadeTo: c.color, drag: 2 });
    }
    if (t < DR.shut && t > DR.open * 0.6) {
      // The edge of it drips fire; and it breathes out along the ground.
      beats(0.5, DR.shut, 26, (i) => {
        const a = i * 2.4;
        const s = Math.sin(a) * TALL;
        sparks(X(DOOR, s), gy + Math.cos(a) * TALL, Z(DOOR, s), 2, 1.2, { life: 0.9, size: 0.2, color: '#ffffff', fadeTo: c.color, gravity: 5, drag: 0.5 });
        if (i % 3 === 0) card({ tile: 'smoke', x: X(DOOR + 0.5, s * 0.6), y: ground(gx, gz) + 0.35, z: Z(DOOR + 0.5, s * 0.6), size: 1.8, grow: 2, life: 1.3, color: '#cbb6ff', alpha: 0.22, vx: Math.sin(c.yaw) * 2, vz: Math.cos(c.yaw) * 2, rot: a });
      });
    }
    const k = seg(DR.step, DR.stop);
    // (Slowing as they get there, not stopped dead.)
    const gone = (k < 0.8 ? k / 0.9 : 0.8 / 0.9 + (1 - 0.8 / 0.9) * (1 - (1 - (k - 0.8) / 0.2) ** 2)) * -(DOOR - 0.15);
    stand(X(DOOR - 0.15 + gone), Z(DOOR - 0.15 + gone));
    if (t < DR.step) vanish();
    else if (t < DR.stop) march(gone);
    if (on(DR.step)) {
      sound('appear', gx, gz, 120, 1);
      flare(X(DOOR + 0.2), gy, Z(DOOR + 0.2), 4, 0.35, '#ffffff');
    }
    if (on(DR.stop)) act('2H_Melee_Attack_Chop', 0.7);
    if (on(DR.blow)) {
      const g0 = ground(c.px, c.pz);
      c.total = true;
      flash(0.3);
      shake(0.7);
      punch(0.8);
      lines(0.6);
      shock(c.px, c.pz, 18, 0.6);
      shock(c.px, c.pz, 12, 0.5, 0.08, VIOLET, 'ring');
      flare(X(0.9), g0 + 0.3, Z(0.9), 2.6, 0.35);
      sparks(X(0.9), g0 + 0.2, Z(0.9), 40, 10, { life: 0.7, size: 0.35, color: '#ffffff', fadeTo: c.color, gravity: 12, drag: 1 }, true);
      sound('slam', c.px, c.pz, 200, 1);
    }
    if (on(DR.shut)) {
      flare(gx, gy, gz, 7, 0.3, '#ffffff');
      light(gx, gy, gz, 7, 20, 0.3, VIOLET);
      sparks(gx, gy, gz, 40, 9, { life: 0.6, size: 0.3, color: '#ffffff', fadeTo: VIOLET, drag: 2.5 });
      sound('blink', gx, gz, 120, 1);
    }
    // In front of it, low, and giving ground as you come on.
    if (t < DR.blow + 0.15) {
      const j = sm(seg(0.2, DR.stop));
      const [x, z] = [X(lerp(3.2, 4.4, j), lerp(2.4, 1.5, j)), Z(lerp(3.2, 4.4, j), lerp(2.4, 1.5, j))];
      camAt(x, ground(x, z) + lerp(1.5, 1.05, j), z, X(lerp(DOOR, -0.4, j)), lerp(gy - 0.2, st.p.y + 1.55, j), Z(lerp(DOOR, -0.4, j)), lerp(4, 0, j));
      if (t > DR.step) key(2.6, '#ffe9d6');
    } else handBack(DR.blow + 0.15, DR.end, 0.32, 4.7, 0.02);
  },
});

// ---------------------------------------------------------------------------------------------------------------
// The ground goes out from under them. What comes up out of it first is them; and then you.
const RS = { tear: 0.1, open: 0.75, burst: 0.95, top: 1.75, drop: 2.3, land: 2.55, end: 3.5 };
const APEX = 9;
defineCut('come.rise', {
  name: '',
  dur: RS.end,
  reach: 0,
  area: 5,
  around: true,
  worth: 0,
  run() {
    const { c, t } = st;
    slow(t < RS.burst ? 0.35 : during(RS.top, RS.drop) ? 0.14 : during(RS.land, RS.land + 0.2) ? 0.1 : 1);
    const g0 = ground(c.px, c.pz);
    // (It lies the way the ground does.)
    const [nx, nz] = [(ground(c.px - 2, c.pz) - ground(c.px + 2, c.pz)) / 4, (ground(c.px, c.pz - 2) - ground(c.px, c.pz + 2)) / 4];
    const open = easeOut(seg(RS.tear, RS.open)) * (1 - sm(seg(RS.top - 0.1, RS.drop)));
    gate(0, c.px, g0 + 0.3, c.pz, c.px + nx, g0 + 1.3, c.pz + nz, 4.2, open, 0.4 + 0.6 * seg(RS.open, RS.burst));
    if (open > 0.02) light(c.px, g0 + 1, c.pz, 5 * open, 16, 0.1, VIOLET);
    if (on(RS.tear)) {
      sound('portal_open', c.px, c.pz, 160, 1);
      sound('rumble', c.px, c.pz, 160, 1);
      shock(c.px, c.pz, 9, 0.6, 0, VIOLET, 'ring');
    }
    if (t < RS.burst) {
      shake(0.25 * seg(RS.tear, RS.burst));
      beats(RS.tear, RS.burst, 14, (i) => {
        const a = i * 2.4;
        sparks(c.px + Math.sin(a) * 4, g0 + 0.3, c.pz + Math.cos(a) * 4, 4, 2, { life: 0.7, size: 0.3, color: '#ffffff', fadeTo: c.color, gravity: -9, drag: 0.5 });
      });
    }
    if (on(RS.burst)) {
      crush(c.px, c.pz, 4.5);
      each((v) => fling(v, c.px, c.pz, 3.5, 13.5, 0.4));
      pillar(c.px, c.pz, 6, 16, 0.7, VIOLET);
      pillar(c.px, c.pz, 2.5, 20, 0.6);
      shock(c.px, c.pz, 14, 0.5);
      sparks(c.px, g0 + 0.5, c.pz, 60, 12, { life: 1, size: 0.4, color: '#ffffff', fadeTo: c.color, gravity: 9, drag: 0.8 });
      sparks(c.px, g0 + 0.5, c.pz, 24, 9, { life: 1.1, size: 0.4, color: '#7a6a58', fadeTo: '#4a3e32', gravity: 16, drag: 0.5 });
      shake(0.7);
      lines(0.7);
      sound('dive', c.px, c.pz, 200, 1);
      sound('slam', c.px, c.pz, 200, 0.7);
    }
    const rise = seg(RS.burst, RS.top);
    const fall = seg(RS.drop, RS.land);
    const lift = t < RS.burst ? 0 : t < RS.drop ? lerp(-1.5, APEX, easeOut(rise)) + 0.35 * sm(seg(RS.top, RS.drop)) : (APEX + 0.35) * (1 - easeIn(fall));
    stand(c.px, c.pz, c.yaw, lift);
    if (t < RS.burst) vanish();
    else if (t < RS.top) {
      tumble(-Math.PI * 2 * sm(rise));
      pose({ ...REST, hang: 1, lean: 0.5, nod: 0.3, r: [-0.45, -0.3, 0.6], l: [0.45, -0.3, 0.6], rf: [-0.18, -0.6, 0.45], lf: [0.18, -0.6, 0.45] });
      sparks(c.px, st.p.y + lift, c.pz, 3, 1.5, { life: 0.7, size: 0.35, color: c.core, fadeTo: c.color, drag: 1 });
    } else if (t < RS.drop) pose(flow(t, [[RS.top, { hang: 1, lean: 0.5, r: [-0.45, -0.3, 0.6], l: [0.45, -0.3, 0.6], rf: [-0.18, -0.6, 0.45], lf: [0.18, -0.6, 0.45] }], [RS.top + 0.25, { hang: 1, lean: -0.35, nod: 0.45, r: [-0.25, 0.92, -0.1], l: [0.7, 0.2, 0.35], rf: [-0.25, -0.85, -0.3], lf: [0.22, -0.7, 0.35] }]]));
    if (on(RS.top)) {
      sound('gather', c.px, c.pz, 120, 1);
      flare(c.px, g0 + APEX + 2, c.pz, 2.4, 0.4);
    }
    if (on(RS.drop)) {
      act('2H_Melee_Attack_Chop', 0.42, true);
      sound('dive', c.px, c.pz, 200, 1);
    }
    if (t > RS.drop && t < RS.land) lines(0.8);
    if (on(RS.land)) {
      act('Jump_Land', 0.6);
      down(1);
      boom(c.px, g0 + 0.6, c.pz, 4);
      shock(c.px, c.pz, 20, 0.6);
      sound('explosion', c.px, c.pz, 200, 1);
      sound('slam', c.px, c.pz, 200, 1);
    }
    const y = g0 + lift;
    const { x: ex, z: ez } = lookout(0, 9.4, 0.56);
    if (t < RS.top) camAt(ex, ground(ex, ez) + lerp(5, 3.4, sm(seg(0.3, RS.top))), ez, c.px, g0 + lerp(0.4, APEX - 0.5, sm(seg(RS.burst - 0.05, RS.top))), c.pz, 8);
    else if (t < RS.drop) {
      // From just under them, up at them against the sky.
      const k = sm(seg(RS.top, RS.drop));
      cam(c.px, y + 1.2, c.pz, -0.5 + 0.4 * k, lerp(5, 4.2, k), -0.3, 4);
      key(3, '#fff2e6');
    } else if (t < RS.land + 0.12) camAt(ex, ground(ex, ez) + 1.6, ez, c.px, lerp(y + 1.2, g0 + 1.2, fall), c.pz, 6);
    else handBack(RS.land + 0.12, RS.end, c.mem[0] || 0.01, 6.6, 0.08);
  },
});
