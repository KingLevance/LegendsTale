/* Which of the two ways you have your buttons (see buttons.ts), kept on the device and not with your mage. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';
import type { ButtonLayout } from './buttons';

const KEY = 'legendstale.buttons';
let layout: ButtonLayout = 'standard';
let asked = false;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((l) => l());

function load() {
  if (asked) return;
  asked = true;
  AsyncStorage.getItem(KEY)
    .then((raw) => {
      if (raw !== 'ring' || layout === 'ring') return;
      layout = 'ring';
      tell();
    })
    .catch(() => {});
}

export function setButtonLayout(next: ButtonLayout) {
  asked = true;
  layout = next;
  tell();
  void AsyncStorage.setItem(KEY, next).catch(() => {});
}

const listen = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
const now = () => layout;
export function useButtonLayout(): ButtonLayout {
  useEffect(load, []);
  return useSyncExternalStore(listen, now, now);
}
