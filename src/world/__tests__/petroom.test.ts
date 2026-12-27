/* The Pet Room: that whoever isn't with you is really in there, and what goes on; and Mr. Tuck. */
import { describe, expect, it } from '@jest/globals';
import { battleStats, newGame, reduce } from '../../engine/game';
import { trackedGoal } from '../../engine/goal';
import { tansySays } from '../../engine/lodge';
import { growsAt, PET_KINDS, type PetAge, petAge, type PetKind, petWith } from '../../engine/pets';
import { petsIn, tuckTalk } from '../../engine/petroom';
import { deserialize, serialize } from '../../engine/saveFormat';
import type { Story } from '../../engine/story';
import type { GameState, Hero } from '../../engine/types';
import { wayOf } from '../guide';
import { makeInput } from '../input';
import { bedOf, COUNTER_Z, OPEN, PETS_R } from '../petroom';
import { attended, bringPet, closeTo, fedPet, fuss, makeHubSim, makeLodgeSim, makePetroomSim, makeRoomSim, seatPets, type Sim, step } from '../sim';

const base = newGame(3, 'Aria', 'fire');
const stats = battleStats(base.hero);
const having = (pets: Partial<Record<PetKind, number>>, pet: PetKind | null = null, more: Partial<Hero> = {}): GameState => ({ ...base, hero: { ...base.hero, licensed: true, housed: true, pets, pet, ...more } });
const AT = (kind: PetKind, age: PetAge) => (age === 'baby' ? 0 : growsAt(kind)[age === 'teen' ? 0 : 1]);
const ALL = Object.fromEntries(PET_KINDS.map((k, i) => [k, AT(k, (['baby', 'teen', 'adult'] as const)[i % 3])]));
const put = (sim: Sim, { hero }: GameState) => {
  seatPets(sim, petsIn(hero), petWith(hero)?.kind ?? null);
  bringPet(sim, petWith(hero), stats);
};
const room = (s: GameState) => {
  const sim = makePetroomSim(stats, 7);
  put(sim, s);
  return sim;
};
const go = (sim: Sim, seconds: number, each?: () => void, input = makeInput()) => {
  for (let t = 0; t < seconds; t += 1 / 30) {
    step(sim, input, stats, base.hero.loadout, 1 / 30);
    each?.();
  }
};
const kinds = (sim: Sim) => sim.den!.guests.map((g) => g.m.kind);

describe('the Pet Room', () => {
  it('has everybody in it but the one that’s with you, as old as they are', () => {
    const s = having(ALL, 'starowl');
    const sim = room(s);
    expect(kinds(sim)).toEqual(PET_KINDS.filter((k) => k !== 'starowl'));
    for (const g of sim.den!.guests) expect(g.m.age).toBe(petAge(s.hero, g.m.kind));
    expect(sim.pet!.kind).toBe('starowl');
    expect(room(having({})).den!.guests).toEqual([]);
  });
  it('is where one you send home goes, and where the next comes from', () => {
    let s = having({ emberbear: 0, rimehare: 0 }, 'emberbear');
    const sim = room(s);
    go(sim, 2);
    const [bear, hare] = [sim.pet!, sim.den!.guests[0].m];
    const at = [hare.x, hare.z];
    s = reduce(s, { type: 'pet', id: 'rimehare' });
    put(sim, s);
    // (The very same two, and neither's jumped anywhere.)
    expect(sim.pet).toBe(hare);
    expect(sim.den!.guests[0].m).toBe(bear);
    expect([hare.x, hare.z]).toEqual(at);
    s = reduce(s, { type: 'pet', id: null });
    put(sim, s);
    expect(sim.pet ?? null).toBe(null);
    expect(kinds(sim).sort()).toEqual(['emberbear', 'rimehare']);
    go(sim, 14);
    const [x, z] = bedOf('rimehare');
    expect(Math.hypot(hare.x - x, hare.z - z)).toBeLessThan(OPEN);
  });
  it('is lived in: they sleep, potter about and play, and stay in it, and off each other', () => {
    const sim = room(having(ALL));
    // (You're over by the door, out of the way.)
    Object.assign(sim.player, { x: 0, z: PETS_R - 1.5 });
    const did = new Set<string>();
    const was = new Map<PetKind, [number, number]>();
    let jump = 0;
    let through = 0;
    go(sim, 180, () => {
      for (const { m, does } of sim.den!.guests) {
        did.add(does).add(m.act ?? 'up');
        const q = was.get(m.kind);
        if (q) jump = Math.max(jump, Math.hypot(m.x - q[0], m.z - q[1]));
        was.set(m.kind, [m.x, m.z]);
        expect(Math.hypot(m.x, m.z)).toBeLessThan(PETS_R);
        expect([m.y, m.high, m.yaw].every(Number.isFinite)).toBe(true);
        expect(m.y + m.high).toBeGreaterThan(-0.01);
        for (const o of sim.den!.guests) if (o.m !== m && Math.abs(o.m.y + o.m.high - m.y - m.high) < 0.4 && Math.hypot(o.m.x - m.x, o.m.z - m.z) < 0.3) through++;
      }
      expect(Math.hypot(sim.den!.ball.x, sim.den!.ball.z)).toBeLessThan(OPEN + 0.1);
    });
    for (const what of ['bed', 'roam', 'ball', 'chase', 'lap', 'sleep', 'sit', 'strike', 'up']) expect([what, did.has(what)]).toEqual([what, true]);
    expect(jump).toBeLessThan(0.4);
    expect(through).toBeLessThan(180);
  }, 60000);
  it.each([...PET_KINDS])('lets you go up to %s, at any age, and make a fuss of it', (kind) => {
    for (const age of ['baby', 'teen', 'adult'] as const) {
      const sim = room(having({ [kind]: AT(kind, age) }));
      const m = sim.den!.guests[0].m;
      // (Wherever it's got to.)
      go(sim, 3);
      const r = Math.hypot(m.x, m.z) || 1;
      Object.assign(sim.player, { x: m.x - (m.x / r) * 1.7, z: m.z - (m.z / r) * 1.7 });
      go(sim, 0.4);
      expect([age, sim.near?.id, sim.near?.pet]).toEqual([age, 'pet', kind]);
      sim.den!.close = kind;
      expect(closeTo(sim)).toBe(m);
      fuss(sim, kind);
      const acts = new Set<unknown>();
      go(sim, 13, () => acts.add(m.act));
      expect([age, acts.has('petted'), !!m.moment, attended(sim)?.you ?? null]).toEqual([age, true, false, null]);
      fedPet(sim, kind);
      go(sim, 0.2);
      expect(m.act).toBe('eat');
    }
  });
  it('doesn’t have the wrong one eat what you’ve fed another', () => {
    const sim = room(having({ emberbear: 0, rimehare: 0 }, 'emberbear'));
    go(sim, 1);
    fedPet(sim, 'rimehare');
    expect([sim.pet!.act === 'eat', sim.den!.guests[0].m.act]).toEqual([false, 'eat']);
  });
  it('has one that’s just grown up still where it was', () => {
    const sim = room(having({ emberbear: 0 }));
    const { x, z } = sim.den!.guests[0].m;
    put(sim, having({ emberbear: AT('emberbear', 'adult') }));
    expect(sim.den!.guests[0].m).toMatchObject({ x, z, age: 'adult' });
  });
  it('is somewhere you’re shown the way to, with your first pet, till you’ve met who keeps it', () => {
    const story = { clues: [], met: 0, beaten: 0, choice: 'overthrow', ending: 'finish' } as unknown as Story;
    const s = having({ emberbear: 0 }, 'emberbear', { story });
    const goal = trackedGoal(s.hero);
    expect(goal?.who).toBe('tuck');
    const way = (sim: Sim) => sim.arena.stations.find((q) => q.x === wayOf(sim, goal)?.x && q.z === wayOf(sim, goal)?.z)?.id;
    expect([makeHubSim(stats), makeLodgeSim(stats, false), makeRoomSim(stats), room(s)].map(way)).toEqual(['lodge', 'petroom', 'leave', 'tuck']);
    expect(trackedGoal(reduce(s, { type: 'lookedIn' }).hero)?.who).not.toBe('tuck');
  });
  it('can be walked out of, and into off the hall', () => {
    const sim = room(having({}));
    Object.assign(sim.player, { x: 0, z: PETS_R - 2.9 });
    go(sim, 0.1);
    expect(sim.near?.id).toBe('leave');
    // (Mr. Tuck, from over the counter.)
    Object.assign(sim.player, { x: 0, z: COUNTER_Z + 1.9 });
    go(sim, 0.1);
    expect(sim.near?.id).toBe('tuck');
    const hall = makeLodgeSim(stats, false, 'pets');
    go(hall, 0.1);
    expect(hall.near?.id).toBe('petroom');
    // (Whatever you've been asked to do, it isn't in here.)
    Object.assign(sim.player, { x: 0, z: 0 });
    go(sim, 0.1);
    expect(wayOf(sim, trackedGoal(having({}, null, { housed: undefined, renown: 9000 }).hero))?.z).toBe(sim.arena.stations.find((s) => s.id === 'leave')!.z);
  });
});

describe('Mr. Tuck', () => {
  const stories: (Partial<Story> | undefined)[] = [undefined, { choice: 'uphold' }, { choice: 'uphold', ending: 'sit' }, { choice: 'overthrow', ending: 'throne' as Story['ending'] }];
  const every = () => {
    const out: string[] = [];
    for (const story of stories)
      for (const pets of [{}, { emberbear: 0 }, ALL])
        for (const pet of [null, 'emberbear'] as const)
          for (const petroom of [undefined, {}, { emberbear: 'baby' as const }, Object.fromEntries(PET_KINDS.map((k) => [k, 'adult' as const]))]) {
            if (pet && !('emberbear' in pets)) continue;
            const { hero } = having(pets, pet, { petroom, story: story && ({ clues: [], met: 0, beaten: 0, ...story } as Story) });
            for (let n = 0; n < 18; n++) out.push(...tuckTalk(hero, n).map((l) => l.text));
          }
    return [...new Set(out)];
  };
  it('always has something to say, that fits, and is written as everybody else’s is', () => {
    const all = every();
    expect(all.length).toBeGreaterThan(35);
    for (const t of all) {
      expect(t).not.toMatch(/['"—]|undefined|null|\.\.\.|\?\./);
      expect([t, t.length < 260]).toEqual([t, true]);
    }
  });
  it('shows you round once, and then notices who’s new and who’s grown, and only once', () => {
    let s = having({ emberbear: 0 });
    expect(tuckTalk(s.hero).length).toBeGreaterThan(4);
    expect(tansySays(s.hero)).toMatch('Pet Room');
    s = reduce(s, { type: 'lookedIn' });
    expect(s.hero.petroom).toEqual({ emberbear: 'baby' });
    expect(tansySays(s.hero)).not.toMatch('Pet Room');
    expect(reduce(s, { type: 'lookedIn' })).toBe(s);
    expect(deserialize(serialize(s))!.hero.petroom).toEqual({ emberbear: 'baby' });
    expect(tuckTalk(s.hero)).toHaveLength(1);
    s = { ...s, hero: { ...s.hero, pets: { emberbear: AT('emberbear', 'adult'), dawnfawn: 0 } } };
    const said = tuckTalk(s.hero).map((l) => l.text).join(' ');
    expect(said).toMatch('Mr. Crumpet! All grown up!');
    expect(said).toMatch('new guest! Miss Clover');
    s = reduce(s, { type: 'lookedIn' });
    expect(tuckTalk(s.hero)).toHaveLength(1);
    // (A lot of them at once are said hello to together.)
    expect(tuckTalk(having(ALL, null, { petroom: {} }).hero)).toHaveLength(1);
  });
});
