/* The great moves' own sounds: a rise that swells for the last seconds before the blow and then breaks off, and the blow.
   (They're made by scripts/make-voices.py.) */

/** A beat of nothing at all, between the two. */
export const HUSH = 0.3;
/** By move: when its blow lands (in its script's seconds), and how long its rise is. (`still`: when everything goes quiet, to
    stay so till the rise.) */
export const VOICED: Record<string, { blow: number; rise: number; still?: number }> = {
  sunfall: { blow: 2.22, rise: 1.5 },
  blazetale: { blow: 5.77, rise: 2.6 },
  barrage: { blow: 5.77, rise: 1 },
  pyrebeast: { blow: 13.95, rise: 3 },
  beginnersluck: { blow: 6.97, rise: 1.8 },
  elderwood: { blow: 6.12, rise: 2.6 },
  fullstop: { blow: 6.12, rise: 2.4 },
  unwritten: { blow: 6.07, rise: 2.8 },
  severance: { blow: 3.02, rise: 1.5 },
  ninekings: { blow: 9.87, rise: 3.2 },
  fetters: { blow: 7.07, rise: 2.4 },
  starbreaker: { blow: 5.57, rise: 2 },
  hundredpalms: { blow: 10.65, rise: 2 },
  verdict: { blow: 2.47, rise: 1.5 },
  wordunbound: { blow: 5.87, rise: 2.6 },
  heavenfall: { blow: 5.17, rise: 1 },
  stormdrake: { blow: 14.93, rise: 3.2 },
  abyssorbs: { blow: 11.33, rise: 2.8 },
  thunderfang: { blow: 10.4, rise: 2.6 },
  ironremembers: { blow: 10.72, rise: 3 },
  manyroots: { blow: 13.47, rise: 2.6 },
  winterkeeps: { blow: 13.05, rise: 3 },
  zero: { blow: 2.47, rise: 1.5 },
  moonread: { blow: 7.02, rise: 2.8 },
  stormfang: { blow: 8.42, rise: 1.6 },
  tidewyrm: { blow: 10.95, rise: 2.6 },
  colossus: { blow: 12.55, rise: 3 },
  mountainfall: { blow: 7.02, rise: 0.95 },
  earthdrum: { blow: 6.42, rise: 0.85 },
  gravemoon: { blow: 17.88, rise: 3 },
  longwaydown: { blow: 16.17, rise: 3 },
  subjugate: { blow: 2.72, rise: 2.4 },
  bloodeclipse: { blow: 8.03, rise: 0.55 },
  mindthestep: { blow: 8.35, rise: 2.2 },
  afraidofthedark: { blow: 9.26, rise: 2.8 },
  ninefold: { blow: 8.07, rise: 1.8 },
  harvest: { blow: 6.72, rise: 2.6 },
  curtaincall: { blow: 7.27, rise: 2.4 },
  blackpyre: { blow: 9.95, rise: 3.2 },
  nightmother: { blow: 8.37, rise: 1.9, still: 5.92 },
  heavenbreak: { blow: 9.4, rise: 2.4 },
  riftrend: { blow: 11.75, rise: 2.6 },
  'blood.scythes': { blow: 5.52, rise: 2 },
  'blood.tree': { blow: 8.35, rise: 2.8 },
  'blood.undertow': { blow: 8.95, rise: 2.6 },
  'blood.last': { blow: 8.08, rise: 3.2 },
  tempest: { blow: 7.13, rise: 2.4 },
  heavenpiercer: { blow: 6.77, rise: 0.5 },
  thousanddawns: { blow: 6.02, rise: 2.6 },
  genesis: { blow: 26.02, rise: 3.4 },
  'scales.for': { blow: 5.9, rise: 0.32 },
  'scales.against': { blow: 5.62, rise: 0.32 },
  stillwind: { blow: 8.22, rise: 2.0, still: 1.2 },
  'whiteout.snowman': { blow: 11.73, rise: 1.6 },
  'whiteout.snowwolf': { blow: 11.83, rise: 2.2 },
  'whiteout.yeti': { blow: 12.93, rise: 2.2 },
  'whiteout.mammoth': { blow: 13.47, rise: 3 },
  'whiteout.krampus': { blow: 20.12, rise: 1.6 },
};
/** When its rise starts. */
export const riseAt = (id: string) => Math.max(0, VOICED[id].blow - HUSH - VOICED[id].rise);
/** The moves a spell may turn into. */
export const VOICES_OF: Record<string, string[]> = {
  blooddraw: ['blood.scythes', 'blood.tree', 'blood.undertow', 'blood.last'],
  whiteout: ['whiteout.snowman', 'whiteout.snowwolf', 'whiteout.yeti', 'whiteout.mammoth', 'whiteout.krampus'],
  scalesoftruth: ['scales.for', 'scales.against'],
};
export const voicesOf = (moves: readonly (string | null | undefined)[]) => moves.flatMap((id) => (!id ? [] : (VOICES_OF[id] ?? (VOICED[id] ? [id] : []))));
