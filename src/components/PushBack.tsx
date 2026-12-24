/* The last of a duel: your light against theirs, and all there is to do is push. The whole screen's the button (a tap
   anywhere counts, every finger of it), with one big one drawn under the thumb, where the attack was, so there's no
   wondering where. */
import React, { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { playSfx } from '../audio/sound';
import { tick } from '../ui/haptics';
import { Icon } from '../ui/Icon';
import { usePadKind } from '../pad/usePad';

export function PushBack({ k, them, icon, onPush }: { k: number; them: string; icon: string; onPush: () => void }) {
  const { right, bottom } = useSafeAreaInsets();
  const pad = usePadKind();
  const [beat] = useState(() => new Animated.Value(0));
  const [hit] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(beat, { toValue: 1, duration: 420, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [beat]);
  const push = () => {
    onPush();
    tick();
    playSfx('tap', 0.6);
    hit.stopAnimation();
    hit.setValue(1);
    Animated.timing(hit, { toValue: 0, duration: 160, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  };
  const losing = k < 0.35;
  return (
    <View
      style={styles.all}
      onStartShouldSetResponder={() => true}
      onTouchStart={(e) => {
        // (A list of the browser's own, on the web, with no forEach to it.)
        for (let i = e.nativeEvent.changedTouches.length; i > 0; i--) push();
      }}
      accessibilityRole="button"
      accessibilityLabel={`Tap fast to push back. ${Math.round(k * 100)}%`}
      onAccessibilityTap={push}>
      <View pointerEvents="none" style={styles.low}>
        <Text style={styles.title}>{pad ? `PRESS ${pad === 'ps' ? '✕' : 'A'}, FAST!` : 'TAP ANYWHERE, FAST!'}</Text>
        <View style={styles.row}>
          <Text style={[styles.end, { color: '#ffe27a', textAlign: 'right' }]}>YOU</Text>
          <View style={[styles.bar, losing && { borderColor: '#ff7a6a' }]}>
            <View style={{ width: `${k * 100}%`, backgroundColor: '#ffd447' }} />
            <View style={styles.meet} />
            <View style={{ flex: 1, backgroundColor: '#8d5cff' }} />
          </View>
          <Text style={[styles.end, { color: '#d9c8ff' }]}>{them}</Text>
        </View>
      </View>
      <View pointerEvents="none" style={[styles.spot, { right: right + 20, bottom: bottom + 16 }]}>
          <Animated.View style={[styles.ripple, { opacity: beat.interpolate({ inputRange: [0, 1], outputRange: [0.9, 0] }), transform: [{ scale: beat.interpolate({ inputRange: [0, 1], outputRange: [1, 1.7] }) }] }]} />
          <Animated.View style={[styles.button, { transform: [{ scale: Animated.add(beat.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.07, 1] }), hit.interpolate({ inputRange: [0, 1], outputRange: [0, -0.16] })) }] }]}>
            <Icon name={icon} size={72} />
            <Text style={styles.tap}>{pad ? (pad === 'ps' ? '✕' : 'A') : 'TAP!'}</Text>
          </Animated.View>
      </View>
    </View>
  );
}

const R = 64;
const shadow = { textShadowColor: '#000', textShadowRadius: 6, textShadowOffset: { width: 0, height: 2 } } as const;
const styles = StyleSheet.create({
  all: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end', alignItems: 'center' },
  low: { alignItems: 'center', paddingBottom: 20, gap: 6 },
  title: { color: '#ffffff', fontSize: 26, fontWeight: '900', fontStyle: 'italic', letterSpacing: 1, paddingHorizontal: 8, ...shadow },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  end: { width: 90, fontSize: 14, fontWeight: '900', letterSpacing: 1.5, ...shadow },
  bar: { flexDirection: 'row', width: 320, height: 20, borderRadius: 10, overflow: 'hidden', borderWidth: 2, borderColor: '#fff6e0' },
  meet: { width: 4, backgroundColor: '#ffffff' },
  spot: { width: R * 2, height: R * 2, position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  ripple: { position: 'absolute', width: R * 2, height: R * 2, borderRadius: R, borderWidth: 5, borderColor: '#ffe27a' },
  button: { width: R * 2, height: R * 2, borderRadius: R, alignItems: 'center', justifyContent: 'center', backgroundColor: '#2f6fe0', borderWidth: 5, borderColor: '#ffe27a' },
  tap: { color: '#ffffff', fontSize: 20, fontWeight: '900', letterSpacing: 1, marginTop: -4, ...shadow },
});
