/* What a hero's own magic is drawn with that takes a moment to make, so it can be made behind the loading screen (see
   prewarm in scene.ts) and not in the middle of the move. Only for whoever carries it: the rest cost nothing. */
import type { SpellId, StaffId } from '../engine/types';
import type { PropKind } from './cutaway';
import { duetsIn } from './duets';

type Needs = Partial<Record<PropKind, number>>;
/** The nine kings, each a whole figure with a sword of his own; ten steps of light, and an echo; a shadow, and its sunset; the Clans' dead. */
const BY_STAFF: Partial<Record<StaffId, Needs>> = { ninecrown: { kingecho: 9, crownblade: 1 }, tenthstep: { lightstair: 1, loosestep: 1, steplance: 1, stairecho: 1 }, longshadow: { shade: 2, lowsun: 1 }, holdfast: { irontide: 1, ironball: 1, ironchain: 1, irontake: 4, cloudsea: 1, emberdusk: 1 }, winterkeep: { clansman: 5, clanranks: 1, iceaxe: 1, spire: 24, snowburst: 4 }, commonwood: { greatwood: 1, undergrowth: 1, foliage: 2, blossom: 1, root: 8 } };
/** Which blood it'll be is luck, so all of the rare kinds: one of each thing they're made of (each has paint of its own
    to be worked out, and more of the same are quick). */
/** The first look at the King's Stair (see firstsight.ts). */
const FIRST: Needs = { kingtower: 1, kingtop: 1, stairsky: 1, echostone: 4 };
const BY_SPELL: Partial<Record<SpellId, Needs>> = {
  scalesoftruth: { judge: 1, skyhole: 1, rift: 1 },
  locustswarm: { locusts: 1 },
  parasite: { parasite: 1 },
  downpour: { cloud: 1 },
  drought: { newstar: 1 },
  nestofnight: { ink: 9, nightsnake: 8 },
  shadowtravel: { ink: 2 },
  slipstream: { echo: 4 },
  quicksand: { quicksand: 1, crag: 9 },
  subjugate: { blackbolt: 20, pall: 1, skyhole: 1 },
  tidewyrm: { sea: 1, nightsky: 1, wyrm: 1, surge: 3, waterball: 1, downpour: 1 },
  whiteout: { snowkin: 3, northlight: 1, northtrail: 2, drift: 1, snowball: 1, snowstar: 1, snowburst: 4, sack: 1, snowarm: 5, coal: 1, swipe: 2, gust: 1 },
  stillwind: { adrift: 2, cleft: 1, echo: 3 },
  bladechoir: { choirsky: 1, choir: 1, songring: 1, glassblade: 1, bladestream: 1, bladerain: 1, golddust: 1 },
  pyrebeast: { phoenix: 1, firebird: 1, emberdusk: 1, cloudsea: 1, quills: 1, stoop: 1, firewall: 2, rift: 1, blackland: 1 },
  longwaydown: { kingtower: 1, kingsteps: 1, kingtop: 1, stairsky: 1, echostone: 3, root: 3, tome: 1 },
  grudgestar: { grudge: 1, dome: 1, crag: 6 },
  blooddraw: { bloodball: 1, splashcrown: 1, drops: 1, lily: 1, sickle: 1, blossom: 1, oak: 1, root: 1, foliage: 1, pool: 1 },
};

/** Two of them together (see duets.ts). */
const BY_DUET: Record<string, Needs> = {
  nightmother: { greateye: 1, manyeyes: 1, nightsnake: 9, ink: 9, blacksun: 1, skyfire: 1, skyash: 1, blackland: 1, wildfire: 1, blackfire: 9, murk: 1 },
  thunderdeep: { voltsea: 1, sea: 1, nightsky: 1, wyrm: 1, surge: 3, waterball: 1, downpour: 1, serpent: 2, cloud: 3, beam: 2 },
  wyrmglass: { icesea: 1, icebreak: 1, sea: 1, nightsky: 1, wyrm: 1, waterball: 1, northlight: 1, snowstar: 1, snowburst: 3 },
  cinderspire: { pyrespire: 1, phoenix: 1, emberdusk: 1, cloudsea: 1, firewall: 3, blackland: 1 },
  crownofmoons: { cosmos: 1, galaxy: 1, moon: 1, silvermoon: 2, world: 6, newstar: 1, nova: 5 },
  skyshear: { cutsky: 1, panes: 3, adrift: 2, slash: 6 },
  titanfold: { rend: 1, titanhand: 8, wire: 9, gale: 2 },
  quietharvest: { rend: 1, reaper: 1, tollscythe: 1, wake: 2, soul: 6, slash: 2 },
  stormcage: { wire: 2, cloud: 3, circle: 1, orb: 1 },
  longsecond: { serpent: 2, stillbolt: 17, shackles: 8, island: 3, clock: 1, cloud: 1, dome: 1 },
  starsnow: { starflakes: 1, greatstar: 1, snowstar: 2, snowburst: 2, wire: 30 },
  blackhalo: { corona: 2, newstar: 1, cosmos: 1, murk: 1 },
  moonpitch: { fieldgiant: 1, moon: 1, nova: 1, orb: 1 },
  shadowplay: { shadowscreen: 1 },
  runninghills: { kettle: 1, herd: 2 },
  bottomless: { newstar: 2, void: 1, well: 2, beam: 4, nova: 1 },
  backtoback: { twister: 1, spear: 2, ribbon: 6, gale: 2 },
  stormwaltz: { bloom: 1, ballroom: 1, pyrespire: 1, gale: 1 },
  littlesnow: { grimoire: 1, stillwater: 1, silvermoon: 1, snowstar: 1, snowglobe: 1, snowburst: 2, drift: 9 },
  happilynever: { grimoire: 2, popup: 17, paperdragon: 1, paperfire: 1, cardletter: 6 },
};

/** The props to have ready for a hero carrying these, and how many of each. (`perrin`: and if he's with them.) */
export function propsOf(staff: StaffId, spells: SpellId[], first = false, perrin = false): [PropKind, number][] {
  const needs = { ...spells.reduce<Needs>((all, id) => ({ ...all, ...BY_SPELL[id] }), { ...BY_STAFF[staff] }), ...(first && FIRST), ...(perrin && BY_DUET.backtoback) };
  return Object.entries(duetsIn(spells, staff).reduce<Needs>((all, id) => ({ ...all, ...BY_DUET[id] }), needs)) as [PropKind, number][];
}
