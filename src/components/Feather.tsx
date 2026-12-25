/* Scribe Pell and the feather: what Pell has to say, with the map out on the table and the lines being drawn on it. */
import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { SPELLS } from '../engine/content';
import { type Drawn, MAP_WIDE, OWN, PALACE, PELL_GOLD, pellSays, pellScroll, PLACES, type Telling } from '../engine/feather';
import { MAGIC } from '../engine/schools';
import type { Hero } from '../engine/types';
import { Press as Pressable } from '../ui/Press';
import { colors, radius, spacing } from '../ui/theme';

const TALL = 172;
const WIDE = Math.round(TALL * MAP_WIDE);
const LANDS = [
  { name: 'FROSTMARK CLANS', x: 0.44, y: 0.05, color: '#3f7f9c' },
  { name: 'DRAKMOOR', x: 0.14, y: 0.5, color: '#a5472c' },
  { name: 'VERDANE LEAGUE', x: 0.52, y: 0.72, color: '#4f7f3a' },
  { name: 'AURELIA', x: 0.85, y: 0.54, color: '#a07212' },
] as const;
const MAGACIA = { x: 0.52, y: 0.4 };
const at = (p: { x: number; y: number }, r: number) => ({ left: p.x * WIDE - r, top: p.y * TALL - r });

/** A line from a place to the palace and a little past it, drawn from its own end. */
function Line({ from, color, thick = 2.5 }: { from: { x: number; y: number }; color: string; thick?: number }) {
  const [k] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(k, { toValue: 1, duration: 650, useNativeDriver: true }).start();
  }, [k]);
  const dx = (PALACE.x - from.x) * WIDE;
  const dy = (PALACE.y - from.y) * TALL;
  const full = Math.hypot(dx, dy) + 12;
  const turn = `${Math.atan2(dy, dx)}rad`;
  // (Turned about its middle, so it's set down with its middle where it ought to be.)
  const [mx, my] = [from.x * WIDE + (dx / Math.hypot(dx, dy)) * (full / 2), from.y * TALL + (dy / Math.hypot(dx, dy)) * (full / 2)];
  return (
    <View style={{ position: 'absolute', left: mx - full / 2, top: my - thick / 2, width: full, height: thick, overflow: 'hidden', transform: [{ rotate: turn }] }}>
      <Animated.View style={{ width: full, height: thick, backgroundColor: color, transform: [{ translateX: k.interpolate({ inputRange: [0, 1], outputRange: [-full, 0] }) }] }} />
    </View>
  );
}

function Chart({ page, hung }: { page: Drawn; hung: string[] }) {
  const lines = hung.slice(0, page.lines ?? 0);
  return (
    <View style={styles.map}>
      {LANDS.map((l) => (
        <Text key={l.name} style={[styles.land, { color: l.color, left: l.x * WIDE - 60, top: l.y * TALL - 7 }]}>
          {l.name}
        </Text>
      ))}
      <View style={[styles.dot, at(MAGACIA, 4), { backgroundColor: '#6b4fa0' }]} />
      <Text style={[styles.place, { left: MAGACIA.x * WIDE - 50, top: MAGACIA.y * TALL + 4, color: '#5a3f8c' }]}>Magacia</Text>
      {lines.map((id) => (
        <React.Fragment key={id}>
          <Line from={PLACES[id]} color="#c0392b" />
          <View style={[styles.dot, at(PLACES[id], 4), { backgroundColor: '#c0392b' }]} />
          <Text style={[styles.place, { left: PLACES[id].x * WIDE - 50, top: PLACES[id].y * TALL + (PLACES[id].y > 0.85 ? -18 : 4) }]}>{PLACES[id].name.replace(/^the /, '').replace(/^./, (c) => c.toUpperCase())}</Text>
        </React.Fragment>
      ))}
      {page.own && OWN.map((p) => (
        <React.Fragment key={p.x}>
          <Line from={p} color="#2f6fb0" thick={2} />
          <View style={[styles.dot, at(p, 3), { width: 6, height: 6, backgroundColor: '#2f6fb0' }]} />
        </React.Fragment>
      ))}
      {page.cross && <View style={[styles.ring, at(PALACE, 11)]} />}
      {page.own && <Text style={[styles.place, { left: PALACE.x * WIDE - 104, top: PALACE.y * TALL - 7, color: '#8c1f12', fontWeight: '900', textAlign: 'right', width: 88 }]}>The palace</Text>}
    </View>
  );
}

export function PellPanel({ hero, telling, onDone }: { hero: Hero; telling: Telling; onDone: () => void }) {
  // (As it was when you came in: saying it changes what's to be said.)
  const pages = useRef(pellSays(hero, telling)).current;
  const hung = useRef(hero.story?.feather?.hung ?? []).current;
  const [i, setI] = useState(0);
  const page = pages[i];
  const last = i === pages.length - 1;
  const scroll = telling === 'cross' && last ? pellScroll(hero) : null;
  return (
    <Pressable onPress={() => (last ? onDone() : setI(i + 1))} style={styles.scrim} accessibilityRole="button" accessibilityLabel={`${MAGIC.arcane.teacher}: ${page.text} Tap to go on`} {...{ dataSet: { panel: '1' } }}>
      {page.lines !== undefined && <Chart page={page} hung={hung} />}
      <View style={styles.talk}>
        <Text style={styles.who}>{MAGIC.arcane.teacher}</Text>
        <Text style={styles.text}>{page.text}</Text>
        {telling === 'cross' && last && <Text style={styles.gift}>{scroll ? `A scroll: you’ve learned ${SPELLS[scroll].name}.` : `${PELL_GOLD} gold.`}</Text>}
        {telling === 'ask' && last && <Text style={styles.gift}>You’ve got Pell’s feather. It’ll be marked, on contracts you share with Perrin.</Text>}
        <Text style={styles.more}>Tap to go on</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scrim: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end', alignItems: 'center', gap: 8, paddingBottom: 18, backgroundColor: 'rgba(8,6,24,0.28)' },
  map: { width: WIDE, height: TALL, backgroundColor: '#efe3c4', borderColor: '#a8842f', borderWidth: 2, borderRadius: radius.md, overflow: 'hidden' },
  land: { position: 'absolute', width: 120, textAlign: 'center', fontSize: 9, fontWeight: '900', letterSpacing: 1.4, opacity: 0.75 },
  place: { position: 'absolute', width: 100, textAlign: 'center', fontSize: 9.5, fontWeight: '800', color: '#5b2a1a' },
  dot: { position: 'absolute', width: 8, height: 8, borderRadius: 4 },
  ring: { position: 'absolute', width: 22, height: 22, borderRadius: 11, borderWidth: 3, borderColor: '#8c1f12' },
  talk: { width: '100%', maxWidth: 520, backgroundColor: colors.surface, borderColor: '#b79cff', borderWidth: 2, borderRadius: radius.lg, paddingHorizontal: spacing.xl, paddingVertical: 10, gap: 3 },
  who: { color: '#b79cff', fontSize: 14, fontWeight: '900' },
  text: { color: colors.text, fontSize: 15, lineHeight: 20, fontWeight: '600' },
  gift: { color: colors.trim, fontSize: 13, fontWeight: '800' },
  more: { color: colors.muted, fontSize: 11, textAlign: 'right' },
});
