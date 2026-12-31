/* How each form moves: what it does when it dashes, how it runs, how it stands about, and how it carries what's in its
   hands. One row a form, and nothing here but numbers: characters.ts lays the running and the standing over the clips
   (see `bear`), and dashes.ts draws the dash. All of it is looks. How far a dash goes, how long it takes and how long
   nothing can hit you is the same for everybody (sim.ts).

   A new form needs a row in MANNERS (the test says so if it's forgotten), and a dash: one there is already, or a way of its
   own (a row in DASHES here and a script of the same name in dashes.ts).

   Every way is the figure's own: x to its left, y up, z the way it faces (see stance.ts). */
import { ELEMENT_COLOR, ELEMENT_CORE } from '../engine/content';
import type { OutfitId, WeaponKind } from '../engine/types';
import type { SfxId } from '../audio/sound';
import type { Hold } from './hold';
import { blank, type Stance, type Three } from './stance';

// ---------------------------------------------------------------------------------------------------------------
// Dashes.

export type DashId =
  | 'poof' | 'lunge' | 'tumble' | 'broom' | 'charge' | 'afterimage' | 'halos' | 'wings' | 'coins' | 'shade' | 'windup'
  | 'bearcrawl' | 'leaves' | 'bats' | 'burrow' | 'swoop' | 'stampede' | 'bones' | 'husk' | 'throne' | 'leap' | 'rift'
  | 'shatter' | 'jaws' | 'carpet' | 'comet' | 'nearer'
  | 'rocket' | 'pages' | 'needle' | 'wheel' | 'bush' | 'kite' | 'twirl' | 'bolt' | 'gale' | 'bearform' | 'pack'
  | 'descent' | 'mote' | 'antlers' | 'eruption' | 'wave' | 'cloud' | 'sandveil' | 'chapel' | 'cannon'
  | 'crescent' | 'roses' | 'hands' | 'horse' | 'constellation' | 'longship' | 'snowball';

export interface DashDef {
  /** Its colours: what glows, and the hot middle of it. */
  color: string;
  core: string;
  /** How the body's held through it (none: the usual hop). */
  pose?: Partial<Stance>;
  /** Not to be seen on the way: gone from where it was, and there at the other end. */
  gone?: boolean;
  /** Tipped over forward, at the most of it (radians: a whole turn is a somersault); how high off the ground, likewise, and
      whether that's a bound (up and down again) or it's kept up there the whole way. */
  tilt?: number;
  hop?: number;
  bound?: boolean;
  /** Round and round as it goes (radians, over the whole of it). */
  spin?: number;
  /** Goes any way at all without turning to face it: it isn't using its legs. */
  glides?: boolean;
  /** Comes up out of the ground at the other end, from this far down. */
  rises?: number;
  /** How many of the figure's shapes it leaves about (three at the most: each is the whole of it drawn again). */
  ghosts?: number;
  /** What it sounds like, and how loud (the usual one, if it isn't said). */
  sound?: [SfxId, number][];
}

const of = (el: keyof typeof ELEMENT_COLOR) => ({ color: ELEMENT_COLOR[el] as string, core: ELEMENT_CORE[el] as string });
/** Head down and the near shoulder first, what's in the hand kept out of the way behind. */
const RAM: Partial<Stance> = { drop: 0.16, lean: 0.62, twist: 0.5, hip: 0.2, nod: -0.3, look: -0.5, r: [-0.05, -0.55, 0.5], l: [0.45, -0.6, -0.4], rt: [-0.7, 0.3, -0.6], rf: [-0.16, 0.05, 0.5], lf: [0.2, 0.12, -0.75] };

export const DASHES: Record<DashId, DashDef> = {
  // The one everybody starts with: gone in a puff of violet, and out of it at the other end. (scene.ts does it.)
  poof: { color: '#a46bff', core: '#ffffff' },
  // The point out in front, the other arm thrown back, along one straight line of light.
  lunge: { ...of('storm'), pose: { drop: 0.34, lean: 0.3, twist: 0.55, hip: 0.45, nod: -0.22, look: -0.75, r: [-0.02, 0.02, 0.99], l: [0.55, 0.28, -0.72], rt: [0, 0.02, 1], edge: 1, rf: [-0.1, 0, 0.78], lf: [0.12, 0, -0.85] }, sound: [['swing', 0.7]] },
  // Over once, tucked up small, in a scatter of dust.
  tumble: { color: '#cdb489', core: '#efe2c4', pose: { drop: 0.5, lean: 0.9, nod: 0.7, r: [-0.2, -0.35, 0.62], l: [0.2, -0.35, 0.62], rt: [-0.95, 0.1, 0.1], rf: [-0.14, -0.42, 0.42], lf: [0.14, -0.42, 0.42], hang: 1 }, tilt: Math.PI * 2, hop: 0.22, bound: true, sound: [['cast_whoosh', 0.45]] },
  // On the broom, and off it again.
  broom: { ...of('fire'), pose: { drop: 0.12, lean: 0.5, nod: -0.4, r: [-0.05, -0.5, 0.7], l: [0.1, -0.5, 0.62], rt: [-0.8, 0.2, -0.5], rf: [-0.2, -0.62, -0.42], lf: [0.2, -0.62, -0.42], hang: 1 }, tilt: 0.18, hop: 0.42, sound: [['cast_whoosh', 0.7]] },
  // A shoulder, and a bow wave.
  charge: { ...of('arcane'), pose: RAM, sound: [['swing_heavy', 0.6]] },
  // Three of you still on the way.
  afterimage: { ...of('wind'), pose: { drop: 0.3, lean: 0.95, nod: -0.75, r: [-0.4, 0.05, -0.9], l: [0.4, 0.05, -0.9], rt: [-0.2, 0.25, -0.95], rf: [-0.12, 0.05, 0.62], lf: [0.14, 0.3, -0.95] }, ghosts: 3, sound: [['blink', 0.35], ['swing', 0.5]] },
  // Fist first, and through three gold rings one after another.
  halos: { ...of('light'), color: '#ffd76a', pose: { drop: 0.1, lean: 0.35, twist: 0.5, nod: -0.2, look: -0.4, r: [0.02, 0.1, 0.98], l: [0.3, -0.5, 0.1], rt: [0.1, 0.5, 0.8], rf: [-0.12, 0, 0.55], lf: [0.14, 0.2, -0.75] }, sound: [['cast_light', 0.55]] },
  // A pair of wings, for as long as it takes.
  wings: { ...of('light'), color: '#ffe38a', pose: { drop: 0.06, lean: 0.42, nod: -0.35, r: [-0.4, -0.6, -0.35], l: [0.02, -0.1, 0.7], rt: [-0.5, 0.2, -0.85], rf: [-0.12, 0.1, 0.35], lf: [0.14, 0.3, -0.7] }, hop: 0.18, sound: [['cast_light', 0.6]] },
  // Nothing left of you but the money.
  coins: { color: '#ffcf3f', core: '#fff3b8', gone: true, sound: [['coin', 0.8]] },
  // Down into your own shadow, and along the ground.
  shade: { ...of('shadow'), color: '#7a3cc0', gone: true, rises: 1.1, sound: [['cast_dark', 0.5]] },
  // At attention the whole way, on whatever's left in the spring.
  windup: { glides: true, ...of('storm'), pose: { drop: 0, lean: -0.1, nod: -0.06, r: [-0.18, -0.98, 0.02], l: [0.18, 0.55, 0.42], rt: [-0.1, 0.98, 0.1], rf: [-0.1, 0, 0.12], lf: [0.1, 0, -0.12] }, sound: [['block', 0.35], ['cast_whoosh', 0.4]] },
  // Down on all fours.
  bearcrawl: { ...of('frost'), pose: { drop: 0.42, lean: 1.0, nod: -0.85, r: [-0.24, -0.45, 0.86], l: [0.24, -0.62, 0.72], rt: [-0.75, 0.35, 0.3], rf: [-0.3, 0.12, -0.5], lf: [0.3, 0, -0.15] }, hop: 0.2, bound: true, sound: [['swing_heavy', 0.6]] },
  // A gust, and a great many leaves.
  leaves: { ...of('earth'), color: '#6fbf3a', core: '#e9ffb0', gone: true, sound: [['cast_wind', 0.6]] },
  bats: { ...of('shadow'), color: '#8a1030', core: '#ff9ab0', gone: true, sound: [['swarm', 0.5]] },
  // Under, and up again, and the thorns come up after.
  burrow: { ...of('earth'), gone: true, rises: 1.5, sound: [['rumble', 0.6]] },
  // Arms for wings, chest to the ground.
  swoop: { ...of('wind'), color: '#5fb8ff', core: '#eaf8ff', pose: { drop: 0, lean: 0.35, nod: -0.7, r: [-0.94, 0.12, -0.2], l: [0.94, 0.12, -0.2], rt: [-0.4, 0, -0.9], rf: [-0.14, -0.9, -0.35], lf: [0.14, -0.86, -0.4], hang: 1 }, tilt: 0.85, hop: 0.5, sound: [['cast_wind', 0.6]] },
  // The ground doesn't get out of the way in time.
  stampede: { ...of('storm'), pose: { ...RAM, lean: 0.72, drop: 0.22 }, sound: [['slam', 0.45]] },
  // To bits, and together again.
  bones: { ...of('arcane'), gone: true, sound: [['block', 0.4], ['blink', 0.3]] },
  // The armor stays behind a moment, with nobody in it.
  husk: { ...of('frost'), pose: { drop: 0.1, lean: 0.5, nod: -0.4, twist: -0.25, r: [-0.45, -0.62, -0.5], l: [0.15, -0.1, 0.9], rt: [-0.4, -0.35, -0.85], edge: 1, rf: [-0.14, 0, 0.6], lf: [0.16, 0.15, -0.8] }, ghosts: 1, sound: [['cast_ice', 0.45]] },
  // Why walk?
  throne: { glides: true, ...of('shadow'), color: '#9a5cff', pose: { drop: 0.42, lean: -0.12, nod: 0.05, r: [-0.36, -0.52, 0.52], l: [0.36, -0.52, 0.52], rt: [0, 0.98, 0.15], rf: [-0.2, -0.5, 0.62], lf: [0.2, -0.5, 0.62], hang: 1 }, hop: 0.12, sound: [['cast_dark', 0.55]] },
  // Up, and down on it hard.
  leap: { ...of('fire'), pose: { drop: 0.1, lean: 0.25, nod: -0.1, r: [-0.35, 0.8, 0.3], l: [0.4, 0.75, 0.35], rt: [-0.4, 0.6, -0.6], rf: [-0.28, -0.6, 0.35], lf: [0.28, -0.75, -0.35], hang: 1 }, hop: 0.95, bound: true, sound: [['swing_heavy', 0.7]] },
  // In at one tear and out at another.
  rift: { ...of('shadow'), color: '#ff2a3c', core: '#ffb0a0', gone: true, sound: [['cast_dark', 0.6]] },
  // What's in the pack is fireworks, and one of them's a big one.
  rocket: { ...of('fire'), pose: { drop: 0.1, lean: -0.32, nod: 0.3, r: [-0.62, 0.35, 0.5], l: [0.62, 0.42, 0.44], rt: [-0.4, 0.7, 0.4], rf: [-0.18, -0.42, 0.78], lf: [0.18, -0.52, 0.66], hang: 1 }, hop: 0.34, sound: [['blast_fire', 0.35], ['cast_whoosh', 0.5]] },
  // Shut up in a book at one end, and let out of it at the other.
  pages: { ...of('arcane'), color: '#8a6cff', core: '#fff6dc', gone: true, sound: [['page', 1], ['blink', 0.25]] },
  // The needle goes on ahead, and he's on the end of the thread.
  needle: { ...of('storm'), color: '#ffe14a', core: '#ffffff', pose: { drop: 0, lean: 1.15, nod: -0.9, r: [-0.16, 0.16, 0.98], l: [0.16, 0.16, 0.98], rt: [-0.3, 0.9, 0.2], rf: [-0.2, 0.05, -0.95], lf: [0.2, -0.12, -0.9], hang: 1 }, hop: 0.5, sound: [['swing', 0.5], ['cast_lightning', 0.3]] },
  // Nobody here but us bushes.
  bush: { ...of('earth'), color: '#6fa53a', core: '#e9ffb0', gone: true, sound: [['cast_wind', 0.35], ['swing', 0.4]] },
  // She found it. It's a perfectly good kite.
  kite: { ...of('wind'), pose: { drop: 0, lean: 0.62, nod: -0.55, r: [-0.4, 0.88, 0.2], l: [0.4, 0.88, 0.2], rt: [-0.2, 0.4, -0.9], rf: [-0.12, -0.42, -0.82], lf: [0.14, -0.2, -0.9], hang: 1 }, hop: 0.85, sound: [['cast_wind', 0.5], ['swing', 0.4]] },
  // He's got the wheel as well. He hasn't worked out that you don't stand on it.
  wheel: { ...of('fire'), pose: { drop: 0.16, lean: -0.08, nod: 0.05, r: [-0.86, 0.3, -0.1], l: [0.86, 0.36, 0.14], rt: [-0.5, 0.8, 0.2], rf: [-0.2, 0.06, 0.24], lf: [0.2, 0.02, -0.2] }, hop: 1.2, sound: [['rumble', 0.5], ['blast_fire', 0.3]] },
  // Twice round on one toe, and there.
  twirl: { ...of('light'), color: '#ff9ec6', core: '#fff3c4', glides: true, spin: Math.PI * 4, pose: { drop: -0.02, lean: -0.05, nod: -0.12, r: [-0.7, 0.36, 0.1], l: [0.14, 0.94, 0.1], rt: [-0.8, 0.5, 0], rf: [-0.05, -0.1, 0.02], lf: [0.2, 0.34, -0.3], hang: 1 }, hop: 0.16, sound: [['shimmer', 0.6], ['cast_light', 0.3]] },
  // Up one bolt of lightning, and down another.
  bolt: { ...of('storm'), color: '#7fb2ff', core: '#ffffff', gone: true, sound: [['cast_lightning', 0.6]] },
  // So fast that it winds the air up behind.
  gale: { ...of('wind'), pose: { drop: 0.12, lean: 0.78, nod: -0.6, r: [-0.5, -0.3, -0.8], l: [0.5, -0.3, -0.8], rt: [-0.3, 0, -0.95], rf: [-0.12, 0.05, 0.9], lf: [0.13, 0.22, -0.9] }, sound: [['cast_wind', 0.5], ['swing', 0.4]] },
  // There's a bear, for a moment. It's made of field.
  bearform: { ...of('earth'), gone: true, sound: [['rumble', 0.55], ['swing_heavy', 0.6]] },
  // He doesn't run by himself.
  pack: { ...of('frost'), pose: { drop: 0.36, lean: 1.05, nod: -0.95, r: [-0.2, -0.2, 0.98], l: [0.2, -0.28, 0.94], rt: [-0.6, 0.5, 0.2], rf: [-0.22, 0.24, -0.82], lf: [0.22, 0.14, -0.7], hang: 1 }, hop: 0.42, bound: true, sound: [['cast_ice', 0.35], ['swing', 0.6]] },
  // Up on them, and down out of the light at the other end.
  descent: { ...of('light'), color: '#ffe08a', core: '#fffdf0', pose: { drop: 0, lean: 0.5, nod: -0.6, r: [-0.3, -0.5, 0.72], l: [0.3, -0.9, -0.2], rt: [-0.2, 0.2, 0.95], rf: [-0.1, -0.3, 0.2], lf: [0.13, -0.86, -0.42], hang: 1 }, tilt: 0.55, hop: 0.9, sound: [['cast_light', 0.55], ['cast_whoosh', 0.45]] },
  // Very small, very bright, and never in a straight line.
  mote: { ...of('wind'), color: '#8fe8a8', core: '#f8fff0', gone: true, sound: [['shimmer', 0.75]] },
  // The antlers go first.
  antlers: { ...of('earth'), color: '#a8d86a', core: '#f6ffd8', pose: { drop: 0.26, lean: 0.95, nod: 0.12, r: [-0.4, -0.55, -0.5], l: [0.4, -0.55, -0.5], rt: [-0.5, 0.1, -0.85], rf: [-0.12, 0.05, 0.7], lf: [0.14, 0.24, -0.85] }, sound: [['swing_heavy', 0.6], ['cast_wind', 0.3]] },
  // The ground goes off under him. He's stopped being surprised.
  eruption: { ...of('fire'), pose: { drop: 0.3, lean: 0.12, nod: -0.05, r: [-0.62, 0.22, 0.36], l: [0.62, 0.22, 0.36], rt: [-0.7, 0.6, 0.2], rf: [-0.3, -0.42, 0.42], lf: [0.3, -0.42, 0.3], hang: 1 }, hop: 1.15, bound: true, sound: [['blast_fire', 0.5], ['rumble', 0.4]] },
  // It's always high tide somewhere.
  wave: { ...of('frost'), color: '#57c0c8', core: '#f0ffff', pose: { drop: 0.2, lean: 0.12, twist: 0.7, hip: 0.8, look: -0.8, nod: -0.05, r: [-0.72, 0.1, 0.3], l: [0.78, 0.22, -0.2], rt: [-0.6, 0.5, 0.5], rf: [-0.1, 0.02, 0.42], lf: [0.12, 0.02, -0.42] }, hop: 0.62, sound: [['splash', 0.7], ['cast_whoosh', 0.45]] },
  // She keeps one for getting about on.
  cloud: { glides: true, ...of('storm'), pose: { drop: 0.36, lean: 0.06, nod: 0, r: [-0.24, -0.3, 0.68], l: [0.5, -0.62, -0.24], rt: [-0.1, 0.86, 0.45], rf: [-0.12, -0.5, 0.62], lf: [0.2, -0.62, 0.5], hang: 1 }, hop: 0.5, sound: [['cast_lightning', 0.35], ['cast_wind', 0.4]] },
  // Nothing there but the weather.
  sandveil: { ...of('fire'), color: '#e8b45a', core: '#fff0c8', gone: true, sound: [['cast_wind', 0.65]] },
  // In by one door, and out by another. He keeps them all over the place.
  chapel: { ...of('light'), color: '#ffd76a', core: '#fffbe6', gone: true, sound: [['bell', 0.5], ['cast_light', 0.35]] },
  // Quicker than walking.
  cannon: { ...of('wind'), color: '#ffb35c', core: '#fff3c0', pose: { drop: 0, lean: 0.3, nod: -0.7, r: [-0.2, -0.5, 0.82], l: [0.34, 0.6, 0.62], rt: [-0.1, 0.3, 0.95], rf: [-0.12, -0.92, -0.2], lf: [0.14, -0.84, -0.42], hang: 1 }, tilt: 1.0, hop: 0.85, sound: [['blast_fire', 0.6], ['swing', 0.4]] },
  // Along on the moon, for as long as it's up.
  crescent: { ...of('arcane'), color: '#a88cff', core: '#f2ecff', glides: true, spin: Math.PI * 2, pose: { drop: 0.06, lean: -0.1, nod: -0.1, tip: 0.08, r: [-0.74, 0.3, 0.2], l: [0.5, 0.74, -0.1], rt: [-0.7, 0.7, 0], rf: [-0.06, -0.05, 0.3], lf: [0.12, 0.08, -0.5], hang: 1 }, hop: 0.42, ghosts: 2, sound: [['shimmer', 0.5], ['swing', 0.45]] },
  // On one knee the whole way there. They come up after.
  roses: { ...of('earth'), color: '#e0436a', core: '#ffd8e2', pose: { drop: 0.42, lean: 0.06, nod: 0.12, r: [-0.4, -0.7, 0.3], l: [0.12, -0.12, 0.86], rt: [-0.45, -0.3, 0.85], rf: [-0.14, 0, 0.52], lf: [0.14, 0.06, -0.62] }, sound: [['swing', 0.5], ['shimmer', 0.3]] },
  // There's always somebody underneath to carry a king.
  hands: { glides: true, ...of('shadow'), color: '#b07cff', core: '#f0e6ff', pose: { drop: 0.02, lean: -0.14, nod: 0.1, r: [-0.42, -0.66, 0.34], l: [0.6, -0.4, 0.36], rt: [-0.12, 0.98, 0.1], rf: [-0.12, 0, 0.12], lf: [0.13, 0, -0.1] }, hop: 0.52, sound: [['cast_dark', 0.5], ['block', 0.3]] },
  // It's the horse people remember.
  horse: { ...of('shadow'), color: '#9a5cff', core: '#e8dcff', pose: { drop: 0, lean: 0.55, nod: -0.4, r: [-0.24, -0.5, 0.66], l: [0.14, -0.42, 0.72], rt: [-0.5, 0.3, -0.7], rf: [-0.36, -0.66, 0.1], lf: [0.36, -0.66, 0.1], hang: 1 }, hop: 0.72, sound: [['cast_dark', 0.35], ['swing_heavy', 0.6]] },
  // From one star to the next, and he's the line.
  constellation: { ...of('arcane'), color: '#8a9aff', core: '#fff2c0', gone: true, sound: [['blink', 0.35], ['shimmer', 0.5]] },
  // His was longer, in the song.
  longship: { glides: true, ...of('storm'), color: '#7fb2ff', core: '#ffffff', pose: { drop: 0.04, lean: 0.1, nod: -0.08, hip: 0.25, r: [-0.36, -0.5, 0.4], l: [0.2, 0.5, 0.8], rt: [-0.2, 0.96, 0.1], rf: [-0.18, -0.02, -0.26], lf: [0.16, 0.22, 0.34] }, hop: 0.34, sound: [['cast_whoosh', 0.6], ['cast_lightning', 0.3]] },
  // He's in there somewhere.
  snowball: { ...of('frost'), color: '#bfe6ff', core: '#ffffff', gone: true, sound: [['rumble', 0.55], ['cast_ice', 0.35]] },
  // A statue, for a moment; then a great deal of ice, going the same way.
  shatter: { ...of('frost'), gone: true, ghosts: 1, sound: [['cast_ice', 0.7]] },
  // It opens, and you're in there; and then it opens somewhere else.
  jaws: { ...of('shadow'), color: '#8a2be2', gone: true, sound: [['hit_heavy', 0.5], ['cast_dark', 0.4]] },
  // Nobody hurries a king: the floor does the going.
  carpet: { glides: true, color: '#ffc34a', core: '#fff6d8', pose: { drop: 0, lean: -0.12, nod: 0.02, r: [-0.46, -0.55, 0.42], l: [0.14, -0.62, -0.42], rt: [-0.1, 0.99, 0.02], rf: [-0.11, 0, 0.04], lf: [0.11, 0, -0.04] }, sound: [['shimmer', 0.5]] },
  // A falling star, going along instead.
  comet: { ...of('arcane'), color: '#7f8cff', core: '#ffffff', gone: true, ghosts: 1, sound: [['blink', 0.4], ['shimmer', 0.35]] },
  // He'd blink, and it'd be closer.
  nearer: { glides: true, color: '#ff5a10', core: '#ffd257', pose: { drop: 0, lean: 0, nod: 0.24, r: [-0.4, -0.88, 0.06], l: [0.4, -0.88, 0.06], rt: [-0.3, -0.4, 0.85], rf: [-0.14, 0, 0.05], lf: [0.14, 0, -0.05] }, ghosts: 3, sound: [['cast_dark', 0.5]] },
};

// ---------------------------------------------------------------------------------------------------------------
// Running and standing.

/** An arm's swing: from its shoulder (arm's lengths, x out to its own side), at the back of it, by the hip, and in front. */
export interface ArmSwing {
  back: Three;
  mid: Three;
  front: Three;
}
/** Up off the ground, and stopping there: how high (leg's lengths), and where each foot's held, from its own hip. */
export interface Float {
  up: number;
  rf: Three;
  lf: Three;
  /** How much quicker than a slow one it goes up and down (and how much less of it there is). */
  quick?: number;
}
/** Laid over the run (and the walk): all of it added to what the clip does, so nothing's the same for being this. */
export interface Going {
  /** Bent forward, the head up or down again, tipped to the right; the hips lower. */
  lean?: number;
  nod?: number;
  tip?: number;
  sink?: number;
  /** With each footfall: down into it; over onto that foot; the shoulders round with it; feet picked up higher. */
  bob?: number;
  sway?: number;
  twist?: number;
  step?: number;
  /** ...the left higher than the right by this much (a limp). */
  limp?: number;
  /** What the hands do, when there's nothing in them. (The left, as a rule; the right too, if that's empty.) */
  arm?: ArmSwing;
  /** ...the left being behind the back, that elbow out. */
  back?: number;
  /** Going side-on: the trunk turned so far to the left, and the face kept to the front. */
  side?: number;
  /** Not on its feet at all: they hang behind, so far back, and it comes along an inch or two up. */
  drift?: number;
  /** ...or a good way up, with its legs held just so. (Standing, jumping and swinging too: see `floats`.) */
  float?: Float;
}
export interface Standing {
  /** Legs, trunk, head; `l`: the left hand, if it's empty, and it's on something. (`r` is left to how the thing in it is held: hold.ts.) */
  pose: Partial<Stance>;
  /** What of him that hand's on: his hip, his belt or his stomach, his chest, his chin or his brow, the small of his back. (None: it hangs, and
      there's nothing to say about it. A hand that's held up in the air to no purpose, on an arm that's bent for it, is a man who's got stuck.) */
  on?: 'hip' | 'waist' | 'chest' | 'face' | 'back';
  /** Breathing, or whatever it does instead: how much, and how often (a second). */
  breath?: number;
  rate?: number;
  /** Side to side. */
  sway?: number;
  /** How it looks about: like clockwork, like a bird, or for something. */
  look?: 'clockwork' | 'bird' | 'search';
  drift?: number;
  float?: Float;
}

export interface Manner {
  dash: DashId;
  run?: Going;
  idle?: Standing;
  /** How it carries things (see CARRIES). */
  carry?: CarryId;
}

/** Whether it never has a foot on the ground: nothing that's done with feet (a skid, a stride under a swing) is for it. */
export const floats = (m: Manner | null | undefined) => !!m?.run?.float;

/** The same way of going, for somebody so much bigger that it needn't be so far up to be seen to be. */
export function lower(m: Manner, k: number): Manner {
  const at = (f?: Float) => f && { ...f, up: f.up * k };
  return { ...m, run: m.run && { ...m.run, float: at(m.run.float) }, idle: m.idle && { ...m.idle, float: at(m.idle.float) } };
}

const HEAVY_ARMS: ArmSwing = { back: [0.42, -0.72, -0.34], mid: [0.44, -0.86, 0.06], front: [0.34, -0.72, 0.46] };
const WIDE = { rf: [-0.4, 0, 0.02] as Three, lf: [0.4, 0, 0.06] as Three, walk: 0 };
/** A fist on the hip, the elbow out. */
const HIP: Three = [0.32, -0.5, 0.05];
/** A hand in the small of the back, the knuckles no further over than the spine (from the way the trunk's turned, not the
    feet: see `back`). */
const BEHIND: Three = [0.03, -0.6, -0.56];

export const MANNERS: Record<OutfitId, Manner> = {
  // You. (Nothing over the usual: it's what the rest are different from.)
  wizard: { dash: 'poof' },
  duelist: {
    dash: 'lunge',
    carry: 'enGarde',
    run: { lean: -0.02, sink: 0.05, side: 0.42, back: 1, arm: { back: [0.02, -0.58, -0.58], mid: BEHIND, front: [0.04, -0.62, -0.55] } },
    idle: { on: 'back', pose: { hip: 0.5, twist: 0.3, look: -0.72, drop: 0.07, l: BEHIND, back: 1, rf: [-0.06, 0, 0.34], lf: [0.16, 0, -0.3], walk: 0 }, breath: 0.02, rate: 0.45 },
  },
  wayfarer: {
    dash: 'tumble',
    run: { bob: 0.05, sway: 0.05, lean: 0.05, step: 0.05, arm: { back: [0.36, -0.66, -0.5], mid: [0.4, -0.85, 0], front: [0.2, -0.5, 0.62] } },
    idle: { on: 'chest', pose: { hip: -0.18, tip: 0.05, drop: 0.03, l: [-0.2, -0.2, 0.42], lf: [0.32, 0, 0.16], rf: [-0.2, 0, -0.04], walk: 0 }, breath: 0.015 },
  },
  witch: {
    dash: 'broom',
    run: { step: 0.2, bob: 0.06, twist: 0.14, sway: 0.06, lean: -0.16, nod: 0.06, arm: { back: [0.5, -0.62, -0.26], mid: [0.56, -0.7, 0.02], front: [0.42, -0.58, 0.44] } },
    idle: { on: 'hip', pose: { hip: 0.2, twist: -0.12, tip: -0.07, drop: 0.03, l: HIP, rf: [-0.24, 0, 0.12], lf: [0.26, 0, -0.03], walk: 0 }, sway: 0.025, rate: 0.35 },
  },
  knight: {
    dash: 'charge',
    run: { lean: 0.12, nod: -0.1, bob: 0.07, sway: 0.09, twist: 0.1, sink: 0.04, arm: HEAVY_ARMS },
    idle: { pose: { lean: -0.05, nod: 0.03, drop: 0.03, ...WIDE, rf: [-0.34, 0, 0.1], lf: [0.34, 0, -0.04] }, breath: 0.02 },
  },
  // (Its own run it had already: bent low, arms streaming. See `shinobi` in characters.ts.)
  ninja: {
    dash: 'afterimage',
    carry: 'low',
    idle: { pose: { drop: 0.16, sink: 0.16, lean: 0.24, nod: -0.24, hip: -0.3, twist: -0.1, look: 0.36, lf: [0.3, 0, 0.36], rf: [-0.3, 0, -0.32], walk: 0 }, breath: 0.015, rate: 0.5 },
  },
  cleric: {
    dash: 'halos',
    // (Her skirts held out of the way, and no nonsense.)
    run: { lean: 0.1, nod: 0.04, sink: 0.05, twist: 0.05, arm: { back: [0.34, -0.8, -0.02], mid: [0.33, -0.84, 0.08], front: [0.31, -0.82, 0.18] } },
    idle: { on: 'waist', pose: { nod: 0.1, l: [-0.16, -0.44, 0.44], rf: [-0.16, 0, 0], lf: [0.16, 0, 0.04], walk: 0 }, breath: 0.012, rate: 0.25 },
  },
  paladin: {
    dash: 'wings',
    carry: 'sceptre',
    run: { lean: -0.2, nod: 0.08, bob: 0.06, sway: 0.09, sink: 0.03, twist: 0.1, arm: HEAVY_ARMS },
    idle: { on: 'hip', pose: { lean: -0.08, nod: 0.05, ...WIDE, l: HIP }, breath: 0.015, rate: 0.25 },
  },
  regalia: {
    dash: 'coins',
    carry: 'sceptre',
    run: { lean: -0.3, nod: 0.1, twist: -0.1, step: 0.08, arm: { back: [0.3, -0.72, -0.22], mid: [0.34, -0.8, 0.02], front: [0.36, -0.7, 0.3] } },
    idle: { on: 'back', pose: { lean: -0.08, nod: -0.02, tip: -0.03, hip: 0.18, l: BEHIND, back: 1, rf: [-0.18, 0, 0.18], lf: [0.2, 0, -0.06], walk: 0 }, breath: 0.012, rate: 0.25 },
  },
  ranger: {
    dash: 'shade',
    carry: 'low',
    run: { lean: 0.26, nod: -0.24, sink: 0.13, twist: 0.05, arm: { back: [0.3, -0.62, -0.5], mid: [0.26, -0.8, -0.05], front: [0.16, -0.62, 0.42] } },
    idle: { on: 'waist', pose: { drop: 0.1, lean: 0.17, nod: -0.08, hip: 0.22, look: -0.2, l: [-0.14, -0.42, 0.42], rf: [-0.2, 0, 0.24], lf: [0.26, 0, -0.18], walk: 0 }, breath: 0.012, rate: 0.3, look: 'search' },
  },
  toysoldier: {
    dash: 'windup',
    carry: 'shouldered',
    run: { lean: -0.3, nod: 0.14, step: 0.26, arm: { back: [0.16, -0.9, -0.4], mid: [0.16, -0.99, 0.02], front: [0.1, -0.34, 0.9] } },
    idle: { pose: { lean: -0.07, l: [0.2, -0.99, 0], rf: [-0.12, 0, 0], lf: [0.12, 0, 0], walk: 0 }, breath: 0, look: 'clockwork' },
  },
  wildheart: {
    dash: 'bearcrawl',
    carry: 'shoulder',
    run: { lean: 0.2, nod: -0.18, sink: 0.07, bob: 0.06, sway: 0.09, twist: 0.14, arm: { back: [0.5, -0.6, -0.36], mid: [0.54, -0.8, 0.1], front: [0.3, -0.45, 0.7] } },
    idle: { pose: { drop: 0.08, lean: 0.16, nod: -0.14, ...WIDE }, breath: 0.045, rate: 0.4 },
  },
  druid: {
    dash: 'leaves',
    carry: 'sceptre',
    // (Picks its feet up, as deer do.)
    run: { step: 0.24, bob: 0.03, lean: -0.08, nod: 0.04, arm: { back: [0.46, -0.66, -0.22], mid: [0.5, -0.74, 0.08], front: [0.42, -0.6, 0.4] } },
    idle: { pose: { rf: [-0.24, 0, 0], lf: [0.24, 0, 0.08], walk: 0 }, sway: 0.045, rate: 0.16, breath: 0.02 },
  },
  vampire: {
    dash: 'bats',
    // (A prowl: smooth and level, shoulders rolling, long steps, and the free arm low and swept back like the edge of a cloak.)
    run: { lean: -0.12, nod: 0.02, sink: 0.04, twist: 0.17, sway: 0.035, step: 0.05, arm: { back: [0.42, -0.72, -0.46], mid: [0.46, -0.84, -0.12], front: [0.3, -0.72, 0.4] } },
    idle: { on: 'waist', pose: { lean: -0.05, nod: 0.09, hip: 0.24, look: -0.18, l: [-0.02, -0.4, 0.44], rf: [-0.1, 0, 0.12], lf: [0.14, 0, -0.08], walk: 0 }, breath: 0, sway: 0.012, rate: 0.12 },
  },
  thornling: {
    dash: 'burrow',
    // (Rocks along from root to root.)
    run: { sway: 0.15, sink: 0.06, bob: 0.05, twist: 0.1, nod: 0.08, arm: { back: [0.6, -0.6, -0.1], mid: [0.66, -0.66, 0.1], front: [0.56, -0.56, 0.34] } },
    // Asleep.
    idle: { pose: { nod: 0.38, lean: 0.12, drop: 0.08, ...WIDE }, breath: 0.06, rate: 0.16, sway: 0.03 },
  },
  skywarden: {
    dash: 'swoop',
    run: { lean: 0.22, nod: -0.26, step: 0.1, arm: { back: [0.5, 0.06, -0.84], mid: [0.62, -0.02, -0.76], front: [0.58, -0.14, -0.74] } },
    idle: { pose: { lean: -0.09, nod: 0.04, drop: 0.04, rf: [-0.2, 0, 0.1], lf: [0.22, 0, 0], walk: 0 }, breath: 0.015, look: 'bird' },
  },
  blackiron: {
    dash: 'stampede',
    carry: 'drag',
    run: { lean: 0.08, nod: -0.02, sink: 0.05, bob: 0.08, sway: 0.09, twist: 0.12, arm: HEAVY_ARMS },
    idle: { pose: { lean: 0.07, nod: 0.12, drop: 0.05, ...WIDE }, breath: 0.03, rate: 0.22 },
  },
  lich: {
    dash: 'bones',
    // One leg's never been quite right since.
    run: { lean: 0.16, nod: 0.05, tip: 0.1, sway: 0.09, bob: 0.05, limp: 0.12, twist: 0.1, arm: { back: [0.06, -0.44, 0.52], mid: [0.08, -0.36, 0.6], front: [0.06, -0.26, 0.7] } },
    idle: { pose: { lean: 0.14, nod: 0.12, tip: 0.1, look: 0.2, hip: 0.1, rf: [-0.2, 0, 0], lf: [0.22, 0, 0.16], walk: 0 }, breath: 0, sway: 0.05, rate: 0.3 },
  },
  dread: {
    dash: 'husk',
    carry: 'drag',
    run: { lean: 0.14, nod: 0.02, sway: 0.05, twist: 0.08, bob: 0.03, arm: { back: [0.36, -0.86, -0.22], mid: [0.36, -0.92, 0.02], front: [0.34, -0.88, 0.24] } },
    // (It doesn't breathe. It hasn't the need.)
    idle: { pose: { lean: 0.1, nod: 0.2, rf: [-0.26, 0, 0.16], lf: [0.3, 0, -0.1], walk: 0 }, breath: 0 },
  },
  gravecrown: {
    dash: 'throne',
    carry: 'sceptre',
    // (A king in a procession, whatever he's late for: head up, shoulders back, and every step put down as if it were his ground.)
    run: { lean: -0.3, nod: 0.12, sway: 0.05, bob: 0.05, twist: 0.1, step: 0.08, arm: { back: [0.36, -0.82, -0.3], mid: [0.4, -0.9, 0.04], front: [0.3, -0.74, 0.44] } },
    idle: { pose: { lean: -0.06, nod: 0.08, rf: [-0.2, 0, 0.04], lf: [0.2, 0, 0.1], walk: 0 }, breath: 0, sway: 0.02, rate: 0.14 },
  },
  warchief: {
    dash: 'leap',
    carry: 'shoulder',
    run: { lean: 0.1, nod: -0.08, sink: 0.04, bob: 0.08, sway: 0.13, twist: 0.13, arm: HEAVY_ARMS },
    idle: { pose: { drop: 0.05, lean: 0.03, tip: 0.04, ...WIDE }, breath: 0.035, rate: 0.28, sway: 0.03 },
  },
  hellkin: {
    dash: 'rift',
    carry: 'low',
    run: { lean: 0.32, nod: -0.32, sink: 0.08, twist: 0.08, arm: { back: [0.52, -0.16, -0.8], mid: [0.58, -0.26, -0.7], front: [0.52, -0.38, -0.58] } },
    idle: { pose: { hip: -0.26, tip: 0.06, lean: 0.08, nod: -0.03, look: 0.24, drop: 0.06, lf: [0.32, 0, 0.2], rf: [-0.24, 0, -0.14], walk: 0 }, breath: 0.025, rate: 0.3, sway: 0.02 },
  },
  forgehand: {
    dash: 'rocket',
    carry: 'shoulder',
    // (Short steps, elbows out, and the pack bouncing after him.)
    run: { lean: 0.06, bob: 0.09, sway: 0.11, twist: 0.12, step: 0.06, arm: { back: [0.5, -0.5, -0.42], mid: [0.54, -0.66, 0.06], front: [0.36, -0.36, 0.56] } },
    // Fist on the hip, looking over the job.
    idle: { on: 'hip', pose: { lean: -0.06, tip: -0.05, hip: 0.14, nod: 0.06, look: -0.12, l: [0.32, -0.5, 0.06], rf: [-0.3, 0, 0.12], lf: [0.32, 0, -0.04], walk: 0 }, breath: 0.03, rate: 0.35 },
  },
  lorekeeper: {
    dash: 'pages',
    carry: 'sceptre',
    // (He hasn't run since he was sixty. It's more of a hurry, holding his robe up.)
    run: { lean: 0.2, nod: -0.14, step: 0.12, bob: 0.05, sway: 0.06, twist: 0.06, arm: { back: [0.3, -0.7, 0.1], mid: [0.28, -0.68, 0.2], front: [0.24, -0.64, 0.3] } },
    // A hand in his beard, thinking.
    idle: { on: 'face', pose: { lean: 0.16, nod: 0.16, tip: 0.05, look: 0.12, l: [-0.16, 0.02, 0.46], rf: [-0.14, 0, 0.06], lf: [0.16, 0, 0], walk: 0 }, breath: 0.015, rate: 0.2, sway: 0.015 },
  },
  stitched: {
    dash: 'needle',
    carry: 'low',
    // (One leg's longer than the other, and the arms don't come into it: they just hang out in front.)
    run: { lean: 0.02, nod: 0.12, sink: 0.05, bob: 0.07, sway: 0.2, twist: 0.04, arm: { back: [0.3, -0.24, 0.84], mid: [0.32, -0.12, 0.92], front: [0.3, 0, 0.96] } },
    // Head on one side, trying to remember what he came in for.
    idle: { pose: { drop: 0.06, lean: 0.14, nod: 0.1, tip: 0.17, look: 0.16, ...WIDE }, breath: 0.03, rate: 0.16, sway: 0.045 },
  },
  firstfire: {
    dash: 'wheel',
    carry: 'shoulder',
    // (Low, and on whatever's nearest the ground.)
    run: { lean: 0.42, nod: -0.4, sink: 0.12, bob: 0.13, sway: 0.1, twist: 0.16, arm: { back: [0.46, -0.6, -0.5], mid: [0.44, -0.8, 0.1], front: [0.34, -0.5, 0.66] } },
    // Scratching his head.
    idle: { on: 'face', pose: { drop: 0.12, lean: 0.22, nod: -0.12, tip: -0.08, l: [0.2, 0.62, 0.16], ...WIDE }, breath: 0.03, rate: 0.5, look: 'bird' },
  },
  thicket: {
    dash: 'bush',
    carry: 'low',
    // (Knees bent, head down, and no arms to speak of: they're under the leaves.)
    run: { lean: 0.46, nod: -0.42, sink: 0.14, bob: 0.02, sway: 0.03, twist: 0.05, arm: { back: [0.24, -0.72, -0.3], mid: [0.24, -0.74, -0.06], front: [0.22, -0.7, 0.24] } },
    // Down on its heels, looking out from under the hood.
    idle: { pose: { drop: 0.2, lean: 0.3, nod: -0.26, rf: [-0.2, 0, 0.16], lf: [0.22, 0, -0.18], walk: 0 }, breath: 0.015, rate: 0.22, look: 'bird' },
  },
  magpie: {
    dash: 'kite',
    carry: 'shoulder',
    // (Up on her toes, with a hand on her pockets.)
    run: { lean: 0.22, nod: -0.2, bob: 0.12, step: 0.14, twist: 0.12, arm: { back: [0.3, -0.72, -0.16], mid: [0.3, -0.72, 0.04], front: [0.26, -0.66, 0.26] } },
    // A hand on her pockets: there's something in there that wasn't before.
    idle: { on: 'waist', pose: { hip: -0.16, tip: 0.08, lean: 0.04, nod: 0.2, look: 0.22, l: [0.02, -0.5, 0.4], rf: [-0.2, 0, 0.1], lf: [0.2, 0, -0.06], walk: 0 }, breath: 0.02, rate: 0.5, sway: 0.02 },
  },
  morningstar: {
    dash: 'twirl',
    // (Up on her toes, one arm out behind like the tail of a kite.)
    run: { lean: -0.12, nod: 0.02, step: 0.26, bob: 0.02, twist: 0.1, sway: 0.04, arm: { back: [0.66, -0.2, -0.62], mid: [0.74, -0.3, -0.36], front: [0.7, -0.36, 0] } },
    idle: { pose: { hip: -0.2, tip: -0.08, lean: -0.06, nod: -0.04, look: 0.16, lf: [0.14, 0, 0.26], rf: [-0.1, 0, -0.04], walk: 0 }, breath: 0.02, rate: 0.5, sway: 0.03 },
  },
  thunderguard: {
    dash: 'bolt',
    carry: 'sceptre',
    // (Chest out, and the fist driven.)
    run: { lean: 0.02, nod: -0.02, bob: 0.05, sway: 0.05, twist: 0.2, step: 0.08, arm: { back: [0.4, -0.5, -0.66], mid: [0.42, -0.74, 0.02], front: [0.2, -0.16, 0.86] } },
    // On a hill, whether there's a hill or not.
    idle: { on: 'hip', pose: { lean: -0.14, nod: 0.02, look: 0.2, hip: 0.16, l: [0.36, -0.46, -0.04], rf: [-0.24, 0, -0.1], lf: [0.26, 0, 0.26], walk: 0 }, breath: 0.022, rate: 0.24 },
  },
  galerunner: {
    dash: 'gale',
    carry: 'low',
    // (Long and low, and hardly touching.)
    run: { lean: 0.34, nod: -0.32, step: 0.16, bob: -0.05, twist: 0.16, arm: { back: [0.26, -0.36, -0.86], mid: [0.26, -0.72, -0.1], front: [0.1, -0.3, 0.8] } },
    // Never quite stopped: up on the balls of the feet, ready to be told where.
    idle: { pose: { drop: 0.05, lean: 0.14, nod: -0.1, hip: 0.3, twist: -0.12, look: -0.1, rf: [-0.14, 0, 0.36], lf: [0.18, 0.03, -0.32], walk: 0 }, breath: 0.03, rate: 0.9, sway: 0.02 },
  },
  bearlord: {
    dash: 'bearform',
    carry: 'shoulder',
    run: { lean: 0.24, nod: -0.16, sink: 0.08, bob: 0.1, sway: 0.18, twist: 0.16, arm: { back: [0.56, -0.66, -0.4], mid: [0.62, -0.78, 0.1], front: [0.46, -0.6, 0.62] } },
    // Up on its back legs, more or less, and scenting the air.
    idle: { pose: { drop: 0.04, lean: 0.02, nod: -0.12, ...WIDE }, breath: 0.05, rate: 0.2, sway: 0.05, look: 'search' },
  },
  frostwolf: {
    dash: 'pack',
    carry: 'low',
    run: { lean: 0.5, nod: -0.48, sink: 0.14, step: 0.12, bob: -0.04, twist: 0.12, arm: { back: [0.34, -0.5, -0.66], mid: [0.36, -0.86, 0.1], front: [0.22, -0.34, 0.9] } },
    // Weight on the front foot, ears up.
    idle: { pose: { drop: 0.14, sink: 0.1, lean: 0.34, nod: -0.32, hip: 0.18, rf: [-0.26, 0, 0.3], lf: [0.3, 0, -0.22], walk: 0 }, breath: 0.045, rate: 0.55, look: 'search' },
  },
  seraph: {
    dash: 'descent',
    carry: 'sceptre',
    // (Unhurried, and as if the ground were optional.)
    run: { lean: -0.16, nod: 0.08, step: 0.16, bob: -0.04, twist: 0.06, arm: { back: [0.5, -0.66, -0.42], mid: [0.54, -0.78, -0.1], front: [0.42, -0.72, 0.28] } },
    // At peace, and looking down on it, as in every window he's ever been put in.
    idle: { pose: { lean: -0.06, nod: 0.12, rf: [-0.1, 0, 0.1], lf: [0.12, 0, -0.1], walk: 0 }, breath: 0.02, rate: 0.18, sway: 0.018 },
  },
  pixie: {
    dash: 'mote',
    // (On the wing, or as good as: leaning into it, hands out, and feet trailing.)
    run: { float: { up: 1.15, rf: [-0.07, -0.86, -0.42], lf: [0.09, -0.6, -0.52], quick: 2.6 }, lean: 0.26, nod: -0.24, arm: { back: [0.72, -0.44, -0.24], mid: [0.78, -0.42, -0.12], front: [0.72, -0.4, 0.02] } },
    // One foot tucked up behind the other, and neither of them on anything.
    idle: { on: 'hip', pose: { hip: 0.16, tip: 0.08, lean: 0.03, nod: -0.06, look: -0.14, l: HIP }, float: { up: 1, rf: [-0.05, -0.93, -0.06], lf: [0.08, -0.66, -0.36], quick: 2.2 }, breath: 0.03, rate: 0.7, sway: 0.03, look: 'bird' },
  },
  hartknight: {
    dash: 'antlers',
    carry: 'low',
    // (Picks his feet up, plate and all: he's a deer from the neck up.)
    run: { lean: 0.18, nod: 0.02, step: 0.2, bob: 0.05, sway: 0.05, twist: 0.1, arm: { back: [0.4, -0.72, -0.4], mid: [0.44, -0.86, 0], front: [0.32, -0.7, 0.44] } },
    // Head high, and listening.
    idle: { pose: { lean: 0.02, nod: -0.1, look: 0.26, hip: -0.14, rf: [-0.26, 0, -0.08], lf: [0.26, 0, 0.16], walk: 0 }, breath: 0.018, rate: 0.22, look: 'search' },
  },
  cinderhelm: {
    dash: 'eruption',
    carry: 'drag',
    // (All shoulders.)
    run: { lean: 0.3, nod: -0.24, sink: 0.07, bob: 0.1, sway: 0.12, twist: 0.18, arm: { back: [0.54, -0.6, -0.5], mid: [0.58, -0.76, 0.06], front: [0.42, -0.5, 0.64] } },
    // Breathing like a bellows.
    idle: { pose: { drop: 0.07, lean: 0.13, nod: 0.02, ...WIDE, rf: [-0.4, 0, 0.14], lf: [0.38, 0, -0.12] }, breath: 0.06, rate: 0.36, sway: 0.02 },
  },
  tidecaller: {
    dash: 'wave',
    carry: 'sceptre',
    // (From side to side, like something coming in.)
    run: { lean: -0.04, sway: 0.13, bob: 0.03, twist: 0.13, step: 0.06, arm: { back: [0.6, -0.5, -0.32], mid: [0.66, -0.56, 0.02], front: [0.56, -0.42, 0.36] } },
    // Goes in and out a little, all the time.
    idle: { pose: { hip: 0.12, nod: 0.02, rf: [-0.14, 0, 0.08], lf: [0.16, 0, -0.04], walk: 0 }, breath: 0.03, rate: 0.14, sway: 0.075 },
  },
  stormwitch: {
    dash: 'cloud',
    // (Late for something, and cross about it.)
    run: { lean: 0.28, nod: -0.22, step: 0.1, bob: 0.07, twist: 0.16, sway: 0.08, arm: { back: [0.4, -0.56, -0.5], mid: [0.4, -0.66, 0.08], front: [0.2, -0.3, 0.66] } },
    // Fist on her hip, looking over her spectacles at you.
    idle: { on: 'hip', pose: { lean: 0.12, nod: -0.06, tip: 0.07, hip: -0.16, look: 0.14, l: [0.3, -0.48, 0.04], rf: [-0.2, 0, -0.04], lf: [0.22, 0, 0.14], walk: 0 }, breath: 0.02, rate: 0.7, look: 'bird' },
  },
  sandblade: {
    dash: 'sandveil',
    carry: 'low',
    // (Low, and with an arm out for the corners: there's nothing to hold on to in a desert.)
    run: { lean: 0.36, nod: -0.34, sink: 0.12, twist: 0.12, sway: 0.03, arm: { back: [0.56, -0.44, -0.62], mid: [0.54, -0.68, -0.16], front: [0.34, -0.62, 0.5] } },
    // Side on, with his chin down out of the glare.
    idle: { pose: { drop: 0.1, lean: 0.12, nod: -0.06, hip: 0.4, twist: 0.12, look: -0.46, rf: [-0.2, 0, 0.34], lf: [0.26, 0, -0.26], walk: 0 }, breath: 0.014, rate: 0.4 },
  },
  whitebishop: {
    dash: 'chapel',
    carry: 'sceptre',
    // (He doesn't walk. It's more of a procession, with nobody else in it.)
    run: { drift: 0.34, lean: 0.08, nod: 0.1, arm: { back: [0.16, -0.36, 0.52], mid: [0.12, -0.34, 0.56], front: [0.08, -0.32, 0.6] } },
    // A hand on his chest. There's nothing under it.
    idle: { on: 'chest', pose: { lean: 0.04, nod: 0.2, l: [-0.08, -0.24, 0.52], rf: [-0.11, 0, 0], lf: [0.11, 0, 0.02], walk: 0 }, breath: 0, sway: 0.025, rate: 0.1 },
  },
  corsair: {
    dash: 'cannon',
    carry: 'shoulder',
    // (The ground hasn't stopped moving. It's him.)
    run: { lean: -0.08, nod: 0.04, sway: 0.16, bob: 0.07, step: 0.12, twist: 0.12, arm: { back: [0.56, -0.62, -0.3], mid: [0.6, -0.7, 0.04], front: [0.46, -0.52, 0.46] } },
    // One hand on his belt, going gently up and down with a sea that isn't there.
    idle: { on: 'hip', pose: { lean: -0.05, hip: 0.22, tip: -0.09, nod: 0, look: -0.12, l: [0.34, -0.5, 0.05], rf: [-0.34, 0, 0.2], lf: [0.2, 0, -0.06], walk: 0 }, breath: 0.022, rate: 0.3, sway: 0.055 },
  },
  moondancer: {
    dash: 'crescent',
    carry: 'low',
    // (The arms do half of it.)
    run: { lean: -0.05, step: 0.22, bob: -0.03, twist: 0.2, sway: 0.07, arm: { back: [0.6, 0, -0.66], mid: [0.76, -0.16, -0.24], front: [0.64, 0.1, 0.36] } },
    // Waiting for the music, a hand on her hip.
    idle: { on: 'hip', pose: { hip: 0.34, twist: -0.2, tip: 0.1, lean: -0.05, nod: 0.03, look: 0.08, l: HIP, rf: [-0.08, 0, 0.3], lf: [0.14, 0, -0.16], walk: 0 }, breath: 0.02, rate: 0.34, sway: 0.045 },
  },
  roseknight: {
    dash: 'roses',
    carry: 'enGarde',
    // (A hand to his heart all the way there.)
    run: { lean: 0.04, nod: 0.02, twist: 0.05, step: 0.05, bob: 0.03, arm: { back: [-0.04, -0.4, 0.5], mid: [-0.06, -0.38, 0.52], front: [-0.08, -0.35, 0.54] } },
    // ...and still there now. He leans to the sun a little.
    idle: { on: 'chest', pose: { lean: 0.03, nod: 0.05, tip: 0.05, hip: 0.1, l: [-0.14, -0.34, 0.5], rf: [-0.12, 0, 0.14], lf: [0.15, 0, -0.08], walk: 0 }, breath: 0.02, rate: 0.2, sway: 0.035 },
  },
  paleking: {
    dash: 'hands',
    carry: 'drag',
    // (It's a long way down from a throne, and he makes sure you know it.)
    run: { lean: -0.12, nod: 0.16, sway: 0.08, bob: 0.07, twist: 0.07, sink: 0.02, arm: { back: [0.44, -0.8, -0.2], mid: [0.46, -0.84, 0], front: [0.44, -0.8, 0.2] } },
    // Looks down his nose at whatever it is.
    idle: { pose: { lean: 0.02, nod: 0.18, look: -0.16, tip: -0.03, rf: [-0.24, 0, 0.06], lf: [0.24, 0, 0], walk: 0 }, breath: 0, sway: 0.012, rate: 0.09 },
  },
  highwayman: {
    dash: 'horse',
    carry: 'low',
    // (One hand keeping the coat back, out of the way of whatever's under it.)
    run: { lean: 0.24, nod: -0.16, side: 0.24, step: 0.04, twist: 0.1, arm: { back: [0.4, -0.5, -0.6], mid: [0.5, -0.66, -0.3], front: [0.42, -0.72, 0.1] } },
    // Leaning on something. There isn't anything there.
    idle: { on: 'hip', pose: { lean: -0.12, tip: 0.1, hip: -0.32, nod: 0.12, look: 0.24, l: [0.3, -0.52, 0.1], rf: [-0.1, 0, 0.02], lf: [0.02, 0, 0.3], walk: 0 }, breath: 0.018, rate: 0.26 },
  },
  starhorn: {
    dash: 'constellation',
    carry: 'sceptre',
    // (A hand's breadth off the floor, reading as he goes.)
    run: { drift: 0.46, lean: 0.14, nod: -0.06, sway: 0.02, arm: { back: [0.5, -0.42, 0.36], mid: [0.52, -0.38, 0.4], front: [0.54, -0.34, 0.44] } },
    // Looking up. He can see them in the day as well.
    idle: { pose: { lean: -0.1, nod: -0.22, look: 0.1, rf: [-0.14, 0, 0.04], lf: [0.15, 0, -0.02], walk: 0 }, breath: 0.015, rate: 0.16, sway: 0.02, look: 'search', drift: 0.1 },
  },
  stormskald: {
    dash: 'longship',
    carry: 'shoulder',
    // (In time to something.)
    run: { lean: 0.05, nod: -0.04, bob: 0.12, sway: 0.09, twist: 0.2, step: 0.1, arm: { back: [0.46, -0.56, -0.56], mid: [0.5, -0.72, 0.06], front: [0.3, -0.14, 0.78] } },
    // A hand to his chest, and his chest up: it's about to be the good verse.
    idle: { on: 'chest', pose: { lean: -0.12, nod: -0.08, tip: 0.05, hip: 0.12, l: [-0.14, -0.26, 0.46], ...WIDE, rf: [-0.36, 0, 0.12], lf: [0.32, 0, -0.06] }, breath: 0.045, rate: 0.42, sway: 0.04 },
  },
  snowchief: {
    dash: 'snowball',
    carry: 'drag',
    // (Through it, not over it: he's used to it being up to his knees.)
    run: { lean: 0.18, nod: -0.12, sink: 0.1, bob: 0.11, sway: 0.2, twist: 0.09, limp: 0.03, arm: { back: [0.6, -0.58, -0.3], mid: [0.66, -0.66, 0.1], front: [0.52, -0.52, 0.5] } },
    // Easy, and in no hurry. It's been a good winter.
    idle: { pose: { drop: 0.1, lean: 0.07, nod: 0.04, ...WIDE, rf: [-0.4, 0, 0.06], lf: [0.4, 0, 0.02] }, breath: 0.055, rate: 0.2, sway: 0.02 },
  },
  coldwarden: {
    dash: 'shatter',
    // (It hasn't walked anywhere in a thousand years: one knee up, the other leg hanging, and the hands out over the cold.)
    run: { float: { up: 0.95, rf: [-0.1, -0.93, -0.2], lf: [0.12, -0.36, 0.3] }, lean: -0.16, nod: 0.06, arm: { back: [0.66, -0.5, -0.04], mid: [0.68, -0.48, 0.02], front: [0.66, -0.46, 0.08] } },
    // (Nothing to do, and no weight to do it with: everything hangs.)
    idle: { pose: { lean: -0.07, nod: 0.12, tip: 0.02 }, float: { up: 0.8, rf: [-0.1, -0.9, -0.2], lf: [0.11, -0.82, -0.06] }, breath: 0.03, rate: 0.17, sway: 0.045 },
  },
  karrow: {
    dash: 'jaws',
    run: { lean: 0.32, nod: -0.3, sink: 0.08, bob: 0.06, sway: 0.08, twist: 0.14, arm: { back: [0.46, -0.6, 0.1], mid: [0.4, -0.45, 0.5], front: [0.22, -0.2, 0.85] } },
    idle: { pose: { drop: 0.09, lean: 0.28, nod: -0.2, ...WIDE }, breath: 0.05, rate: 0.45, look: 'search' },
  },
  oldking: {
    dash: 'carpet',
    carry: 'sceptre',
    // (Bolt upright, one hand behind him. It isn't running. It's arriving soon.)
    run: { lean: -0.34, nod: 0.14, twist: -0.1, back: 1, arm: { back: [0.02, -0.58, -0.6], mid: BEHIND, front: [0.05, -0.62, -0.56] } },
    idle: { on: 'back', pose: { lean: -0.08, nod: -0.02, l: BEHIND, back: 1, rf: [-0.18, 0, 0.1], lf: [0.18, 0, -0.02], walk: 0 }, breath: 0.012, rate: 0.2 },
  },
  starself: {
    dash: 'comet',
    // There isn't quite enough of it to keep it down.
    run: { step: 0.2, bob: -0.08, lean: -0.12, nod: 0.02, arm: { back: [0.5, -0.6, -0.36], mid: [0.56, -0.66, -0.02], front: [0.46, -0.5, 0.36] } },
    idle: { pose: { nod: -0.06 }, drift: 0.1, breath: 0.01, sway: 0.03, rate: 0.16 },
  },
  kingsfear: {
    dash: 'nearer',
    // Chin down, looking up at you; and its hands don't do anything at all, only hang there, open.
    run: { lean: -0.22, nod: 0.3, twist: -0.06, arm: { back: [0.42, -0.86, -0.16], mid: [0.44, -0.88, 0.02], front: [0.42, -0.86, 0.2] } },
    idle: { pose: { nod: 0.24, lean: -0.02, rf: [-0.2, 0, 0], lf: [0.2, 0, 0.05], walk: 0 }, breath: 0.008, rate: 0.12, sway: 0.01 },
  },
};

// ---------------------------------------------------------------------------------------------------------------
// Carrying things.

export type CarryId = 'enGarde' | 'low' | 'sceptre' | 'shouldered' | 'shoulder' | 'drag';
/** What's in the hand, as far as this goes: a wand's a different thing from a staff. */
export type Kept = Exclude<WeaponKind, 'staff'> | 'staff' | 'wand';
interface Carry {
  /** Standing (and on the move too, if it says so): see hold.ts. */
  hold?: Hold;
  /** On the move: the right hand, and the way the thing in it points. */
  move?: Pick<Stance, 'r' | 'rs' | 'rt'>;
}
/** A hand round a sword's grip, by where the blade's to point and (roughly) where the back of the hand is. (The hilts are set in
    the hand at a slant, 68 degrees round from the fist toward the thumb: so it's worked back from the blade.) */
export function gripped(at: Three, blade: Three, back: Three): NonNullable<Hold['r']> {
  const unit = (v: Three): Three => {
    const n = Math.hypot(...v);
    return [v[0] / n, v[1] / n, v[2] / n];
  };
  const b = unit(blade);
  const on = b[0] * back[0] + b[1] * back[1] + b[2] * back[2];
  const n = unit([back[0] - b[0] * on, back[1] - b[1] * on, back[2] - b[2] * on]);
  const [c, d] = [0.927, 0.375];
  return { at, thumb: [c * b[0] - d * n[0], c * b[1] - d * n[1], c * b[2] - d * n[2]], fist: [d * b[0] + c * n[0], d * b[1] + c * n[1], d * b[2] + c * n[2]] };
}
/** By manner, and by what it is; anything not here is carried as everybody carries it. (A sword's given
    by its blade; a staff lies along the fist, the other way about, with its head behind it: most else along the thumb.) */
export const CARRIES: Record<CarryId, Partial<Record<Kept, Carry>>> = {
  // The point toward them, always. (He stands side-on, so that's well round to the right of the way his chest is.)
  enGarde: {
    sword: { hold: { r: gripped([-0.58, -0.46, 0.4], [-0.57, 0.32, 0.76], [-0.79, -0.5, -0.24]) } },
    wand: { hold: { r: { at: [-0.58, -0.44, 0.4], thumb: [0.5, 0.68, -0.53], fist: [0.44, -0.73, -0.52] } } },
  },
  // Behind, and out of the light.
  low: {
    sword: { hold: { r: gripped([-0.5, -0.76, -0.12], [-0.38, -0.16, -0.91], [0.59, -0.6, -0.48]) }, move: { r: [-0.42, -0.66, -0.2], rs: 0.35, rt: [-0.42, 0.02, -0.9] } },
    wand: { move: { r: [-0.36, -0.7, -0.1], rs: 0.55, rt: [-0.35, -0.35, -0.86] } },
  },
  // Stood up at arm's length, as if it meant something.
  sceptre: {
    staff: { hold: { r: { at: [-0.6, -0.46, 0.5], thumb: [0.3, 0.05, 0.95], fist: [0.12, -0.99, 0] }, slip: -0.1 } },
    wand: { hold: { r: { at: [-0.34, -0.36, 0.56], thumb: [0.6, 0.1, 0.78], fist: [0.08, -0.99, 0.02] } } },
    sword: { hold: { r: gripped([-0.46, -0.52, 0.46], [-0.1, 0.97, 0.2], [-0.72, 0.13, 0.63]) } },
  },
  // Up against the shoulder, on parade.
  shouldered: {
    staff: { hold: { r: { at: [-0.4, -0.56, 0.42], thumb: [0.2, 0.05, 0.97], fist: [0.2, -0.97, 0.1] }, moving: true, slip: -0.05 } },
    wand: { hold: { r: { at: [-0.3, -0.5, 0.42], thumb: [0.4, 0.05, 0.9], fist: [0.12, -0.98, 0.1] }, moving: true } },
    sword: { hold: { r: gripped([-0.34, -0.55, 0.4], [-0.16, 0.98, -0.06], [-0.72, 0.24, 0.6]), moving: true } },
    spear: { hold: { r: { at: [-0.44, -0.52, 0.42], thumb: [-0.16, 0.98, -0.03], fist: [0.35, 0, 0.94] }, slip: 0.1 } },
  },
  // Over it, like a side of beef.
  shoulder: {
    sword: { hold: { r: gripped([-0.34, -0.3, 0.5], [-0.24, 0.5, -0.83], [-0.72, 0.57, 0.31]), moving: true } },
    staff: { hold: { r: { at: [-0.34, -0.4, 0.46], thumb: [0.3, 0.75, 0.5], fist: [0.66, -0.36, 0.64] }, moving: true } },
  },
  // Too much trouble to lift till it's wanted.
  drag: {
    sword: { hold: { r: gripped([-0.5, -0.8, -0.08], [-0.36, -0.36, -0.86], [0.59, -0.6, -0.48]) }, move: { r: [-0.44, -0.78, -0.12], rs: 0.3, rt: [-0.4, -0.3, -0.86] } },
  },
};

// ---------------------------------------------------------------------------------------------------------------

const swing = (s: ArmSwing, f: number, side: number, out: Three) => {
  const b = (f * (f - 1)) / 2;
  const m = 1 - f * f;
  const n = (f * (f + 1)) / 2;
  for (let i = 0; i < 3; i++) out[i] = b * s.back[i] + m * s.mid[i] + n * s.front[i];
  out[0] *= side;
};
const mix = (out: Three, to: Three, k: number) => {
  for (let i = 0; i < 3; i++) out[i] += (to[i] - out[i]) * k;
};
const FEET: Three[] = [[-0.12, -0.9, 0], [0.12, -0.88, 0]];

/** What the body's doing, for one frame of it. */
export interface Now {
  /** Seconds, by its own clock. */
  t: number;
  /** Where the stride is: 1 as the left foot's furthest forward, -1 the right (0: not on the move), and how that's going. */
  f: number;
  df: number;
  /** How much of its run there is, and of its standing about (0..1 each). */
  moving: number;
  still: number;
  /** Where its feet are to be for that is made up its mind about sooner: they've to be picked up and put there. */
  feet?: number;
  /** ...and how much of either the arms may have (none, with a blow or a cast in them), and the trunk (some). */
  arms: number;
  trunk: number;
  /** Which hands have nothing in them. */
  right: boolean;
  left: boolean;
  /** ...and the left, stood still: what's carried in both may be stood up in the one. (Nothing said: it's the same as on the move.) */
  spare?: boolean;
  /** Both on the one thing (or each with its own): the arms are left as they are. */
  both: boolean;
  /** How much slighter it is than the figures these were set down for (0: as broad as any; 1: as slight as they come). */
  slim?: number;
}

/** How far out to the side a hand hangs that's so far out, and so high, on the barrel of a body these were set down for: on any other,
    either with no more than half the waist to it or with its shoulders well out past its hips, the same place is right out in the
    air. (One that's held up, to say something with, is where it was.) */
const beside = (x: number, y: number, slim: number) => {
  const low = Math.min(1, Math.max(0, -y * 3.2 - 0.6)) * slim;
  return x > 0.2 ? x + (0.2 + (x - 0.2) * 0.35 - x) * low : x;
};
/** ...and how far down it stands. A squat, on legs with hardly a knee to them, was no more than a way of standing. */
const down = (drop: number, slim: number) => Math.min(EASE.drop, drop * (1 - 0.5 * slim));

/** Stood about, and not about to be hit: however a form has of standing, it's standing. Its knees are all but straight (and a leg
    shortened by a fiftieth is a knee bent by twenty degrees), its feet are level or nearly, and its back's over them. What's
    its own about it is its hands, its hips and its head. (`apart`: one foot no further ahead of the other than that; `under`: nor nearer
    to it than that, side to side: any closer, and his knees are together.) */
const EASE = { drop: 0.01, apart: 0.17, under: 0.44, off: 0.04, tip: 0.02, sway: 0.016, lean: [-0.08, 0.09] };
const within = (x: number, lo: number, hi: number) => (x < lo ? lo : x > hi ? hi : x);

const arm: Three = [0, 0, 0];
const near: Three = [0, 0, 0];
const level: [Three, Three] = [[0, 0, 0], [0, 0, 0]];
const foot: Three = [0, 0, 0];
/** A form's way of moving, laid over a stance (which is written over). */
export function bear(s: Stance, m: Manner, n: Now): Stance {
  const { t, f, df, slim = 0 } = n;
  const g = m.run;
  const go = g ? n.moving : 0;
  let lp = s.lp;
  let sink = 0;
  let walk = s.walk;
  let hang = s.hang;
  if (g && go > 0.001) {
    const by = go * n.trunk;
    s.lean += (g.lean ?? 0) * by;
    s.nod += (g.nod ?? 0) * by;
    s.tip += ((g.tip ?? 0) - (g.sway ?? 0) * f) * by;
    s.twist += (g.twist ?? 0) * -f * by;
    s.look += (g.twist ?? 0) * f * by - (g.side ?? 0) * by;
    s.twist += (g.side ?? 0) * by;
    sink += ((g.sink ?? 0) + (g.bob ?? 0) * f * f) * go;
    const step = g.step ?? 0;
    s.lh += (step + (g.limp ?? 0)) * Math.max(0, df) * go;
    s.rh += step * Math.max(0, -df) * go;
    if (g.arm) {
      s.pump = Math.max(s.pump, go);
      if (n.left) {
        swing(g.arm, -f, 1, arm);
        arm[0] = beside(arm[0], arm[1], 0.6);
        // (Behind the back it's there at a walk as well: half swinging, it'd go through him.)
        const was = lay(s, 'l', arm, (g.back ? Math.min(1, go * 4) : go) * n.arms);
        s.back += ((g.back ?? 0) - s.back) * was;
      }
      if (n.right) {
        swing(g.arm, f, -1, arm);
        arm[0] = -beside(-arm[0], arm[1], 0.6);
        lay(s, 'r', arm, go * n.arms);
      } else if (!n.both) {
        // (With something in it: it's carried as it's carried, and swings about that as much as the form's other arm would
        // let it. Which way the thing points is its own affair: see `rt`.)
        swing(g.arm, f, -1, arm);
        const share = 0.55 * go * n.arms;
        for (let i = 0; i < 3; i++) s.r[i] += (arm[i] - g.arm.mid[i] * (i ? 1 : -1)) * share;
      }
    }
    if (g.drift) {
      sink -= (0.03 + 0.025 * Math.sin(t * 2.1)) * go;
      hover(s, g.drift, t, claim(go, walk));
      walk *= 1 - go;
      hang = Math.max(hang, go);
    } else if (g.float) {
      sink -= levitate(s, g.float, t, claim(go, walk)) * go;
      walk *= 1 - go;
      hang = Math.max(hang, go);
    }
  }
  const i = m.idle;
  const st = i ? n.still : 0;
  if (i && st > 0.001) {
    const p = i.pose;
    const beat = Math.sin(t * (i.rate ?? 0.3) * Math.PI * 2);
    const by = st * n.trunk;
    s.lean += (within(p.lean ?? 0, EASE.lean[0], EASE.lean[1]) + (i.breath ?? 0) * 0.6 * beat) * by;
    s.nod += ((p.nod ?? 0) - (i.breath ?? 0) * 0.7 * beat) * by;
    s.tip += within(p.tip ?? 0, -EASE.tip, EASE.tip) * by;
    s.tip += Math.min(EASE.sway, i.sway ?? 0) * Math.sin(t * (i.rate ?? 0.3) * Math.PI) * by;
    s.twist += (p.twist ?? 0) * by;
    s.hip += (p.hip ?? 0) * by;
    s.look += ((p.look ?? 0) + about(i.look, t)) * by;
    sink += down(p.drop ?? 0, slim) * st;
    if (p.l && (n.spare ?? n.left)) {
      near[0] = beside(p.l[0], p.l[1], 1);
      near[1] = p.l[1];
      near[2] = p.l[2];
      const was = lay(s, 'l', near, st * n.arms);
      lp += ((p.lp ?? 0) - lp) * was;
      s.back += ((p.back ?? 0) - s.back) * was;
      s.rests += ((i.on === 'hip' || i.on === 'waist' || i.on === 'chest' ? 1 : 0) - s.rests) * was;
    }
    // (The other does the same if there's room for the two of them there.)
    if (p.l && n.right && i.on !== 'waist' && i.on !== 'chest' && i.on !== 'face') {
      arm[0] = -beside(p.l[0], p.l[1], 1);
      arm[1] = p.l[1];
      arm[2] = p.l[2];
      lay(s, 'r', arm, st * n.arms);
    }
    if (i.drift) {
      sink -= (0.05 + 0.03 * Math.sin(t * 1.5)) * st;
      hover(s, i.drift, t, claim(st, walk));
      walk *= 1 - st;
      hang = Math.max(hang, st);
    } else if (i.float) {
      sink -= levitate(s, i.float, t, claim(st, walk)) * st;
      walk *= 1 - st;
      hang = Math.max(hang, st);
    } else if (p.walk === 0) {
      const on = Math.max(st, n.feet ?? 0);
      const k = claim(on, walk);
      s.turns += (p.hip ?? 0) * on * Math.max(0, 1 - Math.max(0, (p.drop ?? 0) - 0.05) / 0.25);
      if (p.rf && p.lf) {
        const r = level[0];
        const l = level[1];
        for (let n = 0; n < 3; n++) {
          r[n] = p.rf[n];
          l[n] = p.lf[n];
        }
        const over = (Math.abs(l[2] - r[2]) - EASE.apart) / 2;
        if (over > 0) {
          const by = over * Math.sign(l[2] - r[2]);
          r[2] += by;
          l[2] -= by;
        }
        const near = (EASE.under - (l[0] - r[0])) / 2;
        if (near > 0) {
          r[0] -= near;
          l[0] += near;
        }
        // (And the two of them under him: set off ahead of his hips, or to a side, he's leaning on something that isn't there.)
        for (const n of [0, 2]) {
          const off = (l[n] + r[n]) / 2;
          const by = off - within(off, -EASE.off, EASE.off);
          l[n] -= by;
          r[n] -= by;
        }
        mix(s.rf, r, k);
        mix(s.lf, l, k);
      }
      walk *= 1 - on;
      hang *= 1 - on;
    }
  }
  s.walk = walk;
  s.hang = hang;
  s.lp = lp;
  if (sink) {
    s.sink += sink;
    s.drop += sink;
  }
  return s;
}
/** Off the ground: the arms out for balance, low as it goes up and lifting as it comes down, the elbows easy. (The jump
    the figures came with throws them straight out like a scarecrow's, and turns each forearm about on the way there.) */
const RISING: Three = [0.5, -0.66, 0.16];
const FALLING: Three = [0.72, -0.24, 0.2];
/** `by` of that, over a stance (written over); `up`: 1 going up, 0 coming down; `r`, `l`: which arms are free for it. */
export function aloft(s: Stance, by: number, up: number, r: boolean, l: boolean, points?: Three): Stance {
  for (let i = 0; i < 3; i++) arm[i] = FALLING[i] + (RISING[i] - FALLING[i]) * up;
  s.pump = Math.max(s.pump, by);
  if (l) s.back *= 1 - lay(s, 'l', arm, by);
  if (r) {
    arm[0] *= -1;
    lay(s, 'r', arm, by);
    // (How long that is, is how much it's meant.)
    if (points) mix(s.rt, points, by);
  }
  return s;
}
/** How far to take a limb's place to a new one, that's to have `by` of it, when the clips have `clips` of it now and
    whatever's under this has the rest. */
function claim(by: number, clips: number): number {
  const rest = (1 - by) * (1 - clips);
  return by + rest > 0 ? by / (by + rest) : 0;
}
/** A hand taken to its place by so much, out of whatever else has it (the clips, or the stance under this). */
function lay(s: Stance, side: 'l' | 'r', to: Three, by: number): number {
  const rs = side === 'l' ? s.ls : s.rs;
  const k = claim(by, rs);
  mix(s[side], to, k);
  if (side === 'l') s.ls = rs * (1 - by);
  else s.rs = rs * (1 - by);
  return k;
}
/** The feet let hang, `back` behind, not quite together and never quite still. */
function hover(s: Stance, back: number, t: number, by: number) {
  for (let j = 0; j < 2; j++) {
    foot[0] = FEET[j][0];
    foot[1] = FEET[j][1] + back * 0.18;
    foot[2] = -back - 0.05 * j + 0.05 * Math.sin(t * 1.7 + j * 1.9);
    mix(j ? s.lf : s.rf, foot, by);
  }
}
/** The feet held where they're to be, swinging a little from the knee; and how high up that is, just now. */
function levitate(s: Stance, fl: Float, t: number, by: number): number {
  t *= fl.quick ?? 1;
  for (let j = 0; j < 2; j++) {
    const to = j ? fl.lf : fl.rf;
    foot[0] = to[0];
    foot[1] = to[1] + 0.02 * Math.sin(t * 1.5 + j * 2.2);
    foot[2] = to[2] + 0.05 * Math.sin(t * 1.5 + 0.7 + j * 1.9);
    mix(j ? s.lf : s.rf, foot, by);
  }
  return fl.up + (0.1 / Math.sqrt(fl.quick ?? 1)) * Math.sin(t * 1.5);
}
/** One stance's way of being held up (its feet, and how high it is), given to another. */
export function heldUp(out: Stance, as: Stance): Stance {
  out.walk = as.walk;
  out.hang = as.hang;
  out.sink = as.sink;
  out.drop = as.drop;
  out.rb = as.rb;
  out.lb = as.lb;
  out.rh = as.rh;
  out.lh = as.lh;
  for (let i = 0; i < 3; i++) {
    out.rf[i] = as.rf[i];
    out.lf[i] = as.lf[i];
  }
  return out;
}
/** Which way the head's turned, of its own accord. */
function about(how: Standing['look'], t: number): number {
  if (!how) return 0;
  // (Clockwork goes from one place to the next, and stops there; a bird's quicker, and doesn't care to be seen at it.)
  const every = how === 'clockwork' ? 1.1 : how === 'bird' ? 0.8 : 2.6;
  const n = Math.floor(t / every);
  const at = (i: number) => Math.sin(i * 12.9898 + 4.1) * 0.5 + (how === 'clockwork' ? 0 : Math.sin(i * 5.3) * 0.25);
  const quick = how === 'search' ? 0.7 : 0.09;
  const k = Math.min(1, (t - n * every) / quick);
  const e = k * k * (3 - 2 * k);
  return (at(n - 1) + (at(n) - at(n - 1)) * e) * (how === 'search' ? 0.6 : 0.8);
}

/** How a dash holds the body, whole, made once. */
const HELD = new Map<DashId, Stance>();
export function dashPose(id: DashId): Stance | null {
  const p = DASHES[id].pose;
  if (!p) return null;
  let s = HELD.get(id);
  if (!s) HELD.set(id, (s = blank({ drop: 0, edge: 1, ...p })));
  return s;
}
