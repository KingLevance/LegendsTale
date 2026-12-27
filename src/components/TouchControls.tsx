/* On-screen controls for phones. React Native gives one touch responder at a time, so a single full-screen layer reads
   every finger itself: a touch that starts on the left half drives a floating joystick, one on a button presses it,
   and any other drags the camera; a quick tap there locks on to the foe under it, a flick sideways while locked on
   passes the lock to the next foe that way, and two fingers pinch the camera in and out. The buttons are drawn underneath and never take touches themselves.

   Left thumb: the stick (it follows the thumb, and turns the camera as you run to one side), with jump and dash at the
   edge of the screen; a swipe anywhere on the left half is a dash that way (see swipe.ts), even out of a run. Up near the top on
   the left, a slow drag turns the camera. Right thumb: the staff (hold to keep casting),
   with your spells round it. Slide your thumb off the staff onto a spell and it goes off as you reach it (with a click
   in the hand, a sound, and a flash), and on to the next one; slide back onto the staff to keep casting.

   Or the whole of the right hand's on the one ring round the staff (see buttons.ts).

   Carrying more than three spells, the three spell buttons are a wheel: swipe round them (starting on one, or on the
   ring they sit on) and the next spells turn up, one for every notch; a spell button you only tap goes off as you lift.
   Hold one still instead and it's a card that tells you what it is, and nothing's cast (see SpellTags.tsx). */
import React, { memo, useEffect, useRef, useState } from 'react';
import { Animated, GestureResponderEvent, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { playSfx } from '../audio/sound';
import { nope, thump, tick } from '../ui/haptics';
import { mark } from '../ui/marks';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IRON_MOST } from '../world/flailblows';
import { clampCamera, Input } from '../world/input';
import { dashOf, follow, type Path, startPath, swiped } from '../world/swipe';
import { Icon, Signed } from '../ui/Icon';
import type { HudSnapshot } from '../world/runtime';
import { glassTouched, type PadKind, usePadKind } from '../pad/usePad';
import { PadMark } from '../ui/PadMark';
import type { SpellTag } from '../engine/rarity';
import { FitMark, SpellCard, SpellNames } from './SpellTags';
import { fonts } from '../ui/theme';
import { type Btn, buttonAt, type ButtonId, layoutButtons, PEEK, RING, TURNS } from '../ui/buttons';
import { useButtonLayout } from '../ui/layout';

const STICK_RADIUS = 56;
/** The stick: nothing in the middle this far out (a share of its radius), and everything by this far. */
const STICK_DEAD = 0.1;
const STICK_FULL = 0.82;
/** The stick starts in this much of the screen from the left, below this much of it from the top. */
const STICK_WIDE = 0.5;
const STICK_TOP = 0.26;
/** A drag of the view this quick and this far to the side, while locked on, passes the lock along. */
const PASS_TIME = 260;
const PASS_FAR = 36;
/** Radians of camera turn per point dragged: a slow drag across half a phone held sideways is most of a half turn, and
    a quick flick goes further for the same distance (up to `LOOK_FLICK` times as far), so a thumb can both nudge the
    aim and whip right round. */
const LOOK_YAW = 0.0068;
const LOOK_PITCH = 0.0042;
const LOOK_FLICK = 1.9;
/** Finger jitter smaller than this (in points) doesn't move the camera. */
const LOOK_DEADZONE = 0.4;
/** A touch that lifts this quickly without wandering this far (in points) is a tap. */
const TAP_TIME = 300;
const TAP_SLOP = 14;

/** Which button of a controller does the same. */
const ON_PAD: Record<ButtonId, string> = { cast: 'r2', heavy: 'l2', spell0: 'square', spell1: 'triangle', spell2: 'circle', target: 'l1', special: 'up', jump: 'cross', blink: 'r1' };

type Look = { kind: 'look'; x: number; y: number; sx: number; sy: number; at: number; moved: number; speed: number; pinched: boolean; swipe?: Swipe };
/** A touch on the left, that may turn out to be a swipe: its path, which way the camera faced as it began, and how far it has
    itself turned the camera (to be given back). */
type Swipe = { path: Path; yaw: number; turned: number; tipped: number };
/** A finger on a button. On the staff it may slide off: `sliding` once it's left the staff, `over` the button it's on. */
type Press = { kind: 'button'; id: ButtonId; x: number; y: number; sliding?: boolean; over?: ButtonId | null; turn?: Turn };
/** A thumb turning the spell wheel: the angle round the staff it was last at, and whether it has gone a notch yet (or
    wandered far enough that it's no tap). */
/** (`fired`: held still, and its spell has gone off without waiting for the lift.) */
/** (`read`: held still longer than a tap, and its card's up. It isn't cast.) */
type Turn = { a: number; at: number; spun: boolean; moved: boolean; fired?: boolean; read?: boolean };
/** A spell that does more for being held (its button's badge is its id): on the wheel, it's off this soon (ms) if the
    thumb stays put, not at the lift. */
const HELD_SPELLS = ['latticeward'];
const HOLD_FIRE = 120;
/** Any other's card is up this soon. */
const HOLD_READ = 420;
type Touch = { kind: 'stick'; ox: number; oy: number; swipe: Swipe } | Press | Look | { kind: 'wheel'; turn: Turn };
/** One notch of the wheel, in radians of thumb travel round the staff; and how far a tap may wander. */
const NOTCH = 0.42;
const WHEEL_SLOP = 16;
/** However far a thumb slid, one down on a spell for less than this (ms) that didn't turn the wheel was pressing it. */
const TAP_LONGEST = 260;
/** The ring the spells sit on, from the staff's centre (a touch on it, between buttons, turns the wheel). */
const RING_IN = 60;
const RING_OUT = 150;
/** What a slide off the staff can set off. */
const SLIDE_TO: ButtonId[] = ['spell0', 'spell1', 'spell2', 'special'];
/** A slide starts once the thumb is this far past the staff's rim; a button is reached this far outside its own. */
const SLIDE_START = 6;
const SLIDE_REACH = 14;

/** All that the controls show or go by of the battle's state. (Anything more they come to use has to be added here.) */
type Shown = Pick<HudSnapshot, 'blinkCd' | 'charged' | 'clash' | 'cut' | 'dashes' | 'exam' | 'iron' | 'lock' | 'slices' | 'souls' | 'bled' | 'special' | 'spellCd' | 'spellReady' | 'stored' | 'surge' | 'travel' | 'winged' | 'steeped' | 'under' | 'wheel'>;
const shown = (h: Shown) => JSON.stringify([h.blinkCd, h.charged, h.clash !== null, !!h.cut, h.dashes, h.exam?.teach, !!h.lock, h.slices, h.souls, h.bled, h.winged, h.steeped, h.under, h.iron, h.special, h.spellCd, h.spellReady, h.stored, h.surge, h.travel, h.wheel]);
type Props = { input: Input; hud: Shown; spellIcons: (string | null)[]; tags?: (SpellTag | null)[]; peekIcons?: (string | null)[]; castIcon?: string; onTap?: (nx: number, ny: number) => void; onLock?: () => boolean; onFlick?: (side: 1 | -1) => boolean; lookOnly?: boolean; noFight?: boolean; noDash?: boolean; /** Now’s the time to press the staff: it lights up. */ calls?: boolean };

/** Drawn again only when something on them has changed, not each time a foe is hurt or a number ticks over elsewhere on the
    screen. (What a tap, a lock and a flick do is settled when the world is made: see its key in play.tsx.) */
export const TouchControls = memo(Controls, (a, b) => a.input === b.input && a.lookOnly === b.lookOnly && a.noFight === b.noFight && a.noDash === b.noDash && a.castIcon === b.castIcon && a.calls === b.calls && JSON.stringify(a.tags) === JSON.stringify(b.tags) && String(a.spellIcons) === String(b.spellIcons) && String(a.peekIcons) === String(b.peekIcons) && shown(a.hud) === shown(b.hud));

function Controls({ input, hud, spellIcons, tags = [], peekIcons = [], castIcon = 'staff', onTap, onLock, onFlick, lookOnly = false, noFight = false, noDash = false, calls = false }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const pad = usePadKind();
  const layout = useButtonLayout();
  // With `lookOnly` (the wardrobe's open) there are no buttons and no stick: anywhere you drag turns the camera.
  // With `noFight` there's only what moves you; with `noDash`, a swipe's no more than a drag.
  const all = lookOnly ? [] : layoutButtons(layout, width, height, insets);
  // (Only what there is to press is there to be pressed: the special, the heavy and the lock-on are for battle and the
  // training ground, a spell's button for a spell, and coming or going by portal there's none of it. Anywhere else, a thumb
  // there turns the camera.)
  const there = (b: Btn) => (b.id === 'blink' ? !noDash : b.id === 'jump' ? true : noFight ? false : ['special', 'target', 'heavy'].includes(b.id) ? !!hud.special : !b.id.startsWith('spell') || !!spellIcons[Number(b.id.slice(5))]);
  const buttons = hud.travel === null ? all.filter(there) : [];
  const touches = useRef(new Map<string, Touch>());
  // Where the stick and its knob are drawn: moved without drawing the rest of the controls again for every report.
  const [stick, setStick] = useState(false);
  const [base] = useState(() => new Animated.ValueXY());
  const [knob] = useState(() => new Animated.ValueXY());
  const [pressed, setPressed] = useState<Set<ButtonId>>(new Set());
  // A slide off the staff, as drawn: where the thumb is, and a flash on whatever it last set off.
  const [slide, setSlide] = useState<{ x: number; y: number } | null>(null);
  // The spell whose card is up.
  const [reading, setReading] = useState<ButtonId | null>(null);
  const [burst, setBurst] = useState<{ id: ButtonId; n: number; ok: boolean } | null>(null);
  // The shared Input (one per world, never replaced) is written to from touch handlers on purpose: the frame loop reads it.
  const inputRef = useRef(input);

  const syncButtons = () => {
    const held = new Set<ButtonId>();
    let casting = false;
    let heavy = false;
    const kept: [boolean, boolean, boolean] = [false, false, false];
    touches.current.forEach((t) => {
      if (t.kind !== 'button') return;
      if (t.id === 'cast' && t.sliding) {
        if (t.over) held.add(t.over);
        if (t.over?.startsWith('spell')) kept[Number(t.over.slice(5))] = true;
      } else {
        held.add(t.id);
        if (t.id === 'cast') casting = true;
        if (t.id === 'heavy') heavy = true;
        if (t.id.startsWith('spell') && (!t.turn || t.turn.fired)) kept[Number(t.id.slice(5))] = true;
      }
    });
    // (Sliding off the staff stops its stream of bolts: the thumb is on its way to something else.)
    inputRef.current.cast = casting;
    inputRef.current.heavy = heavy;
    inputRef.current.spellHeld = kept;
    setPressed(held);
  };

  /** A button reached by sliding off the staff: set it off, or say why not. */
  const fire = (id: ButtonId) => {
    const i = inputRef.current;
    const ready = id === 'special' ? hud.surge >= 1 : !!spellIcons[Number(id.slice(5))] && hud.spellReady[Number(id.slice(5))];
    setBurst((b) => ({ id, n: (b?.n ?? 0) + 1, ok: ready }));
    if (!ready) {
      nope();
      return;
    }
    if (id === 'special') {
      i.special = true;
      mark('special');
    } else {
      i.spells[Number(id.slice(5))] = true;
      thump();
    }
    playSfx('tap', 0.9);
  };

  /** Pressed, and there's nothing in it yet: it says so. (It's asked for all the same: if it's all but ready, it's kept.) */
  const refused = (id: ButtonId) => {
    setBurst((b) => ({ id, n: (b?.n ?? 0) + 1, ok: false }));
    nope();
  };
  const tapSpell = (id: ButtonId) => {
    const slot = Number(id.slice(5));
    inputRef.current.spells[slot] = true;
    if (spellIcons[slot] && !hud.spellReady[slot]) refused(id);
  };

  // The wheel turns about the staff button.
  const hub = buttons.find((b) => b.id === 'cast');
  const wheel = hud.wheel > 3 && !!hub;
  const angle = (x: number, y: number) => (hub ? Math.atan2(hub.y - y, hub.x - x) : 0);
  const onRing = (x: number, y: number) => {
    if (!hub) return false;
    const d = Math.hypot(x - hub.x, y - hub.y);
    const deg = (angle(x, y) * 180) / Math.PI;
    return d > RING_IN && d < RING_OUT && deg > TURNS[layout][0] && deg < TURNS[layout][1];
  };
  /** The thumb has moved round the staff: a notch for every NOTCH of it (the spells follow the thumb). */
  const turnWheel = (turn: Turn, x: number, y: number, from: { x: number; y: number }) => {
    if (Math.hypot(x - from.x, y - from.y) > WHEEL_SLOP) turn.moved = true;
    if (turn.moved && turn.read) {
      turn.read = false;
      setReading(null);
    }
    const a = angle(x, y);
    const d = Math.atan2(Math.sin(a - turn.a), Math.cos(a - turn.a));
    if (Math.abs(d) < NOTCH) return;
    inputRef.current.spin += d > 0 ? -1 : 1;
    // (A click for every notch, felt and heard, so a turn can be counted without looking.)
    tick();
    playSfx('tap', 0.5);
    turn.a = a;
    turn.spun = turn.moved = true;
    tick();
    playSfx('tap', 0.5);
  };

  /** When it happened by the screen's own clock: by ours, a frame that ran long makes a quick swipe look slow. */
  const when = (t: { timestamp: number }, e: GestureResponderEvent) => t.timestamp || e.timeStamp;
  const beginSwipe = (at: number, x: number, y: number): Swipe => ({ path: startPath(at, x, y), yaw: inputRef.current.camYaw, turned: 0, tipped: 0 });
  /** The touch has lifted: if it was a swipe, dash that way, and take back whatever it did to the view. */
  const dashed = (s: Swipe, at: number, x: number, y: number) => {
    const way = noDash ? null : swiped(s.path, at, x, y);
    if (!way) return false;
    const i = inputRef.current;
    const d = dashOf(way, i.camYaw - s.yaw);
    i.blink = true;
    i.blinkX = d.x;
    i.blinkY = d.y;
    i.lookYaw -= s.turned;
    i.lookPitch -= s.tipped;
    if (hud.blinkCd < 0.12) thump();
    return true;
  };

  const onStart = (e: GestureResponderEvent) => {
    glassTouched();
    const i = inputRef.current;
    for (const t of e.nativeEvent.changedTouches) {
      const { pageX: x, pageY: y } = t;
      const b = buttonAt(buttons, x, y);
      if (b) {
        const press: Press = { kind: 'button', id: b.id, x, y };
        touches.current.set(String(t.identifier), press);
        if (b.id === 'jump') i.jump = i.jumpHeld = true;
        else if (b.id === 'blink') {
          i.blink = true;
          if (hud.blinkCd < 0.12) thump();
        }
        else if (b.id === 'special') {
          i.special = true;
          if (hud.surge < 1) refused(b.id);
        }
        else if (b.id === 'target') {
          if (onLock?.()) tick();
          else nope();
        }
        // (Held to wind up, let go to strike: see syncButtons.)
        else if (b.id === 'heavy') void 0;
        // (With a wheel to turn, a spell waits for the lift: it might be the start of a swipe.)
        else if (b.id !== 'cast' && wheel) {
          const turn: Turn = (press.turn = { a: angle(x, y), at: when(t, e), spun: false, moved: false });
          const slot = Number(b.id.slice(5));
          const touch = String(t.identifier);
          if (HELD_SPELLS.includes(spellIcons[slot] ?? ''))
            setTimeout(() => {
              if (turn.moved || touches.current.get(touch) !== press) return;
              turn.fired = true;
              inputRef.current.spells[slot] = true;
              syncButtons();
            }, HOLD_FIRE);
          else
            setTimeout(() => {
              if (turn.moved || touches.current.get(touch) !== press) return;
              turn.read = true;
              tick();
              setReading(b.id);
            }, HOLD_READ);
        }
        else if (b.id !== 'cast') tapSpell(b.id);
      } else if (wheel && onRing(x, y)) {
        touches.current.set(String(t.identifier), { kind: 'wheel', turn: { a: angle(x, y), at: 0, spun: false, moved: false } });
      } else if (!lookOnly && x < width * STICK_WIDE && y > height * STICK_TOP && ![...touches.current.values()].some((v) => v.kind === 'stick')) {
        touches.current.set(String(t.identifier), { kind: 'stick', ox: x, oy: y, swipe: beginSwipe(when(t, e), x, y) });
        base.setValue({ x, y });
        knob.setValue({ x: 0, y: 0 });
        setStick(true);
      } else {
        touches.current.set(String(t.identifier), { kind: 'look', x, y, sx: x, sy: y, at: e.timeStamp, moved: e.timeStamp, speed: 0, pinched: false, swipe: !lookOnly && x < width * STICK_WIDE ? beginSwipe(when(t, e), x, y) : undefined });
      }
    }
    syncButtons();
  };

  const onMove = (e: GestureResponderEvent) => {
    const i = inputRef.current;
    // Two fingers on the world pinch the camera nearer or farther (and don't turn it meanwhile).
    const looks = [...touches.current.values()].filter((v): v is Look => v.kind === 'look');
    const pinch = looks.length >= 2 ? looks.slice(0, 2) : null;
    const apart = pinch ? Math.hypot(pinch[0].x - pinch[1].x, pinch[0].y - pinch[1].y) : 0;
    for (const t of e.nativeEvent.changedTouches) {
      const s = touches.current.get(String(t.identifier));
      if (!s) continue;
      if (s.kind === 'stick') {
        follow(s.swipe.path, when(t, e), t.pageX, t.pageY);
        let dx = t.pageX - s.ox;
        let dy = t.pageY - s.oy;
        const d = Math.hypot(dx, dy);
        // (Past the rim, it comes along: turning back is felt at once, however far the thumb has wandered.)
        if (d > STICK_RADIUS) {
          dx = (dx / d) * STICK_RADIUS;
          dy = (dy / d) * STICK_RADIUS;
          s.ox = t.pageX - dx;
          s.oy = t.pageY - dy;
          base.setValue({ x: s.ox, y: s.oy });
        }
        knob.setValue({ x: dx, y: dy });
        const k = Math.min(1, Math.max(0, (d / STICK_RADIUS - STICK_DEAD) / (STICK_FULL - STICK_DEAD)));
        i.moveX = d > 0 ? (dx / Math.min(d, STICK_RADIUS)) * k : 0;
        i.moveY = d > 0 ? (-dy / Math.min(d, STICK_RADIUS)) * k : 0;
      } else if (s.kind === 'button' && s.turn) {
        if (!s.turn.fired) turnWheel(s.turn, t.pageX, t.pageY, s);
      } else if (s.kind === 'wheel') {
        turnWheel(s.turn, t.pageX, t.pageY, { x: t.pageX, y: t.pageY });
      } else if (pinch && s.kind === 'look') {
        s.x = t.pageX;
        s.y = t.pageY;
        s.pinched = true;
      } else if (s.kind === 'button' && s.id === 'cast') {
        // Off the staff and on to a spell?
        const home = layoutButtons(layout, width, height, insets)[0]; // (The staff: it may be gone by now.)
        const out = Math.hypot(t.pageX - home.x, t.pageY - home.y) > home.r + SLIDE_START;
        if (out !== !!s.sliding) {
          s.sliding = out;
          s.over = null;
          if (out) tick();
          syncButtons();
        }
        if (out) {
          const on = buttons.find((b) => SLIDE_TO.includes(b.id) && Math.hypot(b.x - t.pageX, b.y - t.pageY) < b.r + SLIDE_REACH);
          if ((on?.id ?? null) !== s.over) {
            s.over = on?.id ?? null;
            if (on && (on.id !== 'special' || hud.special)) fire(on.id);
            syncButtons();
          }
        }
        setSlide(out ? { x: t.pageX, y: t.pageY } : null);
      } else if (s.kind === 'look') {
        const dx = t.pageX - s.x;
        const dy = t.pageY - s.y;
        if (Math.abs(dx) + Math.abs(dy) < LOOK_DEADZONE) continue;
        // (How fast the finger is going, in points a second: slower than a deliberate drag is one for one.)
        // (Evened out over a few moves: one late report shouldn't lurch the view.)
        s.speed += (Math.hypot(dx, dy) / Math.max(0.004, (e.timeStamp - s.moved) / 1000) - s.speed) * 0.4;
        const gain = 1 + (LOOK_FLICK - 1) * Math.min(1, Math.max(0, (s.speed - 220) / 900));
        i.lookYaw -= dx * LOOK_YAW * gain;
        i.lookPitch += dy * LOOK_PITCH * gain;
        if (s.swipe) {
          follow(s.swipe.path, when(t, e), t.pageX, t.pageY);
          s.swipe.turned -= dx * LOOK_YAW * gain;
          s.swipe.tipped += dy * LOOK_PITCH * gain;
        }
        i.lookAge = 0;
        s.x = t.pageX;
        s.y = t.pageY;
        s.moved = e.timeStamp;
      }
    }
    if (pinch) {
      const now = Math.hypot(pinch[0].x - pinch[1].x, pinch[0].y - pinch[1].y);
      if (apart > 24 && now > 24) {
        i.camDistance *= apart / now;
        clampCamera(i);
      }
      pinch[0].pinched = pinch[1].pinched = true;
    }
  };

  const finish = (e: GestureResponderEvent, lifted: boolean) => {
    for (const t of e.nativeEvent.changedTouches) {
      const s = touches.current.get(String(t.identifier));
      touches.current.delete(String(t.identifier));
      if (s?.kind === 'button' && s.id === 'cast') setSlide(null);
      if (s?.kind === 'button' && s.id === 'jump') inputRef.current.jumpHeld = false;
      if (s?.kind === 'button' && s.turn?.read) setReading(null);
      // A spell tapped (not swiped, nor held to be read) on the wheel goes off now. (In the middle of a fight a thumb slides
      // as it comes down: it was still a tap if it was a quick one, and never went far enough to turn the wheel.)
      if (lifted && s?.kind === 'button' && s.turn && !s.turn.fired && !s.turn.read && (!s.turn.moved || (!s.turn.spun && when(t, e) - s.turn.at < TAP_LONGEST))) tapSpell(s.id);
      if (s?.kind === 'stick') {
        const i = inputRef.current;
        i.moveX = 0;
        i.moveY = 0;
        setStick(false);
        // (Lifted or not: a swipe that runs off the edge of the glass is taken from us by the phone.)
        dashed(s.swipe, when(t, e), t.pageX, t.pageY);
      } else if (s?.kind === 'look' && s.swipe && !s.pinched && dashed(s.swipe, when(t, e), t.pageX, t.pageY)) {
        // (Up near the top, or with the other thumb already on the stick: a dash all the same.)
      } else if (lifted && s?.kind === 'look' && !s.pinched && hud.lock && e.timeStamp - s.at < PASS_TIME && Math.abs(t.pageX - s.sx) > PASS_FAR && Math.abs(t.pageX - s.sx) > Math.abs(t.pageY - s.sy) * 1.5) {
        if (onFlick?.(t.pageX > s.sx ? 1 : -1)) tick();
      } else if (lifted && s?.kind === 'look' && !s.pinched && e.timeStamp - s.at < TAP_TIME && Math.hypot(t.pageX - s.sx, t.pageY - s.sy) < TAP_SLOP) {
        if (!lookOnly) onTap?.(t.pageX / width, t.pageY / height);
      }
    }
    syncButtons();
  };

  const onEnd = (e: GestureResponderEvent) => finish(e, true);
  const onCancel = (e: GestureResponderEvent) => finish(e, false);

  const face = (b: Btn): { label: string; cooling: number; dim: boolean } => {
    if (b.id === 'cast') return { label: castIcon, cooling: 0, dim: false };
    if (b.id === 'jump') return { label: 'jump', cooling: 0, dim: false };
    if (b.id === 'heavy') return { label: 'heavy', cooling: 0, dim: false };
    if (b.id === 'target') return { label: 'target', cooling: 0, dim: false };
    if (b.id === 'blink') return { label: 'blink', cooling: hud.blinkCd, dim: hud.blinkCd > 0 };
    if (b.id === 'special') return { label: 'special', cooling: 1 - hud.surge, dim: hud.surge < 1 };
    const slot = Number(b.id.slice(5));
    const icon = spellIcons[slot];
    return { label: icon ?? '', cooling: icon ? hud.spellCd[slot] : 0, dim: !icon || !hud.spellReady[slot] };
  };

  // Arriving or leaving by portal, there's nothing to press: only the stick, to steer your fall.
  // In the middle of a special move there's nothing to press either.
  // (During a special move they stay where they are, only unseen: taking a dozen views off the screen and putting
  // them back is work for the screen's own thread at the very moment the move should start.)
  const away = hud.travel !== null;
  // (Nor with everything in one last push: there's one great button for that, over all of these. See PushBack.)
  const unseen = hud.cut !== null || hud.clash !== null;
  const peek = PEEK[layout];
  const peeking = peekIcons[peek.next];
  return (
    <View style={StyleSheet.absoluteFill} onTouchStart={onStart} onTouchMove={onMove} onTouchEnd={onEnd} onTouchCancel={onCancel}>
      {(wheel || (layout === 'ring' && buttons.some((b) => b.id === 'heavy'))) && !away && !unseen && hub && (
        <>
          <View pointerEvents="none" style={[styles.ring, { left: hub.x - RING, top: hub.y - RING }]} />
          {/* The spell about to come on at the end of the arc, faint: turn until the one you want is on a button. */}
          {wheel && peeking && (
            <View pointerEvents="none" style={[styles.peek, { left: hub.x - Math.cos((peek.deg * Math.PI) / 180) * 96 - 17, top: hub.y - Math.sin((peek.deg * Math.PI) / 180) * 96 - 17 }]}>
              <Icon name={peeking} size={28} />
            </View>
          )}
        </>
      )}
      {!away && buttons.map((b) => {
        const f = face(b);
        const ready = (b.id === 'special' && hud.surge >= 1) || (b.id === 'target' && !!hud.lock) || (b.id === 'heavy' && hud.charged) || (b.id === 'cast' && calls);
        const down = pressed.has(b.id);
        // (A spell the thumb is sliding over swells up under it.)
        const lifted = down && b.id !== 'cast' && slide !== null;
        const rim = b.id.startsWith('spell') ? tags[Number(b.id.slice(5))]?.rarity.color : undefined;
        return (
          <View
            key={b.id}
            pointerEvents="none"
            style={[styles.button, { left: b.x - b.r, top: b.y - b.r, width: b.r * 2, height: b.r * 2, borderRadius: b.r }, b.id === 'cast' && styles.cast, !!rim && { borderColor: rim, borderWidth: 3.5 }, ready && !unseen && styles.ready, down && styles.buttonDown, f.dim && styles.dim, { transform: [{ scale: lifted ? 1.22 : down ? 0.92 : 1 }] }, unseen && styles.unseen]}
          >
            <Icon name={f.label} size={b.r * 2 - 6} />
            {/* The cooldown drains away from the top. */}
            {f.cooling > 0 && <View style={[styles.cooling, { height: `${f.cooling * 100}%` }]} />}
          </View>
        );
      })}
      {/* How many dashes you've got in you, curved round under the button and clear of it (once it's ever more than one;
          and round to the left a little, where there's a controller's button marked at its right). */}
      {!away && hud.dashes[1] > 1 && buttons.map((b) => b.id === 'blink' && (
        <View key="dashes" pointerEvents="none" style={[styles.dashes, { left: b.x, top: b.y }, unseen && styles.unseen]} accessibilityLabel={`${hud.dashes[0]} of ${hud.dashes[1]} dashes ready`}>
          {Array.from({ length: hud.dashes[1] }, (_, i) => {
            const a = ((pad ? 128 : 90) + ((hud.dashes[1] - 1) / 2 - i) * 21) * (Math.PI / 180);
            const out = b.r + 9;
            return <View key={i} style={[styles.pip, { left: Math.cos(a) * out - 5.5, top: Math.sin(a) * out - 5.5 }, i < hud.dashes[0] && styles.pipOn]} />;
          })}
        </View>
      ))}
      {/* (Under what's marked on them, so it can still be read.) */}
      {!away && !unseen && hud.exam?.teach.map((id) => <Nudge key={id} at={id === 'move' ? { x: insets.left + 150, y: height * 0.68, r: 44 } : id === 'look' ? { x: width * 0.63, y: height * 0.6, r: 40 } : buttons.find((b) => b.id === id)} label={id === 'move' ? (pad ? 'LEFT STICK' : 'MOVE') : id === 'look' ? (pad ? 'RIGHT STICK' : 'LOOK') : undefined} />)}
      {/* (A spell's is at the top of it: its name comes up along the bottom.) */}
      {pad && !away && !unseen && buttons.map((b) => <PadMark key={b.id} of={ON_PAD[b.id]} kind={pad as PadKind} style={{ position: 'absolute', left: b.x + b.r * (b.id.startsWith('spell') ? -0.75 : 0.7) - 13, top: b.y + b.r * (b.id.startsWith('spell') ? -0.75 : 0.7) - 13 }} />)}
      {/* Which of your spells is strong against whoever you're facing, and which is weak. */}
      {!away && !unseen && buttons.map((b) => {
        const fit = b.id.startsWith('spell') && tags[Number(b.id.slice(5))]?.fit;
        return fit ? <FitMark key={`fit${b.id}`} fit={fit} x={b.x + b.r * 0.75} y={b.y - b.r * 0.75} /> : null;
      })}
      {/* The souls in the Demon Sword: how many swings are left that hurl a slice. Beside the staff, clear of the thumb. */}
      {hud.steeped > 0 && hub && !away && !unseen && (
        <View pointerEvents="none" style={[styles.slices, { width: 120, left: hub.x - 256, top: hub.y - (hud.souls >= 0 || hud.iron || hud.stored ? 96 : 16) }]} accessibilityLabel={`Shadow magic ${Math.round(hud.steeped * 100)}% stronger${hud.under ? '. Press Shadow Travel again to come up' : ''}`}>
          <Text style={[styles.slicesCount, { color: hud.steeped >= 1 ? '#ff9cff' : '#cf8cff' }]}>+{Math.round(hud.steeped * 100)}%</Text>
          <Text style={styles.slicesLabel}>SHADOW MAGIC</Text>
          {hud.under && <Text style={[styles.slicesLabel, styles.comeUp]}>{'PRESS AGAIN\nTO COME UP'}</Text>}
        </View>
      )}
      {hud.winged > 0 && hub && !away && !unseen && (
        <View pointerEvents="none" style={[styles.slices, { left: hub.x - 222, top: hub.y - (hud.souls >= 0 || hud.iron || hud.stored ? 72 : 16) }]} accessibilityLabel={`${hud.winged} seconds of flight left`}>
          <Text style={[styles.slicesCount, { color: hud.winged <= 6 ? '#ffb35c' : '#9ff5dc' }]}>{hud.winged}</Text>
          <Text style={styles.slicesLabel}>FLIGHT TIME</Text>
        </View>
      )}
      {hud.stored > 0 && hub && !away && !unseen && (
        <View pointerEvents="none" style={[styles.slices, { left: hub.x - 222, top: hub.y - 16 }]} accessibilityLabel={`${hud.stored} damage stored`}>
          <Text style={[styles.slicesCount, { color: '#fff0b8' }]}>{hud.stored}</Text>
          <Text style={styles.slicesLabel}>IN THE MIRROR</Text>
        </View>
      )}
      {hud.iron > 0 && hub && !away && !unseen && (
        <View pointerEvents="none" style={[styles.slices, { left: hub.x - 222, top: hub.y - 16 }]} accessibilityLabel={`${hud.iron} on the ball`}>
          <Text style={[styles.slicesCount, { color: '#ffb35c' }]}>{hud.iron}</Text>
          <Text style={styles.slicesLabel}>{hud.iron >= IRON_MOST ? 'BALL IS FULL' : 'ON THE BALL'}</Text>
        </View>
      )}
      {hud.souls >= 0 && hub && !away && !unseen && (
        <View pointerEvents="none" style={[styles.slices, { width: 124, left: hub.x - 238, top: hub.y - (hud.slices ? 30 : 4) }]} accessibilityLabel={`${hud.souls} of 100 souls in the sword${hud.bled ? ', and the wings are taking your health' : ''}${hud.slices ? `, ${hud.slices} slices left` : ''}`}>
          {hud.slices > 0 && <Signed name="sword" size={20} style={styles.slicesCount}>{hud.slices}</Signed>}
          <View style={[styles.souls, hud.bled && styles.soulsOut]}>
            <View style={[styles.soulsIn, { width: `${hud.souls}%` }]} />
          </View>
          <Text style={[styles.slicesLabel, hud.bled && { color: '#ff9aa2' }]} numberOfLines={1}>{hud.bled ? 'TAKING HEALTH' : 'SOULS'}</Text>
        </View>
      )}
      {slide && !away && !unseen && <Trail from={buttons.find((b) => b.id === 'cast')} to={slide} />}
      {hub && !away && !unseen && tags.some(Boolean) && <SpellNames tags={tags} at={[0, 1, 2].map((i) => buttons.find((b) => b.id === `spell${i}`))} turned={tags.map((t) => t?.id).join()} held={slide !== null} />}
      {reading && hub && !away && !unseen && tags[Number(reading.slice(5))] && <SpellCard tag={tags[Number(reading.slice(5))]!} right={width - hub.x + 146} bottom={height - hub.y + 98} />}
      {burst && !away && !unseen && <Burst key={burst.n} at={buttons.find((b) => b.id === burst.id)} ok={burst.ok} />}
      {stick && (
        <Animated.View pointerEvents="none" style={[styles.stickBase, { left: -STICK_RADIUS, top: -STICK_RADIUS, transform: base.getTranslateTransform() }]}>
          <Animated.View style={[styles.stickKnob, { transform: knob.getTranslateTransform() }]} />
        </Animated.View>
      )}
    </View>
  );
}

/** The line of light from the staff to the thumb as it slides. */
function Trail({ from, to }: { from?: Btn; to: { x: number; y: number } }) {
  if (!from) return null;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  return (
    <>
      <View pointerEvents="none" style={[styles.trail, { left: (from.x + to.x) / 2 - len / 2, top: (from.y + to.y) / 2 - 4, width: len, transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }] }]} />
      <View pointerEvents="none" style={[styles.thumb, { left: to.x - 22, top: to.y - 22 }]} />
    </>
  );
}

/** The exam: a ring that breathes round the button being taught (or where a thumb should go). */
function Nudge({ at, label }: { at?: { x: number; y: number; r: number }; label?: string }) {
  const [k] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(k, { toValue: 1, duration: 1100, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [k]);
  if (!at) return null;
  const box = { left: at.x - at.r, top: at.y - at.r, width: at.r * 2, height: at.r * 2, borderRadius: at.r };
  return (
    <>
      <View pointerEvents="none" style={[styles.nudge, box, !!label && styles.nudgeFaint]}>{label ? <Text style={styles.nudgeText}>{label}</Text> : null}</View>
      <Animated.View pointerEvents="none" style={[styles.nudge, box, { opacity: k.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.95, 0] }), transform: [{ scale: k.interpolate({ inputRange: [0, 1], outputRange: [1, 1.55] }) }] }]} />
    </>
  );
}

/** A ring of light bursting out of a button set off by a slide (red, and a shake, if it wasn't ready). */
function Burst({ at, ok }: { at?: Btn; ok: boolean }) {
  const [k] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(k, { toValue: 1, duration: ok ? 380 : 300, useNativeDriver: true }).start();
  }, [k, ok]);
  if (!at) return null;
  const size = at.r * 2;
  const shake = k.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, -6, 6, -4, 0] });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.burst,
        { left: at.x - at.r, top: at.y - at.r, width: size, height: size, borderRadius: at.r, borderColor: ok ? '#ffe9a8' : '#ff5a4a' },
        ok
          ? { opacity: k.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ scale: k.interpolate({ inputRange: [0, 1], outputRange: [1, 1.9] }) }] }
          : { opacity: k.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }), transform: [{ translateX: shake }] },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  trail: { position: 'absolute', height: 8, borderRadius: 4, backgroundColor: 'rgba(255,226,122,0.55)', shadowColor: '#ffe27a', shadowOpacity: 0.9, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } },
  thumb: { position: 'absolute', width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: 'rgba(255,233,168,0.9)', backgroundColor: 'rgba(255,226,122,0.18)' },
  slices: { position: 'absolute', width: 92, alignItems: 'center' },
  slicesCount: { color: '#ff5a68', fontFamily: fonts.title, fontSize: 28, fontVariant: ['tabular-nums'], textShadowColor: '#000', textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 }, paddingHorizontal: 6 },
  souls: { width: 88, height: 10, borderRadius: 5, borderWidth: 1.5, borderColor: 'rgba(255,190,196,0.85)', backgroundColor: 'rgba(20,4,10,0.7)', overflow: 'hidden', marginBottom: 3 },
  soulsIn: { height: '100%', backgroundColor: '#ff2f45' },
  soulsOut: { borderColor: '#ff2438', backgroundColor: 'rgba(150,0,20,0.8)' },
  slicesLabel: { color: '#fff8ea', fontFamily: fonts.heavy, fontSize: 9.5, letterSpacing: 1.2, textShadowColor: '#000', textShadowRadius: 4, textShadowOffset: { width: 0, height: 1 } },
  comeUp: { color: '#e2c2ff', textAlign: 'center', lineHeight: 12, marginTop: 2 },
  ring: { position: 'absolute', width: 196, height: 196, borderRadius: 98, borderWidth: 10, borderColor: 'rgba(255,255,255,0.1)' },
  peek: { position: 'absolute', width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: 'rgba(14,11,36,0.5)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', opacity: 0.55 },
  burst: { position: 'absolute', borderWidth: 4, backgroundColor: 'rgba(255,240,200,0.12)' },
  nudge: { position: 'absolute', borderWidth: 4, borderColor: '#ffe27a', alignItems: 'center', justifyContent: 'center' },
  nudgeFaint: { borderWidth: 2, borderColor: 'rgba(255,226,122,0.55)', backgroundColor: 'rgba(255,226,122,0.1)' },
  nudgeText: { color: '#fff3c4', fontFamily: fonts.title, fontSize: 14, letterSpacing: 1.5, textShadowColor: '#000', textShadowRadius: 4, textShadowOffset: { width: 0, height: 1 } },
  button: { position: 'absolute', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: 'rgba(14,11,36,0.72)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.28)' },
  cast: { borderColor: 'rgba(233,196,106,0.85)' },
  buttonDown: { borderColor: '#ffe27a' },
  dim: { opacity: 0.6 },
  unseen: { opacity: 0 },
  ready: { borderColor: '#ffe27a', borderWidth: 3, shadowColor: '#ffe27a', shadowOpacity: 0.9, shadowRadius: 14, shadowOffset: { width: 0, height: 0 } },
  cooling: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: 'rgba(6,4,20,0.72)' },
  dashes: { position: 'absolute', width: 0, height: 0 },
  pip: { position: 'absolute', width: 11, height: 11, borderRadius: 5.5, backgroundColor: '#1a1638', borderWidth: 2, borderColor: '#0b0820' },
  pipOn: { backgroundColor: '#7fd4ff' },
  stickBase: {
    position: 'absolute',
    width: STICK_RADIUS * 2,
    height: STICK_RADIUS * 2,
    borderRadius: STICK_RADIUS,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stickKnob: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.55)' },
});
