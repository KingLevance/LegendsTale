/* On-screen controls for phones. React Native gives one touch responder at a time, so a single full-screen layer reads
   every finger itself: a touch that starts on the left half drives a floating joystick, one on a button presses it,
   and any other drags the camera (so does a finger held on the staff button); a quick tap there locks on to the foe under
   it, or lets go, and two fingers pinch the camera in and out. The buttons are drawn underneath and never take touches
   themselves. */
import React, { useRef, useState } from 'react';
import { GestureResponderEvent, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { clampCamera, Input } from '../world/input';
import { Icon } from '../ui/Icon';
import type { HudSnapshot } from '../world/runtime';

type ButtonId = 'cast' | 'spell0' | 'spell1' | 'spell2' | 'blink' | 'jump' | 'special' | 'target';
interface Btn {
  id: ButtonId;
  x: number;
  y: number;
  r: number;
}

const STICK_RADIUS = 56;
/** Radians of camera turn per point dragged: about a half turn across a phone held sideways. */
const LOOK_YAW = 0.0042;
const LOOK_PITCH = 0.003;
/** Finger jitter smaller than this (in points) doesn't move the camera. */
const LOOK_DEADZONE = 0.6;
/** A touch that lifts this quickly without wandering this far (in points) is a tap. */
const TAP_TIME = 300;
const TAP_SLOP = 14;

/** The staff button sits under the right thumb, with the spells fanned around it. */
function layoutButtons(width: number, height: number, right: number, bottom: number): Btn[] {
  const ax = width - right - 78;
  const ay = height - bottom - 74;
  const fan = (deg: number, dist: number) => ({ x: ax - Math.cos((deg * Math.PI) / 180) * dist, y: ay - Math.sin((deg * Math.PI) / 180) * dist });
  return [
    { id: 'cast', x: ax, y: ay, r: 44 },
    { id: 'spell0', ...fan(-8, 96), r: 30 },
    { id: 'spell1', ...fan(40, 100), r: 30 },
    { id: 'spell2', ...fan(88, 96), r: 30 },
    { id: 'blink', ...fan(6, 170), r: 26 },
    { id: 'jump', ...fan(36, 178), r: 26 },
    { id: 'target', ...fan(66, 180), r: 27 },
    { id: 'special', ...fan(98, 198), r: 34 },
  ];
}

/** A finger on the staff button also turns the camera as it slides, so you can aim while you fire. */
type Look = { kind: 'look'; x: number; y: number; sx: number; sy: number; at: number; pinched: boolean };
type Touch = { kind: 'stick'; ox: number; oy: number } | { kind: 'button'; id: ButtonId; x: number; y: number } | Look;

export function TouchControls({ input, hud, spellIcons, castIcon = 'staff', onTap, onLock, lookOnly = false }: { input: Input; hud: HudSnapshot; spellIcons: (string | null)[]; castIcon?: string; onTap?: (nx: number, ny: number) => void; onLock?: () => void; lookOnly?: boolean }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // With `lookOnly` (the wardrobe's open) there are no buttons and no stick: anywhere you drag turns the camera.
  const buttons = lookOnly ? [] : layoutButtons(width, height, insets.right, insets.bottom);
  const touches = useRef(new Map<string, Touch>());
  const [stick, setStick] = useState<{ ox: number; oy: number; dx: number; dy: number } | null>(null);
  const [pressed, setPressed] = useState<Set<ButtonId>>(new Set());
  // The shared Input (one per world, never replaced) is written to from touch handlers on purpose: the frame loop reads it.
  const inputRef = useRef(input);

  const syncButtons = () => {
    const held = new Set<ButtonId>();
    touches.current.forEach((t) => t.kind === 'button' && held.add(t.id));
    inputRef.current.cast = held.has('cast');
    setPressed(held);
  };

  const onStart = (e: GestureResponderEvent) => {
    const i = inputRef.current;
    for (const t of e.nativeEvent.changedTouches) {
      const { pageX: x, pageY: y } = t;
      const b = buttons.find((b) => Math.hypot(b.x - x, b.y - y) < b.r + 8);
      if (b) {
        touches.current.set(String(t.identifier), { kind: 'button', id: b.id, x, y });
        if (b.id === 'jump') i.jump = true;
        else if (b.id === 'blink') i.blink = true;
        else if (b.id === 'special') i.special = true;
        else if (b.id === 'target') onLock?.();
        else if (b.id !== 'cast') i.spells[Number(b.id.slice(5))] = true;
      } else if (!lookOnly && x < width * 0.42 && ![...touches.current.values()].some((v) => v.kind === 'stick')) {
        touches.current.set(String(t.identifier), { kind: 'stick', ox: x, oy: y });
        setStick({ ox: x, oy: y, dx: 0, dy: 0 });
      } else {
        touches.current.set(String(t.identifier), { kind: 'look', x, y, sx: x, sy: y, at: e.timeStamp, pinched: false });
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
        let dx = t.pageX - s.ox;
        let dy = t.pageY - s.oy;
        const d = Math.hypot(dx, dy);
        if (d > STICK_RADIUS) {
          dx = (dx / d) * STICK_RADIUS;
          dy = (dy / d) * STICK_RADIUS;
        }
        i.moveX = dx / STICK_RADIUS;
        i.moveY = -dy / STICK_RADIUS;
        setStick({ ox: s.ox, oy: s.oy, dx, dy });
      } else if (pinch && s.kind === 'look') {
        s.x = t.pageX;
        s.y = t.pageY;
        s.pinched = true;
      } else if (s.kind === 'look' || s.id === 'cast') {
        const dx = t.pageX - s.x;
        const dy = t.pageY - s.y;
        if (Math.abs(dx) + Math.abs(dy) < LOOK_DEADZONE) continue;
        i.camYaw -= dx * LOOK_YAW;
        i.camPitch += dy * LOOK_PITCH;
        clampCamera(i);
        s.x = t.pageX;
        s.y = t.pageY;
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
      if (s?.kind === 'stick') {
        inputRef.current.moveX = 0;
        inputRef.current.moveY = 0;
        setStick(null);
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
    if (b.id === 'target') return { label: 'target', cooling: 0, dim: false };
    if (b.id === 'blink') return { label: 'blink', cooling: hud.blinkCd, dim: hud.blinkCd > 0 };
    if (b.id === 'special') return { label: 'special', cooling: 1 - hud.surge, dim: hud.surge < 1 };
    const slot = Number(b.id.slice(5));
    const icon = spellIcons[slot];
    return { label: icon ?? '', cooling: icon ? hud.spellCd[slot] : 0, dim: !icon || !hud.spellReady[slot] };
  };

  // Arriving or leaving by portal, there's nothing to press: only the stick, to steer your fall.
  // In the middle of a special move there's nothing to press either.
  const away = hud.travel !== null || hud.cut !== null;
  return (
    <View style={StyleSheet.absoluteFill} onTouchStart={onStart} onTouchMove={onMove} onTouchEnd={onEnd} onTouchCancel={onCancel}>
      {!away && buttons.map((b) => {
        // The special move and the lock-on are for battle only.
        if ((b.id === 'special' || b.id === 'target') && !hud.special) return null;
        const f = face(b);
        const ready = (b.id === 'special' && hud.surge >= 1) || (b.id === 'target' && !!hud.lock);
        const down = pressed.has(b.id);
        return (
          <View
            key={b.id}
            pointerEvents="none"
            style={[styles.button, { left: b.x - b.r, top: b.y - b.r, width: b.r * 2, height: b.r * 2, borderRadius: b.r }, b.id === 'cast' && styles.cast, ready && styles.ready, down && styles.buttonDown, f.dim && styles.dim, { transform: [{ scale: down ? 0.92 : 1 }] }]}
          >
            <Icon name={f.label} size={b.r * 2 - 6} />
            {/* The cooldown drains away from the top. */}
            {f.cooling > 0 && <View style={[styles.cooling, { height: `${f.cooling * 100}%` }]} />}
          </View>
        );
      })}
      {stick && (
        <View pointerEvents="none" style={[styles.stickBase, { left: stick.ox - STICK_RADIUS, top: stick.oy - STICK_RADIUS }]}>
          <View style={[styles.stickKnob, { transform: [{ translateX: stick.dx }, { translateY: stick.dy }] }]} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  button: { position: 'absolute', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: 'rgba(14,11,36,0.72)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.28)' },
  cast: { borderColor: 'rgba(233,196,106,0.85)' },
  buttonDown: { borderColor: '#ffe27a' },
  dim: { opacity: 0.6 },
  ready: { borderColor: '#ffe27a', borderWidth: 3, shadowColor: '#ffe27a', shadowOpacity: 0.9, shadowRadius: 14, shadowOffset: { width: 0, height: 0 } },
  cooling: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: 'rgba(6,4,20,0.72)' },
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
