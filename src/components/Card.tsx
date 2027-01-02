/* A weapon, a form, a pet or a spell, as a card, the same wherever it's shown. What it's made of is behind it (its element's
   own colours, with its mark on the corner), and how rare it is goes round it: a plain iron frame up to a gold one that
   catches the light, with its stars along the bottom. */
import React, { useEffect } from 'react';
import { Animated, Easing, Image, Platform, StyleSheet, Text, View } from 'react-native';
import type { Rarity } from '../engine/rarity';
import type { Element } from '../engine/types';
import { Glow } from '../ui/Glow';
import { Icon, usePicture } from '../ui/Icon';
import { ELEMENT_ICON } from '../ui/icons';
import { fonts, grad, INK } from '../ui/theme';

/** Behind it, by what it's made of: lit from above. */
const BACK: Record<Element, [string, string, string]> = {
  fire: ['#e8622a', '#ffb765', '#a82a0c'],
  frost: ['#4ba3dc', '#c2f1ff', '#226bb0'],
  storm: ['#7a4be0', '#c9aaff', '#3f1ba0'],
  earth: ['#a06a34', '#e3b87c', '#5c3412'],
  wind: ['#2fb088', '#b4f7d8', '#0e7359'],
  shadow: ['#54298a', '#9a5fd0', '#220b3e'],
  light: ['#f4d98c', '#fffdee', '#dba93c'],
  arcane: ['#3f48cf', '#a3adff', '#181a80'],
};
const PLAIN: [string, string, string] = ['#7f8bad', '#c6cee4', '#414b6e'];
/** ...and round it, by its stars: iron, green, blue, violet, gold, and whatever a Mythic one's made of. */
const FRAME: [string, string, string][] = [
  ['#8d8a98', '#d5d3dd', '#55525f'],
  ['#3fae5c', '#b2f5bf', '#1a6a34'],
  ['#2f8fe6', '#b0dcff', '#12509a'],
  ['#a04be8', '#e6c2ff', '#5a1a9c'],
  ['#ffb81f', '#fff3a8', '#b05c06'],
  ['#ff4f86', '#ffe08a', '#7a2cff'],
];
/** (Nobody's pet is any rarer than anybody else's: bronze.) */
const BRONZE: [string, string, string] = ['#b8803a', '#f2d49a', '#6b3d12'];
const shiny = (stars: number) => stars >= 5;
const gradient = ([flat, top, low]: [string, string, string]) => grad(flat, top, `${flat} 48%`, low);

// (One light goes across all of them together, however many there are.)
const sweep = new Animated.Value(0);
let watching = 0;
let going: Animated.CompositeAnimation | null = null;
function useSweep(on: boolean) {
  useEffect(() => {
    if (!on) return;
    if (!watching++) {
      sweep.setValue(0);
      going = Animated.loop(Animated.timing(sweep, { toValue: 1, duration: 3800, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' }));
      going.start();
    }
    return () => {
      if (!--watching) going?.stop();
    };
  }, [on]);
}

/** `art` is the name of its picture. (A spell's is a round badge: `badge` has the middle of it fill the card.) */
export function Card({ art, size, element, rarity, badge, marked = !badge, on, picked, crown, enchanted = 0, age, glow }: {
  art: string;
  size: number;
  element?: Element;
  rarity?: Rarity;
  badge?: boolean;
  /** Its element's mark is on the corner (a spell's own badge is all that already). */
  marked?: boolean;
  /** In use. */
  on?: boolean;
  picked?: boolean;
  /** Kingforged. */
  crown?: boolean;
  /** How many times it's been enchanted. */
  enchanted?: number;
  /** How grown a pet is, of three. */
  age?: number;
  /** It's the one you're being asked to touch. */
  glow?: boolean;
}) {
  const stars = rarity?.stars ?? 0;
  useSweep(shiny(stars));
  const rim = Math.max(3, Math.round(size * 0.062));
  const round = Math.round(size * 0.2);
  const inside = size - 2 * (rim + 1.5);
  const mark = Math.round(size * 0.34);
  const strip = (stars || age) && size >= 44 ? Math.round(size * 0.19) : 0;
  const source = usePicture(art);
  // (Whoever it is stands with their head just over the top of the frame.)
  const tall = badge ? inside * 1.43 : size - rim - strip * 0.55;
  return (
    <View style={{ width: size, height: size, transform: [{ scale: picked ? 1.05 : 1 }] }}>
      {picked && <View style={[styles.ring, { borderRadius: round + 4 }]} />}
      {glow && <Glow round={round} />}
      <View style={[styles.frame, { borderRadius: round, padding: rim }, gradient(stars ? FRAME[stars - 1] : BRONZE)]}>
        <View style={[styles.back, { borderRadius: round - rim + 1 }, gradient(element ? BACK[element] : PLAIN)]}>
          {badge && source ? <Image source={source} style={{ position: 'absolute', width: tall, height: tall, left: (inside - tall) / 2, top: (inside - tall) / 2 - strip * 0.3 }} /> : <View style={styles.floor} />}
        </View>
      </View>
      {!badge && (source ? <Image source={source} style={{ position: 'absolute', width: tall, height: tall, left: (size - tall) / 2, bottom: rim + 1.5 + strip * 0.55 }} /> : <Icon name={art} size={tall} />)}
      {shiny(stars) && (
        <View pointerEvents="none" style={[styles.sheen, { borderRadius: round }]}>
          <Animated.View style={[styles.beam, { height: size * 1.8, top: -size * 0.4, width: size * 0.26, transform: [{ translateX: sweep.interpolate({ inputRange: [0, 0.32, 1], outputRange: [-size * 0.6, size * 1.4, size * 1.4] }) }, { rotate: '24deg' }] }]} />
        </View>
      )}
      {strip > 0 && (
        <View pointerEvents="none" style={[styles.strip, { height: strip, left: rim + 1.5, right: rim + 1.5, bottom: rim + 1.5, borderBottomLeftRadius: round - rim, borderBottomRightRadius: round - rim }]}>
          <Text allowFontScaling={false} style={{ color: rarity?.color ?? '#ffe08a', fontSize: strip * (stars > 5 ? 0.64 : 0.76), lineHeight: strip, letterSpacing: 0.4 }}>{age ? '●'.repeat(age) + '○'.repeat(3 - age) : '★'.repeat(stars)}</Text>
        </View>
      )}
      {enchanted > 0 && <Text allowFontScaling={false} style={[styles.enchanted, { right: rim + 2, bottom: rim + strip + 1, fontSize: size * 0.17, lineHeight: size * 0.2 }]}>{'✦'.repeat(enchanted)}</Text>}
      {element && marked && <View style={{ position: 'absolute', left: -3, top: -3 }}><Icon name={ELEMENT_ICON[element]} size={mark} /></View>}
      {crown && <View style={{ position: 'absolute', right: on ? mark * 0.6 : -3, top: -4 }}><Icon name="kingsmark" size={mark} /></View>}
      {on && (
        <View style={[styles.on, { width: mark, height: mark, borderRadius: mark / 2 }]}>
          <Text allowFontScaling={false} style={{ color: '#ffffff', fontFamily: fonts.heavy, fontSize: mark * 0.62, lineHeight: mark * 0.86 }}>✓</Text>
        </View>
      )}
    </View>
  );
}

/** One that isn't theirs yet: there's one more to be had, and that's all it says. */
export const Blank = ({ size, picked }: { size: number; picked?: boolean }) => {
  const round = Math.round(size * 0.2);
  return (
    <View style={{ width: size, height: size }}>
      {picked && <View style={[styles.ring, { borderRadius: round + 4 }]} />}
      <View style={[styles.blank, { borderRadius: round }]}>
        <Text allowFontScaling={false} style={{ fontFamily: fonts.title, fontSize: size * 0.5, lineHeight: size * 0.62, color: '#8d714a' }}>?</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  ring: { position: 'absolute', left: -4, top: -4, right: -4, bottom: -4, backgroundColor: '#fff3b0', borderWidth: 2, borderColor: INK },
  frame: { flex: 1, borderWidth: 1.5, borderColor: INK },
  back: { flex: 1, overflow: 'hidden' },
  floor: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '34%', ...grad('transparent', 'rgba(20,8,30,0)', 'rgba(20,8,30,0.42)') },
  sheen: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  beam: { position: 'absolute', left: 0, backgroundColor: 'rgba(255,255,255,0.34)' },
  strip: { position: 'absolute', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(22,10,34,0.84)' },
  enchanted: { position: 'absolute', color: '#fff2b0', textShadowColor: '#3a1c00', textShadowRadius: 3 },
  on: { position: 'absolute', right: -3, top: -3, alignItems: 'center', justifyContent: 'center', backgroundColor: '#23a94a', borderWidth: 2, borderColor: INK },
  blank: { flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#c2a06a', borderStyle: 'dashed', backgroundColor: 'rgba(120,90,50,0.13)' },
});
