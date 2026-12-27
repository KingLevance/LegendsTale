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
import { Enter, Sheet, Speech } from '../ui/kit';
import { fonts, paper } from '../ui/theme';
import { SPEAKER } from '../world/exam';
import { Btn } from './Panels';

type Seen = { n: number; who: string; view: TowerLine['view']; order?: TowerLine['order'] | 'write' };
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
        : [slipping ? { who: 'you', view: 'slip', order: 'door', text: note!.left } : { who: 'you', view: 'knock', text: knock(hero) }],
  );
  const [i, setI] = useState(0);
  const line: TowerLine | undefined = lines[i];
  const view = useEffectEvent(onView);
  useEffect(() => {
    const { who, view: seen, order } = lines[Math.min(i, lines.length - 1)] ?? { who: 'you', view: 'paper' };
    // (Thought about: now it's to be written. See `deedOf` in world/deeds.ts.)
    view({ n: i, who, view: seen, order: i >= lines.length ? 'write' : order });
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
  return <Speech dim="transparent" who={SPEAKER[line.who].name} color={SPEAKER[line.who].color} text={line.text} onPress={() => (i < lines.length - 1 || at === 'desk' ? setI(i + 1) : finish())} />;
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
    <Pressable onPress={next} ring={false} style={styles.middle} accessibilityRole="button" accessibilityLabel={done ? lines.join(' ') : 'Tap to write'} {...{ dataSet: { panel: '1' } }}>
      <Enter>
      <Sheet plain style={styles.page} inner={styles.pageIn}>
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
        <View style={styles.foot}>{done ? <Btn label="Fold it up" kind="primary" size={40} onPress={onDone} /> : <Text style={styles.write}>{busy ? ' ' : begun ? 'Tap to write the next line' : 'Tap to write'}</Text>}</View>
      </Sheet>
      </Enter>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  middle: { ...StyleSheet.absoluteFill, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(12,6,34,0.35)', padding: 12 },
  page: { minWidth: 380, maxWidth: 620, transform: [{ rotate: '-1.2deg' }] },
  pageIn: { paddingVertical: 20, paddingHorizontal: 30 },
  line: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginVertical: 3 },
  letter: { fontFamily: fonts.body, fontSize: 28, lineHeight: 36, color: '#2b2340' },
  foot: { alignItems: 'center', justifyContent: 'center', minHeight: 44, marginTop: 10 },
  write: { fontFamily: fonts.heavy, color: paper.soft, fontSize: 14 },
});
