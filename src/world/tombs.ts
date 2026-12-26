/* The Kings' Hill (act five, on both roads; what's said is in engine/records.ts): eight tombs up a hill, one king in each,
   and all in the same handwriting. With Perrin, or by yourself.

     hello   at the bottom
     climb   from stone to stone, reading each. The statues along the way are only statues...
     fight   ...till you've read a couple of them
     top     the last of them, and what it all comes to
     keeper  whoever's been told to let nobody leave who's read them (that's a hunt, from there: see hunt.ts)
     end */
import { HILL } from '../engine/records';
import type { Path } from '../engine/story';
import { far, hint, quiet, type NightBase, type NightKit, type Spot } from './night';
import { say, sayNext, type Rival } from './rival';
import type { Sim, Unit } from './sim';
import { landed } from './wings';

export interface Tombs extends NightBase {
  kind: 'tombs';
  path: Path;
  stage: 'hello' | 'climb' | 'fight' | 'top' | 'keeper' | 'end' | 'done';
  read: number;
  /** The statues, in the order they wake, and how many have. */
  statues: Unit[];
  woken: number;
  /** So many more are to wake, once this stone's been read. */
  stirring: number;
  /** The keeper's up. */
  up: boolean;
}
const REACH = 3.4;
/** After how many stones they wake, and how many of them. */
const WAKES: Record<number, number> = { 2: 3, 5: 4, 7: 4 };

export const makeTombs = (path: Path, spots: Record<string, Spot[]>, statues: Unit[]): Tombs => ({ kind: 'tombs', path, stage: 'hello', stirring: 0, t: 0, ...spots.start[0], things: spots.tombs.map((q) => ({ ...q, is: 'there' })), page: null, dark: false, read: 0, statues, woken: 0, up: false });

export function stepTombs(s: Tombs, r: Rival, sim: Sim, _dt: number, kit: NightKit): Spot | null {
  const p = sim.player;
  const here = p.down === 0 && !p.travel;
  const to = (stage: Tombs['stage']) => void Object.assign(s, { stage, t: 0 });
  const said = HILL[s.path];

  if (s.stage === 'hello') {
    if (!here || !landed(p)) return null;
    // (With Perrin there, it's them that says it: see `beside` in rival.ts.)
    if (s.path === 'uphold') {
      r.outcome = 'met';
      if (r.said++ === 0) say(r, said.hello);
    }
    to('climb');
    return s.things[0];
  }
  if (s.stage === 'fight') {
    if (kit.left() > 0) {
      hint(r, 'Beat the statues!');
      return null;
    }
    to(s.read < s.things.length ? 'climb' : 'top');
    return null;
  }
  if (s.stage === 'climb') {
    if (!here) return null;
    if (s.stirring && quiet(r)) {
      if (!s.woken) sayNext(r, said.wake);
      for (const u of s.statues.slice(s.woken, s.woken + s.stirring)) {
        Object.assign(u, { statue: undefined, team: 1, going: undefined, stun: 1.2 });
        kit.act('arbiter.flit', u.x, u.z);
        kit.sound('slam', u.x, u.z);
      }
      s.woken += s.stirring;
      s.stirring = 0;
      kit.feed('The statues are moving!');
      to('fight');
      return null;
    }
    const next = s.things[s.read];
    const d = far(p, next);
    if (d > REACH) {
      if (quiet(r)) hint(r, s.read ? 'Go up to the next tomb' : 'Read the stone on the first tomb', 0.4);
      return null;
    }
    // (One at a time: whatever was being said about the last one is let finish.)
    if (!quiet(r)) return null;
    next.is = 'gone';
    say(r, said.stones[s.read]);
    s.read++;
    // (And the seal on it goes, and the lid with it: see nightview.ts.)
    kit.sound('slam', next.x, next.z);
    kit.sound('shimmer', next.x, next.z);
    kit.feed(`${s.read} of ${s.things.length} stones read`);
    const n = WAKES[s.read];
    if (s.read === s.things.length) to('top');
    else s.stirring = n ?? 0;
    return null;
  }
  if (s.stage === 'top') {
    if (s.t < 0.4 || !quiet(r)) return null;
    if (r.said < 100) {
      r.said = 100;
      say(r, said.top);
      return null;
    }
    s.up = true;
    kit.keeper();
    to('keeper');
    return null;
  }
  const h = sim.battle!.hunt!;
  if (s.stage === 'keeper') {
    if (!h.over || h.line || h.queue.length) return null;
    say(r, said.end);
    to('end');
    return null;
  }
  if (s.stage === 'end' && s.t > 0.5 && quiet(r)) to('done');
  return null;
}

export const tombsLabel = (s: Tombs) => (s.stage === 'keeper' ? 'The Kings’ Hill' : `Stones read: ${s.read} of ${s.things.length}`);
export function tombsWay(s: Tombs) {
  if (s.stage !== 'climb' && s.stage !== 'hello') return null;
  return { at: s.things[s.read], near: 4, say: s.read ? 'Read the next stone' : 'Read the first stone' };
}
