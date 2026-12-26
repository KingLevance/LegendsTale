/* A Pressable that a controller can go to and press as well (see pad/focus.ts), and a ScrollView that follows it there.
   Used just as they are; `first` is the one picked when its window opens, `back` the one the "back" button presses. */
import React, { createContext, useContext, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { Pressable, type PressableProps, ScrollView, type ScrollViewProps, StyleSheet, View } from 'react-native';
import { glassTouched } from '../pad/usePad';
import { addRoll, addSpot, addTurn, pickedSpot, type Rect, type Roll, type Spot, type Turn, watchFocus } from '../pad/focus';
import { INK } from './theme';

const Layer = createContext(0);
/** What's in here lies over everything outside it: a window (or, `flat`, just part of what's outside). `on` false: it's
 *  out of sight, and not to be gone to. */
export function PadLayer({ on = true, flat = false, children }: { on?: boolean; flat?: boolean; children: React.ReactNode }) {
  const under = useContext(Layer);
  return <Layer.Provider value={!on || under < 0 ? -1 : flat ? under : under + 1}>{children}</Layer.Provider>;
}

/** The shoulder buttons go through these: L1 and R1 the pages of a window, L2 and R2 the ways of picking out what's in it. */
export function useTurn<T>(kind: Turn, all: readonly T[], now: T, to: (t: T) => void) {
  const layer = useContext(Layer);
  const at = useRef({ all, now, to });
  useEffect(() => {
    at.current = { all, now, to };
  });
  const any = all.length > 1 && layer >= 0;
  useEffect(() => {
    if (!any) return;
    return addTurn(layer, kind, (n) => {
      const { all: a, now: q, to: go } = at.current;
      go(a[(a.indexOf(q) + n + a.length) % a.length]);
    });
  }, [any, kind, layer]);
}

const Rolls = createContext<Roll | null>(null);
export function Scroll({ children, onScroll, onLayout, onContentSizeChange, ...rest }: ScrollViewProps) {
  const ref = useRef<ScrollView>(null);
  const at = useRef(0);
  const size = useRef<{ box: Rect | null; tall: number }>({ box: null, tall: 0 });
  const roll = useMemo<Roll>(() => {
    const to = (y: number, animated: boolean) => {
      at.current = Math.max(0, Math.min(y, Math.max(0, size.current.tall - (size.current.box?.h ?? 0))));
      ref.current?.scrollTo({ y: at.current, animated });
    };
    // (Where it is changes as the window slides in: looked at again each time it's asked.)
    const look = (then?: (x: number, y: number, w: number, h: number) => void) =>
      (ref.current as unknown as View | null)?.measureInWindow?.((x, y, w, h) => {
        if (h > 0) size.current.box = { x, y, w, h };
        then?.(x, y, w, h);
      });
    return {
      box: () => {
        look();
        return size.current.box;
      },
      more: () => [at.current, size.current.tall - (size.current.box?.h ?? 0) - at.current],
      show: (r, quick) => {
        look((_x, y, _w, h) => {
          if (r.y < y + 6) to(at.current - (y + 6 - r.y), !quick);
          else if (r.y + r.h > y + h - 6) to(at.current + r.y + r.h - (y + h - 6), !quick);
        });
      },
      by: (n) => to(at.current + n, false),
    };
  }, []);
  const layer = useContext(Layer);
  useEffect(() => (layer < 0 ? undefined : addRoll(layer, roll)), [layer, roll]);
  return (
    <ScrollView
      ref={ref}
      scrollEventThrottle={16}
      {...rest}
      onLayout={(e) => {
        roll.box();
        onLayout?.(e);
      }}
      onContentSizeChange={(w, h) => {
        size.current.tall = h;
        onContentSizeChange?.(w, h);
      }}
      onScroll={(e) => {
        at.current = e.nativeEvent.contentOffset.y;
        onScroll?.(e);
      }}
    >
      <Rolls.Provider value={roll}>{children}</Rolls.Provider>
    </ScrollView>
  );
}

/** Wherever this is in a long list, that's where the list opens. (With this much of what's after it too, for how tall it is.) */
export function Shown({ on = true, after = 0.9, children }: { on?: boolean; after?: number; children: React.ReactNode }) {
  const roll = useContext(Rolls);
  const ref = useRef<View>(null);
  const been = useRef(false);
  return (
    <View
      ref={ref}
      onLayout={() => {
        if (!on || been.current || !roll) return;
        been.current = true;
        // (Once the rest of it's been laid out: till then there's nowhere to go.)
        requestAnimationFrame(() => ref.current?.measureInWindow((x, y, w, h) => roll.show({ x, y, w, h: h * (1 + after) })));
      }}
    >
      {children}
    </View>
  );
}

let ids = 0;
const BACK = new Set(['Close', 'Done', 'Back', 'Let me think', 'Keep going', 'Not yet']);

/** `ring`: how round the ring that shows it's picked is, if its own corners don't say; or false, for the whole screen as a
 *  button (which has the controller's mark on it somewhere instead). */
export function Press({ first = false, back, ring, children, onPress, disabled, ...rest }: PressableProps & { first?: boolean; back?: boolean; ring?: number | false }) {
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
      roll: roll ?? undefined,
    };
    return addSpot(spot);
  }, [can, id, layer, first, isBack, roll]);
  const on = useSyncExternalStore(watchFocus, () => ring !== false && pickedSpot() === id, () => false);
  const flat = on && typeof rest.style !== 'function' ? StyleSheet.flatten(rest.style) : null;
  const round = Number(ring || (flat?.borderRadius ?? 10));
  return (
    <Pressable ref={ref} onPress={onPress} disabled={disabled} onPressIn={glassTouched} {...rest}>
      {on
        ? (s) => (
            <>
              {typeof children === 'function' ? children(s) : children}
              <View pointerEvents="none" style={[styles.ring, { borderRadius: round + 4 }]}>
                <View style={[styles.on, { borderRadius: round + 2 }]} />
              </View>
            </>
          )
        : children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // (Ice blue in a dark line, since nothing else is: it's as plain on parchment as on the world, and on gold.)
  ring: { position: 'absolute', left: -4, right: -4, top: -4, bottom: -4, borderWidth: 2, borderColor: INK },
  on: { flex: 1, borderWidth: 3, borderColor: '#6ff0ff', backgroundColor: 'rgba(111,240,255,0.16)' },
});
