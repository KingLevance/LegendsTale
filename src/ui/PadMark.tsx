/* A button of a controller, drawn small: the shapes and letters printed on it (a PlayStation pad's, or an Xbox one's). */
import React from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { fonts } from './theme';

const PS: Record<string, { t: string; color?: string }> = {
  cross: { t: '✕', color: '#9ec3ff' },
  circle: { t: '○', color: '#ff9a94' },
  square: { t: '□', color: '#f3a8dc' },
  triangle: { t: '△', color: '#7fe3c0' },
  l1: { t: 'L1' },
  r1: { t: 'R1' },
  l2: { t: 'L2' },
  r2: { t: 'R2' },
  r3: { t: 'R3' },
  options: { t: 'Options' },
  create: { t: 'Create' },
};
const XBOX: Record<string, { t: string; color?: string }> = {
  cross: { t: 'A', color: '#8fe07a' },
  circle: { t: 'B', color: '#ff9a94' },
  square: { t: 'X', color: '#9ec3ff' },
  triangle: { t: 'Y', color: '#ffe27a' },
  l1: { t: 'LB' },
  r1: { t: 'RB' },
  l2: { t: 'LT' },
  r2: { t: 'RT' },
  r3: { t: 'RS' },
  options: { t: 'Menu' },
  create: { t: 'View' },
};
/** The directions of the pad, drawn: the glyphs for them come out as emoji on a phone. */
const TURN: Record<string, string> = { up: '0deg', right: '90deg', down: '180deg', left: '270deg' };

export function PadMark({ of, kind, style }: { of: string; kind: 'ps' | 'other'; style?: StyleProp<ViewStyle> }) {
  const f = (kind === 'ps' ? PS : XBOX)[of];
  return (
    <View pointerEvents="none" style={[styles.mark, style]}>
      {f ? <Text style={[styles.text, f.t.length > 2 && styles.long, !!f.color && { color: f.color, fontSize: 15 }]}>{f.t}</Text> : <View style={[styles.arrow, { transform: [{ rotate: TURN[of] ?? '0deg' }] }]} />}
    </View>
  );
}

const styles = StyleSheet.create({
  mark: { minWidth: 26, height: 26, borderRadius: 13, paddingHorizontal: 3, alignItems: 'center', justifyContent: 'center', backgroundColor: '#221d3a', borderWidth: 1.5, borderColor: '#efe9ff' },
  text: { color: '#ffffff', fontFamily: fonts.heavy, fontSize: 11.5, lineHeight: 18 },
  long: { paddingHorizontal: 5 },
  arrow: { width: 0, height: 0, borderLeftWidth: 6, borderRightWidth: 6, borderBottomWidth: 9, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: '#ffffff' },
});
