/* The eight elements and what beats what (see engine/affinity.ts), wherever they're shown: a small round mark for each, the
   line on the contract board that says what to pack, the table of what your form does about each, and the wheel itself. */
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { beatenBy, beats, borne, foesOf, formNote, inForm, STRONG, WEAK, WHEEL, WHY } from '../engine/affinity';
import { ELEMENT_COLOR, OUTFITS, STAFFS } from '../engine/content';
import type { ContractDef, Element, Loadout } from '../engine/types';
import { Icon } from '../ui/Icon';
import { ELEMENT_ICON } from '../ui/icons';
import { Press, Scroll, useTurn } from '../ui/Press';
import { Button, TurnMark } from '../ui/kit';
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

/** What a form does about each element: to what you do with it, and to what's done to you. What's good for you is a full
    chip, and what's bad an empty one, whatever colour they come out as. */
export function ElementTable({ form, essence, on, onPick }: { form?: Element; /** What they've got of each. */ essence?: Partial<Record<Element, number>>; on?: Element | null; onPick?: (e: Element) => void }) {
  const some = !!essence && Object.values(essence).some(Boolean);
  const cell = (k: number, good: boolean) => {
    const n = Math.round((k - 1) * 100);
    return (
      <View style={[styles.cell, n !== 0 && (good ? styles.cellGood : styles.cellBad)]}>
        <Text allowFontScaling={false} style={[styles.cellText, n !== 0 && { color: good ? '#ffffff' : paper.bad }]} numberOfLines={1}>{n ? `${n > 0 ? '+' : '−'}${Math.abs(n)}` : '·'}</Text>
      </View>
    );
  };
  return (
    <View style={styles.table}>
      <View style={styles.names}>
        <View style={{ height: 28 }} />
        <Text style={styles.cellName} numberOfLines={1}>You deal %</Text>
        <Text style={styles.cellName} numberOfLines={1}>You take %</Text>
        {some && <Text style={styles.cellName}>Essence</Text>}
      </View>
      {WHEEL.map((e) => {
        const [give, take] = [inForm(e, form), borne(e, form)];
        const say = `${upper(e)}: you deal ${Math.round(give * 100)}%, you take ${Math.round(take * 100)}%${some ? `, ${essence?.[e] ?? 0} essence` : ''}`;
        const inside = (
          <>
            <View style={{ height: 28, alignItems: 'center', justifyContent: 'center' }}><Icon name={ELEMENT_ICON[e]} size={26} /></View>
            {cell(give, give > 1)}
            {cell(take, take < 1)}
            {some && <View style={styles.cell}><Text allowFontScaling={false} style={styles.cellText}>{essence?.[e] ?? 0}</Text></View>}
          </>
        );
        return onPick ? (
          <Press key={e} onPress={() => onPick(e)} style={[styles.column, on === e && styles.columnOn]} accessibilityRole="button" accessibilityLabel={say} accessibilityState={{ selected: on === e }}>{inside}</Press>
        ) : (
          <View key={e} style={styles.column} accessible accessibilityLabel={say}>{inside}</View>
        );
      })}
    </View>
  );
}

const Marks = ({ of, says, good }: { of: Element[]; says: string; good: boolean }) => (
  <View style={styles.marks} accessible accessibilityLabel={`${says} with ${of.join(' and ')}`}>
    <View style={[styles.cell, { marginTop: 0, paddingHorizontal: 4 }, good ? styles.cellGood : styles.cellBad]}><Text style={[styles.cellText, { color: good ? '#ffffff' : paper.bad }]}>{says}</Text></View>
    {of.map((e) => <Icon key={e} name={ELEMENT_ICON[e]} size={20} />)}
  </View>
);
/** The same, by what's better and what's worse: for beside a form, in a list. */
export function FormMarks({ form }: { form: Element }) {
  const share = (k: number) => `${k > 1 ? '+' : '−'}${Math.round(Math.abs(k - 1) * 100)}%`;
  const [best, worst] = [beats(form), beatenBy(form)];
  return (
    <View style={{ gap: 3 }}>
      <Text style={styles.cellName}>You deal</Text>
      <View style={styles.both}>
        <Marks good of={[form]} says={share(inForm(form, form))} />
        <Marks good={false} of={worst} says={share(inForm(worst[0], form))} />
      </View>
      <Text style={styles.cellName}>You take</Text>
      <View style={styles.both}>
        <Marks good of={best} says={share(borne(best[0], form))} />
        <Marks good={false} of={worst} says={share(borne(worst[0], form))} />
      </View>
    </View>
  );
}

/** The wheel: touch one to see what it beats and what beats it. */
export function ElementChart({ loadout, at: first, onBack }: { loadout: Loadout; at?: Element | null; onBack?: () => void }) {
  const [on, setOn] = useState<Element>(first ?? STAFFS[loadout.staff].element);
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
        {onBack && <View style={styles.out}><Button back label="Back" size={34} onPress={onBack} /></View>}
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
  out: { position: 'absolute', left: 0, top: WIDE - 8 },
  table: { flexDirection: 'row' },
  names: { width: 70 },
  marks: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  both: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, rowGap: 3 },
  cellName: { fontFamily: fonts.heavy, fontSize: 12, lineHeight: 20, color: paper.soft, marginTop: 2 },
  column: { flex: 1, borderRadius: 8, paddingHorizontal: 1 },
  columnOn: { backgroundColor: '#ffe08a' },
  cell: { height: 20, marginTop: 2, borderRadius: 6, borderWidth: 1.5, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  cellGood: { backgroundColor: paper.good, borderColor: paper.good },
  cellBad: { backgroundColor: paper.card, borderColor: paper.bad },
  cellText: { fontFamily: fonts.heavy, fontSize: 12, lineHeight: 16, color: paper.text },
  head: { ...type.name, fontSize: 13, lineHeight: 17, marginTop: 3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  text: { ...type.small, flex: 1, fontSize: 12, color: paper.text },
});
