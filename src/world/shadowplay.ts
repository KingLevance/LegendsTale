/* Shadow Play: Nest of Night coming in on Curtain Call (see duets.ts). It's the same show, and the same company, still on their strings: only
   the light's behind them now, and there's paper let down in front of it, and everyone on the stage is a shadow. And then so are the two
   hands that have had the strings all this time. (moves13.ts has what comes before; shadowhands.ts what the hands do, and when; props36.ts
   the screen.) */
import { act, apart, bareHands, camAt, card, chip, crater, crush, dark, each, easeIn, easeOut, fell, finish, flash, fling, frame, ground, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, seg, seize, shake, showAll, slow, sm, sound, sparks, st, stand, up, vx, vz } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { CRANED, stage, THROWN } from './moves8';
import { calledAt, CROSS, eaten, FORE, loosed, puppetAt, SEEN, SLOT, snakeAt, SP, TALL, WIDE } from './shadowhands';
import { flow, type Stance } from './stance';

const TAU = Math.PI * 2;
const LAMP = '#ffb050';
const PALE = '#fff0cf';
const THREAD = '#ff5d8f';

const BOWED: Partial<Stance> = { drop: 0.16, lean: 1.05, r: [0.12, -0.35, 0.55], l: [0.85, 0.25, -0.3], rf: [-0.22, 0, 0.18], lf: [0.3, 0, -0.42], nod: 0.35 };
const RISEN: Partial<Stance> = { drop: 0.06, lean: -0.04, r: [-0.7, -0.35, 0.35], l: [0.7, -0.35, 0.35], rf: [-0.3, 0, 0], lf: [0.3, 0, 0.1], nod: -0.05 };
/** The strings, one hand up and the other down. */
const PLAY_A: Partial<Stance> = { drop: 0.12, lean: 0.04, twist: 0.12, tip: 0.08, r: [-0.55, 0.72, 0.4], l: [0.62, 0.2, 0.6], rf: [-0.36, 0, 0], lf: [0.36, 0, 0.1] };
const PLAY_B: Partial<Stance> = { ...PLAY_A, twist: -0.12, tip: -0.08, r: [-0.62, 0.2, 0.6], l: [0.55, 0.72, 0.4] };
const LETS_GO: Partial<Stance> = { drop: 0.05, lean: -0.05, r: [-0.62, 0.78, 0.2], l: [0.62, 0.78, 0.2], rp: 0.9, lp: 0.9, rf: [-0.36, 0, 0], lf: [0.36, 0, 0.1], nod: -0.1 };
const SHAPED: Partial<Stance> = { drop: 0.3, lean: 0.1, r: [0.1, 0.55, 0.62], l: [-0.1, 0.5, 0.66], rp: 0.4, lp: 0.4, rf: [-0.5, 0, 0.2], lf: [0.5, 0, -0.15], nod: -0.15 };
const FLAPPED: Partial<Stance> = { ...SHAPED, r: [0.16, 0.72, 0.5], l: [-0.16, 0.72, 0.5], rp: 0.9, lp: 0.9 };
const BURST: Partial<Stance> = { drop: 0.45, lean: 0.3, r: [-0.8, 0.25, 0.5], l: [0.8, 0.25, 0.5], rp: 0.8, lp: 0.8, rf: [-0.55, 0, 0.3], lf: [0.55, 0, -0.3], nod: 0.1 };
/** Arms out, to the house; and a finger to their lips. */
const THERE: Partial<Stance> = { drop: 0.08, lean: -0.08, r: [-0.88, 0.1, 0.3], l: [0.88, 0.1, 0.3], rf: [-0.32, 0, 0], lf: [0.32, 0, 0.1], nod: -0.08 };
const HUSH: Partial<Stance> = { drop: 0.05, lean: 0.08, r: [0.02, 0.24, 0.5], l: [0.36, -0.85, 0.05], rf: [-0.28, 0, 0.05], lf: [0.28, 0, -0.05], nod: 0.1 };
const DUCKED: Partial<Stance> = { drop: 0.75, lean: 0.75, r: [-0.25, 0.75, 0.3], l: [0.25, 0.75, 0.3], rf: [-0.42, 0, 0.2], lf: [0.42, 0, -0.25], nod: 0.5 };
const POINTS: Partial<Stance> = { drop: 0.25, lean: -0.15, r: [-0.25, 0.65, 0.75], l: [0.5, -0.2, -0.4], rf: [-0.4, 0, 0.3], lf: [0.4, 0, -0.35], nod: -0.4 };
const STRUNG: Partial<Stance> = { drop: 0.02, lean: 0.08, r: [-0.5, 0.85, 0.05], l: [0.5, 0.85, 0.05], rf: [-0.18, 0, 0], lf: [0.18, 0.12, 0.05], nod: 0.35 };
const STRUNG_UP: Partial<Stance> = { ...STRUNG, rf: [-0.3, 0.3, 0.35], lf: [0.2, 0, -0.1], tip: 0.12 };
const KICKING: Partial<Stance> = { hang: 1, lean: 0.5, r: [-0.6, 0.6, 0.3], l: [0.6, 0.2, 0.6], rf: [-0.25, -0.7, 0.55], lf: [0.25, -0.6, -0.6] };

/**
 * Shadow Play. The caster comes up out of their bow, and turns round to the company, and hasn't finished with them. The lights go; there's one
 * lit behind; and paper let down in front of it, and everyone on the stage is only a shadow, strings and all, and is fetched along to their
 * place, and given a kick or two. Then the hands that had the strings let go of them. They come up beside them on the paper,
 * and hook their thumbs together, and they're a bird, and it goes over, and they all duck. Then one of the hands is a snake, and somebody's
 * gone. Then there are eight. How many hands has the caster got? One's left, and they all look at him, and go down. And behind him comes
 * up one that doesn't fit on the screen.
 */
function shadowplay() {
  const { c, t, sx, cz, PX, PZ, g0, eye, from, tick, n } = stage();
  c.color = LAMP;
  c.core = PALE;
  bareHands();
  const S = TALL;
  const SD = 3.6; // where the screen hangs
  const D = SEEN;
  if (c.mem[1] === undefined) {
    let y = -99;
    for (let e = -10; e <= 10; e += 2) y = Math.max(y, ground(PX(SD - 1.3, e), PZ(SD - 1.3, e)));
    c.mem[1] = Math.min(y, g0 + 1.6);
  }
  const y0 = c.mem[1];
  const lit = seg(SP.blow, SP.blow + 0.2);
  slow(t < SP.blow + 0.4 ? 0.03 : 0.95);
  if (t < SP.end - 0.3) apart();
  showAll();
  dark(t < SP.drop + 0.2 ? lerp(lerp(0.45, 0.84, sm(seg(0.05, SP.out))), 0.96, seg(SP.drop, SP.drop + 0.2)) : t < SP.blow ? 0.96 : lerp(0.96, 0.8, lit) * (1 - sm(seg(SP.blow + 1.8, SP.end - 0.02))), t < SP.out ? '#0c0410' : t < SP.blow ? '#090303' : '#120816');

  // ---- The caster: where the bow left them, between the house and the stage, all through.
  const HOME = Math.min(from, -12.5);
  stand(PX(HOME), PZ(HOME), c.yaw + Math.PI * (t < SP.blow + 0.7 ? 1 - sm(seg(0.36, 0.82)) : 1));
  const flap = Math.floor(t * 9) % 2 ? FLAPPED : SHAPED;
  pose(flow(t, [[0, BOWED], [0.08, BOWED], [0.36, RISEN], [0.6, { ...RISEN, drop: 0.12 }], [0.95, PLAY_A], [SP.jig, PLAY_A], [SP.jig + 0.3, PLAY_B], [SP.jig + 0.62, PLAY_A], [SP.jig + 0.92, PLAY_B], [SP.jig + 1.15, PLAY_A], [SP.hands - 0.05, LETS_GO], [SP.hands + 0.2, LETS_GO], [SP.hands + 0.4, flap], [SP.great, flap], [SP.blow - 0.05, SHAPED], [SP.blow, BURST], [SP.blow + 0.7, BURST], [SP.blow + 0.76, THERE, 'cut'], [SP.blow + 1.3, THERE], [SP.blow + 1.55, { ...HUSH, lean: -0.02 }], [SP.blow + 1.75, HUSH], [SP.end, { ...HUSH, lean: 0.02 }]]));
  if (on(0)) act('Idle', SP.end, true);
  const p = st.p;
  if (on(SP.out)) {
    sound('clang_big', p.x, p.z, 60, 0.5);
    sound('slam', p.x, p.z, 60, 0.4);
    crush(PX(SD), PZ(SD), 15);
    crush(PX(-4), PZ(-4), 12);
  }
  // (The spots there were, going out.)
  const spot = 1 - easeIn(seg(0.05, SP.out));
  if (spot > 0) for (const s of [-1, 1]) propTo(1 + (s > 0 ? 1 : 0), 'beam', PX(-4, s * 11), g0 + 26, PZ(-4, s * 11), PX(0.5, -s * 1.6), g0, PZ(0.5, -s * 1.6), 2.4 * spot, 0.1 * spot, s > 0 ? '#ffd9e4' : '#ffe9c4').m = 2;

  // ---- The lamp.
  const flame = (x: number, y: number, z: number, s: number) => {
    if (!tick(30)) return;
    card({ book: 'fire', loop: 26, phase: (n * 1.7) % 32, x, y: y + 0.1 * s, z, size: 0.34 * s, tall: 1.6, life: 0.06, face: 'stand', color: LAMP, hot: 0.7 });
    card({ tile: 'light', x, y, z, size: 1.5 * s, life: 0.06, color: LAMP, hot: 0.35, alpha: 0.6 });
  };
  const lamp = { x: PX(SD + 5, 0.6), y: y0 + 2.6, z: PZ(SD + 5, 0.6) };
  if (t > SP.lamp && t < SP.drop + 0.35) {
    flame(lamp.x, lamp.y, lamp.z, 3.4 * easeOut(seg(SP.lamp, SP.lamp + 0.1)));
    light(lamp.x, lamp.y, lamp.z, 10, 22, 0.08, LAMP);
  }
  if (on(SP.lamp)) {
    sound('open', p.x, p.z, 80, 0.7);
    sound('cast_fire', lamp.x, lamp.z, 90, 0.6);
    sparks(lamp.x, lamp.y, lamp.z, 16, 3, { life: 0.35, size: 0.16, color: '#ffffff', fadeTo: LAMP, gravity: 6 });
  }

  // ---- What they're hung from.
  const many = c.victims.length;
  const gone = loosed(t);
  if (gone < 1) for (const s of [-1, 1]) {
    // (Over to the paper with them, so it's on it.)
    const k = sm(seg(SP.out, SP.jig));
    const d = lerp(0, SD - FORE, k);
    const y = lerp(g0 + 11, y0 + CROSS.y * S * 0.94, k) + 14 * gone;
    const e = s * 2.7;
    const o = propTo(3 + (s > 0 ? 1 : 0), 'cross', PX(d, e), y, PZ(d, e), PX(d + 1, e), y, PZ(d + 1, e), 7.5, 1, THREAD);
    o.h = 0.3 * s * Math.sin((t - SP.jig) * 9) * seg(SP.jig, SP.jig + 0.1);
    o.k = 0;
    // (The strings themselves: till there's paper for them to be on.)
    const seen = 1 - seg(SP.drop + 0.05, SP.drop + 0.3);
    if (seen > 0) each((v, i) => {
      if (i >= 8) return;
      const side = -puppetAt(i, many, t).x * WIDE;
      const x = v.big ? calledAt(i, many).side : side;
      const a = [PX(d, e + x * 0.35), PZ(d, e + x * 0.35)];
      const dv = lerp(0.6 + calledAt(i, many).row * 2.6, SD - FORE, k);
      propTo(5 + i * 2 + (s > 0 ? 1 : 0), 'beam', a[0], y, a[1], PX(dv, x - s * 0.62 * v.u.def.scale), g0 + 1.9 * v.u.def.scale, PZ(dv, x - s * 0.62 * v.u.def.scale), 0.05, 0.95 * seen, i % 2 ? '#ffe3ec' : THREAD).m = 2;
    });
  }
  if (on(SP.jig)) sound('swing', p.x, p.z, 80, 0.7);
  for (let i = 0; i < 4; i++) if (on(SP.jig + 0.5 + 0.175 * i)) sound('drum', PX(SD), PZ(SD), 90, 0.5);
  if (on(SP.hands - 0.08)) {
    sound('bow', PX(SD), PZ(SD), 90, 1);
    shake(0.25);
  }

  // ---- The screen, and what's on it.
  const out = easeOut(seg(SP.drop, SP.drop + 0.28));
  const lampOn = t < SP.shut + 0.02 ? seg(SP.drop, SP.drop + 0.16) : t < SP.blow ? 0 : 1;
  const rip = easeOut(seg(SP.blow, SP.blow + 0.5));
  if (t > SP.drop && t < SP.blow + 1.9) {
    const w = prop(0, 'shadowscreen', PX(SD), y0 - 0.12, PZ(SD), S, t < SP.blow ? Math.max(0.011, lampOn) : 1 - seg(SP.blow + 1.35, SP.blow + 1.85), LAMP);
    w.h = Math.max(0.02, out);
    w.k = t;
    w.m = rip;
    w.nx = -sx;
    w.nz = -cz;
    w.ny = t < SP.blow ? 1 : 0;
    w.tx = many;
    w.ty = c.victims[0]?.big ? 0.8 * c.victims[0].u.def.scale : 1;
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
  const far = FORE;
  const wide = WIDE;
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
    const held = puppetAt(i, many, t);
    let [px, py, k] = [held.x, held.y, 1];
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
    let [X1, Z1] = [PX(SD - far, -px * wide), PZ(SD - far, -px * wide)];
    let y = y0 + py * wide;
    if (t < SP.jig + 0.9) {
      // (From where the call left them: up to where the paper's to be, while there's no light; the great from where they were stood.)
      const came = sm(seg(SP.out - 0.2, SP.jig - 0.1));
      const was = v.big ? { x: v.hx, z: v.hz } : { x: PX(0.6 + calledAt(i, many).row * 2.6, -px * wide), z: PZ(0.6 + calledAt(i, many).row * 2.6, -px * wide) };
      const all = v.big ? sm(seg(SP.out - 0.2, SP.jig + 0.6)) : came;
      [X1, Z1, y] = [lerp(was.x, X1, all), lerp(was.z, Z1, all), lerp(g0, y0, came) + py * wide];
    }
    seize(v, X1, y, Z1, Math.max(0.002, k * lerp(1, small, sm(seg(SP.out, SP.jig)))));
    v.roll = i && t > at ? 0.5 * Math.sin(t * 22) : 0;
    // (Facing the house, as they were; and then side on, as shadows are best.)
    v.u.yaw = c.yaw + lerp(Math.PI * (i % 2 ? 1 : -1), (i % 2 ? 1 : -1) * 1.25, sm(seg(SP.jig, SP.jig + 0.5))) + (t < SP.hands ? 0.4 * Math.sin((t - SP.jig) * 9 + i) * seg(SP.jig, SP.jig + 0.3) : 0);
    // (Where they look: at each other; at the bird; at where somebody was; and at what's coming.)
    const bird = SP.bird + 0.35 + 0.35 * (0.5 + x / 2);
    if (t > SP.all && !(i && t > at)) v.u.yaw = c.yaw + Math.PI + 1.1 * Math.sin(t * 6 + i * 1.7);
    if (!i && t > SP.look + 0.1) v.u.yaw = c.yaw + (t < SP.great + 0.25 ? 1.2 * Math.sin((t - SP.look) * 5) : 1.35);
    v.stance = flow(t, i && t > at ? [[0, KICKING]] : [[0, v.big ? { drop: 0.1 } : BOWED], [0.3, v.big ? { drop: 0.1 } : BOWED], [SP.drop, STRUNG], [SP.jig + 0.25, STRUNG_UP], [SP.jig + 0.6, STRUNG], [SP.jig + 0.95, STRUNG_UP], [SP.jig + 1.2, STRUNG], [SP.hands - 0.06, STRUNG], [SP.hands + 0.08, { drop: 0.45, lean: 0.35, r: [-0.45, -0.5, 0.4], l: [0.45, -0.5, 0.4] }], [SP.hands + 0.25, { drop: 0.1, lean: -0.05 }], [SP.bird, i % 3 ? CRANED : POINTS], [bird - 0.12, CRANED], [bird, DUCKED], [bird + 0.45, DUCKED], [bird + 0.75, { drop: 0.15, nod: -0.2 }], [SP.one - 0.3, i % 2 ? POINTS : { drop: 0.2 }], [SP.one, i % 2 ? THROWN : CRANED], [SP.all, CRANED], [SP.all + 0.3, THROWN], [SP.look, THROWN], [SP.look + 0.3, { drop: 0.1, r: [-0.5, -0.4, 0.3], l: [0.5, -0.4, 0.3] }], [SP.great + 0.2, { drop: 0.1, r: [-0.5, -0.4, 0.3], l: [0.5, -0.4, 0.3] }], [SP.great + 0.45, { ...CRANED, nod: -0.9 }], [SP.open + 0.1, { ...CRANED, nod: -0.9 }], [SP.shut - 0.12, DUCKED]]);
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
      fling(v, PX(SD + 5), PZ(SD + 5), 5.5 + (i % 3) * 1.4, 9 + (i % 2) * 4, 0.12);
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
  // The lamp, still going back there; and hushed.
  if (t > SP.blow + 0.3 && t < SP.blow + 1.75) {
    flame(lamp.x, lamp.y, lamp.z, 3.6);
    light(lamp.x, lamp.y, lamp.z, 9, 20, 0.08, LAMP);
  }
  if (on(SP.blow + 1.75)) {
    sound('cast_wind', p.x, p.z, 50, 0.5);
    for (let i = 0; i < 5; i++) card({ tile: 'smoke', smoke: true, x: lamp.x, y: lamp.y + 0.2, z: lamp.z, size: 0.8, grow: 3.4, life: 1.1, delay: 0.07 * i, vy: 1.2, color: '#cfc8c4', alpha: 0.6, hot: 0 });
  }

  // ---- The shots.
  if (t < SP.hands - 0.1) {
    // The very shot the bow was in; and up past the caster's shoulder, to the best seat there is, as the paper comes down.
    const k = sm(seg(SP.jig - 0.1, SP.hands - 0.12));
    const turn = sm(seg(0.5, 1.1));
    const a = eye(HOME - 3.7, lerp(-0.9, -1.9, turn), lerp(1.3, 0.8, turn), 0.6);
    const [x, z] = [PX(SD - D), PZ(SD - D)];
    const b = Math.max(ground(x, z) + 0.8, y0 + S * 0.44);
    const e = -1.4 * Math.sin(Math.PI * k);
    camAt(lerp(a.x, x, k) + cz * e, lerp(a.y, b, easeOut(k)), lerp(a.z, z, k) - sx * e, lerp(p.x, PX(SD), turn), lerp(up(0.5), y0 + S * 0.47, lerp(0.75 * turn, 1, k)), lerp(p.z, PZ(SD), turn), lerp(4, -15, k), 0);
    if (t < SP.drop) key(7 * (1 - seg(0.05, SP.out)) + 0.6, '#fff2dc', 8);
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
    // (And round to the house again, from where there's a bow to be finished.)
    const o = eye(HOME - lerp(4.3, 3.5, k), lerp(-1.1, -0.7, k), p.y - g0 + 1.3, 0.8);
    camAt(o.x, o.y, o.z, p.x, up(0.6), p.z, 0, 0);
    key(3.4, '#ffe2b8', 7);
  }
}
defineMove('shadowplay', 'Shadow Play', shadowplay, SP.end, 20, 10);
setBlast('shadowplay', 16);

