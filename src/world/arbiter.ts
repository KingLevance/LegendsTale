/* Arbiter Selwyn, of the Concord (act three: see siege.ts, and story.ts for what's said). A mage of the old school, who
   fights from ten paces and never hurries. Everything is written out on the ground before it happens:

     lances  a fan of lines lit out from her, then a beam down each: stand between them
     stars   rings all round you, and a star down on each: keep moving
     bind    a seal that follows you, stops, and shuts: be out of it, or you're held there for what's next
     step    get too close and she isn't there: a seal bursts where she was

   and, twice, her own special: a seal over the whole field, that only Perrin's ward keeps out (siege.ts runs that).

   She's done this for twenty years, and she watches (see wits.ts): the seal's for when you've no dash left to get out of it
   with, the stars are for anyone standing still or going in a straight line, and whatever's been landing there's more of.

   The sim owns the world; this decides, and asks it through an `ArbKit`. */
import { beats, card, defineAct, during, dusk, easeOut, ground, lerp, light, on, prop, propTo, rnd, scorch, seg, shake, sound, sparks, st } from './cutaway';
import type { RookKit } from './rook';
import type { Sim, Unit } from './sim';
import { felt, floor, jolt, ringOut, STORM, strike } from './spells';
import { bound, type Lore, makeLore, weigh, whole } from './wits';

export type ArbMove = 'idle' | 'rest' | 'lances' | 'stars' | 'bind' | 'step';
export interface ArbMind {
  move: ArbMove;
  t: number;
  step: number;
  wait: number;
  last: ArbMove;
  next?: ArbMove;
  side: 1 | -1;
  turnIn: number;
  /** Beams about to go off: from her, along `yaw`. Stars on their way down. The seal under you. A seal left behind her. */
  beams: { x: number; z: number; yaw: number; t: number }[];
  stars: { x: number; z: number; t: number }[];
  bind: { x: number; z: number; t: number } | null;
  left: { x: number; z: number; t: number } | null;
  /** How long you've been in arm's reach. */
  close: number;
  /** 1; and 2 and 3 after each of her seals. */
  phase: 1 | 2 | 3;
  /** Seconds left of being worn out by it: she stands there, and everything tells on her the more. */
  spent: number;
  /** In the middle of it. */
  sealing: boolean;
  ease: number;
  ridden?: { key: number; dealt: number };
  seen: Partial<Record<ArbMove, boolean>>;
  lore: Lore;
}
export interface ArbKit extends Pick<RookKit, 'move' | 'hurt' | 'put' | 'act'> {
  /** You're held where you stand, for so long. */
  hold(sec: number): void;
  /** The middle of the ring you're all in, and how far across it's safe to step. */
  ring: { x: number; z: number; r: number };
}
export const makeArb = (): ArbMind => ({ move: 'rest', t: 0, step: 0, wait: 0.5, last: 'rest', side: 1, turnIn: 2, beams: [], stars: [], bind: null, left: null, close: 0, phase: 1, spent: 0, sealing: false, ease: 1, seen: {}, lore: makeLore() });

export const LANCE_TELL = 1.0;
const LANCE_FAR = 30;
const LANCE_WIDE = 1.05;
const LANCE_FAN = 0.34;
export const STAR_TELL = 1.15;
export const STAR_WIDE = 2.7;
/** The seal follows you this long, then shuts this long after. */
const BIND_FOLLOW = 0.7;
export const BIND_TELL = 1.25;
export const BIND_WIDE = 2.6;
const HELD = 1.5;
export const LEFT_TELL = 0.75;
export const LEFT_WIDE = 3.8;
/** Shares of your health. */
const HARM = { lance: 0.14, star: 0.12, bind: 0.05, left: 0.13 };
const RIDE = 0.16;
const CLOSE = 4.6;

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** A blow of yours on her: what gets through. */
export function strikeArb(u: Unit, amount: number, cut?: number, more = 1): number {
  const m = u.rook!.arb!;
  if (m.spent > 0) amount *= 1.35;
  if (cut === undefined) return amount;
  // (No one special move settles it.)
  if (m.ridden?.key !== cut) m.ridden = { key: cut, dealt: 0 };
  const through = Math.min(amount, Math.max(0, u.maxHp * RIDE * more - m.ridden.dealt));
  m.ridden.dealt += through;
  return through;
}
/** Whatever she had in hand, gone. */
export function calmArb(u: Unit) {
  Object.assign(u.rook!.arb!, { move: 'rest', t: 0, wait: 1.2, beams: [], stars: [], bind: null, left: null, close: 0, next: undefined });
  Object.assign(u, { state: 'move', timer: 0, brace: 0 });
}

/** One step of her. Returns the move she's just shown you for the first time, if she has. */
export function stepArb(sim: Sim, u: Unit, dt: number, kit: ArbKit): ArbMove | null {
  const r = u.rook!;
  const m = r.arb!;
  const p = sim.player;
  const dx = p.x - u.x;
  const dz = p.z - u.z;
  const d = Math.hypot(dx, dz) || 1e-3;
  m.t += dt;
  m.spent = Math.max(0, m.spent - dt);
  u.y = sim.arena.heightAt(u.x, u.z) + (u.leap ?? 0);
  // (Nothing trips her up for long.)
  u.down = 0;
  u.stun = Math.max(0, Math.min(u.stun, 1.4) - dt);
  if (u.state !== 'move' && (u.timer -= dt) <= 0) u.state = 'move';
  if (r.role !== 'duel') {
    const to = Math.atan2(r.mark.x - u.x, r.mark.z - u.z);
    u.yaw += wrap(to - u.yaw) * Math.min(1, 6 * dt);
    return null;
  }

  // What's already been written comes to pass, whatever she's doing now.
  const hurt = (share: number, by: ArbMove) => {
    const had = whole(p);
    kit.hurt(share * m.ease, u);
    if (whole(p) < had) m.lore.told[by] = (m.lore.told[by] ?? 0) + 1;
  };
  for (const b of m.beams) {
    if ((b.t -= dt) > 0) continue;
    const ahead = (p.x - b.x) * Math.sin(b.yaw) + (p.z - b.z) * Math.cos(b.yaw);
    const off = Math.abs((p.x - b.x) * Math.cos(b.yaw) - (p.z - b.z) * Math.sin(b.yaw));
    if (ahead > 0 && ahead < LANCE_FAR && off < LANCE_WIDE && p.y - sim.arena.heightAt(p.x, p.z) < 2.4) hurt(HARM.lance, 'lances');
  }
  m.beams = m.beams.filter((b) => b.t > 0);
  for (const s of m.stars) if ((s.t -= dt) <= 0 && Math.hypot(p.x - s.x, p.z - s.z) < STAR_WIDE + 0.2) hurt(HARM.star, 'stars');
  m.stars = m.stars.filter((s) => s.t > 0);
  if (m.bind) {
    const b = m.bind;
    b.t += dt;
    if (b.t < BIND_FOLLOW) {
      const k = 1 - Math.exp(-7 * dt);
      b.x += (p.x - b.x) * k;
      b.z += (p.z - b.z) * k;
    }
    if (b.t >= BIND_TELL) {
      if (Math.hypot(p.x - b.x, p.z - b.z) < BIND_WIDE && p.y - sim.arena.heightAt(p.x, p.z) < 2.4) {
        hurt(HARM.bind, 'bind');
        kit.hold(HELD);
        m.next = 'stars';
        m.wait = Math.min(m.wait, 0.15);
      }
      m.bind = null;
    }
  }
  if (m.left && (m.left.t -= dt) <= 0) {
    if (Math.hypot(p.x - m.left.x, p.z - m.left.z) < LEFT_WIDE && p.y - sim.arena.heightAt(p.x, p.z) < 2.6) hurt(HARM.left, 'step');
    m.left = null;
  }

  if (u.stun > 0 || m.spent > 0) {
    if (m.move !== 'rest') Object.assign(m, { move: 'rest', t: 0, wait: 0.5 });
    return null;
  }
  const face = (rate = 8) => (u.yaw += wrap(Math.atan2(dx, dz) - u.yaw) * Math.min(1, rate * dt));
  let shown: ArbMove | null = null;
  const choose = (move: ArbMove) => {
    Object.assign(m, { move, t: 0, step: 0, last: move });
    m.lore.tried[move] = (m.lore.tried[move] ?? 0) + 1;
    if (!m.seen[move]) {
      m.seen[move] = true;
      shown = move;
    }
  };
  const rest = (time: number) => Object.assign(m, { move: 'rest', t: 0, wait: time * (m.phase === 3 ? 0.7 : m.phase === 2 ? 0.85 : 1) });
  const cast = (time: number, swing: number) => {
    Object.assign(u, { state: 'windup', timer: time, swing });
    u.blows++;
  };

  m.close = d < CLOSE ? m.close + dt : Math.max(0, m.close - dt * 0.5);
  if (m.move === 'idle' || m.move === 'rest') {
    face();
    // Ten paces off, walking round you.
    if ((m.turnIn -= dt) <= 0) {
      m.turnIn = 2 + sim.random() * 2.5;
      m.side = m.side === 1 ? -1 : 1;
    }
    const inward = Math.max(-1, Math.min(1, (d - 10) * 0.4));
    let gx = (-dz / d) * m.side + (dx / d) * inward;
    let gz = (dx / d) * m.side + (dz / d) * inward;
    const cx = kit.ring.x - u.x;
    const cz = kit.ring.z - u.z;
    const out = Math.hypot(cx, cz);
    if (out > kit.ring.r - 3) {
      gx += (cx / out) * 1.4;
      gz += (cz / out) * 1.4;
    }
    const l = Math.hypot(gx, gz) || 1;
    kit.move(u, (gx / l) * 2.7 * dt, (gz / l) * 2.7 * dt);
    u.moving = true;
    const w = sim.wits;
    if ((m.wait -= dt * (w?.winded ? 0.8 + 0.3 * m.phase : 1) * (1 + 0.6 * (sim.keen ?? 0))) > 0) return null;
    // (The better she knows you, the less time you get up close.)
    if (m.close > 0.8 - 0.12 * m.phase) choose('step');
    else if (m.next) {
      choose(m.next);
      m.next = undefined;
    } else {
      const still = (w?.still ?? 0) > 0.5;
      choose(
        weigh<ArbMove>(
          {
            lances: (m.phase === 1 ? 2 : 1.2) * (still ? 1.4 : 1) * (d < 7 ? 1.2 : 1),
            stars: (m.phase === 1 ? 1 : 2) * (still ? 1.6 : (w?.steady ?? 0) > 0.7 ? 1.4 : 1),
            bind: (m.phase === 1 ? 1 : 2) * (w?.winded ? 2 : 1) * (w?.busy ? 1.2 : 1),
          },
          m.last,
          m.lore,
          Math.min(1, 0.3 + 0.2 * m.phase + 0.2 * (sim.keen ?? 0)),
          sim.random,
        ),
      );
    }
  }
  if (m.move === 'lances') {
    // One fan, and (later on) another down the gaps in it.
    const fans = m.phase === 1 ? 1 : m.phase === 2 ? 2 : 3;
    const gap = 0.72;
    if (m.step < fans && m.t >= m.step * gap) {
      face(100);
      const n = m.phase === 1 ? 5 : 7;
      const first = u.yaw + (m.step % 2 ? LANCE_FAN / 2 : 0);
      for (let i = 0; i < n; i++) m.beams.push({ x: u.x, z: u.z, yaw: first + (i - (n - 1) / 2) * LANCE_FAN, t: LANCE_TELL });
      cast(LANCE_TELL, m.step ? 3 : 4);
      kit.act('arbiter.lances', 'light', { x: u.x, y: u.y, z: u.z, yaw: first, pow: n, rad: LANCE_FAN, targets: [u], color: WARN });
      m.step++;
    }
    if (m.t >= (fans - 1) * gap + LANCE_TELL) rest(1.3);
  } else if (m.move === 'stars') {
    face();
    const n = m.phase === 1 ? 7 : 10;
    const gap = 0.2;
    if (m.step === 0) cast(0.6, 3);
    if (m.step < n && m.t >= m.step * gap) {
      // Every third where you are, or where you're going; the rest anywhere about you.
      const i = m.step++;
      const lead = i % 6 === 3 ? 0.9 : 0;
      const a = sim.random() * Math.PI * 2;
      const far = i % 3 === 0 ? 0 : 3.2 + sim.random() * 5;
      const at = lead ? bound(sim, lead) : p;
      const x = at.x + Math.sin(a) * far;
      const z = at.z + Math.cos(a) * far;
      m.stars.push({ x, z, t: STAR_TELL });
      kit.act('arbiter.star', 'light', { x, y: sim.arena.heightAt(x, z), z, pow: 0, color: WARN });
    }
    if (m.t >= n * gap + 0.4) rest(1.1);
  } else if (m.move === 'bind') {
    face();
    if (m.step === 0) {
      m.step = 1;
      cast(0.7, 4);
      m.bind = { x: p.x, z: p.z, t: 0 };
      kit.act('arbiter.bind', 'light', { x: p.x, y: p.y, z: p.z, pow: 0, targets: [u], color: WARN });
    }
    if (m.t >= BIND_TELL + 0.1) rest(0.7);
  } else if (m.move === 'step') {
    if (m.step === 0) {
      m.step = 1;
      cast(0.3, 3);
    }
    if (m.t >= 0.28) {
      m.left = { x: u.x, z: u.z, t: LEFT_TELL };
      kit.act('arbiter.left', 'light', { x: u.x, y: u.y, z: u.z, pow: 0, color: WARN });
      // Across the ring from you.
      const a = Math.atan2(kit.ring.x - p.x, kit.ring.z - p.z) + (sim.random() - 0.5) * 1.2;
      kit.put(u, p.x + Math.sin(a) * 11, p.z + Math.cos(a) * 11);
      u.yaw = Math.atan2(p.x - u.x, p.z - u.z);
      kit.act('arbiter.flit', 'light', { x: u.x, y: u.y, z: u.z, pow: 0 });
      m.close = 0;
      rest(0.7);
    }
  }
  return shown;
}

// ---------------------------------------------------------------------------------------------------------------------
// What it all looks like: gold ink on the ground, and white light down it.
export const GOLD = '#ffd36a';
/** Where danger is about to be: warm, so it's never taken for one of your own circles. */
const WARN = '#ff9a3a';
const who = () => st.c.victims[0]?.u;

defineAct('arbiter.lances', LANCE_TELL + 0.6, () => {
  const { ax: x, az: z, yaw, pow: n, rad: fan } = st.c as { ax: number; az: number; yaw: number; pow: number; rad: number };
  const y = ground(x, z);
  const T = LANCE_TELL;
  if (on(0)) sound('charge', x, z, 60, 0.6);
  const live = !who() || who().rook?.role === 'duel';
  for (let i = 0; i < n; i++) {
    const a = yaw + (i - (n - 1) / 2) * fan;
    const sx = x + Math.sin(a) * 1.4;
    const sz = z + Math.cos(a) * 1.4;
    const tx = x + Math.sin(a) * LANCE_FAR;
    const tz = z + Math.cos(a) * LANCE_FAR;
    if (st.t < T && live) {
      const k = seg(0, T);
      propTo(i, 'beam', sx, y + 0.14, sz, tx, ground(tx, tz) + 0.14, tz, 0.07 + 0.13 * k, 0.4 + 0.6 * k, st.c.color).m = 2;
    } else if (live && during(T, T + 0.3)) {
      const k = seg(T, T + 0.3);
      propTo(i, 'beam', sx, y + 1.1, sz, tx, ground(tx, tz) + 1.1, tz, 0.75 * (1 - k * k), 1 - k, GOLD).m = 2;
      if (on(T)) {
        floor('light', x + Math.sin(a) * 10, z + Math.cos(a) * 10, 3, 0.4, { color: GOLD });
        for (let s = 0; s < 2; s++) sparks(x + Math.sin(a) * (6 + s * 9), y + 1, z + Math.cos(a) * (6 + s * 9), 5, 6, { life: 0.4, size: 0.24, color: '#ffffff', fadeTo: GOLD, gravity: 4, drag: 2 });
      }
    }
  }
  if (!on(T) || !live) return;
  light(x, y + 2, z, 11, 26, 0.25, GOLD);
  shake(0.35 * felt(x, z));
  sound('cast_light', x, z, 80, 1);
  sound('hit_spell', x, z, 60, 0.7);
});
defineAct('arbiter.star', STAR_TELL + 0.6, () => {
  const { ax: x, ay: y, az: z } = st.c;
  const T = STAR_TELL;
  if (st.t < T) {
    const k = seg(0, T);
    prop(0, 'circle', x, y + 0.1, z, STAR_WIDE, 0.35 + 0.65 * k, st.c.color);
    prop(1, 'circle', x, y + 0.12, z, STAR_WIDE * lerp(2, 1, k), 0.55 * k, '#ffe6b0');
    const f = seg(T - 0.45, T);
    if (f > 0) {
      const s = propTo(2, 'fallstar', x - 7 * (1 - f), lerp(y + 26, y + 0.6, f), z - 4 * (1 - f), x, y + 0.5, z, 1.5, Math.min(1, f * 4), GOLD);
      s.h = 14;
      s.m = st.t * 9;
    }
  }
  if (!on(T)) return;
  floor('burst', x, z, 6, 0.4, { grow: 1.3, color: GOLD });
  ringOut(x, z, 1, 7, 0.35, { color: GOLD });
  sparks(x, y + 0.5, z, 12, 8, { life: 0.5, size: 0.28, color: '#ffffff', fadeTo: GOLD, gravity: 9, drag: 1.5 });
  scorch(x, z, 1.4);
  light(x, y + 2, z, 7, 16, 0.22, GOLD);
  shake(0.25 * felt(x, z));
  sound('hit_spell', x, z, 60, 0.7);
});
defineAct('arbiter.bind', BIND_TELL + 1.7, () => {
  const u = who();
  const b = u?.rook?.arb?.bind;
  const T = BIND_TELL;
  // (It follows you, then stops: and there it stays.)
  if (b) {
    st.c.mem[0] = b.x;
    st.c.mem[1] = b.z;
  }
  const x = st.c.mem[0] ?? st.c.ax;
  const z = st.c.mem[1] ?? st.c.az;
  const y = ground(x, z);
  if (on(0)) sound('shimmer', x, z, 60, 0.8);
  if (st.t < T) {
    if (!b) return;
    const set = st.t > BIND_FOLLOW;
    prop(0, 'circle', x, y + 0.1, z, BIND_WIDE, set ? 1 : 0.55, set ? '#ff6a3a' : st.c.color);
    prop(1, 'circle', x, y + 0.14, z, BIND_WIDE * lerp(1.8, 1, seg(BIND_FOLLOW, T)), 0.5, GOLD);
    if (on(BIND_FOLLOW)) sound('block', x, z, 50, 0.8);
    return;
  }
  if (on(T)) {
    ringOut(x, z, 1, 6, 0.3, { color: GOLD });
    light(x, y + 1, z, 7, 14, 0.25, GOLD);
    sound('clang_big', x, z, 50, 0.6);
    st.c.mem[2] = (st.p.bound ?? 0) > 0 ? 1 : 0;
  }
  if (!st.c.mem[2] || (st.p.bound ?? 0) <= 0) return;
  // Held: chains of light up out of the seal.
  const k = Math.min(1, (st.p.bound ?? 0) * 3);
  prop(0, 'circle', x, y + 0.1, z, BIND_WIDE * 0.7, k, GOLD);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.5;
    propTo(1 + i, 'chain', x + Math.sin(a) * 2, y + 0.1, z + Math.cos(a) * 2, st.p.x, st.p.y + 1.1, st.p.z, 0.2, k, GOLD).h = 0.12;
  }
});
defineAct('arbiter.left', LEFT_TELL + 0.6, () => {
  const { ax: x, ay: y, az: z } = st.c;
  const T = LEFT_TELL;
  if (on(0)) {
    sound('blink', x, z, 50, 0.9);
    sparks(x, y + 1.2, z, 16, 5, { life: 0.5, size: 0.3, color: '#ffffff', fadeTo: GOLD, gravity: -1, drag: 3 });
    card({ tile: 'glint', x, y: y + 1.3, z, size: 4, life: 0.3, hot: 1, color: GOLD });
  }
  if (st.t < T) {
    const k = seg(0, T);
    prop(0, 'circle', x, y + 0.1, z, LEFT_WIDE * easeOut(seg(0, 0.15)), 0.5 + 0.5 * k, st.c.color);
    prop(1, 'circle', x, y + 0.13, z, LEFT_WIDE * k, 0.7, '#ffe6b0');
  }
  if (!on(T)) return;
  floor('burst', x, z, 9, 0.45, { grow: 1.2, color: GOLD });
  ringOut(x, z, 1, 11, 0.4, { color: GOLD });
  light(x, y + 2, z, 10, 22, 0.28, GOLD);
  shake(0.4 * felt(x, z));
  sound('explosion', x, z, 70, 0.7);
});
/** She's somewhere: a stroke of light, and there she is. */
defineAct('arbiter.flit', 0.5, () => {
  const { ax: x, ay: y, az: z } = st.c;
  const k = seg(0, 0.4);
  if (k < 1) prop(0, 'pillar', x, y, z, 0.8 * (1 - k), 0.8 * (1 - k), GOLD).h = 9;
  if (on(0)) ringOut(x, z, 0.5, 5, 0.35, { color: GOLD });
});
export const ARB_ARRIVE = 1.5;
defineAct('arbiter.arrive', ARB_ARRIVE + 0.9, () => {
  const { ax: x, ay: y, az: z } = st.c;
  const T = ARB_ARRIVE;
  if (on(0)) sound('portal_open', x, z, 90, 1);
  if (st.t < T) {
    const k = seg(0, T);
    prop(0, 'circle', x, y + 0.1, z, 5 * easeOut(seg(0, 0.5)), 0.5 + 0.5 * k, GOLD);
    prop(1, 'circle', x, y + 9 - 5 * k, z, 3.4, 0.8 * k, '#fff3cf');
    prop(2, 'pillar', x, y, z, 0.6 + 1.4 * k, 0.7 * k, GOLD).h = 40;
  }
  if (!on(T)) return;
  ringOut(x, z, 2, 22, 0.7, { color: GOLD });
  floor('burst', x, z, 12, 0.6, { color: GOLD });
  card({ tile: 'glint', x, y: y + 2, z, size: 9, life: 0.4, hot: 1, color: GOLD });
  sparks(x, y + 1, z, 30, 9, { life: 0.9, size: 0.34, color: '#ffffff', fadeTo: GOLD, gravity: 1, drag: 2.4 });
  light(x, y + 3, z, 14, 34, 0.5, GOLD);
  shake(0.5 * felt(x, z));
  sound('cast_light', x, z, 110, 1);
});
/** A dome over the ring that no sound gets out of, for as long as she's there (siege.ts says till when). */
const HUSH_RISE = 1.6;
const HUSH_FALL = 1.2;
defineAct('arbiter.hush', 1e5, () => {
  const { ax: x, ay: y, az: z, mem } = st.c;
  const s = st.sim.battle?.siege;
  const u = who();
  if (on(0) && u) {
    sound('shimmer', u.x, u.z, 90, 1);
    sound('cast_light', x, z, 110, 0.8);
    ringOut(u.x, u.z, 1, 8, 0.5, { color: GOLD });
  }
  // (Just outside the ring you're kept in, and in front of the first of the soldiers; wider once it is.)
  const to = (s?.r ?? 17) + 1.3;
  mem[1] = mem[1] ? mem[1] + (to - mem[1]) * 0.03 : to;
  if (!s?.hushed && !mem[0]) {
    mem[0] = st.t;
    sound('blink', x, z, 90, 0.8);
  }
  const gone = mem[0] ? Math.min(1, (st.t - mem[0]) / HUSH_FALL) : 0;
  if (gone >= 1) {
    st.c.t = 1e5;
    return;
  }
  if (u && st.t < HUSH_RISE && s?.hushed) prop(1, 'orb', u.x, u.y + 2.9, u.z, 0.35 * Math.sin(Math.PI * seg(0, HUSH_RISE)), 1, GOLD);
  const p = prop(0, 'hush', x, y, z, mem[1] * easeOut(seg(0.15, HUSH_RISE)) * (1 + 0.08 * gone), (1 - gone) * seg(0.1, 0.5), GOLD);
  // (Bright as it goes up and as it goes; faint while there's a fight on under it.)
  p.k = Math.max(1 - seg(HUSH_RISE, HUSH_RISE + 2.5), Math.sin(Math.PI * gone));
});
/** And gone, by a door of light. */
defineAct('arbiter.leave', 1.5, () => {
  const { ax: x, ay: y, az: z } = st.c;
  if (on(0)) sound('portal_open', x, z, 80, 0.9);
  const k = Math.min(1, st.t / 0.4) * (1 - seg(1, 1.4));
  if (k > 0) {
    prop(0, 'circle', x, y + 0.1, z, 3.6 * k, k, GOLD);
    prop(1, 'pillar', x, y, z, 1.5 * k, 0.85 * k, GOLD).h = 26;
  }
  if (on(0.6)) {
    sparks(x, y + 1.3, z, 26, 6, { life: 0.8, size: 0.3, color: '#ffffff', fadeTo: GOLD, gravity: -4, drag: 2 });
    sound('blink', x, z, 60, 1);
  }
});

/** Her seal: how long it takes to come down, how far it reaches, and how wide the ward is that keeps it off. */
export const SEAL_TIME = 5.2;
export const SEAL_WIDE = 25;
export const WARD_WIDE = 4.6;
defineAct('arbiter.seal', SEAL_TIME + 1.6, () => {
  const u = who();
  const { ax: x, ay: y, az: z } = st.c;
  const T = SEAL_TIME;
  if (st.t < T) {
    // (Broken off: you've been knocked out of it.)
    if (!u?.rook?.arb?.sealing) return;
    const k = seg(0, T);
    if (on(0)) {
      sound('charge', x, z, 160, 1);
      sound('rumble', x, z, 160, 1);
    }
    dusk(0.55 * Math.min(1, st.t), '#1d1230');
    // Written across the ground, ring by ring, and again on the sky, coming down.
    prop(0, 'circle', x, y + 0.12, z, SEAL_WIDE * easeOut(seg(0, 1.1)), 0.45 + 0.55 * k, WARN);
    prop(1, 'circle', x, y + 0.16, z, SEAL_WIDE * 0.62 * easeOut(seg(0.3, 1.3)), 0.7 * seg(0.3, 1), GOLD);
    prop(2, 'circle', x, y + 0.2, z, SEAL_WIDE * k, 0.8, '#fff3cf');
    const up = lerp(34, 15, k * k);
    prop(3, 'circle', x, y + up, z, 20 * easeOut(seg(0.2, 1.4)), 0.95 * seg(0.2, 1), GOLD);
    prop(4, 'circle', x, y + up + 4, z, 12 * easeOut(seg(0.6, 1.8)), 0.95 * seg(0.6, 1.4), '#fff3cf');
    prop(5, 'orb', u.x, u.y + 3.6, u.z, 0.4 + 1.3 * k, 1, GOLD);
    beats(0.8, T, 16, (i) => {
      const a = rnd(i, 1) * Math.PI * 2;
      const r = 6 + rnd(i, 2) * (SEAL_WIDE - 8);
      const px = x + Math.sin(a) * r;
      const pz = z + Math.cos(a) * r;
      card({ tile: 'column', x: px, y: ground(px, pz), z: pz, size: 2, tall: 8, life: 0.4, face: 'stand', hot: 0.8, color: GOLD });
      sound('shimmer', px, pz, 70, 0.4 + 0.5 * k);
    });
    beats(T - 3, T, 3, () => sound('drum', st.p.x, st.p.z, 60, 1));
    return;
  }
  if (on(T) && u?.rook?.arb?.sealing !== undefined) st.c.mem[0] = u.rook!.arb!.sealing || u.rook!.arb!.spent > 0 ? 1 : 0;
  if (!st.c.mem[0]) return;
  const k = seg(T, T + 0.9);
  if (k < 1) {
    prop(0, 'pillar', x, y, z, SEAL_WIDE * (0.75 + 0.25 * easeOut(k)), 0.85 * (1 - k) ** 1.4, GOLD).h = 70;
    prop(1, 'dome', x, y, z, lerp(3, SEAL_WIDE * 1.1, easeOut(k)), 1 - k, '#fff3cf');
  }
  if (!on(T)) return;
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4;
    const r = 3 + (i / 22) * (SEAL_WIDE - 4);
    const px = x + Math.sin(a) * r;
    const pz = z + Math.cos(a) * r;
    if (Math.hypot(px - st.p.x, pz - st.p.z) < WARD_WIDE) continue;
    card({ tile: 'column', x: px, y: ground(px, pz), z: pz, size: 4, tall: 7, life: 0.5 + rnd(i) * 0.3, face: 'stand', hot: 1, color: GOLD });
    if (i % 3 === 0) sparks(px, y + 0.6, pz, 8, 11, { life: 0.8, size: 0.36, color: '#ffffff', fadeTo: GOLD, gravity: 8, drag: 1 });
  }
  ringOut(x, z, 4, SEAL_WIDE * 2.6, 0.8, { color: GOLD });
  light(x, y + 8, z, 22, 70, 0.7, GOLD);
  shake(1.3);
  sound('explosion', x, z, 200, 1);
  sound('boom', x, z, 200, 1);
  sound('cast_light', x, z, 200, 1);
});
/** Perrin's ward: the storm, wrapped round as far as they can stretch it. */
defineAct('rook.shelter', SEAL_TIME + 1.1, () => {
  const u = who();
  const T = SEAL_TIME;
  if (!u || u.rook?.role !== 'still') return;
  const { x, y, z } = u;
  const k = easeOut(seg(0, 0.6)) * (1 - seg(T + 0.5, T + 1.05));
  if (on(0)) sound('cast_lightning', x, z, 80, 1);
  prop(0, 'circle', x, y + 0.18, z, WARD_WIDE * k, 1, '#a57cff');
  prop(1, 'dome', x, y, z, WARD_WIDE * k, st.t < T ? 0.5 + 0.12 * Math.sin(st.t * 9) : 0.95, STORM);
  // (To be seen from wherever you are.)
  if (st.t < T) prop(2, 'pillar', x, y, z, 0.8, 0.6 * k, STORM).h = 30;
  beats(0.4, T + 0.6, 20, (i) => {
    const a = rnd(i, 3) * Math.PI * 2;
    jolt(x + Math.sin(a) * WARD_WIDE * 0.95, y + 0.4 + rnd(i, 4) * 1.8, z + Math.cos(a) * WARD_WIDE * 0.95, 0.7, i);
  });
  if (on(T)) {
    strike(x, y, z, 26, 0.6, 0.4, 3);
    ringOut(x, z, WARD_WIDE, WARD_WIDE * 2.6, 0.5, { color: STORM });
    sound('block', x, z, 90, 1);
  }
});
