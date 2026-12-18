/* A tap felt in the hand. expo-haptics is loaded only when the app was built with it: an app built before it was added
   (an older install) simply feels nothing, rather than crashing. On the web it does nothing at all. */
import { Platform } from 'react-native';
import { mark } from './marks';

type Lib = typeof import('expo-haptics');
let lib: Lib | null | undefined;

function haptics(): Lib | null {
  if (lib !== undefined) return lib;
  lib = null;
  if (Platform.OS === 'web') return lib;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { requireOptionalNativeModule } = require('expo') as { requireOptionalNativeModule: (n: string) => unknown };
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    if (requireOptionalNativeModule('ExpoHaptics')) lib = require('expo-haptics') as Lib;
  } catch {
    lib = null;
  }
  return lib;
}

/** A light click: something picked out. */
export function tick() {
  const h = haptics();
  if (h) {
    mark('buzz');
    h.selectionAsync().catch(() => {});
  }
}

/** A firm knock: something set off. */
export function thump(heavy = false) {
  const h = haptics();
  if (h) {
    mark('buzz');
    h.impactAsync(heavy ? h.ImpactFeedbackStyle.Heavy : h.ImpactFeedbackStyle.Medium).catch(() => {});
  }
}

/** Not now (on cooldown, out of mana). */
export function nope() {
  const h = haptics();
  if (h) {
    mark('buzz');
    h.notificationAsync(h.NotificationFeedbackType.Warning).catch(() => {});
  }
}
