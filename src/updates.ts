/* Over-the-air updates (expo-updates, EAS Update): game changes reach the installed app without a new .ipa. The app
   checks shortly after launch and whenever it comes back to the foreground (at most every 10 minutes), downloads a new
   update in the background, and useUpdateReady() turns true so the UI can offer a restart. Updates are published by the
   "Publish update" GitHub Action; only builds with the same app version (app.json "version") receive them, so a change
   to native code needs a new version and a new build. Nothing happens on web or in development. */
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import * as Updates from 'expo-updates';
import { silenceForRestart } from './audio/sound';

let ready = false;
let busy = false;
let last = 0;
const subs = new Set<(v: boolean) => void>();
const setReady = (v: boolean) => {
  ready = v;
  subs.forEach((f) => f(v));
};

export type CheckResult = 'ready' | 'current' | 'unavailable' | 'busy' | 'failed';

/** Look for a new update and download it. `force` skips the 10-minute spacing used for automatic checks. */
export async function checkForUpdate(force = false): Promise<CheckResult> {
  if (!Updates.isEnabled) return 'unavailable';
  if (ready) return 'ready';
  if (busy) return 'busy';
  if (!force && Date.now() - last < 10 * 60 * 1000) return 'current';
  busy = true;
  last = Date.now();
  try {
    const r = await Updates.checkForUpdateAsync();
    if (!r.isAvailable) return 'current';
    const f = await Updates.fetchUpdateAsync();
    if (f.isNew) setReady(true);
    return f.isNew ? 'ready' : 'current';
  } catch (e) {
    console.warn('update check failed', e);
    return 'failed';
  } finally {
    busy = false;
  }
}

if (Updates.isEnabled) {
  setTimeout(() => void checkForUpdate(), 4000); // after startup has settled
  AppState.addEventListener('change', (s) => {
    if (s === 'active') void checkForUpdate();
  });
}

/** True once a new update has downloaded and is waiting for a restart. */
export function useUpdateReady(): boolean {
  const [v, setV] = useState(ready);
  useEffect(() => {
    subs.add(setV);
    return () => {
      subs.delete(setV);
    };
  }, []);
  const u = Updates.useUpdates();
  return v || (Updates.isEnabled && u.isUpdatePending);
}

/** Give the game a moment to save, then restart into the downloaded update. */
export async function applyUpdate(save?: () => void): Promise<void> {
  try {
    save?.();
  } catch (e) {
    console.warn(e);
  }
  // Autosave is debounced by 400 ms; wait for it to land before reloading.
  await new Promise((r) => setTimeout(r, 900));
  // (The song that's playing would otherwise play on under the one the restarted app begins.)
  const resume = silenceForRestart();
  try {
    await Updates.reloadAsync();
  } catch (e) {
    console.warn('restart failed', e);
    resume();
  }
}

/** Recent problems the updater ran into (failed downloads, an update that crashed and was rolled back...). */
export async function updateProblems(): Promise<string[]> {
  if (!Updates.isEnabled) return [];
  try {
    const entries = await Updates.readLogEntriesAsync(3 * 24 * 60 * 60 * 1000);
    return entries
      .filter((e) => e.level === 'error' || e.level === 'fatal' || e.level === 'warn')
      .slice(-4)
      .map((e) => `${new Date(e.timestamp).toLocaleString()} · ${e.message}`.slice(0, 300));
  } catch (e) {
    return [`Could not read the update log: ${String(e)}`];
  }
}

/** What is running: the build's version and any update on top of it. */
export function runningVersion(): string {
  if (!Updates.isEnabled) return 'Development or web build';
  const when = Updates.createdAt
    ? new Date(Updates.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
    : null;
  return `Version ${Updates.runtimeVersion || '?'}` + (Updates.isEmbeddedLaunch ? ' · as installed' : ` · update of ${when || '?'}`);
}
