import { describe, expect, it, jest } from '@jest/globals';

const { readFileSync } = jest.requireActual<{ readFileSync(path: string, as: string): string }>('fs');

describe('the kinds of prop', () => {
  // (TypeScript lets a union say the same thing twice; the second then quietly takes over the first's look.)
  it('has no two of the same name', () => {
    const src = readFileSync('src/world/cutaway.ts', 'utf8');
    const union = src.slice(src.indexOf('export type PropKind'));
    const kinds = [...union.slice(0, union.indexOf(';')).matchAll(/^\s*\| '(\w+)'/gm)].map((m) => m[1]);
    expect(kinds.length).toBeGreaterThan(30);
    expect(kinds.filter((k, i) => kinds.indexOf(k) !== i)).toEqual([]);
  });
});
