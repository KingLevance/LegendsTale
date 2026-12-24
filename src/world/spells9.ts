/* Locust Swarm. They come up from behind you in a cloud, over your head, and break up among your foes, so many to each. (Who
   they go for and for how long are in locusts.ts; the locusts themselves are in props18.ts.) */
import { card, clamp01, type Cut, defineAct, on, propTo, rnd, seg, shake, sm, sound, sparks, st } from './cutaway';
import { SWARM, SWARM_ON, swarmed } from './locusts';
import type { Unit } from './sim';
import { casting, ringOut, smoke } from './spells';

const LEAF = '#b9d23c';
const DUST = '#8c8038';
/** When they're sent, the last of it (the locusts leave), and all of it. */
const SENT = 0.28;
const LEAVE = SENT + 0.9 + SWARM;
const END = LEAVE + 1.7;
/** The most of them on people at once (besides the cloud overhead), however many people. */
const MOST = 460;

/** The locusts on one of them: where they came from, when they set out and how long it takes them, and when they left. */
interface Band {
  u: Unit;
  x: number;
  y: number;
  z: number;
  fx: number;
  fy: number;
  fz: number;
  from: number;
  takes: number;
  there: boolean;
  left: number;
}
const BANDS = new WeakMap<Cut, Band[]>();
const chest = (u: Unit) => u.y + 1.15 * u.def.scale;

defineAct('locustswarm', END, () => {
  const { c, p, kit, t } = st;
  const dir = { x: Math.sin(c.yaw), z: Math.cos(c.yaw) };
  // Where they're sent: at whoever you've your eye on, or out ahead of you.
  const mark = c.victims[0];
  const at = mark ? { x: mark.hx, z: mark.hz } : { x: c.px + dir.x * 12, z: c.pz + dir.z * 12 };
  const back = { x: c.px - dir.x * 3.4, y: c.py + 2.2, z: c.pz - dir.z * 3.4 };
  if (on(0)) {
    casting(1.3, 'swirl');
    sound('cast_wind', p.x, p.z, 60, 0.8);
    smoke(c.px, c.py + 0.3, c.pz, 2.2, 4, 0.8, 3, DUST);
  }
  if (on(0.08)) sound('swarm', p.x, p.z, 80, 1);

  // The cloud of them: up out of the ground behind you, over you, and round and round above your foes till it's time to go.
  // (Where it hangs moves with those it's over.)
  const m = c.mem;
  if (on(0)) m.push(at.x, at.z);
  const on1 = (BANDS.get(c) ?? []).filter((b) => b.there && !b.left);
  if (on1.length) {
    const k = 1 - Math.exp(-1.5 * st.dt);
    m[0] += (on1.reduce((n, b) => n + b.x, 0) / on1.length - m[0]) * k;
    m[1] += (on1.reduce((n, b) => n + b.z, 0) / on1.length - m[1]) * k;
  }
  // (Off once there's nobody left to bother.)
  if (m[2] === undefined && (t >= LEAVE || (t > 1.6 && !on1.length))) m[2] = t;
  const cloud = propTo(39, 'locusts', m[0], kit.ground(m[0], m[1]) + 4.4, m[1], back.x, back.y, back.z, 4.6, 1);
  Object.assign(cloud, { k: seg(0.05, 1.25), m: m[2] === undefined ? 0 : sm(seg(m[2], m[2] + 1.3)), h: 150, nx: c.key % 97, ny: 0.42 });
  if (on(SENT)) {
    shake(0.25);
    ringOut(c.px, c.pz, 1.5, 12, 0.6, { color: LEAF });
    for (let i = 0; i < 3; i++) card({ tile: 'swirl', x: c.px + dir.x * (1 + i * 2.6), y: c.py + 1.8 + i * 0.5, z: c.pz + dir.z * (1 + i * 2.6), size: 2.4 + i, grow: 1.8, life: 0.45, spin: 6, rot: i * 2, hot: 0.2, alpha: 0.35, color: LEAF });
    const bands = swarmed(kit.foes(c.px, c.pz, 60), p, at).map((u, i): Band => ({ u, x: u.x, y: chest(u), z: u.z, fx: back.x, fy: back.y, fz: back.z, from: t + 0.03 * i, takes: 0.45 + Math.hypot(u.x - back.x, u.z - back.z) / 24, there: false, left: 0 }));
    BANDS.set(c, bands);
  }

  const bands = BANDS.get(c);
  if (!bands) return;
  let near: Band | null = null;
  bands.forEach((b, i) => {
    const far = Math.hypot(b.x - p.x, b.z - p.z);
    if (!b.left) {
      if (b.u.state === 'dead' || b.u.team !== 1) {
        // Fallen: they're off him and onto the next.
        const next = t < LEAVE - 1.2 ? kit.foes(b.x, b.z, SWARM_ON).find((u) => !bands.some((o) => !o.left && o.u === u)) : undefined;
        if (next) Object.assign(b, { u: next, fx: b.x, fy: b.y, fz: b.z, x: next.x, y: chest(next), z: next.z, from: t, takes: 0.4 + Math.hypot(next.x - b.x, next.z - b.z) / 16, there: false });
        else b.left = t;
      } else {
        // (After him, wherever he staggers off to: a little behind.)
        const k = b.there ? 1 - Math.exp(-7 * st.dt) : 1;
        b.x += (b.u.x - b.x) * k;
        b.y += (chest(b.u) - b.y) * k;
        b.z += (b.u.z - b.z) * k;
        if (t >= LEAVE) b.left = t + 0.25 * rnd(i, 5);
      }
      if (!b.there && !b.left && t >= b.from + b.takes * 0.75) {
        b.there = true;
        // (There are those they get nowhere with.)
        if (!kit.pester(b.u, LEAVE - t)) b.left = t + 0.9;
        else if (far < 26) sparks(b.x, b.y, b.z, 6, 3, { life: 0.5, size: 0.14, color: LEAF, fadeTo: DUST, gravity: 5, drag: 2, glow: false });
      } else if (b.there && !b.left && !(b.u.pester ?? 0)) b.left = t + 0.2 * rnd(i, 6);
    }
    const m = b.left ? clamp01((t - b.left) / 1.15) : 0;
    if (m >= 1) return;
    const s = b.u.def.scale;
    const pr = propTo(i, 'locusts', b.x, b.y, b.z, b.fx, b.fy, b.fz, 0.95 * s, 1);
    Object.assign(pr, { k: clamp01((t - b.from) / b.takes), m: sm(m), h: Math.min(44, MOST / bands.length) * (far > 24 ? 0.5 : 1) * Math.min(1.8, s), nx: (c.key + i * 13) % 97, ny: 0.38 });
    if (!b.left && b.there && (!near || far < Math.hypot(near.x - p.x, near.z - p.z))) near = b;
  });
  // The hum of them, from the nearest.
  const hum = near as Band | null;
  if (hum && Math.floor(t / 1.5) !== Math.floor((t - st.dt) / 1.5)) sound('swarm', hum.x, hum.z, 34, 0.6);
  if (m[2] !== undefined && t > m[2] + 1.3 && bands.every((b) => b.left && t > b.left + 1.2)) c.t = c.dur;
});
