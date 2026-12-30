/* Parasite, thrown: something squirming in your hand, off across the field mouth first, and on to him. If it gets in there's a
   coil of it round him from then on (parasiteview.ts); if it doesn't it drops off, curls up, and that's that. (What it does to
   him is in parasite.ts.) */
import { card, clamp01, defineAct, on, propTo, seg, shake, sm, sound, sparks, st } from './cutaway';
import { casting, hand, ringOut, smoke } from './spells';

const VIOLET = '#b03bd6';
const DARK = '#3a0f4d';
/** When it leaves your hand, and how fast it goes. */
const THROWN = 0.3;
const FAST = 21;
const END = 3;

defineAct('parasite', END, () => {
  const { c, p, kit, t } = st;
  const m = c.mem;
  const u = c.victims[0]?.u;
  if (on(0)) {
    casting(0.9, 'swirl');
    sound('cast_dark', p.x, p.z, 50, 0.7);
    m.push(p.x, p.y, p.z, THROWN + Math.min(1.1, Math.max(0.28, c.dist / FAST)), -1);
  }
  if (!u) return;
  const lands = m[3]!;
  const from = t < THROWN ? hand() : { x: m[0]!, y: m[1]!, z: m[2]! };
  if (t < THROWN) [m[0], m[1], m[2]] = [from.x, from.y, from.z];
  const chest = u.y + 1.15 * u.def.scale;
  if (t < THROWN) {
    // In your hand: it'd rather be off.
    const pr = propTo(0, 'parasite', from.x, from.y + 0.15, from.z, u.x, chest, u.z, 0.75 * sm(seg(0.04, 0.2)), 1, VIOLET);
    Object.assign(pr, { k: 0, m: 1 });
    return;
  }
  if (on(THROWN)) {
    sound('cast_whoosh', from.x, from.z, 40, 0.6);
    sparks(from.x, from.y, from.z, 8, 4, { life: 0.4, size: 0.2, color: VIOLET, fadeTo: DARK, gravity: 5, drag: 2 });
  }
  if (t < lands) {
    // (After him, wherever he goes: over in an arc, and longer the faster it's going.)
    const at = (h: number) => ({ x: from.x + (u.x - from.x) * h, y: from.y + (chest - from.y) * h + Math.min(3.2, c.dist * 0.16) * 4 * h * (1 - h), z: from.z + (u.z - from.z) * h });
    const h = clamp01((t - THROWN) / (lands - THROWN));
    const a = at(h);
    const b = at(h + 0.03);
    const pr = propTo(0, 'parasite', a.x, a.y, a.z, b.x, b.y, b.z, 0.95, 1, VIOLET);
    Object.assign(pr, { k: 0, m: 1 });
    if (Math.floor(t * 40) !== Math.floor((t - st.dt) * 40)) sparks(a.x, a.y, a.z, 2, 0.8, { life: 0.5, size: 0.3, color: VIOLET, fadeTo: DARK, gravity: 1, drag: 2 });
    return;
  }
  if (m[4] < 0) {
    // There: does it take?
    const took = kit.infect(u, c.pow ?? 0);
    m[4] = took ? 1 : 0;
    m.push(t, u.x + (p.x - u.x) * 0.06, chest, u.z + (p.z - u.z) * 0.06);
    if (took) {
      const s = u.def.scale;
      sound('burrow', u.x, u.z, 60, 1);
      shake(0.18);
      ringOut(u.x, u.z, 0.6 * s, 3 * s, 0.5, { color: VIOLET });
      sparks(u.x, chest, u.z, 22, 6, { life: 0.6, size: 0.26, color: VIOLET, fadeTo: DARK, gravity: 6, drag: 2 }, true);
      for (let i = 0; i < 3; i++) card({ tile: 'swirl', x: u.x, y: chest + (i - 1) * 0.35 * s, z: u.z, size: (1.7 + 0.4 * i) * s, grow: 0.35, life: 0.45 + 0.08 * i, spin: 9, rot: i * 2, hot: 0.2, color: VIOLET });
    } else {
      sound('poof', u.x, u.z, 40, 0.6);
      sparks(u.x, chest, u.z, 6, 3, { life: 0.4, size: 0.2, color: '#8a7f8e', fadeTo: '#4a4150', gravity: 8, drag: 2, glow: false });
    }
  }
  if (m[4] > 0) return void (t > m[5] + 0.7 && (c.t = c.dur));
  // It doesn't: off him, down on the grass, and curled up there till there's nothing of it.
  const [was, x, y, z] = m.slice(5) as number[];
  const out = t - was;
  const back = Math.hypot(p.x - u.x, p.z - u.z) || 1;
  const dir = { x: (p.x - u.x) / back, z: (p.z - u.z) / back };
  const far = Math.min(1, out / 0.55);
  const gx = x + dir.x * 1.1 * far;
  const gz = z + dir.z * 1.1 * far;
  const floor = kit.ground(gx, gz) + 0.12;
  const gy = Math.max(floor, y + 1.6 * out - 8.5 * out * out);
  const gone = sm(clamp01((out - 1.1) / 0.5));
  if (gone < 1) {
    const pr = propTo(0, 'parasite', gx, gy, gz, gx + dir.z, gy, gz - dir.x, 0.9 * (1 - gone), 1, VIOLET);
    Object.assign(pr, { k: 0.05 + 0.95 * sm(clamp01((out - 0.3) / 0.6)), m: 1 - clamp01(out / 0.6) });
  }
  if (out >= 1.2 && out - st.dt < 1.2) smoke(gx, gy, gz, 0.8, 2, 0.6, 5, DARK);
  if (out > 1.7) c.t = c.dur;
});
