/* Every sound in the game. Combat, portal and interface sounds are from the SFX Kit by Wyzowl (CC0); the elemental
   casts, the block, the bow and the locusts are our own; the music is three CC0 pieces from OpenGameArt. See
   assets/audio/CREDITS.md. */

export const SFX_FILES = {
  swing: [require('../../assets/audio/sfx/swing_1.wav'), require('../../assets/audio/sfx/swing_2.wav'), require('../../assets/audio/sfx/swing_3.wav')],
  swing_heavy: [require('../../assets/audio/sfx/swing_heavy.wav')],
  cast_whoosh: [require('../../assets/audio/sfx/cast_whoosh.wav')],
  hit: [require('../../assets/audio/sfx/hit_1.wav'), require('../../assets/audio/sfx/hit_2.wav'), require('../../assets/audio/sfx/hit_3.wav')],
  hit_spell: [require('../../assets/audio/sfx/hit_spell.wav'), require('../../assets/audio/sfx/hit_magic.wav')],
  hit_heavy: [require('../../assets/audio/sfx/hit_heavy.wav')],
  hurt: [require('../../assets/audio/sfx/hurt.wav')],
  block: [require('../../assets/audio/sfx/block.wav')],
  clang_big: [require('../../assets/audio/sfx/clang_big.wav')],
  slam: [require('../../assets/audio/sfx/slam.wav')],
  finisher: [require('../../assets/audio/sfx/finisher.wav')],
  thunder: [require('../../assets/audio/sfx/thunder.wav')],
  drum: [require('../../assets/audio/sfx/drum.wav')],
  boom: [require('../../assets/audio/sfx/boom.wav')],
  explosion: [require('../../assets/audio/sfx/explosion.wav')],
  rumble: [require('../../assets/audio/sfx/rumble.wav')],
  charge: [require('../../assets/audio/sfx/charge.wav')],
  portal_open: [require('../../assets/audio/sfx/portal_open.wav')],
  dive: [require('../../assets/audio/sfx/dive.wav')],
  gather: [require('../../assets/audio/sfx/gather.wav')],
  appear: [require('../../assets/audio/sfx/appear.wav')],
  poof: [require('../../assets/audio/sfx/poof.wav')],
  blink: [require('../../assets/audio/sfx/blink.wav')],
  pickup: [require('../../assets/audio/sfx/pickup.wav')],
  shimmer: [require('../../assets/audio/sfx/shimmer.wav')],
  coin: [require('../../assets/audio/sfx/coin.wav')],
  tap: [require('../../assets/audio/sfx/tap.wav')],
  open: [require('../../assets/audio/sfx/open.wav')],
  equip: [require('../../assets/audio/sfx/equip.wav')],
  victory: [require('../../assets/audio/sfx/victory.wav')],
  defeat: [require('../../assets/audio/sfx/defeat.wav')],
  page: [require('../../assets/audio/sfx/page.wav')],
  bow: [require('../../assets/audio/sfx/bow.wav')],
  cast_fire: [require('../../assets/audio/sfx/cast_fire.wav')],
  cast_ice: [require('../../assets/audio/sfx/cast_ice.wav')],
  cast_lightning: [require('../../assets/audio/sfx/cast_lightning.wav')],
  cast_dark: [require('../../assets/audio/sfx/cast_dark.wav')],
  cast_light: [require('../../assets/audio/sfx/cast_light.wav')],
  swarm: [require('../../assets/audio/sfx/swarm.wav')],
  cast_wind: [require('../../assets/audio/sfx/cast_wind.wav')],
} as const;

export const MUSIC_FILES = {
  town: require('../../assets/audio/music/town.m4a'),
  battle: require('../../assets/audio/music/battle.m4a'),
  boss: require('../../assets/audio/music/boss.m4a'),
} as const;

export type SfxId = keyof typeof SFX_FILES;
export type MusicId = keyof typeof MUSIC_FILES;
