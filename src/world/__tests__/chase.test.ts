import { describe, expect, it } from '@jest/globals';
import { battleStats, newGame } from '../../engine/game';
import { CAUSE, HOLLIN, HUNTED, rivalFor, type Said } from '../../engine/story';
import type { Hero } from '../../engine/types';
import { chaseWay, inSmoke } from '../chase';
import { seesInto } from '../spots';
import { makeInput, type Input } from '../input';
import { moodOf } from '../runtime';
import { deploy, makeBattleSim, step, type Sim } from '../sim';
import { readOn } from './readOn';

/* Away from Perrin at Hollin, on foot (see chase.ts). */
const hero: Hero = { ...newGame(3, 'Aria', 'fire').hero, licensed: true, level: 14, story: { clues: [], met: 6, beaten: 3, revealed: true, choice: 'uphold', invited: true, heard: true, warned: 1 } as unknown as Hero['story'] };
const words = (list: Said[]) => list.map((l) => (typeof l === 'string' ? l : l[1]));
const far = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

function play(seed: number, run: (sim: Sim, input: Input, t: number) => void, until = 420) {
  const stats = battleStats(hero);
  const sim = makeBattleSim(CAUSE.uphold, seed, stats, rivalFor(hero, CAUSE.uphold, seed));
  deploy(sim, stats, hero.loadout);
  const said: string[] = [];
  let result: { victory: boolean } | undefined;
  let hunted = 0;
  let winged = false;
  let aloft = false;
  let cast = 0;
  for (let t = 0; t < until && !result; t += 1 / 30) {
    const input = makeInput();
    const s = sim.battle!.cause!;
    const p = sim.player;
    readOn(sim);
    p.hp = stats.maxHp;
    // (Up on the wind when he comes, if you like: it won't carry you.)
    if (s.hush && !p.travel && !winged) {
      winged = true;
      p.winged = 40;
    }
    if (s.hush && winged) aloft ||= !!p.wings?.open;
    // (Walked to each house; and trying every button there is, once he's about.)
    const next = s.houses.find((h) => !h.lost);
    if (s.stage === 'raid' && next && !p.travel && p.onGround && t % 3 < 1.6) Object.assign(p, { x: next.o.x + next.o.r + 1.5, z: next.o.z });
    if (s.hush) {
      input.cast = input.heavy = input.special = input.blink = true;
      input.spells[0] = true;
      cast = Math.max(cast, p.casting, p.dash ? 1 : 0);
    }
    if (s.stage === 'hunt') {
      hunted += 1 / 30;
      run(sim, input, t);
    }
    for (const e of step(sim, input, stats, hero.loadout, 1 / 30)) if (e.type === 'finished') result = e.result as never;
    const { line } = sim.battle!.rival!;
    if (line && said[said.length - 1] !== line) said.push(line);
  }
  expect(aloft).toBe(false);
  return { sim, said, result, hunted, cast, s: sim.battle!.cause! };
}
const walk = (sim: Sim, input: Input, at: { x: number; z: number }) => {
  input.camYaw = Math.atan2(-(at.x - sim.player.x), -(at.z - sim.player.z));
  input.moveY = 1;
};
/** Waits in the smoke till he's looking the other way, and runs for the next of it. */
const careful = (sim: Sim, input: Input) => {
  const c = sim.battle!.cause!.chase!;
  const u = sim.battle!.rival!.rook!;
  const p = sim.player;
  const way = chaseWay(c);
  if (!way) return;
  const bank = c.banks[c.safe];
  const mid = { x: (p.x + way.at.x) / 2, z: (p.z + way.at.z) / 2 };
  if (inSmoke(c, p) >= 0) {
    if (c.stood < 0.3 || c.tell !== null || seesInto(u, u.yaw, mid, 0.75, 24)) return far(p, bank) > 1 ? walk(sim, input, bank) : undefined;
  }
  walk(sim, input, way.at);
};

describe('getting away from Perrin', () => {
  it.each([1, 2, 3, 5, 8, 13])('can be done by going from smoke to smoke, with no magic (seed %i)', (seed) => {
    const { said, result, s, cast, hunted } = play(seed, careful);
    if (process.env.BOT_REPORT) console.log(seed, s.stage, s.chase?.safe, s.chase?.again, hunted.toFixed(1));
    expect(result).toMatchObject({ victory: true, rival: 'met' });
    expect(s.chase!.again).toBeLessThan(5);
    expect(hunted).toBeGreaterThan(12);
    expect(hunted).toBeLessThan(110);
    expect(cast).toBe(0);
    for (const line of [...words(HOLLIN.uphold.end), ...words(HUNTED.held), ...words(HOLLIN.uphold.after)]) expect(said).toContain(line);
  });

  it('can’t be done by standing about in the open; and it’s the last of the smoke you’re put back in', () => {
    let dark = false;
    let back = 99;
    let was = 0;
    const { s, said } = play(4, (sim) => {
      const c = sim.battle!.cause!.chase!;
      dark ||= c.dark;
      expect(moodOf(sim.battle)).toBe('sneak');
      if (c.again > was) {
        if (c.stage === 'hunt') {
          was = c.again;
          back = Math.min(back, far(sim.player, c.banks[c.safe]));
        }
        return;
      }
      if (c.stage === 'hunt' && c.again < 2) Object.assign(sim.player, { x: (c.banks[0].x + c.banks[1].x) / 2, z: (c.banks[0].z + c.banks[1].z) / 2 });
    }, 200);
    expect(dark).toBe(true);
    expect(s.chase!.again).toBeGreaterThan(1);
    expect(back).toBeLessThan(4);
    expect(said).toContain(words(HUNTED.caught[0])[0]);
  });

  it('is harder than just running for it', () => {
    let caught = 0;
    for (const seed of [1, 2, 3, 4]) {
      const { s } = play(seed, (sim, input) => {
        const way = chaseWay(sim.battle!.cause!.chase!);
        if (way) walk(sim, input, way.at);
      });
      caught += s.chase!.again;
    }
    if (process.env.BOT_REPORT) console.log('running', caught, 'of 4 runs');
    expect(caught).toBeGreaterThan(3);
  });
});
