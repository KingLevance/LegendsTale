/* Commonwood: thrown from one of them to the next, home to the hand every time, and all it touches tied together. */
import { describe, expect, it } from '@jest/globals';
import { STAFFS } from '../../engine/content';
import { battleStats } from '../../engine/game';
import { questFor, QUESTS } from '../../engine/quests';
import type { Loadout, StaffId } from '../../engine/types';
import { makeInput } from '../input';
import { LEFT, MR } from '../manyroots';
import { shareOut, type Tie, TIE_LONG, TIE_SHARE, TIES_MOST, tieUp } from '../rootties';
import { makeBattleSim, type Sim, startAct, step, type Unit } from '../sim';

const using = (staff: StaffId): Loadout => ({ staff, outfit: 'wizard', spells: ['firebolt'] });
const stats = battleStats({ level: 1, loadout: using('commonwood') });
/** So many foes in front of you, who don't fight back. */
function field(at: [number, number][], hp = 5000) {
  const sim = makeBattleSim('border', 5, stats);
  const foes = sim.units.filter((u) => u.team === 1 && u.def.kind === 'soldier').slice(0, at.length);
  sim.units = foes;
  sim.arena.obstacles.length = 0;
  foes.forEach((f, i) => {
    Object.assign(f, { x: sim.player.x + at[i][0], z: sim.player.z - at[i][1], state: 'windup', timer: 999, hp, maxHp: 5000 });
    f.y = sim.arena.heightAt(f.x, f.z);
  });
  return { sim, foes };
}
const run = (sim: Sim, seconds: number, cast = false, each?: () => void) => {
  const input = makeInput();
  input.cast = cast;
  for (let i = 0; i < Math.round(seconds * 30); i++) {
    step(sim, input, stats, using('commonwood'), 1 / 30);
    each?.();
  }
};
const strike = (sim: Sim, id: string, pow = 60) => startAct(sim, id, 'earth', { pow, yaw: Math.PI, x: sim.player.x, z: sim.player.z - 5, y: sim.player.y, rad: 1 });

describe('Commonwood', () => {
  it('goes from one to the next and home, and ties whom it touches', () => {
    const { sim, foes } = field([[0, 4], [2, 6], [-1, 8]]);
    let away = 0;
    strike(sim, 'arm.ring0');
    run(sim, 0.8, false, () => (away = Math.max(away, sim.player.disc?.near ?? 0)));
    expect(away).toBe(1);
    expect(sim.player.disc ?? null).toBeNull();
    for (const f of foes) expect(f.hp).toBeLessThan(5000);
    expect(sim.ties).toHaveLength(2);
  });

  it.each(['arm.ring0', 'arm.ring1', 'arm.ring2', 'heavy.ring', 'air.ring', 'dash.ring'])('%s comes home, with nobody there or with them all running', (id) => {
    for (const at of [[], [[0, 5], [1, 6]]] as [number, number][][]) {
      const { sim } = field(at);
      strike(sim, id);
      run(sim, 1.8, false, () => {
        for (const u of sim.units) u.x += 0.4;
        sim.player.z += 0.3;
      });
      expect(sim.player.disc ?? null).toBeNull();
    }
  });

  it('is in the hand to be thrown again however often you strike, and there’s only ever one', () => {
    const { sim } = field([[0, 5], [2, 7]]);
    let gone = 0;
    let longest = 0;
    let throws = 0;
    let was = sim.player.thrown;
    run(sim, 6, true, () => {
      gone = sim.player.disc ? gone + 1 / 30 : 0;
      longest = Math.max(longest, gone);
      if (sim.player.thrown !== was) throws++;
      was = sim.player.thrown;
    });
    expect(longest).toBeLessThan(1.3);
    expect(throws).toBeGreaterThan(5);
  });

  it('what hurts one hurts whoever’s tied to them too, in part, and goes no farther', () => {
    const { foes } = field([[0, 5], [2, 5], [4, 5]]);
    const ties: Tie[] = [];
    tieUp(ties, foes[0], foes[1]);
    tieUp(ties, foes[1], foes[2]);
    const lost = [0, 0, 0];
    const hurt = (u: Unit, n: number) => {
      lost[foes.indexOf(u)] += n;
      shareOut(ties, u, n, hurt);
    };
    hurt(foes[0], 100);
    expect(lost).toEqual([100, 100 * TIE_SHARE, 0]);
  });

  it('drags one along when the other’s thrown', () => {
    const { sim, foes } = field([[0, 5], [1, 5]]);
    strike(sim, 'arm.ring0');
    run(sim, 0.8);
    expect(sim.ties).toHaveLength(1);
    foes[1].x += 12;
    run(sim, 1);
    expect(Math.hypot(foes[0].x - foes[1].x, foes[0].z - foes[1].z)).toBeLessThan(TIE_LONG + 0.5);
  });

  it('lets go when one of them dies, and in the end anyway; and there are never too many', () => {
    const { sim, foes } = field([[0, 4], [2, 5], [-2, 5], [0, 6], [1, 7], [-1, 7], [2, 8], [-2, 8]]);
    for (const id of ['heavy.ring', 'air.ring', 'dash.ring', 'arm.ring2']) {
      strike(sim, id);
      run(sim, 1.2, false, () => expect(sim.ties?.length ?? 0).toBeLessThanOrEqual(TIES_MOST));
    }
    expect(sim.ties!.length).toBeGreaterThan(0);
    foes[0].hp = 0;
    foes[0].state = 'dead';
    run(sim, 0.1);
    expect(sim.ties!.some((q) => q.a === foes[0] || q.b === foes[0])).toBe(false);
    run(sim, 6);
    expect(sim.ties).toHaveLength(0);
  });

  it('grows the whole tree: they’re all tied, nobody falls before it does, and something’s left growing', () => {
    const { sim, foes } = field([[0, 8], [2, 9], [-2, 10], [4, 8]], 1);
    sim.player.surge = 1;
    const input = makeInput();
    input.special = true;
    step(sim, input, stats, using('commonwood'), 1 / 30);
    expect(sim.cut?.id).toBe('manyroots');
    const tied = new Set<Unit>();
    let [felled, away, home] = [Infinity, 0, true];
    const idle = makeInput();
    while (sim.cut) {
      const t = sim.cut.t;
      step(sim, idle, stats, using('commonwood'), 1 / 30);
      for (const q of sim.ties ?? []) tied.add(q.a).add(q.b);
      if (foes.some((f) => f.state === 'dead')) felled = Math.min(felled, t);
      if (sim.player.disc) away++;
      home = !sim.player.disc;
    }
    expect(tied.size).toBe(foes.length);
    expect(felled).toBeGreaterThan(MR.land - 0.1);
    expect(foes.every((f) => f.state === 'dead')).toBe(true);
    expect(away).toBeGreaterThan(200); // (it's out of the hand for most of it)
    expect(home).toBe(true);
    expect(sim.acts!.some((a) => a.id.startsWith('manyroots.after'))).toBe(true);
    run(sim, LEFT + 0.5);
    expect(sim.acts!.some((a) => a.id.startsWith('manyroots.after'))).toBe(false);
  });

  it('is Wren’s to tell you of, and nobody sells it', () => {
    expect(questFor('commonwood')).toMatchObject({ id: 'league', from: 'wind', after: 'wind' });
    expect(STAFFS.commonwood).toMatchObject({ from: 'quest', price: 0, kind: 'ring', element: 'earth' });
  });
});

describe('A Piece Each', () => {
  it('has the stump of the tree at Elderhay, solid, and Ashdown close by it but not in it', () => {
    const sim = makeBattleSim('elderhay', 3, stats);
    const { stump, hunt } = sim.battle!;
    expect(sim.arena.obstacles).toContain(stump);
    const d = Math.hypot(hunt!.lair.x - stump!.x, hunt!.lair.z - stump!.z);
    expect(d).toBeGreaterThan(stump!.r + 6);
    expect(d).toBeLessThan(30);
    expect(makeBattleSim('nightwatch', 3, stats).battle!.stump).toBeUndefined();
  });
  it('gets a piece from every town before Orla puts it together', () => {
    const { steps } = QUESTS.league;
    const last = steps.findIndex((s) => s.kind === 'talk' && /four pieces/.test(s.goal));
    expect(steps.slice(0, last).filter((s) => s.kind !== 'talk').map((s) => 'contract' in s && s.contract)).toEqual(['bog', 'nightwatch', 'elderhay']);
  });
});
