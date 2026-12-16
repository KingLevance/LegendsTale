import { describe, expect, it } from '@jest/globals';
import { battleStats, newGame } from '../../engine/game';
import type { Loadout } from '../../engine/types';
import type { Obstacle } from '../arena';
import { makeInput } from '../input';
import { aimTarget, lockedUnit, makeBattleSim, makeHubSim, setLock, Sim, SimEvent, step } from '../sim';

const hero = newGame(1, 'Aria', 'fire').hero;
const stats = battleStats(hero);
const loadout: Loadout = { staff: 'wand', robe: 'traveler', spells: ['firebolt', 'frostnova', 'spark'] };
const run = (sim: Sim, input = makeInput(), seconds = 1, s = stats) => {
  const events: SimEvent[] = [];
  for (let i = 0; i < seconds * 30; i++) events.push(...step(sim, input, s, loadout, 1 / 30));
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
    expect(a.units.filter((u) => u.team === 0).length).toBe(8);
    expect(a.units.filter((u) => u.team === 1).length).toBe(8);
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
    expect(sim.battle!.tickets[1]).toBe(54);
  });

  it('spells cost mana, go on cooldown and do their thing', () => {
    const { sim, foe } = duel();
    const input = makeInput();
    input.spells[0] = true; // firebolt
    run(sim, input, 0.5);
    expect(sim.player.mana).toBeLessThan(stats.maxMana);
    expect(sim.player.spellCd[0]).toBeGreaterThan(0);
    expect(foe.hp).toBeLessThan(foe.maxHp);
    expect(foe.burn).toBeGreaterThan(0);
    // Frost Nova reaches only what's close, and slows it.
    const hp = foe.hp;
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
    Object.assign(foe, { z: sim.player.z - 25, state: 'move', target: null, retarget: 99, hp: 1e6, maxHp: 1e6 });
    // March it sideways across the view for a moment so it has a velocity, then fire.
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
    step(sim, input, stats, loadout, 1 / 30);
    expect(sim.player.z).toBeLessThan(z0 - 7);
    expect(sim.player.safe).toBeGreaterThan(0);
  });

  it('a fallen mage costs reinforcements and comes back', () => {
    const { sim, foe } = duel();
    Object.assign(foe, { x: sim.player.x + 1, z: sim.player.z, state: 'windup', timer: 0.05, target: 'player', damage: 9999, retarget: 99 });
    run(sim, makeInput(), 0.2);
    expect(sim.player.down).toBeGreaterThan(0);
    expect(sim.battle!.tickets[0]).toBe(53);
    foe.state = 'dead';
    foe.timer = 99;
    run(sim, makeInput(), 6);
    expect(sim.player.down).toBe(0);
    expect(sim.player.hp).toBe(stats.maxHp);
  });

  it('a front is won when the enemy runs out of reinforcements', () => {
    const { sim } = duel();
    sim.battle!.tickets[1] = 0;
    const events = run(sim, makeInput(), 0.1);
    expect(events).toContainEqual({ type: 'finished', result: { contract: 'border', victory: true, kills: 0, loot: 0 } });
    expect(events.filter((e) => e.type === 'finished').length).toBe(1); // reported once
  });

  it('armies fight it out on their own and someone wins', () => {
    const sim = makeBattleSim('border', 3, stats);
    sim.player.x = 38; // stand aside
    sim.player.z = 70;
    let result: SimEvent | undefined;
    for (let i = 0; i < 900 && !result; i++) result = run(sim, makeInput(), 1).find((e) => e.type === 'finished');
    expect(result).toBeDefined();
    expect(sim.battle!.tickets[0] + sim.battle!.tickets[1]).toBeLessThan(110);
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
    for (const u of sim.units) Object.assign(u, { x: sim.player.x + 1, z: sim.player.z, damage: 9999 });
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
    for (let i = 0; i < 90; i++) {
      step(sim, makeInput(), stats, loadout, 1 / 30);
      for (const m of sim.projectiles) if (m.team === 1 && !shots.includes(m.id)) shots.push(m.id);
    }
    // It moved out from behind the wall before shooting.
    expect(Math.abs(archer.x - sim.player.x)).toBeGreaterThan(1.5);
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
