import { describe, expect, it } from '@jest/globals';
import { against, beatenBy, beats, borne, CLASH, elementNote, fit, foesOf, formLine, formNote, HURTS_LESS, HURTS_MORE, inForm, MATCH, STRONG, WEAK, WHEEL, WHY } from '../affinity';
import { STEPS } from '../climb';
import { CAUSES, CONTRACTS, OUTFITS, SCHOOLS, SPELLS } from '../content';
import { battleStats, newGame, RESONANCE_POWER, resonanceNote } from '../game';
import { HUNTS } from '../quests';
import { tagOf } from '../rarity';
import { ELEMENTS } from '../schools';
import type { Element, OutfitId } from '../types';

const wearing = (outfit: OutfitId) => battleStats({ ...newGame(1, 'Bot', 'fire').hero, loadout: { staff: 'emberrod', outfit, spells: ['firebolt'] } });

describe('what beats what', () => {
  it('has all eight in it, each strong against two, weak against two, and nothing to itself', () => {
    expect([...WHEEL].sort()).toEqual([...ELEMENTS].sort());
    for (const e of WHEEL) {
      const row = WHEEL.map((o) => fit(e, o));
      expect([row.filter((f) => f > 0).length, row.filter((f) => f < 0).length, fit(e, e)]).toEqual([2, 2, 0]);
      // (And nobody has more than two that beat them.)
      expect(WHEEL.filter((o) => fit(o, e) > 0)).toHaveLength(2);
      expect(WHY[e]).toHaveLength(2);
    }
  });

  it('goes both ways: what beats you, you’re weak against', () => {
    for (const a of WHEEL) for (const b of WHEEL) expect(fit(a, b) + fit(b, a)).toBe(0);
    for (const e of WHEEL) {
      for (const o of beats(e)) expect(beatenBy(o)).toContain(e);
      expect(beats(e).map((o) => against(e, o))).toEqual([STRONG, STRONG]);
      expect(beatenBy(e).map((o) => against(e, o))).toEqual([WEAK, WEAK]);
    }
  });

  it('is what anybody would guess', () => {
    for (const [a, b] of [['fire', 'frost'], ['wind', 'storm'], ['earth', 'storm'], ['light', 'shadow'], ['frost', 'earth']] as [Element, Element][]) expect(fit(a, b)).toBe(1);
  });

  it('leaves alone what has no element: an arrow, or somebody in plain clothes', () => {
    expect([against('arrow', 'fire'), against('fire', undefined), against(undefined, 'fire'), inForm('fire', undefined), borne('fire', undefined), borne(undefined, 'fire')]).toEqual([1, 1, 1, 1, 1, 1]);
  });
});

describe('the form you’re in', () => {
  it('helps its own element, and is no good with the two that beat it', () => {
    for (const e of WHEEL) {
      expect(inForm(e, e)).toBe(MATCH);
      for (const o of beatenBy(e)) expect([inForm(o, e), borne(o, e)]).toEqual([CLASH, HURTS_MORE]);
      for (const o of beats(e)) expect([inForm(o, e), borne(o, e)]).toEqual([1, HURTS_LESS]);
    }
  });

  it('goes by the one doing the work, and plain clothes have none', () => {
    expect([wearing('warchief').form, wearing('wildheart').form, wearing('wizard').form]).toEqual(['fire', 'frost', undefined]);
    const worn = new Set(Object.values(OUTFITS).map((o) => o.element));
    for (const e of WHEEL) expect(worn).toContain(e);
  });

  it('is told of one element at a time, as it is', () => {
    expect(elementNote('shadow', 'shadow')).toBe('Shadow beats arcane and fire, and loses to light and storm. It’s what your form is, so your shadow spells and attacks hit 15% harder.');
    expect(elementNote('light', 'shadow')).toContain('hits 15% softer, and theirs hurts you 20% more');
    expect(elementNote('fire', 'shadow')).toContain('hurts you 20% less');
    expect(elementNote('earth', 'shadow')).toContain('nothing special to your form');
    expect(elementNote('earth')).toContain('no element');
  });

  it('never runs away with it, on top of resonance', () => {
    const most = Math.max(...WHEEL.flatMap((a) => WHEEL.flatMap((b) => WHEEL.map((f) => against(a, b) * inForm(a, f)))));
    expect(most).toBeCloseTo(STRONG * MATCH);
    expect(most).toBeLessThan(1.65);
    expect(most * RESONANCE_POWER[3]).toBeLessThan(2.25);
    // (All of one element, against the wrong people: worth no more than anybody else's.)
    expect(WEAK * MATCH * RESONANCE_POWER[3]).toBeLessThan(1.15);
  });

  it('is in the numbers by the buttons, and not in what mends you', () => {
    const plain = Number(tagOf('meteor', 100).amount);
    expect(Number(tagOf('meteor', 100, 'fire').amount)).toBeCloseTo(plain * MATCH, 0);
    expect(tagOf('mend', 100, 'arcane', 'fire')).toEqual(tagOf('mend', 100));
    expect([tagOf('meteor', 1, undefined, 'frost').fit, tagOf('meteor', 1, undefined, 'shadow').fit, tagOf('meteor', 1).fit]).toEqual([1, -1, 0]);
  });

  it('is said in plain words', () => {
    const hero = newGame(1, 'Bot', 'fire').hero;
    const note = (outfit: OutfitId) => resonanceNote({ loadout: { staff: 'emberrod', outfit, spells: ['firebolt'] } });
    expect(note(hero.loadout.outfit)).toContain('no element');
    expect(note('warchief')).toContain('another 15% harder');
    expect(note('coldwarden')).toContain('fire beats frost');
    expect(formNote('fire')).toBe('Fire spells and attacks hit 15% harder in this form. Arcane and shadow beat fire, so they hit 15% softer when you use them, and they hurt you 20% more. Frost and wind hurt you 20% less.');
    for (const e of WHEEL) expect(formLine(e, { name: 'Ember Rod', element: 'fire' })).toMatch(/\.$/);
  });
});

describe('who you’ll meet', () => {
  it('is on the board for every fight that’s for hire', () => {
    for (const c of [...CONTRACTS, ...HUNTS, ...CAUSES]) {
      const foes = foesOf(c);
      expect(foes.length).toBeGreaterThan(0);
      for (const f of foes) expect(WHEEL).toContain(f.element);
      // (More than one kind of magic comes in useful.)
      if (!c.hunt) expect(new Set(foes.map((f) => f.element)).size).toBeGreaterThan(1);
    }
  });

  it('gives whoever’s just starting something their first spell is good for, and never only what it’s bad at', () => {
    for (const { spell } of Object.values(SCHOOLS)) {
      const first = CONTRACTS.filter((c) => c.tier === 1).map((c) => foesOf(c).map((f) => fit(SPELLS[spell].element, f.element)));
      for (const fits of first) expect(Math.max(...fits)).toBeGreaterThanOrEqual(0);
    }
  });

  it('has all sorts on the Stair', () => {
    expect(new Set(STEPS.map((s) => s.element)).size).toBeGreaterThan(5);
  });
});
