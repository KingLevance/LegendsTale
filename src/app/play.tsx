/* The game itself. You're either in Magacia (the hub: shops and the contract board) or on a contract (a battle).
   Each is its own world; accepting a contract or returning from one swaps the world out. */
import { Redirect, router } from 'expo-router';
import React, { memo, useEffect, useMemo, useState } from 'react';
import { Animated, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { loadSoundSettings, playSfx, preloadSfx, readyVoices, setMusic } from '../audio/sound';
import { voicesOf } from '../audio/voices';
import { duetsIn, TOGETHER } from '../world/duets';
import { BattleHud, ExamHud, HubHud, MyDraw } from '../components/Hud';
import { DuetPrompt } from '../components/Duet';
import { MoveBanner } from '../components/MoveBanner';
import { TowerTitle } from '../components/Stair';
import { AfterPanel, CellarPanel, CellsPanel, KingPanel, LicensePanel, PetsPanel, PapersPanel, PayoutPanel, RookPanel, RunPanel, RetreatPanel, SkipPanel, StairPagePanel, StairPanel, StationPanel, StudyPanel, TowerPanel } from '../components/Panels';
import { LodgePanel } from '../components/LodgePanel';
import { GuestPanel, TuckPanel } from '../components/PetRoom';
import { ReedPanel } from '../components/Dock';
import { DamageNumbers } from '../components/DamageNumbers';
import { TouchControls } from '../components/TouchControls';
import { Inventory, type Tab, type Trial } from '../components/Inventory';
import { CONTRACT_BY_ID, ELEMENT_COLOR, EXAM, NATIONS, OUTFITS, STAFFS } from '../engine/content';
import { glowOf } from '../engine/enchant';
import { isKing, KING } from '../engine/after';
import { STAIR } from '../engine/climb';
import { isForged } from '../engine/stairgifts';
import { tagOf } from '../engine/rarity';
import { BELL, EMBERS, NIGHT_IDS, RECORDS } from '../engine/records';
import { cellsOpen } from '../engine/cells';
import { CAUSE, cellsWaiting, LANTERN_ID, letterFor, storyOf, SUNDERING, towerOpen, vennWaiting } from '../engine/story';
import { MAGIC } from '../engine/schools';
import { resonanceOf, robeColorOf, seenAs } from '../engine/game';
import type { Action, ContractDef, GameState, StairRun } from '../engine/types';
import { useGame } from '../store/GameProvider';
import { SPELL_ICON, weaponIcon } from '../ui/icons';
import { LoadingScreen } from '../ui/LoadingScreen';
import { colors } from '../ui/theme';
import type { Station } from '../world/arena';
import { GameCanvas, setOut } from '../world/GameCanvas';
import { specialFor } from '../world/sim';
import { attachKeyboard } from '../world/keyboard';
import { mark } from '../ui/marks';
import { Mode, WorldRuntime } from '../world/runtime';
import type { Look } from '../world/scene';
import { PushBack } from '../components/PushBack';
import { PadCard, PadHelp } from '../components/PadHelp';
import { usePad } from '../pad/usePad';
import { setBusy } from '../ui/busy';
import { tick } from '../ui/haptics';
import { Speech } from '../ui/kit';
import { PadLayer } from '../ui/Press';

const NATIVE = Platform.OS !== 'web';

/** It goes dark while you're both put back a little way (see stalk.ts). */
const Dark = memo(function Dark({ on, color }: { on: boolean; color: string }) {
  const [k] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(k, { toValue: on ? 1 : 0, duration: 450, useNativeDriver: NATIVE }).start();
  }, [k, on]);
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: color, opacity: k }]} />;
});
/** Black bars top and bottom while the arrival's opening shot plays. */
const Letterbox = memo(function Letterbox({ on }: { on: boolean }) {
  const { height } = useWindowDimensions();
  const [k] = useState(() => new Animated.Value(on ? 1 : 0));
  useEffect(() => {
    Animated.timing(k, { toValue: on ? 1 : 0, duration: on ? 300 : 600, useNativeDriver: NATIVE }).start();
  }, [k, on]);
  const bar = Math.round(height * 0.1);
  // (Made once, and the bars left alone when the screen around them re-renders, ten times a second in a fight: built
  // afresh each time, every re-render tore down and set up their animation on the phone's screen thread.)
  const [top, bottom] = useMemo(() => {
    const slide = (from: number) => ({ transform: [{ translateY: k.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }] });
    return [[styles.bar, { top: 0, height: bar }, slide(-bar)], [styles.bar, { bottom: 0, height: bar }, slide(bar)]];
  }, [k, bar]);
  return (
    <>
      <Animated.View pointerEvents="none" style={top} />
      <Animated.View pointerEvents="none" style={bottom} />
    </>
  );
});

/** The least time a loading screen is up, in milliseconds (the white of the portal takes the first half second of it). */
const COVER_LEAST = 1100;

/** What pressing E by a station does. (Looked up when it's pressed, since it can change the world.) */
const door: { visit: (s: Station) => void } = { visit: () => {} };
/** (Out here, by itself, and not written where a world is made: there it would hold on to everything about the world being
    left, which holds on to the one before that, and every world you had been in would be kept for good.) */
const visitDoor = (s: Station) => door.visit(s);

const examMode = (): Mode => ({ kind: 'exam', seed: Math.floor(Math.random() * 1e6) });

/** With a rod in your hand, there's only the one thing to press. */
const NO_SPELLS = [null, null, null];
/** In Lantern House: who's talked to with the hall, or the room, for a picture. */
const LODGE_PANEL = new Set<string>(['tansy', 'desk', 'neighbor', 'mine', 'study', 'petroom']);

function Game({ state, dispatch }: { state: GameState; dispatch: (a: Action) => void }) {
  const [panel, setPanel] = useState<Station | null>(null);
  const [wardrobe, setWardrobe] = useState<Tab | null>(null);
  // Something tried on: in the inventory, or borrowed to take out to the training yard. (Never on a contract.)
  const [trial, setTrial] = useState<Trial | null>(null);
  // It's all over, and what came after is being told.
  const [telling, setTelling] = useState(false);
  // The exam: leaving it early, being asked about.
  const [leaving, setLeaving] = useState(false);
  // ...and a fight.
  const [retreating, setRetreating] = useState(false);
  // The game was shut half way up the King's Stair: whether to go on with that, being asked about (once, on the way in).
  const [back, setBack] = useState(() => !!state.hero.run);
  // (`first`: no license yet when it began.)
  const enter = (mode: Mode) => ({ id: Date.now() + Math.random(), first: state.hero.licensed === false, runtime: new WorldRuntime(mode, state, dispatch, visitDoor) });
  // One world at a time. If the last contract's pay slip is still waiting (the app was closed on it), it shows in Magacia.
  // (Automated browser tests can ask to begin on a battlefield instead.)
  const [world, setWorld] = useState(() => {
    const hook = globalThis as { __LEGENDSTALE_TEST__?: boolean; __MODE?: Mode };
    return enter((hook.__LEGENDSTALE_TEST__ && hook.__MODE) || (state.hero.licensed === false ? examMode() : { kind: 'hub' }));
  });
  const { runtime } = world;
  const [hud, setHud] = useState(() => runtime.hud());
  const mode = runtime.mode;
  const contract = mode.kind === 'battle' ? CONTRACT_BY_ID[mode.contract] : null;
  const sitting = mode.kind === 'exam';
  const payout = state.lastPayout;
  const dressed = useMemo(() => {
    if (!trial) return state;
    const { hero } = state;
    return { ...state, hero: { ...hero, loadout: { ...hero.loadout, ...trial }, appearance: trial.outfit && hero.appearance ? { ...hero.appearance, outfit: null } : hero.appearance } };
  }, [state, trial]);
  const { staff, outfit } = dressed.hero.loadout;
  // (One errand comes with a coat, and a hood to keep up.)
  const robe = contract?.id === CAUSE.uphold ? NATIONS.aurelia.color : robeColorOf(dressed.hero);
  const resonance = resonanceOf(dressed.hero);
  const saved = dressed.hero.appearance;
  const hooded = contract?.id === CAUSE.uphold;
  const appearance = useMemo(() => {
    const seen = seenAs({ appearance: saved, loadout: { staff, outfit, spells: [] } });
    return hooded ? { ...seen, outfit: 'ranger' as const, headwear: 'own' as const } : seen;
  }, [saved, staff, outfit, hooded]);
  // A white flash as the portal takes you, fading to the loading screen on the far side.
  const [whiteout] = useState(() => new Animated.Value(0));
  // The loading screen covers a world from the moment it's asked for until its first picture is drawn, and the world is
  // held still under it: nothing of the arrival is played where it can't be seen. (`held` is the world being held, until
  // its cover starts to fade; `cover` ends when it has gone.)
  const [cover, setCover] = useState<{ k: number; note: string } | null>({ k: 0, note: '' });
  const [held, setHeld] = useState<number | null>(world.id);
  const [veil] = useState(() => new Animated.Value(1));

  const go = (next: Mode) => {
    const w = enter(next);
    setPanel(null);
    setWardrobe(null);
    setTrial(null);
    setLeaving(false);
    setRetreating(false);
    // (The first time in at Lantern House, there's somebody waiting to show you round.)
    if (next.kind === 'lodge' && !state.hero.housed) setPanel(w.runtime.sim.arena.stations.find((s) => s.id === 'tansy')!);
    // (Nor would Mr. Tuck let you past him the first time without a word.)
    if (next.kind === 'pets' && !state.hero.petroom) setPanel(w.runtime.sim.arena.stations.find((s) => s.id === 'tuck')!);
    // (And Venn's only ever in there if he's got something to say to you.)
    if (next.kind === 'study' && vennWaiting(state.hero)) setPanel(w.runtime.sim.arena.stations.find((s) => s.id === 'venn')!);
    // (Down in the cells to ask her about it, you're all three of you up at the bars already.)
    if (next.kind === 'cells' && next.asking) setPanel(w.runtime.sim.arena.stations.find((s) => s.who === 'rime')!);
    setWorld(w);
    setHud(w.runtime.hud());
    veil.setValue(1);
    setCover({ k: 0, note: '' });
    setHeld(w.id);
    return w.runtime;
  };
  /** Up to a station: through a school's door, one way or the other, or whatever window it has. */
  const visit = (s: Station) => {
    if (s.id === 'school') go({ kind: 'school', school: s.school! });
    else if (s.id === 'leave') go(mode.kind === 'room' || mode.kind === 'study' || mode.kind === 'pets' ? { kind: 'lodge', from: mode.kind } : mode.kind === 'cellar' ? { kind: 'tower', from: 'cellar' } : mode.kind === 'cells' ? { kind: 'hub', from: 'cells' } : { kind: 'hub', from: mode.kind === 'lodge' ? 'lodge' : s.school ?? 'tower' });
    else if (s.id === 'lodge') go({ kind: 'lodge' });
    else if (s.id === 'cellar') go({ kind: 'cellar' });
    else if (s.id === 'cells') {
      if (cellsOpen(state.hero)) go({ kind: 'cells', asking: cellsWaiting(state.hero) });
    } else if (s.id === 'bed') runtime.lie();
    else if (s.id === 'fish') runtime.fish();
    // (You're shown round before you're let loose in it.)
    else if (s.id === 'mine' && state.hero.housed) go({ kind: 'room' });
    else if (s.id === 'study' && state.hero.housed) go({ kind: 'study' });
    else if (s.id === 'petroom' && state.hero.housed) go({ kind: 'pets' });
    else if (s.id === 'pet' && mode.kind === 'pets') {
      runtime.goUp(s.pet!);
      setPanel(s);
    } else if (s.id === 'desk' && (!letterFor(state.hero) || storyOf(state.hero).wrote)) setWardrobe('quests');
    else if (s.id === 'tower') {
      if (towerOpen(state.hero)) go({ kind: 'tower' });
    }
    else {
      // (Back at the shop, whatever you'd borrowed goes back too.)
      if (s.id === 'staffs') setTrial(null);
      setPanel(LODGE_PANEL.has(s.id) && !state.hero.housed ? { ...s, id: 'tansy' } : s);
    }
  };
  useEffect(() => {
    door.visit = visit;
  });
  // (Everybody drawn afresh, where they stand, in the new look or out of it: the same world, built again behind its loading screen.)
  const [drawn, setDrawn] = useState(0);
  const redraw = () => {
    setDrawn((n) => n + 1);
    veil.setValue(1);
    setCover({ k: 0, note: '' });
    setHeld(world.id);
  };
  const loaded = (k: number, note: string) => setCover((c) => c && { k, note });
  // (Up for long enough to be read, however quick the loading was: a screen that only flickers past is worse than none.
  // A world's id is when it was asked for.)
  const ready = () => {
    const id = world.id;
    const wait = Math.max(0, COVER_LEAST - (Date.now() - id));
    setTimeout(() => setHeld((h) => (h === id ? null : h)), wait);
    Animated.timing(veil, { toValue: 0, duration: 450, delay: wait, useNativeDriver: NATIVE }).start(({ finished }) => finished && setCover(null));
  };
  const accept = (c: ContractDef, other = false, from?: number, run?: StairRun, level?: number) => {
    // (A battle of its own every time, even one you walked out of and took again.)
    const next: Mode = { kind: 'battle', contract: c.id, seed: (state.seed + state.outings * 7919 + c.tier * 101 + Math.floor(Math.random() * 1e6)) % 2147483647, other, from, run, level };
    setBack(false);
    setPanel(null);
    // Into the guild's portal (it pulls you in), then out of one over the fight.
    const pulled = runtime.depart(() => {
      go(next);
      Animated.timing(whiteout, { toValue: 0, duration: 450, delay: 80, useNativeDriver: NATIVE }).start();
    }, c);
    if (!pulled) return go(next);
    setOut(c, state.hero.loadout);
    setHud(runtime.hud());
    Animated.timing(whiteout, { toValue: 1, duration: 450, delay: 2150, useNativeDriver: NATIVE }).start();
  };
  const home = () => {
    dispatch({ type: 'dismissPayout' });
    go({ kind: 'hub' });
  };
  /** What came after is told from over Magacia, once the war's behind you; and then you're down there in it. */
  const afterwards = () => {
    setTelling(true);
    if (mode.kind === 'hub') runtime.survey(true);
    else go({ kind: 'hub' }).survey(true);
  };
  const told = () => {
    dispatch({ type: 'dismissPayout' });
    setTelling(false);
    runtime.survey(false);
  };

  // The exam, done or left: they hold a license from here on (it's written down at once, before the paper is put away).
  const passed = sitting && hud.over;
  useEffect(() => {
    if (!passed) return;
    playSfx('victory');
    dispatch({ type: 'licensed', passed: true });
  }, [passed, dispatch]);
  const leaveExam = () => {
    dispatch({ type: 'licensed', passed: false });
    go({ kind: 'hub' });
  };

  const fighting = (!!contract && !payout) || (sitting && !hud.over);
  useEffect(() => {
    setBusy(fighting);
    return () => setBusy(false);
  }, [fighting]);

  // Sound: the town's song in Magacia, the battle's on a contract (the boss's when it comes, and the story's great
  // moments their own), and the small sounds of coin, panels and how a contract ended.
  useEffect(() => {
    void loadSoundSettings();
    preloadSfx();
    // (Left playing on the way out: the title screen has a song of its own to go to.)
  }, []);
  const bossFight = !!contract && contract.kind === 'raid' && hud.waves > 0 && hud.wave >= hud.waves;
  const bout = hud.exam?.fight ?? 'none';
  const rivalry = hud.rival?.foe != null;
  const song = telling ? 'after' : hud.mood ? hud.mood : contract?.id === LANTERN_ID || hud.sneaking ? null : contract ? (isKing(contract.id) ? 'king' : contract.id === SUNDERING ? 'sundering' : bossFight || rivalry ? 'boss' : 'battle') : bout === 'duel' ? 'boss' : bout === 'trial' ? 'battle' : 'town';
  useEffect(() => setMusic(song), [song]);
  // (What you're carrying, ready to be heard: each great move has sounds of its own.)
  const heard = voicesOf([specialFor(state.hero.loadout), ...state.hero.loadout.spells, ...duetsIn(state.hero.loadout.spells, state.hero.loadout.staff), hud.beside ? TOGETHER.cut : null]).join();
  useEffect(() => readyVoices(heard ? heard.split(',') : []), [heard]);
  const loot = hud.loot;
  useEffect(() => {
    if (loot > 0) playSfx('coin');
  }, [loot]);
  useEffect(() => {
    if (payout) playSfx(payout.victory ? 'victory' : 'defeat');
  }, [payout]);
  const reading = !!hud.siege?.reading || hud.page !== null;
  useEffect(() => {
    if (panel || wardrobe || reading) playSfx('open');
  }, [panel, wardrobe, reading]);
  useEffect(() => runtime.setState(dressed), [runtime, dressed]);
  const asking = back && !!state.hero.run && mode.kind === 'hub' && held === null && !hud.travel && !payout;
  const paused = !!panel || asking || !!wardrobe || leaving || retreating || reading || held !== null || (mode.kind === 'hub' && !!payout);
  useEffect(() => runtime.pose(!!wardrobe), [runtime, wardrobe]);
  // (For the stall log: what the interface has just done.)
  const cutting = !!hud.cut;
  const travelling = hud.travel;
  const opening = hud.intro;
  useEffect(() => mark(cutting ? 'move-start' : 'move-end'), [cutting]);
  useEffect(() => mark(`travel-${travelling ?? 'none'}`), [travelling]);
  useEffect(() => mark(opening ? 'bars-on' : 'bars-off'), [opening]);
  useEffect(() => mark('new-world'), [world.id]);
  useEffect(() => mark(panel ? 'panel-open' : 'panel-shut'), [panel]);
  useEffect(() => attachKeyboard(runtime), [runtime]);
  useEffect(() => {
    // (Only redrawn when something on it has changed: ten redraws a second of the whole screen is the game's time.)
    let was = '';
    const t = setInterval(() => {
      const next = runtime.hud();
      const is = JSON.stringify(next);
      if (is !== was) {
        was = is;
        setHud(next);
      }
    }, 100);
    return () => clearInterval(t);
  }, [runtime]);

  const forged = isForged(state.hero, staff);
  const enchant = useMemo(() => glowOf(dressed.hero), [dressed.hero]);
  const flies = OUTFITS[outfit].flies ? outfit : undefined;
  const look: Look = useMemo(
    () => ({
      robe,
      orb: ELEMENT_COLOR[STAFFS[staff].element],
      weapon: staff,
      appearance,
      resonance,
      forged,
      enchant,
      flies,
      // (Your side is always blue and theirs red, whoever's flag they march under: who's who at a glance.)
      teams: ['#3f7fe0', '#d8433a'],
    }),
    [robe, staff, appearance, resonance, forged, enchant, flies],
  );
  // Gear changed (in a shop or the wardrobe): the hero is rebuilt in place, the world carries on.
  useEffect(() => runtime.setLook(look), [runtime, look]);
  const spellIcons = hud.spells.map((id) => (id ? SPELL_ICON(id) : null));
  const tags = hud.spells.map((id) => (id ? tagOf(id, hud.power, OUTFITS[outfit].element, hud.lock ? hud.lock.element : hud.facing?.element, hud.weather?.id) : null));
  const peekIcons = hud.peek.map((id) => (id ? SPELL_ICON(id) : null));

  const [padHelp, setPadHelp] = useState(false);
  // (A PS5 controller, or any other: see src/pad.)
  usePad(
    held === null,
    () => ({
      input: runtime.input,
      locked: !!hud.lock,
      clash: hud.clash !== null && !hud.over,
      near: !!hud.near && !contract && !hud.travel,
      noFight: hud.unarmed,
      noDash: hud.noDash,
      quiet: hud.travel !== null || !!hud.cut,
      asked: !!hud.duet?.some((d) => !d.taken),
      lock: () => void (runtime.toggleLock() && tick()),
      pass: (side) => {
        if (!runtime.switchLock(side)) return;
        playSfx('tap', 0.4);
        tick();
      },
      talk: () => hud.near && visit(hud.near),
      push: () => {
        runtime.pushBack();
        playSfx('tap', 0.6);
      },
      hurry: () => runtime.hurryExam(),
    }),
    { camera: () => (wardrobe ? runtime.input : null), help: () => setPadHelp((on) => !on) },
  );
  useEffect(() => runtime.setPaused(paused || padHelp), [runtime, paused, padHelp]);

  // (At the exam, somebody's got something to tell you: there's only that to look at till you've read it.)
  // (And the same in the middle of a truce, with nobody fighting.)
  const spoken = hud.exam?.waits ? hud.exam : hud.rival?.waits ? hud.rival : null;
  const heeding = !!spoken;
  const talking = !!panel && (panel.id === 'arbiter' || panel.id === 'venn' || panel.id === 'tuck' || panel.id === 'seal' || (panel.id === 'reed' && !state.hero.fishing) || (panel.id === 'pet' && mode.kind === 'pets') || LODGE_PANEL.has(panel.id));
  return (
    <View style={styles.root}>
      {/* A new world builds a fresh scene. (Each of these needs a key of its own: two alike and React can leave the old
          world mounted, still running and drawing underneath the new one.) */}
      <GameCanvas key={`${world.id}-${drawn}`} runtime={runtime} look={look} onLoad={loaded} onReady={ready} />
      <DamageNumbers key={`n${world.id}`} runtime={runtime} />
      {!talking && !telling && !heeding && <TouchControls key={`t${world.id}`} input={runtime.input} hud={hud.fishing ? { ...hud, wheel: 0, special: '' } : hud} spellIcons={hud.fishing ? NO_SPELLS : spellIcons} tags={hud.fishing ? undefined : tags} peekIcons={peekIcons} castIcon={hud.fishing ? 'rod_earth' : weaponIcon(STAFFS[staff])} calls={hud.fishing?.does === 'pull'} onTap={(x, y) => runtime.tap(x, y)} onLock={() => runtime.toggleLock()} onFlick={(side) => runtime.switchLock(side)} lookOnly={!!wardrobe} noFight={hud.unarmed} noDash={hud.noDash} />}
      {hud.cut?.name ? <MoveBanner key={hud.cut.key} icon={hud.cut.icon} name={hud.cut.name} note={hud.cut.note} combo={hud.cut.combo} spell={hud.cut.spell} color={hud.cut.color} seconds={hud.cut.dur} hits={hud.cut.hits} dealt={hud.cut.dealt} total={hud.cut.total} /> : null}
      {hud.clash !== null && !hud.over ? <PushBack k={hud.clash} them={contract && isKing(contract.id) ? 'EMERIC' : 'PERRIN'} icon={weaponIcon(STAFFS[staff])} onPush={() => runtime.pushBack()} /> : null}
      {hud.duet && !hud.over ? hud.duet.map((d, i) => <DuetPrompt key={d.key} duet={d} along={d.taken ? 0 : i} onTake={() => runtime.duet(d.key)} />) : null}
      {hud.cut && hud.drawn ? <MyDraw lot={hud.drawn} /> : null}
      {/* (Under the corner buttons, so the exam can still be left.) */}
      {heeding && !paused && !padHelp && !passed && !hud.cut && !hud.over && spoken?.who && (
        <PadLayer>
          <Speech
            dim="transparent"
            who={spoken.who}
            color={spoken.color}
            text={spoken.text ?? ''}
            onPress={() => {
              runtime.hurryExam();
              // (Shown as soon as the world's taken its next step.)
              setTimeout(() => setHud(runtime.hud()), 40);
            }}
          />
        </PadLayer>
      )}
      <PadLayer flat on={!hud.cut}>
      {contract ? !hud.intro && <View pointerEvents={hud.cut ? 'none' : 'box-none'} style={[StyleSheet.absoluteFill, hud.cut && styles.unseen]}><BattleHud hud={hud} hero={dressed.hero} contract={contract} guided={!state.hero.unguided} onGuide={() => dispatch({ type: 'guide' })} onRetreat={() => setRetreating(true)} onHurry={() => runtime.hurryExam()} onTaken={(share, sides) => runtime.take(share, sides)} /></View> : sitting ? hud.exam && !hud.cut && !passed && <ExamHud hud={hud} hero={state.hero} exam={hud.exam} onHurry={() => runtime.hurryExam()} onSkip={() => setLeaving(true)} onTaken={(share, sides) => runtime.take(share, sides)} /> : !hud.travel && !wardrobe && !hud.cut && !talking && !telling && <HubHud away={paused} borrowed={trial?.staff && STAFFS[trial.staff].name} state={state} dispatch={dispatch} hud={hud} school={mode.kind === 'school' ? mode.school : undefined} tower={mode.kind === 'tower'} cellar={mode.kind === 'cellar'} cells={mode.kind === 'cells'} lodge={mode.kind === 'lodge' || mode.kind === 'room' || mode.kind === 'study' || mode.kind === 'pets' ? mode.kind : undefined} onTalk={() => hud.near && visit(hud.near)} onWardrobe={() => setWardrobe('you')} onGuide={() => dispatch({ type: 'guide' })} />}
      </PadLayer>
      <PadLayer>
      {wardrobe && (
        <Inventory
          state={state}
          dispatch={dispatch}
          trial={trial}
          onTrial={setTrial}
          at={wardrobe}
          onAccept={mode.kind === 'hub' ? (...of) => (setTrial(null), setWardrobe(null), accept(...of)) : undefined}
          onPadHelp={() => setPadHelp(true)}
          onLeave={() => router.back()}
          onRedraw={redraw}
          onClose={() => {
            setTrial(null);
            setWardrobe(null);
          }}
        />
      )}
      {panel?.id === 'pet' && mode.kind === 'pets' && (
        <GuestPanel
          hero={state.hero}
          kind={panel.pet!}
          dispatch={dispatch}
          onFuss={() => runtime.fuss(panel.pet)}
          onClose={() => {
            runtime.goUp(null);
            setPanel(null);
          }}
        />
      )}
      {panel?.id === 'tuck' && <TuckPanel hero={state.hero} onView={(c) => runtime.attend(c)} dispatch={dispatch} onDone={() => setPanel(null)} />}
      {panel?.id === 'reed' && <ReedPanel hero={state.hero} onView={(c) => runtime.attend(c)} dispatch={dispatch} onDone={() => setPanel(null)} />}
      {panel?.id === 'pet' && mode.kind !== 'pets' && <PetsPanel hero={state.hero} dispatch={dispatch} onFuss={() => (setPanel(null), runtime.fuss())} onClose={() => setPanel(null)} />}
      {panel?.id === 'rook' && <RookPanel hero={state.hero} dispatch={dispatch} onDone={() => setPanel(null)} />}
      {panel?.id === 'seal' && <CellarPanel hero={state.hero} onView={(c) => runtime.attend(c)} dispatch={dispatch} onAccept={accept} onClose={() => setPanel(null)} />}
      {panel?.id === 'inmate' && (
        <CellsPanel
          hero={state.hero}
          who={panel.who!}
          onView={(c) => runtime.attend(c)}
          onDone={(asked) => {
            if (!asked) return setPanel(null);
            // (Nobody stops down there after that.)
            dispatch({ type: 'questioned' });
            go({ kind: 'hub', from: 'cells' });
          }}
        />
      )}
      {panel?.id === 'arbiter' && <TowerPanel hero={state.hero} onView={(c) => runtime.attend(c)} dispatch={dispatch} onDone={() => setPanel(null)} />}
      {panel?.id === 'venn' && <StudyPanel hero={state.hero} away={panel.away} onView={(c) => runtime.attend(c)} dispatch={dispatch} onCells={() => go({ kind: 'cells', asking: true })} onDone={() => setPanel(null)} />}
      {panel && LODGE_PANEL.has(panel.id) && <LodgePanel key={panel.id} at={panel.id as 'tansy'} hero={state.hero} onView={(c) => runtime.attend(c)} dispatch={dispatch} onDone={() => setPanel(null)} />}
      {panel && panel.id !== 'pet' && panel.id !== 'rook' && panel.id !== 'arbiter' && panel.id !== 'venn' && panel.id !== 'tuck' && panel.id !== 'seal' && panel.id !== 'inmate' && panel.id !== 'reed' && !LODGE_PANEL.has(panel.id) && <StationPanel station={panel} state={state} dispatch={dispatch} onClose={() => setPanel(null)} onAccept={accept} onExam={() => go(examMode())} onTry={(id) => (setTrial({ staff: id }), setPanel(null))} />}
      {asking && !panel && <RunPanel run={state.hero.run!} onGo={() => accept(CONTRACT_BY_ID[STAIR], false, state.hero.run!.from, state.hero.run)} onLater={() => setBack(false)} />}
      {retreating && contract && !hud.over && !payout && (
        <RetreatPanel
          stair={contract.id === STAIR}
          onStay={() => setRetreating(false)}
          onLeave={() => {
            setRetreating(false);
            if (contract.id === STAIR) runtime.comeDown();
            else go({ kind: 'hub' });
          }}
        />
      )}
      {leaving && !passed && <SkipPanel first={world.first} onStay={() => setLeaving(false)} onLeave={leaveExam} />}
      {passed && <LicensePanel hero={state.hero} first={world.first} onDone={() => go({ kind: 'hub' })} />}
      {hud.siege?.reading && !hud.over && <PapersPanel key={hud.siege.reading} which={hud.siege.reading} hero={state.hero} onDone={() => runtime.putAway()} />}
      {hud.choosing && !hud.over && <KingPanel path={hud.choosing} onChoose={(e) => runtime.decide(e)} />}
      {hud.page !== null && !hud.over && <StairPagePanel key={`page${hud.page}`} n={hud.page} onDone={() => runtime.turnPage()} />}
      {hud.tower && <TowerTitle />}
      {hud.climb && !hud.over && !hud.cut && <StairPanel key={`${hud.climb.at}${hud.climb.owed}`} hero={state.hero} climb={hud.climb} onPick={(what) => runtime.pick(what)} />}
      {payout && !telling && <PayoutPanel hero={state.hero} payout={payout} onDone={home} onAfter={afterwards} />}
      {payout?.ended && telling && held === null && <AfterPanel hero={state.hero} ending={payout.ended} onDone={told} />}
      {padHelp && <PadHelp onClose={() => setPadHelp(false)} />}
      </PadLayer>
      <PadCard />
      {hud.tint && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: hud.tint }]} />}
      {(contract?.id === LANTERN_ID || contract?.id === RECORDS || contract?.id === CAUSE.uphold || contract?.id === KING.uphold) && <Dark on={hud.dark} color={contract?.id !== KING.uphold ? '#05060f' : '#fff6e6'} />}
      {contract && <Letterbox on={hud.intro} />}
      {cover && (
        <Animated.View pointerEvents={held !== null ? 'auto' : 'none'} style={[StyleSheet.absoluteFill, { opacity: veil }]}>
          <LoadingScreen kicker={contract && NIGHT_IDS.includes(contract.id) ? (contract.id === RECORDS ? 'At night · with Perrin' : contract.id === BELL ? 'The second day · with Perrin' : contract.id === EMBERS ? 'At night · with Grandmaster Venn' : 'What you’ve found out so far') : contract?.hunt ? 'Side quest · on your own' : contract ? (contract.from ?? `Contract · ${NATIONS[contract.employer].name}`) : sitting || mode.kind === 'tower' ? 'The Concord of Magacia' : mode.kind === 'cells' ? 'Under the castle' : mode.kind === 'cellar' ? 'Under the Concord’s tower' : mode.kind === 'lodge' || mode.kind === 'room' || mode.kind === 'study' ? 'Where the mages for hire live' : mode.kind === 'school' ? `School of ${mode.school}` : 'Mage for hire'} title={contract ? contract.name : sitting ? EXAM.name : mode.kind === 'school' ? MAGIC[mode.school].hall : mode.kind === 'tower' ? 'The Tower' : mode.kind === 'cells' ? 'The Cells' : mode.kind === 'cellar' ? 'The Cellar' : mode.kind === 'lodge' ? 'Lantern House' : mode.kind === 'room' ? 'Your Room' : mode.kind === 'study' ? 'Venn’s Room' : 'Magacia'} note={cover.note} progress={cover.k} tint={mode.kind === 'school' ? ELEMENT_COLOR[mode.school] : look.orb} />
        </Animated.View>
      )}
      <Animated.View pointerEvents="none" style={[styles.whiteout, { opacity: whiteout }]} />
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
  bar: { position: 'absolute', left: 0, right: 0, backgroundColor: '#000' },
  unseen: { opacity: 0 },
  whiteout: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: '#f4ecff' },
});
