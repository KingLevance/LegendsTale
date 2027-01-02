/* The 3D view: an expo-gl surface that three.js draws into, with a frame loop driven by requestAnimationFrame. */
import { ExpoWebGLRenderingContext, GLView } from 'expo-gl';
import React, { memo, useEffect, useRef, useState } from 'react';
import { Animated, PixelRatio, Platform, StyleSheet, Text, View } from 'react-native';
import { soundCost } from '../audio/sound';
import type { ContractDef, Loadout } from '../engine/types';
import { mark, marksBetween } from '../ui/marks';
import { colors, type } from '../ui/theme';
import { warmFxQuietly } from './fxkit';
import { makePet, petModel } from './petlook';
import { loadNewLook } from '../ui/newlook';
import { loadZoom } from '../ui/zoom';
import { CAST_SUITS, CHARACTER_MODELS, inRanks, rosterModels, TOWN_MODELS, YARD_MODELS } from './characters';
import { stairModels } from './climb';
import { huntedIn } from './hunted';
import { duetsIn } from './duets';
import { type ModelName, modelNow, preloadModels, SUMMONED } from './models';
import { type Box, pixelsOf, shrunk, TURNING, upright } from './picture';
import { hurry } from './quick';
import { createRenderer } from './renderer';
import { perfOn, type WorldRuntime } from './runtime';
import { isTrying } from './newlook';
import { heroModels, Look, REED_LOOK, suitsFor, WorldScene } from './scene';
import { specialFor } from './sim';
import { Sitting } from './sitting';

hurry();

const DRAW_SCALE = Platform.OS === 'web' ? 1 : shrunk(PixelRatio.get());

/** How much was being drawn when the last world closed (see WorldScene.pace): a phone that was struggling there isn't made
    to find it out all over again in the next. */
let lastQuality = 0;

/** Who comes when these spells are cast, and when this weapon's special move is used. */
const summonsOf = (l: Loadout): ModelName[] => [...l.spells, specialFor(l), ...duetsIn(l.spells, l.staff)].flatMap((id) => (id && SUMMONED[id]) || []);
/** Everybody in a fight. */
const musterOf = (c: ContractDef, l: Loadout): ModelName[] => [...[...CHARACTER_MODELS, ...rosterModels(c.employer, c.enemy, c.like ?? c.id)].map((m) => inRanks(m)), ...(c.hunt ? [huntedIn(c.hunt.model, c.hunt.name)] : []), ...summonsOf(l)];
/** You're off to a fight: whoever's in it and isn't here yet is begun on now, while the portal's taking you. */
export const setOut = (c: ContractDef, l: Loadout) => void preloadModels(musterOf(c, l), undefined, true);

/** What's being loaded, for a loading screen: how far along (0 to 1) and a line to say so. */
export type LoadStep = (progress: number, note: string) => void;

/** `backdrop`: a world shown behind a menu, so tests aren't handed it; `shift` slides the picture sideways to make room
    for the menu. `onLoad` is told how the loading is going, and `onReady` is called once the first frame is drawn (or
    the world has failed to start, and says so in its place): whoever shows this covers it until then. */
function GameCanvasInner({ runtime, look, backdrop = false, shift = 0, onLoad, onReady }: { runtime: WorldRuntime; look: Look; backdrop?: boolean; shift?: number; onLoad?: LoadStep; onReady?: () => void }) {
  const raf = useRef<number | null>(null);
  const sceneRef = useRef<WorldScene | null>(null);
  const rendererRef = useRef<ReturnType<typeof createRenderer> | null>(null);
  const alive = useRef(true);
  const opened = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [box, setBox] = useState<Box | null>(null);
  // (A phone that's still turning on to its side is given a moment to finish, before the view's made: see picture.ts.)
  const [waited, setWaited] = useState(Platform.OS === 'web');
  useEffect(() => {
    const t = setTimeout(() => setWaited(true), TURNING);
    return () => clearTimeout(t);
  }, []);
  const laid = useRef<Box | null>(null);
  const [made, setMade] = useState(false);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (raf.current !== null) cancelAnimationFrame(raf.current);
      mark('3d-closed');
      sceneRef.current?.dispose();
      // (Nothing left holding on to it: whoever still has the runtime hasn't the whole world with it.)
      sceneRef.current = null;
      try {
        rendererRef.current?.dispose();
      } catch {
        // (It's going anyway.)
      }
      rendererRef.current = null;
      runtime.setProjector(null, 1);
    };
  }, [runtime]);

  const onContextCreate = async (gl: ExpoWebGLRenderingContext) => {
    // How big the picture is now. (On a phone, `gl` only knows how big it was to begin with.)
    const size = () => (Platform.OS === 'web' || !laid.current ? { w: gl.drawingBufferWidth, h: gl.drawingBufferHeight } : pixelsOf(laid.current, PixelRatio.get()));
    const born = (globalThis as { performance?: { now?: () => number } }).performance?.now?.() ?? Date.now();
    setMade(true); // (There to stay, now, whichever way the phone's turned.)
    if (!backdrop) mark('3d-opened');
    await Promise.all([loadNewLook(), loadZoom()]);
    if (!backdrop) runtime.stand();
    if (!alive.current) return;
    // The characters load first (quickly after the first time); if they take too long, the simple figures stand in.
    // (With them, the soldiers of whichever nations are fighting this battle, and the dead of wherever a raid is.)
    const c = runtime.sim.battle?.contract;
    // (Each step is said before it's begun, and the screen given a moment to show it: the building is done in one go.)
    const step = (k: number, note: string) => {
      onLoad?.(k, note);
      return new Promise<void>((r) => requestAnimationFrame(() => setTimeout(r, 0)));
    };
    const fail = (e: unknown) => {
      setError(e instanceof Error ? e.message : String(e));
      if (!opened.current) onReady?.();
      opened.current = true;
    };
    const quiet = c ? 'Mustering the armies…' : runtime.sim.arena.cellar || runtime.sim.arena.cells ? 'Going down the stairs…' : runtime.sim.arena.tower ? 'Climbing the stairs…' : runtime.sim.den ? 'Finding the pets…' : runtime.sim.arena.school ? 'Finding a seat…' : 'Waking the townsfolk…';
    onLoad?.(0.05, quiet);
    // (Only a fight waits for what the hero's spells call up, or the weapon's special move: each is most of a second to
    // unpack on a phone, and somebody carrying the greatest of them had to sit through five before they saw the title.)
    const summons = summonsOf(runtime.loadout);
    // (On the King's Stair, whoever's on the next few steps; the rest come in while you're fighting those.)
    const climb = runtime.sim.battle?.climb;
<<<<<<< ours
    const wanted = c ? [...musterOf(c, runtime.loadout), ...(climb ? stairModels(climb.at, 3).map((m) => inRanks(m, true)) : []), ...(runtime.firstSight() ? (['mEchoes'] as const) : [])] : [...TOWN_MODELS, ...(!backdrop && runtime.sim.units.length ? YARD_MODELS.map((m) => inRanks(m)) : [])];
=======
    const wanted = c ? [...musterOf(c, runtime.loadout), ...(climb ? stairModels(climb.at, 3) : []), ...(runtime.firstSight() ? (isTrying() ? (['mEchoes', 'mEchoesNew'] as const) : (['mEchoes'] as const)) : [])] : [...TOWN_MODELS, ...(!backdrop && runtime.sim.units.length ? YARD_MODELS.map(inRanks) : [])];
>>>>>>> theirs
    // (And in the Pet Room, whoever's in there, and who looks after them.)
    if (runtime.sim.arena.dock) wanted.push(REED_LOOK.outfit);
    if (runtime.sim.den) wanted.push('vampire', ...runtime.sim.den.guests.map((g) => petModel(g.m.kind, g.m.age)));
    // (Behind the title nobody's near enough for what they've on to be waited for: they're in plain robes until the game's begun.)
    const suits = suitsFor(runtime.sim);
    const models = preloadModels(['places', ...wanted, ...(backdrop ? suits.filter((n) => !CAST_SUITS.includes(n)) : suits), ...heroModels(runtime.look ?? look)], (n, of) => alive.current && onLoad?.(0.05 + (0.5 * n) / of, quiet));
    await Promise.race([models, new Promise((r) => setTimeout(r, 20000))]);
    // (The rest come in behind the game: what's about in the town first, then what's likeliest to be wanted next. Not the clothes of
    // people who aren't in this fight: there's a hundred megabytes of them, and the town waits for its own.)
    void models.then(warmFxQuietly).then(() => preloadModels([...(backdrop ? suits : []), ...(climb ? stairModels(climb.at + 3, 2) : []), 'mAnimals', ...YARD_MODELS.map((m) => inRanks(m)), ...summons, ...CHARACTER_MODELS.map((m) => inRanks(m)), ...(isTrying() && !c ? CAST_SUITS : []), inRanks('paladin'), ...Object.values(SUMMONED).flat()], undefined, true));
    if (!alive.current) return;
    await step(0.72, c ? 'Raising the battlefield…' : runtime.sim.den ? 'Making eight beds…' : runtime.sim.arena.school || runtime.sim.arena.tower || runtime.sim.arena.cellar || runtime.sim.arena.cells ? 'Lighting the candles…' : 'Raising Magacia…');
    if (!alive.current) return;
    try {
      let { w, h } = size();
      const renderer = (rendererRef.current = createRenderer(gl, w, h));
      const ws = new WorldScene(runtime.sim, runtime.look ?? look, w, h, backdrop);
      sceneRef.current = ws;
      // Nothing should stall the first time it's shown (least of all in the middle of a special move).
      // (A phone's graphics run on a thread of their own, a queue behind the game: `wait` holds the game until that
      // thread has done all it was handed. Without it nothing here could tell how long the graphics really took.)
      const flushEXP = (gl as unknown as { flushEXP?: () => void }).flushEXP;
      // On a phone the drawing runs on a graphics thread of its own; flushEXP holds the game until that thread has
      // taken in everything handed to it, so the game never runs more than a frame ahead of it. (Not glFinish: waiting
      // for the chip itself as well, as tried, stops the game and the chip working at the same time, and every frame
      // then came within a whisker of missing the screen's refresh.)
      const wait = Platform.OS !== 'web' && typeof flushEXP === 'function' ? () => flushEXP.call(gl) : null;
      if (!backdrop) {
        await step(0.9, 'Readying your spells…');
        if (!alive.current) return;
        await ws.callPets(runtime.sim);
        if (!alive.current) return;
        ws.prewarm(renderer, !!runtime.sim.battle, runtime.sim, runtime.needs());
        wait?.();
      }
      onLoad?.(1, '');
      let lookVersion = runtime.lookVersion;
      let shifted = runtime.shift ?? shift;
      if (shifted) ws.setShift(shifted);
      const project = (x: number, y: number, z: number) => ws.project(x, y, z);
      runtime.setProjector(project, w / h);
      // Automated browser tests can reach the running game.
      const hook = globalThis as { __LEGENDSTALE_TEST__?: boolean; __runtime?: WorldRuntime; __backdrop?: WorldRuntime; __scene?: WorldScene };
      if (hook.__LEGENDSTALE_TEST__) {
        if (backdrop) hook.__backdrop = runtime;
        else {
          hook.__runtime = runtime;
          hook.__scene = ws;
          (hook as { __renderer?: unknown }).__renderer = renderer;
          (hook as { __makePet?: unknown }).__makePet = makePet;
        }
      }
      let first = true;
      const sitting = new Sitting();
      // How the phone is keeping up: what each part of a frame costs, and (in battle) less drawn if it can't.
      const clock = (): number => (globalThis as { performance?: { now?: () => number } }).performance?.now?.() ?? Date.now();
      const governed = !backdrop && (!hook.__LEGENDSTALE_TEST__ || !!(hook as { __GOVERN?: boolean }).__GOVERN);
      if (governed && lastQuality) ws.setQuality(lastQuality);
      const cost = { n: 0, sim: 0, scene: 0, draw: 0, gpu: 0, since: clock() };
      let lastTick = clock();
      // Frame pacing. `lastTick` is when the last picture was due (on the screen's own beat, not when its turn
      // happened to come); `lastReal` is when it was actually begun; `pace` is the usual time between pictures, lately.
      let lastReal = lastTick;
      let pace = 1 / 60;
      let odd = 0;
      // A picture drawn but not yet handed over, and when a screen tick last fell between two pictures (a 120-a-second
      // screen, drawn to at sixty).
      let pending = false;
      let between = -1e9;
      // The stall log: every time the picture stood still for an eighth of a second or more, how long and what the game
      // was doing (its own battle, scene or drawing step, the sound player, or something outside the frame: loading,
      // the screen's own redraw). The worst few of the last while show on the readout.
      const stalls: { ms: number; at: number; why: string }[] = [];
      const done = { sim: 0, scene: 0, draw: 0, gpu: 0 };
      let jsStallAt = 0;
      let frames = 0;
      const stalled = (ms: number, why: string, at: number) => {
        stalls.push({ ms, at, why });
        while (stalls.length > 12 || (stalls.length && at - stalls[0].at > 45000)) stalls.shift();
      };
      soundCost();
      // The screen's own thread (which shows each finished picture) can stall too, with the game none the wiser. Its
      // pulse: a tenth-of-a-second animation run entirely on that thread, over and over; one that comes back late was
      // held up there.
      if (!backdrop && Platform.OS !== 'web') {
        const pulse = new Animated.Value(0);
        const beat = () => {
          if (!alive.current || sceneRef.current !== ws) return;
          // (Only while the readout is up: it's a measuring tool, and costs a little itself.)
          if (!perfOn()) {
            setTimeout(beat, 500);
            return;
          }
          const began = clock();
          try {
            pulse.setValue(0);
            const ran = frames;
            Animated.timing(pulse, { toValue: 1, duration: 100, useNativeDriver: true }).start(() => {
              const now = clock();
              const late = now - began - 100;
              // (With how many pictures the game drew meanwhile, and what the interface had just done.)
              if (late >= 125 && late < 20000 && now - jsStallAt > late + 250) {
                const why = marksBetween(began - 400, began + 250);
                stalled(late, `screen ${frames - ran}f${why.length ? ' ←' + why.join(',') : ''}`, now);
              }
              beat();
            });
          } catch {
            // (No such animation on this device: the pulse isn't taken.)
          }
        };
        beat();
      }
      const frame = () => {
        try {
          const t0 = clock();
          // The picture drawn last tick is handed to the screen now (see below).
          if (pending) {
            pending = false;
            gl.endFrameEXP();
          }
          // Sixty pictures a second on a screen that asks for a hundred and twenty: every other tick. A tick counts as
          // the one in between by when the last picture was due, so one that arrives late (the game was still busy)
          // isn't mistaken for the next picture's.
          if (!first && t0 - lastTick < 13) {
            between = t0;
            raf.current = requestAnimationFrame(frame);
            return;
          }
          const took = t0 - lastReal;
          lastReal = t0;
          // The world moves on by the usual gap between pictures, not by each gap as measured: the screen shows them
          // evenly spaced, and a millisecond of wobble in the measuring would show as a shudder in everything moving.
          // (A gap well off the usual, a dropped picture or a stall, counts as itself; never more than a tenth of a second.)
          const raw = Math.min(0.1, took / 1000);
          let dt = raw;
          if (Math.abs(raw - pace) <= pace * 0.25) {
            pace += (raw - pace) * 0.1;
            dt = pace;
            odd = 0;
            const due = lastTick + pace * 1000;
            lastTick = due + (t0 - due) * 0.1;
          } else {
            if (++odd >= 4) {
              pace = raw;
              odd = 0;
            }
            lastTick = t0;
          }
          const sound = soundCost();
          if (first) stalled(t0 - born, 'load', t0);
          else if (took >= 125 && took < 20000) {
            const other = took - done.sim - done.scene - done.draw - done.gpu;
            const parts: [string, number][] = [['battle', done.sim], ['scene', done.scene], ['draw', done.draw], ['gpu', done.gpu], ['other', other]];
            parts.sort((a, b) => b[1] - a[1]);
            stalled(took, sound > took * 0.4 ? 'sound' : parts[0][0], t0);
            jsStallAt = t0;
          }
          if (governed) {
            ws.pace(took, !runtime.paused && !runtime.sim.player.travel, done.sim + done.scene + done.draw + done.gpu);
            lastQuality = ws.qualityLevel;
          }
          runtime.frame(dt);
          const t1 = clock();
          const is = size();
          if (is.w !== w || is.h !== h) {
            ({ w, h } = is);
            mark('3d-resized');
            renderer.setSize(w, h, false);
            ws.resize(w, h);
            runtime.setProjector(project, w / h);
          }
          // A new look for the hero, or a new framing (the wardrobe), as the runtime asks.
          // (An outfit or a hat not worn before is fetched first, and put on when it's here: a moment later.)
          if (runtime.lookVersion !== lookVersion) {
            const version = (lookVersion = runtime.lookVersion);
            const next = runtime.look;
            const dress = () => alive.current && next && runtime.lookVersion === version && ws.setLook(next);
            if (heroModels(next).every((m) => modelNow(m))) dress();
            else void preloadModels(heroModels(next), undefined, true).then(dress);
          }
          const want = runtime.shift ?? shift;
          if (want !== shifted) {
            shifted = want;
            ws.setShift(want);
          }
          ws.marked = runtime.marked;
          ws.busy = runtime.busy;
          ws.sides = runtime.sides;
          ws.update(runtime.sim, runtime.input, runtime.aim, runtime.paused && !runtime.posing && !runtime.sim.council && !runtime.sim.aloft ? 0 : dt, runtime.way());
          // The last frame finished on the chip before this one is handed over: at most one ever waiting, so what's on
          // the screen is never more than a frame behind. (The world was moved on meanwhile, while the chip drew.)
          const t2 = clock();
          wait?.();
          const t3 = clock();
          ws.render(renderer);
          sitting.step(ws, renderer, runtime.sim, dt);
          // On a 120-a-second screen the picture is handed over on the tick in between, not the moment it's drawn. The
          // screen takes whatever is finished at each of its ticks; a picture that finishes right about on one (as a
          // light scene's does: the town) lands just before it one time and just after the next, and is shown a tick
          // early, then a tick late: a judder at a perfect sixty a second. Handed over on the in-between tick, it
          // finishes mid-way to the next and always makes the same one.
          if (t0 - between < 250) pending = true;
          else gl.endFrameEXP();
          frames++;
          const t4 = clock();
          cost.sim += done.sim = t1 - t0;
          cost.scene += done.scene = t2 - t1;
          cost.gpu += done.gpu = t3 - t2;
          cost.draw += done.draw = t4 - t3;
          if (++cost.n >= 30) {
            if (!backdrop) runtime.perf = { fps: Math.round((cost.n * 1000) / Math.max(1, t4 - cost.since)), sim: cost.sim / cost.n, scene: cost.scene / cost.n, draw: cost.draw / cost.n, gpu: cost.gpu / cost.n, quality: ws.qualityLevel, stalls: [...stalls].sort((a, b) => b.ms - a.ms).slice(0, 4).map((x) => `${Math.round(x.ms)} ${x.why}`).join(' · ') };
            cost.n = cost.sim = cost.scene = cost.draw = cost.gpu = 0;
            cost.since = t4;
          }
          if (first) {
            first = false;
            opened.current = true;
            onReady?.();
          }
          raf.current = requestAnimationFrame(frame);
        } catch (e) {
          fail(e);
        }
      };
      raf.current = requestAnimationFrame(frame);
    } catch (e) {
      fail(e);
    }
  };

  return (
    <>
      <View style={StyleSheet.absoluteFill} onLayout={(e) => {
        mark('3d-layout');
        laid.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height };
        setBox(laid.current);
      }}>
        {/* Drawn a little smaller on the sharpest screens and stretched to fit: over a million fewer pixels a frame, and
            nothing the eye can tell apart at arm's length. (Scaled about its middle, so it's set in by half the saving.) */}
        {box && (made || waited || !upright(box)) && <GLView style={DRAW_SCALE === 1 ? StyleSheet.absoluteFill : { position: 'absolute', left: (box.w - box.w / DRAW_SCALE) / 2, top: (box.h - box.h / DRAW_SCALE) / 2, width: box.w / DRAW_SCALE, height: box.h / DRAW_SCALE, transform: [{ scale: DRAW_SCALE }] }} onContextCreate={onContextCreate} msaaSamples={4} />}
      </View>
      {error && (
        <View style={styles.error} pointerEvents="none">
          <Text style={styles.errorTitle}>The 3D world couldn’t start</Text>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  error: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.bg },
  errorTitle: { ...type.title, color: colors.text, marginBottom: 8 },
  errorText: { ...type.body, color: colors.muted, textAlign: 'center' },
});

/** Never re-renders from its parent: the runtime drives every frame. (Give it a new `key` for a new world.) */
export const GameCanvas = memo(GameCanvasInner, () => true);
