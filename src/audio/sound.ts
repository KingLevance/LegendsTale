/* Sound: the effects and the music (see files.ts for where each comes from), played with expo-audio.
   An app built before sound existed has no audio module inside it: then nothing plays and nothing breaks, until the
   new build is installed. Volumes are the player's own and kept on the device. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { MUSIC_FILES, MusicId, SFX_FILES, SfxId, VOICE_FILES } from './files';

export type { MusicId, SfxId };

interface Player {
  play(): void;
  pause(): void;
  seekTo(seconds: number): Promise<void>;
  remove(): void;
  volume: number;
  loop: boolean;
  playing: boolean;
  isLoaded?: boolean;
}
interface AudioLib {
  createAudioPlayer(source: number, options?: { updateInterval?: number; downloadFirst?: boolean; keepAudioSessionActive?: boolean }): Player;
  setAudioModeAsync(mode: { playsInSilentMode?: boolean; interruptionMode?: string; shouldPlayInBackground?: boolean }): Promise<void>;
}

let lib: AudioLib | null | undefined;
/** expo-audio, if this build of the app has it. */
function audio(): AudioLib | null {
  if (lib !== undefined) return lib;
  lib = null;
  try {
    if (Platform.OS !== 'web') {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { requireOptionalNativeModule } = require('expo') as { requireOptionalNativeModule: (n: string) => unknown };
      if (!requireOptionalNativeModule('ExpoAudio')) return null;
    }
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    lib = require('expo-audio') as AudioLib;
    void lib.setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false }).catch(() => {});
  } catch {
    lib = null;
  }
  return lib;
}

/** Whether this build can play sound at all. */
export function soundAvailable(): boolean {
  return audio() !== null;
}

/**
 * Each sound file is made ready (its type known, copied somewhere local) before it plays: iOS's player won't load a
 * file it can't tell the type of.
 *
 * And the phone's sound session is kept open between sounds. Left to itself the player closes it whenever nothing is
 * playing and opens it again for the next sound, and iOS holds the whole game still while it does either (up to a
 * second or two at a time: the freezes as a fight began and as a special move started).
 */
const PLAYER_OPTIONS = { updateInterval: 1000, downloadFirst: true, keepAudioSessionActive: true };

// How long the game has been held up asking for sounds, since it was last asked (see the stall log in GameCanvas).
let spent = 0;
const clock = (): number => (globalThis as { performance?: { now?: () => number } }).performance?.now?.() ?? Date.now();
/** Milliseconds spent inside the sound player since the last call. */
export function soundCost(): number {
  const s = spent;
  spent = 0;
  return s;
}

let lastError: string | null = null;

/** What the Settings page says about sound: can this copy of the app play it, and did anything go wrong. */
export function soundStatus(): { available: boolean; error: string | null } {
  return { available: soundAvailable(), error: lastError };
}

/**
 * Play a test chime, then check a moment later that it really loaded: 'ok', 'missing' (this copy of the app has no
 * audio inside it), or what went wrong.
 */
export function testSound(): Promise<'ok' | 'missing' | string> {
  const a = audio();
  if (!a) return Promise.resolve('missing');
  if (settings.sfx <= 0) setSoundSettings({ sfx: 0.9 });
  lastPlayed.delete('victory');
  playSfx('victory');
  return new Promise((resolve) => {
    setTimeout(() => {
      const p = pools.get((SFX_FILES.victory as readonly number[])[0]);
      const player = p?.players[0];
      if (lastError) resolve(lastError);
      else if (player && player.isLoaded === false) resolve('The sound file did not load.');
      else resolve('ok');
    }, 1500);
  });
}

// ---------------------------------------------------------------- volumes

export interface SoundSettings {
  music: number;
  sfx: number;
  /** The phone's own shaking (see haptics.ts): 0 is off. */
  buzz: number;
}
const KEY = 'legendstale.sound';
let settings: SoundSettings = { music: 0.75, sfx: 1, buzz: 1 };
export const buzzing = () => settings.buzz > 0;
const listeners = new Set<(s: SoundSettings) => void>();
let loaded = false;

export function loadSoundSettings(): Promise<void> {
  if (loaded) return Promise.resolve();
  loaded = true;
  return AsyncStorage.getItem(KEY)
    .then((raw) => {
      if (!raw) return;
      const s = JSON.parse(raw) as Partial<SoundSettings>;
      settings = { music: clamp01(s.music ?? settings.music), sfx: clamp01(s.sfx ?? settings.sfx), buzz: clamp01(s.buzz ?? 1) };
      listeners.forEach((l) => l(settings));
      applyMusicVolume();
    })
    .catch(() => {});
}

export function setSoundSettings(next: Partial<SoundSettings>) {
  settings = { ...settings, ...next };
  listeners.forEach((l) => l(settings));
  applyMusicVolume();
  void AsyncStorage.setItem(KEY, JSON.stringify(settings)).catch(() => {});
}

export function useSoundSettings(): SoundSettings {
  const [s, set] = useState(settings);
  useEffect(() => {
    listeners.add(set);
    void loadSoundSettings();
    return () => {
      listeners.delete(set);
    };
  }, []);
  return s;
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, Number.isFinite(x) ? x : 1));

// ---------------------------------------------------------------- effects

/** How loud each effect sits in the mix. */
const GAIN: Record<SfxId, number> = {
  swing: 0.32,
  swing_heavy: 0.5,
  cast_whoosh: 0.4,
  hit: 0.5,
  hit_spell: 0.6,
  hit_heavy: 0.7,
  hurt: 0.7,
  block: 0.5,
  clang_big: 0.5,
  arrive: 0.95,
  unfurl: 0.7,
  splash: 0.55,
  wade: 0.3,
  chain: 0.45,
  ringthrow: 0.4,
  ringcatch: 0.5,
  rootcreak: 0.45,
  slam: 0.6,
  finisher: 0.85,
  thunder: 0.7,
  drum: 0.6,
  boom: 0.65,
  explosion: 0.6,
  blast_fire: 0.7,
  blast_frost: 0.65,
  blast_storm: 0.7,
  blast_arcane: 0.65,
  blast_earth: 0.7,
  blast_wind: 0.6,
  blast_shadow: 0.7,
  blast_light: 0.6,
  rumble: 0.45,
  swarm: 0.32,
  burrow: 0.6,
  rain: 0.4,
  charge: 0.45,
  portal_open: 0.8,
  dive: 0.45,
  gather: 0.55,
  appear: 0.6,
  poof: 0.5,
  blink: 0.5,
  pickup: 0.4,
  shimmer: 0.5,
  coin: 0.45,
  tap: 0.5,
  open: 0.55,
  equip: 0.5,
  victory: 0.8,
  defeat: 0.7,
  bell: 0.9,
  page: 0.5,
  bow: 0.4,
  cast_fire: 0.6,
  cast_ice: 0.55,
  cast_lightning: 0.45,
  cast_dark: 0.6,
  cast_light: 0.55,
  cast_wind: 0.55,
};

/** How many of one effect can overlap (each is its own player). */
const VOICES: Partial<Record<SfxId, number>> = { swing: 2, hit: 3, hit_spell: 2, block: 2, tap: 2 };
/** The shortest gap before the same effect plays again, in ms: a burst of hits in one frame sounds as one. */
const GAP_MS = 45;
/** At most this many effects start within a tenth of a second. */
const BURST = 4;

interface Pool {
  players: Player[];
  next: number;
}
const pools = new Map<number, Pool>();
const lastPlayed = new Map<SfxId, number>();
const recent: number[] = [];

function pool(id: SfxId, src: number, a: AudioLib): Pool {
  let p = pools.get(src);
  if (!p) {
    p = { players: [], next: 0 };
    const n = VOICES[id] ?? 1;
    for (let i = 0; i < n; i++) p.players.push(a.createAudioPlayer(src, PLAYER_OPTIONS));
    pools.set(src, p);
  }
  return p;
}

// On the web, a sound cut short as it starts (the next one of its kind comes along, or the music changes) is reported by
// the browser as an error nobody caught. It isn't one.
const web = globalThis as unknown as { addEventListener?: (type: string, fn: (e: { reason?: { message?: string }; preventDefault(): void }) => void) => void };
if (typeof web.addEventListener === 'function') {
  web.addEventListener('unhandledrejection', (e) => {
    if (/play\(\) request was interrupted/.test(String(e.reason?.message))) e.preventDefault();
  });
}

/** Play an effect. `vol` 0..1 on top of its own level (distance, how big the hit was). */
export function playSfx(id: SfxId, vol = 1) {
  const a = audio();
  if (!a || settings.sfx <= 0 || vol <= 0.02 || suspended) return;
  const now = Date.now();
  if (now - (lastPlayed.get(id) ?? 0) < GAP_MS) return;
  while (recent.length && now - recent[0] > 100) recent.shift();
  if (recent.length >= BURST) return;
  // (Under a great blow, and in the beat before it, everything else keeps its voice down.)
  if (now < hushed.till) vol *= hushed.to;
  lastPlayed.set(id, now);
  recent.push(now);
  const began = clock();
  try {
    const takes = SFX_FILES[id] as readonly number[];
    const p = pool(id, takes[Math.floor(Math.random() * takes.length)], a);
    const player = p.players[p.next];
    p.next = (p.next + 1) % p.players.length;
    player.volume = Math.min(1, GAIN[id] * vol * settings.sfx);
    void player.seekTo(0).catch(() => {});
    player.play();
  } catch (e) {
    // A sound that won't play is never worth a crash (but say so on the Settings page).
    lastError = e instanceof Error ? e.message : String(e);
  }
  spent += clock() - began;
}

/** Load the effects ahead of time, so the first swing (or the first cast of a move) isn’t held up while its file opens. */
export function preloadSfx() {
  const a = audio();
  if (!a) return;
  // The everyday ones first, then every other (each move's), so none stalls the game opening its file mid-fight.
  const first: SfxId[] = ['tap', 'open', 'swing', 'hit', 'block', 'cast_whoosh', 'hit_spell', 'hurt', 'portal_open', 'dive', 'slam'];
  const ids: SfxId[] = [...first, ...(Object.keys(SFX_FILES) as SfxId[]).filter((id) => !first.includes(id))];
  let k = 0;
  // A few at a time, so the world's first frames aren't held up.
  const tick = () => {
    const began = clock();
    for (let i = 0; i < 3 && k < ids.length; i++, k++) {
      const id = ids[k];
      try {
        for (const src of SFX_FILES[id] as readonly number[]) pool(id, src, a);
      } catch {
        return;
      }
    }
    // Then the songs a fight will want, so the first battle doesn't open one as it begins.
    if (k >= ids.length) {
      try {
        for (const id of EVERYDAY) {
          if (tracks.has(id)) continue;
          const player = a.createAudioPlayer(MUSIC_FILES[id] as number, PLAYER_OPTIONS);
          player.loop = true;
          player.volume = 0;
          tracks.set(id, { id, player, level: 0, target: 0 });
        }
      } catch {
        // ignore
      }
    }
    spent += clock() - began;
    if (k < ids.length) setTimeout(tick, 120);
  };
  setTimeout(tick, 300);
}

// ---------------------------------------------------------------- the great moves' own

const voices = new Map<string, { rise: Player; hit: Player }>();
const RISE_GAIN = 0.75;
const hushed = { till: 0, to: 1 };
/** Everything else down to `to` for `ms`. */
function hush(ms: number, to: number) {
  hushed.till = Date.now() + ms;
  hushed.to = to;
}

function voice(id: string, a: AudioLib) {
  let v = voices.get(id);
  if (!v && VOICE_FILES[id]) voices.set(id, (v = { rise: a.createAudioPlayer(VOICE_FILES[id].rise, PLAYER_OPTIONS), hit: a.createAudioPlayer(VOICE_FILES[id].hit, PLAYER_OPTIONS) }));
  return v;
}

let wanted: string[] = [];
/** Have these moves' sounds ready to play (what you're carrying), and let go of any others. */
export function readyVoices(ids: string[]) {
  const a = audio();
  if (!a) return;
  wanted = ids;
  for (const [id, v] of voices) {
    if (ids.includes(id)) continue;
    voices.delete(id);
    try {
      v.rise.remove();
      v.hit.remove();
    } catch {
      // ignore
    }
  }
  // (One at a time, so nothing's held up.)
  const next = () => {
    const id = wanted === ids ? ids.find((i) => !voices.has(i) && VOICE_FILES[i]) : undefined;
    if (!id) return;
    const began = clock();
    try {
      voice(id, a);
    } catch {
      return;
    }
    spent += clock() - began;
    setTimeout(next, 150);
  };
  setTimeout(next, 400);
}

/** A great move's rise, the beat of quiet after it (`hold`, in seconds), and its blow. The music makes way for all three. */
export function playVoice(id: string, part: 'rise' | 'hush' | 'hit', hold = 0) {
  const a = audio();
  if (!a || suspended) return;
  if (part === 'hush') {
    hush(hold * 1000 + 80, 0.25);
    return duck(0, hold + 0.1);
  }
  const began = clock();
  try {
    const v = voice(id, a);
    if (v && settings.sfx > 0) {
      if (part === 'hit' && v.rise.playing) v.rise.pause();
      const p = v[part];
      p.volume = Math.min(1, (part === 'rise' ? RISE_GAIN : 1) * settings.sfx);
      void p.seekTo(0).catch(() => {});
      p.play();
    }
  } catch (e) {
    lastError = e instanceof Error ? e.message : String(e);
  }
  spent += clock() - began;
  if (part === 'rise') duck(0.45, hold);
  else {
    hush(260, 0.35);
    duck(0.12, 1.1);
  }
}
/** The move's over (or was cut short): nothing goes on rising. */
export function endVoice(id: string) {
  const v = voices.get(id);
  try {
    if (v?.rise.playing) v.rise.pause();
  } catch {
    // ignore
  }
}

// ---------------------------------------------------------------- music

/** The music's own quiet, under a great move: how loud it is now, where it's going, and till when. */
const ducked = { level: 1, to: 1, till: 0 };
function duck(to: number, seconds: number) {
  ducked.to = to;
  ducked.till = Date.now() + seconds * 1000;
  if (current && !fader) fader = setInterval(fade, 50);
}

interface Track {
  id: MusicId;
  player: Player;
  /** Current fade level 0..1 and where it's heading. */
  level: number;
  target: number;
  retryAt?: number;
}
const tracks = new Map<MusicId, Track>();
let current: MusicId | null = null;
let fader: ReturnType<typeof setInterval> | null = null;
let suspended = false;

/** How loud each song sits. */
const MUSIC_GAIN: Record<MusicId, number> = { town: 0.55, battle: 0.5, boss: 0.55, sundering: 0.55, king: 0.6, king2: 0.62, king3: 0.65, memory: 0.5, after: 0.5, sneak: 0.5 };
/** The ones to have ready from the start. (The rest are each for one part of the story, and loaded when it comes.) */
const EVERYDAY: MusicId[] = ['town', 'battle', 'boss'];
/** Songs that start from the top every time (the rest pick up where they left off). */
const RESTART: Partial<Record<MusicId, boolean>> = { battle: true, boss: true, sundering: true, king: true, king2: true, king3: true, memory: true, after: true, sneak: true };
const FADE_SECONDS: Record<MusicId, number> = { town: 2.5, battle: 1.2, boss: 0.6, sundering: 1.2, king: 0.4, king2: 0.8, king3: 0.8, memory: 3, after: 2.5, sneak: 2 };

/** Change the music (null for silence): the old song fades out as the new one fades in. */
export function setMusic(id: MusicId | null) {
  if (id === current) return;
  current = id;
  const a = audio();
  if (!a) return;
  const began = clock();
  try {
    for (const t of tracks.values()) t.target = 0;
    if (id) {
      let t = tracks.get(id);
      if (!t) {
        const player = a.createAudioPlayer(MUSIC_FILES[id] as number, PLAYER_OPTIONS);
        player.loop = true;
        player.volume = 0;
        t = { id, player, level: 0, target: 0 };
        tracks.set(id, t);
      }
      t.target = 1;
      if (!t.player.playing && !suspended && settings.music > 0) {
        if (RESTART[id] && t.level <= 0.01) void t.player.seekTo(0).catch(() => {});
        t.player.play();
      }
    }
  } catch {
    return;
  }
  spent += clock() - began;
  if (!fader) fader = setInterval(fade, 50);
  unlockWeb();
}

/** A browser won't start sound until the page is touched: start the music on the first touch. */
let unlocking = false;
function unlockWeb() {
  if (Platform.OS !== 'web' || unlocking || typeof document === 'undefined') return;
  unlocking = true;
  const go = () => {
    document.removeEventListener('pointerdown', go);
    document.removeEventListener('keydown', go);
    const t = current ? tracks.get(current) : undefined;
    try {
      if (t && !suspended) t.player.play();
    } catch {
      // ignore
    }
  };
  document.addEventListener('pointerdown', go);
  document.addEventListener('keydown', go);
}

function fade() {
  const began = clock();
  let busy = false;
  // (Down out of the way at once; back over a second and a half.)
  const to = Date.now() < ducked.till ? ducked.to : 1;
  ducked.level = ducked.level > to ? Math.max(to, ducked.level - 0.25) : Math.min(to, ducked.level + 0.035);
  if (ducked.level !== 1 || Date.now() < ducked.till) busy = true;
  for (const t of tracks.values()) {
    // Every change moves at the pace of the song coming in: a fight cuts in fast, the calm drifts back slowly.
    const rate = 0.05 / FADE_SECONDS[current ?? t.id];
    if (t.level < t.target) t.level = Math.min(t.target, t.level + rate);
    else if (t.level > t.target) t.level = Math.max(t.target, t.level - rate);
    if (t.level !== t.target) busy = true;
    // A song still being made ready when it was asked for starts once it's loaded (tried once a second).
    if (t.target > 0 && !t.player.playing && !suspended && settings.music > 0) {
      busy = true;
      const now = Date.now();
      if (now >= (t.retryAt ?? 0)) {
        t.retryAt = now + 1000;
        try {
          t.player.play();
        } catch {
          // ignore
        }
      }
    }
    try {
      t.player.volume = t.level * MUSIC_GAIN[t.id] * settings.music * ducked.level;
      if (t.level <= 0 && t.player.playing) t.player.pause();
    } catch {
      // ignore
    }
  }
  if (!busy && fader) {
    clearInterval(fader);
    fader = null;
  }
  spent += clock() - began;
}

function applyMusicVolume() {
  for (const t of tracks.values()) {
    try {
      t.player.volume = t.level * MUSIC_GAIN[t.id] * settings.music;
      // (Music switched off isn't played at all, rather than played silently; switched back on, the song picks up.)
      if (settings.music <= 0 && t.player.playing) t.player.pause();
      else if (settings.music > 0 && t.id === current && !t.player.playing && !suspended) t.player.play();
    } catch {
      // ignore
    }
  }
}

/** Everything stopped and let go of, before the app restarts itself into an update. The players belong to the phone
    and not to the script: a song left playing goes on playing under the one the fresh start begins. Returns what
    puts the music back, should the restart not happen after all. */
export function silenceForRestart(): () => void {
  const was = current;
  current = null;
  if (fader) clearInterval(fader);
  fader = null;
  const drop = (p: Player) => {
    try {
      p.pause();
      p.remove();
    } catch {
      // ignore
    }
  };
  for (const t of tracks.values()) drop(t.player);
  tracks.clear();
  for (const p of pools.values()) p.players.forEach(drop);
  pools.clear();
  for (const v of voices.values()) [v.rise, v.hit].forEach(drop);
  voices.clear();
  return () => setMusic(was);
}

// The app in the background: everything stops, and the music comes back when you return.
AppState.addEventListener('change', (state) => {
  if (!audio()) return;
  suspended = state !== 'active';
  for (const t of tracks.values()) {
    try {
      if (suspended) t.player.pause();
      else if (t.id === current) t.player.play();
    } catch {
      // ignore
    }
  }
});
