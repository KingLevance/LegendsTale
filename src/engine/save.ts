/* Saves the game on the device. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { deserialize, serialize } from './saveFormat';
import type { GameState } from './types';

const KEY = 'legendstale.save';

export async function loadGame(): Promise<GameState | null> {
  try {
    return deserialize(await AsyncStorage.getItem(KEY));
  } catch {
    return null;
  }
}

export async function saveGame(state: GameState): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, serialize(state));
  } catch (e) {
    console.warn('save failed', e);
  }
}

export async function clearSave(): Promise<void> {
  await AsyncStorage.removeItem(KEY).catch(() => {});
}
