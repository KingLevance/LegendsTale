/* The controller, read once a frame, and given either to the world or to whatever window's open over it. */
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { playSfx } from '../audio/sound';
import type { Input } from '../world/input';
import { drive, fresh, release, stick, type World } from './drive';
import { go, goBack, goingOn, inWindow, isOver, overWorld, pressPicked, scrollBy, settle, turn } from './focus';
import { B, type Pad } from './buttons';
import { readPad } from './pad';

export type PadKind = Pad['kind'];
/** Whose controller's in hand: nobody's, if the glass has been touched since. */
let kind: PadKind | null = null;
let seen = false;
const told = new Set<() => void>();
const say = (k: PadKind | null, s: boolean) => {
  if (k === kind && s === seen) return;
  [kind, seen] = [k, s];
  told.forEach((f) => f());
};
const watch = (f: () => void) => {
  told.add(f);
  return () => void told.delete(f);
};
export const usePadKind = () => useSyncExternalStore(watch, () => kind, () => null);
/** Is there one connected at all? */
export const usePadSeen = () => useSyncExternalStore(watch, () => seen, () => false);
/** The glass has been touched: the marks for the controller go, till it's used again. */
export const glassTouched = () => say(null, seen);

/** Held over, a direction goes again after this long (seconds), and then faster and faster (see goingOn). */
const AGAIN = 0.34;
/** How fast the right stick runs a list along: at first, and once it's been held over a moment (points a second). */
const ROLL = 1000;
const ROLLING = 3400;

/** `world`: what it plays (none on the title screen). `camera`: the view to turn behind a window. `help`: the button for it. */
export function usePad(on: boolean, world: (() => World) | null, extra: { camera?: () => Input | null; help?: () => void } = {}) {
  const now = useRef({ world, extra });
  useEffect(() => {
    now.current = { world, extra };
  });
  useEffect(() => {
    if (!on) return;
    const was = fresh();
    let way = '';
    let wait = 0;
    let again = 0;
    let rolling = 0;
    let last = 0;
    let raf = 0;
    let inside = false;
    // (Whatever's down as this begins was pressed for something else.)
    let first = true;
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (t - last) / 1000 || 0);
      last = t;
      const pad = readPad();
      const { world: w, extra: x } = now.current;
      if (!pad) {
        if (seen) {
          const input = w?.().input;
          if (input) release(was, input);
          was.held = 0;
          say(null, false);
        }
        settle(false);
        return;
      }
      const [l, r] = [stick(pad.lx, pad.ly), stick(pad.rx, pad.ry)];
      const asleep = kind === null;
      say(pad.held || l.d > 0.3 || r.d > 0.3 ? pad.kind : kind, true);
      if (first) {
        first = false;
        was.held = pad.held;
      }
      settle(kind !== null);
      const hit = (b: number) => (pad.held & (1 << b)) !== 0 && !(was.held & (1 << b));
      if (hit(B.create)) x.help?.();
      const window = inWindow();
      if (window !== inside) {
        // (In or out of a window: nothing that was held for the one is held for the other.)
        inside = window;
        const input = w?.().input;
        if (input) release(was, input);
        was.held = pad.held;
        return;
      }
      // (Back in hand after the glass: the first press only shows where it is.)
      if (window && asleep) {
        was.held = pad.held;
        return;
      }
      if (hit(B.options) && (isOver() || !window)) {
        overWorld(!window);
        settle(true);
        playSfx('tap', 0.5);
        was.held = pad.held;
        return;
      }
      if (!window) {
        if (w) drive(pad, was, w(), dt);
        else was.held = pad.held;
        return;
      }
      const dir = pad.held & (1 << B.up) || l.y > 0.6 ? '0,-1' : pad.held & (1 << B.down) || l.y < -0.6 ? '0,1' : pad.held & (1 << B.left) || l.x < -0.6 ? '-1,0' : pad.held & (1 << B.right) || l.x > 0.6 ? '1,0' : '';
      wait = dir === way ? wait - dt : 0;
      if (dir && wait <= 0) {
        const [dx, dy] = dir.split(',').map(Number);
        again = dir === way ? again + 1 : 0;
        const on = goingOn(Math.max(0, again - 1));
        go(dx, dy, again ? on.leap : 1);
        wait = again ? on.wait : AGAIN;
      }
      way = dir;
      rolling = Math.abs(r.y) > 0.8 ? rolling + dt : 0;
      if (Math.abs(r.y) > 0.05) scrollBy(-r.y * Math.abs(r.y) * (ROLL + (ROLLING - ROLL) * Math.min(1, rolling / 0.9)) * dt);
      const view = x.camera?.();
      if (view && Math.abs(r.x) > 0.05) view.lookYaw -= r.x * 2.6 * dt;
      const page = hit(B.l1) ? -1 : hit(B.r1) ? 1 : 0;
      const filter = hit(B.l2) ? -1 : hit(B.r2) ? 1 : 0;
      if ((page && turn('pages', page)) || (filter && turn('filters', filter))) playSfx('tap', 0.5);
      const press = hit(B.cross);
      const back = hit(B.circle);
      was.held = pad.held;
      if (press) pressPicked();
      else if (back && goBack()) playSfx('tap', 0.5);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [on]);
}
