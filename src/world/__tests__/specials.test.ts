import { describe, expect, it } from '@jest/globals';
import { battleStats, newGame } from '../../engine/game';
import type { Loadout, SpellId, StaffId } from '../../engine/types';
import type { Obstacle } from '../arena';
import { cutDef } from '../cutaway';
import { makeInput } from '../input';
import { makeBattleSim, Sim, specialFor, startCut, step, Unit } from '../sim';
import { RR } from '../rend';

const hero = newGame(1, 'Aria', 'fire').hero;
const stats = battleStats(hero);
const withStaff = (staff: StaffId): Loadout => ({ staff, outfit: 'wizard', spells: ['firebolt', 'frostnova', 'spark'] });

/** A knot of enemies standing still just ahead (camYaw 0 looks towards -z), everyone else sent away. */
function crowd(count = 4) {
  const sim = makeBattleSim('border', 5, stats);
  sim.player.surge = 1;
  const foes = sim.units.filter((u) => u.team === 1).slice(0, count);
  sim.units = foes;
  sim.arena.obstacles.length = 0;
  foes.forEach((u, i) => {
    Object.assign(u, { x: sim.player.x + (i - count / 2) * 1.5, z: sim.player.z - 9 - (i % 2), state: 'windup', timer: 999 });
    u.y = sim.arena.heightAt(u.x, u.z);
  });
  return { sim, foes };
}

const special = () => {
  const input = makeInput();
  input.special = true;
  return input;
};

/** Play a whole cutaway, watching who falls and when. */
function play(sim: Sim, l: Loadout, foes: Unit[]) {
  const input = special();
  step(sim, input, stats, l, 1 / 30);
  const cut = sim.cut!;
  expect(cut).toBeTruthy();
  let frames = 0;
  let fellEarly = false;
  const hp0 = sim.player.hp;
  while (sim.cut && frames < 1200) {
    step(sim, makeInput(), stats, l, 1 / 30);
    if (!cut.total && foes.some((u) => u.state === 'dead')) fellEarly = true;
    frames++;
  }
  return { cut, frames, fellEarly, hurt: hp0 - sim.player.hp };
}

describe('special moves', () => {
  const staffs: [StaffId, string][] = [
    ['emberrod', 'sunfall'],
    ['archstaff', 'zero'],
    ['stormcaller', 'verdict'],
    ['wand', 'beginnersluck'],
    ['oakstaff', 'elderwood'],
    ['wornbook', 'fullstop'],
    ['hearthbook', 'blazetale'],
    ['runecodex', 'wordunbound'],
    ['moonbook', 'moonread'],
    ['abyssbook', 'unwritten'],
    ['manasword', 'severance'],
    ['spiritchains', 'fetters'],
    ['reaper', 'harvest'],
    ['demonblade', 'bloodeclipse'],
    ['tenthstep', 'mindthestep'],
    ['longshadow', 'afraidofthedark'],
    ['winterkeep', 'winterkeeps'],
    ['holdfast', 'ironremembers'],
    ['commonwood', 'manyroots'],
    ['ninecrown', 'ninekings'],
    ['titanfists', 'barrage'],
    ['dawnbow', 'heavenpiercer'],
    ['stoneheart', 'colossus'],
    ['skypiercer', 'heavenfall'],
    ['twinfangs', 'stormfang'],
    ['worldbreaker', 'mountainfall'],
    ['galefans', 'tempest'],
    ['sealtags', 'ninefold'],
    ['aethercannon', 'starbreaker'],
    ['wardrum', 'earthdrum'],
    ['dawnmirror', 'thousanddawns'],
    ['heartstrings', 'curtaincall'],
  ];

  it.each(staffs)('%s: the hero winds up as %s begins (an animation is called for on its very first frame)', (staff) => {
    const { sim } = crowd();
    sim.player.surge = 1;
    const l = withStaff(staff);
    sim.cues.length = 0;
    step(sim, special(), stats, l, 1 / 30);
    step(sim, makeInput(), stats, l, 1 / 30);
    expect(sim.cut).toBeTruthy();
    // (Or it sets off walking: that's told by how far it's gone, not by a clip to play.)
    expect(!!sim.cut!.gait || sim.cues.some((c) => c.type === 'anim' && c.who === 'hero')).toBe(true);
  });

  it.each(staffs)('%s unleashes %s: the world holds, blows land inside it, only the finisher fells', (staff, id) => {
    const l = withStaff(staff);
    expect(specialFor(l)).toBe(id);
    const { sim, foes } = crowd(4);
    for (const u of foes) u.hp = 1e5; // tough enough to live through it, so the damage can be counted
    const { cut, frames, fellEarly, hurt } = play(sim, l, foes);
    expect(cut.id).toBe(id);
    expect(sim.cut).toBeNull(); // it ends
    expect(frames / 30).toBeCloseTo(cutDef(id)!.dur, 0);
    expect(fellEarly).toBe(false);
    expect(hurt).toBe(0);
    expect(cut.total).toBe(true);
    expect(cut.victims.length).toBe(cutDef(id)!.duel ? 1 : 4);
    // Each one caught took about what the move is worth (chips and the finisher together).
    for (const v of cut.victims) expect(v.dealt / v.full).toBeGreaterThan(0.95);
    expect(sim.player.surge).toBe(0);
  });

  it.each([['soldier', false], ['warlord', true]] as [string, boolean][])('Crimson Requiem is a duel (%s): one foe takes it all, three times over, and nobody else is touched', (_, great) => {
    const { sim, foes } = crowd(4);
    for (const u of foes) u.hp = 1e5;
    const l = withStaff('reaper');
    if (great) for (const u of foes) u.def = { ...u.def, kind: 'boss', scale: 2.4 };
    const { cut } = play(sim, l, foes);
    const mark = cut.victims[0].u;
    expect(1e5 - mark.hp).toBeGreaterThan(stats.power * 24 * 3);
    for (const u of foes) if (u !== mark) expect(u.hp).toBe(1e5);
    // Whoever it was, they're back on the ground (or on the way down), not left hanging in the sky.
    for (let i = 0; i < 90; i++) step(sim, makeInput(), stats, l, 1 / 30);
    expect(mark.y - sim.arena.heightAt(mark.x, mark.z)).toBeLessThan(1);
  });

  it('Rend Reality fells nobody till they are dropped back out of it, and leaves the caster where they stood', () => {
    const { sim, foes } = crowd(4);
    const l: Loadout = { ...withStaff('wand'), spells: ['riftrend', 'frostnova', 'spark'] };
    Object.assign(sim.player, { x: 0, z: 30, y: sim.arena.heightAt(0, 30), mana: 1e6 });
    foes.forEach((u, i) => Object.assign(u, { x: (i - 1) * 1.5, z: 20, y: sim.arena.heightAt(0, 20), hp: 40, maxHp: 40 }));
    const input = makeInput();
    input.spells[0] = true;
    step(sim, input, stats, l, 1 / 30);
    const caught = sim.cut!.victims.map((v) => v.u);
    expect(caught.length).toBeGreaterThan(0);
    while (sim.cut && sim.cut.t < RR.land - 0.1) {
      expect(caught.every((u) => u.state !== 'dead')).toBe(true);
      step(sim, makeInput(), stats, l, 1 / 30);
    }
    for (let i = 0; i < 300 && sim.cut; i++) step(sim, makeInput(), stats, l, 1 / 30);
    expect(caught.every((u) => u.state === 'dead')).toBe(true);
    expect(Math.hypot(sim.player.x, sim.player.z - 30)).toBeLessThan(0.5);
  });

  // Rend Reality: with the Demon Sword the souls go into the blade, and its swings hurl slices while they last.
  it('Blood Eclipse: the sun goes out and comes back, and everyone is left where they can be', () => {
    const { sim, foes } = crowd(4);
    const l = withStaff('demonblade');
    Object.assign(sim.player, { x: 0, z: 30, y: sim.arena.heightAt(0, 30), surge: 1 });
    foes.forEach((u, i) => Object.assign(u, { x: (i - 1) * 1.5, z: 20, y: sim.arena.heightAt(0, 20), hp: 1e6, maxHp: 1e6 }));
    const seen: { t: number; over: number; night: number; dawn: number; blade: boolean }[] = [];
    step(sim, special(), stats, l, 1 / 30);
    step(sim, makeInput(), stats, l, 1 / 30); // (its script runs from the frame after it's called for)
    for (let i = 0; i < 1200 && sim.cut; i++) {
      const sky = sim.cut.props.find((p) => p.on && p.kind === 'totality')!;
      seen.push({ t: sim.cut.t, over: sky.h, night: sky.k, dawn: sky.tz, blade: sim.cut.props.some((p) => p.on && p.kind === 'sunsword' && p.m === 0) });
      step(sim, makeInput(), stats, l, 1 / 30);
    }
    expect(sim.cut).toBeNull();
    // Broad day, then none of the sun left and the whole of the night; and at the end of it, day again.
    expect(seen[0]).toMatchObject({ over: 1, blade: false });
    expect(seen[0].night).toBeLessThan(0.05);
    expect(seen.some((s) => s.over === 0 && s.night === 1)).toBe(true);
    expect(seen.some((s) => s.blade)).toBe(true);
    expect(seen[seen.length - 1]).toMatchObject({ over: 1, night: 0 });
    // The caster's where they were, and those who lived through it are on the field and not under it.
    expect(Math.hypot(sim.player.x, sim.player.z - 30)).toBeLessThan(0.5);
    for (let i = 0; i < 90; i++) step(sim, makeInput(), stats, l, 1 / 30);
    for (const u of foes) expect(Math.abs(u.y - sim.arena.heightAt(u.x, u.z))).toBeLessThan(3);
  });

  it.each([['demonblade', 3], ['demonblade', 12], ['manasword', 3]] as [StaffId, number][])('Heavenbreak with %s on %i: nobody left behind in it', (staff, many) => {
    const { sim, foes } = crowd(many);
    const sword = staff === 'demonblade';
    const l: Loadout = { ...withStaff(staff), spells: ['heavenbreak', 'frostnova', 'spark'] };
    Object.assign(sim.player, { x: 0, z: 30, y: sim.arena.heightAt(0, 30), mana: 1e6 });
    foes.forEach((u, i) => Object.assign(u, { x: ((i % 4) - 1) * 1.5, z: 20 - Math.floor(i / 4), hp: 1e6, maxHp: 1e6 }));
    for (const u of foes) u.y = sim.arena.heightAt(u.x, u.z);
    const input = makeInput();
    input.spells[0] = true;
    step(sim, input, stats, l, 1 / 30);
    const cut = sim.cut!;
    expect(cut.id).toBe('heavenbreak');
    const moon = () => cut.props.filter((p) => p.on && p.kind === 'flatmoon');
    let [between, shut, high] = [0, false, 0];
    // (Down on bent knees with the blade behind them before each go: at one end of it, and at the other.)
    const low: number[] = [];
    const far = () => 20 - sim.player.z;
    for (let i = 0; i < 1200 && sim.cut; i++) {
      step(sim, makeInput(), stats, l, 1 / 30);
      const [a, b] = moon();
      const s = cut.stance;
      if (sword && s && s.drop > 0.9 && s.r[2] < -0.5 && (!low.length || Math.abs(low[low.length - 1] - far()) > 20)) low.push(far());
      if (!sword || !a || !b || cut.t < 9.5) continue;
      // Everyone hangs in the gap between the halves, with neither in front of them; and the caster never goes through one.
      if (cut.t > 11.3 && cut.t < 13) {
        for (const v of cut.victims) {
          expect(Math.abs(v.x - (a.x + b.x) / 2)).toBeLessThan(6);
          high = Math.max(high, v.y - sim.arena.heightAt(v.x, v.z));
        }
        expect(Math.abs(sim.player.x - (a.x + b.x) / 2)).toBeLessThan(8);
        between++;
      }
      if (cut.t > 13.9 && cut.t < 15.7) shut = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.01;
    }
    expect(sim.cut).toBeNull();
    expect(cut.t).toBeCloseTo(sword ? 18.3 : 14.8, 0);
    expect(cut.total).toBe(true);
    expect([between > 40, shut, high > 5]).toEqual([sword, sword, sword]);
    expect(low.map(Math.sign)).toEqual(sword ? [-1, 1] : []);
    for (const v of cut.victims) expect(v.dealt / v.full).toBeGreaterThan(0.95);
    expect(Math.hypot(sim.player.x, sim.player.z - 30)).toBeLessThan(6);
    for (let i = 0; i < 90; i++) step(sim, makeInput(), stats, l, 1 / 30);
    for (const v of cut.victims) expect(Math.abs(v.u.y - sim.arena.heightAt(v.u.x, v.u.z))).toBeLessThan(3);
  });

  it.each([['demonblade', true], ['manasword', false]] as [StaffId, boolean][])('Rend Reality with %s: souls in the blade: %s', (staff, fed) => {
    const { sim, foes } = crowd(4);
    const l: Loadout = { ...withStaff(staff), spells: ['riftrend', 'frostnova', 'spark'] };
    // (Out in the open field, clear of the camps.)
    Object.assign(sim.player, { x: 0, z: 30, y: sim.arena.heightAt(0, 30), mana: 1e6 });
    foes.forEach((u, i) => Object.assign(u, { x: (i - 1) * 1.5, z: 20, y: sim.arena.heightAt(0, 20), hp: 1e6, maxHp: 1e6 }));
    const input = makeInput();
    input.spells[0] = true;
    step(sim, input, stats, l, 1 / 30);
    expect(sim.cut?.id).toBe('riftrend');
    const slices = fed ? sim.cut!.victims.length * 3 : 0;
    for (let i = 0; i < 1200 && sim.cut; i++) step(sim, makeInput(), stats, l, 1 / 30);
    expect(sim.cut).toBeNull();
    // Those who lived through it are back where they were taken from.
    for (const u of foes) {
      expect(Math.hypot(u.x - 0, u.z - 20)).toBeLessThan(6);
      expect(u.y - sim.arena.heightAt(u.x, u.z)).toBeLessThan(3);
    }
    expect(sim.player.slices).toBe(slices);
    // One swing at the first of a file of them, a tree in the way: through them all, and the tree.
    sim.acts = [];
    Object.assign(sim.player, { x: 0, z: 30, y: sim.arena.heightAt(0, 30), mana: 0, lit: fed ? sim.player.lit : true });
    foes.forEach((u, i) => Object.assign(u, { x: 0, z: 23 - i * 4, y: sim.arena.heightAt(0, 23 - i * 4), air: 0, vy: 0, hp: 1e6, state: 'windup', timer: 999 }));
    const tree: Obstacle = { kind: 'tree', x: 0, z: 21, r: 0.6, h: 5, rot: 0, s: 1, maxHp: 100, hp: 100 };
    // (Another off to the side, under the edge of the slice; and one well clear of it.)
    const aside: Obstacle = { ...tree, x: 2.6, z: 17 };
    const clear: Obstacle = { ...tree, x: 14, z: 17 };
    sim.arena.obstacles.push(tree, aside, clear);
    const ground = sim.arena.heightAt(0, 10);
    const swing = makeInput();
    swing.cast = true;
    step(sim, swing, stats, l, 1 / 30);
    for (let i = 0; i < 45; i++) step(sim, makeInput(), stats, l, 1 / 30);
    expect(foes.every((u) => u.hp < 1e6 - stats.power * 4)).toBe(fed);
    expect(!!tree.broken).toBe(fed);
    expect(!!aside.broken).toBe(fed);
    expect(!!clear.broken).toBe(false);
    // And it leaves a trench in the ground behind it. (Looked for beyond the scar the spell itself has left.)
    expect(sim.arena.heightAt(0, 10) < ground - 0.4).toBe(fed);
    // That's one gone; the rest keep, however long you wait, and each swing after is one more, till there are none.
    const left = Math.max(0, slices - 1);
    expect(sim.player.slices).toBe(left);
    for (let i = 0; i < 480; i++) step(sim, makeInput(), stats, l, 1 / 30);
    expect(sim.player.slices).toBe(left);
    let hurled = 0;
    for (let i = 0; i < 1200; i++) {
      const again = makeInput();
      again.cast = true;
      const was = sim.nextId;
      sim.acts = [];
      sim.player.safe = 5;
      step(sim, again, stats, l, 1 / 30);
      if (sim.nextId > was && sim.projectiles.some((m) => m.cleave && m.id >= was)) hurled++;
    }
    expect(hurled).toBe(left);
    expect(sim.player.slices).toBe(0);
    // Put the sword away and they're gone.
    sim.player.slices = 5;
    step(sim, makeInput(), stats, { ...l, staff: 'emberrod' }, 1 / 30);
    expect(sim.player.slices).toBe(0);
  });

  // Where a great blow lands the ground is blown open and the cover round it comes down, even off where the foe stood.
  it.each([
    ['stoneheart', null, 8],
    ['emberrod', 'pyrebeast', 0],
    ['emberrod', 'gravemoon', 3],
  ] as [StaffId, SpellId | null, number][])('%s %s breaks the battlefield where it lands', (staff, spell, on) => {
    const { sim, foes } = crowd(3);
    const l: Loadout = { ...withStaff(staff), spells: [spell ?? 'firebolt', 'frostnova', 'spark'] };
    // (Out in the open field, clear of the camps.)
    Object.assign(sim.player, { x: 0, z: 30, y: sim.arena.heightAt(0, 30), mana: 1e6 });
    foes.forEach((u, i) => Object.assign(u, { x: (i - 1) * 1.5, z: 20, y: sim.arena.heightAt(0, 20), hp: 1e5 }));
    const hit = { x: foes[0].x, z: 20 - on };
    const near: Obstacle = { kind: 'rock', x: hit.x + 6, z: hit.z, r: 1, h: 1.5, rot: 0, s: 1, maxHp: 190, hp: 190 };
    const further: Obstacle = { kind: 'tree', x: hit.x + 21, z: hit.z, r: 0.6, h: 5, rot: 0, s: 1, maxHp: 100, hp: 100 };
    sim.arena.obstacles.push(near, further);
    const was = sim.arena.heightAt(hit.x, hit.z);
    const input = special();
    if (spell) {
      input.special = false;
      input.spells[0] = true;
    }
    step(sim, input, stats, l, 1 / 30);
    for (let i = 0; i < 30 && !sim.cut; i++) step(sim, makeInput(), stats, l, 1 / 30);
    expect(sim.cut?.id).toBe(spell ?? 'colossus');
    for (let i = 0; i < 1200 && sim.cut; i++) step(sim, makeInput(), stats, l, 1 / 30);
    expect(sim.arena.heightAt(hit.x, hit.z)).toBeLessThan(was - 2.5);
    expect(near.broken).toBe(true);
    expect(further.broken).toBe(true);
    // The caster is left standing on the ground.
    expect(sim.player.y).toBeCloseTo(sim.arena.heightAt(sim.player.x, sim.player.z), 3);
  });

  it('fells what it hits, but only at the end', () => {
    const l = withStaff('emberrod');
    const { sim, foes } = crowd(5);
    const { cut, fellEarly } = play(sim, l, foes);
    expect(fellEarly).toBe(false);
    expect(cut.victims.every((v) => v.u.state === 'dead')).toBe(true);
  });

  it('needs a full meter, and the meter fills by fighting', () => {
    const l = withStaff('emberrod');
    const { sim } = crowd(3);
    sim.player.surge = 0.5;
    step(sim, special(), stats, l, 1 / 30);
    expect(sim.cut).toBeNull();
    // Firing at them fills it.
    const input = makeInput();
    input.cast = true;
    for (let i = 0; i < 90; i++) step(sim, input, stats, l, 1 / 30);
    expect(sim.player.surge).toBeGreaterThan(0.5);
  });

  it('still plays (at the empty ground ahead) with no one in reach, where there’s no fight on', () => {
    const l = withStaff('stormcaller');
    const { sim } = crowd(1);
    sim.units = [];
    sim.battle = null;
    expect(startCut(sim, stats, l, 0)).toBe(true);
    expect(sim.cut?.victims.length).toBe(0);
    for (let i = 0; i < 200 && sim.cut; i++) step(sim, makeInput(), stats, l, 1 / 30);
    expect(sim.cut).toBeNull();
  });
});

describe('a move nobody would feel', () => {
  const l = withStaff('emberrod');
  /** The first of them's somebody in the story, in the middle of saying something: nothing touches them. */
  const talking = (sim: Sim, u: Unit) => {
    u.rook = { role: 'still' } as Unit['rook'];
    sim.battle!.rival = {} as NonNullable<Sim['battle']>['rival'];
  };
  const words = (sim: Sim) => (sim.pops ?? []).map((q) => q.word).filter(Boolean);

  it('isn’t begun, says so, and costs nothing', () => {
    const { sim, foes } = crowd(1);
    talking(sim, foes[0]);
    expect(startCut(sim, stats, l, 0)).toBe(false);
    expect([sim.cut ?? null, sim.player.surge, words(sim)]).toEqual([null, 1, ['NULLIFIED!']]);
    // (And as soon as they can be touched, it's theirs.)
    foes[0].rook!.role = 'duel';
    expect(startCut(sim, stats, l, 0)).toBe(true);
    expect(sim.cut!.victims.map((v) => v.u)).toEqual([foes[0]]);
  });

  it('goes for whoever it can hurt, if there’s anybody', () => {
    const { sim, foes } = crowd(3);
    talking(sim, foes[0]);
    sim.lock = foes[0].uid;
    expect(startCut(sim, stats, l, 0)).toBe(true);
    expect(sim.cut!.victims.length).toBeGreaterThan(0);
    expect(sim.cut!.victims.map((v) => v.u)).not.toContain(foes[0]);
  });

  it('keeps for when somebody’s near enough, and the great spells do too', () => {
    const { sim, foes } = crowd(1);
    foes[0].z -= 60;
    expect(startCut(sim, stats, l, 0)).toBe(false);
    expect([sim.player.surge, words(sim)]).toEqual([1, ['TOO FAR!']]);
    const input = makeInput();
    input.spells[0] = true;
    sim.player.travel = null;
    sim.player.mana = stats.maxMana;
    step(sim, input, { ...stats, maxMana: 999 }, { ...l, spells: ['genesis', 'frostnova', 'spark'] }, 1 / 30);
    expect([sim.cut ?? null, sim.player.spellCd[0]]).toEqual([null, 0]);
    expect(sim.player.mana).toBeGreaterThanOrEqual(stats.maxMana);
  });
});
