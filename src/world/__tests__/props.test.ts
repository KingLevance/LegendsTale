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

  // (Two of the files of looks each asking for the other once left one half built, and the game didn't start.)
  it('has no files of looks that ask for each other', () => {
    const asks = (file: string) =>
      [...readFileSync(`src/world/${file}.ts`, 'utf8').matchAll(/^import (?!type)[^;]*? from '\.\/(props\d+|current|noise|slash)';/gm)].map((m) => m[1]);
    const walk = (file: string, way: string[]): string[] => (way.includes(file) ? [[...way, file].join(' > ')] : asks(file).flatMap((f) => walk(f, [...way, file])));
    expect(asks('props6')).toEqual(expect.arrayContaining(['props7', 'props8', 'props9', 'props10', 'props11']));
    // (Some older files do ask for each other, but only once everything's loaded; these need theirs straight away.)
    for (const file of ['props7', 'props8', 'props9', 'props10', 'props11']) expect(walk(file, [])).toEqual([]);
  });
});
