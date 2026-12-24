/* Saves the game on the device. There's room for a few mages, each kept in a place of their own: the first is where the one
   save there used to be is kept, so whoever was in it is still there. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { deserialize, serialize } from './saveFormat';
import type { GameState } from './types';

/** How many mages there's room for. */
export const SLOTS = 4;

const KEY = 'legendstale.save';
/** Which of them was played last. */
const LAST = 'legendstale.slot';
const keyOf = (slot: number) => (slot ? `${KEY}.${slot + 1}` : KEY);

/** Everyone who's kept (null: an empty place), and whose turn it was. */
export async function loadAll(): Promise<{ saves: (GameState | null)[]; slot: number }> {
  const read = (key: string) => AsyncStorage.getItem(key).catch(() => null);
  const raw = await Promise.all(Array.from({ length: SLOTS }, (_, i) => read(keyOf(i))));
  const saves = raw.map((r) => deserialize(r));
  return { saves, slot: whoseTurn(saves, await read(LAST)) };
}

/** Whoever was played last; or, if they're not there, the first who is. */
export function whoseTurn(saves: (GameState | null)[], last: string | null): number {
  const slot = Number(last);
  return saves[slot] ? slot : Math.max(0, saves.findIndex((s) => s));
}

export async function saveGame(slot: number, state: GameState): Promise<void> {
  try {
    await AsyncStorage.setItem(keyOf(slot), serialize(state));
  } catch (e) {
    console.warn('save failed', e);
  }
}

export async function playSlot(slot: number): Promise<void> {
  await AsyncStorage.setItem(LAST, String(slot)).catch(() => {});
}

export async function clearSave(slot: number): Promise<void> {
  await AsyncStorage.removeItem(keyOf(slot)).catch(() => {});
}
