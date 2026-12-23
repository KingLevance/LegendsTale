/* What an outfit does in a fight, beyond the plain numbers: drinking back harm done, and biting whoever hits you. */
import { describe, expect, it } from '@jest/globals';
import { battleStats } from '../../engine/game';
import type { Loadout, OutfitId } from '../../engine/types';
import { makeInput } from '../input';
import { makeBattleSim, step } from '../sim';

const wearing = (outfit: OutfitId): Loadout => ({ staff: 'wand', outfit, spells: ['firebolt'] });

/** One soldier beside a mage who either stands there and takes it, or casts at them and can't be hit. */
function bout(outfit: OutfitId, casting: boolean) {
  const loadout = wearing(outfit);
  const stats = battleStats({ level: 5, loadout });
  const sim = makeBattleSim('border', 5, stats);
  const foe = sim.units.find((u) => u.team === 1 && u.def.kind === 'soldier')!;
  sim.units = [foe];
  sim.arena.obstacles.length = 0;
  const p = sim.player;
  // (Far enough off to be cast at, or close enough to swing.)
  Object.assign(foe, { x: p.x, z: p.z - (casting ? 6 : 1.6), hp: 1e5, maxHp: 1e5 });
  foe.y = sim.arena.heightAt(foe.x, foe.z);
  if (!casting) p.travel = null;
  p.safe = casting ? 999 : 0;
  p.hp = casting ? 50 : stats.maxHp;
  const input = makeInput();
  for (let i = 0; i < 240; i++) {
    if (casting) {
      Object.assign(foe, { state: 'windup', timer: 999 });
      p.mana = 999;
      if (i % 50 === 0) input.spells[0] = true;
    } else p.hp = stats.maxHp;
    step(sim, input, stats, loadout, 1 / 30);
  }
  return { gained: p.hp - 50, hurt: 1e5 - foe.hp };
}

describe('outfits in a fight', () => {
  it('drinks back a share of the harm done, if it’s that sort of coat', () => {
    const plain = bout('wizard', true);
    const coat = bout('vampire', true);
    expect(plain.hurt).toBeGreaterThan(50);
    expect(coat.gained - plain.gained).toBeGreaterThan(1);
    expect(coat.gained - plain.gained).toBeLessThan(coat.hurt * 0.05);
  });

  it('bites whoever hits you at close quarters', () => {
    expect(bout('wizard', false).hurt).toBe(0);
    expect(bout('thornling', false).hurt).toBeGreaterThan(1);
  });
});
