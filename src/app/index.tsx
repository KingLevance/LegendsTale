/* Title screen: continue your career, or name a new mage and pick a school of magic. */
import { router } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RANKS, SCHOOLS, SPELLS } from '../engine/content';
import { rankOf } from '../engine/game';
import type { School } from '../engine/types';
import { useGame } from '../store/GameProvider';
import { SPELL_ICON } from '../ui/icons';
import { colors, radius, spacing } from '../ui/theme';

export default function TitleScreen() {
  const { state, loading, startNewGame, abandonGame } = useGame();
  const [name, setName] = useState('');
  const [school, setSchool] = useState<School>('fire');
  const insets = useSafeAreaInsets();

  if (loading) {
    return (
      <View style={[styles.bg, styles.center]}>
        <ActivityIndicator color={colors.trim} />
      </View>
    );
  }

  const begin = () => {
    startNewGame(name, school);
    router.push('/play');
  };

  return (
    <ScrollView style={styles.bg} contentContainerStyle={[styles.scroll, { paddingTop: insets.top + spacing.lg, paddingLeft: insets.left + spacing.xl, paddingRight: insets.right + spacing.xl }]}>
      <Text style={styles.title}>LEGENDSTALE</Text>
      <Text style={styles.tagline}>Mage for hire. Wars fought, fees negotiable.</Text>

      {state && (
        <View style={styles.card}>
          <Text style={styles.heading}>
            {state.hero.name}, {RANKS[rankOf(state.hero.renown)].name} of the {SCHOOLS[state.hero.school].name}
          </Text>
          <Text style={styles.choiceText}>
            Level {state.hero.level} · {state.hero.gold} gold · {state.hero.kills} foes felled
          </Text>
          <View style={styles.row}>
            <Pressable style={[styles.button, styles.primary]} onPress={() => router.push('/play')} accessibilityRole="button">
              <Text style={styles.buttonText}>Continue</Text>
            </Pressable>
            <Pressable style={styles.button} onPress={abandonGame} accessibilityRole="button">
              <Text style={styles.buttonText}>Retire this mage</Text>
            </Pressable>
          </View>
        </View>
      )}

      {!state && (
        <View style={styles.card}>
          <Text style={styles.heading}>A new mage arrives in Magacia</Text>
          <TextInput value={name} onChangeText={setName} placeholder="Your mage's name" placeholderTextColor={colors.muted} style={styles.input} maxLength={20} />
          <View style={styles.row}>
            {(Object.keys(SCHOOLS) as School[]).map((id) => {
              const s = SCHOOLS[id];
              return (
                <Pressable key={id} onPress={() => setSchool(id)} style={[styles.choice, school === id && { borderColor: s.color, backgroundColor: colors.border }]} accessibilityRole="button" accessibilityLabel={s.name}>
                  <Text style={[styles.choiceName, { color: s.color }]}>
                    {SPELL_ICON[s.spell]} {s.name}
                  </Text>
                  <Text style={styles.choiceText}>{s.description}</Text>
                  <Text style={styles.choiceStats}>{SPELLS[s.spell].description}</Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable style={[styles.button, styles.primary, { alignSelf: 'center' }]} onPress={begin} accessibilityRole="button">
            <Text style={styles.buttonText}>Begin</Text>
          </Pressable>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: colors.bg },
  center: { alignItems: 'center', justifyContent: 'center' },
  scroll: { paddingBottom: spacing.xl, alignItems: 'center' },
  title: { color: colors.trim, fontSize: 34, fontWeight: '900', letterSpacing: 6 },
  tagline: { color: colors.muted, marginBottom: spacing.md },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md, width: '100%', maxWidth: 780 },
  heading: { color: colors.text, fontSize: 16, fontWeight: '700' },
  row: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  input: { backgroundColor: colors.surfaceAlt, color: colors.text, borderRadius: radius.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, fontSize: 15 },
  choice: { flex: 1, minWidth: 180, backgroundColor: colors.surfaceAlt, borderColor: colors.border, borderWidth: 2, borderRadius: radius.md, padding: spacing.md, gap: 4 },
  choiceName: { fontWeight: '800', fontSize: 15 },
  choiceText: { color: colors.muted, fontSize: 12 },
  choiceStats: { color: colors.accent, fontSize: 11 },
  button: { backgroundColor: colors.surfaceAlt, borderRadius: radius.md, paddingHorizontal: spacing.xl, paddingVertical: spacing.md },
  primary: { backgroundColor: '#9a7420' },
  buttonText: { color: colors.text, fontWeight: '700' },
});
