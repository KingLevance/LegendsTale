// Catch errors from here on and show them instead of crashing (must come first).
import '../installErrors';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { dismissProblem, useProblem } from '../errors';
import { GameProvider } from '../store/GameProvider';
import { useBusy } from '../ui/busy';
import { colors } from '../ui/theme';
import { applyUpdate, useUpdateReady } from '../updates';

// On the web, a drag on the game must never scroll the page, pull to refresh, select text or bounce.
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent = 'html,body{overscroll-behavior:none;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;overflow:hidden}input{-webkit-user-select:text;user-select:text}';
  document.head.appendChild(style);
}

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
  // (Not in the middle of a fight: it'd be over at a tap.)
  const busy = useBusy();
  if (!ready || busy) return null;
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
        {/* No swipe-back: on a phone held sideways, a camera drag that starts near the left edge would otherwise be read as
            "go back" and pull the game off screen (and cancel the drag halfway). */}
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'fade', gestureEnabled: false, fullScreenGestureEnabled: false }}>
          {/* While playing, iOS hides the home bar so it doesn't sit over the controls. */}
          <Stack.Screen name="play" options={{ autoHideHomeIndicator: true }} />
        </Stack>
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
