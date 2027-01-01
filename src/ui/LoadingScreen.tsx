/* The loading screen: a gate turning in the dark, where you're headed, how far along the loading is, and a tip to read
   while you wait. Shown when the game opens (until Magacia is drawn) and whenever a world is being built: after the
   portal takes you, until the battle is ready to be seen. It fills whatever it's put in; whoever shows it fades it. */
import React, { memo, useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Art, Backing, Enter, Outlined, Pill } from './kit';
import { colors, GOLD, grad, INK, shade, type } from './theme';

const NATIVE = Platform.OS !== 'web';
const BAR = 268;
const GATE = 118;

const TIPS = [
  'Spells that share your weapon’s element make it resonate, and hit harder.',
  'Slide your thumb from the attack button onto a spell to cast it.',
  'You can have all your fighting buttons on one ring. Change Buttons on the title screen.',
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
  'Fire beats frost, and frost beats wind. The first page of your inventory has the rest.',
  'Perrin’s on the job with you? Use your special move or a great spell, then tap the button with his face on it.',
  'Before you leave, check the Contract Board to see what your enemies are weak to.',
  'Your form has an element too. Match it to your weapon and spells to hit harder.',
  'Pinch with two fingers to pull the camera in or out.',
];

/** `progress` runs from 0 to 1; `tint` is the colour the gate glows (your magic's). Without a `title`, it's the game's own. */
export const LoadingScreen = memo(function LoadingScreen({ kicker, title, note, progress, tint = '#b79cff' }: { kicker: string; title?: string; note: string; progress: number; tint?: string }) {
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
  return (
    <View style={styles.root} testID="loading">
      <Backing of="night" />
      <View style={styles.middle}>
        {title ? (
          <>
            <View style={styles.gate}>
              <Animated.View style={[styles.glow, { backgroundColor: tint, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0.6] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.84, 1] }) }] }]} />
              <Animated.View style={[styles.core, { backgroundColor: tint, transform: [{ rotate: '45deg' }, { scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.1] }) }] }]} />
              <Animated.View style={{ position: 'absolute', transform: [{ rotate: turn }] }}>
                <Art of="gate" w={GATE} />
              </Animated.View>
            </View>
            <Text style={styles.kicker} numberOfLines={1}>
              {kicker.toUpperCase()}
            </Text>
            <Outlined style={styles.title} line={2.5}>{title}</Outlined>
          </>
        ) : (
          <>
            <Art of="logo" w={352} h={170} />
            <Text style={[styles.kicker, { marginBottom: 6 }]}>{kicker.toUpperCase()}</Text>
          </>
        )}
        <View style={[styles.rim, GOLD]}>
          <View style={styles.track}>
            <Animated.View style={[styles.fill, FILL, { transform: [{ translateX: bar.interpolate({ inputRange: [0, 1], outputRange: [-BAR, 0] }) }] }]} />
          </View>
        </View>
        <Text style={styles.note} numberOfLines={1}>
          {note}
        </Text>
      </View>
      <View style={[styles.tips, { bottom: insets.bottom + 10, left: insets.left + 24, right: insets.right + 24 }]}>
        <Enter delay={250}>
          <Pill style={styles.tip}>
            <Art of="spark" w={18} />
            <Text style={styles.tipText} numberOfLines={2}>
              {tip}
            </Text>
          </Pill>
        </Enter>
      </View>
    </View>
  );
});
const FILL = grad('#ffc02a', '#fff6b8', '#ffd84a 45%', '#ffb31a 52%', '#e88a00');

const styles = StyleSheet.create({
  root: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  middle: { alignItems: 'center', paddingBottom: 34 },
  gate: { width: GATE, height: GATE, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  glow: { position: 'absolute', width: GATE - 26, height: GATE - 26, borderRadius: (GATE - 26) / 2 },
  core: { width: 24, height: 24, borderRadius: 4, borderWidth: 2.5, borderColor: '#fff9e8' },
  kicker: { ...type.over, ...shade, color: colors.trim, fontSize: 12.5, lineHeight: 17, letterSpacing: 3 },
  title: { color: colors.text, fontSize: 33, lineHeight: 40, letterSpacing: 0.6 },
  rim: { borderRadius: 13, borderWidth: 2, borderColor: INK, padding: 2.5, marginTop: 8 },
  track: { width: BAR, height: 15, borderRadius: 8, borderWidth: 1.5, borderColor: INK, backgroundColor: '#2c1f5e', overflow: 'hidden' },
  fill: { width: BAR, height: 15 },
  note: { ...type.body, ...shade, color: colors.text, marginTop: 6, minHeight: 18 },
  tips: { position: 'absolute', alignItems: 'center' },
  tip: { paddingHorizontal: 14, paddingVertical: 5, maxWidth: 640 },
  tipText: { ...type.body, color: colors.text, flexShrink: 1 },
});
