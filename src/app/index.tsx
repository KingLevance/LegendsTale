/* Title screen: continue your adventure, or name a new hero and pick a class. */
import { router } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CLASSES } from '../engine/content';
import type { ClassId } from '../engine/types';
import { useGame } from '../store/GameProvider';
import { colors, radius, spacing } from '../ui/theme';

export default function TitleScreen() {
  const { state, loading, startNewGame, abandonGame } = useGame();
  const [name, setName] = useState('');
  const [classId, setClassId] = useState<ClassId>('warrior');
  const insets = useSafeAreaInsets();

  if (loading) {
    return (
      <View style={[styles.bg, styles.center]}>
        <ActivityIndicator color={colors.trim} />
      </View>
    );
  }

  const begin = () => {
    startNewGame(name, classId);
    router.push('/play');
  };

  return (
    <ScrollView style={styles.bg} contentContainerStyle={[styles.scroll, { paddingTop: insets.top + spacing.xl, paddingLeft: insets.left + spacing.xl, paddingRight: insets.right + spacing.xl }]}>
      <Text style={styles.title}>LEGENDSTALE</Text>
      <Text style={styles.tagline}>Every legend starts somewhere.</Text>

      {state && (
        <View style={styles.card}>
          <Text style={styles.heading}>
            Continue as {state.hero.name}, level {state.hero.level} {CLASSES[state.hero.classId].name}
          </Text>
          <View style={styles.row}>
            <Pressable style={[styles.button, styles.primary]} onPress={() => router.push('/play')}>
              <Text style={styles.buttonText}>Continue</Text>
            </Pressable>
            <Pressable style={styles.button} onPress={abandonGame}>
              <Text style={styles.buttonText}>Abandon save</Text>
            </Pressable>
          </View>
        </View>
      )}

      {!state && (
        <View style={styles.card}>
          <Text style={styles.heading}>A new legend</Text>
          <TextInput value={name} onChangeText={setName} placeholder="Your hero's name" placeholderTextColor={colors.muted} style={styles.input} maxLength={20} />
          <View style={styles.row}>
            {Object.values(CLASSES).map((c) => (
              <Pressable key={c.id} onPress={() => setClassId(c.id)} style={[styles.choice, classId === c.id && styles.choiceActive]}>
                <Text style={styles.choiceName}>{c.name}</Text>
                <Text style={styles.choiceText}>{c.description}</Text>
                <Text style={styles.choiceStats}>
                  HP {c.base.maxHp} · ATK {c.base.atk} · DEF {c.base.def}
                </Text>
              </Pressable>
            ))}
          </View>
          <Pressable style={[styles.button, styles.primary, { alignSelf: 'center' }]} onPress={begin}>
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
  tagline: { color: colors.muted, marginBottom: spacing.lg },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md, width: '100%', maxWidth: 760 },
  heading: { color: colors.text, fontSize: 16, fontWeight: '700' },
  row: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  input: { backgroundColor: colors.surfaceAlt, color: colors.text, borderRadius: radius.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, fontSize: 15 },
  choice: { flex: 1, minWidth: 180, backgroundColor: colors.surfaceAlt, borderColor: colors.border, borderWidth: 1, borderRadius: radius.md, padding: spacing.md, gap: 4 },
  choiceActive: { borderColor: colors.trim },
  choiceName: { color: colors.text, fontWeight: '800', fontSize: 15 },
  choiceText: { color: colors.muted, fontSize: 12 },
  choiceStats: { color: colors.accent, fontSize: 11 },
  button: { backgroundColor: colors.surfaceAlt, borderRadius: radius.md, paddingHorizontal: spacing.xl, paddingVertical: spacing.md },
  primary: { backgroundColor: '#8a6a1f' },
  buttonText: { color: colors.text, fontWeight: '700' },
});
