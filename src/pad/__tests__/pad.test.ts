import { describe, expect, test } from '@jest/globals';
import { makeInput } from '../../world/input';
import { B, fromNative, fromWeb, type Pad } from '../buttons';
import { drive, fresh, release, stick, type World } from '../drive';
import { addRoll, addSpot, addTurn, go, goBack, goingOn, inWindow, nextTo, overWorld, pickedSpot, pressPicked, type Rect, type Roll, scrollBy, settle, type Spot, turn } from '../focus';

const pad = (over: Partial<Pad> = {}, ...down: number[]): Pad => ({ lx: 0, ly: 0, rx: 0, ry: 0, kind: 'ps', held: down.reduce((n, b) => n | (1 << b), 0), ...over });
function world(over: Partial<World> = {}) {
  const said: string[] = [];
  const w: World = { input: makeInput(), locked: false, clash: false, near: false, noFight: false, noDash: false, quiet: false, asked: false, lock: () => said.push('lock'), pass: (side) => said.push(`pass ${side}`), talk: () => said.push('talk'), push: () => said.push('push'), hurry: () => said.push('hurry'), ...over };
  return { w, said, was: fresh() };
}
const DT = 1 / 60;

describe('a controller, out in the world', () => {
  test('a stick has no say in the middle, and all of it before the rim', () => {
    expect(stick(0.1, 0.05).d).toBe(0);
    expect(stick(0.7, 0.7).d).toBeCloseTo(1, 1);
    expect(stick(0, -0.95)).toMatchObject({ x: 0, y: -1, d: 1 });
  });

  test('the left stick walks you, and lets go of you once', () => {
    const { w, was } = world();
    drive(pad({ lx: 0, ly: 1 }), was, w, DT);
    expect(w.input.moveY).toBe(1);
    drive(pad(), was, w, DT);
    expect(w.input.moveY).toBe(0);
    // (A thumb on the glass is left alone after that.)
    w.input.moveY = 0.5;
    drive(pad(), was, w, DT);
    expect(w.input.moveY).toBe(0.5);
  });

  test('a press counts once; a trigger goes on as long as it is held', () => {
    const { w, was } = world();
    const i = w.input;
    drive(pad({}, B.r2, B.square, B.cross, B.r1), was, w, DT);
    expect(i).toMatchObject({ cast: true, jump: true, jumpHeld: true, blink: true });
    expect(i.spells).toEqual([true, false, false]);
    i.spells[0] = i.jump = i.blink = false;
    // (A great move clears what's held; it takes up again after.)
    i.cast = false;
    drive(pad({}, B.r2, B.square, B.cross, B.r1), was, w, DT);
    expect(i).toMatchObject({ cast: true, jump: false, jumpHeld: true, blink: false });
    expect(i.spells[0]).toBe(false);
    expect(i.spellHeld[0]).toBe(true);
    drive(pad(), was, w, DT);
    expect(i).toMatchObject({ cast: false, jumpHeld: false });
    expect(i.spellHeld[0]).toBe(false);
  });

  test('a heavy blow is wound up while held, and let go', () => {
    const { w, was } = world();
    drive(pad({}, B.l2), was, w, DT);
    expect(w.input.heavy).toBe(true);
    drive(pad(), was, w, DT);
    expect(w.input.heavy).toBe(false);
  });

  test('by somebody with something to say, it talks and does not jump', () => {
    const { w, was, said } = world({ near: true });
    drive(pad({}, B.cross), was, w, DT);
    expect(said).toEqual(['talk']);
    expect(w.input.jump).toBe(false);
  });

  test('unarmed there is no fighting; with no dash there is none; in a great move, nothing', () => {
    const a = world({ noFight: true, noDash: true });
    drive(pad({}, B.r2, B.l2, B.square, B.up, B.r1, B.cross), a.was, a.w, DT);
    expect(a.w.input).toMatchObject({ cast: false, heavy: false, special: false, blink: false, jump: true });
    expect(a.w.input.spells).toEqual([false, false, false]);
    const b = world({ quiet: true });
    drive(pad({}, B.r2, B.square, B.cross, B.r1), b.was, b.w, DT);
    expect(b.w.input).toMatchObject({ cast: false, jump: false, blink: false });
  });

  test('the right stick turns the view; locked on, a flick passes the lock along, once', () => {
    const a = world();
    drive(pad({ rx: 1 }), a.was, a.w, DT);
    expect(a.w.input.lookYaw).toBeLessThan(0);
    expect(a.w.input.lookAge).toBe(0);
    const b = world({ locked: true });
    drive(pad(), b.was, b.w, DT);
    for (let n = 0; n < 5; n++) drive(pad({ rx: 1 }), b.was, b.w, DT);
    expect(b.said).toEqual(['pass 1']);
    drive(pad(), b.was, b.w, DT);
    drive(pad({ rx: -1 }), b.was, b.w, DT);
    expect(b.said).toEqual(['pass 1', 'pass -1']);
    // Held there it's still only the once.
    for (let t = 0; t < 2; t += DT) drive(pad({ rx: -1 }), b.was, b.w, DT);
    expect(b.said).toHaveLength(2);
    // The last of them down with the stick still over: the view stays put until it's let go.
    b.w.locked = false;
    drive(pad({ rx: 1 }), b.was, b.w, DT);
    expect(b.w.input.lookYaw).toBe(0);
  });

  test('the lock isn’t passed by anything but a flick to one side', () => {
    const run = (path: (t: number) => Partial<Pad>, secs = 1, from: Partial<World> = { locked: true }) => {
      const a = world(from);
      drive(pad(), a.was, a.w, DT);
      for (let t = 0; t < secs; t += DT) drive(pad(path(t)), a.was, a.w, DT);
      return a;
    };
    // Up or down tips the view, and that's all.
    const tipped = run(() => ({ ry: -1 }));
    expect(tipped.said).toEqual([]);
    expect(tipped.w.input.lookPitch).not.toBe(0);
    // A thumb leant on it, slowly over; resting part of the way; and over at a slant.
    expect(run((t) => ({ rx: Math.min(1, t * 2) })).said).toEqual([]);
    expect(run(() => ({ rx: 0.7 })).said).toEqual([]);
    expect(run(() => ({ rx: 0.75, ry: 0.66 })).said).toEqual([]);
    // As fast as a thumb does it, though, it is.
    expect(run((t) => ({ rx: Math.min(1, t / 0.12) })).said).toEqual(['pass 1']);
    // Turning to face them, and locking on with the stick still over: it stays on them, till it's let go and flicked.
    const c = run(() => ({ rx: 1 }), 0.5, { locked: false });
    c.w.locked = true;
    for (let n = 0; n < 30; n++) drive(pad({ rx: 1 }), c.was, c.w, DT);
    expect(c.said).toEqual([]);
    drive(pad(), c.was, c.w, DT);
    drive(pad({ rx: 1 }), c.was, c.w, DT);
    expect(c.said).toEqual(['pass 1']);
  });

  test('light against light, any of the big buttons pushes', () => {
    const { w, was, said } = world({ clash: true });
    drive(pad({}, B.r2), was, w, DT);
    drive(pad(), was, w, DT);
    drive(pad({}, B.cross), was, w, DT);
    expect(said).toEqual(['push', 'push']);
    expect(w.input.cast).toBe(false);
  });

  test('put down in the middle of something, it lets go of it all', () => {
    const { w, was } = world();
    drive(pad({ lx: 1 }, B.r2, B.l2, B.cross, B.circle), was, w, DT);
    release(was, w.input);
    expect(w.input).toMatchObject({ moveX: 0, cast: false, heavy: false, jumpHeld: false });
    expect(w.input.spellHeld).toEqual([false, false, false]);
  });

  test('the browser and the app tell of it alike', () => {
    const buttons = Array.from({ length: 18 }, (_, i) => ({ pressed: i === B.cross, value: i === B.r2 ? 0.8 : 0 }));
    expect(fromWeb({ id: 'DualSense Wireless Controller', axes: [0.5, -1, 0, 0.25], buttons })).toEqual({ lx: 0.5, ly: 1, rx: 0, ry: -0.25, held: (1 << B.cross) | (1 << B.r2), kind: 'ps' });
    expect(fromNative([0.5, 1, 0, -0.25, 0, 0.8, 1 << B.cross, 1])).toEqual({ lx: 0.5, ly: 1, rx: 0, ry: -0.25, held: (1 << B.cross) | (1 << B.r2), kind: 'ps' });
  });
});

describe('a controller, about a window', () => {
  const box = (id: number, x: number, y: number, w = 40, h = 20) => ({ id, r: { x, y, w, h } });
  test('goes to the nearest that way, before one farther off the straight', () => {
    const from = box(0, 100, 100).r;
    const all = [box(1, 160, 100), box(2, 145, 160), box(3, 100, 140), box(4, 20, 100), box(5, 260, 100)];
    expect(nextTo(from, all, 1, 0)).toBe(1);
    expect(nextTo(from, all, 0, 1)).toBe(3);
    expect(nextTo(from, all, -1, 0)).toBe(4);
    expect(nextTo(from, all, 0, -1)).toBeNull();
  });

  test('only what is in the window on top can be gone to, and back out of', () => {
    const pressed: number[] = [];
    const spot = (id: number, layer: number, x: number, y: number, back = false): Spot => ({ id, layer, first: false, back, press: () => pressed.push(id), measure: (then) => then({ x, y, w: 40, h: 20 }) });
    const corner = addSpot(spot(1, 0, 0, 0));
    settle(true);
    expect(inWindow()).toBe(false);
    expect(pickedSpot()).toBeNull();
    overWorld(true);
    settle(true);
    expect(pickedSpot()).toBe(1);
    const off = [addSpot(spot(9, 1, 0, 100, true)), addSpot(spot(2, 1, 0, 0)), addSpot(spot(3, 1, 60, 0))];
    settle(true);
    // (Not on the way out of it, though that was there first.)
    expect(pickedSpot()).toBe(2);
    go(1, 0);
    expect(pickedSpot()).toBe(3);
    pressPicked();
    goBack();
    expect(pressed).toEqual([3, 9]);
    settle(false);
    expect(pickedSpot()).toBeNull();
    off.forEach((f) => f());
    overWorld(false);
    corner();
    expect(inWindow()).toBe(false);
  });

  /** The inventory's spells: tabs over the top (90 to 93), and in a list that scrolls two wide buttons on the left (1, 2)
   *  over a column of round ones on the right (3 to 12). */
  function list() {
    const box: Rect = { x: 0, y: 100, w: 500, h: 200 };
    const TALL = 700;
    let at = 0;
    const roll: Roll = {
      box: () => box,
      more: () => [at, TALL - box.h - at],
      by: (n) => void (at = Math.max(0, Math.min(TALL - box.h, at + n))),
      show: (r) => {
        if (r.y < box.y) at -= box.y - r.y;
        else if (r.y + r.h > box.y + box.h) at += r.y + r.h - box.y - box.h;
      },
    };
    const off: (() => void)[] = [];
    const add = (id: number, r: Rect, inside: boolean) => off.push(addSpot({ id, layer: 1, first: false, back: false, press: () => {}, roll: inside ? roll : undefined, measure: (then) => then(inside ? { ...r, y: r.y + box.y - at } : r) }));
    for (let i = 0; i < 4; i++) add(90 + i, { x: i * 125, y: 60, w: 120, h: 30 }, false);
    add(1, { x: 0, y: 60, w: 100, h: 30 }, true);
    add(2, { x: 110, y: 60, w: 100, h: 30 }, true);
    const spell = (id: number) => add(id, { x: 460, y: 110 + (id - 3) * 58, w: 30, h: 30 }, true);
    for (let id = 3; id <= 12; id++) spell(id);
    settle(true);
    return { off: () => (settle(false), off.forEach((f) => f())), at: () => at, drop: (id: number) => off[off.length - 10 + id - 3](), spell };
  }

  test('all of a list can be got back to the top of, before the way out of it', () => {
    const l = list();
    while (pickedSpot() !== 3) go(pickedSpot()! < 90 ? 1 : 0, 1), pickedSpot() === 2 && go(0, 1);
    for (let i = 0; i < 9; i++) go(0, 1);
    expect(pickedSpot()).toBe(12);
    expect(l.at()).toBeGreaterThan(300);
    for (let i = 0; i < 9; i++) go(0, -1);
    expect(pickedSpot()).toBe(3);
    // (Not the tab that's straight above it.)
    go(0, -1);
    expect(pickedSpot()).toBe(2);
    // What's written over the first of them is brought into sight, and then it's on out to the tabs.
    for (let i = 0; i < 3 && pickedSpot()! < 90; i++) go(0, -1);
    expect(l.at()).toBe(0);
    expect(pickedSpot()).toBeGreaterThanOrEqual(90);
    l.off();
  });

  test('held over, it gathers speed, and stops at the end of the list', () => {
    let t = 0.34;
    let rows = 1;
    for (let n = 0; rows < 60; n++) (t += goingOn(n).wait), (rows += goingOn(n).leap);
    expect(t).toBeLessThan(2.6);
    expect(goingOn(0)).toEqual({ wait: 0.13, leap: 1 });
    const l = list();
    while (pickedSpot() !== 3) go(pickedSpot()! < 90 ? 1 : 0, 1), pickedSpot() === 2 && go(0, 1);
    go(0, 1, 3);
    expect(pickedSpot()).toBe(6);
    for (let i = 0; i < 3; i++) go(0, 1, 3);
    expect(pickedSpot()).toBe(12);
    // (And never a leap out of the list from the middle of it.)
    for (let i = 0; i < 3; i++) go(0, -1, 3);
    expect(pickedSpot()).toBe(3);
    for (let i = 0; i < 5; i++) go(0, -1);
    expect(pickedSpot()).toBeGreaterThanOrEqual(90);
    l.off();
  });

  test('sideways off a list, it goes to what’s beside it: before the tabs, and what’s over the top', () => {
    const roll = (x: number): Roll => ({ box: () => ({ x, y: 50, w: 100, h: 300 }), more: () => [0, 0], show: () => {}, by: () => {} });
    const [list, about] = [roll(0), roll(110)];
    const add = (id: number, r: Rect, inside?: Roll, first = false) => addSpot({ id, layer: 2, first, back: false, press: () => {}, roll: inside, measure: (then) => then(r) });
    // A list down the left (1 at the head of it, 2 at the foot), one button beside it (3), tabs down the right (4), and a way of picking over them (5).
    const off = [add(1, { x: 0, y: 55, w: 100, h: 40 }, list), add(2, { x: 0, y: 300, w: 100, h: 40 }, list, true), add(4, { x: 220, y: 290, w: 60, h: 40 }), add(5, { x: 110, y: 10, w: 30, h: 30 })];
    const button = add(3, { x: 110, y: 120, w: 100, h: 40 }, about);
    settle(true);
    expect(pickedSpot()).toBe(2);
    go(1, 0);
    expect(pickedSpot()).toBe(3);
    go(-1, 0);
    expect(pickedSpot()).toBe(1);
    button();
    go(1, 0);
    expect(pickedSpot()).toBe(5);
    off.forEach((f) => f());
  });

  test('scrolled away from, it goes on from what can be seen; and when it goes, to the nearest', () => {
    const l = list();
    while (pickedSpot()! >= 90) go(0, 1);
    go(0, 1);
    expect(pickedSpot()).toBe(3);
    scrollBy(400);
    go(0, 1);
    expect(pickedSpot()).toBeGreaterThan(7);
    expect(l.at()).toBeGreaterThan(300);
    const was = pickedSpot()!;
    go(0, 1);
    go(0, -1);
    expect(pickedSpot()).toBe(was);
    pressPicked();
    l.drop(was);
    settle(true);
    expect(Math.abs(pickedSpot()! - was)).toBe(1);
    l.off();
  });

  test('a window with only words in it scrolls all the same', () => {
    let at = 0;
    const off = [addSpot({ id: 1, layer: 1, first: false, back: true, press: () => {}, measure: (then) => then({ x: 0, y: 0, w: 40, h: 20 }) }), addRoll(1, { box: () => null, more: () => [0, 500], show: () => {}, by: (n) => void (at += n) })];
    settle(true);
    go(0, 1);
    expect(at).toBeGreaterThan(50);
    scrollBy(-at);
    expect(at).toBe(0);
    settle(false);
    off.forEach((f) => f());
  });

  test('the shoulder buttons turn the pages of the window on top, and start at the head of the new one', () => {
    const l = list();
    const said: string[] = [];
    const off = [addTurn(1, 'pages', (n) => said.push(`page${n}`)), addTurn(1, 'filters', (n) => (said.push(`filter${n}`), l.drop(3), l.spell(3)))];
    go(1, 0);
    expect(turn('pages', 1)).toBe(true);
    expect(turn('filters', -1)).toBe(true);
    expect(said).toEqual(['page1', 'filter-1']);
    settle(true);
    expect(pickedSpot()).toBe(1);
    const over = addTurn(2, 'pages', () => said.push('under'));
    turn('pages', -1);
    expect(said).toEqual(['page1', 'filter-1', 'page-1']);
    over();
    off.forEach((f) => f());
    expect(turn('pages', 1)).toBe(false);
    l.off();
  });
});
