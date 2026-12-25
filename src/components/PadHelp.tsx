/* What every part of a controller does; and the card that says one's been found. */
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePadKind, usePadSeen } from '../pad/usePad';
import { PadMark } from '../ui/PadMark';
import { Press } from '../ui/Press';
import { colors } from '../ui/theme';

const LEFT: [string[] | string, string][] = [
  ['Left stick', 'Move'],
  ['Right stick', 'Look around'],
  [['r2'], 'Attack (hold)'],
  [['l2'], 'Heavy attack (hold, let go)'],
  [['square', 'triangle', 'circle'], 'Your three spells'],
  [['left', 'right'], 'Turn the spell wheel'],
  [['up'], 'Special move'],
  [['l1', 'r1'], 'In menus: change tab'],
  ['Right stick', 'In menus: scroll fast'],
];
const RIGHT: [string[] | string, string][] = [
  [['cross'], 'Jump, and talk to people'],
  [['r1'], 'Dash'],
  [['l1'], 'Lock on. Flick the right stick to change foe'],
  [['down'], 'Hurry on what’s being said'],
  [['r3'], 'Camera nearer or farther'],
  [['options'], 'The buttons at the top of the screen'],
  [['create'], 'This list'],
  [['l2', 'r2'], 'In menus: filter the list'],
];

export function PadHelp({ onClose }: { onClose: () => void }) {
  const kind = usePadKind() ?? 'ps';
  const column = (rows: typeof LEFT) => (
    <View style={styles.column}>
      {rows.map(([on, does]) => (
        <View key={does} style={styles.row}>
          <View style={styles.marks}>{typeof on === 'string' ? <Text style={styles.stick}>{on}</Text> : on.map((b) => <PadMark key={b} of={b} kind={kind} />)}</View>
          <Text style={styles.does}>{does}</Text>
        </View>
      ))}
    </View>
  );
  return (
    <View style={styles.scrim} {...{ dataSet: { panel: '1' } }}>
      <View style={styles.window}>
        <Text style={styles.title}>Controller</Text>
        <View style={{ flexDirection: 'row', gap: 22 }}>
          {column(LEFT)}
          {column(RIGHT)}
        </View>
        <Press onPress={onClose} style={styles.close} accessibilityRole="button" accessibilityLabel="Close">
          <Text style={styles.closeText}>Close</Text>
        </Press>
      </View>
    </View>
  );
}

/** For a few seconds, when one's connected (or lost). */
export function PadCard() {
  const seen = usePadSeen();
  const kind = usePadKind() ?? 'ps';
  const { top } = useSafeAreaInsets();
  const [was, setWas] = useState(false);
  const [up, setUp] = useState(false);
  if (seen !== was) {
    setWas(seen);
    setUp(true);
  }
  useEffect(() => {
    if (!up) return;
    const t = setTimeout(() => setUp(false), 4500);
    return () => clearTimeout(t);
  }, [up, seen]);
  if (!up) return null;
  return (
    <View pointerEvents="none" style={[styles.card, { top: top + 58 }]} accessibilityLiveRegion="polite">
      <Text style={styles.cardText}>{seen ? 'Controller connected' : 'Controller disconnected'}</Text>
      {seen && (
        <>
          <PadMark of="create" kind={kind} />
          <Text style={styles.cardText}>what the buttons do</Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  scrim: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(8,6,24,0.7)' },
  window: { padding: 16, gap: 12, borderRadius: 16, backgroundColor: '#1a1636', borderWidth: 2, borderColor: colors.trim, alignItems: 'center' },
  title: { color: colors.text, fontSize: 20, fontWeight: '900' },
  column: { width: 300, gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 28 },
  marks: { width: 88, flexDirection: 'row', justifyContent: 'flex-end', gap: 3 },
  stick: { color: '#ffe27a', fontSize: 13, fontWeight: '800' },
  does: { flex: 1, color: colors.text, fontSize: 14 },
  close: { paddingHorizontal: 26, paddingVertical: 9, borderRadius: 10, backgroundColor: '#2f6fe0' },
  closeText: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
  card: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: 'rgba(14,11,36,0.9)', borderWidth: 1, borderColor: 'rgba(255,226,122,0.6)' },
  cardText: { color: '#fff8ea', fontSize: 14, fontWeight: '700' },
});
