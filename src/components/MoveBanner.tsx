/* Over a special move's cutaway (after Godwars' ultimate banner): black bars close in top and bottom, the move's name
   comes in on a slash of its colour and goes again, its blows are counted at the side, and what they came to lands at
   the end. It runs on its own clock once shown (it's keyed to the cast); the count comes from the HUD. */
import React, { memo, useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

const native = Platform.OS !== 'web';
const commas = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

export function MoveBanner({ name, note, spell, color, seconds, hits, dealt, total }: { name: string; note?: string; spell?: boolean; color: string; seconds: number; hits: number; dealt: number; total: boolean }) {
  const { width, height } = useWindowDimensions();
  const bar = Math.round(height * 0.085);
  const side = Math.max(20, width * 0.06);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Frame name={name} spell={spell} color={color} seconds={seconds} width={width} height={height} />
      {note ? <Note key={note} note={note} color={color} left={side} bottom={bar + height * 0.06} /> : null}
      {hits >= 2 || total ? (
        <View style={[styles.count, { right: side, top: bar + height * 0.16 }]}>
          {hits >= 2 ? (
            <View style={styles.countRow}>
              <Text style={[styles.countN, { textShadowColor: color }]}>{hits}</Text>
              <Text style={styles.countWord}> HITS</Text>
            </View>
          ) : null}
          {total ? <Total dealt={dealt} color={color} /> : null}
        </View>
      ) : null}
    </View>
  );
}

/** The bars and the move's name: set going once, and left alone while the count beside them changes. (Re-rendered with
    every blow, they rebuilt their animations on the phone's screen thread each time, in the middle of running them.) */
const Frame = memo(function Frame({ name, spell, color, seconds, width, height }: { name: string; spell?: boolean; color: string; seconds: number; width: number; height: number }) {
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
      Animated.timing(title, { toValue: 1.15, duration: 1300, easing: Easing.linear, useNativeDriver: native }),
      Animated.timing(title, { toValue: 2, duration: 220, easing: Easing.in(Easing.cubic), useNativeDriver: native }),
    ]).start();
  }, [bars, title, seconds]);
  const bar = Math.round(height * 0.085);
  const side = Math.max(20, width * 0.06);
  const [top, bottom, card] = useMemo(
    () => [
      [styles.bar, { top: 0, height: bar, transform: [{ translateY: bars.interpolate({ inputRange: [0, 1], outputRange: [-bar, 0] }) }] }],
      [styles.bar, { bottom: 0, height: bar, transform: [{ translateY: bars.interpolate({ inputRange: [0, 1], outputRange: [bar, 0] }) }] }],
      [
        styles.card,
        {
          left: side,
          bottom: bar + height * 0.06,
          opacity: title.interpolate({ inputRange: [0, 1, 1.15, 2], outputRange: [0, 1, 1, 0] }),
          transform: [{ translateX: title.interpolate({ inputRange: [0, 1, 1.15, 2], outputRange: [-width * 0.35, 0, 12, 80] }) }],
        },
      ],
    ],
    [bars, title, bar, side, width, height],
  );
  return (
    <>
      <Animated.View style={top} />
      <Animated.View style={bottom} />
      <Animated.View style={card}>
        <View style={[styles.stripe, { backgroundColor: color }]} />
        <View style={[styles.stripeThin, { backgroundColor: '#ffffff' }]} />
        <Text style={styles.sub}>{spell ? 'GREAT SPELL' : 'SPECIAL MOVE'}</Text>
        <Text style={[styles.name, { textShadowColor: color }]}>{name.toUpperCase()}</Text>
      </Animated.View>
    </>
  );
});

/** Something more to say of it once it's known (a line over, a line under: how many, and what for): in where the name was,
    and gone again. */
const Note = memo(function Note({ note, color, left, bottom }: { note: string; color: string; left: number; bottom: number }) {
  const [k] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.sequence([
      Animated.timing(k, { toValue: 1, duration: 260, easing: Easing.out(Easing.back(1.5)), useNativeDriver: native }),
      Animated.delay(2000),
      Animated.timing(k, { toValue: 2, duration: 240, easing: Easing.in(Easing.cubic), useNativeDriver: native }),
    ]).start();
  }, [k]);
  const style = useMemo(() => [styles.card, { left, bottom, opacity: k.interpolate({ inputRange: [0, 1, 2], outputRange: [0, 1, 0] }), transform: [{ translateX: k.interpolate({ inputRange: [0, 1, 2], outputRange: [-120, 0, 60] }) }] }], [k, left, bottom]);
  const [over, under] = note.split('\n');
  return (
    <Animated.View style={style}>
      <View style={[styles.stripe, { backgroundColor: color }]} />
      <View style={[styles.stripeThin, { backgroundColor: '#ffffff' }]} />
      <Text style={styles.sub}>{over.toUpperCase()}</Text>
      <Text style={[styles.name, { textShadowColor: color }]}>{(under ?? '').toUpperCase()}</Text>
    </Animated.View>
  );
});

/** What the blows came to, landing once at the end. */
const Total = memo(function Total({ dealt, color }: { dealt: number; color: string }) {
  const [card] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(card, { toValue: 1, duration: 280, easing: Easing.out(Easing.back(2)), useNativeDriver: native }).start();
  }, [card]);
  const style = useMemo(() => ({ alignItems: 'flex-end' as const, opacity: card, transform: [{ scale: card.interpolate({ inputRange: [0, 1], outputRange: [1.9, 1] }) }] }), [card]);
  return (
    <Animated.View style={style}>
      <View style={[styles.rule, { backgroundColor: color }]} />
      <Text style={styles.totalN}>{commas(dealt)}</Text>
      <Text style={styles.totalWord}>DAMAGE</Text>
    </Animated.View>
  );
});

const shadow = { textShadowColor: '#000', textShadowRadius: 4, textShadowOffset: { width: 0, height: 1 } };
/** Room round glowing italic figures for their glow (and the slant's overhang): a text's shadow is cut off at its own
    box, which showed as a hard edge down one side of the glow. Taken back with margins, so nothing moves. */
const room = (x: number, y: number) => ({ paddingHorizontal: x, paddingVertical: y, marginHorizontal: -x, marginVertical: -y });
const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 0, right: 0, backgroundColor: '#05030a' },
  card: { position: 'absolute', alignItems: 'flex-start' },
  stripe: { position: 'absolute', left: -70, right: -30, height: 36, bottom: 3, opacity: 0.8, transform: [{ skewX: '-22deg' }] },
  stripeThin: { position: 'absolute', left: -70, right: -50, height: 3, bottom: -4, opacity: 0.85, transform: [{ skewX: '-22deg' }] },
  sub: { color: '#fff8ea', fontSize: 10, fontWeight: '900', letterSpacing: 3, fontStyle: 'italic', marginBottom: -2, ...shadow },
  name: { color: '#ffffff', fontSize: 30, fontWeight: '900', fontStyle: 'italic', letterSpacing: 1.5, textShadowRadius: 14, textShadowOffset: { width: 0, height: 0 }, ...room(18, 10) },
  count: { position: 'absolute', alignItems: 'flex-end' },
  countRow: { flexDirection: 'row', alignItems: 'baseline' },
  countN: { color: '#ffffff', fontSize: 44, fontWeight: '900', fontStyle: 'italic', textShadowRadius: 14, textShadowOffset: { width: 0, height: 0 }, ...room(18, 10) },
  countWord: { color: '#fff8ea', fontSize: 15, fontWeight: '900', fontStyle: 'italic', letterSpacing: 2, ...shadow },
  rule: { height: 3, width: 130, marginTop: 2, marginBottom: 2, transform: [{ skewX: '-22deg' }] },
  totalN: { color: '#ffe9a0', fontSize: 32, fontWeight: '900', fontStyle: 'italic', textShadowColor: '#000', textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 }, ...room(10, 6) },
  totalWord: { color: '#fff8ea', fontSize: 10, fontWeight: '900', letterSpacing: 3, marginTop: -3, ...shadow },
});
