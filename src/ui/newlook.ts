/* Which bodies everybody's on, and which of the new ones is yours: kept on the device and not with your mage (what's drawn asks world/newlook.ts). */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';
import { type NewLook, trying } from '../world/newlook';

const KEY = 'legendstale.newlook';
/** What it is till you've said. */
export const USUAL: NewLook = 'him';
const listeners = new Set<() => void>();
let asked: Promise<void> | null = null;

/** What you'd last chosen: to be waited for before anybody's built. */
export function loadNewLook(): Promise<void> {
  asked ??= AsyncStorage.getItem(KEY)
    .then((raw) => {
      const look = raw === 'him' || raw === 'her' || raw === 'off' ? raw : USUAL;
      if (look === trying.look) return;
      trying.look = look;
      listeners.forEach((l) => l());
    })
    .catch(() => {});
  return asked;
}

export function setNewLook(next: NewLook) {
  asked = Promise.resolve();
  trying.look = next;
  listeners.forEach((l) => l());
  void AsyncStorage.setItem(KEY, next).catch(() => {});
}

const listen = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
const now = () => trying.look;
export function useNewLook(): NewLook {
  useEffect(() => void loadNewLook(), []);
  return useSyncExternalStore(listen, now, now);
}
