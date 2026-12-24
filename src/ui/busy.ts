/* Whether there's a fight on: nothing's to be put over the screen that could end it at a tap (see app/_layout.tsx). */
import { useSyncExternalStore } from 'react';

let busy = false;
const told = new Set<() => void>();
export function setBusy(on: boolean) {
  if (on === busy) return;
  busy = on;
  told.forEach((f) => f());
}
export const useBusy = () =>
  useSyncExternalStore(
    (f) => {
      told.add(f);
      return () => void told.delete(f);
    },
    () => busy,
    () => false,
  );
