/* The game itself: the 3D world, the HUD and the controls. */
import { Redirect, router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Hud } from '../components/Hud';
import { TouchControls } from '../components/TouchControls';
import { useGame } from '../store/GameProvider';
import { colors } from '../ui/theme';
import { GameCanvas } from '../world/GameCanvas';
import { attachKeyboard } from '../world/keyboard';
import { WorldRuntime } from '../world/runtime';

export default function PlayScreen() {
  const { state, dispatch } = useGame();
  // One world per visit to this screen, seeded from the save so it's the same land every time.
  const [runtime] = useState(() => (state ? new WorldRuntime(state, dispatch) : null));

  useEffect(() => {
    if (runtime && state) runtime.setState(state);
  }, [runtime, state]);

  useEffect(() => (runtime ? attachKeyboard(runtime.input) : undefined), [runtime]);

  if (!state || !runtime) return <Redirect href="/" />;

  return (
    <View style={styles.root}>
      <GameCanvas runtime={runtime} classId={state.hero.classId} />
      <TouchControls input={runtime.input} />
      <Hud state={state} onMenu={() => router.back()} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
});
