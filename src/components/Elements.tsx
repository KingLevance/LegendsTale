/* The eight elements and what beats what (see engine/affinity.ts), wherever they're shown: a small round mark for each, the
   line on the contract board that says what to pack, and the wheel itself, in the inventory. */
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { beatenBy, beats, foesOf, formNote, STRONG, WEAK, WHEEL, WHY } from '../engine/affinity';
import { ELEMENT_COLOR, OUTFITS, STAFFS } from '../engine/content';
import type { ContractDef, Element, Loadout } from '../engine/types';
import { Icon } from '../ui/Icon';
import { ELEMENT_ICON } from '../ui/icons';
import { Press, Scroll, useTurn } from '../ui/Press';
import { TurnMark } from '../ui/kit';
import { fonts, INK, onPaper, paper, shade, type } from '../ui/theme';

const upper = (s: string) => s[0].toUpperCase() + s.slice(1);

/** An element's mark. */
export const Mark = ({ of, size = 16 }: { of: Element; size?: number }) => (
  <View accessibilityLabel={of}>
    <Icon name={ELEMENT_ICON[of]} size={size} />
  </View>
);

/** What does more to it. */
export function WeakTo({ of, size = 15, color }: { of: Element; size?: number; color?: string }) {
  const [a, b] = beatenBy(of);
  return (
    <View style={styles.weak} accessibilityLabel={`Weak to ${a} and ${b}`}>
      <Text style={[styles.weakText, color ? { color } : shade, { fontSize: Math.max(10, size - 4.5) }]}>weak to</Text>
      <Mark of={a} size={size} />
      <Mark of={b} size={size} />
    </View>
  );
}

/** Who's waiting on a contract, and what each is weak to: so you know what to pack. */
export function FoeMarks({ c }: { c: ContractDef }) {
  const foes = foesOf(c);
  if (!foes.length) return null;
  return (
    <View style={styles.foes}>
      {foes.map((f) => (
        <View key={f.who} style={styles.foe}>
          <Mark of={f.element} size={18} />
          <Text style={styles.foeName}>{f.who}</Text>
          <WeakTo of={f.element} size={17} color={paper.soft} />
        </View>
      ))}
    </View>
  );
}

const WIDE = 232;
const OUT = 91;
const SPOT = 44;
const spotAt = (i: number) => {
  const a = (i / WHEEL.length) * Math.PI * 2;
  return { x: WIDE / 2 + Math.sin(a) * OUT, y: WIDE / 2 - Math.cos(a) * OUT };
};
/** A line from one to another it beats, with a point on the end. */
function Beat({ from, to, color }: { from: number; to: number; color: string }) {
  const [a, b] = [spotAt(from), spotAt(to)];
  const d = Math.hypot(b.x - a.x, b.y - a.y);
  const [ux, uy] = [(b.x - a.x) / d, (b.y - a.y) / d];
  // (From rim to rim.)
  const len = d - SPOT - 14;
  const mid = { x: a.x + ux * (d / 2 - 4), y: a.y + uy * (d / 2 - 4) };
  const turn = [{ rotate: `${Math.atan2(uy, ux)}rad` }];
  const tip = { x: b.x - ux * (SPOT / 2 + 8), y: b.y - uy * (SPOT / 2 + 8) };
  return (
    <>
      <View style={[styles.line, { left: mid.x - len / 2, top: mid.y - 1.5, width: len, backgroundColor: color, transform: turn }]} />
      <View style={[styles.tip, { left: tip.x - 5, top: tip.y - 6, borderLeftColor: color, transform: turn }]} />
    </>
  );
}

/** One of them, and why. */
const Line = ({ of, why }: { of: Element; why: string }) => (
  <View style={styles.row}>
    <Mark of={of} size={24} />
    <Text style={styles.text}>
      <Text style={{ color: onPaper(ELEMENT_COLOR[of]), fontFamily: fonts.heavy }}>{upper(of)}.</Text> {why}
    </Text>
  </View>
);

/** The wheel: touch one to see what it beats and what beats it. */
export function ElementChart({ loadout }: { loadout: Loadout }) {
  const [on, setOn] = useState<Element>(STAFFS[loadout.staff].element);
  useTurn('filters', WHEEL, on, setOn);
  const at = WHEEL.indexOf(on);
  const good = beats(on);
  const bad = beatenBy(on);
  const form = OUTFITS[loadout.outfit];
  return (
    <View style={styles.chart}>
      <View style={{ width: WIDE, height: WIDE }}>
        {good.map((e) => <Beat key={e} from={at} to={WHEEL.indexOf(e)} color={paper.good} />)}
        {bad.map((e) => <Beat key={e} from={WHEEL.indexOf(e)} to={at} color={paper.bad} />)}
        <Text pointerEvents="none" style={styles.rule}>Each one beats the next two, clockwise</Text>
        {WHEEL.map((e, i) => {
          const { x, y } = spotAt(i);
          return (
            <Press key={e} onPress={() => setOn(e)} style={[styles.spot, { left: x - SPOT / 2, top: y - SPOT / 2 }, good.includes(e) && { borderColor: paper.good }, bad.includes(e) && { borderColor: paper.bad }, e === on && styles.spotOn]} accessibilityRole="button" accessibilityLabel={`${upper(e)}: beats ${beats(e).join(' and ')}, beaten by ${beatenBy(e).join(' and ')}`} accessibilityState={{ selected: e === on }}>
              <Icon name={ELEMENT_ICON[e]} size={36} />
            </Press>
          );
        })}
        <View style={[styles.turn, { left: 0 }]}><TurnMark of="l2" /></View>
        <View style={[styles.turn, { right: 0 }]}><TurnMark of="r2" /></View>
      </View>
      <Scroll style={{ flex: 1 }} contentContainerStyle={{ gap: 5, paddingBottom: 8 }}>
        <Text style={[styles.head, { color: paper.good }]}>{upper(on)} is strong against (×{STRONG} damage):</Text>
        <Line of={good[0]} why={WHY[on][0]} />
        <Line of={good[1]} why={WHY[on][1]} />
        <Text style={[styles.head, { color: paper.bad }]}>{upper(on)} is weak against (×{WEAK} damage):</Text>
        <Line of={bad[0]} why={WHY[bad[0]][0]} />
        <Line of={bad[1]} why={WHY[bad[1]][1]} />
        <Text style={[styles.head, { color: paper.gold }]}>Your form: {form.name}{form.element ? `, ${form.element}` : ''}</Text>
        <Text style={styles.text}>{formNote(form.element)}</Text>
      </Scroll>
    </View>
  );
}

const styles = StyleSheet.create({
  weak: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  weakText: { color: '#ffe9a8', fontFamily: fonts.heavy },
  foes: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 3, marginVertical: 3 },
  foe: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  foeName: { ...type.small, fontFamily: fonts.heavy, color: paper.text, fontSize: 12 },
  chart: { flex: 1, flexDirection: 'row', gap: 12, padding: 8, paddingBottom: 0 },
  line: { position: 'absolute', height: 4, borderRadius: 2 },
  tip: { position: 'absolute', width: 0, height: 0, borderTopWidth: 7, borderBottomWidth: 7, borderLeftWidth: 11, borderTopColor: 'transparent', borderBottomColor: 'transparent' },
  rule: { ...type.small, position: 'absolute', left: WIDE / 2 - 45, top: WIDE / 2 - 22, width: 90, color: paper.soft, textAlign: 'center' },
  spot: { position: 'absolute', width: SPOT, height: SPOT, borderRadius: SPOT / 2, borderWidth: 3, borderColor: paper.edge, backgroundColor: paper.card, alignItems: 'center', justifyContent: 'center' },
  spotOn: { borderColor: INK, backgroundColor: '#ffd046' },
  turn: { position: 'absolute', top: 0 },
  head: { ...type.name, fontSize: 13, lineHeight: 17, marginTop: 3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  text: { ...type.small, flex: 1, fontSize: 12, color: paper.text },
});
