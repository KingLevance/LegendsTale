/* What's drawn on the ground lies on it. A circle, a ring or a shock wave is a square card, and laid dead level it's on
   the ground only where that's level: on a slope one side of it hangs in the air and the other's buried; and one put down
   where the ground was before a blow dug it out from under stays up there by itself. So a card laid flat is bent over the
   ground as it lies now, a corner at a time, and comes down with it. (One that's meant to be up in the air stays level.) */

import * as THREE from 'three';
import type { Arena } from './arena';

/** How far off the ground a circle can be and still be on it; and by where it's one that's up in the air. */
const LOW = 0.6;
const HIGH = 1.5;
/** Clear of the ground by this at least (the ground's corners aren't the card's), and what counts as level. */
const CLEAR = 0.1;
const LEVEL = 0.03;
/** How long the ground's lie is remembered when there's no great move on. */
const RECALL = 2;

let arena: Arena | null = null;
/** The ground as it was when the move began: what's put down at a height worked out then was put down on that. */
let was: Float32Array | null = null;
/** (And a while on from that: what `was` is to be next, so that it's never the ground of only a moment ago.) */
let since: Float32Array | null = null;
let of: unknown = null;
let at = 0;

/** Each frame: whose ground, which move's on (null: none), and the time. */
export function groundIs(a: Arena, move: number | null, time: number) {
  const g = a.grid;
  const fresh = a !== arena;
  arena = a;
  if (!g) {
    was = since = null;
    return;
  }
  if (!fresh && (move === null ? of === null && Math.abs(time - at) < RECALL : of === move)) return;
  if (fresh || !was || !since || was.length !== g.h.length) [was, since] = [g.h.slice(), g.h.slice()];
  else if (move !== null) {
    was.set(g.h);
    since.set(g.h);
  } else {
    [was, since] = [since, was];
    since.set(g.h);
  }
  of = move;
  at = time;
}

function before(x: number, z: number): number {
  const g = arena?.grid;
  if (!g || !was) return arena?.heightAt(x, z) ?? 0;
  const u = (x - g.x0) / g.cell;
  const v = (z - g.z0) / g.cell;
  if (!(u >= 0 && v >= 0 && u < g.cols && v < g.rows)) return arena!.heightAt(x, z);
  const [i, j] = [Math.floor(u), Math.floor(v)];
  const [fu, fv] = [u - i, v - j];
  const n = j * (g.cols + 1) + i;
  const far = was[n + g.cols + 2];
  return fu + fv <= 1
    ? was[n] + fu * (was[n + 1] - was[n]) + fv * (was[n + g.cols + 1] - was[n])
    : far + (1 - fu) * (was[n + g.cols + 1] - far) + (1 - fv) * (was[n + 1] - far);
}

/** How far off the ground something at `y` was meant to be: off this ground, or off what was here when the move began. */
export function liftOf(x: number, y: number, z: number): number {
  const now = y - (arena?.heightAt(x, z) ?? y);
  const then = y - before(x, z);
  return Math.abs(then) < Math.abs(now) && then > -0.5 && then < HIGH ? then : now;
}

/** How much a card this far off the ground is to follow it: all the way, or (up in the air) not at all. */
const follows = (lift: number) => {
  const k = Math.min(1, Math.max(0, (HIGH - lift) / (HIGH - LOW)));
  return k * k * (3 - 2 * k);
};

/** Whether a card laid flat there, this far across, would be anywhere but on the ground. */
export function uneven(x: number, y: number, z: number, wide: number): boolean {
  if (!arena?.grid) return false;
  const lift = liftOf(x, y, z);
  if (lift >= HIGH) return false;
  const h = arena.heightAt(x, z);
  if (Math.abs(y - h - lift) > LEVEL || lift < 0) return true;
  const r = wide * 0.5;
  for (let i = 0; i < 8; i++) {
    const [s, c] = [Math.sin(i * 0.7854), Math.cos(i * 0.7854)];
    if (Math.abs(arena.heightAt(x + s * r, z + c * r) - h) > LEVEL || Math.abs(arena.heightAt(x + s * r * 0.5, z + c * r * 0.5) - h) > LEVEL) return true;
  }
  return false;
}

/** A card's own square, in as many pieces as it needs, bent over the ground. (Not worked out again while nothing's moved.) */
export class Drape {
  private sheets = new Map<number, THREE.PlaneGeometry>();
  private key = '';
  private last: THREE.PlaneGeometry | null = null;

  /** The card's shape for there: `w` by `h`, turned by `rot`; to be stood at (x, y, z), laid flat, and scaled by `w`, `h`, 1. */
  over(x: number, y: number, z: number, w: number, h: number, rot: number): THREE.PlaneGeometry {
    const a = arena!;
    const wide = Math.max(w, h);
    const r = wide * 0.35;
    const key = [x, y, z, w, h, rot, a.heightAt(x, z), a.heightAt(x + r, z), a.heightAt(x - r, z), a.heightAt(x, z + r), a.heightAt(x, z - r)].map((v) => v.toFixed(2)).join();
    if (this.last && key === this.key) return this.last;
    this.key = key;
    const n = [4, 8, 14, 22].find((k) => wide / k < 1.1) ?? 22;
    let g = this.sheets.get(n);
    if (!g) this.sheets.set(n, (g = new THREE.PlaneGeometry(1, 1, n, n)));
    const lift = liftOf(x, y, z);
    const k = follows(lift);
    const up = Math.max(CLEAR, lift);
    const [c, s] = [Math.cos(rot), Math.sin(rot)];
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const [px, py] = [p.getX(i) * w, p.getY(i) * h];
      // (Laid flat, what was up the card is away from you: -z.)
      p.setZ(i, k * (a.heightAt(x + px * c - py * s, z - px * s - py * c) + up - y));
    }
    p.needsUpdate = true;
    return (this.last = g);
  }

  dispose() {
    for (const g of this.sheets.values()) g.dispose();
  }
}
