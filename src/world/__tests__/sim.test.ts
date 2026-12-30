import { CONTRACTS, UNITS } from '../../engine/content';
import { describe, expect, it } from '@jest/globals';
import { battleStats, newGame } from '../../engine/game';
import { ELEMENTS } from '../../engine/schools';
import type { Loadout } from '../../engine/types';
import { keepInHub, type Obstacle } from '../arena';
import { makeInput } from '../input';
import { FIRST_JOBS } from '../hunt';
import { aimTarget, tactics, LANES, BEAM_GATE, BEAM_TIME, depart, deploy, dig, fallCost, lockedUnit, makeBattleSim, makeHubSim, makeSchoolSim, PULL_TIME, setLock, Sim, SimEvent, step, TICKETS, Unit } from '../sim';

const hero = newGame(1, 'Aria', 'fire').hero;
const stats = battleStats(hero);
const loadout: Loadout = { staff: 'wand', outfit: 'wizard', spells: ['firebolt', 'frostnova', 'spark'] };
const run = (sim: Sim, input = makeInput(), seconds = 1, s = stats, l = loadout) => {
  const events: SimEvent[] = [];
  for (let i = 0; i < seconds * 30; i++) events.push(...step(sim, input, s, l, 1 / 30));
  return events;
};
/** Stand one enemy right where the camera looks (camYaw 0 looks towards -z) and clear the rest away. */
const duel = (contract = 'border') => {
  const sim = makeBattleSim(contract, 5, stats);
  const foe = sim.units.find((u) => u.team === 1)!;
  sim.units = [foe];
  sim.arena.obstacles.length = 0;
  Object.assign(foe, { x: sim.player.x, z: sim.player.z - 10, state: 'windup', timer: 999 }); // holds still
  foe.y = sim.arena.heightAt(foe.x, foe.z);
  return { sim, foe };
};

describe('Magacia', () => {
  it('has a school for each magic, with a door you can stand at, and come out of clear of everything', () => {
    for (const e of ELEMENTS) {
      const sim = makeHubSim(stats, true, e);
      const p = sim.player;
      const door = sim.arena.stations.find((s) => s.school === e)!;
      const events = step(sim, Object.assign(makeInput(), { interact: true }), stats, loadout, 0.05);
      expect(events.some((v) => v.type === 'interact' && v.station === door)).toBe(true);
      for (const q of [p, door]) for (const o of sim.arena.obstacles) expect(Math.hypot(o.x - q.x, o.z - q.z)).toBeGreaterThan(o.r + 0.3);
    }
  });
  it('and inside it a teacher to walk up to, and the way out', () => {
    for (const e of ELEMENTS) {
      const sim = makeSchoolSim(stats, e);
      for (const [id, z] of [['teacher', -5.6], ['leave', 11.5]] as const) {
        Object.assign(sim.player, { x: 0, z });
        const events = step(sim, Object.assign(makeInput(), { interact: true }), stats, loadout, 0.05);
        expect(events.some((v) => v.type === 'interact' && v.station.id === id && v.station.school === e)).toBe(true);
      }
      // (And no further than its walls.)
      for (let i = 0; i < 80; i++) step(sim, Object.assign(makeInput(), { moveX: 1 }), stats, loadout, 0.05);
      expect(Math.hypot(sim.player.x, sim.player.z)).toBeLessThan(15);
    }
  });
  it('is walled by what stands in it, not by a line in front of it', () => {
    const sim = makeHubSim(stats);
    const p = sim.player;
    const solid = (x: number, z: number) => sim.arena.obstacles.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 0.6);
    // Everywhere you can get to on foot from the fountain, a stride at a time.
    const at = (x: number, z: number) => `${x},${z}`;
    const seen = new Set<string>([at(0, 8)]);
    for (const list = [[0, 8]]; list.length; ) {
      const [x, z] = list.pop()!;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const [u, v] = [x + a, z + b];
        const q = keepInHub(sim.arena, u, v, 2);
        if (seen.has(at(u, v)) || solid(u, v) || Math.hypot(q.x - u, q.z - v) > 1e-6) continue;
        seen.add(at(u, v));
        list.push([u, v]);
      }
    }
    // Up to the arch from either side of it (Lantern House is hard by it on the one), through it, round behind it, behind the schools, and out to the yard.
    for (const [x, z] of [[-8, 40], [8, 36], [-9, 46], [3, 49], [-3, 49], [7, 51], [0, 76], [-12, -46], [46, 12], [-34, 34]]) expect([x, z, seen.has(at(x, z))]).toEqual([x, z, true]);
    // But not off up the terraces, nor round the outside of the yard's rails.
    for (const [x, z] of [[-23, 70], [23, 70], [0, 99], [58, 0], [-42, 42]]) expect([x, z, seen.has(at(x, z))]).toEqual([x, z, false]);
    const house = sim.arena.stations.find((s) => s.id === 'lodge')!;
    expect([...seen].some((k) => { const [x, z] = k.split(',').map(Number); return Math.hypot(x - house.x, z - house.z) < 3; })).toBe(true);
    // And your own two feet agree.
    Object.assign(p, { x: -9, z: 33 });
    run(sim, Object.assign(makeInput(), { moveY: -1 }), 3);
    expect(p.z).toBeGreaterThan(44);
  });
  it('lets you walk up to a station and talk', () => {
    const sim = makeHubSim(stats);
    expect(sim.battle).toBeNull();
    const board = sim.arena.stations.find((s) => s.id === 'contracts')!;
    sim.player.x = board.x;
    sim.player.z = board.z + 2;
    const input = makeInput();
    input.interact = true;
    const events = step(sim, input, stats, loadout, 1 / 30);
    expect(events).toEqual([{ type: 'interact', station: board }]);
    expect(input.interact).toBe(false);
  });

  it('keeps you inside the plaza and out of the fountain', () => {
    const sim = makeHubSim(stats);
    const input = makeInput();
    input.moveY = 1; // towards -z, through the fountain at the centre
    run(sim, input, 20);
    expect(Math.hypot(sim.player.x, sim.player.z)).toBeLessThanOrEqual(sim.arena.halfX);
    expect(sim.arena.obstacles.every((o) => Math.hypot(o.x - sim.player.x, o.z - sim.player.z) >= o.r)).toBe(true);
  });
});

describe('battle', () => {
  it('musters both sides and is the same battle for the same seed', () => {
    const a = makeBattleSim('border', 9, stats);
    const b = makeBattleSim('border', 9, stats);
    // (Each side fields a good many more than the contract's count: it's a war.)
    // (You're hired by the side that's outnumbered: seven of yours to every ten of theirs.)
    expect(a.units.filter((u) => u.team === 0).length).toBe(34);
    expect(a.units.filter((u) => u.team === 1).length).toBe(48);
    expect(a.arena.obstacles).toEqual(b.arena.obstacles);
    expect(a.battle!.points.map((p) => p.owner)).toEqual([0, -1, 1]);
  });

  it('aims at the foe in front of the camera and staff bolts kill it', () => {
    const { sim, foe } = duel();
    expect(aimTarget(sim, 0)).toBe(foe);
    expect(aimTarget(sim, Math.PI)).toBeNull();
    foe.hp = 15;
    const input = makeInput();
    input.cast = true;
    run(sim, input, 2);
    expect(foe.state).toBe('dead');
    expect(sim.battle!.kills).toBe(1);
    expect(sim.battle!.tickets[1]).toBe(381); // (a foe you fell yourself costs them four)
  });

  it('spells cost mana, go on cooldown and do their thing', () => {
    const { sim, foe } = duel();
    const input = makeInput();
    input.spells[0] = true; // firebolt
    run(sim, input, 0.5, { ...stats, knack: undefined }); // (whose knack is that one in eight's free)
    expect(sim.player.mana).toBeLessThan(stats.maxMana);
    expect(sim.player.spellCd[0]).toBeGreaterThan(0);
    expect(foe.hp).toBeLessThan(foe.maxHp);
    expect(foe.burn).toBeGreaterThan(0);
    // Frost Nova reaches only what's close, and slows it.
    const hp = foe.hp;
    foe.z = sim.player.z - 14;
    input.spells[1] = true;
    step(sim, input, stats, loadout, 1 / 30);
    expect(foe.slow).toBe(0);
    foe.z = sim.player.z - 4;
    foe.y = sim.arena.heightAt(foe.x, foe.z);
    sim.player.spellCd[1] = 0;
    input.spells[1] = true;
    step(sim, input, stats, loadout, 1 / 30);
    expect(foe.hp).toBeLessThan(hp);
    expect(foe.slow).toBeGreaterThan(0);
  });

  it('missiles lead a moving target', () => {
    const { sim, foe } = duel();
    // (Not one to hop aside from what it sees coming: this is about the aim, and a hop is a matter of chance.)
    Object.assign(foe, { z: sim.player.z - 25, state: 'move', target: null, retarget: 99, hp: 1e6, maxHp: 1e6, lane: 35, dodgeCd: 99 });
    // March it sideways across the view (to a banner on its company's stretch) for a moment so it has a velocity, then fire.
    const goal = sim.battle!.points;
    goal.forEach((pt) => Object.assign(pt, { x: 35, z: foe.z, owner: -1, progress: 0 }));
    foe.x = -8;
    run(sim, makeInput(), 0.5);
    expect(Math.abs(foe.vx)).toBeGreaterThan(3);
    const input = makeInput();
    input.spells[0] = true;
    run(sim, input, 1);
    expect(foe.hp).toBeLessThan(1e6);
  });

  it('lightning fizzles for free with nothing to strike', () => {
    const { sim, foe } = duel();
    foe.state = 'dead';
    const input = makeInput();
    input.spells[2] = true;
    step(sim, input, stats, loadout, 1 / 30);
    expect(sim.player.mana).toBe(stats.maxMana);
    expect(sim.player.spellCd[2]).toBe(0);
  });

  it('blink carries you forward and makes you untouchable for a moment', () => {
    const { sim } = duel();
    const z0 = sim.player.z;
    const input = makeInput();
    input.blink = true;
    step(sim, input, stats, loadout, 1 / 60);
    // (A glide, not a jump: under way at once, most of it behind you by the middle, untouchable all through.)
    expect(z0 - sim.player.z).toBeGreaterThan(0.3);
    expect(z0 - sim.player.z).toBeLessThan(2);
    expect(sim.player.safe).toBeGreaterThan(0.25);
    run(sim, input, 0.25);
    expect(sim.player.z).toBeLessThan(z0 - 7);
    expect(sim.player.dash).toBeNull();
    expect(sim.player.safe).toBeGreaterThan(0);
  });

  it('a fallen mage costs their army dear, more each time, and comes back', () => {
    const { sim, foe } = duel();
    const fell = () => {
      Object.assign(foe, { x: sim.player.x + 1, z: sim.player.z, hp: foe.maxHp, state: 'windup', timer: 0.05, target: 'player', harm: 9999, retarget: 99 });
      sim.player.safe = 0;
      run(sim, makeInput(), 0.2);
      expect(sim.player.down).toBeGreaterThan(0);
      foe.state = 'dead';
      foe.timer = 99;
    };
    // A tenth of the reserves the army came with (385 on the border) the first time...
    fell();
    expect(sim.battle!.tickets[0]).toBe(346);
    run(sim, makeInput(), 12);
    expect(sim.player.down).toBe(0);
    expect(sim.player.travel).toBeNull();
    expect(sim.player.hp).toBe(stats.maxHp);
    // ...and half as much again the second.
    fell();
    expect(sim.battle!.tickets[0]).toBe(288);
    // (The fifth, at the latest, is the battle.)
    expect([1, 2, 3, 4, 5].reduce((sum, n) => sum + fallCost(sim.battle!.contract, n), 0)).toBeGreaterThanOrEqual(385);
  });

  it('past the first jobs, a fall costs your army a quarter of its reserves, and the third is the battle', () => {
    for (const c of CONTRACTS.filter((q) => q.kind === 'front' && q.level > FIRST_JOBS)) {
      const all = c.reserves * TICKETS;
      const [one, two, three] = [1, 2, 3].map((n) => fallCost(c, n) / all);
      expect(one).toBeCloseTo(0.25, 1);
      expect(one + two).toBeLessThan(0.75);
      expect(one + two + three).toBeGreaterThan(1);
    }
  });

  it('a great blow leaves a crater: the ground dug out, what stood in it in pieces, the camps left alone', () => {
    const { sim } = duel();
    const arena = sim.arena;
    const at = { x: 6, z: 20 };
    const tree: Obstacle = { kind: 'tree', x: at.x + 3, z: at.z, r: 0.6, h: 5, rot: 0, s: 1, maxHp: 100, hp: 100 };
    arena.obstacles.push(tree);
    const was = arena.heightAt(at.x, at.z);
    const far = arena.heightAt(at.x + 30, at.z);
    expect(dig(sim, at.x, at.z, 2)).toBe(false); // (too small a blow)
    expect(dig(sim, at.x, at.z, 10)).toBe(true);
    expect(arena.heightAt(at.x, at.z)).toBeLessThan(was - 1.5);
    expect(arena.heightAt(at.x + 30, at.z)).toBe(far);
    expect(tree.broken).toBe(true);
    expect(tree.blown).toBe(true);
    expect(arena.dug).toEqual([{ x: at.x, z: at.z, r: 10 }]);
    // Blow after blow, it only goes so deep; and never under the sea.
    for (let i = 0; i < 12; i++) dig(sim, at.x, at.z, 10);
    expect(arena.heightAt(at.x, at.z)).toBeGreaterThan(Math.min(was - 6, -0.5));
    // Your own camp's ground is left as it was.
    const camp = arena.spawns[0];
    const floor = arena.heightAt(camp.x, camp.z);
    dig(sim, camp.x, camp.z, 10);
    expect(arena.heightAt(camp.x, camp.z)).toBe(floor);
  });

  it('a front is won when the enemy runs out of reinforcements', () => {
    const { sim } = duel();
    sim.battle!.tickets[1] = 0;
    const events = run(sim, makeInput(), 0.1);
    expect(events).toContainEqual({ type: 'finished', result: expect.objectContaining({ contract: 'border', victory: true, kills: 0, loot: 0, report: expect.objectContaining({ dealt: 0, falls: 0 }) }) });
    expect(events.filter((e) => e.type === 'finished').length).toBe(1); // reported once
  });

  it('armies fight it out on their own and someone wins', () => {
    const sim = makeBattleSim('border', 3, stats);
    sim.player.x = 38; // stand aside
    sim.player.z = 70;
    let result: SimEvent | undefined;
    for (let i = 0; i < 900 && !result; i++) result = run(sim, makeInput(), 1).find((e) => e.type === 'finished');
    expect(result).toBeDefined();
    // (Whoever holds more banners bleeds the other, so the winner needn't be nearly spent: but it has lost men too.)
    expect(sim.battle!.tickets[0] + sim.battle!.tickets[1]).toBeLessThan(330);
  });

  it('a raid sends waves, ends with a boss, and is won by clearing them', () => {
    const sim = makeBattleSim('bog', 4, stats);
    const b = sim.battle!;
    expect(b.wave).toBe(1);
    expect(sim.units.some((u) => u.def.kind === 'boss')).toBe(false);
    const strong = { ...stats, maxHp: 1e6 };
    sim.player.hp = 1e6;
    let done: SimEvent | undefined;
    for (let i = 0; i < 200 && !done; i++) {
      for (const u of sim.units) if (u.team === 1 && u.state !== 'dead') Object.assign(u, { hp: 1, burn: 1, burnDps: 100 }); // they burn away
      if (b.wave === b.waves) expect(sim.units.some((u) => u.def.kind === 'boss')).toBe(true);
      done = run(sim, makeInput(), 1, strong).find((e) => e.type === 'finished');
    }
    expect(b.wave).toBe(3);
    expect(b.kills).toBeGreaterThan(15); // burning counts as yours
    expect(done).toMatchObject({ type: 'finished', result: { victory: true } });
  });

  it('a raid is lost when your lives run out', () => {
    const sim = makeBattleSim('bog', 4, stats);
    sim.player.lives = 1;
    sim.units = sim.units.filter((u) => u.team === 1);
    for (const u of sim.units) Object.assign(u, { x: sim.player.x + 1, z: sim.player.z, harm: 9999 });
    const events = run(sim, makeInput(), 4);
    expect(events).toContainEqual(expect.objectContaining({ type: 'finished', result: expect.objectContaining({ victory: false }) }));
  });
});

describe('obstacles', () => {
  it('nothing stays stuck inside a rock, however it got there', () => {
    const sim = makeBattleSim('bog', 22, stats);
    const rock = sim.arena.obstacles[0];
    for (const u of sim.units) Object.assign(u, { x: rock.x + 0.1, z: rock.z });
    run(sim, makeInput(), 1);
    for (const u of sim.units) if (u.state !== 'dead') expect(Math.hypot(u.x - rock.x, u.z - rock.z)).toBeGreaterThanOrEqual(rock.r);
  });
});

describe('destructible cover', () => {
  it('a tree in the way soaks up your missiles, then breaks and stops blocking', () => {
    const { sim, foe } = duel();
    sim.units = [];
    const tree: Obstacle = { kind: 'tree', x: sim.player.x, z: sim.player.z - 6, r: 0.8, h: 5, rot: 0, s: 1, maxHp: 60, hp: 60 };
    sim.arena.obstacles.push(tree);
    void foe;
    const input = makeInput();
    input.cast = true;
    run(sim, input, 3);
    expect(tree.broken).toBe(true);
    expect(tree.hp).toBe(0);
    // Now you can walk straight through where it stood.
    const input2 = makeInput();
    input2.moveY = 1;
    run(sim, input2, 1.5);
    expect(sim.player.z).toBeLessThan(tree.z);
  });

  it("Magacia's buildings can't be broken", () => {
    const sim = makeHubSim(stats);
    expect(sim.arena.obstacles.every((o) => o.maxHp === undefined)).toBe(true);
  });

  it('a shattered crystal spills mana', () => {
    const { sim } = duel();
    const crystal: Obstacle = { kind: 'crystal', x: sim.player.x, z: sim.player.z - 6, r: 0.9, h: 3, rot: 0, s: 1, maxHp: 10, hp: 10 };
    sim.arena.obstacles.push(crystal);
    const input = makeInput();
    input.cast = true;
    run(sim, input, 1.5);
    expect(crystal.broken).toBe(true);
    expect(sim.pickups.filter((k) => k.kind === 'mana').length).toBeGreaterThanOrEqual(3);
  });
});

describe('locking on', () => {
  it('sends your spells to the locked foe wherever the camera looks, and lets go when it falls', () => {
    const { sim, foe } = duel();
    setLock(sim, foe.uid);
    expect(aimTarget(sim, Math.PI)).toBe(foe); // the camera looks the other way
    const input = makeInput();
    input.camYaw = Math.PI;
    input.cast = true;
    run(sim, input, 8);
    expect(foe.state).toBe('dead');
    expect(sim.lock).toBeNull();
  });

  it("won't lock on to your own side", () => {
    const sim = makeBattleSim('border', 5, stats);
    setLock(sim, sim.units.find((u) => u.team === 0)!.uid);
    expect(sim.lock).toBeNull();
    expect(lockedUnit(sim)).toBeNull();
  });
});

describe('smarter foes', () => {
  it('hop aside from a missile they see coming', () => {
    const setup = (missile: boolean) => {
      const { sim, foe } = duel();
      Object.assign(foe, { state: 'move', timer: 0, retarget: 99, target: null });
      sim.random = () => 0; // always quick enough
      if (missile) sim.projectiles.push({ id: 999, team: 0, fromPlayer: true, x: foe.x, y: foe.y + 1, z: foe.z + 8, vx: 0, vy: 0, vz: -40, damage: 1, radius: 0, element: 'fire', size: 0.2, life: 2 });
      run(sim, makeInput(), 0.5);
      return foe;
    };
    const calm = setup(false);
    const shot = setup(true);
    // Compared with where it would have walked anyway, it has hopped a good way sideways, and the shot missed.
    expect(Math.abs(shot.x - calm.x)).toBeGreaterThan(1.5);
    expect(shot.hp).toBe(shot.maxHp);
  });

  it("archers don't waste arrows into a wall: they step out for a clear shot", () => {
    const { sim } = duel();
    sim.units = [];
    const sim2 = makeBattleSim('border', 5, stats);
    const archer = sim2.units.find((u) => u.team === 1 && u.def.ranged)!;
    sim.units = [archer];
    Object.assign(archer, { x: sim.player.x, z: sim.player.z - 14, state: 'move', timer: 0, retarget: 0 });
    sim.arena.obstacles.push({ kind: 'wall', x: sim.player.x, z: sim.player.z - 7, r: 2.2, h: 2, rot: 0, s: 1 });
    const shots: number[] = [];
    let out = 0;
    for (let i = 0; i < 90; i++) {
      step(sim, makeInput(), stats, loadout, 1 / 30);
      if (!shots.length) out = Math.max(out, Math.abs(archer.x - sim.player.x));
      for (const m of sim.projectiles) if (m.team === 1 && !shots.includes(m.id)) shots.push(m.id);
    }
    // It moved out from behind the wall before shooting.
    expect(out).toBeGreaterThan(1.5);
    expect(shots.length).toBeGreaterThan(0);
  });

  it("melee fighters don't all pile onto one foe", () => {
    const sim = makeBattleSim('border', 5, stats);
    sim.arena.obstacles.length = 0;
    const foes = sim.units.filter((u) => u.team === 1 && !u.def.ranged).slice(0, 6);
    const allies = sim.units.filter((u) => u.team === 0 && !u.def.ranged).slice(0, 2);
    sim.units = [...foes, ...allies];
    sim.player.x = 30;
    sim.player.z = 60;
    allies.forEach((a, i) => Object.assign(a, { x: i * 3, z: 0, state: 'windup', timer: 999 }));
    foes.forEach((f, i) => Object.assign(f, { x: (i - 2.5) * 1.5, z: -8, retarget: 0, target: null }));
    run(sim, makeInput(), 0.2);
    const on = allies.map((a) => foes.filter((f) => f.target === a).length);
    expect(Math.min(...on)).toBeGreaterThanOrEqual(2);
  });

  it('the Warlord calls up the dead when half beaten', () => {
    const sim = makeBattleSim('bog', 5, stats);
    const boss = sim.units.find((u) => u.def.kind === 'boss') ?? sim.units.find((u) => u.team === 1)!;
    Object.assign(boss, { def: { ...boss.def, kind: 'boss' }, hp: boss.maxHp * 0.4 });
    const before = sim.units.filter((u) => u.team === 1).length;
    run(sim, makeInput(), 0.1);
    expect(sim.units.filter((u) => u.team === 1).length).toBe(before + 4);
    expect(sim.battle!.feed[0]).toMatch(/calls up the dead/);
  });
});

describe('grimoires', () => {
  const book: Loadout = { ...loadout, staff: 'wornbook' };
  const bookStats = battleStats({ level: 1, loadout: book });

  it('throw pages from beside you: two, then a fan of three, then a storm all round', () => {
    const { sim, foe } = duel();
    foe.hp = foe.maxHp = 1e6;
    const input = makeInput();
    const counts: number[] = [];
    for (let cast = 0; cast < 4; cast++) {
      const before = sim.projectiles.length;
      sim.player.staffCd = 0;
      input.cast = true;
      step(sim, input, bookStats, book, 1 / 30);
      input.cast = false;
      counts.push(sim.projectiles.length - before);
    }
    expect(counts).toEqual([1, 1, 3, 12]);
    expect(sim.projectiles.every((m) => m.page)).toBe(true);
    expect(sim.projectiles.filter((m) => m.pierce).length).toBe(12);
    // The storm can't come round again straight away.
    expect(sim.player.stormCd).toBeGreaterThan(5);
  });

  it('pages home in on the foe even when the camera looks away', () => {
    const { sim, foe } = duel();
    setLock(sim, foe.uid);
    const input = makeInput();
    input.camYaw = Math.PI / 2; // looking off to the side
    input.cast = true;
    step(sim, input, bookStats, book, 1 / 30);
    input.cast = false;
    const hp = foe.hp;
    run(sim, input, 1.5, bookStats, book);
    expect(foe.hp).toBeLessThan(hp);
  });

  it('a page storm cuts through everything close around you', () => {
    const sim = makeBattleSim('border', 5, stats);
    const foes = sim.units.filter((u) => u.team === 1).slice(0, 4);
    sim.units = foes;
    sim.arena.obstacles.length = 0;
    foes.forEach((u, i) => {
      const a = (i / 4) * Math.PI * 2;
      Object.assign(u, { x: sim.player.x + Math.sin(a) * 3, z: sim.player.z + Math.cos(a) * 3, state: 'windup', timer: 999, hp: 1e5, maxHp: 1e5 });
      u.y = sim.arena.heightAt(u.x, u.z);
    });
    sim.player.pages = 3;
    const input = makeInput();
    input.cast = true;
    step(sim, input, bookStats, book, 1 / 30);
    input.cast = false;
    run(sim, input, 1, bookStats, book);
    expect(foes.every((u) => u.hp < 1e5)).toBe(true);
  });
});

describe('the mana sword', () => {
  const blade: Loadout = { ...loadout, staff: 'manasword' };
  const bladeStats = battleStats({ level: 1, loadout: blade });

  it('lights up when you swing, cuts down a foe in reach, and dashes in to one a few steps off', () => {
    const { sim, foe } = duel();
    const from = sim.player.z;
    Object.assign(foe, { z: from - 5 });
    const input = makeInput();
    input.cast = true;
    run(sim, input, 3, bladeStats, blade);
    expect(sim.player.lit).toBe(true);
    expect(foe.state).toBe('dead');
    // (You closed on them: the body itself is thrown back by the blow that fells it.)
    expect(from - sim.player.z).toBeGreaterThan(1.5);
    expect(Math.hypot(sim.player.x - foe.x, sim.player.z - foe.z)).toBeLessThan(8);
  });

  it('drinks mana while lit, goes out when you run dry, and mana only comes back once it is out', () => {
    const sim = makeBattleSim('border', 5, bladeStats);
    sim.units = [];
    const input = makeInput();
    input.cast = true;
    step(sim, input, bladeStats, blade, 1 / 30);
    input.cast = false;
    expect(sim.player.lit).toBe(true);
    const mana = sim.player.mana;
    run(sim, input, 1, bladeStats, blade);
    expect(sim.player.mana).toBeLessThan(mana - 3);
    // Left idle, it goes out on its own, and then mana comes back.
    run(sim, input, 5, bladeStats, blade);
    expect(sim.player.lit).toBe(false);
    const low = sim.player.mana;
    run(sim, input, 1, bladeStats, blade);
    expect(sim.player.mana).toBeGreaterThan(low);
    // Swinging with nothing left: it gutters out and won't light again for a moment.
    sim.player.mana = 12;
    input.cast = true;
    let guttered = false;
    for (let i = 0; i < 30 * 3; i++) {
      step(sim, input, bladeStats, blade, 1 / 30);
      if (!sim.player.lit && sim.player.sputter > 0) guttered = true;
    }
    expect(guttered).toBe(true);
  });

  it('turns an arrow from the front back at the archer, but not one from behind', () => {
    const { sim, foe } = duel();
    foe.hp = foe.maxHp = 1e6;
    sim.player.lit = true;
    sim.player.yaw = Math.PI; // facing the foe, at -z
    const p = sim.player;
    const shot = (fromZ: number) => {
      sim.projectiles = [];
      sim.projectiles.push({ id: 999, team: 1, fromPlayer: false, x: p.x, y: p.y + 1.2, z: p.z + fromZ, vx: 0, vy: 0, vz: -Math.sign(fromZ) * 32, damage: 10, radius: 0, element: 'arrow', size: 0.16, life: 3, owner: foe.uid });
    };
    shot(-3);
    const hp = p.hp;
    const fh = foe.hp;
    run(sim, makeInput(), 1, bladeStats, blade);
    expect(p.hp).toBe(hp);
    expect(p.deflects).toBe(1);
    expect(foe.hp).toBeLessThan(fh);
    p.lit = true;
    p.safe = 0;
    shot(3);
    run(sim, makeInput(), 0.5, bladeStats, blade);
    expect(p.hp).toBeLessThan(hp);
  });
});

describe('scrolls', () => {
  it('a champion you fell drops the scroll, and walking over it teaches you the spell', () => {
    const { sim, foe } = duel();
    sim.battle!.scroll = { id: 'blizzard', is: 'held', at: 0 };
    foe.def = UNITS.brute;
    foe.hp = 1;
    const input = makeInput();
    input.cast = true;
    run(sim, input, 1.5);
    expect(foe.state).toBe('dead');
    const at = sim.pickups.find((k) => k.kind === 'scroll')!;
    expect(sim.battle!.scroll.is).toBe('lying');
    Object.assign(sim.player, { x: at.x, z: at.z });
    expect(run(sim, makeInput(), 0.1)).toContainEqual({ type: 'scroll', id: 'blizzard' });
    expect(sim.pickups.some((k) => k.kind === 'scroll')).toBe(false);
  });
});

describe('travel by portal', () => {
  it('opens at the sky, not on an empty field, when there’s nobody of yours to look up at it', () => {
    const sim = makeBattleSim('bramble', 5, stats);
    deploy(sim, stats, loadout);
    expect(sim.witness).toBeNull();
    run(sim, makeInput(), 1);
    expect(sim.gate?.sky).toBe(true);
    // (There's a moment of being seen to come, first.)
    run(sim, makeInput(), 1.8);
    expect(sim.player.y).toBeLessThan(sim.gate!.y - 2.1);
  });
  it("Magacia's portal pulls you in, then you're gone", () => {
    const sim = makeHubSim(stats);
    expect(sim.gate?.sky).toBe(false);
    expect(depart(sim)).toBe(true);
    const events: SimEvent[] = [];
    for (let t = 0; t < PULL_TIME + 0.2; t += 1 / 30) {
      events.push(...step(sim, makeInput(), stats, loadout, 1 / 30));
      // (Never down through the paving on the way.)
      expect(sim.player.y).toBeGreaterThanOrEqual(sim.arena.heightAt(sim.player.x, sim.player.z) - 1e-6);
    }
    expect(events).toContainEqual({ type: 'departed' });
    const g = sim.gate!;
    expect(Math.hypot(sim.player.x - g.x, sim.player.z - g.z)).toBeLessThan(0.5);
  });

  it('every contract is already a melee when you drop in, and you come down into the thick of it', () => {
    for (const c of CONTRACTS) {
      const sim = makeBattleSim(c.id, 11, stats);
      deploy(sim, stats, loadout);
      const p = sim.player;
      const up = sim.units.filter((u) => u.state !== 'dead');
      // Someone of yours has a knot of foes round them...
      const beset = Math.max(...up.filter((u) => u.team === 0).map((a) => up.filter((e) => e.team === 1 && Math.hypot(e.x - a.x, e.z - a.z) < 12).length));
      expect(beset).toBeGreaterThanOrEqual(3);
      // ...and that's where you're falling: plenty of both sides close to where you'll land.
      const near = (team: number) => up.filter((u) => u.team === team && Math.hypot(u.x - p.x, u.z - p.z) < 18).length;
      expect(near(0)).toBeGreaterThanOrEqual(2);
      expect(near(1)).toBeGreaterThanOrEqual(2);
    }
  });

  it('you drop into a fight already under way, out of reach until you land, and land hard', () => {
    const sim = makeBattleSim('border', 5, stats);
    deploy(sim, stats, loadout);
    expect(sim.time).toBeGreaterThan(5);
    const p = sim.player;
    expect(p.travel?.kind).toBe('drop');
    expect(p.y - sim.arena.heightAt(p.x, p.z)).toBeGreaterThan(30);
    // First it's seen through one of your soldiers' eyes: he's fighting, then stops to look up as the portal opens.
    expect(p.travel?.intro).toBe(0);
    const witness = sim.units.find((u) => u.uid === sim.witness)!;
    expect(witness.team).toBe(0);
    expect(witness.target).not.toBeNull();
    expect(sim.gate).toBeNull();
    // He and the foe in front of him stay on each other, and both stand, while the shot is on them.
    const duel = witness.target as Unit;
    expect(duel.def.ranged).toBe(false);
    // The shot opens mid-exchange: he swings at once, and for a good three seconds they trade blows in turn (never
    // both winding up together): most caught on shield or blade (sparks fly), now and then one landing.
    expect(witness.state).toBe('windup');
    let caught = 0;
    let landed1 = 0;
    let rolled = 0;
    let together = 0;
    for (let i = 0; i < 30 * 3.2; i++) {
      const was = [witness.guard, duel.guard, witness.hp, duel.hp];
      const up = !duel.roll;
      step(sim, makeInput(), stats, loadout, 1 / 30);
      for (const [f, g, h] of [[witness, was[0], was[2]], [duel, was[1], was[3]]] as [Unit, number, number][]) {
        if (f.guard > g) caught++;
        else if (f.hp < h) landed1++;
      }
      if (up && duel.roll) rolled++;
      if (i > 3 && witness.state === 'windup' && duel.state === 'windup') together++;
    }
    expect(caught).toBeGreaterThanOrEqual(2);
    // (And one, a great overhead one, his foe rolls right out from under.)
    expect(rolled).toBe(1);
    expect(landed1).toBeGreaterThanOrEqual(1);
    // (Not a flurry: each blow has a beat after it, to be seen going through and what it did, before the answer.)
    expect(caught + landed1).toBeGreaterThanOrEqual(3);
    expect(caught + landed1).toBeLessThanOrEqual(6);
    expect(together).toBe(0);
    expect(witness.target).toBe(duel);
    expect(duel.target).toBe(witness);
    expect(witness.state).not.toBe('dead');
    expect(duel.state).not.toBe('dead');
    run(sim, makeInput(), 1.2);
    expect(sim.gate?.sky).toBe(true);
    run(sim, makeInput(), 1.2);
    // (His foe has stopped to stare too.)
    expect(duel.moving).toBe(false);
    expect(duel.state).not.toBe('windup');
    // (Standing and staring up at you: not walking, not swinging; facing you, give or take the crowd shoving him.)
    expect(witness.moving).toBe(false);
    expect(witness.state).not.toBe('windup');
    expect(Math.abs(Math.atan2(Math.sin(witness.yaw - Math.atan2(p.x - witness.x, p.z - witness.z)), 1))).toBeLessThan(0.05);
    // And you come through.
    // Nobody can target you in the air.
    run(sim, makeInput(), 1);
    expect(sim.units.some((u) => u.target === 'player')).toBe(false);
    expect(p.hp).toBe(stats.maxHp);
    // Put a foe under you: the landing hurts it and knocks it flat.
    const foe = sim.units.find((u) => u.team === 1 && u.state !== 'dead')!;
    Object.assign(foe, { x: p.x + 2, z: p.z, hp: 1e5, maxHp: 1e5 });
    // Part-way down, time all but stops for a slow turn in the air (the fight below crawls), then you dive.
    let landed = false;
    let slowest = Infinity;
    let hung = 0;
    for (let i = 0; i < 30 * 20 && !landed; i++) {
      Object.assign(foe, { x: p.x + 2, z: p.z });
      const y0 = p.y;
      step(sim, makeInput(), stats, loadout, 1 / 30);
      if (p.travel?.kind === 'drop' && p.travel.spin !== undefined && p.travel.spin < 1) {
        hung++;
        slowest = Math.min(slowest, y0 - p.y);
      }
      landed = p.travel?.kind === 'land';
    }
    expect(landed).toBe(true);
    expect(hung).toBeGreaterThan(60);
    expect(slowest).toBeLessThan(0.15);
    expect(foe.hp).toBeLessThan(1e5);
    expect(foe.stun).toBeGreaterThan(0);
    expect(Math.hypot(foe.x - p.x, foe.z - p.z)).toBeGreaterThan(4);
    run(sim, makeInput(), 1);
    expect(p.travel).toBeNull();
    run(sim, makeInput(), 2);
    expect(sim.gate).toBeNull();
  });

  it('falling, you are beamed up into a portal overhead, then drop back in through another over your side', () => {
    const { sim, foe } = duel();
    const p = sim.player;
    Object.assign(foe, { x: p.x + 1, z: p.z, state: 'windup', timer: 0.05, target: 'player', harm: 9999, retarget: 99 });
    run(sim, makeInput(), 0.2);
    const [x0, z0] = [p.x, p.z];
    expect(p.down).toBeGreaterThan(0);
    expect(p.travel?.kind).toBe('up');
    expect(sim.gate).toMatchObject({ sky: true, x: x0, z: z0 });
    expect(sim.gate!.y - sim.arena.heightAt(x0, z0)).toBeCloseTo(BEAM_GATE, 0);
    foe.state = 'dead';
    foe.timer = 99;
    // Up the beam, then gone (the portal shutting behind you) while you wait.
    run(sim, makeInput(), BEAM_TIME + 0.2);
    expect(p.travel?.kind).toBe('away');
    expect(sim.gate?.closing).toBe(true);
    expect(p.down).toBeGreaterThan(0);
    // Then out of a new portal, high over your side, falling with full health.
    let dropped = false;
    for (let i = 0; i < 30 * 5 && !dropped; i++) {
      step(sim, makeInput(), stats, loadout, 1 / 30);
      dropped = p.travel?.kind === 'drop';
    }
    expect(dropped).toBe(true);
    expect(p.down).toBe(0);
    expect(p.hp).toBe(stats.maxHp);
    expect(Math.hypot(p.x - x0, p.z - z0)).toBeGreaterThan(5);
    expect(p.y - sim.arena.heightAt(p.x, p.z)).toBeGreaterThan(15);
    expect(sim.gate).toMatchObject({ sky: true, closing: false });
    let landed = false;
    for (let i = 0; i < 30 * 5 && !landed; i++) {
      step(sim, makeInput(), stats, loadout, 1 / 30);
      landed = p.travel?.kind === 'land';
    }
    expect(landed).toBe(true);
    expect(p.safe).toBeGreaterThan(1.5); // a moment's grace to get your bearings
    expect(sim.battle!.feed[0]).toBe('Back through the portal!');
  });

  it('the portal drops you somewhere else each time: battle to battle, and fall to fall', () => {
    const apart = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
    const firsts: { x: number; z: number }[] = [];
    for (const seed of [1, 2, 3, 4]) {
      const sim = makeBattleSim('border', seed, stats);
      deploy(sim, stats, loadout);
      firsts.push(sim.drops![0]);
      if (seed > 2) continue;
      const p = sim.player;
      // Then fall three times where you stand.
      for (let fall = 0; fall < 3; fall++) {
        for (let i = 0; i < 30 * 20 && p.travel; i++) step(sim, makeInput(), stats, loadout, 1 / 30);
        const at = { x: p.x, z: p.z };
        Object.assign(p, { safe: 0, hp: 0.01 });
        const foe = sim.units.find((u) => u.team === 1 && u.state !== 'dead')!;
        Object.assign(foe, { x: p.x + 1, z: p.z, state: 'windup', timer: 0.05, target: 'player', harm: 9999, retarget: 99 });
        for (let i = 0; i < 30 * 12 && sim.drops!.length < fall + 2; i++) step(sim, makeInput(), stats, loadout, 1 / 30);
        const now = sim.drops![fall + 1];
        expect(apart(now, at)).toBeGreaterThan(12);
        expect(apart(now, sim.drops![fall])).toBeGreaterThan(12);
        expect(sim.arena.heightAt(now.x, now.z)).toBeGreaterThan(0.2);
      }
    }
    expect(Math.max(...firsts.map((a) => Math.max(...firsts.map((b) => apart(a, b)))))).toBeGreaterThan(20);
  });

  it('on your last raid life the portal takes you home: the defeat comes once the beam has you', () => {
    const sim = makeBattleSim('bog', 4, stats);
    sim.player.lives = 1;
    sim.units = sim.units.filter((u) => u.team === 1);
    for (const u of sim.units) Object.assign(u, { x: sim.player.x + 1, z: sim.player.z, harm: 9999 });
    let fellAt = -1;
    let endedAt = -1;
    for (let i = 0; i < 30 * 8 && endedAt < 0; i++) {
      const events = step(sim, makeInput(), stats, loadout, 1 / 30);
      if (fellAt < 0 && sim.player.travel?.kind === 'up') fellAt = sim.time;
      if (events.some((e) => e.type === 'finished')) endedAt = sim.time;
    }
    expect(fellAt).toBeGreaterThan(0);
    expect(endedAt - fellAt).toBeGreaterThanOrEqual(BEAM_TIME - 0.05);
    expect(sim.battle!.result).toBe('defeat');
    expect(sim.player.travel?.kind).toBe('away');
  });

  it('lands you near where your side is fighting', () => {
    const sim = makeBattleSim('border', 7, stats);
    deploy(sim, stats, loadout);
    const p = sim.player;
    const near = sim.units.filter((u) => u.team === 0 && u.state !== 'dead').some((u) => Math.hypot(u.x - p.x, u.z - p.z) < 14);
    expect(near).toBe(true);
  });

  it('the fall carries you on to where blows are being traded, even once the fight has moved', () => {
    for (const [id, seed] of [['border', 2], ['pass', 2], ['sundering', 1]] as const) {
      const sim = makeBattleSim(id, seed, stats);
      deploy(sim, stats, loadout);
      const p = sim.player;
      // Just before touching down (the landing itself throws everyone back), a clash is right there beside you.
      while (p.travel?.kind === 'drop' && p.y - sim.arena.heightAt(p.x, p.z) > 3) step(sim, makeInput(), stats, loadout, 1 / 30);
      const live = sim.units.filter((u) => u.state !== 'dead');
      const clash = live.some((a) => a.team === 0 && live.some((e) => e.team === 1 && Math.hypot(e.x - a.x, e.z - a.z) < 6 && Math.hypot((a.x + e.x) / 2 - p.x, (a.z + e.z) / 2 - p.z) < 8));
      expect(clash).toBe(true);
    }
  });
});

describe('fighting as an army', () => {
  it('reinforcements wait at the muster point for company, then go forward together', () => {
    const sim = makeBattleSim('border', 3, stats);
    sim.player.travel = { kind: 'away', t: 0, amount: 0, x0: 0, z0: 0 };
    const mine = sim.units.filter((u) => u.team === 0);
    // Everyone of yours falls but one: it comes back alone, and waits.
    const lone = mine[0];
    for (const u of mine) Object.assign(u, { state: 'dead', timer: u === lone ? 0.01 : 999 });
    run(sim, makeInput(), 0.2);
    expect(lone.state).toBe('move');
    expect(lone.rally).toBeGreaterThan(0);
    const m = { x: lone.x, z: lone.z };
    run(sim, makeInput(), 2);
    expect(Math.hypot(lone.x - m.x, lone.z - m.z)).toBeLessThan(6);
    // Three more arrive: now they go.
    // (Its own company's: reinforcements gather with the company they march with.)
    for (const u of mine.filter((o) => o !== lone && o.lane === lone.lane).slice(0, 3)) u.timer = 0.01;
    run(sim, makeInput(), 1);
    expect(lone.rally).toBe(0);
  });

  it('the war is fought across the whole field, not in one knot in the middle', () => {
    for (const id of ['border', 'sundering']) {
      const sim = makeBattleSim(id, 2, stats);
      deploy(sim, stats, loadout);
      const live = sim.units.filter((u) => u.state !== 'dead');
      // When you drop in, there's a fight on nearly every stretch of the field (a commander may have sent one company
      // round a flank)...
      const fights = LANES.filter((lane) => {
        return live.some((a) => a.team === 0 && Math.abs(a.x - lane) < 14 && live.some((e) => e.team === 1 && Math.hypot(e.x - a.x, e.z - a.z) < 12));
      });
      expect(fights.length).toBeGreaterThanOrEqual(LANES.length - 1);
      // ...and they're still spread across it well into the battle.
      run(sim, makeInput(), 30);
      const xs = sim.units.filter((u) => u.state !== 'dead').map((u) => u.x);
      const mean = xs.reduce((t, x) => t + x, 0) / xs.length;
      expect(Math.sqrt(xs.reduce((t, x) => t + (x - mean) ** 2, 0) / xs.length)).toBeGreaterThan(20);
    }
  });

  it('two soldiers toe to toe stand and trade blows (and parry some) instead of circling each other', () => {
    const sim = makeBattleSim('border', 8, stats);
    sim.player.travel = { kind: 'away', t: 0, amount: 0, x0: 0, z0: 0 };
    const a = sim.units.find((u) => u.team === 0 && u.def.kind === 'soldier')!;
    const e = sim.units.find((u) => u.team === 1 && u.def.kind === 'soldier')!;
    for (const u of sim.units) if (u !== a && u !== e) Object.assign(u, { state: 'dead', timer: 999 });
    // Toughened so the duel lasts.
    for (const u of [a, e]) Object.assign(u, { hp: 1e5, maxHp: 1e5 });
    Object.assign(a, { x: 0, z: 0, yaw: Math.PI });
    Object.assign(e, { x: 0, z: -1.6, yaw: 0 });
    // (Seen from close by: far-off fights are worked out more coarsely.)
    Object.assign(sim.player, { x: 0, z: 8 });
    let between = 0;
    let shuffling = 0;
    let parries = 0;
    let swings = 0;
    let turned = 0;
    for (let i = 0; i < 30 * 12; i++) {
      const was = [a.guard, e.guard, a.blows, e.blows];
      const bearing = Math.atan2(a.x - e.x, a.z - e.z);
      step(sim, makeInput(), stats, loadout, 1 / 30);
      const by = Math.atan2(a.x - e.x, a.z - e.z) - bearing;
      turned += Math.abs(Math.atan2(Math.sin(by), Math.cos(by)));
      for (const [j, u] of [a, e].entries()) {
        if (u.guard > (was[j] as number)) parries++;
        if (u.blows !== was[j + 2]) swings++;
        if (u.state === 'recover' && Math.hypot(a.x - e.x, a.z - e.z) <= u.def.range + 0.4) {
          between++;
          if (u.moving) shuffling++;
        }
      }
    }
    expect(swings).toBeGreaterThan(8);
    expect(between).toBeGreaterThan(100);
    // Between blows they hold their ground (bar the odd step to the side, or back when pressed too close): on their
    // feet a fifth of the time at most, and the pair of them come round by well under a full turn in all that time.
    expect(shuffling / between).toBeLessThan(0.2);
    expect(turned).toBeLessThan(Math.PI);
    expect(parries).toBeGreaterThan(0);
    expect(parries).toBeLessThan(swings);
  });

  /** A soldier of ours and one of theirs face to face, everyone else out of it, and close enough to you that their
      fight is worked out in full. */
  const pairUp = (theirs: Unit['def']['kind'] = 'soldier') => {
    const sim = makeBattleSim('border', 8, stats);
    sim.player.travel = { kind: 'away', t: 0, amount: 0, x0: 0, z0: 0 };
    const a = sim.units.find((u) => u.team === 0 && u.def.kind === 'soldier')!;
    const e = sim.units.find((u) => u.team === 1 && u.def.kind === theirs)!;
    for (const u of sim.units) if (u !== a && u !== e) Object.assign(u, { state: 'dead', timer: 999 });
    for (const u of [a, e]) Object.assign(u, { hp: 1e5, maxHp: 1e5 });
    Object.assign(a, { x: 0, z: 0, yaw: Math.PI, target: e, retarget: 9 });
    Object.assign(e, { x: 0, z: -1.7, yaw: 0, target: a, retarget: 9 });
    Object.assign(sim.player, { x: 0, z: 8 });
    return { sim, a, e };
  };
  /** `a` a moment from landing a blow on `e`, who stands waiting: which blow (see `swing`), how many are to follow it,
      and what `e` has made up his mind to do about it (see `fate`). */
  const blow = (a: Unit, e: Unit, swing: number, fate: number, chain = 0, timer = 0.05) => {
    Object.assign(a, { state: 'windup', timer, swing, fate, chain });
    Object.assign(e, { state: 'recover', timer: 3, brace: fate === 1 ? timer + 0.12 : 0, dodgeCd: 0 });
  };

  it('a heavy blow puts a soldier on his back for a moment (no free kill for whoever threw it); a champion keeps his feet', () => {
    const { sim, a, e } = pairUp();
    blow(a, e, 2, 0);
    run(sim, makeInput(), 0.2);
    expect(e.hp).toBeLessThan(1e5 - a.damage);
    expect(e.down).toBeGreaterThan(1);
    // Down, he does nothing; and he's getting up before the next blow can land.
    const hp = e.hp;
    for (let i = 0; i < 39; i++) {
      step(sim, makeInput(), stats, loadout, 1 / 30);
      expect(e.state).not.toBe('windup');
    }
    expect(e.hp).toBe(hp);
    run(sim, makeInput(), 0.3);
    expect(e.down).toBeLessThanOrEqual(0);
    // Thrown in the air, he lands in a heap as well.
    Object.assign(e, { air: 2, vy: 0, down: 0, stun: 0 });
    run(sim, makeInput(), 1.5);
    expect(e.air).toBe(0);
    expect(e.down).toBeGreaterThan(0);

    const big = pairUp('brute');
    blow(big.a, big.e, 2, 0);
    run(big.sim, makeInput(), 0.2);
    expect(big.e.hp).toBeLessThan(1e5);
    expect(big.e.down).toBe(0);
  });

  it('a blow seen coming is caught on the shield and answered at once; or slipped, and it cuts air', () => {
    const { sim, a, e } = pairUp();
    blow(a, e, 0, 1);
    run(sim, makeInput(), 0.2);
    expect(e.guard).toBeGreaterThan(0);
    expect(1e5 - e.hp).toBeLessThan(a.damage * 0.3);
    let answered = false;
    for (let i = 0; i < 15; i++) {
      step(sim, makeInput(), stats, loadout, 1 / 30);
      if (e.state === 'windup' && e.swing === 3) answered = true;
    }
    expect(answered).toBe(true);

    const slip = pairUp();
    blow(slip.a, slip.e, 0, 2, 0, 0.16);
    run(slip.sim, makeInput(), 0.3);
    expect(slip.e.hp).toBe(1e5);
    expect(Math.hypot(slip.a.x - slip.e.x, slip.a.z - slip.e.z)).toBeGreaterThan(1.9);
  });

  it('blows come in twos and threes, each hard on the last, and the third is the heavy one', () => {
    const { sim, a, e } = pairUp();
    blow(a, e, 0, 0, 2);
    e.stun = 9; // (reeling: he neither catches nor slips any of it)
    const landed: number[] = [];
    for (let i = 0; i < 45; i++) {
      const hp = e.hp;
      step(sim, makeInput(), stats, loadout, 1 / 30);
      if (e.hp < hp) landed.push(i / 30);
    }
    expect(landed.length).toBe(3);
    expect(landed[1] - landed[0]).toBeLessThan(0.45);
    expect(landed[2] - landed[1]).toBeGreaterThan(landed[1] - landed[0]);
    expect(a.swing).toBe(2);
    expect(e.down).toBeGreaterThan(0);
  });

  it('a soldier with nobody to fight keeps to its line instead of running on ahead alone', () => {
    const sim = makeBattleSim('border', 4, stats);
    sim.player.travel = { kind: 'away', t: 0, amount: 0, x0: 0, z0: 0 };
    for (const u of sim.units) if (u.team === 1) Object.assign(u, { state: 'dead', timer: 999 });
    const [scout, other] = sim.units.filter((u) => u.team === 0);
    // One far out in front of the rest, one with them: the one in front goes much slower.
    Object.assign(scout, { z: tactics(sim).line[0] - 30 });
    const z0 = [scout.z, other.z];
    run(sim, makeInput(), 1);
    expect(z0[0] - scout.z).toBeLessThan((z0[1] - other.z) * 0.5);
  });

  it('the more harm you do, the more of them come after you', () => {
    const hunting = (menace: number) => {
      const sim = makeBattleSim('border', 6, stats);
      const p = sim.player;
      // You stand in the middle of their army.
      const foes = sim.units.filter((u) => u.team === 1);
      Object.assign(p, { x: foes[0].x, z: foes[0].z + 6, travel: null, safe: 999 });
      p.y = sim.arena.heightAt(p.x, p.z);
      // ...and so does your side: each of theirs has one of yours close by to fight instead.
      sim.units.filter((u) => u.team === 0).forEach((u, i) => Object.assign(u, { x: foes[i % foes.length].x + 2, z: foes[i % foes.length].z - 2 }));
      sim.menace = menace;
      run(sim, makeInput(), 0.8);
      return sim.units.filter((u) => u.team === 1 && u.state !== 'dead' && !u.def.ranged && u.target === 'player').length;
    };
    const calm = hunting(0);
    const feared = hunting(6);
    expect(calm).toBeLessThanOrEqual(4);
    expect(feared).toBeGreaterThan(calm);
  });
});


describe('a war of hundreds', () => {
  it('fields scores a side, and only those near you think every step', () => {
    const sim = makeBattleSim('sundering', 4, stats);
    expect(sim.units.filter((u) => u.team === 0).length).toBeGreaterThanOrEqual(56);
    expect(sim.units.filter((u) => u.team === 1).length).toBeGreaterThanOrEqual(80);
    deploy(sim, stats, loadout);
    run(sim, makeInput(), 1);
    const alive = sim.units.filter((u) => u.state !== 'dead');
    const p = sim.player;
    const far = alive.filter((u) => Math.hypot(u.x - p.x, u.z - p.z) > 36);
    const near = alive.filter((u) => Math.hypot(u.x - p.x, u.z - p.z) < 25);
    expect(far.length).toBeGreaterThan(20);
    expect(near.length).toBeGreaterThan(5);
    expect(far.every((u) => (u.every ?? 1) > 1)).toBe(true);
    expect(near.every((u) => (u.every ?? 1) === 1)).toBe(true);
    // Far off or not, the war goes on: they still march and fight.
    const was = new Map(far.map((u) => [u.uid, { x: u.x, z: u.z }]));
    run(sim, makeInput(), 4);
    const moved = far.filter((u) => Math.hypot(u.x - was.get(u.uid)!.x, u.z - was.get(u.uid)!.z) > 0.5);
    expect(moved.length).toBeGreaterThan(far.length * 0.3);
  });

  it('a fireball throws those it catches off their feet', () => {
    const { sim, foe } = duel();
    Object.assign(foe, { hp: 1e5, maxHp: 1e5, dodgeCd: 999 });
    setLock(sim, foe.uid);
    const input = makeInput();
    input.spells[0] = true;
    const blast: Loadout = { ...loadout, spells: ['fireball', 'frostnova', 'spark'] };
    let height = 0;
    const z0 = foe.z;
    for (let i = 0; i < 60; i++) {
      step(sim, input, stats, blast, 1 / 30);
      height = Math.max(height, foe.air);
    }
    expect(height).toBeGreaterThan(0.3);
    expect(Math.abs(foe.z - z0)).toBeGreaterThan(0.5);
  });

  it('a frost nova freezes those it reaches where they stand', () => {
    const { sim, foe } = duel();
    Object.assign(foe, { hp: 1e5, maxHp: 1e5, z: sim.player.z - 4 });
    const input = makeInput();
    input.spells[1] = true;
    step(sim, input, stats, loadout, 1 / 30);
    expect(foe.frozen).toBeGreaterThan(1);
    run(sim, makeInput(), 3);
    expect(foe.frozen ?? 0).toBe(0);
  });

  it('a meteor is called, falls, and only then lands (and leaves the ground burning)', () => {
    const { sim, foe } = duel();
    Object.assign(foe, { hp: 1e5, maxHp: 1e5, dodgeCd: 999 });
    setLock(sim, foe.uid);
    const input = makeInput();
    input.spells[0] = true;
    const sky: Loadout = { ...loadout, spells: ['meteor', 'frostnova', 'spark'] };
    run(sim, input, 0.8, stats, sky);
    expect(foe.hp).toBe(foe.maxHp);
    run(sim, makeInput(), 0.8, stats, sky);
    const landed = foe.maxHp - foe.hp;
    expect(landed).toBeGreaterThan(0);
    run(sim, makeInput(), 3, stats, sky);
    expect(foe.maxHp - foe.hp).toBeGreaterThan(landed);
    expect(sim.acts!.length).toBeGreaterThan(0);
    run(sim, makeInput(), 3, stats, sky);
    expect(sim.acts!.length).toBe(0);
  });

  it('keeps count of the harm you do and take, for the grade', () => {
    const { sim, foe } = duel();
    Object.assign(foe, { hp: 15, maxHp: 15, dodgeCd: 999 });
    setLock(sim, foe.uid);
    const r = sim.battle!.report;
    const input = makeInput();
    input.spells[0] = true;
    run(sim, input, 1);
    // No more than the foe had left to lose, however hard the blow.
    expect(foe.state).toBe('dead');
    expect(r.dealt).toBeCloseTo(15, 5);
    expect(r.best).toBeGreaterThan(0);
    expect(r.best).toBeLessThanOrEqual(15);
    expect(r.time).toBeGreaterThan(0.9);
    expect(r.taken).toBe(0);
  });

  it('the world all but stops for an instant when a great blow lands', () => {
    const { sim, foe } = duel();
    Object.assign(foe, { hp: 1e5, maxHp: 1e5, dodgeCd: 999 });
    setLock(sim, foe.uid);
    const input = makeInput();
    input.spells[0] = true;
    const blast: Loadout = { ...loadout, spells: ['fireball', 'frostnova', 'spark'] };
    let stopped = 0;
    for (let i = 0; i < 60; i++) {
      step(sim, input, stats, blast, 1 / 30);
      stopped = Math.max(stopped, sim.hitstop ?? 0);
    }
    expect(stopped).toBeGreaterThan(0);
    expect(sim.hitstop ?? 0).toBeLessThanOrEqual(0);
  });
});

describe('swordplay', () => {
  it('two fighters trade blows in turn rather than swinging at once', () => {
    const sim = makeBattleSim('border', 5, stats);
    sim.arena.obstacles.length = 0;
    const a = sim.units.find((u) => u.team === 0 && u.def.kind === 'soldier')!;
    const b = sim.units.find((u) => u.team === 1 && u.def.kind === 'soldier')!;
    sim.units = [a, b];
    Object.assign(a, { x: 0, z: 0, hp: 1e5, maxHp: 1e5, dodgeCd: 999 });
    Object.assign(b, { x: 0, z: -1.7, hp: 1e5, maxHp: 1e5, dodgeCd: 999 });
    a.y = sim.arena.heightAt(0, 0);
    b.y = sim.arena.heightAt(0, -1.7);
    Object.assign(sim.player, { x: 40, z: 60 });
    let both = 0;
    let either = 0;
    const blows = [0, 0];
    const was = ['', ''];
    for (let i = 0; i < 30 * 12; i++) {
      step(sim, makeInput(), stats, loadout, 1 / 30);
      const wa = a.state === 'windup';
      const wb = b.state === 'windup';
      if (wa && wb) both++;
      if (wa || wb) either++;
      [a, b].forEach((u, k) => {
        if (u.state === 'windup' && was[k] !== 'windup') blows[k]++;
        was[k] = u.state;
      });
    }
    // Both fight (several blows each), and they rarely draw back at the same moment.
    expect(Math.min(...blows)).toBeGreaterThanOrEqual(3);
    expect(both / either).toBeLessThan(0.15);
  });
});

describe('damage numbers', () => {
  it('shows what you hit for over the foe, and what you take over you', () => {
    const { sim, foe } = duel();
    Object.assign(foe, { hp: 1e5, maxHp: 1e5, dodgeCd: 999 });
    setLock(sim, foe.uid);
    const input = makeInput();
    input.cast = true;
    const before = foe.hp;
    for (let i = 0; i < 45; i++) step(sim, input, stats, loadout, 1 / 30);
    run(sim, makeInput(), 0.3);
    const dealt = (sim.pops ?? []).filter((n) => n.kind === 'dealt');
    expect(dealt.length).toBeGreaterThan(0);
    expect(dealt.reduce((a, n) => a + n.amount, 0)).toBeCloseTo(before - foe.hp, -1);
    expect(Math.hypot(dealt[0].x - foe.x, dealt[0].z - foe.z)).toBeLessThan(3);
    // Struck by it in turn.
    sim.pops = [];
    Object.assign(foe, { x: sim.player.x, z: sim.player.z - 1.5, state: 'move', timer: 0, target: 'player', retarget: 5 });
    sim.player.safe = 0;
    run(sim, makeInput(), 2);
    const taken = (sim.pops ?? []).filter((n) => n.kind === 'taken');
    expect(taken.length).toBeGreaterThan(0);
    expect(taken[0].amount).toBeGreaterThan(0);
  });
});
