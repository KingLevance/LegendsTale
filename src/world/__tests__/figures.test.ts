import { beforeAll, describe, expect, it, jest } from '@jest/globals';

/* The game's own bodies, put together and moved by the game's own code, and measured as they go: see scripts/measure-figures.mjs,
   which does it for every body there is and everything it does. This is a few of each sort, through what goes wrong first. */

declare const process: { cwd(): string; execPath: string };
const { execFileSync } = jest.requireActual<{ execFileSync(file: string, args: string[], how: { cwd: string; encoding: string; maxBuffer: number }): string }>('node:child_process');

type Seen = Record<string, Record<string, Record<string, [number, number, string?]>>>;

/** One of each build there is: the hero's coat; plate; a tabard; a skirt on a big one; a dress; a child; a soldier, whose arms are
    drawn in one with him; one whose bones don't run along their own length; and one whose legs come down to a point. */
const BODIES = ['hero', 'form.knight', 'form.paladin', 'form.warchief', 'form.witch', 'form.thornling', 'folk.kids.0', 'foe.knight.blackKnight', 'boss.TheStove'];
const GOING = ['walk', 'jog', 'run'];
const STOPS = ['walk.stop', 'run.stop'];
const ALL = ['stand', ...GOING, ...STOPS, 'jump', 'falls.crumple'];
const UP = ALL.slice(0, -1);
/** What isn't right yet, and how far off it is: no further than that. (An iron stove, on two short legs with a foot half as long as the
    leg: it squats, and tips its toes right up as it runs. The big chief's thighs, at a run, come a little way through his furs, and his ankle turns sharply on the first step of it. The witch is off the
    ground for a moment as she sets off, and turns a hand over as she stops. The big chief's and the thornling's legs aren't a pair as they're
    made; and the black knight's thighs are plate, right up against the plate that hangs over them.) */
const KNOWN: Record<string, Record<string, number>> = {
  'boss.TheStove': { crouch: 28.5, late: 6.8, toes: 1.8, sinks: 0.18 },
  'form.warchief': { pokes: 0.08, pops: 26, askew: 0.075 },
  'form.thornling': { askew: 0.11 },
  'foe.knight.blackKnight': { pokes: 0.075 },
  'form.witch': { hovers: 0.085, pops: 23 },
};

describe('bodies, as they go', () => {
  let seen: Seen;
  beforeAll(() => {
    seen = JSON.parse(execFileSync(process.execPath, ['scripts/measure-figures.mjs', '--quiet', '1', '--json', '-', '--skin', '6', '--body', BODIES.join(','), '--do', ALL.join(',')], { cwd: process.cwd(), encoding: 'utf8', maxBuffer: 1 << 26 })) as Seen;
  }, 240000);
  /** Whoever's over it, in any of those: so a failure says who, and doing what. */
  const over = (fault: string, most: number, deeds: string[]) =>
    Object.entries(seen).flatMap(([body, did]) => deeds.filter((d) => did[d]?.[fault] && did[d][fault][0] > (KNOWN[body]?.[fault] ?? most)).map((d) => `${body} ${d} ${did[d][fault].join(' ')}`));

  it('are all there, each of them doing all of it', () => {
    expect(Object.keys(seen).sort()).toEqual([...BODIES].sort());
    for (const did of Object.values(seen)) expect(Object.keys(did).sort()).toEqual([...ALL].sort());
  });

  it('are all somewhere, all of the time', () => {
    expect(over('lost', 0, ALL)).toEqual([]);
    for (const did of Object.values(seen)) for (const d of ALL) expect(did[d].lost).toBeDefined();
  });

  it('stand up straight on both feet, under their own hips', () => {
    expect(over('wide', 1.6, ['stand', ...STOPS])).toEqual([]);
    expect(over('crouch', 25, ['stand', ...STOPS])).toEqual([]);
    expect(over('slant', 7.5, ['stand', ...STOPS])).toEqual([]);
    expect(over('stagger', 0.2, ['stand', ...STOPS])).toEqual([]);
    expect(over('leans', 9, ['stand', ...STOPS])).toEqual([]);
  });

  // (Every bone was where it ought to be, and the hero ran about on a left thigh that had been drawn in toward the right one.)
  it('have the one leg on its bones as the other is', () => {
    expect(over('askew', 0.035, ['stand'])).toEqual([]);
    for (const b of ['hero', 'form.knight', 'form.witch']) expect([b, !!seen[b].stand.askew]).toEqual([b, true]);
  });

  it('let an empty arm hang at their side, however broad they are', () => {
    for (const b of ['hero', 'form.knight', 'form.warchief', 'form.thornling']) expect([b, seen[b].stand.armOut[0] < 28]).toEqual([b, true]);
  });

  it('come to a stand once: no foot dragged in under them, and nothing still settling half a second after', () => {
    expect(over('slide', 0.09, STOPS)).toEqual([]);
    expect(over('late', 5, STOPS)).toEqual([]);
    expect(over('pops', 20, UP)).toEqual([]);
  });

  // (Half of them were never looked at: whoever has what he's holding drawn in one with him had nothing to tell his clothes by.)
  it('are all looked at: arms, clothes and what they’re holding', () => {
    for (const [body, did] of Object.entries(seen)) expect([body, !!did.stand.sunk]).toEqual([body, true]);
    expect(seen['foe.knight.blackKnight'].stand.dug).toBeDefined();
  });

  it('lie on the ground with what they were holding, and not through it', () => {
    expect(over('dug', 0.45, ['falls.crumple'])).toEqual([]);
  });

  it('keep their knees over their feet, and every joint within what a joint does', () => {
    expect(over('bow', 11, UP)).toEqual([]);
    expect(over('splay', 12, UP)).toEqual([]);
    expect(over('spun', 28, UP)).toEqual([]);
    expect(over('back', 8, UP)).toEqual([]);
    expect(over('folded', 152, UP)).toEqual([]);
    expect(over('hip', 1.05, UP)).toEqual([]);
    expect(over('toes', 1.05, UP)).toEqual([]);
    expect(over('elbow', 25, UP)).toEqual([]);
    expect(over('wrist', 90, UP)).toEqual([]);
  });

  it('keep their feet on the ground they go over, and out of it', () => {
    expect(over('sinks', 0.035, UP)).toEqual([]);
    expect(over('slide', 0.09, GOING)).toEqual([]);
    expect(over('hovers', 0.05, ['stand', 'walk'])).toEqual([]);
  });

  it('keep their legs inside their clothes', () => {
    expect(over('pokes', 0.03, UP)).toEqual([]);
    expect(over('buried', 0.05, UP)).toEqual([]);
  });
});

/** What he can fight with that's long, or that he has one of in each hand: whatever of it was in him, or jumped, was in one of these. (`through`:
    how much of it's in him at the worst moment, in hundredths. The gauntlets are bigger round than his arm's long, near enough, and the hammer's caught hold of on the run.) */
const HELD = ['broad.spear', 'arms.spear', 'arms.chains', 'arms.bow', 'arms.daggers', 'arms.scythe', 'arms.hammer', 'arms.axe', 'arms.gauntlets'];
const BLOWS = ['again', 'again.run', 'cut.heavy.*'];

describe('bodies, with what they fight with', () => {
  let seen: Seen;
  beforeAll(() => {
    seen = JSON.parse(execFileSync(process.execPath, ['scripts/measure-figures.mjs', '--quiet', '1', '--json', '-', '--skin', '3', '--body', HELD.join(','), '--do', BLOWS.join(',')], { cwd: process.cwd(), encoding: 'utf8', maxBuffer: 1 << 26 })) as Seen;
  }, 240000);
  const over = (fault: string, most: (body: string) => number) =>
    Object.entries(seen).flatMap(([body, did]) => Object.entries(did).filter(([, f]) => f[fault] && f[fault][0] > most(body)).map(([d, f]) => `${body} ${d} ${f[fault].join(' ')}`));

  it('keep it out of themselves, blow after blow', () => {
    for (const body of HELD) expect([body, !!seen[body].again.through]).toEqual([body, true]);
    expect(over('through', (b) => (b === 'arms.gauntlets' ? 25 : 16))).toEqual([]);
  });

  it('let go of what they can’t reach, and don’t hold an arm out for it through the middle of themselves', () => {
    expect(Object.entries(seen['broad.spear']).filter(([, f]) => !f.sunk || f.sunk[0] > 45).map(([d, f]) => `${d} ${f.sunk?.join(' ')}`)).toEqual([]);
  });

  // (He was let hang out of his cape by the belt at the bottom of every overhead blow: 0.05 and more. A knee has its own way through one.)
  it('keep their backs inside their capes, bent over at the end of a blow', () => {
    expect(over('bared', () => 0.03)).toEqual([]);
    for (const body of ['arms.hammer', 'arms.axe', 'arms.scythe', 'arms.daggers']) expect([body, !!seen[body].again.bared]).toEqual([body, true]);
  });

  it('go from one blow to the next without an arm jumping there', () => {
    expect(over('pops', (b) => (b === 'arms.hammer' ? 48 : 35))).toEqual([]);
  });
});
