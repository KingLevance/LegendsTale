import { describe, expect, test } from '@jest/globals';
import { makeInput } from '../../world/input';
import { B, fromNative, fromWeb, type Pad } from '../buttons';
import { drive, fresh, release, stick, type World } from '../drive';
import { addSpot, go, goBack, inWindow, nextTo, overWorld, pickedSpot, pressPicked, settle, type Spot } from '../focus';

const pad = (over: Partial<Pad> = {}, ...down: number[]): Pad => ({ lx: 0, ly: 0, rx: 0, ry: 0, kind: 'ps', held: down.reduce((n, b) => n | (1 << b), 0), ...over });
function world(over: Partial<World> = {}) {
  const said: string[] = [];
  const w: World = { input: makeInput(), locked: false, clash: false, near: false, noFight: false, noDash: false, quiet: false, lock: () => said.push('lock'), pass: (s) => said.push(`pass${s}`), talk: () => said.push('talk'), push: () => said.push('push'), hurry: () => said.push('hurry'), ...over };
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
    for (let n = 0; n < 5; n++) drive(pad({ rx: 1 }), b.was, b.w, DT);
    expect(b.said).toEqual(['pass1']);
    drive(pad(), b.was, b.w, DT);
    drive(pad({ rx: -1 }), b.was, b.w, DT);
    expect(b.said).toEqual(['pass1', 'pass-1']);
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
});
