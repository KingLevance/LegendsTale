/* Holds the current game in React state, runs actions through the engine's reducer, and autosaves. */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { newGame, reduce } from '../engine/game';
import { clearSave, loadGame, saveGame } from '../engine/save';
import type { Action, ClassId, GameState } from '../engine/types';

interface GameContextValue {
  state: GameState | null;
  loading: boolean;
  dispatch: (action: Action) => void;
  startNewGame: (name: string, classId: ClassId) => void;
  abandonGame: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<GameState | null>(null);
  const [loading, setLoading] = useState(true);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    void loadGame().then((saved) => {
      if (cancelled) return;
      setState(saved);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Autosave once things settle (in a fight, state changes every second or two).
  useEffect(() => {
    if (!state) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => void saveGame(state), 1500);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [state]);

  const dispatch = useCallback((action: Action) => {
    setState((prev) => (prev ? reduce(prev, action) : prev));
  }, []);

  const startNewGame = useCallback((name: string, classId: ClassId) => {
    setState(newGame(Date.now() % 2147483647, name, classId));
  }, []);

  const abandonGame = useCallback(() => {
    void clearSave();
    setState(null);
  }, []);

  const value = useMemo(() => ({ state, loading, dispatch, startNewGame, abandonGame }), [state, loading, dispatch, startNewGame, abandonGame]);
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
