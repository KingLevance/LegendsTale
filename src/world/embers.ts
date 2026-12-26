/* The Record House, burning (act four, on the road where you mean to overthrow the Concord; what's said is in
   engine/records.ts). Arbiter Selwyn's people have set fire to every record of what it's done. Grandmaster Venn has a cart.

     hello   Venn, at the cart
     carry   boxes, one at a time, from in front of the burning buildings to the cart: four of the six. The Concord's people
             keep coming, and the fire takes a box if you leave it long enough (but never so many that it can't be done)
     hold    ...and see off whoever's left
     last    Venn's found something in one of them
     order   (reading it)
     end     and away */
import { FIRE } from '../engine/records';
import { far, hint, quiet, type NightBase, type NightKit, type Spot, type Thing } from './night';
import { say, sayNext, type Rival } from './rival';
import type { Sim, Unit } from './sim';
import { landed } from './wings';

export interface Embers extends NightBase {
  kind: 'embers';
  stage: 'hello' | 'carry' | 'hold' | 'last' | 'order' | 'end' | 'done';
  cart: Spot;
  ways: Spot[];
  venn: Unit | null;
  /** Buildings still to catch; and seconds since it began. */
  dry: Spot[];
  clock: number;
  saved: number;
  /** How many lots of them have come, and which way the next will. */
  wave: number;
  way: number;
  nextWave: number;
}
export const NEED = 4;
const REACH = 2.4;
const AT_CART = 5;
/** When the fire takes a box, if there's one to spare (seconds). */
const TAKEN = [75, 130];
const CATCHES = [0.5, 24, 58];
const WAVES = [5, 6, 7, 6, 6];
/** Another lot of them comes this long after the last, if it hasn't been brought on sooner. */
const GAP = 26;

export function makeEmbers(spots: Record<string, Spot[]>, homes: Spot[]): Embers {
  const cart = spots.cart[0];
  return { kind: 'embers', stage: 'hello', t: 0, x: cart.x + 1, z: cart.z + 7, things: spots.boxes.map((q) => ({ ...q, is: 'there' })), page: null, dark: false, cart, ways: spots.ways, venn: null, dry: homes, clock: 0, saved: 0, wave: 0, way: 0, nextWave: Infinity };
}

export function stepEmbers(s: Embers, r: Rival, sim: Sim, dt: number, kit: NightKit): Spot | null {
  const p = sim.player;
  const here = p.down === 0 && !p.travel;
  const to = (stage: Embers['stage']) => void Object.assign(s, { stage, t: 0 });
  const held = s.things.find((q) => q.is === 'held');
  if (!s.venn) {
    s.venn = kit.someone('Grandmaster Venn', 'venn', s.cart.x + 2.6, s.cart.z + 1.8);
    r.outcome = 'met';
  }
  const v = s.venn;
  // (Stays by the cart, and watches you.)
  v.going = { x: p.x, z: p.z, near: 1e3 };
  // (The fire waits for Venn to finish.)
  if (s.stage !== 'hello') s.clock += dt;
  if (s.dry.length && s.clock > CATCHES[CATCHES.length - s.dry.length]) kit.burn(s.dry.shift()!);

  if (s.stage === 'hello') {
    if (r.said === 0) {
      if (!here || !landed(p)) return null;
      r.said = 1;
      say(r, FIRE.hello);
      to('hello');
      return v;
    }
    if (quiet(r) || far(p, s.cart) > 12) to('carry');
    return null;
  }

  if (s.stage === 'carry') {
    // Fallen with a box in your hands: it's lying where you dropped it.
    if (held && !here) {
      held.is = 'there';
      return null;
    }
    if (!here) return null;
    if (held) {
      held.x = p.x;
      held.z = p.z;
      if (far(p, s.cart) < AT_CART) {
        held.is = 'gone';
        s.saved++;
        kit.sound('equip', s.cart.x, s.cart.z);
        kit.feed(`${s.saved} of ${NEED} boxes on the cart`);
        if (s.saved < NEED) sayNext(r, FIRE.boxes[s.saved - 1]);
        else {
          for (const q of s.things) q.is = 'gone';
          to('hold');
          return null;
        }
        s.nextWave = Math.min(s.nextWave, s.clock + 4);
      }
    } else {
      const box = s.things.find((q) => q.is === 'there' && far(q, p) < REACH);
      if (box) {
        box.is = 'held';
        kit.sound('pickup', p.x, p.z);
        // (The first one brings them.)
        if (!s.wave) s.nextWave = s.clock + 1;
      }
    }
    // The fire has one, if you've been that long about it.
    const left = s.things.filter((q) => q.is === 'there');
    if (left.length + (held ? 1 : 0) + s.saved > NEED && s.clock > TAKEN[s.things.length - s.saved - left.length - (held ? 1 : 0)]) {
      const q = left.reduce((a, b) => (far(a, p) > far(b, p) ? a : b));
      q.is = 'gone';
      kit.act('cause.fire', q.x, q.z);
      kit.feed('The fire’s taken one of the boxes!');
    }
    if (s.clock > s.nextWave && kit.left() < 5 && s.wave < WAVES.length) {
      const said = s.wave === 0 ? FIRE.first : FIRE.waves[s.wave - 1];
      come(s, sim, kit);
      if (said) sayNext(r, said);
      s.nextWave = s.clock + GAP;
    }
    if (s.saved < NEED) hint(r, held && s.saved < NEED ? 'Take the box to Venn’s cart' : left.length ? 'Pick up a box before the fire gets it' : 'Get the box you dropped');
    return null;
  }

  if (s.stage === 'hold') {
    const left = kit.left();
    if (left > 0) {
      hint(r, 'That’s enough boxes. Keep them away from the cart!');
      return null;
    }
    if (!here || !quiet(r)) return null;
    if (far(p, s.cart) > 9) {
      hint(r, 'Go back to Venn’s cart');
      return null;
    }
    say(r, FIRE.last);
    to('last');
    return v;
  }
  if (s.stage === 'last') {
    if (s.t < 0.5 || !quiet(r)) return null;
    s.page = 'order';
    kit.sound('page', p.x, p.z);
    to('order');
    return null;
  }
  if (s.stage === 'order') {
    if (s.page) return null;
    say(r, FIRE.end);
    to('end');
    return null;
  }
  if (s.stage === 'end' && s.t > 0.5 && quiet(r)) to('done');
  return null;
}

/** In over the fence, from the side furthest from you but one. */
function come(s: Embers, sim: Sim, kit: NightKit) {
  const p = sim.player;
  const ways = [...s.ways].sort((a, b) => far(b, p) - far(a, p)).slice(0, 3);
  const at = ways[s.way++ % ways.length];
  const n = WAVES[s.wave++];
  for (let i = 0; i < n; i++) kit.warden(at.x + Math.sin((i / n) * 6.28) * 2.6, at.z + Math.cos((i / n) * 6.28) * 2.6, i);
  kit.act('arbiter.flit', at.x, at.z);
}

export const embersLabel = (s: Embers) => (s.stage === 'hello' || s.stage === 'carry' ? `Boxes saved: ${s.saved} of ${NEED}` : 'The Record House');
export function embersWay(s: Embers, sim: Sim) {
  if (s.stage !== 'carry') return s.stage === 'hold' && !sim.units.some((u) => u.team === 1 && u.state !== 'dead') ? { at: s.cart, near: 7, say: 'Go back to Venn’s cart' } : null;
  if (s.things.some((q) => q.is === 'held')) return { at: s.cart, near: 6, say: 'Take it to Venn’s cart' };
  const p = sim.player;
  let best: Thing | null = null;
  for (const q of s.things) if (q.is === 'there' && (!best || far(q, p) < far(best, p))) best = q;
  return best && { at: best, near: 4, say: 'Save a box' };
}
