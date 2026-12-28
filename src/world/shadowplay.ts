/* Shadow Play: Nest of Night coming in on Curtain Call (see duets.ts). There's one more thing on the bill. The lights go out, a match is
   struck behind a paper screen, and everyone on the stage is a shadow on it; and so are the caster's two hands. (moves13.ts has what
   comes before; shadowhands.ts what the hands do, and when; props36.ts the screen.) */
import { act, apart, aside, bareHands, camAt, card, chip, crater, crush, dark, each, easeIn, easeOut, fell, finish, flash, fling, frame, grip, ground, impact, key, lerp, light, lines, midY, on, pose, prop, punch, rnd, seg, seize, shake, showAll, slow, sm, sound, sparks, st, stand, up, vx, vz } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { CRANED, stage, THROWN } from './moves8';
import { eaten, SLOT, snakeAt, SP } from './shadowhands';
import { flow, type Stance } from './stance';

const TAU = Math.PI * 2;
const LAMP = '#ffb050';
const PALE = '#fff0cf';

const BOWED: Partial<Stance> = { drop: 0.16, lean: 1.05, r: [0.12, -0.35, 0.55], l: [0.85, 0.25, -0.3], rf: [-0.22, 0, 0.18], lf: [0.3, 0, -0.42], nod: 0.35 };
/** One finger up: wait. */
const ONE: Partial<Stance> = { drop: 0.06, lean: 0.02, r: [-0.32, 0.55, 0.55], l: [0.36, -0.85, 0.05], rf: [-0.3, 0, 0], lf: [0.3, 0, 0.1], nod: -0.05, look: -0.15 };
const SNAPPED: Partial<Stance> = { ...ONE, r: [-0.4, 0.3, 0.72], nod: 0.08 };
const LIT: Partial<Stance> = { drop: 0.12, lean: 0.12, r: [-0.16, 0.12, 0.62], l: [0.2, 0.05, 0.5], rf: [-0.3, 0, 0.05], lf: [0.3, 0, 0], nod: 0.18 };
const SHAPED: Partial<Stance> = { drop: 0.3, lean: 0.1, r: [0.1, 0.55, 0.62], l: [-0.1, 0.5, 0.66], rp: 0.4, lp: 0.4, rf: [-0.5, 0, 0.2], lf: [0.5, 0, -0.15], nod: -0.15 };
const FLAPPED: Partial<Stance> = { ...SHAPED, r: [0.16, 0.72, 0.5], l: [-0.16, 0.72, 0.5], rp: 0.9, lp: 0.9 };
const BURST: Partial<Stance> = { drop: 0.45, lean: 0.3, r: [-0.8, 0.25, 0.5], l: [0.8, 0.25, 0.5], rp: 0.8, lp: 0.8, rf: [-0.55, 0, 0.3], lf: [0.55, 0, -0.3], nod: 0.1 };
const PUFF: Partial<Stance> = { drop: 0.05, lean: 0.1, r: [0.02, 0.28, 0.5], l: [0.36, -0.85, 0.05], rf: [-0.28, 0, 0.05], lf: [0.28, 0, -0.05], nod: 0.12 };
const DUCKED: Partial<Stance> = { drop: 0.75, lean: 0.75, r: [-0.25, 0.75, 0.3], l: [0.25, 0.75, 0.3], rf: [-0.42, 0, 0.2], lf: [0.42, 0, -0.25], nod: 0.5 };
const POINTS: Partial<Stance> = { drop: 0.25, lean: -0.15, r: [-0.25, 0.65, 0.75], l: [0.5, -0.2, -0.4], rf: [-0.4, 0, 0.3], lf: [0.4, 0, -0.35], nod: -0.4 };
const KICKING: Partial<Stance> = { hang: 1, lean: 0.5, r: [-0.6, 0.6, 0.3], l: [0.6, 0.2, 0.6], rf: [-0.25, -0.7, 0.55], lf: [0.25, -0.6, -0.6] };

/**
 * Shadow Play. The caster's still down in their bow. They look up, and hold up a finger; and snap it, and there's no light. Then there's
 * a match. A paper screen comes down in front of it, and everyone on the stage is only a shadow. Two hands come up beside them,
 * and hook their thumbs together, and they're a bird, and it goes over, and they all duck. Then one of the hands is a snake, and somebody's
 * gone. Then there are eight. How many hands has the caster got? One's left, and they all look at him, and go down. And behind him comes
 * up one that doesn't fit on the screen.
 */
function shadowplay() {
  const { c, t, sx, cz, PX, PZ, g0, eye, from, tick, n } = stage();
  c.color = LAMP;
  c.core = PALE;
  bareHands();
  const S = 12.5; // how tall the screen is
  const SD = 3.6; // where it hangs
  const D = 14.6; // and how far off it's watched from
  if (c.mem[1] === undefined) {
    let y = -99;
    for (let e = -10; e <= 10; e += 2) y = Math.max(y, ground(PX(SD - 1.3, e), PZ(SD - 1.3, e)));
    c.mem[1] = Math.min(y, g0 + 1.6);
  }
  const y0 = c.mem[1];
  const show = t > SP.drop && t < SP.blow;
  // (Behind it with the caster, for a moment, to see how it's done.)
  const behind = (t >= SP.match - 0.05 && t < SP.drop) || (t >= 2.28 && t < SP.hands - 0.03);
  const lit = seg(SP.blow, SP.blow + 0.2);
  slow(t < SP.end - 0.9 ? 0.03 : 0.4);
  if (t < SP.end - 0.3) apart();
  if (behind || t < SP.match || t > SP.blow + 0.78) aside();
  else showAll();
  dark(t < SP.out ? 0.45 : t < SP.blow ? (behind ? 0.9 : 0.96) : lerp(0.96, 0.8, lit) * (1 - sm(seg(SP.blow + 1.8, SP.end - 0.02))), t < SP.blow ? '#090303' : '#120816');

  // ---- The caster: in front of it; and then at the back.
  const HOME = Math.min(from, -12.5);
  const AT = SD + 5.2;
  if (t < SP.match - 0.05) stand(PX(HOME), PZ(HOME), c.yaw + Math.PI);
  else if (t < SP.blow + 0.75) stand(PX(AT, 0.2), PZ(AT, 0.2), c.yaw + Math.PI, Math.max(0, y0 - ground(PX(AT, 0.2), PZ(AT, 0.2))));
  else stand(PX(lerp(SD + 1.2, SD - 1.6, sm(seg(SP.blow + 0.75, SP.blow + 1.35)))), PZ(lerp(SD + 1.2, SD - 1.6, sm(seg(SP.blow + 0.75, SP.blow + 1.35)))), c.yaw + Math.PI);
  const flap = Math.floor(t * 9) % 2 ? FLAPPED : SHAPED;
  pose(flow(t, [[0, BOWED], [0.1, BOWED], [0.3, ONE], [SP.out - 0.07, ONE], [SP.out, SNAPPED], [SP.match - 0.05, { ...LIT, r: [-0.5, -0.2, 0.4] }, 'cut'], [SP.match, LIT], [SP.lamp, LIT], [SP.drop, { ...LIT, nod: 0 }], [2.3, { ...SHAPED, r: [-0.3, 0.1, 0.5], l: [0.3, 0.1, 0.5] }], [SP.hands - 0.1, flap], [SP.great, flap], [SP.blow - 0.05, SHAPED], [SP.blow, BURST], [SP.blow + 0.7, BURST], [SP.blow + 0.76, LIT, 'cut'], [SP.blow + 1.4, LIT], [SP.blow + 1.62, { ...PUFF, lean: -0.06 }], [SP.blow + 1.8, PUFF], [SP.end, { ...PUFF, lean: 0 }]]));
  if (on(0)) act('Idle', SP.end, true);
  const p = st.p;
  if (on(SP.out)) {
    sound('tap', p.x, p.z, 90, 1);
    sound('clang_big', p.x, p.z, 60, 0.5);
    crush(PX(SD), PZ(SD), 15);
    crush(PX(-4), PZ(-4), 12);
  }

  // ---- The match; and then the lamp.
  const flame = (x: number, y: number, z: number, s: number) => {
    if (!tick(30)) return;
    card({ book: 'fire', loop: 26, phase: (n * 1.7) % 32, x, y: y + 0.1 * s, z, size: 0.34 * s, tall: 1.6, life: 0.06, face: 'stand', color: LAMP, hot: 0.7 });
    card({ tile: 'light', x, y, z, size: 1.5 * s, life: 0.06, color: LAMP, hot: 0.35, alpha: 0.6 });
  };
  const h = grip();
  if (t > SP.match && t < SP.drop) {
    flame(h.x, h.y + 0.14, h.z, 1.2 - 0.3 * seg(SP.match + 0.1, SP.match + 0.3));
    light(h.x, h.y + 0.3, h.z, 5.5 + 0.6 * Math.sin(t * 23), 9, 0.08, LAMP);
  }
  if (on(SP.match)) {
    sound('cast_fire', p.x, p.z, 70, 0.6);
    sparks(h.x, h.y + 0.1, h.z, 16, 3, { life: 0.35, size: 0.12, color: '#ffffff', fadeTo: LAMP, gravity: 6 });
  }
  const lamp = { x: PX(AT + 2.3, 1.1), y: y0 + 1.25, z: PZ(AT + 2.3, 1.1) };
  if (t > SP.lamp && t < SP.shut + 0.1 && behind) {
    flame(lamp.x, lamp.y, lamp.z, 1.9);
    light(PX(AT - 2, 0.6), y0 + 2, PZ(AT - 2, 0.6), 7, 12, 0.08, LAMP);
  }
  if (on(SP.lamp)) sound('open', p.x, p.z, 80, 0.7);

  // ---- The screen, and what's on it.
  const out = easeOut(seg(SP.drop, SP.drop + 0.28));
  const lampOn = t < SP.shut + 0.02 ? 1 : t < SP.blow ? 0 : 1;
  const rip = easeOut(seg(SP.blow, SP.blow + 0.5));
  if (t > SP.drop && t < SP.blow + 1.9) {
    const w = prop(0, 'shadowscreen', PX(SD), y0 - 0.12, PZ(SD), S, t < SP.blow ? Math.max(0.011, lampOn) : 1 - seg(SP.blow + 1.35, SP.blow + 1.85), LAMP);
    w.h = Math.max(0.02, out);
    w.k = t;
    w.m = rip;
    w.nx = -sx;
    w.nz = -cz;
    w.ny = show && !behind ? 1 : 0;
  }
  if (on(SP.drop)) {
    sound('cast_whoosh', PX(SD), PZ(SD), 90, 0.8);
    sound('page', PX(SD), PZ(SD), 90, 1);
  }
  if (on(SP.drop + 0.26)) {
    shake(0.3);
    sound('hit', PX(SD), PZ(SD), 90, 0.7);
  }
  for (const [at, id, vol] of [[SP.hands, 'swing', 0.6], [SP.bird, 'cast_wind', 0.7], [SP.bird + 0.57, 'swing', 0.6], [SP.bird + 1.1, 'swing', 0.5], [SP.one - 0.35, 'cast_dark', 0.7], [SP.all, 'cast_dark', 1], [SP.all + 0.12, 'swarm', 0.7], [SP.look, 'tap', 0.8], [SP.great, 'rumble', 1], [SP.open - 0.2, 'gather', 1]] as const) if (on(at)) sound(id, PX(SD), PZ(SD), 150, vol);

  // ---- The company.
  const far = 1.3;
  const wide = S * ((D - far) / D);
  each((v, i) => {
    v.u.flash = 0;
    const at = eaten(i);
    const x = SLOT[i % 12];
    if (on(at)) {
      chip(v, i ? 0.42 : 0.3);
      sound(i % 2 ? 'hit_heavy' : 'hit_spell', PX(SD), PZ(SD), 130, 0.8);
      sound('slam', PX(SD), PZ(SD), 130, 0.4);
      shake(0.45);
      punch(i === 1 || i === 2 ? 0.6 : 0.3);
    }
    if (t >= SP.blow) {
      fell(v, SP.blow, 3, 0.95);
      return;
    }
    // (In the jaws of whichever it is, and up, and gone.)
    let [px, py, k] = [x, 0, 1];
    if (i && t > at) {
      const j = [0, 0, 1, 2, 3, 4, 5, 6, 7, 2, 3, 4][i % 12];
      const q = snakeAt(j, t);
      const s = Math.cos(q.way) > 0 ? 1 : -1;
      px = q.x + s * 0.12;
      py = Math.max(0, q.y - 0.1);
      k = 1 - easeIn(seg(at + 0.2, at + 0.36));
    }
    const small = v.u.def.scale > 1.6 ? 0.8 : 1;
    // (There's nothing to be seen of anybody when there's no lamp.)
    if (t >= SP.shut) k = 0;
    const [X1, Z1] = [PX(SD - far, -px * wide), PZ(SD - far, -px * wide)];
    seize(v, X1, y0 + py * wide, Z1, Math.max(0.002, k * small));
    v.roll = i && t > at ? 0.5 * Math.sin(t * 22) : 0;
    v.u.yaw = c.yaw + (i % 2 ? 1 : -1) * 1.25 + (t < SP.hands ? 0.5 * Math.sin(t * 5 + i * 2) : 0);
    // (Where they look: at each other; at the bird; at where somebody was; and at what's coming.)
    const bird = SP.bird + 0.35 + 0.35 * (0.5 + x / 2);
    if (t > SP.all && !(i && t > at)) v.u.yaw = c.yaw + Math.PI + 1.1 * Math.sin(t * 6 + i * 1.7);
    if (!i && t > SP.look + 0.1) v.u.yaw = c.yaw + (t < SP.great + 0.25 ? 1.2 * Math.sin((t - SP.look) * 5) : 1.35);
    v.stance = flow(t, i && t > at ? [[0, KICKING]] : [[0, { drop: 0.1 }], [SP.hands + 0.1, { drop: 0.1, lean: -0.05 }], [SP.bird, i % 3 ? CRANED : POINTS], [bird - 0.12, CRANED], [bird, DUCKED], [bird + 0.45, DUCKED], [bird + 0.75, { drop: 0.15, nod: -0.2 }], [SP.one - 0.3, i % 2 ? POINTS : { drop: 0.2 }], [SP.one, i % 2 ? THROWN : CRANED], [SP.all, CRANED], [SP.all + 0.3, THROWN], [SP.look, THROWN], [SP.look + 0.3, { drop: 0.1, r: [-0.5, -0.4, 0.3], l: [0.5, -0.4, 0.3] }], [SP.great + 0.2, { drop: 0.1, r: [-0.5, -0.4, 0.3], l: [0.5, -0.4, 0.3] }], [SP.great + 0.45, { ...CRANED, nod: -0.9 }], [SP.open + 0.1, { ...CRANED, nod: -0.9 }], [SP.shut - 0.12, DUCKED]]);
  });
  if (on(SP.shut)) {
    sound('slam', PX(SD), PZ(SD), 200, 1);
    sound('poof', PX(SD), PZ(SD), 150, 1);
    shake(1);
  }

  // ---- Through it.
  if (on(SP.blow)) {
    frame(0.07, PALE);
    impact(0.16);
    flash(0.8);
    punch(1.4);
    shake(2);
    lines(1);
    each((v, i) => {
      const e = -SLOT[i % 12] * 7;
      if (!v.big) {
        Object.assign(v, { x: PX(SD - 2, e), z: PZ(SD - 2, e), scale: 1 });
        v.y = y0 + 2 + 3 * rnd(i, 3);
      } else Object.assign(v, { x: PX(SD - 2), y: y0 + 2, z: PZ(SD - 2) });
      finish(v, 0.4);
      hitFx(vx(v), midY(v), vz(v), 2.6, LAMP);
      Object.assign(v.u, { x: v.x, y: v.y, z: v.z });
      fling(v, PX(SD + 5), PZ(SD + 5), 9 + (i % 3) * 2, 9 + (i % 2) * 4, 0.12);
    });
    crater(PX(SD - 5), PZ(SD - 5), 5.5);
    const m = { x: PX(SD), y: y0 + S * 0.4, z: PZ(SD) };
    card({ tile: 'flare', ...m, size: 30, grow: 1.4, life: 0.4, hot: 1, color: PALE });
    card({ tile: 'burst', ...m, size: 15, grow: 2, life: 0.4, hot: 0.8, color: LAMP });
    shock(PX(SD - 4), PZ(SD - 4), 46, 0.8, 0, PALE);
    light(m.x, m.y, m.z, 26, 70, 0.9, LAMP);
    // What was paper.
    for (let i = 0; i < 46; i++) {
      const [e, y] = [(rnd(i, 11) - 0.5) * 18, rnd(i, 12) * S];
      const v = 7 + 13 * rnd(i, 13);
      card({ tile: 'puff', body: 1, stretch: 1.4 + rnd(i, 17), x: PX(SD - 0.4, e), y: y0 + y, z: PZ(SD - 0.4, e), size: 0.35 + 0.75 * rnd(i, 14), life: 1.4 + 0.9 * rnd(i, 15), hot: 0, rot: rnd(i, 16) * TAU, spin: 9 * (rnd(i, 18) - 0.5), vx: -sx * v + cz * e * 0.5, vy: 5 * rnd(i, 19) - 1.5, vz: -cz * v - sx * e * 0.5, color: i % 3 ? '#e8b870' : '#b87838' });
    }
    sparks(m.x, m.y, m.z, 60, 18, { life: 1.1, size: 0.3, color: '#ffffff', fadeTo: LAMP, gravity: 6, drag: 0.7 });
    sound('explosion', PX(SD), PZ(SD), 220, 1);
    sound('finisher', PX(SD), PZ(SD), 220, 1);
    sound('page', PX(SD), PZ(SD), 160, 1);
  }
  if (t > SP.blow + 0.1 && t < SP.blow + 1.2 && tick(14)) {
    const [e, y] = [(rnd(n, 41) - 0.5) * 9, rnd(n, 42) * S];
    card({ book: 'fire', loop: 26, phase: rnd(n, 43) * 32, x: PX(SD, e), y: y0 + y, z: PZ(SD, e), size: 1.8, tall: 1.4, life: 0.5, face: 'stand', color: LAMP, hot: 0.3 });
  }
  // The match, still going; and blown out.
  if (t > SP.blow + 0.76 && t < SP.blow + 1.78) {
    flame(h.x, h.y + 0.14, h.z, 0.85);
    light(h.x, h.y + 0.3, h.z, 3.4, 6, 0.08, LAMP);
  }
  if (on(SP.blow + 1.78)) {
    sound('cast_wind', p.x, p.z, 50, 0.5);
    for (let i = 0; i < 5; i++) card({ tile: 'smoke', smoke: true, x: h.x, y: h.y + 0.2, z: h.z, size: 0.22, grow: 3.4, life: 1.1, delay: 0.07 * i, vy: 0.75, color: '#cfc8c4', alpha: 0.6, hot: 0 });
  }

  // ---- The shots.
  if (t < SP.match - 0.05) {
    const k = sm(seg(0, SP.out));
    const o = eye(HOME - lerp(3.5, 2.8, k), -0.5, 1.5, 0.8);
    camAt(o.x, o.y, o.z, p.x, up(0.62), p.z, 0, 0);
    key(t < SP.out ? 7 : 0.6, '#fff2dc', 7);
  } else if (behind) {
    // Behind it: a face, and a match; two hands, and a lamp behind them.
    const k = seg(t < 2 ? SP.match : 2.28, t < 2 ? SP.drop : SP.hands);
    const [x, z] = t < 2 ? [PX(AT - lerp(2.5, 2.2, k), 0.2 - 0.7), PZ(AT - lerp(2.5, 2.2, k), 0.2 - 0.7)] : [PX(AT - 2.5, -1.5 + 0.3 * k), PZ(AT - 2.5, -1.5 + 0.3 * k)];
    camAt(x, Math.max(ground(x, z) + 0.8, up(0.66)), z, p.x, up(0.7), p.z, -6, 0.02);
    key(3, LAMP, 6);
  } else if (t < SP.blow + 0.06) {
    // From the stalls.
    const near = 1 - 0.13 * sm(seg(SP.bird, SP.one)) + 0.13 * sm(seg(SP.all - 0.2, SP.all + 0.3)) - 0.1 * sm(seg(SP.look, SP.great)) + 0.1 * sm(seg(SP.great, SP.open));
    const d = SD - D * near;
    camAt(PX(d), Math.max(ground(PX(d), PZ(d)) + 0.8, y0 + S * lerp(0.3, 0.44, (near - 0.86) / 0.14)), PZ(d), PX(SD), y0 + S * lerp(0.36, 0.47, (near - 0.86) / 0.14), PZ(SD), -15, 0);
  } else if (t < SP.blow + 0.78) {
    const k = easeOut(seg(SP.blow, SP.blow + 0.78));
    const o = eye(-15 - 3 * k, -7 - k, 2.4, 1.4);
    camAt(o.x, o.y, o.z, PX(SD - 3), y0 + 4 - 0.8 * k, PZ(SD - 3), 6, 0.02);
    key(2.4, PALE, 24);
  } else {
    const k = sm(seg(SP.blow + 0.78, SP.end));
    const o = eye(SD - lerp(6, 4.9, k), lerp(-0.9, -0.5, k), 1.35, 0.8);
    camAt(o.x, o.y, o.z, p.x, up(0.66), p.z, -6, 0);
    key(3.4, '#ffe2b8', 7);
  }
}
defineMove('shadowplay', 'Shadow Play', shadowplay, SP.end, 20, 10);
setBlast('shadowplay', 16);

