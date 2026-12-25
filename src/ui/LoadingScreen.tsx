/* The loading screen: a gate turning in the dark, where you're headed, how far along the loading is, and a tip to read
   while you wait. Shown when the game opens (until Magacia is drawn) and whenever a world is being built: after the
   portal takes you, until the battle is ready to be seen. It fills whatever it's put in; whoever shows it fades it. */
import React, { memo, useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from './theme';

const NATIVE = Platform.OS !== 'web';
const BAR = 220;
const GATE = 96;
const STUD = 8;

const TIPS = [
  'Spells that share your weapon’s element make it resonate, and hit harder.',
  'Slide your thumb from the attack button onto a spell to cast it.',
  'Tap a foe to lock on to them. Tap again to let go.',
  'Your side wears blue. Theirs wears red.',
  'What a battle breaks stays broken until the battle is over.',
  'The greatest spells break the ground itself. The craters stay.',
  'Each time you fall, your army loses more of its reserves than the last time.',
  'The more damage you deal, the better your grade when the contract is done.',
  'Frozen foes shatter under a heavy blow, and the pieces hit whoever is near.',
  'Lightning goes through the wet. Catch them in the river, or melt the ice on them.',
  'Every form has its own strengths. Change shape to suit how you want to fight.',
  'Wind on a burning foe makes a firestorm.',
  'Fire beats frost, and frost beats wind. Look under Elements in your inventory for the rest.',
  'Before you leave, check the Guild Board to see what your enemies are weak to.',
  'Your form has an element too. Match it to your weapon and spells to hit harder.',
  'Pinch with two fingers to pull the camera in or out.',
];

/** `progress` runs from 0 to 1; `tint` is the colour the gate glows (your magic's). */
export const LoadingScreen = memo(function LoadingScreen({ kicker, title, note, progress, tint = '#b79cff' }: { kicker: string; title: string; note: string; progress: number; tint?: string }) {
  const insets = useSafeAreaInsets();
  const [tip] = useState(() => TIPS[Math.floor(Math.random() * TIPS.length)]);
  const [spin] = useState(() => new Animated.Value(0));
  const [pulse] = useState(() => new Animated.Value(0));
  const [bar] = useState(() => new Animated.Value(0));
  const [shown] = useState({ k: 0 });

  // (Run where the screen is drawn, on a phone, so the gate keeps turning while the game is busy building the world.)
  useEffect(() => {
    const turning = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 9000, easing: Easing.linear, useNativeDriver: NATIVE }));
    const breathing = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE }),
        Animated.timing(pulse, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE }),
      ]),
    );
    turning.start();
    breathing.start();
    return () => {
      turning.stop();
      breathing.stop();
    };
  }, [spin, pulse]);

  // The bar only ever fills, and takes longer over a bigger step: the long jobs (building the world) are one step each.
  useEffect(() => {
    const to = Math.max(shown.k, Math.min(1, progress));
    const step = to - shown.k;
    shown.k = to;
    if (step > 0) Animated.timing(bar, { toValue: to, duration: 250 + 2200 * step, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }).start();
  }, [bar, progress, shown]);

  const turn = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const back = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-720deg'] });
  return (
    <View style={styles.root}>
      {/* A soft light behind the gate (three steps of it: no gradients here). */}
      {[460, 320, 200].map((d) => (
        <View key={d} style={[styles.halo, { width: d, height: d, borderRadius: d / 2, backgroundColor: tint }]} />
      ))}
      <View style={styles.middle}>
        <View style={styles.gate}>
          <Animated.View style={[styles.glow, { backgroundColor: tint, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.12, 0.3] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1.06] }) }] }]} />
          <Animated.View style={[styles.outer, { transform: [{ rotate: turn }] }]}>
            <View style={[styles.stud, { top: -STUD / 2 - 1, left: (GATE - 4 - STUD) / 2 }]} />
            <View style={[styles.stud, { bottom: -STUD / 2 - 1, left: (GATE - 4 - STUD) / 2 }]} />
            <View style={[styles.stud, { left: -STUD / 2 - 1, top: (GATE - 4 - STUD) / 2 }]} />
            <View style={[styles.stud, { right: -STUD / 2 - 1, top: (GATE - 4 - STUD) / 2 }]} />
          </Animated.View>
          <Animated.View style={[styles.inner, { borderColor: tint, transform: [{ rotate: back }] }]} />
          <Animated.View style={[styles.core, { transform: [{ rotate: '45deg' }, { scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.1] }) }] }]} />
        </View>
        <Text style={styles.kicker} numberOfLines={1}>
          {kicker.toUpperCase()}
        </Text>
        <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit>
          {title}
        </Text>
        <View style={styles.track}>
          <Animated.View style={[styles.fill, { transform: [{ translateX: bar.interpolate({ inputRange: [0, 1], outputRange: [-BAR, 0] }) }] }]} />
        </View>
        <Text style={styles.note} numberOfLines={1}>
          {note}
        </Text>
      </View>
      <Text style={[styles.tip, { bottom: insets.bottom + 14, left: insets.left + 24, right: insets.right + 24 }]} numberOfLines={2}>
        <Text style={styles.tipLabel}>TIP </Text>
        {tip}
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  root: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  halo: { position: 'absolute', opacity: 0.045 },
  middle: { alignItems: 'center', paddingBottom: 18 },
  gate: { width: GATE + 24, height: GATE + 24, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  glow: { position: 'absolute', width: GATE + 20, height: GATE + 20, borderRadius: (GATE + 20) / 2 },
  outer: { position: 'absolute', width: GATE, height: GATE, borderRadius: GATE / 2, borderWidth: 2, borderColor: 'rgba(233,196,106,0.7)' },
  stud: { position: 'absolute', width: STUD, height: STUD, backgroundColor: colors.trim, transform: [{ rotate: '45deg' }] },
  inner: { position: 'absolute', width: GATE - 28, height: GATE - 28, borderRadius: (GATE - 28) / 2, borderWidth: 3, borderStyle: 'dashed' },
  core: { width: 18, height: 18, backgroundColor: colors.trim, borderRadius: 3 },
  kicker: { color: colors.trim, fontSize: 11, fontWeight: '900', letterSpacing: 3 },
  title: { color: colors.text, fontSize: 28, fontWeight: '900', letterSpacing: 1, marginTop: 4, maxWidth: 520, textAlign: 'center' },
  track: { width: BAR, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden', marginTop: 14 },
  fill: { width: BAR, height: 4, borderRadius: 2, backgroundColor: colors.trim },
  note: { color: colors.muted, fontSize: 12, fontWeight: '600', marginTop: 8, minHeight: 16 },
  tip: { position: 'absolute', color: colors.muted, fontSize: 12, textAlign: 'center' },
  tipLabel: { color: colors.trim, fontWeight: '900', letterSpacing: 2 },
});
