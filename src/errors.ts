/* When something goes wrong, show it instead of crashing. A crash in the first seconds of a new update makes the phone
   quietly roll back to the previous version, which hides the problem; catching errors keeps the game running, puts
   the message on screen so it can be screenshotted, and remembers the last one. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

export interface Problem {
  message: string;
  /** The first few lines of the stack, to find where it happened. */
  detail: string;
  when: number;
}

const KEY = 'legendstale.lastProblem';
let current: Problem | null = null;
const subs = new Set<(p: Problem | null) => void>();

export function report(error: unknown) {
  const e = error instanceof Error ? error : new Error(String(error));
  const p: Problem = { message: e.message || String(error), detail: (e.stack ?? '').split('\n').slice(0, 6).join('\n'), when: Date.now() };
  current = p;
  subs.forEach((f) => f(p));
  AsyncStorage.setItem(KEY, JSON.stringify(p)).catch(() => {});
}

export function dismissProblem() {
  current = null;
  subs.forEach((f) => f(null));
}

/** The problem being shown right now, if any. */
export function useProblem(): Problem | null {
  const [p, setP] = useState(current);
  useEffect(() => {
    subs.add(setP);
    return () => {
      subs.delete(setP);
    };
  }, []);
  return p;
}

/** The last problem from any session (for a settings or about page). */
export async function lastProblem(): Promise<Problem | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Problem) : null;
  } catch {
    return null;
  }
}

/** Catch every uncaught error: report it and keep going rather than letting the app close. */
export function installErrorCapture() {
  const g = globalThis as unknown as { ErrorUtils?: { getGlobalHandler(): (e: unknown, fatal?: boolean) => void; setGlobalHandler(h: (e: unknown, fatal?: boolean) => void): void } };
  const eu = g.ErrorUtils;
  if (!eu) return;
  const previous = eu.getGlobalHandler();
  eu.setGlobalHandler((error, fatal) => {
    report(error);
    // Non-fatal ones still go to the usual logging; fatal ones would close the app, so they stop here.
    if (!fatal) previous?.(error, fatal);
  });
}
