// Catch errors from here on and show them instead of crashing (must come first).
import '../installErrors';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { dismissProblem, useProblem } from '../errors';
import { GameProvider } from '../store/GameProvider';
import { colors } from '../ui/theme';
import { applyUpdate, useUpdateReady } from '../updates';

function ProblemBanner() {
  const p = useProblem();
  if (!p) return null;
  return (
    <Pressable style={[styles.banner, { backgroundColor: colors.danger }]} onPress={dismissProblem}>
      <Text style={styles.bannerText} numberOfLines={3}>
        Something went wrong: {p.message} (tap to dismiss)
      </Text>
    </Pressable>
  );
}

function UpdateBanner() {
  const ready = useUpdateReady();
  if (!ready) return null;
  return (
    <Pressable style={[styles.banner, { backgroundColor: colors.surfaceAlt }]} onPress={() => void applyUpdate()}>
      <Text style={styles.bannerText}>An update is ready. Tap to restart.</Text>
    </Pressable>
  );
}

export default function RootLayout() {
  return (
    <GameProvider>
      <View style={styles.root}>
        <StatusBar hidden />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'fade' }} />
        <UpdateBanner />
        <ProblemBanner />
      </View>
    </GameProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  banner: { position: 'absolute', left: 60, right: 60, bottom: 12, padding: 10, borderRadius: 10 },
  bannerText: { color: '#fff', fontSize: 13, textAlign: 'center' },
});
