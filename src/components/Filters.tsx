/* Picking out what's in a long list: everything, what's yours, what isn't yet, or one kind of magic. With a controller,
   the triggers go along it (and the shoulder buttons along the pages above: see TurnMark). */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ELEMENT_COLOR } from '../engine/content';
import { ELEMENTS } from '../engine/schools';
import type { Element } from '../engine/types';
import { usePadKind } from '../pad/usePad';
import { Icon } from '../ui/Icon';
import { PadMark } from '../ui/PadMark';
import { Press, useTurn } from '../ui/Press';
import { colors, radius } from '../ui/theme';

export type Filter = 'all' | 'mine' | 'rest' | Element;
const SIGN: Record<Element, string> = { fire: 'fireball', frost: 'frostshard', storm: 'spark', earth: 'earthenfangs', wind: 'galecrescent', shadow: 'graspingdark', light: 'halo', arcane: 'arcaneorb' };
const name = (f: string) => f[0].toUpperCase() + f.slice(1);

/** Does this belong in it? */
export const passes = (f: Filter, mine: boolean, element?: Element) => f === 'all' || (f === 'mine' ? mine : f === 'rest' ? !mine : f === element);

/** The controller's button for turning these, while there's one in hand. */
export function TurnMark({ of }: { of: 'l1' | 'r1' | 'l2' | 'r2' }) {
  const kind = usePadKind();
  return kind && <PadMark of={of} kind={kind} />;
}

export function Filters({ on, onPick, mine = 'Yours', rest = 'Not yet', magic = false }: { on: Filter; onPick: (f: Filter) => void; mine?: string; rest?: string; magic?: boolean }) {
  const words: Partial<Record<Filter, string>> = { all: 'All', mine, rest };
  const all: Filter[] = ['all', 'mine', 'rest', ...(magic ? ELEMENTS : [])];
  useTurn('filters', all, on, onPick);
  return (
    <View style={styles.row}>
      <TurnMark of="l2" />
      {all.map((f) => (
        <Press key={f} onPress={() => onPick(f)} style={[words[f] ? styles.word : styles.sign, on === f && (words[f] ? styles.wordOn : { borderColor: '#ffffff', backgroundColor: ELEMENT_COLOR[f as Element] })]} accessibilityRole="button" accessibilityLabel={`Show ${words[f] ?? name(f)}`} accessibilityState={{ selected: on === f }}>
          {words[f] ? <Text style={[styles.text, on === f && styles.textOn]}>{words[f]}</Text> : <Icon name={SIGN[f as Element]} size={22} />}
        </Press>
      ))}
      <TurnMark of="r2" />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  word: { height: 30, justifyContent: 'center', backgroundColor: colors.border, borderRadius: radius.sm, paddingHorizontal: 7 },
  wordOn: { backgroundColor: colors.trim },
  sign: { width: 28, height: 28, borderRadius: 16, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  text: { color: colors.text, fontWeight: '800', fontSize: 12 },
  textOn: { color: '#2a1d05' },
});
