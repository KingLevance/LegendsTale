/* The game itself. You're either in Magacia (the hub: shops and the contract board) or on a contract (a battle).
   Each is its own world; accepting a contract or returning from one swaps the world out. */
import { Redirect, router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BattleHud, HubHud } from '../components/Hud';
import { PayoutPanel, StationPanel } from '../components/Panels';
import { TouchControls } from '../components/TouchControls';
import { CONTRACT_BY_ID, ELEMENT_COLOR, NATIONS, ROBES, SPELLS, STAFFS } from '../engine/content';
import type { Action, ContractDef, GameState } from '../engine/types';
import { useGame } from '../store/GameProvider';
import { SPELL_ICON } from '../ui/icons';
import { colors } from '../ui/theme';
import type { Station } from '../world/arena';
import { GameCanvas } from '../world/GameCanvas';
import { attachKeyboard } from '../world/keyboard';
import { Mode, WorldRuntime } from '../world/runtime';
import type { Look } from '../world/scene';

const slotSpells = (state: GameState) => state.hero.loadout.spells.map((id) => (id ? SPELLS[id] : { cooldown: 0, mana: Infinity }));

function Game({ state, dispatch }: { state: GameState; dispatch: (a: Action) => void }) {
  const [panel, setPanel] = useState<Station | null>(null);
  const enter = (mode: Mode) => ({ id: Date.now() + Math.random(), runtime: new WorldRuntime(mode, state, dispatch, setPanel, slotSpells(state)) });
  // One world at a time. If the last contract's pay slip is still waiting (the app was closed on it), it shows in Magacia.
  const [world, setWorld] = useState(() => enter({ kind: 'hub' }));
  const { runtime } = world;
  const [hud, setHud] = useState(() => runtime.hud());
  const mode = runtime.mode;
  const contract = mode.kind === 'battle' ? CONTRACT_BY_ID[mode.contract] : null;
  const payout = state.lastPayout;
  const { staff, robe } = state.hero.loadout;

  const go = (next: Mode) => {
    const w = enter(next);
    setPanel(null);
    setWorld(w);
    setHud(w.runtime.hud());
  };
  const accept = (c: ContractDef) => go({ kind: 'battle', contract: c.id, seed: (state.seed + state.outings * 7919 + c.tier * 101) % 2147483647 });
  const home = () => {
    dispatch({ type: 'dismissPayout' });
    go({ kind: 'hub' });
  };

  useEffect(() => runtime.setState(state, slotSpells(state)), [runtime, state]);
  useEffect(() => runtime.setPaused(!!panel || (mode.kind === 'hub' && !!payout)), [runtime, panel, payout, mode.kind]);
  useEffect(() => attachKeyboard(runtime), [runtime]);
  useEffect(() => {
    const t = setInterval(() => setHud(runtime.hud()), 100);
    return () => clearInterval(t);
  }, [runtime]);

  const look: Look = useMemo(
    () => ({
      robe: ROBES[robe].color,
      orb: ELEMENT_COLOR[STAFFS[staff].element],
      teams: contract ? [NATIONS[contract.employer].color, contract.enemy ? NATIONS[contract.enemy].color : '#8e5bd6'] : ['#3f7fe0', '#d8433a'],
    }),
    [robe, staff, contract],
  );
  const spellIcons = state.hero.loadout.spells.map((id) => (id ? SPELL_ICON[id] : null));

  return (
    <View style={styles.root}>
      {/* A new world, or new gear to wear in it, builds a fresh scene. */}
      <GameCanvas key={`${world.id}-${robe}-${staff}`} runtime={runtime} look={look} />
      <TouchControls key={world.id} input={runtime.input} hud={hud} spellIcons={spellIcons} onTap={(x, y) => runtime.tap(x, y)} />
      {contract ? <BattleHud hud={hud} contract={contract} onRetreat={() => go({ kind: 'hub' })} /> : <HubHud state={state} hud={hud} onTalk={() => hud.near && setPanel(hud.near)} onMenu={() => router.back()} />}
      {panel && <StationPanel station={panel} state={state} dispatch={dispatch} onClose={() => setPanel(null)} onAccept={accept} />}
      {payout && <PayoutPanel payout={payout} onDone={home} />}
    </View>
  );
}

export default function PlayScreen() {
  const { state, dispatch } = useGame();
  if (!state) return <Redirect href="/" />;
  return <Game state={state} dispatch={dispatch} />;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, overflow: 'hidden', touchAction: 'none' } as object,
});
