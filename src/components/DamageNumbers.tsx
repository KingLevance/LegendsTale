/* Damage numbers: what you hit for pops up over the foe and floats away (coloured by the spell's element, bigger the
   harder the hit, with a burst for a finishing blow; big and gold where the element's strong against them, small and gray
   where it's weak: see engine/affinity.ts); what you take pops up red over you. Drawn on top of the world,
   never taking touches. The numbers come from the runtime (see WorldRuntime.takePops), asked for twenty times a second;
   each then rises and fades on its own. */
import React, { memo, useCallback, useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { thump } from '../ui/haptics';
import { fonts } from '../ui/theme';
import type { ScreenPop, WorldRuntime } from '../world/runtime';

const ELEMENT: Record<string, string> = { fire: '#ffb347', frost: '#9be8ff', storm: '#fff06b', arcane: '#dcb8ff', light: '#fff4c2', earth: '#e8b765', wind: '#8ff5cc', shadow: '#d884ff' };
const STRONG = '#ffd42e';
const WEAK = '#b3b2c4';
/** At most this many on screen at once (a special move can land dozens of hits a second). */
const MOST = 12;
const LIFE = 900;

interface Shown extends ScreenPop {
  id: number;
  dx: number;
}

let next = 1;
let buzzed = 0;

export function DamageNumbers({ runtime }: { runtime: WorldRuntime }) {
  const [shown, setShown] = useState<Shown[]>([]);
  useEffect(() => {
    const t = setInterval(() => {
      const fresh = runtime.takePops();
      // (During a special move too: each foe's blows add up to one number, so a flurry shows as one per foe.)
      if (!fresh.length) return;
      // Felt in the hand as well: a knock for a blow landed, a harder one for a kill (no oftener than ten a second).
      const now = Date.now();
      if (now - buzzed > 100) {
        const kill = fresh.some((p) => p.kind === 'kill');
        if (kill || fresh.some((p) => p.kind === 'dealt')) {
          buzzed = now;
          thump(kill);
        }
      }
      setShown((list) => {
        const more = fresh.map((p) => ({ ...p, id: next++, dx: p.beside ? (Math.random() < 0.5 ? -1 : 1) * (58 + Math.random() * 18) : (Math.random() - 0.5) * 36 }));
        const all = [...list, ...more];
        return all.length > MOST ? all.slice(all.length - MOST) : all;
      });
    }, 50);
    return () => clearInterval(t);
  }, [runtime]);
  const done = useCallback((id: number) => setShown((list) => list.filter((p) => p.id !== id)), []);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {shown.map((p) => (
        <PopText key={p.id} pop={p} onDone={done} />
      ))}
    </View>
  );
}

// (Each number is left alone once it's up: re-rendered with every new arrival, all of them rebuilt their animations on
// the phone's screen thread each time one more appeared.)
const PopText = memo(function PopText({ pop, onDone }: { pop: Shown; onDone: (id: number) => void }) {
  const { width, height } = useWindowDimensions();
  const [k] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(k, { toValue: 1, duration: pop.kind === 'kill' ? LIFE + 200 : LIFE, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(() => onDone(pop.id));
  }, [k, pop.id, pop.kind, onDone]);
  const taken = pop.kind === 'taken';
  const soak = pop.kind === 'soak';
  const kill = pop.kind === 'kill';
  // Bigger the harder the hit: about 20 points for a scratch, up to 40 for a meteor.
  const word = pop.kind === 'word';
  const { fit = 0 } = pop;
  const size = (fit > 0 ? 1.22 : fit < 0 ? 0.8 : 1) * (word ? 27 : taken ? 26 : soak ? 20 : Math.min(46, 22 + Math.log10(Math.max(1, pop.amount)) * 8) + (kill ? 8 : 0));
  const color = taken ? '#ff4b4b' : soak ? '#8fd0ff' : fit > 0 ? STRONG : fit < 0 ? WEAK : kill ? '#ffffff' : ELEMENT[pop.element] ?? '#ffffff';
  const text = word ? pop.word ?? '' : taken ? `-${pop.amount}` : soak ? `(${pop.amount})` : `${pop.amount}`;
  const says = pop.say ? (fit > 0 ? 'Strong!' : 'Weak') : '';
  const rise = word ? -84 : taken ? -60 : -52;
  return (
    <Animated.Text
      style={[
        styles.n,
        {
          left: pop.x * width - (word ? 110 : 60) + (word ? 0 : pop.dx),
          width: word ? 220 : 120,
          letterSpacing: word ? 1.5 : 0,
          fontFamily: word ? fonts.slant : fonts.title,
          top: pop.y * height - size - (says ? 19 : 0),
          fontSize: size,
          color,
          textShadowColor: fit > 0 ? '#d42a00' : kill && !fit ? '#ff7a1a' : 'rgba(0,0,0,0.85)',
          opacity: k.interpolate({ inputRange: [0, 0.75, 1], outputRange: [1, 1, 0] }),
          transform: [
            { translateY: k.interpolate({ inputRange: [0, 1], outputRange: [0, rise] }) },
            { translateX: k.interpolate({ inputRange: [0, 1], outputRange: [0, pop.dx * 0.6] }) },
            // A pop: in big, settle, then shrink a little as it fades.
            { scale: k.interpolate({ inputRange: [0, 0.1, 0.25, 1], outputRange: [0.4, kill ? 2.1 : 1.7, 1, 0.85] }) },
          ],
        },
      ]}
    >
      {says ? <Text style={styles.says}>{says}{'\n'}</Text> : null}
      {text}
    </Animated.Text>
  );
});

const styles = StyleSheet.create({
  n: { position: 'absolute', width: 120, textAlign: 'center', textShadowOffset: { width: 0, height: 1.5 }, textShadowRadius: 3 },
  says: { fontSize: 16, lineHeight: 19, letterSpacing: 0.5 },
});
