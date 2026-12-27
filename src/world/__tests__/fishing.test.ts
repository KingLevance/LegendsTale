/* The Sky Dock: you can walk out to the end of it and never off it, and a cast goes the way it should. */
import { describe, expect, it } from '@jest/globals';
import { battleStats, newGame } from '../../engine/game';
import { rng } from '../../engine/rng';
import { BITE, castFrom, DOCK, DOCK_THINGS, dockAt, dockWhere, type Fish, ontoDock, onPlanks, press, pressing, REED_AT, SPOT, stepFish } from '../fishing';
import { makeInput } from '../input';
import { makeHubSim, type Sim, type SimEvent, step } from '../sim';

const { hero } = newGame(1, 'Aria', 'fire');
const stats = battleStats(hero);
const VIEW = hero.loadout;
const hub = () => makeHubSim(stats);
const put = (sim: Sim, along: number, side = 0) => {
  const [x, z] = dockAt(along, side);
  Object.assign(sim.player, { x, z, y: sim.arena.heightAt(x, z), vx: 0, vz: 0, vy: 0, onGround: true });
};
/** Run so many seconds, with this done to the input each step. */
const run = (sim: Sim, seconds: number, each?: (i: ReturnType<typeof makeInput>, n: number) => void) => {
  const input = makeInput();
  const events: SimEvent[] = [];
  for (let n = 0; n < seconds * 60; n++) {
    each?.(input, n);
    events.push(...step(sim, input, stats, VIEW, 1 / 60));
  }
  return events;
};

describe('the Sky Dock', () => {
  it('is walked to from the plaza, along the path and the planks to the end', () => {
    const sim = hub();
    put(sim, -3);
    const [ex, ez] = dockAt(SPOT.along - 1, SPOT.side);
    run(sim, 14, (i) => {
      const p = sim.player;
      // (Straight out from the plaza: stick forward, the camera behind.)
      i.camYaw = Math.atan2(-(ex - p.x), -(ez - p.z));
      i.moveY = Math.hypot(ex - p.x, ez - p.z) > 0.6 ? 1 : 0;
    });
    expect(Math.hypot(sim.player.x - ex, sim.player.z - ez)).toBeLessThan(1);
    expect(sim.player.y).toBeCloseTo(DOCK.y, 0);
  });

  it('can’t be walked, run, dashed or jumped off, whichever way you go', () => {
    for (let a = 0; a < 12; a++) {
      const sim = hub();
      put(sim, 51, 0);
      run(sim, 4, (i, n) => {
        i.camYaw = (a / 12) * Math.PI * 2;
        i.moveY = 1;
        i.blink = n % 50 === 20;
        i.jump = i.jumpHeld = n % 70 === 40;
      });
      const { along } = dockWhere(sim.player.x, sim.player.z);
      // (Off one side of it there's only back the way you came.)
      const at = { x: 0, z: 0 };
      if (along > DOCK.from + 2) expect(ontoDock(sim.player.x, sim.player.z, at)).toBeLessThan(0.3);
      expect(sim.player.y).toBeGreaterThan(1.8);
    }
  });

  it('has room to stand where you fish, clear of what’s on it, and all of that’s on the planks', () => {
    for (const [along, side] of [[SPOT.along, SPOT.side], [REED_AT.along, REED_AT.side], ...DOCK_THINGS.map(([a, s]) => [a, s])]) expect(onPlanks(...dockAt(along, side))).toBe(true);
    for (const [along, side, r] of DOCK_THINGS) expect(Math.hypot(along - SPOT.along, side - SPOT.side)).toBeGreaterThan(r + 1.5);
  });

  it('has Reed on it, and somewhere to fish that’s only there with a rod', () => {
    const sim = hub();
    const reed = sim.arena.stations.find((s) => s.id === 'reed')!;
    const [x, z] = reed.stand!;
    expect(onPlanks(x, z)).toBe(true);
    put(sim, SPOT.along, SPOT.side + 1);
    run(sim, 0.1);
    expect(sim.near?.id).not.toBe('fish');
    sim.tackle = { rod: 'spare', lure: 1 };
    run(sim, 0.1);
    expect(sim.near?.id).toBe('fish');
  });
});

describe('a cast', () => {
  const upTo = (f: Fish, stage: Fish['stage'], random = rng(3)) => {
    for (let n = 0; n < 60 * 60 && f.stage !== stage; n++) stepFish(f, 1 / 60, 1, random);
    expect(f.stage).toBe(stage);
    return f;
  };
  const out = () => castFrom(...dockAt(SPOT.along, SPOT.side), 0, rng(5));

  it('lands on the clouds and never on the dock, wherever you stand and whichever way you face', () => {
    const random = rng(8);
    for (let n = 0; n < 300; n++) {
      const f = castFrom(...dockAt(50 + random() * 5.5, (random() - 0.5) * 11), random() * 7, random);
      expect(onPlanks(f.x, f.z)).toBe(false);
      expect(dockWhere(f.x, f.z).along).toBeGreaterThan(DOCK.to + 4);
      upTo(f, 'wake', random);
      for (let k = 0; k < 200 && f.stage === 'wake'; k++) {
        expect(onPlanks(f.wx, f.wz)).toBe(false);
        stepFish(f, 1 / 60, 1, random);
      }
      // (It's got to the float when the float goes under.)
      expect(Math.hypot(f.wx - f.x, f.wz - f.z)).toBeLessThan(0.3);
    }
  });

  it('comes up if you pull while the float’s under, and the button says so', () => {
    const f = upTo(out(), 'bite');
    expect(pressing(f)).toBe('pull');
    stepFish(f, BITE * 0.9, 1, rng(1));
    expect([press(f), f.stage]).toEqual(['hook', 'pull']);
  });

  it('is gone if you pull too soon, or too late, and then you can cast again', () => {
    const early = upTo(out(), 'wake');
    expect([press(early), early.stage, early.why]).toEqual(['early', 'miss', 'early']);
    const late = upTo(out(), 'miss');
    expect(late.why).toBe('late');
    stepFish(late, 0.5, 1, rng(1));
    expect([pressing(late), press(late)]).toEqual(['cast', 'cast']);
  });

  it('is reeled in by pressing while nothing’s about', () => expect(press(upTo(out(), 'wait'))).toBe('in'));

  it('comes sooner with more lure', () => {
    const wait = (lure: number) => {
      const random = rng(2);
      let all = 0;
      for (let n = 0; n < 200; n++) {
        const f = out();
        stepFish(f, 1, lure, random);
        all += f.dur;
      }
      return all / 200;
    };
    expect(wait(6)).toBeLessThan(wait(3));
    expect(wait(3)).toBeLessThan(wait(1));
  });
});

describe('fishing off the end of it', () => {
  const there = () => {
    const sim = hub();
    sim.tackle = { rod: 'spare', lure: 1 };
    put(sim, SPOT.along, SPOT.side);
    run(sim, 0.2);
    return sim;
  };
  it('goes round and round on the one button', () => {
    const sim = there();
    let hooked = 0;
    // (Every way there is of pressing it.)
    for (const key of ['interact', 'cast', 'heavy'] as const) {
      const was = sim.casts ?? 0;
      const ev = run(sim, 45, (i, n) => {
        const does = pressing(sim.fish ?? null);
        i[key] = n % 4 === 0 && ((does === 'cast' && (sim.casts ?? 0) === was) || does === 'pull');
      });
      hooked += ev.filter((e) => e.type === 'hooked').length;
      run(sim, 3);
    }
    expect(hooked).toBe(3);
  });
  it('doesn’t cast twice for one long press, or shoot anything', () => {
    const sim = there();
    run(sim, 3, (i) => {
      i.cast = true;
      i.spells = [true, true, true];
      i.special = true;
    });
    expect([sim.fish?.stage, sim.fish?.n, sim.projectiles.length]).toEqual(['wait', 1, 0]);
  });
  it('comes in when you walk off, and says nothing of it', () => {
    const sim = there();
    run(sim, 2, (i, n) => (i.interact = n === 0));
    expect(sim.fish?.stage).toBe('wait');
    const ev = run(sim, 1, (i) => (i.moveY = -1));
    expect([sim.fish, ev.filter((e) => e.type === 'hooked').length]).toEqual([null, 0]);
  });
});
