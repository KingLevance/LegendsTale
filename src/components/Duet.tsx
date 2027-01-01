/* In the middle of a great spell: another you're carrying could come in on it (or Perrin could), and here's the button (see world/duets.ts). It's
   where the attack is, under the thumb, and the ring of it runs out as the time does. */
import React, { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { playSfx } from '../audio/sound';
import { usePadKind } from '../pad/usePad';
import { tick } from '../ui/haptics';
import { Icon } from '../ui/Icon';
import { Outlined } from '../ui/kit';
import { PadMark } from '../ui/PadMark';
import { fonts, grad, shade } from '../ui/theme';
import type { HudSnapshot } from '../world/runtime';

const ON = ['square', 'triangle', 'circle'];

/** `along`: with more than one to choose from, which it is, counting in from the corner. */
export function DuetPrompt({ duet, along, onTake }: { duet: NonNullable<HudSnapshot['duet']>[number]; along: number; onTake: () => void }) {
  const { right, bottom } = useSafeAreaInsets();
  const pad = usePadKind();
  const [come] = useState(() => new Animated.Value(0));
  const [left] = useState(() => new Animated.Value(1));
  const [beat] = useState(() => new Animated.Value(0));
  const [took] = useState(() => new Animated.Value(0));
  const [seconds] = useState(duet.seconds);
  const [spot] = useState(along); // (it stays where it was, once the other's gone)
  const { taken } = duet;
  useEffect(() => {
    playSfx('appear', 0.7);
    tick();
    Animated.timing(come, { toValue: 1, duration: 260, easing: Easing.out(Easing.back(2)), useNativeDriver: true }).start();
    Animated.timing(left, { toValue: 0, duration: seconds * 1000, easing: Easing.linear, useNativeDriver: true }).start();
    const loop = Animated.loop(Animated.timing(beat, { toValue: 1, duration: 640, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [come, left, beat, seconds]);
  useEffect(() => {
    if (!taken) return;
    playSfx('gather', 0.9);
    tick();
    left.stopAnimation();
    Animated.timing(took, { toValue: 1, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [taken, took, left]);
  const styled = useMemo(
    () => ({
      all: { opacity: took.interpolate({ inputRange: [0, 0.35, 1], outputRange: [1, 1, 0] }), transform: [{ scale: Animated.multiply(come, took.interpolate({ inputRange: [0, 0.2, 1], outputRange: [1, 0.86, 1.7] })) }] },
      ripple: { opacity: beat.interpolate({ inputRange: [0, 1], outputRange: [0.9, 0] }), transform: [{ scale: beat.interpolate({ inputRange: [0, 1], outputRange: [1, 1.55] }) }] },
      button: { transform: [{ scale: beat.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.06, 1] }) }] },
      // (Two halves of a ring, each turned out of sight behind the other half in its turn.)
      first: { transform: [{ rotate: left.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['180deg', '180deg', '0deg'] }) }] },
      second: { transform: [{ rotate: left.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['180deg', '0deg', '0deg'] }) }] },
    }),
    [come, left, beat, took],
  );
  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <Animated.View pointerEvents={taken ? 'none' : 'box-none'} style={[styles.spot, { right: right + 26 + spot * (R * 2 + 46), bottom: bottom + 44 }, styled.all]}>
        <View pointerEvents="none" style={styles.word}>
          {duet.who ? <Outlined style={styles.who}>{duet.who}</Outlined> : null}
          <Outlined style={styles.name}>{duet.name}</Outlined>
        </View>
        <Animated.View pointerEvents="none" style={[styles.ripple, styled.ripple]} />
        <Pressable accessibilityRole="button" accessibilityLabel={duet.who ? `${duet.name}, ${duet.who}: now, for a combo` : `${duet.name}: cast it now, for a combo`} hitSlop={26} onPressIn={onTake} style={styles.press}>
          <Animated.View style={[styles.button, FACE, styled.button]}>
            <Icon name={duet.icon} size={74} />
            {pad && !(duet.who && duet.slot < 0) ? <PadMark of={ON[Math.max(0, duet.slot)]} kind={pad} style={styles.mark} /> : <Text style={styles.tap}>TAP!</Text>}
          </Animated.View>
          <View pointerEvents="none" style={styles.ring}>
            <View style={[styles.half, { right: 0 }]}>
              <Animated.View style={[styles.turn, { right: 0 }, styled.first]}>
                <View style={[styles.arc, { right: 0, borderTopRightRadius: R, borderBottomRightRadius: R, borderLeftWidth: 0 }]} />
              </Animated.View>
            </View>
            <View style={[styles.half, { left: 0 }]}>
              <Animated.View style={[styles.turn, { left: 0 }, styled.second]}>
                <View style={[styles.arc, { left: 0, borderTopLeftRadius: R, borderBottomLeftRadius: R, borderRightWidth: 0 }]} />
              </Animated.View>
            </View>
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const R = 66;
const RIM = 7;
const FACE = grad('#6a2fd0', '#b98aff', '#6a2fd0 50%', '#2a0f66');
const styles = StyleSheet.create({
  spot: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  word: { position: 'absolute', bottom: R * 2 + 2, width: 260, alignItems: 'center' },
  name: { color: '#ffffff', fontFamily: fonts.slant, fontSize: 24, lineHeight: 30, letterSpacing: 0.6 },
  who: { color: '#d9c2ff', fontFamily: fonts.slant, fontSize: 16, lineHeight: 20, letterSpacing: 0.4, marginBottom: -3 },
  ripple: { position: 'absolute', width: R * 2, height: R * 2, borderRadius: R, borderWidth: 5, borderColor: '#d9b0ff' },
  press: { width: R * 2, height: R * 2, alignItems: 'center', justifyContent: 'center' },
  button: { width: R * 2 - RIM * 2 + 2, height: R * 2 - RIM * 2 + 2, borderRadius: R, alignItems: 'center', justifyContent: 'center' },
  tap: { color: '#ffffff', fontFamily: fonts.title, fontSize: 21, lineHeight: 25, letterSpacing: 1, marginTop: -6, ...shade },
  mark: { marginTop: -4 },
  ring: { ...StyleSheet.absoluteFill, borderRadius: R, backgroundColor: 'transparent' },
  half: { position: 'absolute', top: 0, width: R, height: R * 2, overflow: 'hidden' },
  turn: { position: 'absolute', top: 0, width: R * 2, height: R * 2 },
  arc: { position: 'absolute', top: 0, width: R, height: R * 2, borderWidth: RIM, borderColor: '#ffe27a' },
});
