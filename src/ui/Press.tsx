/* A Pressable that a controller can go to and press as well (see pad/focus.ts), and a ScrollView that follows it there.
   Used just as they are; `first` is the one picked when its window opens, `back` the one the "back" button presses. */
import React, { createContext, useContext, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { Pressable, type PressableProps, ScrollView, type ScrollViewProps, StyleSheet, View } from 'react-native';
import { glassTouched } from '../pad/usePad';
import { addSpot, pickedSpot, type Rect, type Spot, watchFocus } from '../pad/focus';

const Layer = createContext(0);
/** What's in here lies over everything outside it: a window (or, `flat`, just part of what's outside). `on` false: it's
 *  out of sight, and not to be gone to. */
export function PadLayer({ on = true, flat = false, children }: { on?: boolean; flat?: boolean; children: React.ReactNode }) {
  const under = useContext(Layer);
  return <Layer.Provider value={!on || under < 0 ? -1 : flat ? under : under + 1}>{children}</Layer.Provider>;
}

type Roll = { show(r: Rect): void; by(n: number): void };
const Rolls = createContext<Roll | null>(null);
export function Scroll({ children, onScroll, ...rest }: ScrollViewProps) {
  const ref = useRef<ScrollView>(null);
  const at = useRef(0);
  const roll = useMemo<Roll>(() => {
    const to = (y: number, animated: boolean) => {
      at.current = Math.max(0, y);
      ref.current?.scrollTo({ y: at.current, animated });
    };
    return {
      show: (r) => {
        const box = ref.current as unknown as View | null;
        box?.measureInWindow?.((_x, y, _w, h) => {
          if (r.y < y + 6) to(at.current - (y + 6 - r.y), true);
          else if (r.y + r.h > y + h - 6) to(at.current + r.y + r.h - (y + h - 6), true);
        });
      },
      by: (n) => to(at.current + n, false),
    };
  }, []);
  return (
    <ScrollView
      ref={ref}
      scrollEventThrottle={16}
      {...rest}
      onScroll={(e) => {
        at.current = e.nativeEvent.contentOffset.y;
        onScroll?.(e);
      }}
    >
      <Rolls.Provider value={roll}>{children}</Rolls.Provider>
    </ScrollView>
  );
}

let ids = 0;
const BACK = new Set(['Close', 'Done', 'Back', 'Let me think', 'Keep going', 'Not yet']);

export function Press({ first = false, back, children, onPress, disabled, ...rest }: PressableProps & { first?: boolean; back?: boolean }) {
  const layer = useContext(Layer);
  const roll = useContext(Rolls);
  const id = useMemo(() => ++ids, []);
  const ref = useRef<View>(null);
  const press = useRef(onPress);
  useEffect(() => {
    press.current = onPress;
  });
  const can = !!onPress && !disabled && layer >= 0;
  const isBack = back ?? BACK.has(rest.accessibilityLabel ?? '');
  useEffect(() => {
    if (!can) return;
    const spot: Spot = {
      id,
      layer,
      first,
      back: isBack,
      press: () => press.current?.({} as never),
      measure: (then) => (ref.current ? ref.current.measureInWindow((x, y, w, h) => then({ x: x ?? 0, y: y ?? 0, w: w ?? 0, h: h ?? 0 })) : then({ x: 0, y: 0, w: 0, h: 0 })),
      show: roll?.show,
      scroll: roll?.by,
    };
    return addSpot(spot);
  }, [can, id, layer, first, isBack, roll]);
  const on = useSyncExternalStore(watchFocus, () => pickedSpot() === id, () => false);
  const flat = on && typeof rest.style !== 'function' ? StyleSheet.flatten(rest.style) : null;
  return (
    <Pressable ref={ref} onPress={onPress} disabled={disabled} onPressIn={glassTouched} {...rest}>
      {on
        ? (s) => (
            <>
              {typeof children === 'function' ? children(s) : children}
              <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.on, { borderRadius: Math.max(0, Number(flat?.borderRadius ?? 10) - 1) }]} />
            </>
          )
        : children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  on: { borderWidth: 3, borderColor: '#ffe27a', backgroundColor: 'rgba(255,226,122,0.16)' },
});
