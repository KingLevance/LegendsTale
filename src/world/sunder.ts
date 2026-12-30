/* The Sundering, once you've told Perrin what you're going to do (act four; what's said is in engine/story.ts). Three
   command posts, where each army gets its orders. Which way you go at them is the choice you made:

     posts    overthrow: one of the Concord's own keeps each: an adviser the king has trusted for years, or a false herald.
                Put them down, show the soldiers there the letters, and they come over to you, from both armies.
              uphold: Perrin's already shown them, and the armies have joined up against you. Clear each, and the advisers
                come back in behind you with a better story, and the soldiers there go back to fighting each other.
     read     everything stops, and they stand round while what's in the letters is read out (uphold: by Perrin, who's come
              to do it, and stays: they watch the waves from among the soldiers, and then it's them)
     waves    the Concord's Wardens, with both armies on your side; or soldiers who've just heard who burned Hollin, with only
              Selwyn on it, till their captain calls them off and leaves it to the two mages
     arrive   Perrin, who's taken the other road: out of the sky; or a few steps forward
     duel     ...and halfway through, something new: the Concord's stars, or the storm itself
     clash    the last of it: all you have against all they have, and whoever pushes harder
     yield    beaten, they say what they think of it, and go
     out      and the armies go home; or back to it

   The sim runs it (`stepSunder`), with what the siege already had (see siege.ts). */
import { POSTS, SUNDER, type Path, type Said } from '../engine/story';
import type { HuntDef } from '../engine/types';
import { GOLD, STAR_TELL, STAR_WIDE } from './arbiter';
import { SPEAKER } from './exam';
import { beats, card, defineAct, during, easeOut, ground, lerp, light, on, prop, propTo, rnd, scorch, seg, shake, sound, sparks, st, streak } from './cutaway';
import { DRAWN, levelest, type Spot } from './pouring';
import { say, sayNext, type Rival } from './rival';
import { ARRIVE, BOLT_WIDE, keepUp, TELL } from './rook';
import { RING, type SiegeKit } from './siege';
import type { Sim, Unit } from './sim';
import { landed } from './wings';
import { felt, floor, jolt, ringOut, STORM, strike } from './spells';

export type SunderStage = 'posts' | 'read' | 'waves' | 'arrive' | 'duel' | 'clash' | 'yield' | 'out' | 'done';
export interface Post {
  x: number;
  z: number;
  /** Whoever's in the way of it: the first of them has to give up. */
  by: Unit[];
  beaten: boolean;
  done: boolean;
  /** How long you've stood at it, and till its light's renewed. */
  hold: number;
  lit: number;
}
export interface Clash {
  /** Where the two meet: 0 at you, 1 at them. */
  k: number;
  t: number;
  /** Where each of you stands for it, and where you were. */
  you: { x: number; z: number; x0: number; z0: number };
  them: { x: number; z: number; x0: number; z0: number };
  /** Someone's had the better of it. */
  won: boolean | null;
  /** How lately you've pushed (1, dying away); and where yours leaves you, as you were last drawn. */
  press?: number;
  at?: Spot;
  /** Which side of you it's seen from: your right (1, if nothing's said), or your left. */
  side?: 1 | -1;
}
export interface Sunder {
  path: Path;
  stage: SunderStage;
  t: number;
  /** The ring everyone stands round (from `read` on): its middle, and how far you can go. */
  x: number;
  z: number;
  r: number;
  turned: boolean;
  posts: Post[];
  wave: number;
  pause: number;
  /** Seconds since she started to go. */
  leaving?: number;
  /** Selwyn, on your side of it; and seconds till she next lends a hand. */
  arbiter: Unit | null;
  help: number;
  /** What's on its way down: on them, or on you. */
  falling: { x: number; z: number; t: number; you: boolean }[];
  /** Perrin's found something new; and seconds till the next of it. */
  half: boolean;
  next: number;
  clash: Clash | null;
  /** Times you've lost it; and an attack pressed since the last step. */
  tries: number;
  tapped: boolean;
  held: boolean;
  tapAt: number;
  away: boolean;
}
export interface SunderKit extends SiegeKit {
  /** Perrin, against you. */
  rook(x: number, z: number, coat: boolean): Unit;
  /** So many of theirs come over to you, wherever they are (or, on the other road, go back to their own side). */
  over(share: number): void;
  /** So many of the Concord's Wardens, by their own doors; and so many out of the ring, to stand with you. */
  wardens(n: number): void;
  rally(n: number): void;
  /** Whoever's still up after a wave goes back to the ring. */
  stand(): void;
  /** It's over: a cheer goes up; or they go back to it. */
  end(cheer: boolean): void;
  /** Everyone against you, there, is hurt by it. */
  smite(x: number, z: number, r: number): void;
  walk(u: Unit, dx: number, dz: number): void;
  /** They've had enough: down on one knee, and no more to do with it. */
  giveUp(u: Unit): void;
  /** Whoever keeps this one has a fight of their own in them (see hunt.ts): it starts, if it hasn't. */
  face(u: Unit, fight: HuntDef): void;
  /** One of the Concord's own, back where they were. */
  adviser(name: string, x: number, z: number): void;
  /** The same, out of the crowd to where everybody can see them. */
  forward(name: string, x: number, z: number): void;
}

const NEAR = 4.4;
const HOLD = 1.3;
/** Whoever's keeping a post stays about it. */
const TIED = 9;
/** ...and this near, one with a fight of their own comes at you. */
const FACE = 22;
const WAVES = 2;
/** Perrin's new trick comes at this share of their health; the last of it at this (the further past it a blow of yours has
    put them, the better you start); and this is what's left after. Put there by the blow itself, there's no last of it. */
const HALF = 0.62;
const LAST = 0.26;
const DONE = 0.05;
const APART = 7.5;
const HARM = 0.13;
const LOST = 0.4;
/** What a press of attack is worth, and how hard they push back. */
const TAP = 0.058;
const PUSH = 0.17;
const LEAD = 1.1;
export const LIVES = 5;

export const makeSunder = (path: Path, points: { x: number; z: number }[]): Sunder => ({
  path,
  stage: 'posts',
  t: 0,
  x: 0,
  z: 0,
  r: RING,
  turned: false,
  // (Beside the banner, not on it.)
  posts: points.map((p) => ({ x: p.x + 2.6, z: p.z + 1.2, by: [], beaten: false, done: false, hold: 0, lit: 0 })),
  wave: 0,
  pause: 0,
  arbiter: null,
  help: 4,
  falling: [],
  half: false,
  next: 3,
  clash: null,
  tries: 0,
  tapped: false,
  held: false,
  tapAt: 0,
  away: false,
});

export const floorOfRook = (_: Sunder, u: Unit) => u.maxHp * DONE;
const quiet = (r: Rival) => !r.line && !r.queue.length;
/** Nobody's fighting: the last post's done, or it's the two of you talking. */
export const calmSunder = (s: Sunder) => (s.stage === 'posts' ? s.posts.every((q) => q.done) : s.stage !== 'waves' && s.stage !== 'duel' && s.stage !== 'clash');
function to(s: Sunder, stage: SunderStage) {
  s.stage = stage;
  s.t = 0;
}
function hint(r: Rival, text: string, time: number) {
  r.hint = text;
  r.hintLeft = time;
}
/** Perrin, standing where they are; and back in it. */
function still(u: Unit) {
  const m = u.rook!;
  if (m.role === 'still') return;
  Object.assign(m, { role: 'still', bolts: [], home: { x: u.x, z: u.z } });
  Object.assign(u, { state: 'move', timer: 0, leap: 0, brace: 0, stun: 0, down: 0, burn: 0 });
}
function fight(u: Unit, wait: number) {
  Object.assign(u.rook!, { role: 'duel', move: 'rest', wait, t: 0 });
}

/** One step. Something for the camera to come round to, if there is. */
export function stepSunder(s: Sunder, r: Rival, sim: Sim, dt: number, kit: SunderKit): { x: number; z: number } | null {
  const p = sim.player;
  const said = SUNDER[s.path];
  const up = s.path === 'uphold';
  const here = p.down === 0 && !p.travel;
  s.t += dt;
  if (s.turned && here) {
    const d = Math.hypot(p.x - s.x, p.z - s.z);
    if (d > s.r) {
      p.x = s.x + ((p.x - s.x) * s.r) / d;
      p.z = s.z + ((p.z - s.z) * s.r) / d;
    }
  }
  // (Nor for Perrin, whichever side they're on: a stride past it at most, thrown or dodging.)
  const w = s.turned ? r.rook : null;
  const out = w ? Math.hypot(w.x - s.x, w.z - s.z) : 0;
  if (w && out > s.r + 1) {
    w.x = s.x + ((w.x - s.x) * (s.r + 1)) / out;
    w.z = s.z + ((w.z - s.z) * (s.r + 1)) / out;
  }
  // What's on its way down lands.
  for (const f of s.falling) {
    if ((f.t -= dt) > 0) continue;
    if (!f.you) kit.smite(f.x, f.z, STAR_WIDE + 0.8);
    else if (here && r.rook && Math.hypot(p.x - f.x, p.z - f.z) < (up ? BOLT_WIDE : STAR_WIDE) + 0.2) kit.hurt(HARM * r.rook.rook!.ease, r.rook);
  }
  s.falling = s.falling.filter((f) => f.t > 0);
  if (up) beside(s, sim, dt, kit, here);

  if (s.stage === 'posts') {
    if (r.said === 0 && here && landed(p)) {
      r.said = 1;
      say(r, said.hello);
    }
    let near: Post | null = null;
    let nd = Infinity;
    for (const q of s.posts) {
      // (They were told to stay by it.)
      for (const u of q.by) {
        const d = Math.hypot(u.x - q.x, u.z - q.z);
        if (u.state !== 'dead' && !q.beaten && d > TIED) kit.walk(u, ((q.x - u.x) / d) * (d - TIED) * Math.min(1, 4 * dt), ((q.z - u.z) / d) * (d - TIED) * Math.min(1, 4 * dt));
      }
      if (!q.done && (q.lit -= dt) <= 0) {
        q.lit = POST_LIT - 0.05;
        kit.act(up ? 'sunder.theirs' : 'sunder.post', q.x, q.z);
      }
      if (q.done) continue;
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d < nd) {
        nd = d;
        near = q;
      }
    }
    if (!near) {
      if (s.t < 2.5 || !here || !quiet(r) || !landed(p)) return null;
      Object.assign(s, kit.open());
      s.turned = true;
      s.falling = [];
      // (The Concord's own, caught at it, are out of this.)
      if (!up) for (const q of s.posts) kit.remove(q.by[0]);
      // (You're well inside it, wherever the nearest open ground was.)
      const out = Math.hypot(p.x - s.x, p.z - s.z);
      if (out > s.r - 6) {
        p.x = s.x + ((p.x - s.x) * (s.r - 6)) / out;
        p.z = s.z + ((p.z - s.z) * (s.r - 6)) / out;
        p.y = sim.arena.heightAt(p.x, p.z);
      }
      kit.surround(s);
      if (s.arbiter) kit.put(s.arbiter, p.x - 3, p.z + 1);
      kit.feed(up ? 'Both armies have put down their swords.' : 'Both armies are reading their own orders.');
      to(s, 'read');
      if (!up) {
        kit.act('sunder.pages', p.x, p.z);
        say(r, said.read);
        return null;
      }
      // Perrin, down in front of you, where everybody can see them. (No part of the fight yet.)
      const a = Math.atan2(s.x - p.x, s.z - p.z);
      const u = kit.rook(p.x + Math.sin(a) * 7, p.z + Math.cos(a) * 7, false);
      r.rook = u;
      u.team = 0;
      u.leap = FROM;
      u.rook!.mark = { x: p.x, z: p.z };
      kit.act('rook.arrive', u.x, u.z);
      return { x: u.x, z: u.z };
    }
    if (!here) return null;
    const n0 = s.posts.indexOf(near);
    const { keeper, fight: own, done } = POSTS[s.path][n0];
    const boss = near.by[0];
    // (Once whoever was talking has finished; or you're right in front of them.)
    if (own && boss && !near.beaten && nd < FACE && (quiet(r) || nd < TIED)) kit.face(boss, own);
    if (boss && !near.beaten && (boss.hp <= 1 || boss.state === 'dead')) {
      near.beaten = true;
      kit.feed(`${keeper} gives up.`);
      if (boss.state !== 'dead') kit.giveUp(boss);
      if (own) say(r, own.end.map((line): Said => ['rime', line]));
    }
    const far = Math.round(nd / 5) * 5;
    if (nd > 16) hint(r, `Get to the command post, in the ${up ? 'violet' : 'gold'} light · ${far} m`, 0.5);
    else if (!near.beaten) hint(r, `Beat ${keeper.replace(/^The/, 'the').replace(/^(?=(Aurelian|Rebel|Frostmark))/, 'the ')}`, 0.5);
    else if (nd > NEAR) {
      near.hold = 0;
      hint(r, up ? 'Stand at the post, so the Concord’s people can come back' : 'Stand at the post, and show them the letters', 0.5);
    } else {
      near.hold += dt;
      hint(r, up ? 'Holding the post...' : 'Holding the letters side by side...', 0.5);
      if (near.hold < HOLD) return null;
      near.done = true;
      const n = s.posts.filter((q) => q.done).length;
      kit.act(up ? 'sunder.mend' : 'sunder.break', near.x, near.z);
      if (up && s.arbiter) kit.put(s.arbiter, near.x - 1.6, near.z - 1);
      if (up && n0 !== 1) kit.adviser(n0 ? 'Speaker Rime' : 'Aurelia’s Adviser', near.x + 1.4, near.z + 0.8);
      kit.over(n === s.posts.length ? 1 : 0.34);
      kit.feed(up ? `Post ${n} of ${s.posts.length}. They think the letters were a trick!` : `Post ${n} of ${s.posts.length}. They’re coming over to you!`);
      sayNext(r, n === s.posts.length ? [...done, ...said.last] : done);
      s.t = 0;
    }
    return null;
  }
  if (s.stage === 'read') {
    const u = up ? r.rook : null;
    if (u) {
      u.leap = s.t < ARRIVE ? FROM * Math.min(1, Math.max(0, (ARRIVE - s.t) / 0.22)) : 0;
      u.rook!.mark = { x: p.x, z: p.z };
      if (s.t < ARRIVE) return null;
      if (r.said === 1) {
        r.said = 2;
        kit.act('sunder.pages', u.x, u.z);
        say(r, said.read);
      }
    }
    if (s.t < 2 || !quiet(r)) return null;
    wave(s, r, kit);
    to(s, 'waves');
    return null;
  }
  if (s.stage === 'waves') {
    if (r.rook) {
      // (Out of the way of it, in front of the soldiers on the far side.)
      const u = r.rook;
      const d = Math.hypot(u.x - s.x, u.z - s.z) || 1;
      u.rook!.home = { x: s.x + ((u.x - s.x) / d) * (s.r - 1), z: s.z + ((u.z - s.z) / d) * (s.r - 1) };
      u.rook!.mark = { x: p.x, z: p.z };
    }
    if (s.t < 1.5 || kit.called() > 0) {
      s.pause = 1.6;
      return null;
    }
    if (!here || (s.pause -= dt) > 0) return null;
    if (s.wave < WAVES) {
      wave(s, r, kit);
      s.t = 0;
      return null;
    }
    kit.stand();
    // On the far side of the ring from you.
    if (r.rook) {
      // Been here all along: they come out to you.
      const u = r.rook;
      const d = Math.hypot(u.x - p.x, u.z - p.z) || 1;
      const near = Math.min(d, 6);
      Object.assign(u.rook!, { home: { x: p.x + ((u.x - p.x) / d) * near, z: p.z + ((u.z - p.z) / d) * near }, mark: { x: p.x, z: p.z } });
      to(s, 'arrive');
      return { x: u.x, z: u.z };
    }
    const a = Math.atan2(s.x - p.x, s.z - p.z);
    const x = s.x + Math.sin(a) * 7;
    const z = s.z + Math.cos(a) * 7;
    const u = kit.rook(x, z, !up);
    r.rook = u;
    u.leap = FROM;
    u.rook!.mark = { x: p.x, z: p.z };
    kit.act('rook.arrive', u.x, u.z);
    to(s, 'arrive');
    return { x: u.x, z: u.z };
  }
  const u = r.rook;
  if (!u) return null;
  const m = u.rook!;
  if (s.stage === 'arrive') {
    m.mark = { x: p.x, z: p.z };
    u.leap = !up && s.t < ARRIVE ? FROM * Math.min(1, Math.max(0, (ARRIVE - s.t) / 0.22)) : 0;
    if (s.t < ARRIVE) return null;
    if (r.stage !== 'arrive') {
      r.stage = 'arrive';
      say(r, said.arrive);
      return null;
    }
    // (Selwyn has somewhere to be, and says so first.)
    const hers = (r.line && r.voice === 'arbiter') || r.queue.some((l) => typeof l !== 'string' && l[0] === 'arbiter');
    if (s.arbiter && !hers) {
      if (!s.leaving) kit.act('arbiter.leave', s.arbiter.x, s.arbiter.z, s.arbiter);
      s.leaving = (s.leaving ?? 0) + dt;
      s.help = Infinity;
      if (s.leaving > 0.7) {
        kit.remove(s.arbiter);
        s.arbiter = null;
      }
    }
    if (!quiet(r) || !here || s.arbiter) return null;
    r.stage = 'here';
    u.team = 1;
    fight(u, 0.5);
    kit.lock(u);
    to(s, 'duel');
    return null;
  }
  /** They've had enough, however it came to that. */
  const beaten = () => {
    kit.act('sunder.blast', u.x, u.z);
    u.hp = u.maxHp * DONE;
    u.team = 0;
    Object.assign(u, { state: 'move', timer: 0, down: 0 });
    r.outcome = 'beaten';
    r.stage = 'yield';
    sim.lock = null;
    say(r, [...said.won, ...said.yield]);
    to(s, 'yield');
    // (Those who'll set it all going again are the ones both armies take their orders from.)
    if (up) for (const [name, side] of [[SPEAKER.vale.name, 1], [SPEAKER.rime.name, -1]] as const) {
      const a = Math.atan2(u.x - p.x, u.z - p.z);
      kit.forward(name, s.x - Math.sin(a) * 1.5 + Math.cos(a) * side * 4.2, s.z - Math.cos(a) * 1.5 - Math.sin(a) * side * 4.2);
    }
    return { x: u.x, z: u.z };
  };
  if (s.stage === 'duel') {
    if (!here) {
      if (!s.away) {
        s.away = true;
        s.falling = [];
        still(u);
        if (p.down > 0) {
          say(r, said.lost);
          m.ease = Math.max(0.5, m.ease * 0.86);
          u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.06);
        }
      }
      m.mark = { x: s.x, z: s.z };
      return null;
    }
    if (s.away) {
      s.away = false;
      fight(u, 1.2);
      kit.lock(u);
    }
    const left = u.hp / u.maxHp;
    if (left <= DONE + 0.002 && !p.dash && landed(p)) {
      s.falling = [];
      still(u);
      return beaten();
    }
    if (!s.half && left < HALF && left > LAST) {
      s.half = true;
      s.next = 1.2;
      say(r, said.half);
    }
    if (s.half && (s.next -= dt) <= 0) {
      // Where you are, where you're going, and somewhere near.
      s.next = 6.2 + sim.random() * 2;
      for (let i = 0; i < 4; i++) {
        const a = sim.random() * Math.PI * 2;
        const far = i < 2 ? 0 : 4 + sim.random() * 3;
        const x = p.x + p.vx * (i === 1 ? 0.8 : 0) + Math.sin(a) * far;
        const z = p.z + p.vz * (i === 1 ? 0.8 : 0) + Math.cos(a) * far;
        s.falling.push({ x, z, t: up ? TELL.bolt : STAR_TELL, you: true });
        kit.act(up ? 'sunder.bolt' : 'sunder.star', x, z);
      }
    }
    if (left > LAST + 0.002 || p.dash || (m.move !== 'idle' && m.move !== 'rest') || (u.casts && u.casts.stage !== 'none') || !landed(p)) return null;
    // The last of it. The two of you go to either end.
    s.falling = [];
    still(u);
    const a = levelest(sim.arena.heightAt, s, Math.atan2(u.x - p.x, u.z - p.z), APART);
    const end = (k: number, q: { x: number; z: number }) => ({ x: s.x + Math.sin(a) * APART * k, z: s.z + Math.cos(a) * APART * k, x0: q.x, z0: q.z });
    s.clash = { k: 0.5 + 0.35 * Math.min(1, Math.max(0, (LAST - left) / (LAST - DONE))), t: 0, you: end(-1, p), them: end(1, u), won: null };
    m.clash = s.clash;
    m.pour = { c: s.clash, foe: true };
    s.tapped = false;
    // (Seen from off to one side: from straight behind you, all of it would be in the way of all the rest.)
    sim.lock = null;
    kit.act('sunder.clash', s.x, s.z, u);
    say(r, said.clash);
    to(s, 'clash');
    return { x: s.clash.you.x + Math.sin(a + 0.75) * 12, z: s.clash.you.z + Math.cos(a + 0.75) * 12 };
  }
  if (s.stage === 'clash') {
    const c = s.clash!;
    c.t += dt;
    const k = easeOut(Math.min(1, c.t / 0.5));
    p.x = lerp(c.you.x0, c.you.x, k);
    p.z = lerp(c.you.z0, c.you.z, k);
    kit.put(u, lerp(c.them.x0, c.them.x, k), lerp(c.them.z0, c.them.z, k));
    p.yaw = Math.atan2(u.x - p.x, u.z - p.z);
    p.vx = p.vz = 0;
    p.safe = p.bound = p.casting = 0.25;
    m.mark = { x: p.x, z: p.z };
    m.home = { x: u.x, z: u.z };
    u.yaw = Math.atan2(p.x - u.x, p.z - u.z);
    Object.assign(u, { state: 'windup', timer: 0.3, swing: 0 }); // (kept at it: how they stand is in `pour`)
    c.press = Math.max(0, (c.press ?? 0) - dt * 4.5);
    if (c.t < LEAD) {
      s.tapped = false;
      return null;
    }
    s.tapAt -= dt;
    if (s.tapped && s.tapAt <= 0) {
      s.tapAt = 0.07;
      c.k += TAP * (1 + 0.3 * s.tries);
      c.press = 1;
    }
    s.tapped = false;
    // (They come at you in surges.)
    c.k -= dt * (PUSH + 0.07 * Math.sin(c.t * 2.3)) * (s.tries ? 0.8 : 1);
    if (c.k > 0 && c.k < 1) return null;
    c.won = c.k >= 1;
    s.clash = m.clash = m.pour = null;
    r.hintLeft = 0;
    if (c.won) {
      return beaten();
    }
    s.tries++;
    kit.act('sunder.blast', p.x, p.z);
    p.safe = p.bound = p.casting = 0;
    kit.hurt(LOST, u);
    say(r, said.lost);
    u.hp = Math.max(u.hp, u.maxHp * LAST) + u.maxHp * 0.07;
    fight(u, 1.6);
    kit.lock(u);
    to(s, 'duel');
    return null;
  }
  if (s.stage === 'yield') {
    m.mark = { x: p.x, z: p.z };
    if (!quiet(r)) return null;
    kit.act('rook.vanish', u.x, u.z, u);
    r.stage = 'gone';
    kit.end(!up);
    to(s, 'out');
    return null;
  }
  if (s.stage === 'out') {
    if (r.stage === 'gone' && s.t > 0.2 && u.leap !== GONE) {
      u.leap = GONE; // (gone: only waiting to be forgotten)
      kit.remove(u);
      say(r, said.end);
    }
    if (s.t > 2 && quiet(r)) to(s, 'done');
  }
  return null;
}
const FROM = 24;
const GONE = 60;

function wave(s: Sunder, r: Rival, kit: SunderKit) {
  s.wave++;
  if (s.path === 'uphold') kit.call(s.wave === 1 ? 8 : 10);
  else {
    kit.wardens(s.wave === 1 ? 8 : 11);
    kit.rally(6);
  }
  say(r, s.wave === 1 ? SUNDER[s.path].first : SUNDER[s.path].second);
}

/** Selwyn, on your side: at your elbow, with a few of her stars for whoever's nearest you. */
function beside(s: Sunder, sim: Sim, dt: number, kit: SunderKit, here: boolean) {
  const u = s.arbiter;
  if (!u || s.stage === 'arrive') return;
  const p = sim.player;
  const x = p.x - Math.cos(p.yaw) * 3;
  const z = p.z + Math.sin(p.yaw) * 3;
  const d = Math.hypot(x - u.x, z - u.z);
  if (here && (p.onGround || p.wings?.open) && d > 16) {
    kit.act('arbiter.flit', u.x, u.z);
    kit.put(u, x, z);
    kit.act('arbiter.flit', u.x, u.z);
  } else if (!here || !keepUp(u, x, z, dt, kit.walk)) u.rook!.mark = { x: p.x + Math.sin(p.yaw) * 12, z: p.z + Math.cos(p.yaw) * 12 };
  if (!here || (s.stage !== 'posts' && s.stage !== 'waves') || (s.help -= dt) > 0) return;
  const near = sim.units.filter((o) => o.team === 1 && o.state !== 'dead' && Math.hypot(o.x - p.x, o.z - p.z) < 18);
  s.help = near.length ? 5.5 : 1;
  const at: Unit[] = [];
  for (const o of near) if (at.length < 4 && at.every((q) => Math.hypot(q.x - o.x, q.z - o.z) > 3.4)) at.push(o);
  if (!at.length) return;
  Object.assign(u, { state: 'windup', timer: 0.9, swing: 3 });
  u.blows++;
  for (const o of at) {
    s.falling.push({ x: o.x, z: o.z, t: STAR_TELL, you: false });
    kit.act('arbiter.star', o.x, o.z);
  }
}

/** The line over the fight. */
export function sunderLabel(s: Sunder, left: number): string {
  const n = s.posts.filter((q) => q.done).length;
  if (s.stage === 'posts') return `${s.path === 'uphold' ? 'Posts taken back' : 'Armies told'}: ${n} of ${s.posts.length}`;
  if (s.stage === 'waves') return left > 0 ? `${s.path === 'uphold' ? 'Both armies' : 'The Concord'} · ${left} coming at you` : 'Catch your breath';
  return s.stage === 'duel' || s.stage === 'clash' ? 'Between the two of you' : 'The Sundering';
}

// ---------------------------------------------------------------------------------------------------------------------
// What it looks like.

const WARN = '#ff7a4a';
const POST_LIT = 2;
/** A command post: a light that can be seen from across the field, and orders lying about. */
function post(gold: boolean) {
  const { ax: x, ay: y, az: z } = st.c;
  const color = gold ? GOLD : STORM;
  const k = Math.min(1, st.t * 3) * (1 - seg(POST_LIT, POST_LIT + 0.35));
  if (k <= 0) return;
  prop(0, 'circle', x, y + 0.1, z, NEAR, 0.7 * k, color);
  prop(1, 'pillar', x, y, z, 0.7, 0.5 * k, color).h = 34;
  if (on(0.4)) paper(x, y + 1.2, z, 2);
}
/** Loose pages, taking their time coming down. */
const paper = (x: number, y: number, z: number, n: number) => sparks(x, y, z, n, 2.2, { life: 2.2, size: 0.42, color: '#fffaf0', fadeTo: '#e9d9b0', gravity: 1.2, drag: 1.6, glow: false });
defineAct('sunder.post', POST_LIT + 0.4, () => post(true));
defineAct('sunder.theirs', POST_LIT + 0.4, () => post(false));
/** The letters, out where everybody can see them. */
defineAct('sunder.break', 2.2, () => {
  const { ax: x, ay: y, az: z } = st.c;
  if (on(0)) sound('page', x, z, 120, 1);
  if (during(0.1, 1.3)) prop(0, 'circle', x, y + 0.14, z, lerp(NEAR, 24, easeOut(seg(0.1, 1.3))), 0.8 * (1 - seg(0.1, 1.3)), '#fff3cf');
  beats(0, 1.4, 22, (i) => {
    const a = i * 2.4;
    const far = 3 + rnd(i) * 9;
    const tx = x + Math.sin(a) * far;
    const tz = z + Math.cos(a) * far;
    streak(x, y + 1.5, z, tx, y + 2.6 + rnd(i, 2) * 2, tz, 0.14, 0.45, '#fff3cf');
    paper(tx, y + 2.8, tz, 4);
    if (i % 5 === 0) sound('page', tx, tz, 70, 0.8);
  });
  if (!on(0.1)) return;
  ringOut(x, z, 2, 44, 1, { color: GOLD });
  paper(x, y + 3, z, 26);
  light(x, y + 3, z, 12, 34, 0.5, GOLD);
  sound('shimmer', x, z, 160, 1);
});
/** The Concord's people, back in, with their own. */
defineAct('sunder.mend', 2.1, () => {
  const { ax: x, ay: y, az: z } = st.c;
  if (on(0)) {
    sound('charge', x, z, 120, 0.7);
    sound('cast_light', x, z, 120, 0.8);
  }
  const k = seg(0, 0.8);
  const fade = 1 - seg(1.5, 2.1);
  prop(0, 'circle', x, y + 0.12, z, lerp(9, NEAR, easeOut(k)), fade, GOLD);
  prop(1, 'circle', x, y + lerp(9, 0.2, easeOut(k)), z, 2.4, fade, '#fff3cf');
  prop(2, 'pillar', x, y, z, 1.4 * k, 0.8 * fade, GOLD).h = 40;
  if (!on(0.8)) return;
  ringOut(x, z, 2, 44, 1, { color: GOLD });
  floor('burst', x, z, 10, 0.6, { color: GOLD });
  paper(x, y + 2.4, z, 22);
  sparks(x, y + 2, z, 20, 8, { life: 0.9, size: 0.34, color: '#ffffff', fadeTo: GOLD, gravity: 2, drag: 2 });
  light(x, y + 3, z, 14, 34, 0.45, GOLD);
  shake(0.4 * felt(x, z));
  sound('page', x, z, 120, 1);
});
/** Venn's copies, passed round. */
defineAct('sunder.pages', 2.6, () => {
  const { ax: x, ay: y, az: z } = st.c;
  if (on(0)) sound('page', x, z, 80, 1);
  beats(0, 1.4, 26, (i) => {
    const a = i * 2.4;
    const far = 5 + rnd(i) * 10;
    const tx = x + Math.sin(a) * far;
    const tz = z + Math.cos(a) * far;
    streak(x, y + 1.4, z, tx, y + 2.5 + rnd(i, 2) * 2, tz, 0.16, 0.5, '#fff3cf');
    sparks(tx, y + 2.6, tz, 3, 2.5, { life: 1.6, size: 0.42, color: '#fffaf0', fadeTo: '#e9d9b0', gravity: 1.6, drag: 1.6 });
    if (i % 5 === 0) sound('page', tx, tz, 60, 0.8);
  });
});
const drop = (time: number, wide: number) => {
  const { ax: x, ay: y, az: z } = st.c;
  const k = seg(0, time);
  prop(0, 'circle', x, y + 0.1, z, wide, 0.4 + 0.6 * k, WARN);
  prop(1, 'circle', x, y + 0.13, z, wide * lerp(2, 1, k), 0.6 * k, '#ffd0a8');
};
/** The two halves of Perrin's new trick: hers, or their own. */
defineAct('sunder.star', STAR_TELL + 0.6, () => {
  const { ax: x, ay: y, az: z } = st.c;
  const T = STAR_TELL;
  if (st.t < T) {
    drop(T, STAR_WIDE);
    const f = seg(T - 0.45, T);
    if (f > 0) propTo(2, 'fallstar', x - 7 * (1 - f), lerp(y + 26, y + 0.6, f), z - 4 * (1 - f), x, y + 0.5, z, 1.5, Math.min(1, f * 4), GOLD).h = 14;
  }
  if (!on(T)) return;
  floor('burst', x, z, 6.5, 0.4, { grow: 1.3, color: GOLD });
  ringOut(x, z, 1, 7.5, 0.35, { color: GOLD });
  sparks(x, y + 0.5, z, 14, 9, { life: 0.5, size: 0.3, color: '#ffffff', fadeTo: GOLD, gravity: 9, drag: 1.5 });
  scorch(x, z, 1.5);
  light(x, y + 2, z, 8, 18, 0.24, GOLD);
  shake(0.3 * felt(x, z));
  sound('hit_spell', x, z, 60, 0.8);
});
defineAct('sunder.bolt', TELL.bolt + 0.6, () => {
  const { ax: x, ay: y, az: z } = st.c;
  const T = TELL.bolt;
  if (st.t < T) drop(T, BOLT_WIDE);
  if (!on(T)) return;
  strike(x, y, z, 30, 0.6, 0.3, st.c.key);
  jolt(x, y + 0.6, z, 1.4, 2);
  floor('crackle', x, z, 5.5, 0.9, { grow: 1.3, color: STORM, body: 0.4 });
  ringOut(x, z, 1, 8, 0.35, { color: STORM });
  scorch(x, z, 1.9);
  light(x, y + 2, z, 9, 22, 0.28, STORM);
  shake(0.4 * felt(x, z));
  sound('thunder', x, z, 90, 0.8);
});

/** All you have, and all they have, and where the two meet. */
defineAct('sunder.clash', 40, () => {
  const u = st.c.victims[0]?.u;
  const c = u?.rook?.clash;
  if (!c || !u) return;
  const p = st.p;
  const mine = st.c.color;
  // (Perrin's, or the King's.)
  const theirs = u.rook!.king ? '#ffd98a' : STORM;
  if (on(0)) {
    sound('charge', p.x, p.z, 90, 1);
    ringOut(p.x, p.z, 1, 9, 0.5, { color: mine });
    ringOut(u.x, u.z, 1, 9, 0.5, { color: theirs });
  }
  // (Out of what's in their hands, wherever that is; or from about there, if nobody's drawn them yet.)
  const a = c.at ?? { x: p.x + Math.sin(p.yaw), y: p.y + 1.45, z: p.z + Math.cos(p.yaw) };
  const b = u.rook!.pour?.at ?? { x: u.x - Math.sin(p.yaw), y: u.y + 1.45, z: u.z - Math.cos(p.yaw) };
  const lead = seg(DRAWN + 0.06, LEAD);
  const press = c.press ?? 0;
  // Drawn in to it from all round, while it's held back.
  const full = easeOut(seg(0.08, DRAWN));
  const flare = 1 + 0.12 * Math.sin(st.t * 37);
  for (const [i, q, tint] of [[6, a, mine], [7, b, theirs]] as const) {
    const more = i === 6 ? 0.22 * press : 0;
    prop(i, 'orb', q.x, q.y, q.z, (lead > 0 ? 0.2 + 0.5 * more : 0.26 * full) * flare, 1, tint);
    prop(i + 2, 'orb', q.x, q.y, q.z, (lead > 0 ? 0.1 + more * 0.3 : 0.11 * full) * flare, 1, '#ffffff');
  }
  beats(0, DRAWN, 60, (i) => {
    for (const [q, tint] of [[a, mine], [b, theirs]] as const) {
      const t = rnd(i, 5) * Math.PI * 2;
      const r = 1.3 + rnd(i, 6);
      streak(q.x + Math.sin(t) * r, q.y + 1.6 * (rnd(i, 7) - 0.4), q.z + Math.cos(t) * r, q.x, q.y, q.z, 0.09, 0.16, i % 3 ? tint : '#ffffff');
    }
  });
  if (lead <= 0) return;
  if (on(DRAWN + 0.06)) {
    for (const [q, w, tint] of [[a, p, mine], [b, u, theirs]] as const) {
      card({ tile: 'glint', x: q.x, y: q.y, z: q.z, size: 2.6, life: 0.2, hot: 1, color: '#ffffff' });
      ringOut(w.x, w.z, 1, 7, 0.4, { color: tint });
      light(q.x, q.y, q.z, 5, 14, 0.25, tint);
    }
    shake(0.5);
    sound('cast_light', p.x, p.z, 90, 1);
  }
  const at = (k: number) => [lerp(a.x, b.x, k), lerp(a.y, b.y, k), lerp(a.z, b.z, k)] as const;
  // (They set off from either end, meet in the middle, and it's a push from there.)
  const meet = c.t < LEAD ? 0.5 : Math.min(0.94, Math.max(0.06, c.k));
  const beat = 1 + 0.08 * Math.sin(st.t * 31);
  const [ax, ay, az] = at(0);
  const [mx, my, mz] = at(lerp(0.03, meet, easeOut(lead)));
  const [bx, by, bz] = at(1);
  const [nx, ny, nz] = at(lerp(0.97, meet, easeOut(lead)));
  propTo(0, 'beam', ax, ay, az, mx, my, mz, 0.5 * beat + 0.24 * press, 1, mine).m = 2;
  propTo(1, 'beam', ax, ay, az, mx, my, mz, 0.2 + 0.1 * press, 1, '#ffffff').m = 2;
  propTo(2, 'beam', bx, by, bz, nx, ny, nz, 0.6 * (2 - beat), 1, theirs).m = 2;
  propTo(3, 'beam', bx, by, bz, nx, ny, nz, 0.26, 1, '#ffffff').m = 2;
  if (lead < 1) return;
  if (on(LEAD)) {
    ringOut(mx, mz, 1, 26, 0.7, { color: '#ffffff' });
    shake(1.1);
    sound('boom', mx, mz, 160, 1);
    sound('thunder', mx, mz, 160, 1);
  }
  // Where they meet: the brighter the closer it is to over.
  const near = Math.abs(meet - 0.5) * 2;
  prop(4, 'orb', mx, my, mz, (0.62 + 0.3 * near) * beat, 1, '#fff6e0');
  prop(5, 'circle', mx, ground(mx, mz) + 0.14, mz, 3.4 + 1.6 * near, 0.8, meet > 0.5 ? mine : theirs);
  beats(LEAD, 40, 520, (i) => {
    const a = rnd(i, 1) * Math.PI * 2;
    if (i % 2) jolt(mx, my, mz, 1.2 + near, i);
    else streak(mx, my, mz, mx + Math.sin(a) * 4, my + 2.4 * (rnd(i, 2) - 0.3), mz + Math.cos(a) * 4, 0.16, 0.2, i % 4 ? theirs : mine);
    if (i % 3 === 0) sparks(mx, my, mz, 5, 11, { life: 0.5, size: 0.34, color: '#ffffff', fadeTo: i % 2 ? theirs : mine, gravity: 9, drag: 1.2 });
    if (i % 5 === 0) {
      card({ tile: 'crackle', x: mx, y: my, z: mz, size: 2.4 + near, grow: 1.5, life: 0.22, rot: a, color: i % 2 ? theirs : mine, hot: 1 });
      light(mx, my, mz, 5 + 3 * near, 20, 0.2, meet > 0.5 ? mine : theirs);
      shake(0.22 + 0.35 * near);
    }
    if (i % 9 === 0) sound(i % 2 ? 'cast_lightning' : 'hit_spell', mx, mz, 90, 0.5 + 0.4 * near);
    if (i % 12 === 0) scorch(mx, mz, 1.6);
    // (What's under whoever's being pushed back goes out from behind their heels.)
    if (i % 4 === 0) for (const [w, way, hard] of [[p, -1, 0.5 - meet], [u, 1, meet - 0.5]] as const) {
      if (hard < 0.06) continue;
      const [fx, fz] = [Math.sin(p.yaw) * way, Math.cos(p.yaw) * way];
      const side = (rnd(i, 8) - 0.5) * 0.9;
      sparks(w.x + fx * 0.7 + fz * side, w.y + 0.12, w.z + fz * 0.7 - fx * side, 2, 2.6, { life: 0.5, size: 0.4 + 0.4 * hard, color: '#cbbfa8', fadeTo: '#8a7a60', gravity: 5, drag: 2 });
    }
  });
});
/** And one of them gets there. */
defineAct('sunder.blast', 1.5, () => {
  const { ax: x, ay: y, az: z } = st.c;
  const k = seg(0, 0.9);
  if (k < 1) {
    prop(0, 'dome', x, y, z, lerp(1, 13, easeOut(k)), 1 - k, '#fff6e0');
    prop(1, 'pillar', x, y, z, 3.4 * (1 - k), 0.9 * (1 - k), STORM).h = 60;
  }
  if (!on(0)) return;
  strike(x, y, z, 36, 1, 0.4, 5);
  for (let i = 0; i < 8; i++) jolt(x + Math.sin(i * 0.8) * 3, y + 0.6, z + Math.cos(i * 0.8) * 3, 1.3, i);
  floor('burst', x, z, 15, 0.7, { grow: 1.3, color: '#fff6e0' });
  floor('crackle', x, z, 12, 1.4, { grow: 1.2, color: STORM, body: 0.4 });
  ringOut(x, z, 2, 40, 0.9, { color: '#ffffff' });
  ringOut(x, z, 1, 24, 0.6, { color: STORM });
  sparks(x, y + 1, z, 50, 17, { life: 1, size: 0.44, color: '#ffffff', fadeTo: STORM, gravity: 13, drag: 0.9 }, true);
  scorch(x, z, 3.4);
  light(x, y + 3, z, 20, 52, 0.6, '#fff6e0');
  shake(1.6);
  sound('explosion', x, z, 200, 1);
  sound('thunder', x, z, 200, 1);
  sound('boom', x, z, 200, 1);
});
