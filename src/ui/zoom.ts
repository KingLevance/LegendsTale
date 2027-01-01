/* Where you last left the camera, kept on the device and not with your mage (what stands it there is world/zoom.ts). */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { zoom } from '../world/zoom';

const KEY = 'legendstale.zoom';
let asked: Promise<void> | null = null;
let soon: ReturnType<typeof setTimeout> | undefined;

/** To be waited for before the camera's stood anywhere. */
export function loadZoom(): Promise<void> {
  // (A pinch is a great many small moves: it's written down when they've stopped.)
  zoom.keep = (d) => {
    clearTimeout(soon);
    soon = setTimeout(() => void AsyncStorage.setItem(KEY, d.toFixed(2)).catch(() => {}), 600);
  };
  asked ??= AsyncStorage.getItem(KEY)
    .then((raw) => {
      const d = raw === null ? NaN : Number(raw);
      if (d > 0 && zoom.chosen === null) zoom.chosen = d;
    })
    .catch(() => {});
  return asked;
}
