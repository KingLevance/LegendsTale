/* Your own picture, in the new look: taken of you in the running game (see world/sitting.ts), one for each way you've looked, and
   kept on the phone where it's free to clear it out if it's short of room: then it's only taken again. */
import { Directory, File, Paths } from 'expo-file-system';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import { trying } from '../world/newlook';
import { png } from '../world/png';
import type { Look } from '../world/scene';

/** How many are kept. */
const MOST = 12;
const pictures = new Map<string, string>();
/** Whose have been taken since the game was opened. (One from before is used till then: the game may have changed since.) */
const taken = new Set<string>();
const listeners = new Set<() => void>();
let yours: string | null = null;
let shelf: Directory | null = null;
let opened = false;

/** All there is to how you look from the shoulders up, as a name to keep it under. */
export function keyOf(look: Look): string {
  const a = look.appearance;
  const said = JSON.stringify([trying.look, look.robe, look.flies, look.enchant?.color, a && [a.outfit, a.hat && a.headwear, a.cape, a.robeColor, a.hat && a.hatColor, a.cape && a.capeColor, a.skin, a.hair, a.hairColor]]);
  let [h, g] = [0x811c9dc5, 0x1b873593];
  for (let i = 0; i < said.length; i++) {
    h = Math.imul(h ^ said.charCodeAt(i), 0x01000193);
    g = Math.imul(g ^ said.charCodeAt(i), 0x5bd1e995) + (h >>> 15);
  }
  return (h >>> 0).toString(36) + (g >>> 0).toString(36);
}

function open() {
  if (opened) return;
  opened = true;
  if (Platform.OS === 'web') return;
  try {
    shelf = new Directory(Paths.cache, 'faces-1');
    if (!shelf.exists) shelf.create({ intermediates: true, idempotent: true });
    for (const f of shelf.list()) {
      const key = f instanceof File && f.size > 1000 && /^(\w+)-\d+\.png$/.exec(f.name)?.[1];
      if (key) pictures.set(key, f.uri);
      else f.delete();
    }
  } catch {
    shelf = null;
  }
}

export const isTaken = (key: string) => taken.has(key);

/** This is how you look now. (`anew`: you've only just come into the world, so it's not to be somebody else's till there's one.) */
export function wearing(key: string, anew: boolean) {
  open();
  const next = pictures.get(key) ?? (anew ? null : yours);
  if (next === yours) return;
  yours = next;
  listeners.forEach((l) => l());
}

/** A picture, just taken: its dots, rows from the foot up. */
export function keepFace(key: string, rgba: Uint8Array, size: number) {
  open();
  const file = png(rgba, size, size);
  const old = pictures.get(key);
  let uri: string;
  try {
    if (Platform.OS === 'web') uri = URL.createObjectURL(new Blob([file as Uint8Array<ArrayBuffer>], { type: 'image/png' }));
    else {
      if (!shelf) return;
      // (Under a name that's never been used: a picture's remembered by its name, and the old one would be what's shown.)
      const f = new File(shelf, `${key}-${Date.now()}.png`);
      f.create({ overwrite: true });
      f.write(file);
      uri = f.uri;
    }
  } catch {
    return; // (No room: the outfit's own picture does.)
  }
  taken.add(key);
  pictures.delete(key);
  pictures.set(key, uri);
  yours = uri;
  const gone = old ? [old] : [];
  for (const [k, u] of pictures) {
    if (pictures.size <= MOST) break;
    pictures.delete(k);
    gone.push(u);
  }
  listeners.forEach((l) => l());
  // (Once nobody's showing them.)
  setTimeout(() => {
    for (const u of gone) {
      try {
        if (Platform.OS === 'web') URL.revokeObjectURL(u);
        else new File(u).delete();
      } catch {
        // It's gone already.
      }
    }
  }, 3000);
}

const listen = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
/** Your picture, if there is one: for this way of looking, or (not told which) as you are in the world. */
export function useFace(key?: string): string | null {
  const now = () => {
    if (key === undefined) return yours;
    open();
    return pictures.get(key) ?? null;
  };
  return useSyncExternalStore(listen, now, () => null);
}
