/* A great move, asked for in the thick of it: it goes off when it's pressed, or as soon as it's ready if that's all but now. */
import { describe, expect, it } from '@jest/globals';
import { battleStats, newGame } from '../../engine/game';
import type { Loadout } from '../../engine/types';
import { type Btn, buttonAt, layoutButtons } from '../../ui/buttons';
import { makeInput } from '../input';
import { makeBattleSim, step } from '../sim';

const stats = battleStats(newGame(1, 'Aria', 'fire').hero);
const loadout: Loadout = { staff: 'titanfists', outfit: 'wizard', spells: ['whiteout', 'frostnova', 'spark'] };
function fight() {
  const sim = makeBattleSim('border', 5, stats);
  sim.units = sim.units.filter((u) => u.team === 1).slice(0, 3);
  sim.arena.obstacles.length = 0;
  sim.units.forEach((u, i) => Object.assign(u, { x: sim.player.x + i * 1.2 - 1.2, z: sim.player.z - 3, state: 'windup', timer: 999, hp: 1e7, maxHp: 1e7 }));
  sim.player.travel = null;
  sim.player.mana = 999;
  return { sim, input: makeInput() };
}

describe('pressing a great move', () => {
  it.each(['special', 'spell'] as const)('%s: in the middle of swinging, it goes off at once', (what) => {
    const { sim, input } = fight();
    input.cast = true;
    for (let i = 0; i < 70; i++) step(sim, input, stats, loadout, 1 / 60);
    sim.player.surge = 1;
    if (what === 'special') input.special = true;
    else input.spells[0] = true;
    step(sim, input, stats, { ...loadout }, 1 / 60);
    expect(sim.cut).toBeTruthy();
  });

  it.each(['special', 'spell'] as const)('%s: a moment too soon is kept till it’s ready; long before, it isn’t', (what) => {
    for (const [wait, goes] of [[0.4, true], [1.5, false]] as const) {
      const { sim, input } = fight();
      sim.player.surge = 0;
      if (what === 'special') input.special = true;
      else {
        sim.player.spellCd[0] = wait;
        input.spells[0] = true;
      }
      for (let t = 0; t < wait + 0.1 && !sim.cut; t += 1 / 60) {
        if (what === 'special' && t >= wait) sim.player.surge = 1;
        step(sim, input, stats, loadout, 1 / 60);
      }
      expect(!!sim.cut).toBe(goes);
    }
  });

  it('a thumb that lands a little off still has the nearest of them, and one well away has none', () => {
    for (const layout of ['standard', 'ring'] as const) {
      const all = layoutButtons(layout, 852, 393, { left: 47, right: 47, bottom: 21 });
      const of = (id: Btn['id']) => all.find((b) => b.id === id)!;
      for (const b of all) expect(buttonAt(all, b.x, b.y)).toBe(b);
      const s = of('special');
      expect(buttonAt(all, s.x, s.y - s.r - 12)).toBe(s);
      expect(buttonAt(all, 300, 60)).toBe(null);
    }
  });
});
