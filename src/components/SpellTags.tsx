/* Which spell is which, by the buttons. The names (with how rare each is, and what it'd do) come up under the three on the
   buttons for a moment whenever you'd want them: as a fight starts, when the wheel turns, and while your thumb's sliding off
   the staff to pick one. Then they're gone. Hold a spell down and there's a card with the rest of it. */
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';
import type { Fit } from '../engine/affinity';
import type { SpellTag } from '../engine/rarity';
import { Icon } from '../ui/Icon';

const NATIVE = Platform.OS !== 'web';
/** How long the names stay once there's no more reason to show them (ms). */
const LINGER = 2600;
const WIDE = 124;

export const Stars = ({ of, size = 8 }: { of: SpellTag['rarity']; size?: number }) => <Text style={{ color: of.color, fontSize: size, letterSpacing: 0.5 }}>{'★'.repeat(of.stars)}</Text>;

/** Strong against them, or weak: an arrow up or down at the shoulder of its button, centered on (x, y). */
export const FitMark = ({ fit, x, y }: { fit: Fit; x: number; y: number }) => (
  <View pointerEvents="none" style={[styles.fit, { left: x - 10, top: y - 10 }, fit < 0 && styles.fitWeak]} accessibilityLabel={fit > 0 ? 'Strong against them' : 'Weak against them'}>
    <View style={[styles.arrow, fit < 0 && styles.arrowDown]} />
  </View>
);

/** `turned` changes with whatever's on the buttons; `held` keeps them up. */
export function SpellNames({ tags, at, turned, held }: { tags: (SpellTag | null)[]; at: ({ x: number; y: number; r: number } | undefined)[]; turned: string; held: boolean }) {
  const [k] = useState(() => new Animated.Value(0));
  const first = useRef(true);
  useEffect(() => {
    const up = Animated.timing(k, { toValue: 1, duration: 110, useNativeDriver: NATIVE });
    const go = held ? up : Animated.sequence([up, Animated.delay(first.current ? LINGER * 2 : LINGER), Animated.timing(k, { toValue: 0, duration: 450, useNativeDriver: NATIVE })]);
    first.current = false;
    go.start();
    return () => go.stop();
  }, [k, turned, held]);
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: k }]}>
      {tags.map((t, i) => {
        const b = at[i];
        return t && b ? (
          <View key={i} style={[styles.tag, { left: b.x - WIDE / 2, top: b.y + b.r - 13 }]}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.name}>{t.name}</Text>
            <Text numberOfLines={1} style={styles.amount}><Stars of={t.rarity} /> {t.amount}</Text>
          </View>
        ) : null;
      })}
    </Animated.View>
  );
}

/** The card for a spell that's being held down. */
export function SpellCard({ tag, right, bottom }: { tag: SpellTag; right: number; bottom: number }) {
  return (
    <View pointerEvents="none" style={[styles.card, { right, bottom, borderColor: tag.rarity.color }]} accessibilityLabel={`${tag.name}, ${tag.rarity.name}, ${tag.amount} ${tag.of}`}>
      <View style={styles.top}>
        <Icon name={tag.id} size={38} />
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={styles.cardName}>{tag.name}</Text>
          <Text style={[styles.rarity, { color: tag.rarity.color }]}><Stars of={tag.rarity} size={10} /> {tag.rarity.name}</Text>
        </View>
      </View>
      <Text style={styles.big}>{tag.amount} <Text style={styles.of}>{tag.of}</Text></Text>
      <Text style={styles.small}>{[tag.reach, tag.cost].filter(Boolean).join(' · ')}</Text>
      <Text style={styles.hint}>Let go to put it back. Tap it to cast.</Text>
    </View>
  );
}

const shade = { textShadowColor: '#000', textShadowRadius: 4, textShadowOffset: { width: 0, height: 1 } };
const styles = StyleSheet.create({
  fit: { position: 'absolute', width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#0b0820', backgroundColor: '#ffd42e', alignItems: 'center', justifyContent: 'center' },
  fitWeak: { backgroundColor: '#8d8ca3' },
  arrow: { width: 0, height: 0, borderLeftWidth: 5, borderRightWidth: 5, borderBottomWidth: 8, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: '#2a1500' },
  arrowDown: { transform: [{ rotate: '180deg' }], borderBottomColor: '#17152c' },
  tag: { position: 'absolute', width: WIDE, alignItems: 'center' },
  name: { color: '#fff', fontSize: 11, fontWeight: '900', paddingHorizontal: 2, ...shade, textShadowRadius: 5 },
  amount: { color: '#ffe9a8', fontSize: 10, fontWeight: '900', backgroundColor: 'rgba(14,11,36,0.82)', borderRadius: 6, overflow: 'hidden', paddingHorizontal: 5, paddingVertical: 1 },
  card: { position: 'absolute', width: 232, gap: 3, padding: 10, borderRadius: 14, borderWidth: 2, backgroundColor: 'rgba(20,15,50,0.94)' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardName: { color: '#fff', fontSize: 16, fontWeight: '900' },
  rarity: { fontSize: 11.5, fontWeight: '900' },
  big: { color: '#ffe9a8', fontSize: 20, fontWeight: '900' },
  of: { color: '#cfcaf0', fontSize: 12, fontWeight: '700' },
  small: { color: '#cfcaf0', fontSize: 11.5 },
  hint: { color: '#9a94c8', fontSize: 10.5 },
});
