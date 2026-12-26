/* A ring that breathes round whatever you're being asked to press. (It goes inside what it's round, and is never pressed itself.) */
import React, { useEffect, useState } from 'react';
import { Animated, Platform, StyleSheet } from 'react-native';

export function Glow({ round = 13, out = 3 }: { round?: number; out?: number }) {
  const [k] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(k, { toValue: 1, duration: 1100, useNativeDriver: Platform.OS !== 'web' }));
    loop.start();
    return () => loop.stop();
  }, [k]);
  const box = { left: -out, top: -out, right: -out, bottom: -out, borderRadius: round + out };
  return (
    <>
      <Animated.View pointerEvents="none" style={[styles.ring, box]} />
      <Animated.View pointerEvents="none" style={[styles.ring, box, { opacity: k.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.95, 0] }), transform: [{ scale: k.interpolate({ inputRange: [0, 1], outputRange: [1, 1.4] }) }] }]} />
    </>
  );
}
const styles = StyleSheet.create({ ring: { position: 'absolute', borderWidth: 3, borderColor: '#ff9d1c' } });
