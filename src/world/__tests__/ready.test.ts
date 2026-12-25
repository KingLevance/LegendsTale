import { describe, expect, it, jest } from '@jest/globals';
import { STAFFS } from '../../engine/content';
import type { StaffId } from '../../engine/types';
import { propsOf } from '../ready';

const { readFileSync } = jest.requireActual<{ readFileSync(path: string, as: string): string }>('fs');
/** Every kind of prop a file of moves asks for. */
const asked = (file: string) => new Set([...readFileSync(`src/world/${file}.ts`, 'utf8').matchAll(/\bprop(?:To)?\([^,]+(?:\([^)]*\)[^,]*)?, '(\w+)'/g)].map((m) => m[1]));

describe('what is made before a hero’s own magic is wanted', () => {
  it('is all nine kings, for whoever carries their sword, and nobody else', () => {
    expect(Object.fromEntries(propsOf('ninecrown', []))).toMatchObject({ kingecho: 9 });
    expect(asked('moves14')).toContain('kingecho');
    for (const id of Object.keys(STAFFS) as StaffId[]) if (id !== 'ninecrown' && id !== 'winterkeep' && id !== 'holdfast' && id !== 'commonwood' && STAFFS[id].from !== 'stair') expect(propsOf(id, ['firebolt'])).toEqual([]);
  });

  it('is the steps of light and the echoes on them, and the shadow and its sunset, for whoever carries what was won on the Stair', () => {
    for (const [staff, files, kinds] of [['tenthstep', ['mindthestep', 'stairblows'], ['lightstair', 'loosestep', 'steplance', 'stairecho']], ['longshadow', ['afraid', 'stairblows'], ['shade', 'lowsun']]] as const) {
      const have = propsOf(staff, ['firebolt']).map(([k]) => k as string);
      expect(have.sort()).toEqual([...kinds].sort());
      const wanted = new Set(files.flatMap((f) => [...asked(f)]));
      for (const k of kinds) expect(wanted).toContain(k);
    }
  });

  it('is the Clans’ dead, their axe and all its ice, for whoever carries Winterkeep', () => {
    const have = propsOf('winterkeep', ['firebolt']).map(([k]) => k as string);
    expect(have.sort()).toEqual([...asked('winterkeeps')].sort());
  });

  it('is every sword on the field, and the ball they end up on, for whoever carries Holdfast', () => {
    const have = propsOf('holdfast', ['firebolt']).map(([k]) => k as string);
    expect(have.sort()).toEqual([...asked('ironremembers')].sort());
  });

  it('is the whole tree, and all that comes up after it, for whoever carries Commonwood', () => {
    const have = propsOf('commonwood', ['firebolt']).map(([k]) => k as string);
    expect(have.sort()).toEqual([...asked('manyroots')].sort());
  });

  // (A new kind of thing in one of the rare blood spells and not in the list is a stall the first time it's drawn.)
  it('is everything the rare blood is made of, for whoever carries Blood Draw', () => {
    const have = Object.fromEntries(propsOf('wand', ['firebolt', 'blooddraw']));
    const wanted = [...asked('moves15')].filter((k) => k !== 'orb'); // (orbs are made for every fight)
    expect(wanted).toEqual(expect.arrayContaining(['bloodball', 'lily', 'splashcrown', 'drops', 'sickle']));
    expect(Object.keys(have).sort()).toEqual(wanted.sort());
  });

  it('is both, for somebody with both', () => {
    const both = Object.fromEntries(propsOf('ninecrown', ['blooddraw']));
    expect(both.kingecho).toBe(9);
    expect(both.lily).toBe(1);
  });
});
