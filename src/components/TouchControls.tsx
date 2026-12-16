/* On-screen controls for phones. React Native gives one touch responder at a time, so a single full-screen layer reads
   every finger itself: a touch that starts on the left half drives a floating joystick, one on a button presses it,
   and any other drags the camera. The buttons are drawn underneath and never take touches themselves. */
import React, { useRef, useState } from 'react';
import { GestureResponderEvent, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { clampCamera, Input } from '../world/input';

type ButtonId = 'attack' | 'jump' | 'dash';
interface Btn {
  id: ButtonId;
  label: string;
  x: number;
  y: number;
  r: number;
}

const STICK_RADIUS = 56;

function layoutButtons(width: number, height: number, right: number, bottom: number): Btn[] {
  const ax = width - right - 90;
  const ay = height - bottom - 90;
  return [
    { id: 'attack', label: '⚔️', x: ax, y: ay, r: 46 },
    { id: 'jump', label: '⤒', x: ax - 100, y: ay + 22, r: 32 },
    { id: 'dash', label: '💨', x: ax - 12, y: ay - 100, r: 32 },
  ];
}

type Touch = { kind: 'stick'; ox: number; oy: number } | { kind: 'button'; id: ButtonId } | { kind: 'look'; x: number; y: number };

export function TouchControls({ input }: { input: Input }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const buttons = layoutButtons(width, height, insets.right, insets.bottom);
  const touches = useRef(new Map<string, Touch>());
  const [stick, setStick] = useState<{ ox: number; oy: number; dx: number; dy: number } | null>(null);
  const [pressed, setPressed] = useState<Set<ButtonId>>(new Set());
  // The shared Input (one per world, never replaced) is written to from touch handlers on purpose: the frame loop reads it.
  const inputRef = useRef(input);

  const syncButtons = () => {
    const held = new Set<ButtonId>();
    touches.current.forEach((t) => t.kind === 'button' && held.add(t.id));
    inputRef.current.attack = held.has('attack');
    setPressed(held);
  };

  const onStart = (e: GestureResponderEvent) => {
    for (const t of e.nativeEvent.changedTouches) {
      const { pageX: x, pageY: y } = t;
      const b = buttons.find((b) => Math.hypot(b.x - x, b.y - y) < b.r + 12);
      if (b) {
        touches.current.set(String(t.identifier), { kind: 'button', id: b.id });
        if (b.id === 'jump') inputRef.current.jump = true;
        if (b.id === 'dash') inputRef.current.dash = true;
      } else if (x < width * 0.45 && ![...touches.current.values()].some((v) => v.kind === 'stick')) {
        touches.current.set(String(t.identifier), { kind: 'stick', ox: x, oy: y });
        setStick({ ox: x, oy: y, dx: 0, dy: 0 });
      } else {
        touches.current.set(String(t.identifier), { kind: 'look', x, y });
      }
    }
    syncButtons();
  };

  const onMove = (e: GestureResponderEvent) => {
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
        inputRef.current.moveX = dx / STICK_RADIUS;
        inputRef.current.moveY = -dy / STICK_RADIUS;
        setStick({ ox: s.ox, oy: s.oy, dx, dy });
      } else if (s.kind === 'look') {
        inputRef.current.camYaw -= (t.pageX - s.x) * 0.008;
        inputRef.current.camPitch += (t.pageY - s.y) * 0.005;
        clampCamera(inputRef.current);
        s.x = t.pageX;
        s.y = t.pageY;
      }
    }
  };

  const onEnd = (e: GestureResponderEvent) => {
    for (const t of e.nativeEvent.changedTouches) {
      const s = touches.current.get(String(t.identifier));
      touches.current.delete(String(t.identifier));
      if (s?.kind === 'stick') {
        inputRef.current.moveX = 0;
        inputRef.current.moveY = 0;
        setStick(null);
      }
    }
    syncButtons();
  };

  return (
    <View style={StyleSheet.absoluteFill} onTouchStart={onStart} onTouchMove={onMove} onTouchEnd={onEnd} onTouchCancel={onEnd}>
      {buttons.map((b) => (
        <View
          key={b.id}
          pointerEvents="none"
          style={[styles.button, { left: b.x - b.r, top: b.y - b.r, width: b.r * 2, height: b.r * 2, borderRadius: b.r }, pressed.has(b.id) && styles.buttonDown]}
        >
          <Text style={{ fontSize: b.r * 0.75, color: '#fff' }}>{b.label}</Text>
        </View>
      ))}
      {stick && (
        <View pointerEvents="none" style={[styles.stickBase, { left: stick.ox - STICK_RADIUS, top: stick.oy - STICK_RADIUS }]}>
          <View style={[styles.stickKnob, { transform: [{ translateX: stick.dx }, { translateY: stick.dy }] }]} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  button: { position: 'absolute', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(10,14,24,0.45)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)' },
  buttonDown: { backgroundColor: 'rgba(233,196,106,0.45)', borderColor: '#e9c46a' },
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
