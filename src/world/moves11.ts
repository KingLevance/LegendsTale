/* The War Drum's special move: Earthdrum. You call the beat, and the ground under them answers: a drum as wide as a square
   heaves up out of it with all of them standing on the skin. You play; they dance to it, higher and higher. Then you
   come down on it yourself. See moves.ts for how a move reads. */
import { act, aside, actOn, apart, beats, camAt, card, chip, crater, crush, dark, each, easeIn, easeOut, finish, flash, fling, ground, hold, impact, key, lerp, light, lines, midY, on, pose, prop, punch, rnd, seg, shake, showAll, slow, sm, sound, sparks, st, stand, streak, tumble, up, vx, vz } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { felt, heave } from './moves2';
import { CRANED, FLAT, HUNG, stage, WARY } from './moves8';
import { type Beat, flow, type Stance } from './stance';

const TAU = Math.PI * 2;
const GOLD = '#ffc35a';
const PALE = '#fff0cc';

const ED = {
  call: 0.62, // the first beat, on your own
  up: 1.15, // and what's under them answers
  first: 1.95, // the first of the roll
  last: 4.05,
  leap: 4.3,
  top: 5.0,
  land: 5.45,
  fall: 6.4, // they come down again
  tock: 7.55, // one more, softly
  end: 8.0,
};
const READY: Partial<Stance> = { drop: 0.22, lean: 0.08, r: [-0.12, -0.12, 0.68], l: [0.12, -0.12, 0.68], rf: [-0.48, 0, -0.2], lf: [0.48, 0, 0.2] };
const R_UP: Partial<Stance> = { ...READY, lean: -0.05, twist: -0.25, r: [-0.3, 0.75, 0.25] };
const L_UP: Partial<Stance> = { ...READY, lean: -0.05, twist: 0.25, l: [0.3, 0.75, 0.25] };
const R_HIT: Partial<Stance> = { ...READY, drop: 0.32, lean: 0.25, twist: 0.15, r: [-0.02, -0.42, 0.66], l: [0.3, 0.6, 0.3], nod: 0.2 };
const L_HIT: Partial<Stance> = { ...READY, drop: 0.32, lean: 0.25, twist: -0.15, l: [0.02, -0.42, 0.66], r: [-0.3, 0.6, 0.3], nod: 0.2 };
const BOTH_UP: Partial<Stance> = { drop: 0.1, lean: -0.3, r: [-0.28, 0.95, 0.05], l: [0.28, 0.95, 0.05], rf: [-0.5, 0, -0.2], lf: [0.5, 0, 0.2], nod: -0.3 };
const BOTH_HIT: Partial<Stance> = { drop: 0.55, lean: 0.55, r: [-0.1, -0.4, 0.78], l: [0.1, -0.4, 0.78], rf: [-0.55, 0, -0.1], lf: [0.55, 0, 0.1], nod: -0.1 };
const ALOFT: Partial<Stance> = { lean: -0.45, r: [-0.35, 0.92, -0.15], l: [0.35, 0.92, -0.15], rf: [-0.3, -0.45, -0.55], lf: [0.3, -0.55, -0.4], hang: 1, nod: 0.25 };
const LANDED: Partial<Stance> = { drop: 0.8, lean: 0.85, r: [-0.2, -0.55, 0.7], l: [0.2, -0.55, 0.7], rf: [-0.6, 0, 0.25], lf: [0.6, 0, -0.35], nod: -0.45 };
const STOOD: Partial<Stance> = { drop: 0.06, lean: -0.04, r: [-0.32, -0.3, 0.62], l: [0.3, -0.45, 0.6], rf: [-0.36, 0, 0], lf: [0.36, 0, 0.1], nod: 0.05 };

const WIDE = 17;
const HITS = 13;

function earthdrum() {
  const { c, t, PX, PZ, g0, eye, from, tick } = stage();
  c.color = GOLD;
  c.core = PALE;
  dark(0.55 * sm(seg(0.1, ED.call)) * (1 - sm(seg(ED.fall, ED.end - 0.3))), '#170c04');
  if (t < ED.end - 0.06) apart();
  // (Whoever stands close is out of the way of the opening: it's shot from in front.)
  if (t >= ED.up - 0.12) showAll();
  else aside();
  slow(t < ED.fall ? 0.03 : lerp(0.3, 0.8, seg(ED.fall, ED.end)));
  if (on(0)) act('Idle', ED.end, true);

  /** When each beat of the roll falls: quicker and quicker. */
  const when = (i: number) => lerp(ED.first, ED.last, Math.pow(i / (HITS - 1), 0.62));
  let last = -1;
  for (let i = 0; i < HITS; i++) if (t >= when(i)) last = i;

  // ---- The caster: well back from it, to play; then up, over, and down on the middle.
  const HOME = Math.min(from, -13.5);
  const line: Beat[] = [[0, READY], [0.3, BOTH_UP], [ED.call - 0.07, BOTH_UP], [ED.call, BOTH_HIT], [ED.up, BOTH_HIT], [ED.up + 0.35, READY], [ED.first - 0.2, R_UP]];
  for (let i = 0; i < HITS; i++) line.push([when(i) - 0.045, i % 2 ? L_UP : R_UP], [when(i), i % 2 ? L_HIT : R_HIT]);
  line.push([ED.last + 0.12, R_HIT], [ED.leap - 0.04, { ...LANDED, lean: 0.4 }], [ED.leap + 0.2, ALOFT], [ED.land - 0.09, ALOFT], [ED.land, LANDED], [ED.land + 0.22, LANDED], [ED.land + 0.45, ALOFT], [ED.fall - 0.1, ALOFT], [ED.fall, { ...BOTH_HIT, l: LANDED.l, r: LANDED.r }], [ED.fall + 0.35, LANDED], [ED.fall + 0.8, STOOD], [ED.tock - 0.22, { ...STOOD, r: [-0.3, 0.3, 0.5] }], [ED.tock, { ...STOOD, r: [-0.12, -0.42, 0.66], nod: 0.25 }]);
  pose(flow(t, line));
  const TOP = 3.1; // how high its skin stands off the ground
  // (They're moved while the shot changes: never slid back with the lens on them.)
  const back = t < ED.up - 0.12 ? from : HOME;
  const flying = seg(ED.leap, ED.land);
  // (Down on it; and off again backward, before they come down.)
  const off = seg(ED.land + 0.25, ED.fall - 0.05);
  const d = t < ED.leap ? back : t > ED.land + 0.2 ? HOME * off : lerp(HOME, 0, t < ED.top ? 0.75 * sm(seg(ED.leap, ED.top)) : lerp(0.75, 1, seg(ED.top, ED.land)));
  // (Landed, on the ground where it was: it has gone down again under you.)
  const lift = t < ED.leap ? 0 : t < ED.land ? (t < ED.top ? 15 * easeOut(seg(ED.leap, ED.top)) : lerp(15, 0.6, easeIn(seg(ED.top, ED.land)))) : 0.6 * (1 - seg(ED.land, ED.land + 0.1)) + 4 * 5 * off * (1 - off);
  const base = ground(PX(d), PZ(d));
  stand(PX(d), PZ(d), c.yaw + 0.88 * Math.PI * sm(seg(ED.fall + 0.35, ED.fall + 0.75)), Math.max(0, g0 + lift - base) * (1 - easeIn(seg(ED.fall, ED.fall + 0.2))));
  tumble(flying > 0 && t < ED.top ? -TAU * sm(seg(ED.leap + 0.08, ED.top - 0.1)) : off > 0 && off < 1 ? TAU * sm(off) : 0);
  const p = st.p;

  // ---- The great drum. Its skin kicks at each beat, and rings.
  const rise = easeOut(seg(ED.up, ED.up + 0.35));
  let push = 0;
  if (last >= 0 && t < ED.land) {
    const s = t - when(last);
    push = (0.9 + 0.08 * last) * Math.exp(-s * 9) * Math.cos(s * 38);
  } else if (t >= ED.up && t < ED.first) push = 0.9 * Math.exp(-(t - ED.up) * 5) * Math.cos((t - ED.up) * 24);
  // (And pressed right down just before it splits.)
  if (t > ED.land - 0.02 && t < ED.land + 0.07) push = -2.6;
  const deep = TOP * rise * (1 - easeIn(seg(ED.land + 0.55, ED.land + 1.2)));
  const top = g0 + deep;
  if (t >= ED.up && t < ED.land + 1.2) {
    const k = prop(0, 'kettle', c.ax, top, c.az, WIDE, 1, GOLD);
    k.h = 8;
    k.k = push;
    k.m = t > ED.land + 0.07 ? 1 : 0;
    light(c.ax, top + 3, c.az, 3 + 3 * Math.abs(push), 22, 0.08, GOLD);
  }

  // ---- What's felt of it.
  if (on(ED.call)) {
    sound('boom', p.x, p.z, 80, 0.9);
    sound('drum', p.x, p.z, 80, 1);
    felt(0.4);
    flash(0.15);
    heave(p.x, p.z, 1.6, 7);
  }
  // It runs to them along the ground.
  if (t > ED.call && t < ED.up && tick(30)) {
    const k = seg(ED.call, ED.up);
    const x = PX(lerp(back + 1, 0, k));
    const z = PZ(lerp(back + 1, 0, k));
    shock(x, z, 5 + 8 * k, 0.4);
    heave(x, z, 1.5 + k, 3);
  }
  if (on(ED.up)) {
    crush(c.ax, c.az, WIDE * 0.5);
    sound('rumble', c.ax, c.az, 90, 1);
    sound('slam', c.ax, c.az, 90, 1);
    shake(1.2);
    punch(0.6);
    lines(0.5);
    for (let i = 0; i < 12; i++) heave(c.ax + Math.sin((i / 12) * TAU) * WIDE * 0.52, c.az + Math.cos((i / 12) * TAU) * WIDE * 0.52, 2.6, 4);
    each((v) => chip(v, 0.03));
  }
  for (let i = 0; i < HITS; i++) if (on(when(i))) {
    const hard = i / (HITS - 1);
    sound('drum', c.ax, c.az, 90, 0.75 + 0.25 * hard);
    if (i % 3 === 0 || i > HITS - 4) sound('boom', c.ax, c.az, 90, 0.4 + 0.4 * hard);
    shake(0.35 + 0.5 * hard);
    punch(0.2 + 0.3 * hard);
    if (i > HITS - 4) lines(0.5);
    // A ring off the skin, and dust jumping on it.
    card({ tile: 'shock', x: c.ax, y: top + 0.5, z: c.az, size: 4, grow: 5.5, life: 0.42, face: 'ground', hot: 0.9, color: i % 2 ? PALE : GOLD });
    card({ tile: 'ripples', x: c.ax, y: top + 0.7, z: c.az, size: 3, grow: 5, life: 0.35, face: 'ground', hot: 1, color: PALE });
    sparks(c.ax, top + 0.4, c.az, 26, 9 + 5 * hard, { life: 0.7, size: 0.26, color: PALE, fadeTo: GOLD, gravity: 12, drag: 0.8 }, true);
    // And off your own.
    card({ tile: 'flare', x: PX(HOME + 0.6), y: up(0.5), z: PZ(HOME + 0.6), size: 2, grow: 1.4, life: 0.14, hot: 1, color: PALE });
    shock(p.x, p.z, 5 + 3 * hard, 0.3);
    each((v) => chip(v, 0.026));
  }
  if (on(ED.leap)) {
    sound('swing_heavy', p.x, p.z, 60, 1);
    heave(PX(HOME), PZ(HOME), 2, 7);
  }
  if (t > ED.leap && t < ED.top) beats(ED.leap, ED.top, 7, () => card({ tile: 'light', x: p.x, y: up(0.5), z: p.z, size: 2, grow: 0.4, life: 0.35, hot: 0.8 }));
  if (on(ED.top - 0.05)) {
    card({ tile: 'flare', x: p.x, y: up(1.25), z: p.z, size: 7, grow: 1.4, life: 0.35, hot: 1, color: PALE });
    sound('charge', p.x, p.z, 60, 0.8);
  }
  // (Streaks of the air going by.)
  if (t > ED.top && t < ED.land && tick(24)) for (let i = 0; i < 3; i++) {
    const a = rnd(i, Math.floor(t * 60)) * TAU;
    streak(p.x + Math.sin(a) * 1.6, up(1.5), p.z + Math.cos(a) * 1.6, p.x + Math.sin(a) * 1.6, up(3.2), p.z + Math.cos(a) * 1.6, 0.07, 0.12);
  }
  if (on(ED.land)) {
    sound('explosion', c.ax, c.az);
    sound('finisher', c.ax, c.az);
    sound('boom', c.ax, c.az, 100, 1);
    impact(0.13);
    felt(1);
    flash(0.35);
    for (let i = 0; i < 4; i++) shock(c.ax, c.az, 16 + 9 * i, 0.55 + 0.1 * i, 0.05 * i, i % 2 ? PALE : GOLD);
    card({ tile: 'column', x: c.ax, y: g0, z: c.az, size: 12, tall: 2.6, life: 0.6, face: 'stand', hot: 0.9, hold: 0.25, color: GOLD });
    // The skin, in rags.
    for (let i = 0; i < 26; i++) {
      const a = rnd(i, 4) * TAU;
      const r = 2 + 6 * rnd(i, 5);
      card({ tile: 'debris', x: c.ax + Math.sin(a) * r, y: top, z: c.az + Math.cos(a) * r, size: 1 + 1.6 * rnd(i, 6), life: 1.6, color: '#f3e2ba', hot: 0, body: 1, spin: 6 * (rnd(i, 7) - 0.5), vx: Math.sin(a) * 5, vz: Math.cos(a) * 5, vy: 6 + 8 * rnd(i, 8) });
    }
    each((v) => chip(v, 0.2));
  }
  if (on(ED.land + 0.1)) heave(c.ax, c.az, 7, 10);
  if (on(ED.fall)) {
    sound('slam', c.ax, c.az, 90, 1);
    felt(0.7);
    crater(c.ax, c.az, 7);
    heave(c.ax, c.az, 6, 9);
    each((v, i) => {
      finish(v, 0.3);
      hitFx(vx(v), midY(v), vz(v), 2.4);
      fling(v, c.ax, c.az, 6 + 3 * rnd(i, 100), 6 + 2 * rnd(i, 101));
    });
  }
  if (on(ED.tock)) {
    sound('drum', p.x, p.z, 50, 0.5);
    card({ tile: 'ripples', x: p.x + Math.sin(p.yaw) * 0.5, y: up(0.45), z: p.z + Math.cos(p.yaw) * 0.5, size: 0.6, grow: 3, life: 0.35, face: 'ground', hot: 1, color: PALE });
  }

  // ---- Those on the skin of it. Every beat throws them, and they're never quite down before the next.
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.05);
    if (on(0)) actOn(v, 'Idle', ED.end, true);
    if (t >= ED.fall) return;
    const ox = v.hx - c.ax;
    const oz = v.hz - c.az;
    const far = Math.hypot(ox, oz) || 1;
    // (Drawn in from the hoop.)
    const r = Math.min(far, WIDE * 0.3);
    const inn = seg(ED.up, ED.up + 0.35);
    const x = lerp(v.hx, c.ax + (ox / far) * r, inn);
    const z = lerp(v.hz, c.az + (oz / far) * r, inn);
    let h = 0;
    let spin = 0;
    if (t > ED.up && t < ED.first) {
      const s = seg(ED.up, ED.first - 0.1);
      h = 2.4 * 4 * s * (1 - s);
    }
    if (last >= 0 && t < ED.land) {
      const next = last < HITS - 1 ? when(last + 1) : ED.land;
      const k = seg(when(last), next);
      const high = last < HITS - 1 ? (0.7 + 0.14 * last) * (0.75 + 0.5 * rnd(i, last)) : 3.4;
      h = 4 * high * k * (1 - k) + (last > 5 ? 0.1 * last : 0);
      spin = last > 3 ? (rnd(i, last + 30) - 0.5) * 1.5 * Math.sin(Math.PI * k) : 0;
    }
    if (t >= ED.land) {
      // Sent up; hung there; and down.
      const s = seg(ED.land, ED.fall);
      h = (10 + 3 * rnd(i, 9)) * 4 * s * (1 - s) * (1 - 0.1 * s);
      spin = s * (4 + 3 * rnd(i, 10)) * (i % 2 ? 1 : -1);
    }
    v.u.yaw = Math.atan2(PX(HOME) - v.hx, PZ(HOME) - v.hz) + (t > ED.first && t < ED.land ? 0.5 * Math.sin(last * 2.3 + i) : 0);
    hold(v, x, top + h, z, false, spin);
    if (v.big) return;
    const hop: Partial<Stance> = last % 2 ? { ...HUNG, tip: 0.35, r: [-0.8, 0.7, 0.1], l: [0.8, -0.1, 0.2] } : { ...HUNG, tip: -0.35, r: [-0.8, -0.1, 0.2], l: [0.8, 0.7, 0.1] };
    v.stance = t < ED.up ? flow(t, [[0, WARY], [ED.call, WARY], [ED.call + 0.2, { ...WARY, nod: 0.6, lean: 0.35 }]]) : t < ED.first ? flow(t, [[ED.up, WARY], [ED.up + 0.15, HUNG], [ED.first - 0.15, CRANED], [ED.first, CRANED]]) : t < ED.land - 0.1 ? flow(t, [[when(Math.max(0, last)) - 0.01, last % 2 ? { ...hop, tip: -0.35 } : { ...hop, tip: 0.35 }], [when(Math.max(0, last)) + 0.1, hop]]) : t < ED.fall - 0.1 ? flow(t, [[ED.land - 0.1, HUNG], [ED.land + 0.1, { ...HUNG, lean: -0.7 }], [ED.fall - 0.1, HUNG]]) : flow(t, [[ED.fall - 0.1, HUNG], [ED.fall, FLAT]]);
  });

  // ---- The shots.
  if (t < ED.up - 0.12) {
    // On the player, low, from in front.
    const k = sm(seg(0, ED.call));
    const o = eye(back + lerp(4.6, 3.6, k), lerp(-1.6, -1.1, k), 0.9, 0.5);
    camAt(o.x, o.y, o.z, PX(back), up(0.55), PZ(back), 4, 0);
    key(2.6, '#fff2dc', 8);
  } else if (t < ED.first - 0.12) {
    // It comes up, from the side.
    const k = sm(seg(ED.up, ED.first));
    const o = eye(lerp(-3, -5, k), lerp(-20, -18, k), lerp(4.5, 6, k), 2);
    camAt(o.x, o.y, o.z, PX(-2), g0 + 3, PZ(-2), 12, 0);
    key(2.4, '#fff2dc', 30);
  } else if (t < when(4) - 0.03) {
    // Over the player's shoulder.
    const o = eye(HOME - 4.6, 2.2, 3, 1.4);
    camAt(o.x, o.y, o.z, PX(-1), g0 + 3.4, PZ(-1), 8, 0);
    key(2.4, '#fff2dc', 26);
  } else if (t < when(8) - 0.02) {
    // In among them.
    const a = seg(when(4), when(8));
    const o = eye(-9.5, lerp(5, 8, a), 5, 3.8);
    camAt(o.x, o.y, o.z, c.ax, g0 + TOP + 1.7, c.az, 8, 0.05);
    key(2.6, '#fff2dc', 16);
  } else if (t < ED.leap - 0.02) {
    // Your hands; faster than can be followed.
    const o = eye(HOME + 3.1, -1.3, 1.5, 0.8);
    camAt(o.x, o.y, o.z, p.x, up(0.52), p.z, 2, -0.03);
    key(2.8, '#fff2dc', 7);
  } else if (t < ED.top) {
    const o = eye(HOME - 5, -7, 2.4, 1.2);
    camAt(o.x, o.y, o.z, p.x, up(0.5), p.z, 16, 0.05);
    key(2.8, '#fff2dc', 18);
  } else if (t < ED.land - 0.03) {
    // From over your head, all of them on the skin below.
    const o = eye(d - 2.6, 1.4, up(0.5) - g0 + 4.2);
    camAt(o.x, o.y, o.z, PX(-0.5), top, PZ(-0.5), 14, 0.04);
    key(2.6, '#fff2dc', 14);
  } else if (t < ED.fall + 0.45) {
    const k = sm(seg(ED.land, ED.fall));
    const o = eye(lerp(-19, -22, k), lerp(-12, -13, k), lerp(5, 4, k), 2);
    camAt(o.x, o.y, o.z, c.ax, g0 + lerp(4, 6, Math.sin(Math.PI * k)), c.az, 16, 0);
    key(2.4, '#fff2dc', 34);
  } else {
    const k = sm(seg(ED.fall + 0.45, ED.end));
    const o = eye(d - lerp(3.7, 3.1, k), lerp(-0.6, -0.3, k), p.y - g0 + 1.2, 0.8);
    camAt(o.x, o.y, o.z, p.x, up(0.5), p.z, 2, 0);
    key(2.8, '#fff2dc', 7);
  }
}
defineMove('earthdrum', 'Earthdrum', earthdrum, ED.end, 18, 8);
setBlast('earthdrum', 13);
