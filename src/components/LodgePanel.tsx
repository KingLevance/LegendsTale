/* Lantern House: being shown round it, writing a warning at your desk, and leaving it under Perrin's door. (The words are
   in engine/lodge.ts; the hall and the room behind them are in world/lodge.ts.) */
import { useEffect, useEffectEvent, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Press as Pressable } from '../ui/Press';
import { playSfx } from '../audio/sound';
import { knock, letter, tansySays, tour } from '../engine/lodge';
import { storyOf } from '../engine/story';
import type { TowerLine } from '../engine/tower';
import type { Action, Hero } from '../engine/types';
import { colors, radius, spacing } from '../ui/theme';
import { SPEAKER } from '../world/exam';
import { Btn } from './Panels';

type Seen = { n: number; who: string; view: TowerLine['view']; order?: TowerLine['order'] };
interface Props {
  at: 'tansy' | 'desk' | 'neighbor';
  hero: Hero;
  onView: (c: Seen | null) => void;
  dispatch: (a: Action) => void;
  onDone: () => void;
}

export function LodgePanel({ at, hero, onView, dispatch, onDone }: Props) {
  // (As it was when you sat down to it: what you do here changes it.)
  const [note] = useState(() => (at === 'tansy' ? null : letter(hero)));
  const [slipping] = useState(() => at === 'neighbor' && !!note && !!storyOf(hero).wrote);
  const [round] = useState(() => at === 'tansy' && !hero.housed);
  const [lines] = useState<TowerLine[]>(() =>
    at === 'desk'
      ? (note?.think ?? []).map((text) => ({ who: 'you', view: 'paper', text }))
      : at === 'tansy'
        ? round ? tour(hero) : [{ who: 'tansy', view: 'tansy', text: tansySays(hero) }]
        : [slipping ? { who: 'you', view: 'slip', order: 'door', text: note!.left } : { who: 'you', view: 'neighbor', text: knock(hero) }],
  );
  const [i, setI] = useState(0);
  const line: TowerLine | undefined = lines[i];
  const view = useEffectEvent(onView);
  useEffect(() => {
    const { who, view: seen, order } = lines[Math.min(i, lines.length - 1)] ?? { who: 'you', view: 'paper' };
    view({ n: i, who, view: seen, order });
    if (order === 'door') playSfx('page');
  }, [i, lines]);
  useEffect(() => () => view(null), []);
  const finish = () => {
    if (round) dispatch({ type: 'housed' });
    if (slipping) dispatch({ type: 'slip' });
    onDone();
  };
  if (!line)
    return note ? (
      <Writing
        lines={note.lines}
        onDone={() => {
          dispatch({ type: 'write' });
          onDone();
        }}
      />
    ) : null;
  return (
    <Pressable onPress={() => (i < lines.length - 1 || at === 'desk' ? setI(i + 1) : finish())} style={styles.under} accessibilityRole="button" accessibilityLabel={`${SPEAKER[line.who].name}: ${line.text} Tap to go on`} {...{ dataSet: { panel: '1' } }}>
      <View style={styles.talk}>
        <Text style={[styles.who, { color: SPEAKER[line.who].color }]}>{SPEAKER[line.who].name}</Text>
        <Text style={styles.text}>{line.text}</Text>
        <Text style={styles.more}>Tap to go on</Text>
      </View>
    </Pressable>
  );
}

/** The page, and you writing on it with the hand you don't use: a line each time you tap. */
function Writing({ lines, onDone }: { lines: string[]; onDone: () => void }) {
  const [begun, setBegun] = useState(0);
  const [n, setN] = useState(0);
  const long = begun ? lines[begun - 1].length : 0;
  const busy = n < long;
  useEffect(() => {
    if (!busy) return;
    const t = setTimeout(() => setN(n + 1), 55);
    return () => clearTimeout(t);
  }, [n, busy]);
  const done = begun === lines.length && !busy;
  const next = () => {
    if (busy) return setN(long);
    if (done) return;
    playSfx('page');
    setBegun(begun + 1);
    setN(0);
  };
  return (
    <Pressable onPress={next} style={styles.middle} accessibilityRole="button" accessibilityLabel={done ? lines.join(' ') : 'Tap to write'} {...{ dataSet: { panel: '1' } }}>
      <View style={styles.page}>
        {lines.map((line, k) => (
          <View key={line} style={styles.line}>
            {[...line].map((c, j) => (
              // (All over the place: it's the wrong hand.)
              <Text key={j} style={[styles.letter, { opacity: k < begun - 1 || (k === begun - 1 && j < n) ? 1 : 0, transform: [{ rotate: `${((j * 37 + k * 11) % 17) - 8}deg` }, { translateY: ((j * 23 + k * 7) % 7) - 3 }] }]}>
                {c === ' ' ? '\u00a0' : c}
              </Text>
            ))}
          </View>
        ))}
        <View style={styles.foot}>{done ? <Btn label="Fold it up" kind="primary" onPress={onDone} /> : <Text style={styles.write}>{busy ? ' ' : begun ? 'Tap to write the next line' : 'Tap to write'}</Text>}</View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  under: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 18 },
  middle: { ...StyleSheet.absoluteFill, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(8,6,24,0.35)', padding: 12 },
  talk: { width: '100%', maxWidth: 520, backgroundColor: colors.surface, borderColor: '#b79cff', borderWidth: 2, borderRadius: radius.lg, paddingHorizontal: spacing.xl, paddingVertical: spacing.md, gap: 4 },
  who: { fontSize: 13, fontWeight: '900', letterSpacing: 0.6 },
  text: { color: colors.text, fontSize: 16, fontWeight: '600', lineHeight: 22 },
  more: { color: colors.muted, fontSize: 11.5, textAlign: 'right' },
  page: { backgroundColor: '#f6ead0', borderRadius: 4, paddingVertical: 20, paddingHorizontal: 30, minWidth: 380, maxWidth: 620, borderWidth: 1, borderColor: '#cdb98e', transform: [{ rotate: '-1.2deg' }] },
  line: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginVertical: 3 },
  letter: { fontSize: 27, fontWeight: '700', color: '#2b2340' },
  foot: { alignItems: 'center', justifyContent: 'center', minHeight: 44, marginTop: 10 },
  write: { color: '#8a7650', fontSize: 14, fontWeight: '700' },
});
