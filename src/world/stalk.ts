/* After Speaker Rime (act five, uphold; what's said is in engine/heir.ts). It's night in the Frostmark hills, and she's
   walking up the road with a lantern. Follow her, and don't be noticed.

     walk    she's on her way to the next place she'll stop. Too close and she hears you; too far and you lose her.
     stop    she has something to say to whoever used to live there...
     look    ...and then she looks round. Stand still, or have something between you.
     caught  she's seen you (or you've lost her): it goes dark, and you try that stretch again. It gets easier each time.
     stone   she's where she was going. Go up to her, and have it out.
     fight   she won't say which villages are next, so it comes to that (she fights as the hunted do: see hunt.ts).
     after   she's beaten, and tells you why it doesn't help.

   Lose to her and she's still there, by the stone: you needn't creep after her again (`known`). The sim runs it
   (`stepStalk`). */
import { HEIR, LANTERN } from '../engine/heir';
import { RIME_ALONE } from '../engine/rime';
import type { HuntDef } from '../engine/types';
import { say, sayNext, type Rival } from './rival';
import type { Sim, Unit } from './sim';
import { landed } from './wings';

type Spot = { x: number; z: number };
export interface Stalk {
  stage: 'walk' | 'stop' | 'look' | 'caught' | 'stone' | 'talk' | 'fight' | 'after' | 'done';
  t: number;
  who: Unit;
  /** Where she starts, everywhere she stops, and the stone; and which of them she's making for. */
  stops: Spot[];
  at: number;
  /** Which way she's looking. */
  yaw: number;
  /** How nearly she's noticed you (0..1), and how long she's been out of sight. */
  seen: number;
  lost: number;
  /** How far off she is, metres. */
  far: number;
  /** Times you've had to try again; and the furthest stop she's said her piece at. */
  again: number;
  told: number;
  /** The two of you are still talking: she's in no hurry to be off. */
  hello?: boolean;
  /** You've been here before. */
  known: boolean;
  /** Where she's put her lantern down. */
  lamp?: Spot;
  /** It's gone dark (while you're both put back). */
  dark: boolean;
}
export interface StalkKit {
  put(u: Unit, x: number, z: number): void;
  /** You, back down the road, looking at a spot. */
  back(x: number, z: number, to: Spot): void;
  /** Nothing stands between two spots. */
  clear(a: Spot, b: Spot): boolean;
  /** You've found where she goes. */
  found(): void;
  /** She's up against you, and there's a fight in her; and she's had enough of it. */
  square(u: Unit, fight: HuntDef): Unit;
  giveUp(u: Unit): void;
}

const NEAR = 8;
const FAR = 46;
const SIGHT = 42;
const LOOK = 3;
/** Long enough to let go of the stick. */
const GRACE = 0.5;
const BEHIND = 17;

export const makeStalk = (who: Unit, stops: Spot[], known = false): Stalk => ({ stage: known ? 'stone' : 'walk', t: 0, who, stops, known, at: known ? stops.length - 1 : 1, yaw: Math.atan2(stops[1].x - stops[0].x, stops[1].z - stops[0].z), seen: 0, lost: 0, far: 0, again: 0, told: 0, dark: false });
const quiet = (r: Rival) => !r.line && !r.queue.length;
const toward = (a: Spot, b: Spot) => Math.atan2(b.x - a.x, b.z - a.z);
/** She's stopped, and out of earshot; or it's the two of you talking. */
export const calmStalk = (s: Stalk) => !!s.hello || s.stage === 'stop' || s.stage === 'stone' || s.stage === 'talk' || s.stage === 'after';
/** You're not to be seen, or it's only talk: nobody's fighting. */
export const hushed = (s: Stalk | undefined) => !!s && s.stage !== 'fight';
/** How far back down the road you're put, from where she sets off. */
export function behind(s: Stalk): Spot {
  const from = s.stops[s.at - 1];
  const a = toward(s.stops[s.at], from);
  return { x: from.x + Math.sin(a) * BEHIND, z: from.z + Math.cos(a) * BEHIND };
}

export function stepStalk(s: Stalk, r: Rival, sim: Sim, dt: number, kit: StalkKit): Spot | null {
  const p = sim.player;
  const u = s.who;
  const here = p.down === 0 && !p.travel;
  const hint = (text: string, time = 0.3) => Object.assign(r, { hint: text, hintLeft: time });
  const to = (stage: Stalk['stage']) => Object.assign(s, { stage, t: 0 });
  /** She turns that way (on the spot). */
  const face = (yaw: number, quick = 5) => {
    s.yaw += Math.atan2(Math.sin(yaw - s.yaw), Math.cos(yaw - s.yaw)) * Math.min(1, quick * dt);
    u.going = { x: u.x + Math.sin(s.yaw) * 0.5, z: u.z + Math.cos(s.yaw) * 0.5, near: 1 };
  };
  s.t += dt;
  s.far = Math.hypot(u.x - p.x, u.z - p.z);
  if (r.said === 0 && !s.known) {
    face(s.yaw);
    if (!here || s.t < 1.2 || !landed(p)) return null;
    r.said = 1;
    say(r, LANTERN.hello);
    s.hello = true;
    to('walk');
    return { x: u.x, z: u.z };
  }
  if (s.hello) {
    face(s.yaw);
    s.t = 0;
    s.hello = !quiet(r);
    return null;
  }
  const goal = s.stops[s.at];
  const last = s.at === s.stops.length - 1;

  if (s.stage === 'walk' || s.stage === 'stop' || s.stage === 'look') {
    let much = 0;
    // (Not while you're stood still for what's being said.)
    if (here && !(r.calm && !quiet(r))) {
      if (s.far < NEAR) much += 1.1;
      if (p.casting > 0 && s.far < SIGHT) much += 2;
      if (s.stage === 'look' && s.t > GRACE && s.far < SIGHT && (Math.hypot(p.vx, p.vz) > 0.9 || !p.onGround) && kit.clear(u, p)) much += 1.8;
    }
    s.seen = Math.max(0, s.seen + (much ? much / (1 + s.again * 0.4) : -0.35) * dt);
    s.lost = s.far > FAR ? s.lost + dt : 0;
    if (s.seen >= 1 || s.lost > 9) {
      say(r, s.seen >= 1 ? LANTERN.caught[s.again % LANTERN.caught.length] : LANTERN.lost);
      s.again++;
      r.hintLeft = 0;
      to('caught');
      return null;
    }
    if (s.stage === 'look') hint(much ? 'She’s looking! Stand still!' : 'Stand still.');
    else if (s.far < NEAR + 3) hint('Too close. Drop back!');
    else if (s.far > FAR - 8) hint('You’re losing her. Catch up!');
    else if (s.stage === 'stop') hint('She’s stopped. Get ready to stand still.');
    else if (s.at === 1 && s.t < 8) hint('Follow the lantern, and don’t get too close.');
  }

  if (s.stage === 'walk') {
    s.yaw = u.yaw;
    u.going = { x: goal.x, z: goal.z, near: 1.2 };
    if (Math.hypot(goal.x - u.x, goal.z - u.z) > 1.5) return null;
    if (last) {
      r.hintLeft = 0;
      to('stone');
      return null;
    }
    if (s.told < s.at) {
      s.told = s.at;
      sayNext(r, LANTERN.stops[s.at - 1].said);
    }
    to('stop');
  } else if (s.stage === 'stop') {
    // (Looking at what's left of it.)
    face(toward(s.stops[s.at - 1], goal) + (s.at % 2 ? 1.1 : -1.1), 3);
    if (s.t > 1.4 && quiet(r)) to('look');
  } else if (s.stage === 'look') {
    // (Back down the road, one side and then the other.)
    face(toward(goal, s.stops[s.at - 1]) + Math.sin(s.t * 2.1) * 0.7, 7);
    if (s.t < LOOK) return null;
    const { then } = LANTERN.stops[s.at - 1];
    if (then && s.told === s.at) sayNext(r, then);
    s.at++;
    to('walk');
  } else if (s.stage === 'caught') {
    face(toward(u, p), 8);
    s.dark = s.t > 2 && s.t < 3.2;
    if (s.t < 2.8 || s.seen < 0) return null;
    // Back to the last place she stopped, and you behind her.
    const from = s.stops[s.at - 1];
    const b = behind(s);
    kit.put(u, from.x, from.z);
    kit.back(b.x, b.z, from);
    Object.assign(s, { seen: 0, lost: 0, dark: false });
    s.yaw = toward(from, goal);
    to('walk');
    return { x: u.x, z: u.z };
  } else if (s.stage === 'stone') {
    face(toward(s.stops[s.at - 1], goal), 3);
    if (s.far > 5.5 || !here) {
      hint('Go up to her.');
      return null;
    }
    r.hintLeft = 0;
    say(r, r.call.over ? LANTERN.out : r.call.again ? LANTERN.again : s.known ? LANTERN.back : HEIR.uphold.face);
    kit.found();
    to('talk');
    return { x: u.x, z: u.z };
  } else if (s.stage === 'talk') {
    face(s.t < 1.2 ? s.yaw : toward(u, p), 3);
    if (s.t < 1.5 || !quiet(r)) return null;
    s.lamp = { x: u.x, z: u.z };
    s.who = kit.square(u, RIME_ALONE);
    to('fight');
  } else if (s.stage === 'fight') {
    if (u.hp > 1 && u.state !== 'dead') return null;
    kit.giveUp(u);
    r.outcome = 'met';
    say(r, [...RIME_ALONE.end.map((line): ['rime', string] => ['rime', line]), ...(r.call.again ? LANTERN.bye : LANTERN.after)]);
    to('after');
    return { x: u.x, z: u.z };
  } else if (s.stage === 'after') {
    face(toward(u, p), 3);
    if (s.t > 1.5 && quiet(r)) to('done');
  }
  return null;
}

export function stalkLabel(s: Stalk): string {
  if (s.stage === 'fight') return 'Between the two of you';
  if (['stone', 'talk', 'after', 'done'].includes(s.stage)) return 'Eskerfell';
  return `Speaker Rime: ${Math.round(s.far)} m ahead`;
}
