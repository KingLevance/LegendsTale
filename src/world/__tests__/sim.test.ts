import { describe, expect, it } from '@jest/globals';
import { heroStats } from '../../engine/game';
import { makeInput } from '../input';
import { makeSim, step, SimEvent } from '../sim';
import { CAMP, makeTerrain } from '../terrain';

const stats = heroStats({ classId: 'warrior', level: 1 });

describe('world simulation', () => {
  it('is the same world for the same seed', () => {
    const a = makeSim(makeTerrain(42));
    const b = makeSim(makeTerrain(42));
    expect(a.enemies.map((e) => [e.def.id, e.x, e.z])).toEqual(b.enemies.map((e) => [e.def.id, e.x, e.z]));
    expect(a.enemies.length).toBeGreaterThan(10);
    expect(a.enemies.every((e) => Math.hypot(e.x - CAMP.x, e.z - CAMP.z) > CAMP.radius)).toBe(true);
  });

  it('moves the hero forward, away from the camera', () => {
    const sim = makeSim(makeTerrain(1), 0);
    const input = makeInput(); // camYaw 0: the camera sits on +z looking towards -z
    input.moveY = 1;
    const z0 = sim.player.z;
    for (let i = 0; i < 30; i++) step(sim, input, stats, 1 / 30);
    expect(sim.player.z).toBeLessThan(z0 - 3);
  });

  it('kills a creature in front of the hero and reports it', () => {
    const sim = makeSim(makeTerrain(1), 1);
    const e = sim.enemies[0];
    const p = sim.player;
    Object.assign(e, { x: p.x + Math.sin(p.yaw) * 1.5, z: p.z + Math.cos(p.yaw) * 1.5, hp: 1, state: 'recover', timer: 5 });
    const input = makeInput();
    input.attack = true;
    const events: SimEvent[] = [];
    for (let i = 0; i < 30; i++) events.push(...step(sim, input, stats, 1 / 30));
    expect(events).toContainEqual({ type: 'killed', enemy: e.def.id });
    expect(e.state).toBe('dead');
  });

  it('a creature that winds up next to you lands its blow unless you dash', () => {
    const run = (dash: boolean) => {
      const sim = makeSim(makeTerrain(1), 1);
      const e = sim.enemies[0];
      sim.player.x = 40;
      sim.player.z = 40;
      Object.assign(e, { x: 41, z: 40, state: 'windup', timer: 0.1 });
      const input = makeInput();
      input.dash = dash;
      input.moveX = dash ? -1 : 0;
      const events: SimEvent[] = [];
      for (let i = 0; i < 6; i++) events.push(...step(sim, input, stats, 1 / 30));
      return events.some((ev) => ev.type === 'hurt');
    };
    expect(run(false)).toBe(true);
    expect(run(true)).toBe(false);
  });
});
