/* You and Perrin, in on one move together (see together.ts and backtoback.ts): when you're asked, what it costs, what it does, and that the
   two of you are left on your feet. */
import { describe, expect, it } from '@jest/globals';
import { VOICED } from '../../audio/voices';
import { SPELLS, STAFFS } from '../../engine/content';
import { battleStats, newGame } from '../../engine/game';
import type { SpellId, StaffId } from '../../engine/types';
import { cutDef } from '../cutaway';
import { ARM_DUETS, TOGETHER } from '../duets';
import { makeInput } from '../input';
import { makeRival } from '../rival';
import { makeBattleSim, type Sim, step, type Unit } from '../sim';

const stats = { ...battleStats(newGame(1, 'Aria', 'fire').hero), maxMana: 999, maxHp: 9999, knack: undefined };
const HP = 1e6;
const COST = SPELLS[TOGETHER.second].mana * (1 - stats.thrift);

interface Play {
  press?: number;
  tap?: boolean;
  mana?: number;
  spells?: SpellId[];
  side?: 'ally' | 'foe' | null;
  n?: number;
  before?: (sim: Sim, rook: Unit | null) => void;
  each?: (sim: Sim, rook: Unit | null) => void;
}
/** A weapon's special move (or, with `spell`, a great spell), thrown at a great one and some others, with him there. */
function play(arm: StaffId, o: Play = {}, spell = false) {
  const sim = makeBattleSim('crypt', 5, stats);
  sim.arena.obstacles.length = 0;
  sim.player.travel = null;
  const foes = sim.units.filter((u) => u.team === 1).slice(0, o.n ?? 12);
  const side = o.side === undefined ? 'ally' : o.side;
  sim.units = [...foes];
  if (side) sim.battle!.rival = makeRival({ contract: 'crypt', side, again: false, grown: 0, seed: 1 });
  sim.player.hp = stats.maxHp;
  const l = { staff: arm, outfit: 'wizard' as const, spells: o.spells ?? (['blackpyre', 'frostnova', 'spark'] as SpellId[]) };
  const keep = () =>
    foes.forEach((u, i) => {
      Object.assign(u, { element: 'arcane', x: sim.player.x + ((i % 6) - 2.5) * 1.4, z: sim.player.z - 8 - Math.floor(i / 6) * 2, state: 'windup', timer: 999, hp: HP, maxHp: HP, air: 0, down: 0 });
      u.y = sim.arena.heightAt(u.x, u.z);
    });
  keep();
  if (foes[0]) foes[0].def = { ...foes[0].def, kind: 'boss', scale: 2.4 };
  // (Long enough for him to have turned up, and said what he'd to say.)
  for (let i = 0; side === 'ally' && i < 12; i++) step(sim, makeInput(), stats, l, 1 / 30);
  const r = sim.battle!.rival;
  const rook = r?.rook ?? null;
  if (r) Object.assign(r, { queue: [], line: null });
  if (rook) Object.assign(rook, { x: sim.player.x + 3, z: sim.player.z - 2, leap: 0, state: 'move' });
  keep();
  sim.projectiles = [];
  Object.assign(sim.player, { mana: o.mana ?? 999, hp: stats.maxHp, surge: spell ? 0 : 1, down: 0 });
  sim.battle!.result = null;
  o.before?.(sim, rook);
  let asked = 0;
  let blow = 0;
  let paid = 0;
  const seen: string[] = [];
  for (let f = 0; f < 30 * 40; f++) {
    const input = makeInput();
    if (f < 3 && spell) input.spells[0] = true;
    else if (f < 3) input.special = true;
    const c = sim.cut;
    const d = c?.duet?.find((q) => q.of.friend);
    if (d?.open) asked += 1 / 30;
    if (d?.open && o.tap) d.said = true;
    if (c && o.press !== undefined && c.duet && c.t > 0.8) input.spells[o.press] = true;
    const mana = sim.player.mana;
    step(sim, input, stats, l, 1 / 30);
    if (d?.taken && !paid) paid = mana - sim.player.mana;
    o.each?.(sim, rook);
    if (sim.cut && !seen.includes(sim.cut.id)) seen.push(sim.cut.id);
    if (sim.cut?.id === TOGETHER.cut && sim.cut.total && !blow) blow = sim.cut.t;
    if (!sim.cut && seen.length) break;
  }
  return { sim, rook, asked, seen, blow, paid, foes, hurt: foes.map((u) => HP - u.hp) };
}

describe('with Perrin beside you', () => {
  it('a button comes up on your special move, for long enough to tap; and if you don’t, it’s the move it always was', () => {
    const { asked, seen } = play('wand');
    expect(asked).toBeGreaterThan(1);
    expect(seen).toHaveLength(1);
    expect(play('wand', {}, true).asked).toBeGreaterThan(1);
  });

  it('it doesn’t when he isn’t; or is against you, or down, or gone, or telling you something; or there’s no mana for it', () => {
    expect(play('wand', { side: null }).asked).toBe(0);
    expect(play('wand', { before: (_, u) => (u!.rook!.role = 'still') }).asked).toBe(0);
    expect(play('wand', { before: (s) => (s.battle!.rival!.knee = 4) }).asked).toBe(0);
    expect(play('wand', { before: (_, u) => (u!.leap = 60) }).asked).toBe(0);
    expect(play('wand', { before: (_, u) => (u!.x += 50) }).asked).toBe(0);
    expect(play('wand', { before: (s) => Object.assign(s.battle!.rival!, { calm: true, line: 'Well.' }) }).asked).toBe(0);
    expect(play('wand', { before: (s) => (s.battle!.rival!.call = { ...s.battle!.rival!.call, side: 'foe' }) }).asked).toBe(0);
    expect(play('wand', { mana: COST - 1 }).asked).toBe(0);
  });

  it('is there, and heard as it lands', () => {
    expect(cutDef(TOGETHER.cut)?.name).toBe(TOGETHER.name);
    expect(Math.abs(play('wand', { tap: true }).blow - VOICED.stormcage.blow)).toBeLessThan(0.1);
  });

  it('tapping it, or any button that isn’t another’s, is a scene with the two of you; paid for, with nothing else kept cooling', () => {
    for (const o of [{ tap: true }, { press: 0 }, { press: 2 }]) {
      const { seen, paid, sim } = play('wand', o);
      expect(seen[1]).toBe(TOGETHER.cut);
      expect(paid).toBeCloseTo(COST, 0);
      expect(Math.max(...sim.player.spellCd)).toBe(0);
    }
  });

  it('has a button of its own next to another combo’s', () => {
    const spells = ['frostnova', 'nestofnight', 'spark'] as SpellId[];
    const press = (n: number) => play('heartstrings', { press: n, spells }).seen[1];
    expect(press(1)).toBe('shadowplay');
    expect(press(0)).toBe(TOGETHER.cut);
    expect(press(2)).toBeUndefined();
  });

  it('is worth about what the other combos with a weapon are, to everybody in it and the greatest as well', () => {
    const over: number[] = [];
    const his: number[] = [];
    for (const d of ARM_DUETS) {
      const o = { spells: ['spark', d.second, 'frostnova'] as SpellId[] };
      const [alone, two, other] = [play(d.arm, o), play(d.arm, { ...o, tap: true }), play(d.arm, { ...o, press: 1 })];
      expect([two.seen[1], other.seen[1]]).toEqual([TOGETHER.cut, d.cut]);
      two.hurt.forEach((h, i) => {
        his.push(h / alone.hurt[i]);
        over.push(other.hurt[i] / alone.hurt[i]);
      });
    }
    const mean = (all: number[]) => all.reduce((a, b) => a + b) / all.length;
    expect(Math.min(...his)).toBeGreaterThan(1.3);
    expect(mean(his) / mean(over)).toBeGreaterThan(0.88);
    expect(mean(his) / mean(over)).toBeLessThan(1.12);
  }, 90000);

  it('fells everybody who’s stood in it, however many, and says how many', () => {
    let note = '';
    const { foes } = play('wand', { n: 40, tap: true, before: (s) => s.units.forEach((u) => u.team === 1 && Object.assign(u, { hp: 30, maxHp: 30 })), each: (s) => (note = s.cut?.note ?? note) });
    expect(foes.length).toBeGreaterThan(11);
    expect(foes.filter((u) => u.state !== 'dead')).toEqual([]);
    expect(note).toContain(`${foes.length} FELLED`);
  });

  it('nothing touches him in it, and the two of you are left stood near each other; he doesn’t leap in again after', () => {
    let least = Infinity;
    const { sim, rook } = play('wand', { tap: true, before: (_, u) => (u!.hp = u!.maxHp * 0.5), each: (s, u) => s.cut?.id === TOGETHER.cut && (least = Math.min(least, u!.hp / u!.maxHp)) });
    expect(least).toBeGreaterThanOrEqual(0.5);
    const p = sim.player;
    expect(Math.hypot(rook!.x - p.x, rook!.z - p.z)).toBeLessThan(5);
    for (const q of [rook!, p]) expect(Math.abs(q.y - sim.arena.heightAt(q.x, q.z))).toBeLessThan(0.1);
    expect(rook!.rook).toMatchObject({ role: 'fight' });
    expect(rook!.rook!.next).toBeUndefined();
    expect(sim.battle!.rival!.line ?? sim.battle!.rival!.queue[0]).toBeTruthy();
  });

  it('goes with everything there is to hold', () => {
    for (const id of Object.keys(STAFFS) as StaffId[]) {
      const { seen, hurt } = play(id, { tap: true, each: (s) => expect([id, s.player.x + s.player.y + s.player.z]).toEqual([id, expect.any(Number)]) });
      expect([id, seen[1], Math.min(...hurt) > 0]).toEqual([id, TOGETHER.cut, true]);
    }
  }, 60000);
});
