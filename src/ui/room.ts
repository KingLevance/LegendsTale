/* Whether the inventory's laid open over the whole screen, or down one side with your mage beside it. Kept on the device, and
   not with your mage, since it's the size of the phone that settles it. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';

const KEY = 'legendstale.bookopen';
let open = false;
let asked = false;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((l) => l());

function load() {
  if (asked) return;
  asked = true;
  AsyncStorage.getItem(KEY)
    .then((raw) => {
      if (raw !== 'full') return;
      open = true;
      tell();
    })
    .catch(() => {});
}

export function setFullBook(next: boolean) {
  asked = true;
  open = next;
  tell();
  void AsyncStorage.setItem(KEY, next ? 'full' : 'side').catch(() => {});
}

const listen = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
const now = () => open;
export function useFullBook(): boolean {
  useEffect(load, []);
  return useSyncExternalStore(listen, now, now);
}
