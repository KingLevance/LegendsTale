/* Stormcage: Judgment Bolt coming in on Twin Thunderfangs (see duets.ts). The lines of lightning left hanging in the air are shut round
   everybody like a cage; and then the one bolt comes down into it, and can't get out. (fangs.ts has what comes before;
   current.ts what the lines are made of.) */
import { act, apart, bareHands, beats, bolt, camAt, card, chip, crater, crush, dark, each, easeIn, easeOut, fell, finish, flash, fling, frame, grip, ground, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, seg, seize, shake, showAll, slow, sm, sound, sparks, st, stand, tap, tumble, up, vein, vx, vz } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { FLAT, HUNG, stage, THROWN } from './moves8';
import { floor } from './spells';
import { flow, glide, type Stance } from './stance';

const TAU = Math.PI * 2;
const VOLT = '#38b6ff';
const VOLT_PALE = '#b8f0ff';
const STORM = '#a070ff';
const STORM_PALE = '#e8d8ff';
const HUSH = '#05060f';

export const SC = {
  shut: 0.75, // a hand closed; and it closes
  low: 1.3, // hung over the land, the caster under it
  call: 1.75,
  bolt: 2.55, // the one bolt; and in it goes
  round: 2.75, // from line to line
  full: 6.05, // white
  drop: 6.75,
  blow: 6.92,
  clear: 8.1,
  end: 10.2,
};

const DRAWN: Partial<Stance> = { lean: -0.15, twist: -0.95, r: [-0.45, -0.1, -0.9], l: [0.2, 0.45, 0.8], rf: [-0.15, -0.8, -0.35], lf: [0.2, -0.95, 0.15], hang: 1, nod: -0.75, look: 0.35 };
const GRASPED: Partial<Stance> = { lean: 0.15, twist: 0.35, r: [0.05, 0.25, 0.9], l: [0.55, -0.4, -0.3], rf: [-0.15, -0.6, 0.45], lf: [0.2, -0.95, -0.1], hang: 1, nod: -0.35 };
const LANDED: Partial<Stance> = { drop: 0.7, lean: 0.6, r: [-0.6, -0.55, 0.45], l: [0.55, -0.5, 0.5], rf: [-0.55, 0, 0.35], lf: [0.5, 0, -0.5], nod: -0.6 };
const LOOKED: Partial<Stance> = { drop: 0.12, lean: -0.05, r: [-0.4, -0.85, 0.2], l: [0.4, -0.85, 0.2], rf: [-0.42, 0, 0.2], lf: [0.42, 0, -0.2], nod: -0.45 };
/** Two fingers up at the sky; and what's up there, held in both hands. */
const CALLED: Partial<Stance> = { drop: 0.15, lean: -0.15, twist: 0.15, r: [-0.12, 0.98, 0.2], l: [0.45, -0.75, 0.1], rf: [-0.45, 0, 0.25], lf: [0.45, 0, -0.25], nod: -0.5 };
const HELD: Partial<Stance> = { drop: 0.42, lean: -0.05, r: [-0.32, 0.55, 0.65], l: [0.32, 0.55, 0.65], rp: 0.5, lp: 0.5, rf: [-0.6, 0, 0.25], lf: [0.6, 0, -0.25], nod: -0.4 };
const SQUEEZED: Partial<Stance> = { drop: 0.55, lean: 0.1, r: [-0.1, 0.45, 0.6], l: [0.1, 0.45, 0.6], rf: [-0.62, 0, 0.25], lf: [0.62, 0, -0.25], nod: -0.35 };
const DROPPED: Partial<Stance> = { drop: 0.72, lean: 0.75, r: [-0.15, -0.85, 0.45], l: [0.6, 0.2, -0.55], rf: [-0.6, 0, 0.4], lf: [0.6, 0, -0.5], nod: -0.3 };
const RISEN: Partial<Stance> = { drop: 0.06, r: [-0.36, -0.88, 0.1], l: [0.36, -0.88, 0.1], rf: [-0.36, 0, 0.15], lf: [0.36, 0, -0.12], nod: -0.05 };
/** The last of it shaken off a hand. */
const SHAKEN: Partial<Stance> = { ...RISEN, r: [-0.62, -0.45, 0.45], twist: 0.1, look: -0.35, nod: 0.15 };

/** The cage: its corners, on a ball one across from the middle, and which are joined to which. (Twelve of them, pulled about, so it's
    nothing you'd have made on purpose.) */
const CORNERS: [number, number, number][] = (() => {
  const g = (1 + Math.sqrt(5)) / 2;
  const w = Math.hypot(1, g);
  const all: [number, number, number][] = [[0, 1, g], [0, 1, -g], [0, -1, g], [0, -1, -g], [1, g, 0], [-1, g, 0], [1, -g, 0], [-1, -g, 0], [g, 0, 1], [-g, 0, 1], [g, 0, -1], [-g, 0, -1]];
  const off = (i: number, k: number) => ((Math.abs(Math.sin(i * 12.9 + k * 78.2)) * 437.5) % 1) - 0.5;
  return all.map((p, i) => p.map((q, k) => q / w + 0.24 * off(i, k)) as [number, number, number]);
})();
/** What it's made of: rings of lightning, each right round it, and no two the same way up. Each by way of so many places on that ball. */
const RINGS: [number, number, number][][] = Array.from({ length: 6 }, (_, i) => {
  const off = (k: number) => ((Math.abs(Math.sin(i * 12.9 + k * 78.2)) * 437.5) % 1) - 0.5;
  // (Its axis: spread evenly over the half of a ball.)
  const y = 0.05 + (0.9 * i) / 5;
  const a = i * 2.4;
  const r = Math.sqrt(1 - y * y);
  const [nx, ny, nz] = [r * Math.cos(a), y, r * Math.sin(a)];
  const h = Math.hypot(nz, nx) || 1;
  const u = [nz / h, 0, -nx / h];
  const v = [ny * u[2], nz * u[0] - nx * u[2], -ny * u[0]];
  return Array.from({ length: 9 }, (_q, j) => {
    const b = (j / 9) * TAU;
    const out = 0.96 + 0.16 * off(j + 3);
    const up1 = 0.3 * off(j + 20);
    return [0, 1, 2].map((k) => (u[k] * Math.cos(b) + v[k] * Math.sin(b)) * out + [nx, ny, nz][k] * up1) as [number, number, number];
  });
});
/** The bolt's way round it: corner to corner, each time across the middle of it if it can; and when it gets to each. */
const TOP = CORNERS.reduce((b, p, i) => (p[1] > CORNERS[b][1] ? i : b), 0);
const ROUND: { at: number; to: number }[] = (() => {
  const out = [{ at: SC.round, to: TOP }];
  let gap = 0.42;
  let t = SC.round;
  let i = 1;
  while (t < SC.full) {
    const from = out[out.length - 1].to;
    // (Never to one it's only just come from, nor to its neighbours: a good way over.)
    let best = 0;
    let most = -1;
    for (let j = 0; j < 12; j++) {
      const d = Math.hypot(...CORNERS[from].map((q, k) => q - CORNERS[j][k]));
      const lately = out.slice(-4).some((o) => o.to === j) ? 0.6 : 0;
      const score = Math.min(1.75, d) - lately + 0.5 * ((Math.abs(Math.sin(i * 7.3 + j * 3.1)) * 91.7) % 1);
      if (j !== from && score > most) [best, most] = [j, score];
    }
    t += gap;
    gap = Math.max(0.034, gap * 0.885);
    out.push({ at: t, to: best });
    i++;
  }
  return out;
})();

/**
 * Stormcage. Up in the dark with the light drawn back to throw, the caster doesn't. They shut their hand; and every line that's hanging
 * there shuts with it, on everybody. It's hung over the land, turning, with the caster on the ground under it, two fingers up at the
 * cloud. The bolt comes down: in at the top, and it doesn't come out. It goes off the far side, and back, and off another, through
 * them each time, and faster, till there's no telling it from the cage, and the cage from the light. It's held there. Then it's
 * let go, and all of it comes down at once.
 */
function stormcage() {
  const { c, t, sx, cz, PX, PZ, g0, eye, tick, n } = stage();
  const fury = seg(SC.round, SC.full);
  c.color = t < SC.bolt ? VOLT : STORM;
  c.core = t < SC.bolt ? VOLT_PALE : STORM_PALE;
  bareHands();
  slow(t < SC.end - 0.9 ? 0.03 : 0.4);
  if (t < SC.end - 0.3) apart();
  showAll();
  const lit = seg(SC.blow, SC.blow + 0.25);
  const after = sm(seg(SC.clear - 0.3, SC.end - 0.6));
  dark(t < SC.low ? 0.45 : t < SC.blow ? 0.88 : lerp(0.45, 0.85, lit) * (1 - after), HUSH);

  const R = 5.4;
  const nowhere = t < SC.low;
  const HIGH = 15;
  // ---- Where it hangs: up in nowhere; over the land; and down.
  const fall = easeIn(seg(SC.drop, SC.blow));
  const my = nowhere ? g0 + 60 : g0 + lerp(HIGH + 0.35 * Math.sin(t * 1.4), 1.5, fall);
  const turn = 0.35 * t + 1.6 * fury * fury;
  const tight = 1 - 0.1 * sm(seg(SC.full - 0.2, SC.full + 0.2)) - 0.5 * fall;
  const corner = (i: number) => there(CORNERS[i], i);
  const there = (p: [number, number, number], i: number) => {
    // (Shut from however far out it was.)
    const late = 0.12 * rnd(i, 41);
    const k = nowhere ? easeOut(seg(SC.shut + late, SC.shut + 0.22 + late)) : 1;
    const r = R * tight * (1 + 1.9 * (1 - k) * (0.6 + 0.9 * rnd(i, 42)));
    const a = turn + (1 - k) * 0.9;
    const [x, z] = [p[0] * Math.cos(a) + p[2] * Math.sin(a), p[2] * Math.cos(a) - p[0] * Math.sin(a)];
    const y = p[1] * (t > SC.drop ? 1 + 2.2 * fall : 1);
    return { x: PX(0) + (sx * x + cz * z) * r, y: my + y * r, z: PZ(0) + (cz * x - sx * z) * r };
  };

  // ---- The caster.
  const [cd, ce] = [-10.5, 2.2];
  if (nowhere) {
    stand(PX(-6.6, 3.4), PZ(-6.6, 3.4), c.yaw + 0.42, my - 1.4 - ground(PX(-6.6, 3.4), PZ(-6.6, 3.4)));
    tumble(0.25 * (1 - seg(SC.shut - 0.1, SC.shut + 0.1)));
  } else {
    const down = seg(SC.low, SC.low + 0.22);
    stand(PX(cd, ce), PZ(cd, ce), c.yaw, 2.5 * (1 - easeIn(down)));
    tumble(0);
  }
  pose(flow(t, [[0, DRAWN], [SC.shut - 0.2, { ...DRAWN, twist: -1.15 }], [SC.shut, GRASPED], [SC.low, LANDED, 'cut'], [SC.low + 0.25, LANDED], [SC.call - 0.15, LOOKED], [SC.call + 0.12, CALLED], [SC.bolt + 0.05, CALLED], [SC.bolt + 0.35, HELD], [SC.full - 0.3, HELD], [SC.full + 0.1, SQUEEZED], [SC.drop - 0.05, SQUEEZED], [SC.drop + 0.08, DROPPED], [SC.clear, DROPPED], [SC.clear + 0.5, RISEN], [SC.clear + 0.85, SHAKEN], [SC.clear + 1.35, SHAKEN], [SC.clear + 1.7, RISEN]]));
  if (on(0)) {
    act('Idle', SC.end, true);
    sound('charge', st.p.x, st.p.z, 120, 0.8);
  }
  const p = st.p;
  const hand = grip();
  if (t < SC.shut + 0.15 || (t > SC.call && t < SC.drop + 0.1) || (t > SC.clear + 0.6 && t < SC.clear + 1.3)) {
    const s = t < SC.low ? 0.9 : t < SC.drop + 0.1 ? 0.55 : 0.3;
    if (tick(30)) {
      card({ tile: 'flare', x: hand.x, y: hand.y, z: hand.z, size: s * 1.4, life: 0.07, color: c.color, hot: 0.9, rot: rnd(n, 1) * TAU });
      if (n % 2 === 0) card({ tile: 'arcs', x: hand.x, y: hand.y, z: hand.z, size: s * 1.8, grow: 1.2, life: 0.09, color: c.core, hot: 0.8, rot: rnd(n, 2) * TAU });
    }
    light(hand.x, hand.y, hand.z, 2.6 * s, 5, 0.08, c.color);
  }
  if (on(SC.low + 0.2)) {
    sound('hit_heavy', p.x, p.z, 90, 0.8);
    card({ tile: 'puff', smoke: true, x: p.x, y: ground(p.x, p.z) + 0.2, z: p.z, size: 1.6, grow: 2.2, life: 0.6, color: '#8f8ba6', alpha: 0.5 });
  }

  // ---- The bolt: which way it's going.
  let leg = -1;
  for (let i = 0; i < ROUND.length - 1; i++) if (t >= ROUND[i].at) leg = i;
  const going = leg >= 0 && t < SC.full + 0.1;
  if (leg >= 0) for (let i = Math.max(0, leg - 1); i <= leg; i++) {
    if (!on(ROUND[i].at) || t > SC.full + 0.1) continue;
    const at = corner(ROUND[i].to);
    shake(0.28 + 0.4 * fury);
    if (i < 16 || i % 4 === 0) sound(i % 2 ? 'cast_lightning' : 'thunder', at.x, at.z, 150, 0.45 + 0.35 * fury);
    if (i < 14) {
      card({ tile: 'flare', ...at, size: 4.5, grow: 1.5, life: 0.18, hot: 1, color: STORM_PALE });
      card({ tile: 'arcs', ...at, size: 5, grow: 1.5, life: 0.2, hot: 0.9, color: STORM, rot: rnd(i, 3) * TAU });
      sparks(at.x, at.y, at.z, 12, 10, { life: 0.5, size: 0.3, color: '#ffffff', fadeTo: STORM, gravity: 8, drag: 1 });
    }
    if (i < 6) punch(0.3);
    // It goes through somebody, every time.
    if (c.victims.length) {
      const v = c.victims[i % c.victims.length];
      tap(v, 0.012);
      hitFx(vx(v), midY(v), vz(v), i < 14 ? 2.2 : 1.4, i % 2 ? VOLT : STORM);
    }
  }

  // ---- The cage.
  const show = t < SC.blow;
  const struck = going ? 1 - seg(ROUND[leg].at, ROUND[leg].at + 0.3) : 0;
  const white = sm(seg(SC.full - 0.5, SC.full));
  // (Finer from in among it, or there's nothing to be seen for it.)
  const near = t > SC.round + 0.9 && t < SC.round + 2.05 ? 0.42 : 1;
  if (show) RINGS.forEach((ring, i) => {
    const pts = ring.flatMap((q) => {
      const at = there(q, i);
      return [at.x, at.y, at.z];
    });
    // (Lit when it's struck, one after another; and all of them more and more.)
    const hit = leg >= 0 && (leg + i) % 3 === 0 ? struck : 0;
    // (Never so broad, for all that, that the glow of one runs into the next's: they'd be a white ball, and no cage.)
    const col = fury > 0.35 || hit > 0.4 ? STORM : VOLT;
    vein(pts, near * (0.26 + 0.3 * hit * (1 - 0.7 * fury) + 0.04 * white), col, { closed: true, seed: i + 10 * Math.floor(t * (5 + 8 * fury)), rough: 0.07, forks: 0.14 + 0.2 * fury, fade: 0.7 + 0.3 * hit - 0.25 * fury });
    vein(pts, near * (0.1 + 0.05 * fury), i % 2 ? VOLT_PALE : STORM_PALE, { closed: true, seed: 100 + i + 10 * Math.floor(t * 20), rough: 0.15, forks: 0.05, fade: 0.7 });
  });
  if (going) {
    // It, and the way it's just come: it's gone round before it's been seen to turn.
    const head = ROUND[leg];
    const [a, b] = [corner(head.to), corner(ROUND[leg + 1].to)];
    const k = easeOut(seg(head.at, head.at + Math.min(0.14, (ROUND[leg + 1].at - head.at) * 0.8)));
    const now = { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k) };
    const pts = [now.x, now.y, now.z];
    for (let q = leg; q >= Math.max(0, leg - 4); q--) {
      const o = corner(ROUND[q].to);
      pts.push(o.x, o.y, o.z);
    }
    vein(pts, near * (0.95 + 0.5 * fury), STORM, { seed: 300 + leg, rough: 0.05, end: 0.1, forks: 0.5 });
    vein(pts, near * 0.3, '#ffffff', { seed: 400 + Math.floor(t * 25), rough: 0.14, end: 0.12, forks: 0.2 });
    light(now.x, now.y, now.z, 9 + 10 * fury, 22, 0.08, STORM_PALE);
  }
  if (t > SC.round && t < SC.blow) {
    // All that's in it, filling up.
    const k = fury * fury + 1.1 * sm(seg(SC.full - 0.3, SC.full + 0.1));
    prop(1, 'orb', PX(0), my, PZ(0), R * tight * (0.25 + 0.42 * Math.min(1, k)), 0.55 * Math.min(1, k), STORM);
    if (tick(30)) card({ tile: 'light', x: PX(0), y: my, z: PZ(0), size: R * (2.2 + 1 * k), life: 0.08, hot: 0.1 + 0.1 * k, alpha: 0.2 + 0.05 * Math.min(1, k), color: STORM });
    light(PX(0), my - 3, PZ(0), 4 + 22 * k, 40, 0.08, STORM_PALE);
    if (t > SC.round + 1.2 && tick(16)) {
      // Feelers off it, down to the land.
      const a = rnd(n, 11) * TAU;
      const r = 3 + 9 * rnd(n, 12);
      const [x, z] = [PX(Math.sin(a) * r, Math.cos(a) * r), PZ(Math.sin(a) * r, Math.cos(a) * r)];
      if (rnd(n, 13) < 0.25 + 0.6 * fury) {
        const e = corner(n % 12);
        bolt(e.x, e.y, e.z, x, ground(x, z) + 0.1, z, 0.12 + 0.1 * fury, 0.12, VOLT_PALE);
        floor('crackle', x, z, 2.4, 0.4, { grow: 1.3, alpha: 0.8, color: STORM });
      }
    }
  }
  if (on(SC.shut)) {
    sound('chain', p.x, p.z, 130, 1);
    sound('cast_lightning', p.x, p.z, 130, 1);
  }
  if (on(SC.shut + 0.24)) {
    flash(0.35);
    shake(0.8);
    punch(0.6);
    sound('clang_big', PX(0), PZ(0), 150, 0.9);
    each((v) => {
      chip(v, 0.03);
      v.u.flash = Math.min(v.u.flash, 0.035);
    });
    for (let i = 0; i < 12; i++) {
      const at = corner(i);
      card({ tile: 'flare', ...at, size: 2, life: 0.2, hot: 1, color: VOLT_PALE });
      sparks(at.x, at.y, at.z, 6, 6, { life: 0.5, size: 0.22, color: '#ffffff', fadeTo: VOLT, gravity: 6, drag: 1.4 });
    }
  }

  // ---- The cloud; and what comes out of it.
  const SKY = 50;
  if (t > SC.low && t < SC.clear) {
    const k = sm(seg(SC.low, SC.bolt - 0.1)) * (1 - sm(seg(SC.blow + 0.2, SC.clear)));
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + 0.4;
      prop(2 + i, 'cloud', PX(Math.cos(a) * 9), g0 + SKY + i * 2, PZ(0, Math.sin(a) * 11), 34 - 5 * i, 0.55 * k * (1 - 0.6 * sm(seg(SC.round, SC.round + 0.8))), STORM).h = 0.12 + 0.2 * seg(SC.bolt - 0.35, SC.bolt) * (1 - seg(SC.bolt, SC.bolt + 0.5));
    }
    if (t > SC.call) prop(5, 'circle', PX(0), g0 + SKY - 4, PZ(0), 13 * easeOut(seg(SC.call, SC.call + 0.5)), 0.85 * (1 - seg(SC.bolt + 0.1, SC.bolt + 0.5)), STORM);
  }
  if (on(SC.call)) {
    sound('charge', p.x, p.z, 150, 1);
    sound('rumble', p.x, p.z, 150, 0.9);
  }
  beats(SC.call + 0.1, SC.bolt - 0.05, 6, (i) => {
    const a = rnd(i, 17) * TAU;
    const q = corner(i * 5 % 12);
    bolt(PX(Math.sin(a) * 6), g0 + SKY - 4, PZ(0, Math.cos(a) * 6), q.x, q.y, q.z, 0.14, 0.14, STORM_PALE);
    if (i % 2) sound('cast_lightning', PX(0), PZ(0), 130, 0.5);
  });
  if (t > SC.bolt && t < SC.bolt + 0.55) {
    const top = corner(TOP);
    const k = easeIn(seg(SC.bolt, SC.bolt + 0.07));
    const a = 1 - easeIn(seg(SC.bolt + 0.25, SC.bolt + 0.55));
    const w = propTo(6, 'wire', top.x + 1, g0 + SKY, top.z, top.x, lerp(g0 + SKY, top.y, k), top.z, 3.2 * (0.6 + 0.4 * a), a, STORM);
    Object.assign(w, { h: 0, k: 1, m: 0.3, nx: 3, nz: 0, ny: 0 });
  }
  if (on(SC.bolt + 0.07)) {
    const top = corner(TOP);
    frame(0.05, STORM_PALE);
    flash(0.6);
    shake(1.2);
    punch(0.9);
    sound('thunder', PX(0), PZ(0), 200, 1);
    card({ tile: 'flare', ...top, size: 16, grow: 1.3, life: 0.3, hot: 1, color: STORM_PALE });
    card({ tile: 'arcs', ...top, size: 13, grow: 1.4, life: 0.35, hot: 1, color: STORM });
    light(top.x, top.y, top.z, 24, 60, 0.5, STORM_PALE);
  }
  if (on(SC.full)) flash(0.4);

  // ---- Those caught.
  const shock1 = going ? 1 - seg(ROUND[leg].at, ROUND[leg].at + 0.25) : 0;
  each((v, i) => {
    v.u.yaw = c.yaw + Math.PI + 0.8 * Math.sin(i * 2.3);
    v.u.flash = Math.min(v.u.flash, 0.035);
    if (t >= SC.blow) {
      fell(v, SC.blow, 2.5, 0.8);
      return;
    }
    const a = i * 2.4 + 0.5 + turn * 0.6;
    const r = i ? Math.min(2.9, 0.95 * Math.sqrt(i) + 0.4) * tight : 0;
    const s = v.u.def.scale;
    const y = my - 1.1 * Math.min(s, 2.2) + (i ? 1.6 * Math.sin(i * 1.9) * tight * (1 - fall) : 0) + 0.12 * Math.sin(t * 1.9 + i) + 0.14 * shock1 * (rnd(n, i) - 0.5);
    const k = nowhere ? easeOut(seg(SC.shut, SC.shut + 0.2)) : 1;
    const far = i ? 1 + 2.4 * (1 - k) : 1;
    const [x, z] = [PX(Math.cos(a) * r * far, Math.sin(a) * r * far), PZ(Math.cos(a) * r * far, Math.sin(a) * r * far)];
    seize(v, x, y, z, 1 - 0.25 * Math.max(0, Math.min(1, s - 1.6)));
    v.y = Math.max(y, ground(x, z));
    v.roll = 0.3 * Math.sin(i * 2.1 + t);
    v.stance = flow(t, [[0, HUNG], [SC.shut + 0.2, THROWN], [SC.shut + 0.6, HUNG], [SC.round, HUNG]]);
    if (shock1 > 0.3 && n % 2) v.stance = { ...v.stance, ...FLAT, hang: 1 };
  });

  if (nowhere) {
    // The dark there is up there.
    const [x, z] = [PX(34, -7), PZ(34, -7)];
    prop(3, 'murk', x, my, z, 1, 1, '#2e2c44');
  }

  // ---- And down.
  if (on(SC.drop)) sound('dive', PX(0), PZ(0), 200, 1);
  if (t > SC.drop && t < SC.blow + 0.75) {
    const a = 1 - easeIn(seg(SC.blow + 0.3, SC.blow + 0.75));
    const w = propTo(6, 'wire', PX(0), g0 + SKY + 4, PZ(0), PX(0), t < SC.blow ? my : g0, PZ(0), (4.6 + 3.4 * easeOut(seg(SC.blow, SC.blow + 0.15))) * (0.35 + 0.65 * a), a, STORM);
    Object.assign(w, { h: 0, k: 1, m: 0.22, nx: 7, nz: 0, ny: 0 });
  }
  if (on(SC.blow)) {
    frame(0.09, '#f4ecff');
    impact(0.22);
    flash(1);
    punch(1.7);
    shake(2.3);
    lines(1);
    crush(PX(0), PZ(0), 14);
    crater(PX(0), PZ(0), 8.5);
    each((v, i) => {
      finish(v, 0.45);
      v.u.flash = Math.min(v.u.flash, 0.04);
      hitFx(vx(v), midY(v), vz(v), 3 * v.u.def.scale, i % 2 ? STORM : VOLT);
      fling(v, PX(0), PZ(0), 7 + (i % 3) * 2, 11 + (i % 2) * 3, 0.12);
    });
    card({ tile: 'column', x: PX(0), y: g0, z: PZ(0), size: 22, tall: 4, life: 0.5, face: 'stand', hot: 1, hold: 0.4, color: STORM, body: 0.5 });
    card({ tile: 'flare', x: PX(0), y: g0 + 3, z: PZ(0), size: 40, grow: 1.4, life: 0.4, hot: 1, color: '#ffffff' });
    shock(PX(0), PZ(0), 76, 1.1, 0, STORM_PALE);
    shock(PX(0), PZ(0), 50, 1.1, 0.1, STORM, 'ripples');
    shock(PX(0), PZ(0), 34, 1.2, 0.05, '#8f8ba6', 'puffRing');
    floor('arcs', PX(0), PZ(0), 26, 0.8, { grow: 1.4, hot: 1, color: STORM, body: 0.5, rot: rnd(5) * TAU });
    floor('crackle', PX(0), PZ(0), 24, 2.6, { grow: 1.3, rot: rnd(6) * TAU, alpha: 1, color: STORM, body: 0.4 });
    light(PX(0), g0 + 6, PZ(0), 34, 100, 1.1, STORM_PALE);
    // What it was made of, every way there is, over the ground.
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU + rnd(i, 51) * 0.3;
      let [x, z] = [PX(0), PZ(0)];
      for (let j = 1; j < 5; j++) {
        const [x2, z2] = [PX(Math.sin(a + (rnd(i, j) - 0.5) * 0.5) * j * 6, Math.cos(a + (rnd(i, j) - 0.5) * 0.5) * j * 6), PZ(Math.sin(a + (rnd(i, j) - 0.5) * 0.5) * j * 6, Math.cos(a + (rnd(i, j) - 0.5) * 0.5) * j * 6)];
        bolt(x, ground(x, z) + 0.35, z, x2, ground(x2, z2) + 0.35, z2, 0.5 - 0.08 * j, 0.45 + 0.05 * j, i % 2 ? VOLT_PALE : STORM_PALE);
        [x, z] = [x2, z2];
      }
    }
    for (let i = 0; i < 5; i++) sparks(PX(Math.cos(i * 1.3) * 4), g0 + 1, PZ(0, Math.sin(i * 1.3) * 4), 30, 20, { life: 1.3, size: 0.42, color: '#ffffff', fadeTo: i % 2 ? VOLT : STORM, gravity: 14, drag: 0.4 }, true);
    for (let i = 0; i < 12; i++) {
      const a = i * 0.52;
      card({ tile: 'smoke', smoke: true, x: PX(Math.sin(a) * 5, Math.cos(a) * 5), y: g0 + 1, z: PZ(Math.sin(a) * 5, Math.cos(a) * 5), size: 4, grow: 2.2, life: 1.6, delay: 0.08, vx: (sx * Math.sin(a) + cz * Math.cos(a)) * 9, vy: 2.5, vz: (cz * Math.sin(a) - sx * Math.cos(a)) * 9, color: '#6a6680', alpha: 0.5 });
    }
    sound('thunder', PX(0), PZ(0), 220, 1);
    sound('explosion', PX(0), PZ(0), 220, 1);
    sound('finisher', PX(0), PZ(0), 220, 1);
  }
  if (t > SC.blow + 0.4 && t < SC.end - 0.4 && tick(9)) {
    // Bits of it still about.
    const [a, r] = [rnd(n, 21) * TAU, 2 + 9 * rnd(n, 22)];
    const [x, z] = [PX(Math.sin(a) * r, Math.cos(a) * r), PZ(Math.sin(a) * r, Math.cos(a) * r)];
    const [x2, z2] = [x + (rnd(n, 23) - 0.5) * 4, z + (rnd(n, 24) - 0.5) * 4];
    bolt(x, ground(x, z) + 0.15, z, x2, ground(x2, z2) + 0.3, z2, 0.09, 0.14, n % 2 ? VOLT_PALE : STORM_PALE);
    light(x, g0 + 1, z, 4, 8, 0.1, STORM);
  }

  // ---- The shots.
  if (nowhere) {
    // Past the caster's shoulder; and it's shut.
    const k = sm(seg(0, SC.low));
    const [x, z] = [PX(-9.6 + 0.6 * k, 5.1 - 0.4 * k), PZ(-9.6 + 0.6 * k, 5.1 - 0.4 * k)];
    camAt(x, my + 0.7, z, PX(0, -0.6), my - 0.1, PZ(0, -0.6), 14, 0.03);
    key(4, '#c8ecff', 8);
  } else if (t < SC.bolt - 0.02) {
    // On the ground behind them, looking up: it; and the cloud.
    const k = sm(seg(SC.low, SC.bolt));
    const e = eye(cd - 3.6 - 0.6 * k, ce + 1.4, 1.1, 0.6);
    camAt(e.x, e.y, e.z, PX(-1), g0 + lerp(11, 17, k), PZ(-1), 26, 0.02);
    key(3.5, '#d8dcff', 8);
  } else if (t < SC.round + 0.9) {
    // Up beside it: where it goes in.
    const k = seg(SC.bolt, SC.round + 0.9);
    camAt(PX(-13 + 2 * k, -7), my + 2.6 - 3 * k, PZ(-13 + 2 * k, -7), PX(0), my + 1.4 - 1.2 * k, PZ(0), 16, 0.04);
  } else if (t < SC.round + 2.05) {
    // In there with them.
    const k = seg(SC.round + 0.9, SC.round + 2.05);
    const a = 0.6 + 0.9 * k;
    camAt(PX(-Math.cos(a) * 6.6, Math.sin(a) * 6.6), my - 1.2 + 1.4 * k, PZ(-Math.cos(a) * 6.6, Math.sin(a) * 6.6), PX(0), my, PZ(0), 18, -0.05 + 0.1 * k);
    key(2.5, STORM_PALE, 9);
  } else if (t < SC.full - 0.35) {
    // The caster under it, holding it.
    const k = seg(SC.round + 2.05, SC.full);
    const e = eye(cd + 4.2 - 0.5 * k, ce + 1.9, 0.8, 0.5);
    camAt(e.x, e.y, e.z, p.x, up(0.86), p.z, 6 - 3 * k, 0.03);
    key(3.5 + 5 * fury + 5 * shock1, STORM_PALE, 9);
    // (What's over them shows on the ground.)
    light(p.x + sx * 2, up(1) + 2, p.z + cz * 2, 4 + 14 * fury * shock1 + 6 * fury, 16, 0.06, STORM);
  } else if (t < SC.clear) {
    // From a long way off: a white thing over a black land. And then not over it.
    const [d, e, h, ly, f] = glide(t, [[SC.full - 0.35, -30, -9, 3.4, 13.5, 16], [SC.drop, -29, -8.4, 3.2, 13, 15], [SC.blow, -28.5, -8.2, 3.2, 10.5, 17], [SC.clear, -32, -9.5, 4.2, 9, 17]]);
    const at = eye(d, e, h, 1.6);
    camAt(at.x, at.y, at.z, PX(0), g0 + ly, PZ(0), f, 0);
  } else {
    const k = sm(seg(SC.clear, SC.end));
    const e = eye(cd - 3.4 + 0.5 * k, ce - 2.5 + 0.4 * k, 1.35, 0.6);
    camAt(e.x, e.y, e.z, PX(cd + 3, ce + 0.6), up(0.72), PZ(cd + 3, ce + 0.6), 6, 0.01);
    key(3.5, '#e4e0ff', 8);
  }
}
defineMove('stormcage', 'Stormcage', stormcage, SC.end, 22, 14);
setBlast('stormcage', 38);
