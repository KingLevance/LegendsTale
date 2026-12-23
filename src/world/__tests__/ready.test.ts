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
    for (const id of Object.keys(STAFFS) as StaffId[]) if (id !== 'ninecrown') expect(propsOf(id, ['firebolt'])).toEqual([]);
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
