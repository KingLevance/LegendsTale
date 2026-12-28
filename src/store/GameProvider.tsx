/* Holds every mage kept on the device, and which of them is being played, in React state; runs actions through the engine's
   reducer, and autosaves whoever's being played. */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { newGame, reduce } from '../engine/game';
import { clearSave, loadAll, playSlot, saveGame, SLOTS } from '../engine/save';
import type { Action, GameState, School } from '../engine/types';

interface GameContextValue {
  /** Whoever's being played. */
  state: GameState | null;
  /** Everyone there is (null: room for one more), and which of them that is. */
  saves: (GameState | null)[];
  slot: number;
  loading: boolean;
  dispatch: (action: Action) => void;
  /** Play this one instead (or, if there's nobody there, make somebody). */
  choose: (slot: number) => void;
  startNewGame: (name: string, school: School) => void;
  abandonGame: () => void;
}

interface Kept {
  saves: (GameState | null)[];
  slot: number;
}

const GameContext = createContext<GameContextValue | null>(null);
const put = (k: Kept, state: GameState | null): Kept => ({ ...k, saves: k.saves.map((s, i) => (i === k.slot ? state : s)) });

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [kept, setKept] = useState<Kept>(() => ({ saves: Array(SLOTS).fill(null), slot: 0 }));
  const [loading, setLoading] = useState(true);
  const { saves, slot } = kept;
  const state = saves[slot];
  // What's still to be written, and the wait before it is.
  const due = useRef<{ slot: number; state: GameState; timer: ReturnType<typeof setTimeout> } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void loadAll().then((all) => {
      if (cancelled) return;
      setKept(all);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  /** Write what's due now, without waiting. */
  const flush = useCallback(() => {
    const d = due.current;
    if (!d) return;
    clearTimeout(d.timer);
    due.current = null;
    void saveGame(d.slot, d.state);
  }, []);

  // Autosave once things settle (in a fight, state changes every second or two).
  useEffect(() => {
    if (!state) return;
    if (due.current) clearTimeout(due.current.timer);
    due.current = { slot, state, timer: setTimeout(flush, 1500) };
  }, [state, slot, flush]);
  useEffect(() => flush, [flush]);
  // (Put away in the middle of something, it may never be let finish.)
  useEffect(() => {
    const on = AppState.addEventListener('change', (s) => void (s !== 'active' && flush()));
    return () => on.remove();
  }, [flush]);

  const dispatch = useCallback((action: Action) => {
    setKept((k) => (k.saves[k.slot] ? put(k, reduce(k.saves[k.slot]!, action)) : k));
  }, []);

  const choose = useCallback(
    (to: number) => {
      flush(); // (whoever was being played is written down before anybody else is)
      void playSlot(to);
      setKept((k) => ({ ...k, slot: to }));
    },
    [flush],
  );

  const startNewGame = useCallback((name: string, school: School) => {
    setKept((k) => put(k, newGame(Date.now() % 2147483647, name, school)));
  }, []);

  const abandonGame = useCallback(() => {
    if (due.current) clearTimeout(due.current.timer);
    due.current = null;
    void clearSave(slot);
    setKept((k) => put({ ...k, slot }, null));
  }, [slot]);

  const value = useMemo(() => ({ state, saves, slot, loading, dispatch, choose, startNewGame, abandonGame }), [state, saves, slot, loading, dispatch, choose, startNewGame, abandonGame]);
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
