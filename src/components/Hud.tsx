/* The heads-up display over the world: health, level and experience, gold, the day, and the latest news. */
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CLASSES } from '../engine/content';
import { heroStats, xpToNext } from '../engine/game';
import type { GameState } from '../engine/types';
import { colors, hud, radius, spacing } from '../ui/theme';

function Bar({ value, max, color }: { value: number; max: number; color: string }) {
  return (
    <View style={styles.bar}>
      <View style={[styles.fill, { width: `${Math.max(0, Math.min(1, value / max)) * 100}%`, backgroundColor: color }]} />
    </View>
  );
}

export function Hud({ state, onMenu }: { state: GameState; onMenu: () => void }) {
  const insets = useSafeAreaInsets();
  const { hero } = state;
  const stats = heroStats(hero);
  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { paddingTop: insets.top + spacing.sm, paddingLeft: insets.left + spacing.md, paddingRight: insets.right + spacing.md }]}>
      <View pointerEvents="box-none" style={styles.top}>
        <View style={styles.panel} pointerEvents="none">
          <Text style={styles.name}>
            {hero.name} · Lv {hero.level} {CLASSES[hero.classId].name}
          </Text>
          <Bar value={hero.hp} max={stats.maxHp} color={colors.hp} />
          <Text style={styles.small}>
            HP {hero.hp}/{stats.maxHp}
          </Text>
          <Bar value={hero.xp} max={xpToNext(hero.level)} color={colors.xp} />
          <Text style={styles.small}>
            Gold {hero.gold} · Kills {hero.kills} · Day {state.day}
          </Text>
        </View>
        <Pressable onPress={onMenu} style={styles.menu} accessibilityRole="button" accessibilityLabel="Menu">
          <Text style={styles.menuText}>☰</Text>
        </Pressable>
      </View>
      <Text style={styles.log} pointerEvents="none" numberOfLines={1}>
        {state.log[0]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  panel: { backgroundColor: hud.panel, borderColor: hud.rim, borderWidth: 1, borderRadius: radius.md, padding: spacing.sm, width: 230, gap: 3 },
  name: { color: colors.text, fontWeight: '800', fontSize: 13 },
  small: { color: colors.muted, fontSize: 11 },
  bar: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
  menu: { backgroundColor: hud.panel, borderColor: hud.rim, borderWidth: 1, borderRadius: radius.md, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  menuText: { color: colors.text, fontSize: 20 },
  log: { color: colors.text, fontSize: 13, marginTop: spacing.sm, alignSelf: 'center', ...hud.shadow },
});
