/* Over a special move's cutaway: black bars close in top and bottom, a plate with the move's name comes up in the corner and
   goes again, its blows are counted at the side, and what they came to lands at the end. (The plate's the same as everything
   else over the world is made of: see kit.tsx.) It runs on its own clock once shown (it's keyed to the cast); the count comes
   from the HUD. */
import React, { memo, useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../ui/Icon';
import { Outlined, Plate } from '../ui/kit';
import { colors, fonts, type } from '../ui/theme';

const native = Platform.OS !== 'web';
const commas = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

export function MoveBanner({ icon, name, note, combo, spell, color, seconds, hits, dealt, total }: { icon: string; name: string; note?: string; combo?: boolean; spell?: boolean; color: string; seconds: number; hits: number; dealt: number; total: boolean }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const bar = Math.round(height * 0.085);
  const side = Math.max(20, width * 0.045);
  const [left, right] = [Math.max(side, insets.left + 8), Math.max(side, insets.right + 8)];
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Frame icon={icon} name={name} combo={combo} spell={spell} color={color} seconds={seconds} bar={bar} left={left} />
      {note ? <Note key={note} icon={icon} note={note} color={color} left={left} bottom={bar + 14} /> : null}
      {hits >= 2 || (total && dealt > 0) ? (
        <View style={[styles.count, { right, top: bar + height * 0.13 }]}>
          {hits >= 2 ? (
            <View style={styles.countRow}>
              <Outlined style={styles.countN}>{String(hits)}</Outlined>
              <Outlined style={styles.countWord}>hits</Outlined>
            </View>
          ) : null}
          {total && dealt > 0 ? <Total dealt={dealt} /> : null}
        </View>
      ) : null}
    </View>
  );
}

/** What it is, on a plate: its badge, a word over, and its name. */
const Card = ({ icon, over, name, color }: { icon: string; over: string; name: string; color: string }) => (
  <Plate tint={color} inner={styles.card}>
    <Icon name={icon} size={46} />
    <View>
      <Text style={styles.over}>{over}</Text>
      <Text style={styles.name} numberOfLines={1}>{name}</Text>
    </View>
  </Plate>
);

/** The bars and the move's name: set going once, and left alone while the count beside them changes. (Re-rendered with
    every blow, they rebuilt their animations on the phone's screen thread each time, in the middle of running them.) */
const Frame = memo(function Frame({ icon, name, combo, spell, color, seconds, bar, left }: { icon: string; name: string; combo?: boolean; spell?: boolean; color: string; seconds: number; bar: number; left: number }) {
  const [bars] = useState(() => new Animated.Value(0));
  const [title] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const ms = seconds * 1000;
    Animated.sequence([
      Animated.timing(bars, { toValue: 1, duration: 200, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
      Animated.delay(Math.max(0, ms - 450)),
      Animated.timing(bars, { toValue: 0, duration: 250, easing: Easing.in(Easing.cubic), useNativeDriver: native }),
    ]).start();
    Animated.sequence([
      Animated.delay(100),
      Animated.timing(title, { toValue: 1, duration: 240, easing: Easing.out(Easing.back(1.5)), useNativeDriver: native }),
      Animated.delay(1500),
      Animated.timing(title, { toValue: 2, duration: 200, easing: Easing.in(Easing.cubic), useNativeDriver: native }),
    ]).start();
  }, [bars, title, seconds]);
  const [top, bottom, card] = useMemo(
    () => [
      [styles.bar, { top: 0, height: bar, transform: [{ translateY: bars.interpolate({ inputRange: [0, 1], outputRange: [-bar, 0] }) }] }],
      [styles.bar, { bottom: 0, height: bar, transform: [{ translateY: bars.interpolate({ inputRange: [0, 1], outputRange: [bar, 0] }) }] }],
      [styles.at, { left, bottom: bar + 14 }, comes(title)],
    ],
    [bars, title, bar, left],
  );
  return (
    <>
      <Animated.View style={top} />
      <Animated.View style={bottom} />
      <Animated.View style={card}>
        <Card icon={icon} over={combo ? 'Combo' : spell ? 'Great spell' : 'Special move'} name={name} color={color} />
      </Animated.View>
    </>
  );
});
/** Up into its place (at 1), and down out of it again (at 2). */
const comes = (k: Animated.Value) => ({
  opacity: k.interpolate({ inputRange: [0, 0.6, 1, 2], outputRange: [0, 1, 1, 0] }),
  transform: [{ translateY: k.interpolate({ inputRange: [0, 1, 2], outputRange: [26, 0, 18] }) }, { scale: k.interpolate({ inputRange: [0, 1, 2], outputRange: [0.86, 1, 0.94] }) }],
});

/** Something more to say of it once it's known (a line over, a line under: how many, and what for): in where the name was,
    and gone again. */
const Note = memo(function Note({ icon, note, color, left, bottom }: { icon: string; note: string; color: string; left: number; bottom: number }) {
  const [k] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.sequence([
      Animated.timing(k, { toValue: 1, duration: 260, easing: Easing.out(Easing.back(1.5)), useNativeDriver: native }),
      Animated.delay(2000),
      Animated.timing(k, { toValue: 2, duration: 240, easing: Easing.in(Easing.cubic), useNativeDriver: native }),
    ]).start();
  }, [k]);
  const style = useMemo(() => [styles.at, { left, bottom }, comes(k)], [k, left, bottom]);
  const [over, under] = note.split('\n');
  return (
    <Animated.View style={style}>
      <Card icon={icon} over={over} name={under ?? ''} color={color} />
    </Animated.View>
  );
});

/** What the blows came to, landing once at the end. */
const Total = memo(function Total({ dealt }: { dealt: number }) {
  const [card] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(card, { toValue: 1, duration: 280, easing: Easing.out(Easing.back(2)), useNativeDriver: native }).start();
  }, [card]);
  const style = useMemo(() => ({ alignItems: 'flex-end' as const, opacity: card, transform: [{ scale: card.interpolate({ inputRange: [0, 1], outputRange: [1.9, 1] }) }] }), [card]);
  return (
    <Animated.View style={style}>
      <Outlined style={styles.totalN}>{commas(dealt)}</Outlined>
      <Outlined style={styles.countWord}>damage</Outlined>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 0, right: 0, backgroundColor: '#05030a' },
  at: { position: 'absolute', maxWidth: '60%' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingLeft: 6, paddingRight: 16, paddingVertical: 4 },
  over: { ...type.small, fontFamily: fonts.heavy, fontSize: 12, color: '#ffe9a8' },
  name: { ...type.name, fontSize: 22, lineHeight: 27, color: '#ffffff' },
  count: { position: 'absolute', alignItems: 'flex-end' },
  countRow: { flexDirection: 'row', alignItems: 'baseline' },
  countN: { fontSize: 42, lineHeight: 48, color: '#ffffff' },
  countWord: { fontSize: 16, lineHeight: 20, color: colors.trim },
  totalN: { fontSize: 32, lineHeight: 38, color: colors.trim },
});
