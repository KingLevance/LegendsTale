/* What every part of a controller does; and the card that says one's been found. */
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePadKind, usePadSeen } from '../pad/usePad';
import { PadMark } from '../ui/PadMark';
import { Book, page, Pill, Scrim } from '../ui/kit';
import { colors, fonts, paper, type } from '../ui/theme';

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
  [['l1'], 'Lock on. Flick the right stick left or right to change foe'],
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
    <Scrim style={{ alignItems: 'center', justifyContent: 'center' }}>
      <Book title="Controller" onClose={onClose}>
        <View style={[page.roll, styles.columns]}>
          {column(LEFT)}
          {column(RIGHT)}
        </View>
      </Book>
    </Scrim>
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
      <Pill style={{ gap: 8, paddingHorizontal: 16, paddingVertical: 7 }}>
      <Text style={styles.cardText}>{seen ? 'Controller connected' : 'Controller disconnected'}</Text>
      {seen && (
        <>
          <PadMark of="create" kind={kind} />
          <Text style={styles.cardText}>what the buttons do</Text>
        </>
      )}
      </Pill>
    </View>
  );
}

const styles = StyleSheet.create({
  columns: { flexDirection: 'row', gap: 18, paddingHorizontal: 16 },
  column: { width: 300, gap: 3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 28 },
  marks: { width: 88, flexDirection: 'row', justifyContent: 'flex-end', gap: 3 },
  stick: { ...type.name, color: paper.head, fontSize: 14 },
  does: { ...type.body, flex: 1, color: paper.text, fontSize: 14 },
  card: { position: 'absolute', alignSelf: 'center' },
  cardText: { fontFamily: fonts.heavy, color: colors.text, fontSize: 14, lineHeight: 19 },
});
