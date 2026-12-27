import { describe, expect, it } from '@jest/globals';
import { HUSH, riseAt, VOICED, VOICES_OF, voicesOf } from '../../audio/voices';
import { SPELLS, STAFFS } from '../../engine/content';
import { battleStats, newGame } from '../../engine/game';
import type { SpellId, StaffId } from '../../engine/types';
import { cutDef } from '../cutaway';
import { makeInput } from '../input';
import { makeBattleSim, specialFor, step } from '../sim';

// (Node's own, which the app's types know nothing of.)
declare const require: (id: string) => { existsSync: (path: string) => boolean };
const { existsSync } = require('fs');
const stats = battleStats(newGame(1, 'Aria', 'fire').hero);

/** When a move's blow lands, by its script's own clock. */
function blowOf(staff: StaffId, spell?: SpellId, n = 4, boss = false) {
  const sim = makeBattleSim('border', 5, stats);
  const foes = sim.units.filter((u) => u.team === 1).slice(0, n);
  sim.units = foes;
  sim.arena.obstacles.length = 0;
  foes.forEach((u, i) => {
    Object.assign(u, { x: sim.player.x + (i - 2) * 1.5, z: sim.player.z - 9 - (i % 2), state: 'windup', timer: 999, hp: 1e6, maxHp: 1e6 });
    u.y = sim.arena.heightAt(u.x, u.z);
  });
  if (boss) foes[1].def = { ...foes[1].def, kind: 'boss', scale: 2.4 };
  sim.player.surge = 1;
  sim.player.mana = 999;
  const l = { staff, outfit: 'wizard' as const, spells: [spell ?? 'firebolt', 'frostnova', 'spark'] as SpellId[] };
  for (let f = 0; f < 30 * 40; f++) {
    const input = makeInput();
    if (f < 3 && spell) input.spells[0] = true;
    else if (f < 3) input.special = true;
    step(sim, input, stats, l, 1 / 30);
    if (sim.cut?.total) return { id: sim.cut.voice ?? sim.cut.id, t: sim.cut.t };
  }
  throw new Error(`${spell ?? staff}: nothing landed`);
}

describe('the great moves, heard', () => {
  const specials = Object.values(STAFFS).filter((s, i, all) => all.findIndex((o) => specialFor({ staff: o.id, outfit: 'wizard', spells: [] }) === specialFor({ staff: s.id, outfit: 'wizard', spells: [] })) === i);

  it('every weapon’s special and every great spell has sounds of its own, and the files are there', () => {
    for (const s of specials) expect(voicesOf([specialFor({ staff: s.id, outfit: 'wizard', spells: [] })])).toHaveLength(1);
    for (const s of Object.values(SPELLS)) if (cutDef(s.id) && !s.archived) expect(voicesOf([s.id])).toEqual(VOICES_OF[s.id] ?? [s.id]);
    for (const id of Object.keys(VOICED)) for (const part of ['rise', 'hit']) expect(existsSync(`assets/audio/voices/${part}_${id.replace('.', '_')}.m4a`)).toBe(true);
  });

  it('there’s time for the whole of the rise', () => {
    for (const [id, v] of Object.entries(VOICED)) expect(riseAt(id) + v.rise + HUSH).toBeCloseTo(v.blow, 5);
  });

  it.each(specials.map((s) => s.id))('%s: the blow’s heard as it lands', (staff) => {
    const { id, t } = blowOf(staff);
    expect(Math.abs(VOICED[id].blow - t)).toBeLessThan(0.1);
  });

  it.each(Object.values(SPELLS).filter((s) => cutDef(s.id) && !s.archived && !VOICES_OF[s.id]).map((s) => s.id))('%s: the blow’s heard as it lands', (spell) => {
    const { id, t } = blowOf('wand', spell);
    expect(id).toBe(spell);
    expect(Math.abs(VOICED[id].blow - t)).toBeLessThan(0.1);
  });

  it.each([[2, 'snowman'], [4, 'snowwolf'], [7, 'yeti'], [14, 'mammoth']])('Whiteout with %i in the snow: heard as the %s lands', (n, kind) => {
    const { id, t } = blowOf('wand', 'whiteout', n);
    expect(id).toBe(`whiteout.${kind}`);
    expect(Math.abs(VOICED[id].blow - t)).toBeLessThan(0.1);
  });

  it('and with a boss in it, as Krampus’s last blow does', () => {
    const { id, t } = blowOf('wand', 'whiteout', 4, true);
    expect(id).toBe('whiteout.krampus');
    expect(Math.abs(VOICED[id].blow - t)).toBeLessThan(0.1);
  });
});
