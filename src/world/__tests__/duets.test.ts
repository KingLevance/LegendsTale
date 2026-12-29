/* One great spell coming in on another (see duets.ts): when you're asked, what it costs, and what it does. */
import { describe, expect, it } from '@jest/globals';
import { VOICED } from '../../audio/voices';
import { SPELLS, STAFFS } from '../../engine/content';
import { battleStats, newGame } from '../../engine/game';
import type { SpellId, StaffId } from '../../engine/types';
import { cutDef } from '../cutaway';
import { ARM_DUETS, DUETS } from '../duets';
import { makeInput } from '../input';
import { makeBattleSim, type Sim, step } from '../sim';
import { GRUDGE } from '../snowfield';

// (Without its knack: what's paid has to add up.)
const stats = { ...battleStats(newGame(1, 'Aria', 'fire').hero), maxMana: 999, knack: undefined };
const HP = 1e6;

function play(first: string, spells: (SpellId | null)[], o: { press?: number; at?: number; mana?: number; before?: (sim: Sim) => void; each?: (sim: Sim) => void; arm?: StaffId } = {}) {
  const sim = makeBattleSim('border', 5, stats);
  const foes = sim.units.filter((u) => u.team === 1).slice(0, 4);
  sim.units = foes;
  sim.arena.obstacles.length = 0;
  foes.forEach((u, i) => {
    Object.assign(u, { element: 'shadow', x: sim.player.x + (i - 2) * 1.5, z: sim.player.z - 9 - (i % 2), state: 'windup', timer: 999, hp: HP, maxHp: HP });
    u.y = sim.arena.heightAt(u.x, u.z);
  });
  foes[1].def = { ...foes[1].def, kind: 'boss', scale: 2.4 };
  sim.player.mana = o.mana ?? 999;
  if (o.arm) sim.player.surge = 1;
  o.before?.(sim);
  const l = { staff: o.arm ?? ('wand' as StaffId), outfit: 'wizard' as const, spells: spells as SpellId[] };
  let asked = 0;
  let blow = 0;
  const seen: string[] = [];
  for (let f = 0; f < 30 * 40; f++) {
    const input = makeInput();
    if (f < 3 && o.arm) input.special = true;
    else if (f < 3) input.spells[spells.indexOf(first as SpellId)] = true;
    const c = sim.cut;
    if (c?.duet?.some((d) => d.open)) asked += 1 / 30;
    if (c && o.press !== undefined && c.id === first && c.t >= (o.at ?? 0)) input.spells[o.press] = true;
    step(sim, input, stats, l, 1 / 30);
    o.each?.(sim);
    if (sim.cut && !seen.includes(sim.cut.id)) seen.push(sim.cut.id);
    if (sim.cut?.total && !blow) blow = sim.cut.t;
    if (!sim.cut && seen.length) break;
  }
  return { sim, asked, seen, blow, hurt: foes.map((u) => HP - u.hp), foes };
}

describe.each(DUETS.map((d) => [d.name, d] as const))('%s', (_, d) => {
  const both: SpellId[] = [d.first, d.second, 'spark'];

  it('you’re asked, for long enough to answer; and if you don’t, it’s the first one as it always was', () => {
    const { asked, seen, sim } = play(d.first, both);
    expect(asked).toBeGreaterThan(3);
    expect(seen).toEqual([d.first]);
    expect(sim.player.spellCd[1]).toBe(0);
  });

  it('you’re not, without the other; or with it still cooling, or no mana for it', () => {
    expect(play(d.first, [d.first, 'frostnova', 'spark']).asked).toBe(0);
    expect(play(d.first, both, { before: (s) => (s.player.spellCd[1] = 9) }).asked).toBe(0);
    expect(play(d.first, both, { mana: SPELLS[d.first].mana + SPELLS[d.second].mana - 1 }).asked).toBe(0);
  });

  it('the other’s own button, and no other, brings it in; it’s paid for; and everybody has the worst of both', () => {
    expect(play(d.first, both, { press: 2 }).seen).toEqual([d.first]);
    const alone = play(d.first, both);
    let paid = 0;
    const two = play(d.first, both, { press: 1, at: 1, each: (s) => s.cut?.duet?.some((q) => q.taken) && !paid && (paid = s.player.mana) });
    expect(two.seen).toEqual([d.first, d.cut]);
    expect(paid).toBeCloseTo(999 - (SPELLS[d.first].mana + SPELLS[d.second].mana) * (1 - stats.thrift), 0);
    expect(two.sim.player.spellCd[1]).toBeGreaterThan(5);
    const more = (SPELLS[d.second].potency * d.more) / SPELLS[d.first].potency;
    // (Krampus has a grudge against the great, and what he does to them for it isn't the other's to do.)
    const share = (i: number) => (d.first === 'whiteout' && i === 1 ? more / GRUDGE : more);
    two.hurt.forEach((h, i) => expect(h / alone.hurt[i]).toBeGreaterThan(1 + share(i) * 0.75));
    // (Whoever it was done to, the great as well, is left on the ground, and near by.)
    for (const u of two.foes) expect([Number.isFinite(u.y), Math.hypot(u.x - two.sim.player.x, u.z - two.sim.player.z) < 60]).toEqual([true, true]);
  });

  it('with the other round the wheel, any of the buttons does; and it’s cooling when it comes round', () => {
    const { seen, sim } = play(d.first, [d.first, 'frostnova', 'spark'], { press: 2, at: 1, before: (s) => (s.aside = { [d.second]: 0 }) });
    expect(seen).toEqual([d.first, d.cut]);
    expect(sim.aside![d.second]).toBeGreaterThan(sim.time);
  });

  it('is there, and heard as it lands', () => {
    expect(cutDef(d.cut)?.name).toBe(d.name);
    expect(Math.abs(play(d.first, both, { press: 1, at: 1 }).blow - VOICED[d.cut].blow)).toBeLessThan(0.1);
  });
});

describe.each(ARM_DUETS.map((d) => [d.name, d] as const))('%s', (_, d) => {
  const both: SpellId[] = [d.second, 'frostnova', 'spark'];
  const arm = d.arm;

  it('is that weapon’s own special move, and a spell of the weapon’s school', () => {
    expect(cutDef(d.first)).toBeTruthy();
    expect(play(d.first, both, { arm }).seen).toEqual([d.first]);
    expect(SPELLS[d.second].element).toBe(STAFFS[arm].element);
    expect(SPELLS[d.second].archived).toBeUndefined();
    // (And they say so.)
    expect(SPELLS[d.second].description).toContain(STAFFS[arm].name);
    expect(STAFFS[arm].description).toContain(SPELLS[d.second].name.replace("'", '’'));
  });

  it('you’re asked, for long enough to answer; but not without the spell, or with it cooling, or no mana for it', () => {
    expect(play(d.first, both, { arm }).asked).toBeGreaterThan(3);
    expect(play(d.first, ['firebolt', 'frostnova', 'spark'], { arm }).asked).toBe(0);
    expect(play(d.first, both, { arm, before: (s) => (s.player.spellCd[0] = 9) }).asked).toBe(0);
    const cost = SPELLS[d.second].mana * (1 - stats.thrift);
    expect(play(d.first, both, { arm, before: (s) => (s.player.mana = cost - 1) }).asked).toBe(0);
    expect(play(d.first, both, { arm, before: (s) => (s.player.mana = cost + 1) }).asked).toBeGreaterThan(3);
  });

  it('the spell’s own button, and no other, brings it in; it costs the spell, and the meter only once; and it’s worth more', () => {
    expect(play(d.first, both, { arm, press: 2 }).seen).toEqual([d.first]);
    const alone = play(d.first, both, { arm });
    let paid = 0;
    let surge = 1;
    const two = play(d.first, both, {
      arm,
      press: 0,
      at: d.asks,
      each: (s) => {
        if (!s.cut?.duet?.some((q) => q.taken) || paid) return;
        [paid, surge] = [s.player.mana, s.player.surge];
      },
    });
    expect(two.seen).toEqual([d.first, d.cut]);
    expect(paid).toBeCloseTo(999 - SPELLS[d.second].mana * (1 - stats.thrift), 0);
    expect(surge).toBeLessThan(0.05);
    expect(two.sim.player.spellCd[0]).toBeGreaterThan(5);
    two.hurt.forEach((h, i) => expect(h / alone.hurt[i]).toBeGreaterThan(1.2));
    for (const u of two.foes) expect([Number.isFinite(u.y), Math.hypot(u.x - two.sim.player.x, u.z - two.sim.player.z) < 60]).toEqual([true, true]);
    for (const u of two.foes) expect(u.y - two.sim.arena.heightAt(u.x, u.z)).toBeLessThan(6);
    expect(cutDef(d.cut)?.name).toBe(d.name);
    expect(Math.abs(two.blow - VOICED[d.cut].blow)).toBeLessThan(0.1);
  });

  it('with the spell round the wheel, any of the buttons does', () => {
    const { seen, sim } = play(d.first, ['firebolt', 'frostnova', 'spark'], { arm, press: 2, at: d.asks, before: (s) => (s.aside = { [d.second]: 0 }) });
    expect(seen).toEqual([d.first, d.cut]);
    expect(sim.aside![d.second]).toBeGreaterThan(sim.time);
  });
});

it('you’re asked just the same if it was called from the air', () => {
  const up = (s: Sim) => Object.assign(s.player, { y: s.player.y + 6, onGround: false, vy: 0 });
  expect(play('tidewyrm', ['tidewyrm', 'stormdrake', 'spark'], { before: up }).asked).toBeGreaterThan(3);
  expect(play('tempest', ['eyeofstorm', 'spark', 'frostnova'], { arm: 'galefans', before: up }).asked).toBeGreaterThan(3);
});

it.each([
  ['tidewyrm', 'stormdrake', 'thunderdeep', 'whiteout', 'wyrmglass'],
  ['gravemoon', 'genesis', 'crownofmoons', 'titansthrow', 'moonpitch'],
] as const)('%s has two it can turn into: with both, you’re asked about both, and it’s whichever you say', (first, a, one, b, two) => {
  const spells: SpellId[] = [first, a, b];
  let open = 0;
  play(first, spells, { each: (s) => (open = Math.max(open, s.cut?.duet?.filter((d) => d.open).length ?? 0)) });
  expect(open).toBe(2);
  for (const [press, other, cut] of [[1, 2, one], [2, 1, two]] as const) {
    const { seen, sim } = play(first, spells, { press, at: 1 });
    expect(seen).toEqual([first, cut]);
    expect(sim.player.spellCd[other]).toBe(0);
  }
  // (One ready and one not: only the one that is.)
  expect(play(first, spells, { press: 1, at: 1, before: (s) => (s.player.spellCd[1] = 99) }).seen).toEqual([first]);
});

it('nothing archived is any part of it', () => {
  for (const d of DUETS) expect([SPELLS[d.first].archived, SPELLS[d.second].archived]).toEqual([undefined, undefined]);
});

it('Black Pyre’s sun is as far over the ground wherever it’s thrown', () => {
  for (const x of [-30, 25]) {
    let over = 0;
    let ground = 0;
    play('blackpyre', ['blackpyre', 'frostnova', 'spark'], {
      before: (s) => {
        s.player.x += x;
        s.units.forEach((u) => {
          u.x += x;
          u.y = s.arena.heightAt(u.x, u.z);
        });
        s.player.y = s.arena.heightAt(s.player.x, s.player.z);
      },
      each: (s) => {
        const c = s.cut;
        if (c && c.t < 0.1) ground = s.arena.heightAt(c.ax, c.az);
        if (c && c.t > 7.5 && c.t < 8.4) over = c.props.find((p) => p.on && p.kind === 'blacksun')!.y - ground;
      },
    });
    expect(over).toBeCloseTo(51, 0);
  }
});
