// Catch errors from here on and show them instead of crashing (must come first).
import '../installErrors';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { dismissProblem, useProblem } from '../errors';
import { GameProvider } from '../store/GameProvider';
import { useBusy } from '../ui/busy';
import { FONTS } from '../ui/fonts';
import { colors, fonts, grad, INK } from '../ui/theme';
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
    <Pressable style={[styles.banner, grad('#d8303a', '#ff7a6c', '#c01e2a')]} onPress={dismissProblem}>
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
    <Pressable style={[styles.banner, grad('#5a45c4', '#8570f0', '#4a35b0')]} onPress={() => void applyUpdate()}>
      <Text style={styles.bannerText}>An update is ready. Tap to restart.</Text>
    </Pressable>
  );
}

/** (Words drawn before their typeface is there stay in the phone's own, so nothing is until it is. It's in the app, so that's
    a blink; and if it never comes, the game's as good without.) */
function useFaces() {
  const [ready, failed] = useFonts(FONTS);
  const [late, setLate] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setLate(true), 1500);
    return () => clearTimeout(t);
  }, []);
  return ready || !!failed || late;
}

export default function RootLayout() {
  const faces = useFaces();
  return (
    <GameProvider>
      {faces && <View style={styles.root}>
        <StatusBar hidden />
        {/* No swipe-back: on a phone held sideways, a camera drag that starts near the left edge would otherwise be read as
            "go back" and pull the game off screen (and cancel the drag halfway). */}
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'fade', gestureEnabled: false, fullScreenGestureEnabled: false }}>
          {/* While playing, iOS hides the home bar so it doesn't sit over the controls. */}
          <Stack.Screen name="play" options={{ autoHideHomeIndicator: true }} />
        </Stack>
        <UpdateBanner />
        <ProblemBanner />
      </View>}
    </GameProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  banner: { position: 'absolute', alignSelf: 'center', maxWidth: '80%', bottom: 14, paddingVertical: 12, paddingHorizontal: 22, borderRadius: 14, borderWidth: 2.5, borderColor: INK },
  bannerText: { fontFamily: fonts.title, color: '#fff', fontSize: 14, lineHeight: 18, textAlign: 'center', textShadowColor: INK, textShadowRadius: 1, textShadowOffset: { width: 0, height: 1.5 } },
});
