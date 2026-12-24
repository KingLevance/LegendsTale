/* A tap felt in the hand. expo-haptics is loaded only when the app was built with it: an app built before it was added
   (an older install) simply feels nothing, rather than crashing. On the web it does nothing at all. */
import { Platform } from 'react-native';
import { buzzing } from '../audio/sound';
import { mark } from './marks';

type Lib = typeof import('expo-haptics');
let lib: Lib | null | undefined;

/** Whether this build can (and the web can't). */
export const canBuzz = () => load() !== null;
const haptics = (): Lib | null => (buzzing() ? load() : null);
function load(): Lib | null {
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

type Weight = 'light' | 'medium' | 'heavy';
let last = 0;
function knock(weight: Weight) {
  const h = haptics();
  if (!h) return;
  mark('buzz');
  last = Date.now();
  h.impactAsync(weight === 'heavy' ? h.ImpactFeedbackStyle.Heavy : weight === 'medium' ? h.ImpactFeedbackStyle.Medium : h.ImpactFeedbackStyle.Light).catch(() => {});
}
/** Something great gathering (0..1, every frame of it): a tremble that comes faster, and harder, the nearer it is. */
export function tremble(k: number) {
  if (Date.now() - last > 300 - 190 * k) knock(k > 0.75 ? 'medium' : 'light');
}
/** One blow inside a great move, or something big going off beside you. */
export function jolt(hard = false) {
  if (Date.now() - last > 160) knock(hard ? 'heavy' : 'medium');
}
/** The great blow itself: a hard knock, and the ground shaking after it. */
export function quake() {
  knock('heavy');
  for (const [ms, weight] of [[70, 'heavy'], [170, 'medium'], [290, 'medium'], [430, 'light'], [600, 'light']] as const) setTimeout(() => knock(weight), ms);
}
