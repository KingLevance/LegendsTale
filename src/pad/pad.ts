/* A game controller (a PS5 pad over Bluetooth, or any other with two sticks), as it is this moment. In the app it's read by
   the module in modules/gamepad, which only an app built since that was added has (an older one simply sees no controller);
   on the web, by the browser. */
import { Platform } from 'react-native';
import { fromNative, fromWeb, type Pad } from './buttons';

type Native = { read(): number[] | null };
let native: Native | null | undefined;

function module(): Native | null {
  if (native !== undefined) return native;
  native = null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { requireOptionalNativeModule } = require('expo') as { requireOptionalNativeModule: (n: string) => Native | null };
    native = requireOptionalNativeModule('LegendsGamepad');
  } catch {
    native = null;
  }
  return native;
}

export function readPad(): Pad | null {
  if (Platform.OS === 'web') {
    const all = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    for (const g of all) if (g?.connected && g.axes.length >= 4) return fromWeb(g);
    return null;
  }
  const v = module()?.read();
  return v ? fromNative(v) : null;
}
