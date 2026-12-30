/* Picking out what's in a long list: everything, what's yours, what isn't yet, or one kind of magic. With a controller,
   the triggers go along it (and the shoulder buttons along the pages above: see Tabs in ui/kit.tsx). */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ELEMENT_COLOR } from '../engine/content';
import { ELEMENTS } from '../engine/schools';
import type { Element } from '../engine/types';
import { usePadKind } from '../pad/usePad';
import { Icon } from '../ui/Icon';
import { ELEMENT_ICON } from '../ui/icons';
import { TurnMark } from '../ui/kit';
import { Press, useTurn } from '../ui/Press';
import { fonts, INK, paper } from '../ui/theme';

export type Filter = 'all' | 'mine' | 'rest' | Element;
const name = (f: string) => f[0].toUpperCase() + f.slice(1);

/** Does this belong in it? */
export const passes = (f: Filter, mine: boolean, element?: Element) => f === 'all' || (f === 'mine' ? mine : f === 'rest' ? !mine : f === element);

export function Filters({ on, onPick, mine = 'Yours', rest = 'Not yet', magic = false, signs }: { /** In place of the words for those two, where it's all to go in one line. */ signs?: [string, string]; on: Filter; onPick: (f: Filter) => void; mine?: string; rest?: string; magic?: boolean }) {
  const words: Partial<Record<Filter, string>> = { all: 'All', mine, rest };
  const short: Partial<Record<Filter, string>> = signs ? { all: 'All', mine: signs[0], rest: signs[1] } : words;
  const all: Filter[] = ['all', 'mine', 'rest', ...(magic ? ELEMENTS : [])];
  useTurn('filters', all, on, onPick);
  // (Closer together with the controller's marks at either end.)
  const pad = !!usePadKind();
  return (
    <View style={[styles.row, pad && signs && { gap: 3 }]}>
      <TurnMark of="l2" />
      {all.map((f) => (
        <Press key={f} onPress={() => onPick(f)} hitSlop={7} style={[words[f] ? styles.word : styles.sign, pad ? (words[f] ? [styles.wordClose, signs && { paddingHorizontal: 5 }] : [styles.signClose, signs && { width: 22, height: 25 }]) : signs && !words[f] && styles.signNear, on === f && (words[f] ? styles.wordOn : { borderColor: INK, backgroundColor: ELEMENT_COLOR[f as Element] })]} accessibilityRole="button" accessibilityLabel={`Show ${words[f] ?? name(f)}`} accessibilityState={{ selected: on === f }}>
          {words[f] ? <Text style={[styles.text, on === f && styles.textOn]}>{short[f]}</Text> : <Icon name={ELEMENT_ICON[f as Element]} size={pad ? (signs ? 20 : 21) : signs ? 23 : 24} />}
        </Press>
      ))}
      <TurnMark of="r2" />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 3.5 },
  word: { height: 30, justifyContent: 'center', backgroundColor: paper.card, borderWidth: 1.5, borderColor: paper.line, borderRadius: 9, paddingHorizontal: 8 },
  wordClose: { paddingHorizontal: 6 },
  signClose: { width: 25, height: 25 },
  signNear: { width: 27, height: 27 },
  wordOn: { backgroundColor: '#5b37c4', borderColor: INK, borderWidth: 2 },
  sign: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  text: { fontFamily: fonts.heavy, color: paper.text, fontSize: 12.5, lineHeight: 17 },
  textOn: { color: '#ffffff' },
});
