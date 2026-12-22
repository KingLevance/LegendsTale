/* Lattice Ward: what's felt and heard of the shield of hexagons, and what it throws back. (Its rules are in lattice.ts, and
   the hexagons themselves are drawn by latticeview.ts.) */
import { card, defineAct, light, on, punch, rnd, shake, sound, sparks, st, streak } from './cutaway';
import { felt, floor, ringOut } from './spells';

const PALE = '#e8fbff';
const CYAN = '#6fd8ff';
const VIOLET = '#9a7bff';
const ROSE = '#ff7fa6';

defineAct('latticeward', 0.8, () => {
  if (!on(0)) return;
  const p = st.p;
  st.kit.lattice(st.c.pow!);
  const x = p.x + Math.sin(st.c.yaw) * 0.95;
  const z = p.z + Math.cos(st.c.yaw) * 0.95;
  floor('ripples', p.x, p.z, 0.9, 0.45, { grow: 3, alpha: 0.7, color: CYAN });
  card({ tile: 'flare', x, y: p.y + 1.65, z, size: 2.2, grow: 1.5, life: 0.2, hot: 1, color: PALE });
  light(x, p.y + 1.6, z, 3, 9, 0.35, CYAN);
  sound('shimmer', p.x, p.z, 50, 1);
  sound('cast_ice', p.x, p.z, 50, 0.45);
});

/** A blow on it: a plate of it (`rad` 0) or the ball (1); a heavy one (`count` 2) is felt. */
defineAct('lattice.hit', 0.5, () => {
  if (!on(0)) return;
  const c = st.c;
  const big = c.count! > 1;
  card({ tile: 'flare', x: c.ax, y: c.ay, z: c.az, size: big ? 2.8 : 1.5, grow: 1.6, life: 0.16, hot: 1, color: PALE });
  card({ tile: 'ripples', x: c.ax, y: c.ay, z: c.az, size: big ? 1.4 : 0.8, grow: 2.6, life: 0.3, face: 'yaw', yaw: c.yaw, hot: 0.8, color: CYAN });
  sparks(c.ax, c.ay, c.az, big ? 16 : 7, big ? 7 : 4.5, { life: 0.35, size: 0.18, color: '#ffffff', fadeTo: CYAN, drag: 3 });
  light(c.ax, c.ay, c.az, big ? 4 : 2, 8, 0.2, CYAN);
  if (big) {
    shake(0.35);
    // What there is of it splits, and streams away round either side.
    if (c.rad) for (let i = 0; i < 10; i++) {
      const side = i % 2 ? 1 : -1;
      // (Close round the skin of it, bend by bend.)
      const tilt = (rnd(i + 20) - 0.35) * 0.9;
      const at = (k: number) => {
        const a = c.yaw + side * k;
        const up = tilt * Math.min(1, k * 1.4);
        const r = 3.35 + 0.35 * Math.max(0, k - 1.2);
        return [c.px + Math.sin(a) * Math.cos(up) * r, c.py + 1 + Math.sin(up) * r, c.pz + Math.cos(a) * Math.cos(up) * r] as const;
      };
      const k0 = 0.1 + rnd(i) * 0.35;
      for (let j = 0; j < 5; j++) {
        const [x0, y0, z0] = at(k0 + j * 0.34);
        const [x1, y1, z1] = at(k0 + (j + 1) * 0.34);
        streak(x0, y0, z0, x1, y1, z1, 0.15 - j * 0.022, 0.2 + j * 0.045, i % 3 ? VIOLET : PALE);
      }
    }
  }
  sound(big ? 'clang_big' : 'block', c.ax, c.az, 45, big ? 0.7 : 0.5);
  sound('shimmer', c.ax, c.az, 40, 0.35);
});

/** A plate gives way. */
defineAct('lattice.break', 0.6, () => {
  if (!on(0)) return;
  const c = st.c;
  card({ tile: 'burst', x: c.ax, y: c.ay, z: c.az, size: 2.6, grow: 1.5, life: 0.2, hot: 1, color: PALE });
  sparks(c.ax, c.ay, c.az, 26, 7, { life: 0.6, size: 0.2, color: '#ffffff', fadeTo: CYAN, gravity: 9, drag: 1.5 });
  light(c.ax, c.ay, c.az, 5, 10, 0.3, CYAN);
  shake(0.5);
  punch(0.35);
  sound('hit_heavy', c.ax, c.az, 50, 0.7);
  sound('cast_ice', c.ax, c.az, 50, 1);
});

/** Struck just as it was cast: the plate goes back at them in pieces. */
defineAct('lattice.riposte', 0.7, () => {
  const c = st.c;
  const u = c.victims[0]?.u;
  const far = u ? 0 : 9;
  const tx = u ? u.x : c.ax + Math.sin(c.yaw) * far;
  const tz = u ? u.z : c.az + Math.cos(c.yaw) * far;
  const ty = u ? u.y + u.def.scale : c.ay;
  if (on(0)) {
    st.kit.stop(0.09);
    card({ tile: 'flare', x: c.ax, y: c.ay, z: c.az, size: 2.6, grow: 1.5, life: 0.14, hot: 0.8, color: PALE });
    card({ tile: 'cross', x: c.ax, y: c.ay, z: c.az, size: 3.6, grow: 1.5, life: 0.16, hot: 1, color: PALE });
    card({ tile: 'ripples', x: c.ax, y: c.ay, z: c.az, size: 1.6, grow: 3.4, life: 0.35, face: 'yaw', yaw: c.yaw, hot: 1, color: CYAN });
    ringOut(c.px, c.pz, 1, 8, 0.4, { color: CYAN, hot: 0.8 });
    light(c.ax, c.ay, c.az, 4, 12, 0.35, CYAN);
    shake(0.6);
    punch(0.7);
    sound('clang_big', c.ax, c.az, 60, 1);
    sound('shimmer', c.ax, c.az, 60, 1);
  }
  if (on(0.05)) {
    for (let i = 0; i < 16; i++) {
      const a = rnd(i) * 6.28;
      const r = 0.3 + rnd(i + 5) * 0.9;
      const x0 = c.ax + Math.cos(c.yaw) * Math.cos(a) * r;
      const z0 = c.az - Math.sin(c.yaw) * Math.cos(a) * r;
      const over = 1.05 + rnd(i + 11) * 0.35;
      const y0 = c.ay + Math.sin(a) * r;
      streak(x0, y0, z0, x0 + (tx - x0) * over, y0 + (ty - y0) * over, z0 + (tz - z0) * over, 0.1 + rnd(i + 3) * 0.12, 0.22, i % 4 ? PALE : VIOLET);
    }
    sound('cast_ice', c.ax, c.az, 60, 1);
  }
  if (on(0.11)) {
    if (u && u.state !== 'dead') {
      st.kit.hurt(u, c.pow!, false);
      st.kit.stun(u, 1.2);
      st.kit.shove(u, c.px, c.pz, 1.6);
    }
    for (const o of st.kit.foes(tx, tz, 2.6)) if (o !== u) st.kit.hurt(o, c.pow! * 0.35, false);
    card({ tile: 'impact', x: tx, y: ty, z: tz, size: 2.4, grow: 1.4, life: 0.18, hot: 0.9, color: PALE });
    sparks(tx, ty, tz, 24, 9, { life: 0.5, size: 0.22, color: '#ffffff', fadeTo: CYAN, gravity: 6, drag: 2 });
    shake(0.4 * felt(tx, tz));
    sound('hit_heavy', tx, tz, 60, 0.9);
  }
});

/** Held: the ball begins to close. */
defineAct('lattice.shut', 0.6, () => {
  const p = st.p;
  if (on(0)) {
    floor('ripples', p.x, p.z, 1.2, 0.5, { grow: 3, color: CYAN });
    light(p.x, p.y + 1.5, p.z, 4, 12, 0.5, CYAN);
    sound('shimmer', p.x, p.z, 60, 1);
  }
  if (on(0.3) && p.lattice?.held) {
    ringOut(p.x, p.z, 2.6, 5, 0.35, { color: CYAN });
    sound('block', p.x, p.z, 60, 0.7);
  }
});

/** The mana's gone: all of it comes down at once. */
defineAct('lattice.fail', 0.7, () => {
  if (!on(0)) return;
  const p = st.p;
  card({ tile: 'flare', x: p.x, y: p.y + 1.2, z: p.z, size: 7, grow: 1.5, life: 0.25, hot: 0.8, color: CYAN });
  sparks(p.x, p.y + 1.4, p.z, 40, 8, { life: 0.8, size: 0.24, color: '#ffffff', fadeTo: CYAN, gravity: 8, drag: 1.5 });
  shake(0.6);
  sound('cast_ice', p.x, p.z, 60, 1);
  sound('hit_heavy', p.x, p.z, 60, 0.8);
});

// Theirs.
defineAct('lattice.foehit', 0.4, () => {
  if (!on(0)) return;
  const c = st.c;
  card({ tile: 'ripples', x: c.ax, y: c.ay, z: c.az, size: 0.7, grow: 2.4, life: 0.28, face: 'yaw', yaw: c.yaw, hot: 0.8, color: ROSE });
  sparks(c.ax, c.ay, c.az, 6, 4.5, { life: 0.35, size: 0.18, color: '#ffffff', fadeTo: ROSE, drag: 3 });
  sound('block', c.ax, c.az, 40, 0.55);
});
defineAct('lattice.foebreak', 0.6, () => {
  if (!on(0)) return;
  const c = st.c;
  sparks(c.ax, c.ay, c.az, 22, 7, { life: 0.6, size: 0.22, color: '#ffffff', fadeTo: ROSE, gravity: 9, drag: 1.5 });
  light(c.ax, c.ay, c.az, 4, 9, 0.3, ROSE);
  if (!c.pow) return;
  card({ tile: 'burst', x: c.ax, y: c.ay, z: c.az, size: 3, grow: 1.5, life: 0.22, hot: 1, color: '#ffe6ee' });
  floor('ripples', c.ax, c.az, 1, 0.4, { grow: 3, color: ROSE });
  shake(0.4 * felt(c.ax, c.az));
  punch(0.3 * felt(c.ax, c.az));
  sound('hit_heavy', c.ax, c.az, 55, 0.8);
  sound('cast_ice', c.ax, c.az, 55, 1);
});
